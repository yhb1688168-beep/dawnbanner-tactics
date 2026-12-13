// main.js — the conductor of Dawnbanner Tactics: selection, movement, the
// action menu, damage forecasts, combat resolution, skills, phase flow and
// the animation loop that ties board, render, input, ai and audio together.

import { CLASSES } from './units.js';
import {
  applyDamage, canStrike, checkEnd, forecast, key, living, maybeReinforce,
  movementRange, newGame, phaseUpkeep, rollStrike, unitAt, weaponReach,
} from './board.js';
import { BX, BY, TILE, draw } from './render.js';
import { attachInput } from './input.js';
import { planRaiderTurn, raiderOrder } from './ai.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000) + 7;
let game = newGame(seed);
game.hint = '';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const tileCentre = (x, y) => ({ x: BX + x * TILE + TILE / 2, y: BY + y * TILE + TILE / 2 });

function logLine(s) { game.log.push(s); if (game.log.length > 40) game.log.shift(); }
function floater(x, y, text, kind = 'dmg', t = 0) { game.floaters.push({ x, y, text, kind, t }); }
function burst(x, y, colour, n = 14, speed = 130) {
  const c = tileCentre(x, y);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.85);
    game.particles.push({
      x: c.x, y: c.y - 22, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      r: 2 + Math.random() * 3.4, colour, t: 0, life: 0.55 + Math.random() * 0.4,
    });
  }
}
function showBanner(text, sub) { game.banner = { text, sub, t: 0 }; }

// ------------------------------------------------------------ turn flow
function startBattle() {
  const keepSeed = seed;
  game = newGame(keepSeed);
  game.phase = 'dawn';
  phaseUpkeep(game, 'dawn');
  showBanner('☀ PLAYER PHASE', 'Turn 1 — rout the Dusk Raiders!');
  game.hint = 'Click a dawn unit · blue tiles are its move · Tab cycles the company';
  sfx.hornDawn();
}

function selectUnit(unit) {
  game.selected = unit;
  game.origin = { x: unit.x, y: unit.y };
  game.moveTiles = movementRange(game, unit);
  game.attackTiles = weaponReach(game, unit);
  game.mode = 'move';
  game.cursor = { x: unit.x, y: unit.y };
  game.hint = `${unit.name} the ${CLASSES[unit.cls].title}: click a blue tile to move, or ${unit.name} again to act`;
  sfx.select();
}

function deselect() {
  game.selected = null;
  game.mode = 'idle';
  game.moveTiles = new Map();
  game.attackTiles = new Set();
  game.skillTiles = new Set();
  game.targetUnit = null;
  game.forecastData = null;
  game.hint = living(game, 'dawn').some(u => !u.acted)
    ? 'Click a dawn unit · E ends the turn' : 'All units have acted — press E to end the turn';
}

async function animateMove(unit, path) {
  if (!path || !path.length) return;
  game.animating = true;
  sfx.move();
  for (const step of path) {
    const fromX = unit.px, fromY = unit.py;
    const t0 = performance.now(), dur = 130;
    await new Promise(resolve => {
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / dur);
        unit.px = fromX + (step.x - fromX) * k;
        unit.py = fromY + (step.y - fromY) * k - Math.sin(k * Math.PI) * 0.12;
        if (k < 1) requestAnimationFrame(tick); else resolve();
      };
      tick();
    });
    unit.x = step.x; unit.y = step.y;
    unit.movedTiles++;
  }
  unit.px = unit.x; unit.py = unit.y;
  game.animating = false;
}

function enemiesInReach(unit) {
  return living(game, 'dusk').filter(e => canStrike(game, unit, e));
}
function alliesInHealReach(unit) {
  return living(game, 'dawn').filter(a => a !== unit && a.hp < a.maxHp &&
    Math.abs(a.x - unit.x) + Math.abs(a.y - unit.y) === 1);
}

function openMenu(unit) {
  const cls = CLASSES[unit.cls];
  const items = [];
  const foes = enemiesInReach(unit);
  items.push({ id: 'attack', label: `⚔ Attack`, disabled: foes.length === 0,
               sub: foes.length ? `${cls.weapon} · range ${cls.minRange}–${cls.maxRange}` : 'No raider in weapon reach' });
  if (cls.skill) {
    const ready = unit.skillCd === 0;
    items.push({ id: 'skill', label: `✦ ${cls.skill.name}`, disabled: !ready,
                 sub: ready ? cls.skill.text : `Ready in ${unit.skillCd} turn${unit.skillCd > 1 ? 's' : ''}` });
  }
  if (cls.healer) {
    const allies = alliesInHealReach(unit);
    items.push({ id: 'heal', label: '💚 Heal ally', disabled: allies.length === 0,
                 sub: allies.length ? `Restore ${cls.healPower} HP to an adjacent ally` : 'No wounded ally beside Mira' });
  }
  items.push({ id: 'wait', label: '⏸ Wait', sub: 'Hold position and end this unit\u2019s turn' });
  game.menuItems = items;
  game.mode = 'menu';
  game.attackTiles = weaponReach(game, unit);
  game.hint = `Choose ${unit.name}\u2019s action · 1–4 shortcuts · Esc steps back`;
}

function beginTargeting(kind) {
  const unit = game.selected;
  game.pendingAction = kind;   // attack | heavy | charge | snare | heal
  if (kind === 'heal') {
    game.attackTiles = new Set(alliesInHealReach(unit).map(a => key(a.x, a.y)));
  } else {
    game.attackTiles = weaponReach(game, unit);
  }
  game.mode = 'target';
  game.hint = kind === 'heal' ? 'Click a wounded ally to heal · Esc back'
    : 'Click a raider in the red tiles · Esc back';
}

function skillOpts(unit) {
  const kind = CLASSES[unit.cls].skill.kind;
  if (kind === 'heavy') return { bonusDamage: 7, ignoreTerrainDef: true };
  if (kind === 'charge') return { bonusDamage: unit.movedTiles };
  return {};
}

function showForecast(target) {
  const unit = game.selected;
  game.targetUnit = target;
  game.forecastData = forecast(game, unit, target,
    game.pendingAction === 'attack' ? {} : skillOpts(unit));
  game.mode = 'forecast';
  game.hint = 'Read the forecast, then STRIKE — or step back with Esc';
}

async function strike(attacker, defender, opts = {}) {
  const cls = CLASSES[attacker.cls];
  const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
  attacker.lungeX = dx * 16; attacker.lungeY = dy * 12;
  if (cls.magic) { sfx.magic(); burst(defender.x, defender.y, '#ff9a3c', 18, 150); }
  else if (attacker.cls === 'archer' || attacker.cls === 'crossbow') sfx.bow();
  else sfx.sword();
  await sleep(190);
  attacker.lungeX = 0; attacker.lungeY = 0;
  const result = rollStrike(game, attacker, defender, opts);
  if (!result.hit) {
    sfx.miss();
    floater(defender.x, defender.y, result.why, 'miss');
    logLine(`${attacker.name} attacks ${defender.name}: ${result.why}`);
    await sleep(420);
    return result;
  }
  if (result.crit) { sfx.crit(); game.shake = 1; }
  else sfx.hurt();
  burst(defender.x, defender.y, result.crit ? '#ffd94d' : '#ff8a5c', result.crit ? 26 : 15);
  const died = applyDamage(game, defender, result.damage);
  if (attacker.side === 'dawn') game.stats.damageDealt += result.damage;
  floater(defender.x, defender.y,
    result.crit ? `CRIT −${result.damage}` : `−${result.damage}`,
    result.crit ? 'crit' : 'dmg');
  logLine(`${attacker.name} hits ${defender.name} for ${result.damage}${result.crit ? ' (critical!)' : ''}.`);
  if (died) {
    sfx.fall();
    burst(defender.x, defender.y, defender.side === 'dawn' ? '#37d5e8' : '#ff5d8f', 30, 170);
    floater(defender.x, defender.y, 'FALLEN', 'crit');
  }
  await sleep(480);
  return result;
}

async function resolveCombat(attacker, defender, opts = {}) {
  game.animating = true;
  const first = await strike(attacker, defender, opts);
  if (defender.alive && !opts.noCounter && canStrike(game, defender, attacker)) {
    await sleep(160);
    logLine(`${defender.name} counterattacks!`);
    await strike(defender, attacker, {});
  }
  game.animating = false;
  return first;
}

async function finishUnit(unit) {
  unit.acted = true;
  deselect();
  if (checkEnd(game)) { endBattle(); return; }
  if (living(game, 'dawn').every(u => u.acted)) {
    game.hint = 'The company has done all it can — press E to end the turn';
  }
}

function endBattle() {
  deselect();
  if (game.result.win) sfx.victory(); else sfx.defeat();
}

async function useAreaSkill(unit, tx, ty) {
  const skill = CLASSES[unit.cls].skill;
  game.animating = true;
  unit.skillCd = skill.cd;
  if (skill.kind === 'volley') {
    sfx.bow();
    const area = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [tx + dx, ty + dy]);
    for (const [x, y] of area) burst(x, y, '#ffe9a8', 8, 90);
    await sleep(300);
    for (const [x, y] of area) {
      const victim = unitAt(game, x, y);
      if (victim && victim.side === 'dusk') {
        const dmg = Math.max(1, CLASSES[unit.cls].atk - 2 - CLASSES[victim.cls].def);
        applyDamage(game, victim, dmg);
        game.stats.damageDealt += dmg;
        floater(x, y, `−${dmg}`, 'dmg');
      }
    }
    logLine(`${unit.name} looses an Arrow Volley!`);
  } else if (skill.kind === 'nova') {
    sfx.magic(); game.shake = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      burst(tx + dx, ty + dy, '#ff7b3f', 12, 160);
    await sleep(340);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const victim = unitAt(game, tx + dx, ty + dy);
      if (victim && victim !== unit) {
        const dmg = Math.max(1, CLASSES[unit.cls].atk - 1 - Math.floor(CLASSES[victim.cls].def / 2));
        applyDamage(game, victim, dmg);
        if (victim.side === 'dusk') game.stats.damageDealt += dmg;
        floater(victim.x, victim.y, `−${dmg}`, 'crit');
      }
    }
    logLine(`${unit.name} unleashes Ember Nova!`);
  }
  await sleep(420);
  game.animating = false;
  await finishUnit(unit);
}

async function useRadiance(unit) {
  game.animating = true;
  unit.skillCd = CLASSES[unit.cls].skill.cd;
  sfx.heal();
  for (const ally of living(game, 'dawn')) {
    if (Math.abs(ally.x - unit.x) + Math.abs(ally.y - unit.y) <= 2 && ally.hp < ally.maxHp) {
      const gained = Math.min(10, ally.maxHp - ally.hp);
      ally.hp += gained;
      floater(ally.x, ally.y, `+${gained}`, 'heal');
      burst(ally.x, ally.y, '#7dff8a', 12, 80);
    }
  }
  logLine(`${unit.name} calls down Radiance!`);
  await sleep(550);
  game.animating = false;
  await finishUnit(unit);
}

async function confirmAttack() {
  const unit = game.selected, target = game.targetUnit;
  if (!unit || !target) return;
  const action = game.pendingAction;
  game.mode = 'idle';
  if (action !== 'attack') unit.skillCd = CLASSES[unit.cls].skill.cd;
  const result = await resolveCombat(unit, target, action === 'attack' ? {} : skillOpts(unit));
  if (action === 'snare' && result.hit && target.alive) {
    target.rooted = true;
    floater(target.x, target.y, 'ROOTED 🌿', 'miss');
    logLine(`${target.name} is rooted by thorns!`);
    await sleep(400);
  }
  await finishUnit(unit);
}

async function confirmHeal(target) {
  const unit = game.selected;
  game.animating = true;
  sfx.heal();
  const gained = Math.min(CLASSES[unit.cls].healPower, target.maxHp - target.hp);
  target.hp += gained;
  floater(target.x, target.y, `+${gained}`, 'heal');
  burst(target.x, target.y, '#7dff8a', 16, 90);
  logLine(`${unit.name} heals ${target.name} for ${gained}.`);
  await sleep(550);
  game.animating = false;
  await finishUnit(unit);
}

async function endTurn() {
  if (game.phase !== 'dawn' || game.animating) return;
  deselect();
  game.phase = 'dusk';
  phaseUpkeep(game, 'dusk');
  showBanner('☾ ENEMY PHASE', 'The raiders move under a rising moon…');
  game.hint = 'Enemy phase — watch the red rings';
  sfx.hornDusk();
  await sleep(1250);
  for (const raider of raiderOrder(game)) {
    if (!raider.alive || game.phase === 'over') continue;
    game.selected = raider;
    const plan = planRaiderTurn(game, raider);
    if (plan.moveTo) await animateMove(raider, plan.moveTo.path);
    if (plan.target && plan.target.alive && canStrike(game, raider, plan.target)) {
      await resolveCombat(raider, plan.target, {});
      if (checkEnd(game)) { endBattle(); return; }
    }
    raider.acted = true;
    await sleep(170);
  }
  for (const u of game.units) if (u.side === 'dusk') u.rooted = false;
  game.selected = null;
  game.turn++;
  game.phase = 'dawn';
  phaseUpkeep(game, 'dawn');
  if (!maybeReinforce(game)) showBanner('☀ PLAYER PHASE', `Turn ${game.turn} — the vale is yours to take`);
  else await sleep(400);
  sfx.hornDawn();
  game.hint = 'Click a dawn unit · blue tiles are its move · E ends the turn';
  if (checkEnd(game)) endBattle();
}

// ------------------------------------------------------------ actions
const actions = {
  hover() {},
  anyPress() { startBattle(); },
  async tile(x, y) {
    if (game.phase !== 'dawn' || game.animating) return;
    const clicked = unitAt(game, x, y);
    if (game.mode === 'idle') {
      if (clicked && clicked.side === 'dawn' && !clicked.acted) selectUnit(clicked);
      else if (clicked && clicked.side === 'dusk') {
        game.cursor = { x, y };
        game.hint = `${clicked.name} the ${CLASSES[clicked.cls].title}: HP ${clicked.hp}/${clicked.maxHp}, range ${CLASSES[clicked.cls].minRange}–${CLASSES[clicked.cls].maxRange}`;
        sfx.select();
      }
      return;
    }
    if (game.mode === 'move') {
      const unit = game.selected;
      if (clicked === unit) { openMenu(unit); sfx.confirm(); return; }
      if (clicked && clicked.side === 'dawn' && !clicked.acted) { selectUnit(clicked); return; }
      if (clicked && clicked.side === 'dusk' && canStrike(game, unit, clicked)) {
        game.pendingAction = 'attack';
        showForecast(clicked);
        return;
      }
      const node = game.moveTiles.get(key(x, y));
      if (node) {
        await animateMove(unit, node.path);
        openMenu(unit);
      } else sfx.cancel();
      return;
    }
    if (game.mode === 'target') {
      if (!clicked) { actions.back(); return; }
      if (game.pendingAction === 'heal') {
        if (clicked.side === 'dawn' && game.attackTiles.has(key(x, y))) await confirmHeal(clicked);
        else sfx.cancel();
      } else if (clicked.side === 'dusk' && canStrike(game, game.selected, clicked)) {
        showForecast(clicked);
      } else sfx.cancel();
      return;
    }
    if (game.mode === 'skillTarget') {
      if (game.skillTiles.has(key(x, y))) {
        const unit = game.selected;
        game.mode = 'idle';
        await useAreaSkill(unit, x, y);
      } else sfx.cancel();
    }
  },
  async button(id) {
    if (game.animating) return;
    const unit = game.selected;
    if (id === 'endTurn') { await endTurn(); return; }
    if (id === 'restart') { startBattle(); return; }
    if (id === 'confirmAttack') { await confirmAttack(); return; }
    if (id === 'cancelAttack') { actions.back(); return; }
    if (!unit || game.mode !== 'menu') return;
    if (id === 'attack') { sfx.confirm(); beginTargeting('attack'); }
    else if (id === 'heal') { sfx.confirm(); beginTargeting('heal'); }
    else if (id === 'wait') { sfx.confirm(); logLine(`${unit.name} holds position.`); await finishUnit(unit); }
    else if (id === 'skill') {
      const skill = CLASSES[unit.cls].skill;
      sfx.confirm();
      if (skill.kind === 'radiance') await useRadiance(unit);
      else if (skill.kind === 'volley' || skill.kind === 'nova') {
        const cls = CLASSES[unit.cls];
        const min = skill.kind === 'volley' ? 2 : 1, max = skill.kind === 'volley' ? 3 : 2;
        game.skillTiles = new Set();
        for (let ty = 0; ty < 9; ty++) for (let tx = 0; tx < 12; tx++) {
          const d = Math.abs(tx - unit.x) + Math.abs(ty - unit.y);
          if (d >= min && d <= max) game.skillTiles.add(key(tx, ty));
        }
        game.skillArea = skill.kind === 'volley'
          ? (tx, ty) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [tx + dx, ty + dy])
          : (tx, ty) => { const a = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) a.push([tx + dx, ty + dy]); return a; };
        game.mode = 'skillTarget';
        game.hint = `${skill.name}: click a violet tile — the gold tiles burn · Esc back`;
      } else {
        beginTargeting(skill.kind);   // heavy | charge | snare
      }
    }
  },
  back() {
    if (game.phase !== 'dawn' || game.animating) return;
    sfx.cancel();
    if (game.mode === 'forecast') { beginTargeting(game.pendingAction); return; }
    if (game.mode === 'target' || game.mode === 'skillTarget') { openMenu(game.selected); return; }
    if (game.mode === 'menu') {
      const unit = game.selected;
      if (game.origin && (unit.x !== game.origin.x || unit.y !== game.origin.y)) {
        unit.x = game.origin.x; unit.y = game.origin.y;
        unit.px = unit.x; unit.py = unit.y; unit.movedTiles = 0;
        selectUnit(unit);
      } else deselect();
      return;
    }
    if (game.mode === 'move') deselect();
  },
  nextUnit() {
    if (game.phase !== 'dawn' || game.animating) return;
    const ready = living(game, 'dawn').filter(u => !u.acted);
    if (!ready.length) { game.hint = 'Everyone has acted — press E to end the turn'; return; }
    const idx = ready.indexOf(game.selected);
    selectUnit(ready[(idx + 1) % ready.length]);
  },
  menuShortcut(i) {
    if (game.mode !== 'menu') return;
    const item = (game.menuItems || [])[i];
    if (item && !item.disabled) actions.button(item.id);
  },
};

attachInput(canvas, game, actions);

// Screenshot staging (?shot=cover|nova|dusk|victory) freezes a real game
// state mid-action so the maker can photograph the game's own render.
const shot = params.get('shot');
if (shot) {
  game = stageShot(shot, seed);
  attachInput(canvas, game, actions);
  draw(ctx, game, 1400);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.banner) { game.banner.t += dt / 1.7; if (game.banner.t >= 1) game.banner = null; }
    for (const f of game.floaters) f.t += dt / 1.15;
    game.floaters = game.floaters.filter(f => f.t < 1.15);
    for (const p of game.particles) {
      p.t += dt / p.life; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    }
    game.particles = game.particles.filter(p => p.t < 1);
    for (const u of game.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 2.4);
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.2);
    draw(ctx, game, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
