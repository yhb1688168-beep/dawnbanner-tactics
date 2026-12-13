// input.js — mouse and keyboard for Dawnbanner Tactics: pixel-to-tile picking,
// panel button hit-tests, and the full keyboard command set (arrows/WASD
// cursor, Enter select, Tab next unit, E end turn, Esc step back).

import { BX, BY, TILE, panelButtons } from './render.js';
import { COLS, ROWS } from './terrain.js';

export function tileFromPixel(px, py) {
  const x = Math.floor((px - BX) / TILE), y = Math.floor((py - BY) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function buttonFromPixel(game, px, py) {
  for (const b of panelButtons(game)) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
  }
  return null;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

export function attachInput(canvas, game, actions) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(canvas, event);
    game.mouse = p;
    const tile = tileFromPixel(p.x, p.y);
    game.hover = tile;
    if (tile) game.cursor = { ...tile };
    actions.hover(tile);
  });
  canvas.addEventListener('mouseleave', () => { game.hover = null; game.mouse = null; });
  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    if (game.phase === 'title' || game.phase === 'over') { actions.anyPress(); return; }
    const button = buttonFromPixel(game, p.x, p.y);
    if (button && !button.disabled) { actions.button(button.id); return; }
    const tile = tileFromPixel(p.x, p.y);
    if (tile) actions.tile(tile.x, tile.y);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    actions.back();
  });
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    };
    if (game.phase === 'title' || game.phase === 'over') {
      if (k === 'enter' || k === ' ') { event.preventDefault(); actions.anyPress(); }
      return;
    }
    if (moves[k]) {
      event.preventDefault();
      const [dx, dy] = moves[k];
      game.cursor.x = Math.max(0, Math.min(COLS - 1, game.cursor.x + dx));
      game.cursor.y = Math.max(0, Math.min(ROWS - 1, game.cursor.y + dy));
      game.hover = { ...game.cursor };
      actions.hover(game.cursor);
    } else if (k === 'enter' || k === ' ') {
      event.preventDefault();
      if (game.mode === 'forecast') actions.button('confirmAttack');
      else actions.tile(game.cursor.x, game.cursor.y);
    } else if (k === 'escape') actions.back();
    else if (k === 'tab') { event.preventDefault(); actions.nextUnit(); }
    else if (k === 'e') actions.button('endTurn');
    else if (k === 'r') actions.button('restart');
    else if (k === '1') actions.menuShortcut(0);
    else if (k === '2') actions.menuShortcut(1);
    else if (k === '3') actions.menuShortcut(2);
    else if (k === '4') actions.menuShortcut(3);
  });
}
