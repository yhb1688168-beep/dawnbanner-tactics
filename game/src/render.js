// render.js — everything Dawnbanner Tactics draws: the vale and its terrain,
// twelve distinct unit silhouettes, range overlays that never hide the board,
// the turn-order strip, unit cards, damage forecasts and end screens.

import { COLS, ROWS, TERRAIN, terrainKindAt } from './terrain.js';
import { CLASSES } from './units.js';
import { key, living, unitAt } from './board.js';

export const TILE = 70;
export const BX = 20, BY = 84;              // board origin
export const PANEL_X = 876, PANEL_W = 384;  // side panel
export const W = 1280, H = 800;

const FONT = "'Trebuchet MS','Segoe UI',Verdana,sans-serif";
const INK = '#241a3d';
const DAWN = { main: '#0e7c86', dark: '#0a5560', trim: '#f6c453', cloth: '#17a2b8' };
const DUSK = { main: '#7b2d8b', dark: '#4c1d5e', trim: '#ff7b3f', cloth: '#9b3fae' };

function hash(x, y, n = 0) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, colour = '#fff', align = 'left', weight = 'bold') {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = colour; c.fillText(s, x, y);
}
function outlined(c, s, x, y, size, colour, align = 'center') {
  c.font = `bold ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = Math.max(3, size / 6); c.strokeStyle = 'rgba(24,14,44,.9)';
  c.strokeText(s, x, y); c.fillStyle = colour; c.fillText(s, x, y);
}

// ---------------------------------------------------------------- terrain
function drawTile(c, kind, x, y, t) {
  const px = BX + x * TILE, py = BY + y * TILE;
  const checker = (x + y) % 2 === 0;
  // grass base under everything except water
  c.fillStyle = checker ? '#79c25e' : '#6db653';
  c.fillRect(px, py, TILE, TILE);
  for (let i = 0; i < 5; i++) {
    const gx = px + 6 + hash(x, y, i) * (TILE - 12), gy = py + 6 + hash(y, x, i + 9) * (TILE - 12);
    c.fillStyle = hash(x, y, i + 20) > 0.82 ? '#ffd94d' : 'rgba(46,110,40,.5)';
    c.beginPath(); c.arc(gx, gy, hash(x, y, i + 30) > 0.82 ? 2.2 : 1.6, 0, 6.29); c.fill();
  }
  if (kind === 'road' || kind === 'bridge') {
    if (kind === 'bridge') drawRiver(c, px, py, x, y, t);
    c.fillStyle = kind === 'bridge' ? '#a9743f' : '#e3c98f';
    c.fillRect(px, py + 14, TILE, TILE - 28);
    c.fillStyle = kind === 'bridge' ? '#8a5a2e' : '#d4b878';
    for (let i = 0; i < 4; i++) c.fillRect(px + i * 18 + 2, py + 14, 3, TILE - 28);
    if (kind === 'bridge') {
      c.fillStyle = '#6e451f';
      c.fillRect(px, py + 10, TILE, 6); c.fillRect(px, py + TILE - 16, TILE, 6);
    }
  } else if (kind === 'river') {
    drawRiver(c, px, py, x, y, t);
  } else if (kind === 'forest') {
    c.fillStyle = 'rgba(28,84,44,.35)'; c.fillRect(px, py, TILE, TILE);
    pine(c, px + 20, py + 46, 1.0); pine(c, px + 48, py + 40, 1.25); pine(c, px + 34, py + 58, 0.85);
  } else if (kind === 'hill') {
    c.fillStyle = '#c9a45c';
    c.beginPath(); c.ellipse(px + 35, py + 52, 30, 20, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#dcb96e';
    c.beginPath(); c.ellipse(px + 35, py + 46, 21, 14, 0, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(122,84,32,.55)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(px + 35, py + 52, 30, 20, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.beginPath(); c.ellipse(px + 35, py + 46, 21, 14, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  } else if (kind === 'peak') {
    c.fillStyle = '#8d93a8';
    c.beginPath(); c.moveTo(px + 4, py + 64); c.lineTo(px + 35, py + 8); c.lineTo(px + 66, py + 64); c.closePath(); c.fill();
    c.fillStyle = '#6f7590';
    c.beginPath(); c.moveTo(px + 35, py + 8); c.lineTo(px + 66, py + 64); c.lineTo(px + 35, py + 64); c.closePath(); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.moveTo(px + 26, py + 24); c.lineTo(px + 35, py + 8); c.lineTo(px + 44, py + 24);
    c.lineTo(px + 39, py + 20); c.lineTo(px + 35, py + 26); c.lineTo(px + 30, py + 20); c.closePath(); c.fill();
  } else if (kind === 'village') {
    c.fillStyle = '#f3e2c2'; c.fillRect(px + 14, py + 34, 42, 28);
    c.fillStyle = '#c0392b';
    c.beginPath(); c.moveTo(px + 8, py + 36); c.lineTo(px + 35, py + 14); c.lineTo(px + 62, py + 36); c.closePath(); c.fill();
    c.fillStyle = '#7a4a21'; c.fillRect(px + 30, py + 46, 10, 16);
    c.fillStyle = '#ffe27a'; c.fillRect(px + 19, py + 42, 8, 8); c.fillRect(px + 44, py + 42, 8, 8);
    c.strokeStyle = 'rgba(90,50,20,.6)'; c.lineWidth = 1.5;
    c.strokeRect(px + 19, py + 42, 8, 8); c.strokeRect(px + 44, py + 42, 8, 8);
  } else if (kind === 'fort') {
    c.fillStyle = '#9aa3b8'; c.fillRect(px + 8, py + 22, 54, 42);
    c.fillStyle = '#7e879e';
    for (let i = 0; i < 4; i++) c.fillRect(px + 8 + i * 15, py + 12, 10, 14);
    c.fillStyle = '#5d657c'; c.fillRect(px + 28, py + 40, 14, 24);
    c.strokeStyle = 'rgba(40,46,66,.5)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(px + 8, py + 36); c.lineTo(px + 62, py + 36); c.stroke();
    c.beginPath(); c.moveTo(px + 8, py + 50); c.lineTo(px + 62, py + 50); c.stroke();
    // dusk banner over the gate
    c.strokeStyle = '#3a2c14'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(px + 35, py + 26); c.lineTo(px + 35, py + 2); c.stroke();
    c.fillStyle = DUSK.main;
    c.beginPath(); c.moveTo(px + 35, py + 2); c.lineTo(px + 54, py + 7); c.lineTo(px + 35, py + 13); c.closePath(); c.fill();
    c.fillStyle = DUSK.trim; c.beginPath(); c.arc(px + 41, py + 7.5, 2.6, 0, 6.29); c.fill();
  }
  c.strokeStyle = 'rgba(30,60,30,.28)'; c.lineWidth = 1;
  c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}
function drawRiver(c, px, py, x, y, t) {
  const g = c.createLinearGradient(px, py, px + TILE, py);
  g.addColorStop(0, '#2e9fd8'); g.addColorStop(0.5, '#4fc3f7'); g.addColorStop(1, '#2e9fd8');
  c.fillStyle = g; c.fillRect(px, py, TILE, TILE);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const wy = py + 16 + i * 20 + Math.sin(t / 500 + x + i * 2) * 2;
    const wx = px + 8 + ((hash(x, y, i) * 30 + t / 60) % 34);
    c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 7, wy - 4, wx + 14, wy); c.stroke();
  }
}
function pine(c, cx, baseY, s) {
  c.fillStyle = '#6e451f'; c.fillRect(cx - 2.5 * s, baseY - 8 * s, 5 * s, 9 * s);
  const greens = ['#1e6b3a', '#258047', '#2f9e57'];
  for (let i = 0; i < 3; i++) {
    const w = (26 - i * 6) * s, top = baseY - (16 + i * 11) * s;
    c.fillStyle = greens[i];
    c.beginPath(); c.moveTo(cx - w / 2, baseY - i * 10 * s); c.lineTo(cx, top); c.lineTo(cx + w / 2, baseY - i * 10 * s);
    c.closePath(); c.fill();
  }
}

// ---------------------------------------------------------------- units
// One chunky figure per class, drawn facing right; dusk units are mirrored.
export function drawFigure(c, cls, side, cx, baseY, s = 1, t = 0) {
  const pal = side === 'dawn' ? DAWN : DUSK;
  const skin = '#f2c094';
  c.save();
  c.translate(cx, baseY);
  if (side === 'dusk') c.scale(-s, s); else c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const body = (w, h, colour) => {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(-w / 2, 0); c.lineTo(-w / 2 + 3, -h); c.quadraticCurveTo(0, -h - 5, w / 2 - 3, -h);
    c.lineTo(w / 2, 0); c.closePath(); c.fill();
  };
  const head = (r, y) => { c.fillStyle = skin; c.beginPath(); c.arc(0, y, r, 0, 6.29); c.fill(); };
  const eye = (x, y) => { c.fillStyle = INK; c.beginPath(); c.arc(x, y, 1.7, 0, 6.29); c.fill(); };
  const belt = (y, w) => { c.fillStyle = pal.trim; c.fillRect(-w / 2, y, w, 4); };

  if (cls === 'wolf') {
    c.fillStyle = '#4a4360';
    c.beginPath(); c.ellipse(-2, -16, 20, 10, 0, 0, 6.29); c.fill();           // haunch
    c.beginPath(); c.arc(16, -24, 9, 0, 6.29); c.fill();                        // head
    c.beginPath(); c.moveTo(20, -20); c.lineTo(30, -16); c.lineTo(20, -13); c.closePath(); c.fill(); // snout
    c.fillStyle = '#37304d';
    c.beginPath(); c.moveTo(10, -31); c.lineTo(13, -40); c.lineTo(17, -31); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(17, -32); c.lineTo(21, -40); c.lineTo(24, -31); c.closePath(); c.fill();
    c.strokeStyle = '#4a4360'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(-20, -20); c.quadraticCurveTo(-30, -26, -28, -34 + Math.sin(t / 160) * 3); c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#37304d';
    for (const lx of [-14, -6, 8, 15]) { c.beginPath(); c.moveTo(lx, -10); c.lineTo(lx, 0); c.stroke(); }
    c.fillStyle = '#ffb03a'; c.beginPath(); c.arc(19, -25, 2.2, 0, 6.29); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.moveTo(26, -15); c.lineTo(28, -10); c.lineTo(24, -13); c.closePath(); c.fill();
  } else if (cls === 'cavalier') {
    c.fillStyle = '#8a5a33';                                                     // horse
    c.beginPath(); c.ellipse(-4, -20, 21, 11, 0, 0, 6.29); c.fill();
    c.beginPath(); c.moveTo(10, -26); c.lineTo(24, -40); c.lineTo(30, -34); c.lineTo(18, -18); c.closePath(); c.fill();
    c.fillStyle = '#6e451f';
    c.beginPath(); c.moveTo(12, -28); c.lineTo(24, -42); c.lineTo(27, -38); c.lineTo(17, -24); c.closePath(); c.fill();
    c.strokeStyle = '#6e451f'; c.lineWidth = 5;
    for (const lx of [-18, -10, 6, 13]) { c.beginPath(); c.moveTo(lx, -12); c.lineTo(lx + (lx > 0 ? 2 : -2), 0); c.stroke(); }
    c.beginPath(); c.moveTo(-24, -24); c.quadraticCurveTo(-32, -14, -29, -4); c.stroke();
    c.fillStyle = pal.main; c.fillRect(-14, -30, 20, 12);                        // caparison
    c.fillStyle = pal.trim; c.fillRect(-14, -20, 20, 3);
    body(17, 20, pal.cloth); c.translate(0, -26);                                // rider (raised)
    c.fillStyle = pal.cloth;
    c.beginPath(); c.moveTo(-8, 26); c.lineTo(-6, 6); c.quadraticCurveTo(0, 2, 7, 6); c.lineTo(9, 26); c.closePath(); c.fill();
    head(7.5, -2); eye(3.5, -2);
    c.fillStyle = '#c0c8d8'; c.beginPath(); c.arc(0, -4, 8, Math.PI, 0); c.fill(); // helm
    c.fillStyle = pal.trim; c.fillRect(-8, -5, 16, 3);
    c.strokeStyle = '#d9dee8'; c.lineWidth = 3.4;                                // lance
    c.beginPath(); c.moveTo(6, 12); c.lineTo(34, -6); c.stroke();
    c.fillStyle = pal.trim;
    c.beginPath(); c.moveTo(20, 1); c.lineTo(30, -4); c.lineTo(21, 7); c.closePath(); c.fill();
  } else {
    const big = cls === 'brute' || cls === 'captain';
    const bw = big ? 34 : 26, bh = big ? 34 : 30;
    if (cls === 'captain') {                                                     // cape
      c.fillStyle = '#c0392b';
      c.beginPath(); c.moveTo(-6, -bh); c.lineTo(-24, 0); c.lineTo(-4, 0); c.closePath(); c.fill();
    }
    body(bw, bh, cls === 'cleric' ? '#f7f3e8' : cls === 'archer' || cls === 'warden' ? '#3d7a44' : pal.main);
    belt(-12, bw - 6);
    head(big ? 10 : 9, -bh - 8); eye(4, -bh - 8);
    if (cls === 'knight' || cls === 'captain') {
      c.fillStyle = cls === 'captain' ? '#2c2c3a' : '#c0c8d8';
      c.beginPath(); c.arc(0, -bh - 10, 10.5, Math.PI * 0.95, Math.PI * 2.05); c.fill();
      c.fillRect(-10.5, -bh - 11, 21, 4);
      c.fillStyle = cls === 'captain' ? '#ff7b3f' : pal.trim;                    // plume / horns
      if (cls === 'captain') {
        c.beginPath(); c.moveTo(-9, -bh - 16); c.quadraticCurveTo(-18, -bh - 26, -13, -bh - 30);
        c.quadraticCurveTo(-8, -bh - 24, -5, -bh - 18); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(9, -bh - 16); c.quadraticCurveTo(18, -bh - 26, 13, -bh - 30);
        c.quadraticCurveTo(8, -bh - 24, 5, -bh - 18); c.closePath(); c.fill();
      } else {
        c.beginPath(); c.ellipse(-2, -bh - 22, 11, 4.5, -0.5, 0, 6.29); c.fill();
      }
      // shield + sword
      c.fillStyle = pal.dark;
      c.beginPath(); c.moveTo(-16, -26); c.lineTo(-6, -26); c.lineTo(-6, -10);
      c.quadraticCurveTo(-11, -4, -16, -10); c.closePath(); c.fill();
      c.fillStyle = pal.trim; c.beginPath(); c.arc(-11, -17, 3.4, 0, 6.29); c.fill();
      c.strokeStyle = '#e8edf5'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(13, -16); c.lineTo(26, -34); c.stroke();
      c.strokeStyle = '#8a5a2e'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(10, -12); c.lineTo(14, -17); c.stroke();
    } else if (cls === 'archer' || cls === 'crossbow' || cls === 'warden') {
      c.fillStyle = cls === 'crossbow' ? '#3a3350' : '#2c5e33';                  // hood
      c.beginPath(); c.arc(0, -bh - 9, 11, Math.PI * 0.9, Math.PI * 2.1); c.fill();
      c.beginPath(); c.moveTo(-11, -bh - 9); c.lineTo(0, -bh - 24); c.lineTo(11, -bh - 9); c.closePath(); c.fill();
      if (cls === 'archer') {
        c.strokeStyle = '#8a5a2e'; c.lineWidth = 3.6;
        c.beginPath(); c.arc(15, -20, 15, -1.25, 1.25); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(15 + 15 * Math.cos(-1.25), -20 + 15 * Math.sin(-1.25));
        c.lineTo(15 + 15 * Math.cos(1.25), -20 + 15 * Math.sin(1.25)); c.stroke();
        c.strokeStyle = '#d9c9a8'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(2, -20); c.lineTo(27, -20); c.stroke();
      } else if (cls === 'crossbow') {
        c.strokeStyle = '#6e451f'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(4, -18); c.lineTo(28, -18); c.stroke();
        c.lineWidth = 3.4;
        c.beginPath(); c.arc(24, -18, 11, -1.35, 1.35); c.stroke();
      } else {
        c.strokeStyle = '#a9743f'; c.lineWidth = 3.6;                            // spear
        c.beginPath(); c.moveTo(8, -2); c.lineTo(20, -52); c.stroke();
        c.fillStyle = '#dfe6f2';
        c.beginPath(); c.moveTo(20, -60); c.lineTo(24, -48); c.lineTo(16, -48); c.closePath(); c.fill();
        c.fillStyle = '#7bc47f'; c.beginPath(); c.arc(15, -40, 4, 0, 6.29); c.fill();
      }
    } else if (cls === 'mage' || cls === 'hexer') {
      c.fillStyle = cls === 'mage' ? '#e67e22' : '#2e4a2e';                      // pointed hat
      c.beginPath(); c.moveTo(-13, -bh - 12); c.quadraticCurveTo(2, -bh - 44, 14, -bh - 38);
      c.quadraticCurveTo(6, -bh - 26, 12, -bh - 12); c.closePath(); c.fill();
      c.fillRect(-14, -bh - 14, 28, 4.5);
      c.strokeStyle = '#6e451f'; c.lineWidth = 3.6;                              // staff
      c.beginPath(); c.moveTo(15, 0); c.lineTo(18, -44); c.stroke();
      const glow = 0.75 + Math.sin(t / 240) * 0.25;
      c.fillStyle = cls === 'mage' ? `rgba(255,140,40,${glow})` : `rgba(120,255,140,${glow})`;
      c.beginPath(); c.arc(18, -48, 6.5, 0, 6.29); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(16, -50, 2.2, 0, 6.29); c.fill();
    } else if (cls === 'cleric') {
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(0, -bh - 9, 11, Math.PI * 0.9, Math.PI * 2.1); c.fill();
      c.fillStyle = pal.trim; c.fillRect(-11, -bh - 12, 22, 3.4);
      c.fillStyle = '#f6c453';                                                   // sun emblem
      c.beginPath(); c.arc(0, -20, 5, 0, 6.29); c.fill();
      c.strokeStyle = '#8a5a2e'; c.lineWidth = 3.4;                              // mace
      c.beginPath(); c.moveTo(12, -8); c.lineTo(20, -26); c.stroke();
      c.fillStyle = '#c0c8d8'; c.beginPath(); c.arc(21, -30, 6, 0, 6.29); c.fill();
      c.fillStyle = pal.trim; c.beginPath(); c.arc(21, -30, 2.6, 0, 6.29); c.fill();
    } else if (cls === 'raider') {
      c.fillStyle = '#5d657c';                                                   // horned helm
      c.beginPath(); c.arc(0, -bh - 10, 10.5, Math.PI * 0.95, Math.PI * 2.05); c.fill();
      c.fillStyle = '#e8dcc0';
      c.beginPath(); c.moveTo(-9, -bh - 15); c.quadraticCurveTo(-19, -bh - 20, -18, -bh - 28);
      c.quadraticCurveTo(-12, -bh - 22, -6, -bh - 18); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(9, -bh - 15); c.quadraticCurveTo(19, -bh - 20, 18, -bh - 28);
      c.quadraticCurveTo(12, -bh - 22, 6, -bh - 18); c.closePath(); c.fill();
      c.strokeStyle = '#6e451f'; c.lineWidth = 4;                                // axe
      c.beginPath(); c.moveTo(12, -6); c.lineTo(22, -34); c.stroke();
      c.fillStyle = '#aeb8cc';
      c.beginPath(); c.moveTo(22, -38); c.quadraticCurveTo(36, -34, 33, -20);
      c.quadraticCurveTo(27, -26, 21, -26); c.closePath(); c.fill();
    } else if (cls === 'brute') {
      c.fillStyle = '#5a3a22';                                                   // beard
      c.beginPath(); c.ellipse(2, -bh - 2, 9, 8, 0, 0, 6.29); c.fill();
      c.strokeStyle = '#6e451f'; c.lineWidth = 5;                                // maul
      c.beginPath(); c.moveTo(14, -8); c.lineTo(26, -38); c.stroke();
      c.fillStyle = '#7e879e'; rr(c, 18, -52, 17, 15, 3); c.fill();
      c.fillStyle = '#5d657c'; c.fillRect(18, -45, 17, 3);
    }
  }
  c.restore();
}

function drawUnit(c, game, u, t) {
  const cx = BX + u.px * TILE + TILE / 2 + (u.lungeX || 0);
  const baseY = BY + u.py * TILE + TILE - 9 + (u.lungeY || 0);
  const bob = Math.sin(t / 420 + u.bobSeed) * 1.6;
  // faction ring + shadow
  c.fillStyle = 'rgba(20,30,20,.30)';
  c.beginPath(); c.ellipse(cx, baseY + 3, 21, 6.5, 0, 0, 6.29); c.fill();
  c.strokeStyle = u.side === 'dawn' ? '#37d5e8' : '#ff5d8f';
  c.lineWidth = 3;
  c.beginPath(); c.ellipse(cx, baseY + 3, 22, 7, 0, 0, 6.29); c.stroke();
  if (game.selected === u && game.phase === 'dawn') {
    const pulse = 1 + Math.sin(t / 180) * 0.08;
    c.strokeStyle = '#ffd94d'; c.lineWidth = 3.5;
    c.beginPath(); c.ellipse(cx, baseY + 3, 26 * pulse, 8.5 * pulse, 0, 0, 6.29); c.stroke();
    const cy = baseY - 84 + Math.sin(t / 200) * 4;
    c.fillStyle = '#ffd94d';
    c.beginPath(); c.moveTo(cx - 9, cy); c.lineTo(cx + 9, cy); c.lineTo(cx, cy + 12); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
  }
  drawFigure(c, u.cls, u.side, cx, baseY + bob, u.cls === 'brute' || u.cls === 'captain' ? 1.12 : 1, t);
  if (u.flash > 0) {
    c.fillStyle = `rgba(255,60,60,${u.flash * 0.45})`;
    c.beginPath(); c.ellipse(cx, baseY - 26, 20, 30, 0, 0, 6.29); c.fill();
  }
  if (u.acted && u.side === 'dawn' && game.phase === 'dawn') {
    c.fillStyle = 'rgba(40,40,60,.42)';
    c.beginPath(); c.ellipse(cx, baseY - 26, 21, 32, 0, 0, 6.29); c.fill();
    text(c, '✓', cx + 15, baseY - 52, 17, '#b8f7c8', 'center');
  }
  if (u.rooted) text(c, '🌿', cx - 17, baseY - 50, 15, '#fff', 'center');
  // HP bar with numbers — readable at a glance, even shrunk
  const bw = 46, bx = cx - bw / 2, by = baseY + 8;
  c.fillStyle = 'rgba(20,14,36,.85)'; rr(c, bx - 2, by - 2, bw + 4, 13, 4); c.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? '#58d158' : frac > 0.25 ? '#ffb03a' : '#ff5252';
  if (frac > 0) { rr(c, bx, by, bw * frac, 9, 3); c.fill(); }
  text(c, `${u.hp}`, cx, by + 4.5, 10.5, '#ffffff', 'center');
  if (CLASSES[u.cls].boss) {
    const plateY = Math.max(BY + 4, baseY - 96);
    c.fillStyle = 'rgba(60,10,30,.88)'; rr(c, cx - 44, plateY, 88, 19, 9); c.fill();
    text(c, '☠ CAPTAIN VEX', cx, plateY + 10, 11.5, '#ffb3c8', 'center');
  }
}

// ---------------------------------------------------------------- overlays
function tileOverlay(c, x, y, fill, stroke) {
  const px = BX + x * TILE, py = BY + y * TILE;
  c.fillStyle = fill; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  c.strokeStyle = stroke; c.lineWidth = 2.4;
  c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
}

function drawOverlays(c, game, t) {
  if (game.mode === 'move' || game.mode === 'menu' || game.mode === 'target' || game.mode === 'forecast') {
    for (const node of game.moveTiles.values()) {
      if (game.selected && node.x === game.selected.x && node.y === game.selected.y) continue;
      tileOverlay(c, node.x, node.y, 'rgba(64,190,255,.30)', 'rgba(190,240,255,.95)');
    }
  }
  if (game.mode === 'target' || game.mode === 'forecast') {
    for (const k of game.attackTiles) {
      const [x, y] = k.split(',').map(Number);
      tileOverlay(c, x, y, 'rgba(255,70,70,.21)', 'rgba(255,150,150,.95)');
      const px = BX + x * TILE, py = BY + y * TILE;
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.beginPath(); c.arc(px + TILE / 2, py + TILE / 2, 3.2, 0, 6.29); c.fill();
    }
  }
  if (game.mode === 'skillTarget') {
    for (const k of game.skillTiles) {
      const [x, y] = k.split(',').map(Number);
      tileOverlay(c, x, y, 'rgba(190,110,255,.27)', 'rgba(235,205,255,.95)');
    }
    if (game.hover) {
      const area = game.skillArea ? game.skillArea(game.hover.x, game.hover.y) : [];
      for (const [x, y] of area) tileOverlay(c, x, y, 'rgba(255,190,60,.38)', '#ffd94d');
    }
  }
  // path preview to the hovered move tile
  if (game.mode === 'move' && game.hover && game.selected) {
    const node = game.moveTiles.get(key(game.hover.x, game.hover.y));
    if (node && node.path.length) {
      c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.setLineDash([2, 9]); c.lineCap = 'round';
      c.beginPath();
      c.moveTo(BX + game.selected.x * TILE + 35, BY + game.selected.y * TILE + 35);
      for (const p of node.path) c.lineTo(BX + p.x * TILE + 35, BY + p.y * TILE + 35);
      c.stroke(); c.setLineDash([]);
      const last = node.path[node.path.length - 1];
      c.fillStyle = '#ffd94d';
      c.beginPath(); c.arc(BX + last.x * TILE + 35, BY + last.y * TILE + 35, 7, 0, 6.29); c.fill();
      c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    }
  }
  if (game.hover && game.phase === 'dawn') {
    const px = BX + game.hover.x * TILE, py = BY + game.hover.y * TILE;
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3;
    c.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
  }
  const cur = game.cursor;
  if (game.phase === 'dawn' && (!game.hover || cur.x !== game.hover.x || cur.y !== game.hover.y)) {
    const px = BX + cur.x * TILE, py = BY + cur.y * TILE, L = 15;
    c.strokeStyle = '#ffd94d'; c.lineWidth = 3.4; c.lineCap = 'round';
    for (const [sx, sy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
      c.beginPath();
      c.moveTo(px + sx * TILE + dx * 3, py + sy * TILE + dy * (3 + L));
      c.lineTo(px + sx * TILE + dx * 3, py + sy * TILE + dy * 3);
      c.lineTo(px + sx * TILE + dx * (3 + L), py + sy * TILE + dy * 3);
      c.stroke();
    }
  }
}

// ---------------------------------------------------------------- HUD
function drawTopBar(c, game, t) {
  const g = c.createLinearGradient(0, 0, 0, 74);
  g.addColorStop(0, '#3a2766'); g.addColorStop(1, '#2a1c4e');
  c.fillStyle = g; c.fillRect(0, 0, W, 74);
  c.fillStyle = '#f6c453'; c.fillRect(0, 72, W, 2.5);
  text(c, '☀ DAWNBANNER', 20, 26, 25, '#ffe9a8');
  text(c, 'TACTICS', 20, 54, 17, '#b8a8e8');
  // turn + phase pill
  const phaseText = game.phase === 'dawn' ? 'PLAYER PHASE' : game.phase === 'dusk' ? 'ENEMY PHASE' : '—';
  c.fillStyle = game.phase === 'dawn' ? '#0e7c86' : '#7b2d8b';
  rr(c, 238, 14, 272, 46, 12); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.stroke();
  text(c, `TURN ${game.turn}`, 258, 37, 24, '#ffffff');
  text(c, phaseText, 494, 37, 17.5, game.phase === 'dawn' ? '#a8f0ff' : '#ffc4e0', 'right');
  // turn order strip: dawn company first, then the raiders; acted = dimmed
  text(c, 'TURN ORDER', 524, 18, 12.5, '#b8a8e8');
  const order = [...living(game, 'dawn'), ...game.units.filter(u => u.side === 'dawn' && !u.alive),
                 ...living(game, 'dusk'), ...game.units.filter(u => u.side === 'dusk' && !u.alive)];
  let cx = 524;
  for (const u of order) {
    const active = (game.phase === 'dawn' && u.side === 'dawn' && !u.acted && u.alive) ||
                   (game.phase === 'dusk' && u.side === 'dusk' && u.alive);
    c.fillStyle = u.side === 'dawn' ? 'rgba(23,162,184,.30)' : 'rgba(155,63,174,.32)';
    rr(c, cx, 28, 38, 40, 8); c.fill();
    c.strokeStyle = game.selected === u ? '#ffd94d' : active ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.18)';
    c.lineWidth = game.selected === u ? 3 : 1.6; c.stroke();
    c.save(); rr(c, cx, 28, 38, 40, 8); c.clip();
    if (!u.alive) c.globalAlpha = 0.35;
    else if (u.acted && u.side === 'dawn' && game.phase === 'dawn') c.globalAlpha = 0.45;
    drawFigure(c, u.cls, u.side, cx + 19, 66, 0.6, t);
    c.restore();
    if (!u.alive) { text(c, '✕', cx + 19, 48, 20, '#ff6b6b', 'center'); }
    cx += 43;
    if (cx > W - 60) break;
  }
}

export function panelButtons(game) {
  // Shared by render (draws them) and input (hit-tests them).
  const buttons = [];
  const x = PANEL_X + 18, w = PANEL_W - 36;
  if (game.mode === 'menu' && game.selected) {
    let y = 452;
    for (const item of game.menuItems || []) {
      buttons.push({ id: item.id, label: item.label, sub: item.sub, disabled: item.disabled, x, y, w, h: 46 });
      y += 54;
    }
  }
  if (game.phase === 'dawn' && game.mode === 'idle') {
    buttons.push({ id: 'endTurn', label: '⏭  END TURN', sub: 'Hand the vale to the raiders (E)', x, y: 452, w, h: 52 });
    buttons.push({ id: 'restart', label: '↺  Restart battle', sub: 'Same vale, fresh dawn (R)', x, y: 514, w, h: 44 });
  }
  if (game.mode === 'forecast') {
    buttons.push({ id: 'confirmAttack', label: '⚔  STRIKE!', sub: 'Commit (Enter)', x, y: 560, w: 168, h: 50 });
    buttons.push({ id: 'cancelAttack', label: '✕  Back', sub: 'Choose again (Esc)', x: x + 180, y: 560, w: 168, h: 50 });
  }
  return buttons;
}

function statBar(c, label, value, max, x, y, w, colour) {
  text(c, label, x, y, 13, '#cbbcf5');
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x + 44, y - 6, w, 12, 5); c.fill();
  c.fillStyle = colour; rr(c, x + 44, y - 6, Math.max(8, w * Math.min(1, value / max)), 12, 5); c.fill();
  text(c, `${value}`, x + 52 + w, y, 14, '#ffffff');
}

function drawPanel(c, game, t) {
  const g = c.createLinearGradient(PANEL_X, 0, PANEL_X + PANEL_W, 0);
  g.addColorStop(0, '#322259'); g.addColorStop(1, '#261a47');
  c.fillStyle = g; rr(c, PANEL_X, 84, PANEL_W, 630, 14); c.fill();
  c.strokeStyle = 'rgba(246,196,83,.55)'; c.lineWidth = 2; c.stroke();
  const x = PANEL_X + 18;
  // objective
  text(c, '🎯 OBJECTIVE', x, 108, 15, '#f6c453');
  text(c, 'Rout the Dusk Raiders — all of them.', x, 132, 16.5, '#ffffff');
  const duskLeft = living(game, 'dusk').length, dawnLeft = living(game, 'dawn').length;
  text(c, `☀ Dawn company ${dawnLeft}/6      ☾ Raiders left ${duskLeft}`, x, 156, 15, '#cbbcf5');
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(x, 174); c.lineTo(PANEL_X + PANEL_W - 18, 174); c.stroke();

  const focus = game.selected || (game.hover && unitAt(game, game.hover.x, game.hover.y)) ||
                unitAt(game, game.cursor.x, game.cursor.y);
  if (focus) {
    const cls = CLASSES[focus.cls];
    const pal = focus.side === 'dawn' ? DAWN : DUSK;
    c.fillStyle = focus.side === 'dawn' ? 'rgba(23,162,184,.22)' : 'rgba(155,63,174,.25)';
    rr(c, x, 186, 96, 104, 12); c.fill();
    c.strokeStyle = pal.trim; c.lineWidth = 2; c.stroke();
    drawFigure(c, focus.cls, focus.side, x + 48, 282, 1.35, t);
    text(c, focus.name, x + 112, 204, 23, '#ffffff');
    text(c, `${cls.title} · ${cls.weapon}`, x + 112, 230, 15, pal.trim === '#f6c453' ? '#ffd94d' : '#ffab7a');
    text(c, `Range ${cls.minRange}–${cls.maxRange}${cls.magic ? ' · magic' : ''} · Move ${cls.mov}`, x + 112, 252, 14.5, '#cbbcf5');
    // HP bar
    c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, x + 112, 264, 220, 18, 6); c.fill();
    const frac = focus.hp / focus.maxHp;
    c.fillStyle = frac > 0.5 ? '#58d158' : frac > 0.25 ? '#ffb03a' : '#ff5252';
    rr(c, x + 114, 266, 216 * frac, 14, 5); c.fill();
    text(c, `HP ${focus.hp} / ${focus.maxHp}`, x + 222, 273, 13.5, '#ffffff', 'center');
    statBar(c, 'ATK', cls.atk, 16, x, 312, 120, '#ff8a5c');
    statBar(c, 'DEF', cls.def, 12, x + 196, 312, 96, '#5cc8ff');
    statBar(c, 'SPD', cls.spd, 12, x, 338, 120, '#b8f76a');
    statBar(c, 'CRIT', cls.crit, 20, x + 196, 338, 96, '#ffd94d');
    if (cls.skill) {
      const ready = focus.skillCd === 0;
      c.fillStyle = ready ? 'rgba(246,196,83,.18)' : 'rgba(255,255,255,.07)';
      rr(c, x, 356, PANEL_W - 36, 52, 10); c.fill();
      c.strokeStyle = ready ? '#f6c453' : 'rgba(255,255,255,.2)'; c.lineWidth = 1.6; c.stroke();
      text(c, `✦ ${cls.skill.name}${ready ? ' — READY' : ` — ${focus.skillCd} turn${focus.skillCd > 1 ? 's' : ''}`}`,
           x + 12, 372, 15.5, ready ? '#ffd94d' : '#9a8cc0');
      text(c, cls.skill.text, x + 12, 394, 13, '#e6defc');
    } else if (cls.boss) {
      text(c, '☠ The raiders break if Vex falls — but he will not fall easily.', x, 372, 13.5, '#ffb3c8');
    }
  } else {
    text(c, 'Select a dawn unit to give orders.', x, 220, 16, '#cbbcf5');
    text(c, 'Blue tiles: where it can move.', x, 248, 14.5, '#8fd8ff');
    text(c, 'Red tiles: where it can strike.', x, 272, 14.5, '#ffb3b3');
    text(c, 'Forests and forts blunt enemy aim;', x, 304, 14.5, '#cbbcf5');
    text(c, 'hills extend bow and spell range.', x, 328, 14.5, '#cbbcf5');
  }

  // forecast card replaces the lower panel while targeting
  if (game.mode === 'forecast' && game.forecastData) {
    const f = game.forecastData, a = game.selected, d = game.targetUnit;
    c.fillStyle = 'rgba(90,20,40,.55)'; rr(c, x, 420, PANEL_W - 36, 128, 12); c.fill();
    c.strokeStyle = '#ff7b9c'; c.lineWidth = 2; c.stroke();
    text(c, `⚔ ${a.name}  →  ${d.name}`, x + 14, 444, 19, '#ffffff');
    text(c, `Damage ${f.damage}    Hit ${f.hit}%    Crit ${f.crit}%`, x + 14, 474, 17, '#ffd94d');
    if (f.cover > 0) text(c, `${d.name} has ${f.groundName} cover: −${f.cover}% to hit.`, x + 14, 500, 14, '#ffb3c8');
    if (f.counter) text(c, `Counter: ${f.counter.damage} dmg · ${f.counter.hit}% hit`, x + 14, 524, 15, '#ff9d9d');
    else text(c, 'No counterattack — out of their reach. ✓', x + 14, 524, 15, '#b8f7c8');
  }

  for (const b of panelButtons(game)) {
    const hovered = game.mouse && game.mouse.x >= b.x && game.mouse.x <= b.x + b.w &&
                    game.mouse.y >= b.y && game.mouse.y <= b.y + b.h;
    c.fillStyle = b.disabled ? 'rgba(255,255,255,.08)'
      : b.id === 'endTurn' || b.id === 'confirmAttack' ? (hovered ? '#14a0ae' : '#0e7c86')
      : hovered ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.13)';
    rr(c, b.x, b.y, b.w, b.h, 11); c.fill();
    c.strokeStyle = b.disabled ? 'rgba(255,255,255,.15)' : 'rgba(255,255,255,.45)';
    c.lineWidth = 1.8; c.stroke();
    text(c, b.label, b.x + 16, b.y + (b.sub ? 17 : b.h / 2), 17.5, b.disabled ? '#8d81b3' : '#ffffff');
    if (b.sub) text(c, b.sub, b.x + 16, b.y + 36, 12.5, b.disabled ? '#6f6395' : '#cbbcf5');
  }

  // terrain readout + battle log at the panel foot
  const tilePos = game.hover || game.cursor;
  const kind = terrainKindAt(game.map, tilePos.x, tilePos.y);
  if (kind) {
    const terr = TERRAIN[kind];
    text(c, `⌖ ${terr.name}`, x, 636, 15, '#8fd8ff');
    text(c, terr.blurb, x, 658, 13, '#cbbcf5');
  }
  const lines = game.log.slice(-2);
  lines.forEach((line, i) => text(c, '• ' + line, x, 684 + i * 19, 13, '#a99ad6'));
}

function drawBanner(c, game) {
  if (!game.banner) return;
  const t = game.banner.t;
  const alpha = t < 0.15 ? t / 0.15 : t > 0.8 ? Math.max(0, (1 - t) / 0.2) : 1;
  c.save(); c.globalAlpha = alpha;
  const cx = BX + COLS * TILE / 2, cy = BY + 118;
  c.fillStyle = game.phase === 'dusk' ? 'rgba(76,29,94,.92)' : 'rgba(10,85,96,.92)';
  rr(c, cx - 300, cy - 52, 600, 104, 16); c.fill();
  c.strokeStyle = '#f6c453'; c.lineWidth = 3; c.stroke();
  outlined(c, game.banner.text, cx, cy - 16, 44, '#ffffff');
  text(c, game.banner.sub, cx, cy + 26, 18, '#ffe9a8', 'center');
  c.restore();
}

function drawFloaters(c, game) {
  for (const f of game.floaters) {
    const px = BX + f.x * TILE + TILE / 2;
    const py = BY + f.y * TILE + 6 - f.t * 46;
    c.save(); c.globalAlpha = Math.max(0, 1 - f.t * 0.85);
    const colour = f.kind === 'heal' ? '#7dff8a' : f.kind === 'miss' ? '#cfd8ff'
      : f.kind === 'crit' ? '#ffd94d' : '#ffffff';
    outlined(c, f.text, px, py, f.kind === 'crit' ? 30 : f.kind === 'miss' ? 19 : 26, colour);
    c.restore();
  }
  for (const p of game.particles) {
    c.save(); c.globalAlpha = Math.max(0, 1 - p.t);
    c.fillStyle = p.colour;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill();
    c.restore();
  }
}

function drawTitle(c, game, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a1c4e'); g.addColorStop(0.55, '#5b2a6e'); g.addColorStop(1, '#c65d3b');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // rising sun + vale silhouette
  const sun = c.createRadialGradient(640, 520, 40, 640, 520, 340);
  sun.addColorStop(0, 'rgba(255,220,130,.95)'); sun.addColorStop(0.35, 'rgba(255,170,80,.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  c.fillStyle = sun; c.fillRect(0, 0, W, H);
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(640, 520, 86, 0, 6.29); c.fill();
  c.fillStyle = '#241a3d';
  c.beginPath(); c.moveTo(0, 800); c.lineTo(0, 640); c.lineTo(220, 560); c.lineTo(430, 630);
  c.lineTo(640, 585); c.lineTo(870, 640); c.lineTo(1080, 555); c.lineTo(1280, 645); c.lineTo(1280, 800);
  c.closePath(); c.fill();
  outlined(c, '☀ DAWNBANNER TACTICS', 640, 150, 72, '#ffe9a8');
  text(c, 'Six of the dawn company. One bridge. Every raider in Sunspire Vale.', 640, 212, 22, '#f3e9ff', 'center');
  text(c, 'Move on blue, strike on red, read the forecast, rout the dusk.', 640, 246, 19, '#d9ccff', 'center');
  const lineup = [['knight', 'dawn'], ['archer', 'dawn'], ['mage', 'dawn'], ['cleric', 'dawn'],
                  ['cavalier', 'dawn'], ['warden', 'dawn']];
  lineup.forEach(([cls, side], i) => {
    drawFigure(c, cls, side, 370 + i * 108, 468 + Math.sin(t / 400 + i) * 3, 1.7, t);
  });
  const pulse = 0.72 + Math.sin(t / 300) * 0.28;
  c.save(); c.globalAlpha = pulse;
  outlined(c, '▶  CLICK OR PRESS ENTER TO TAKE THE FIELD', 640, 560, 27, '#ffffff');
  c.restore();
  text(c, 'Mouse: select · move · strike      Keys: arrows/WASD cursor · Enter select · Tab next unit · E end turn · Esc back',
       640, 742, 16, '#cbbcf5', 'center');
}

function drawEnd(c, game, t) {
  c.fillStyle = 'rgba(18,10,36,.72)'; c.fillRect(0, 0, W, H);
  const win = game.result.win;
  const cx = 640;
  if (win) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.283 + t / 4000;
      c.fillStyle = i % 2 ? 'rgba(246,196,83,.16)' : 'rgba(255,233,168,.10)';
      c.beginPath(); c.moveTo(cx, 330);
      c.lineTo(cx + Math.cos(a) * 620, 330 + Math.sin(a) * 620);
      c.lineTo(cx + Math.cos(a + 0.13) * 620, 330 + Math.sin(a + 0.13) * 620);
      c.closePath(); c.fill();
    }
  }
  c.fillStyle = 'rgba(38,26,71,.96)'; rr(c, cx - 330, 120, 660, 500, 20); c.fill();
  c.strokeStyle = win ? '#f6c453' : '#7b2d8b'; c.lineWidth = 3.5; c.stroke();
  outlined(c, win ? '☀ VICTORY — THE VALE IS OURS' : '☾ DEFEAT', cx, 190, win ? 37 : 52,
           win ? '#ffe9a8' : '#ffb3c8');
  text(c, game.result.text, cx, 238, 18, '#e6defc', 'center');
  if (win) {
    c.fillStyle = '#f6c453'; c.beginPath(); c.arc(cx, 350, 62, 0, 6.29); c.fill();
    c.strokeStyle = '#a97b12'; c.lineWidth = 4; c.stroke();
    outlined(c, game.result.grade, cx, 352, 76, '#ffffff');
    text(c, 'BATTLE GRADE', cx, 436, 15, '#cbbcf5', 'center');
  }
  const rows = [
    ['Turns taken', `${game.turn}`],
    ['Raiders routed', `${game.stats.kills}`],
    ['Dawn company standing', `${living(game, 'dawn').length} / 6`],
    ['Damage dealt', `${game.stats.damageDealt}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 478 + i * 32;
    text(c, label, cx - 190, y, 17, '#cbbcf5');
    text(c, value, cx + 190, y, 17, '#ffffff', 'right');
  });
  const pulse = 0.72 + Math.sin(t / 300) * 0.28;
  c.save(); c.globalAlpha = pulse;
  outlined(c, '▶  PRESS ENTER OR CLICK TO PLAY AGAIN', cx, 668, 22, '#ffffff');
  c.restore();
}

// ---------------------------------------------------------------- frame
export function draw(c, game, t) {
  c.fillStyle = '#1c1430'; c.fillRect(0, 0, W, H);
  if (game.phase === 'title') { drawTitle(c, game, t); return; }
  drawTopBar(c, game, t);
  c.save();
  if (game.shake > 0) {
    c.translate((Math.random() - 0.5) * game.shake * 10, (Math.random() - 0.5) * game.shake * 8);
  }
  // board frame
  c.fillStyle = '#3d2a14'; rr(c, BX - 8, BY - 8, COLS * TILE + 16, ROWS * TILE + 16, 12); c.fill();
  c.strokeStyle = '#f6c453'; c.lineWidth = 2.5; c.stroke();
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) drawTile(c, terrainKindAt(game.map, x, y), x, y, t);
  drawOverlays(c, game, t);
  const sorted = [...game.units].filter(u => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, game, u, t);
  drawFloaters(c, game);
  c.restore();
  drawPanel(c, game, t);
  // bottom hint bar
  c.fillStyle = '#241a3d'; rr(c, 20, 732, COLS * TILE, 54, 12); c.fill();
  c.strokeStyle = 'rgba(246,196,83,.4)'; c.lineWidth = 1.6; c.stroke();
  text(c, game.hint || 'Click a dawn unit · blue = move · red = strike · Tab next unit · E end turn',
       40, 759, 16.5, '#e6defc');
  drawBanner(c, game);
  if (game.phase === 'over') drawEnd(c, game, t);
}
