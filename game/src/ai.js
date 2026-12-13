// ai.js — how the Dusk Raiders think: each raider picks the dawn unit it can
// hurt most, weighs terrain cover and counterattacks, and the captain holds
// his fort until the company comes to him.

import { CLASSES } from './units.js';
import { canStrike, dist, forecast, key, living, movementRange, weaponReach } from './board.js';

// Score one (destination, target) pair for a raider. Damage and kills pay,
// standing in cover pays, eating a counterattack costs, and the boss is
// worth more to protect than a wolf is to spend.
function scoreOption(game, raider, dest, target) {
  const f = forecast(game, raider, target);
  let score = f.damage * (f.hit / 100) * 10;
  if (f.damage >= target.hp) score += 260;                       // secure the kill
  if (CLASSES[target.cls].healer) score += 55;                   // hunt the cleric
  if (target.cls === 'mage' || target.cls === 'archer') score += 30;
  if (f.counter) score -= f.counter.damage * (f.counter.hit / 100) * 7;
  const reach = weaponReach(game, raider, dest.x, dest.y);
  if (!reach.has(key(target.x, target.y))) score -= 400;
  return score;
}

export function planRaiderTurn(game, raider) {
  const dawn = living(game, 'dawn');
  if (!dawn.length) return null;
  const range = movementRange(game, raider);
  // The captain holds his fort while his raiders stand; alone, he comes out.
  const boss = CLASSES[raider.cls].boss && living(game, 'dusk').length > 1;
  let best = null;

  for (const dest of range.values()) {
    for (const target of dawn) {
      if (!canStrike(game, raider, target, dest.x, dest.y)) continue;
      // The captain only leaves his fort for a killing blow in reach.
      if (boss && (dest.x !== raider.x || dest.y !== raider.y)) {
        const f = forecast(game, raider, target);
        if (f.damage < target.hp) continue;
      }
      const score = scoreOption(game, raider, dest, target)
        + (dest.x === raider.x && dest.y === raider.y ? 12 : 0);
      if (!best || score > best.score) best = { dest, target, score };
    }
  }
  if (best) return { moveTo: best.dest, target: best.target };

  // Nobody in reach: advance on the nearest dawn unit, preferring cover.
  // The captain stays put and lets the company come.
  if (boss) return { moveTo: null, target: null };
  let bestDest = null, bestScore = -Infinity;
  for (const dest of range.values()) {
    const nearest = Math.min(...dawn.map(u => Math.abs(u.x - dest.x) + Math.abs(u.y - dest.y)));
    let score = -nearest * 16;
    const kind = game.map[dest.y][dest.x];
    if (kind === 'forest' || kind === 'fort') score += 26;
    if (kind === 'hill') score += 14;
    if (kind === 'bridge') score -= 18;      // exposed on the planks
    // Wolves range ahead; crossbows keep their distance.
    if (raider.cls === 'crossbow' && nearest < 2) score -= 60;
    if (score > bestScore) { bestScore = score; bestDest = dest; }
  }
  const moved = bestDest && (bestDest.x !== raider.x || bestDest.y !== raider.y);
  return { moveTo: moved ? bestDest : null, target: null };
}

export function raiderOrder(game) {
  // Wolves and raiders first, shooters next, the captain last.
  const rank = { wolf: 0, raider: 1, brute: 2, crossbow: 3, hexer: 3, captain: 4 };
  return living(game, 'dusk').sort((a, b) => (rank[a.cls] ?? 2) - (rank[b.cls] ?? 2) || dist(a, { x: 0, y: 4 }) - dist(b, { x: 0, y: 4 }));
}
