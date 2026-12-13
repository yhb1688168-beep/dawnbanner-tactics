// shots.js — screenshot staging for Dawnbanner Tactics. Each scene is a real
// game state (real units, real ranges, real forecasts) frozen mid-action so
// the maker can photograph the game's own render: ?shot=cover|nova|dusk|victory

import { forecast, key, movementRange, newGame, weaponReach } from './board.js';
import { reinforcementWave } from './units.js';

function place(game, name, x, y, hp, acted = false) {
  const u = game.units.find(unit => unit.name === name);
  u.x = x; u.y = y; u.px = x; u.py = y;
  if (hp !== undefined) u.hp = hp;
  u.acted = acted;
  return u;
}
function embers(game, cx, cy, n, colour) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x: 20 + cx * 70 + 35 + (Math.sin(i * 2.7) * 46),
      y: 84 + cy * 70 + 20 + (Math.cos(i * 1.9) * 34),
      vx: 0, vy: 0, r: 2.4 + (i % 3), colour, t: 0.25, life: 1,
    });
  }
}

// The cover: turn 3, Bram holds the bridge, Wren on the hill has Vess in her
// sights — move tiles, strike tiles and the damage forecast all on screen.
function coverScene(game) {
  game.phase = 'dawn'; game.turn = 3;
  place(game, 'Bram', 7, 4, 24);
  place(game, 'Sera', 5, 6, 30, true);
  place(game, 'Ilya', 5, 3, 19);
  place(game, 'Mira', 5, 4, 25);
  place(game, 'Tomas', 6, 4, 21, true);
  const wren = place(game, 'Wren', 6, 2, 24);
  place(game, 'Ghor', 8, 4, 15);
  place(game, 'Skarn', 9, 5, 25);
  place(game, 'Vess', 9, 3, 23);
  const hulda = place(game, 'Hulda', 9, 2, 34);
  place(game, 'Mother Umbra', 10, 1, 21);
  place(game, 'Ashfang', 8, 6, 12);
  place(game, 'Pell', 10, 6, 25);
  place(game, 'Captain Vex', 10, 0, 34);
  game.selected = wren;
  game.origin = { x: 6, y: 2 };
  game.moveTiles = movementRange(game, wren);
  game.attackTiles = weaponReach(game, wren);
  game.pendingAction = 'attack';
  game.targetUnit = hulda;
  game.forecastData = forecast(game, wren, hulda);
  game.mode = 'forecast';
  game.cursor = { x: 9, y: 2 }; game.hover = { x: 9, y: 2 };
  game.floaters.push({ x: 8, y: 4, text: '−9', kind: 'dmg', t: 0.3 });
  game.floaters.push({ x: 7, y: 4, text: '+6', kind: 'heal', t: 0.45 });
  embers(game, 5, 3, 9, '#ff9a3c');
  game.log = ['Bram holds the bridge against Ghor!', 'Mira heals Bram for 6.'];
  game.hint = 'Wren on the hill: +1 range — Hulda\u2019s maul cannot reach her';
  return game;
}

// Ilya on the bridge, Ember Nova aimed into the raider knot on the far bank.
function novaScene(game) {
  game.phase = 'dawn'; game.turn = 4;
  place(game, 'Bram', 6, 4, 27, true);
  place(game, 'Sera', 6, 6, 24);
  place(game, 'Wren', 6, 2, 24, true);
  place(game, 'Mira', 5, 5, 22);
  place(game, 'Tomas', 6, 3, 29);
  const ilya = place(game, 'Ilya', 7, 4, 22);
  place(game, 'Ghor', 8, 4, 20);
  place(game, 'Skarn', 9, 5, 25);
  place(game, 'Vess', 9, 3, 23);
  place(game, 'Hulda', 10, 4, 36);
  place(game, 'Mother Umbra', 10, 1, 21);
  place(game, 'Ashfang', 8, 6, 18);
  place(game, 'Pell', 10, 6, 25);
  place(game, 'Captain Vex', 10, 0, 34);
  game.selected = ilya;
  game.skillTiles = new Set();
  for (let ty = 0; ty < 9; ty++) for (let tx = 0; tx < 12; tx++) {
    const d = Math.abs(tx - ilya.x) + Math.abs(ty - ilya.y);
    if (d >= 1 && d <= 2) game.skillTiles.add(key(tx, ty));
  }
  game.skillArea = (tx, ty) => {
    const a = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) a.push([tx + dx, ty + dy]);
    return a;
  };
  game.mode = 'skillTarget';
  game.cursor = { x: 9, y: 4 }; game.hover = { x: 9, y: 4 };
  embers(game, 9, 4, 16, '#ff7b3f');
  game.log = ['Ilya steps onto the bridge, tome open…', 'The raiders bunch up on the far bank.'];
  game.hint = 'Ember Nova: click a violet tile — the gold 3×3 burns friend and foe';
  return game;
}

// Enemy phase: the banner drops, wolves pour in, Ghor lunges at Bram.
function duskScene(game) {
  game.phase = 'dusk'; game.turn = 4;
  place(game, 'Bram', 7, 4, 18);
  place(game, 'Sera', 6, 5, 26, true);
  place(game, 'Wren', 6, 2, 24, true);
  place(game, 'Ilya', 5, 3, 15, true);
  place(game, 'Mira', 5, 4, 25, true);
  place(game, 'Tomas', 6, 4, 21, true);
  const ghor = place(game, 'Ghor', 8, 4, 15);
  ghor.lungeX = -17;
  place(game, 'Skarn', 9, 5, 25);
  place(game, 'Vess', 10, 3, 16);
  place(game, 'Hulda', 9, 2, 34);
  place(game, 'Mother Umbra', 10, 1, 21);
  place(game, 'Ashfang', 8, 6, 12);
  place(game, 'Pell', 10, 6, 25);
  place(game, 'Captain Vex', 10, 0, 34);
  for (const wolf of reinforcementWave()) game.units.push(wolf);
  game.selected = ghor;
  game.banner = { text: '☾ ENEMY PHASE', sub: 'Dusk wolves burst from the eastern pines!', t: 0.35 };
  const bram = game.units.find(u => u.name === 'Bram');
  bram.flash = 0.65;
  game.floaters.push({ x: 7, y: 4, text: '−8', kind: 'dmg', t: 0.25 });
  game.floaters.push({ x: 6, y: 2, text: 'Missed — Hill cover!', kind: 'miss', t: 0.5 });
  embers(game, 7, 4, 10, '#ff8a5c');
  game.log = ['Ghor hits Bram for 8.', 'Vess shoots at Wren: Missed — Hill cover!'];
  game.hint = 'Enemy phase — the captain holds his fort; the wolves do not';
  return game;
}

// The vale retaken: grade S over the dawn company standing on the far bank.
function victoryScene(game) {
  game.phase = 'over'; game.turn = 7;
  place(game, 'Bram', 9, 1, 16);
  place(game, 'Sera', 10, 3, 22);
  place(game, 'Wren', 9, 3, 24);
  place(game, 'Ilya', 8, 4, 12);
  place(game, 'Mira', 8, 3, 25);
  const tomas = place(game, 'Tomas', 7, 4, 0);
  tomas.alive = false;
  for (const u of game.units) if (u.side === 'dusk') { u.alive = false; u.hp = 0; }
  game.stats = { kills: 10, dawnLost: 1, damageDealt: 214 };
  game.result = { win: true, grade: 'S',
    text: 'The bridge is ours and Sunspire Vale sees another dawn.' };
  game.log = ['Captain Vex has fallen!', 'The raiders break and run.'];
  game.hint = '';
  return game;
}

export function stageShot(name, seed) {
  const game = newGame(seed);
  if (name === 'nova') return novaScene(game);
  if (name === 'dusk') return duskScene(game);
  if (name === 'victory') return victoryScene(game);
  return coverScene(game);
}
