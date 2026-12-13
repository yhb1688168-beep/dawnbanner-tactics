// board.js — the rules of Dawnbanner Tactics: game state, movement ranges and
// paths, weapon reach, and the combat maths behind every damage forecast.

import { COLS, ROWS, buildMap, terrainAt } from './terrain.js';
import { CLASSES, openingDeployment, reinforcementWave } from './units.js';

export function newGame(seed = 1) {
  let s = seed >>> 0 || 1;
  return {
    map: buildMap(),
    units: openingDeployment(),
    turn: 1,
    phase: 'title',           // title | dawn | dusk | over
    selected: null,           // unit being ordered
    mode: 'idle',             // idle | move | menu | target | skillTarget | forecast
    cursor: { x: 2, y: 4 },
    hover: null,
    moveTiles: new Map(),     // "x,y" -> {cost, path:[{x,y}]}
    attackTiles: new Set(),
    targetUnit: null,
    skillTiles: new Set(),
    log: ['The Dusk Raiders hold Sunspire bridge. Rout them all!'],
    banner: null,             // {text, sub, t} phase banner
    floaters: [],             // damage numbers, MISS, heals
    particles: [],
    shake: 0,
    stats: { kills: 0, dawnLost: 0, damageDealt: 0 },
    result: null,             // {win, grade, text}
    reinforced: false,
    animating: false,
    rng: () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; },
  };
}

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function unitAt(game, x, y) {
  return game.units.find(u => u.alive && u.x === x && u.y === y) || null;
}
export function living(game, side) {
  return game.units.filter(u => u.alive && u.side === side);
}

// Dijkstra over terrain costs. Allies may be passed through, foes block,
// and nobody may stop on an occupied tile.
export function movementRange(game, unit) {
  const cls = CLASSES[unit.cls];
  const budget = unit.rooted ? 0 : cls.mov;
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [] }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0, path: [] }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const t = terrainAt(game.map, nx, ny);
      if (!t.passable) continue;
      const occupant = unitAt(game, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + t.move;
      if (cost > budget) continue;
      const k = key(nx, ny);
      if (best.has(k) && best.get(k).cost <= cost) continue;
      const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
      best.set(k, node);
      queue.push(node);
    }
  }
  for (const [k, node] of [...best]) {
    const occupant = unitAt(game, node.x, node.y);
    if (occupant && occupant !== unit) best.delete(k);
  }
  return best;
}

// Every tile a unit could strike from where it stands (hill extends reach).
export function weaponReach(game, unit, fromX = unit.x, fromY = unit.y) {
  const cls = CLASSES[unit.cls];
  const bonus = terrainAt(game.map, fromX, fromY).rangeBonus;
  const tiles = new Set();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= cls.minRange && d <= cls.maxRange + bonus) tiles.add(key(x, y));
  }
  return tiles;
}

export function canStrike(game, attacker, defender, fromX = attacker.x, fromY = attacker.y) {
  const d = Math.abs(defender.x - fromX) + Math.abs(defender.y - fromY);
  const cls = CLASSES[attacker.cls];
  const bonus = terrainAt(game.map, fromX, fromY).rangeBonus;
  return d >= cls.minRange && d <= cls.maxRange + bonus;
}

// The forecast both sides see before committing: damage, hit chance, crit,
// and whether the defender strikes back. Terrain cover is spelled out so a
// miss never feels like the game cheated.
export function forecast(game, attacker, defender, opts = {}) {
  const a = CLASSES[attacker.cls], d = CLASSES[defender.cls];
  const ground = terrainAt(game.map, defender.x, defender.y);
  const magic = a.magic;
  let power = a.atk + (opts.bonusDamage || 0);
  const soak = magic ? Math.floor(d.def / 2) : d.def + (opts.ignoreTerrainDef ? 0 : ground.def);
  const damage = Math.max(1, power - soak);
  const hit = Math.max(35, Math.min(100, 88 + (a.spd - d.spd) * 2 - ground.avoid));
  const crit = a.crit;
  const counter = !opts.noCounter && defender.alive && canStrike(game, defender, attacker)
    ? forecast(game, defender, attacker, { noCounter: true }) : null;
  return { damage, hit, crit, counter, cover: ground.avoid, groundName: ground.name };
}

export function rollStrike(game, attacker, defender, opts = {}) {
  const f = forecast(game, attacker, defender, opts);
  const hitRoll = game.rng() * 100;
  if (hitRoll >= f.hit) {
    return { hit: false, damage: 0, crit: false,
             why: f.cover > 0 ? `Missed — ${f.groundName} cover!` : 'Missed!' };
  }
  const crit = game.rng() * 100 < f.crit;
  const damage = crit ? Math.round(f.damage * 1.6) : f.damage;
  return { hit: true, damage, crit, why: crit ? 'Critical!' : '' };
}

export function applyDamage(game, unit, damage) {
  unit.hp = Math.max(0, unit.hp - damage);
  unit.flash = 1;
  if (unit.hp <= 0 && unit.alive) {
    unit.alive = false;
    if (unit.side === 'dusk') game.stats.kills++;
    else game.stats.dawnLost++;
    game.log.push(`${unit.name} has fallen!`);
    return true;
  }
  return false;
}

// Start-of-phase upkeep: fort and village mend their guest, cooldowns tick,
// roots wear off after the rooted unit's side has had its phase.
export function phaseUpkeep(game, side) {
  for (const u of living(game, side)) {
    u.acted = false;
    u.movedTiles = 0;
    if (u.skillCd > 0) u.skillCd--;
    const heal = terrainAt(game.map, u.x, u.y).heal;
    if (heal > 0 && u.hp < u.maxHp) {
      const gained = Math.min(heal, u.maxHp - u.hp);
      u.hp += gained;
      game.floaters.push({ x: u.x, y: u.y, text: '+' + gained, kind: 'heal', t: 0 });
    }
  }
}

export function maybeReinforce(game) {
  if (game.turn === 4 && !game.reinforced) {
    game.reinforced = true;
    for (const wolf of reinforcementWave()) {
      if (!unitAt(game, wolf.x, wolf.y)) game.units.push(wolf);
    }
    game.banner = { text: 'REINFORCEMENTS', sub: 'Dusk wolves burst from the eastern pines!', t: 0 };
    game.log.push('Dusk wolves burst from the eastern pines!');
    return true;
  }
  return false;
}

export function checkEnd(game) {
  if (living(game, 'dusk').length === 0) {
    const survivors = living(game, 'dawn').length;
    const grade = game.turn <= 7 && survivors >= 5 ? 'S'
      : game.turn <= 9 && survivors >= 4 ? 'A'
      : survivors >= 3 ? 'B' : 'C';
    game.result = { win: true, grade,
      text: `The bridge is ours and Sunspire Vale sees another dawn.` };
    game.phase = 'over';
    return true;
  }
  if (living(game, 'dawn').length === 0) {
    game.result = { win: false, grade: '—',
      text: 'The banner falls. Dusk keeps the vale… this time.' };
    game.phase = 'over';
    return true;
  }
  return false;
}
