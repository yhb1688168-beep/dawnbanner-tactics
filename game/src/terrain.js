// terrain.js — the battlefield of Dawnbanner Tactics: terrain kinds, what each
// one does to movement, defence and aim, and the hand-drawn map of Sunspire Vale.

export const COLS = 12;
export const ROWS = 9;

// move: movement points to enter. def: damage soaked. avoid: hit% taken away.
// heal: HP restored at the start of the owner's phase. rangeBonus: extra weapon
// reach for a unit standing here (hills see further). passable: false blocks all.
export const TERRAIN = {
  plain:   { name: 'Meadow',   move: 1, def: 0, avoid: 0,  heal: 0, rangeBonus: 0, passable: true,
             blurb: 'Open grass. No cover, no mercy.' },
  road:    { name: 'Old Road', move: 1, def: 0, avoid: 0,  heal: 0, rangeBonus: 0, passable: true,
             blurb: 'The dawn patrol road. Fast and exposed.' },
  forest:  { name: 'Pinewood', move: 2, def: 2, avoid: 20, heal: 0, rangeBonus: 0, passable: true,
             blurb: '+2 DEF, +20 avoid. Slow going under the pines.' },
  hill:    { name: 'Hill',     move: 2, def: 1, avoid: 10, heal: 0, rangeBonus: 1, passable: true,
             blurb: '+1 DEF, +10 avoid, +1 weapon range.' },
  river:   { name: 'River',    move: 99, def: 0, avoid: 0, heal: 0, rangeBonus: 0, passable: false,
             blurb: 'The Emberrun in spring flood. Cross at the bridge.' },
  bridge:  { name: 'Bridge',   move: 1, def: 0, avoid: 0,  heal: 0, rangeBonus: 0, passable: true,
             blurb: 'One plank bridge. Hold it or lose the vale.' },
  fort:    { name: 'Fort',     move: 1, def: 3, avoid: 15, heal: 5, rangeBonus: 0, passable: true,
             blurb: '+3 DEF, +15 avoid, heals 5 HP a turn.' },
  village: { name: 'Village',  move: 1, def: 1, avoid: 10, heal: 4, rangeBonus: 0, passable: true,
             blurb: 'Sunspire village. +1 DEF, heals 4 HP a turn.' },
  peak:    { name: 'Peak',     move: 99, def: 0, avoid: 0, heal: 0, rangeBonus: 0, passable: false,
             blurb: 'Bare rock. Nobody climbs this in armour.' },
};

const GLYPH = {
  '.': 'plain', '=': 'road', 'f': 'forest', 'h': 'hill', '~': 'river',
  'b': 'bridge', 'F': 'fort', 'v': 'village', '^': 'peak',
};

// Sunspire Vale, west (dawn) to east (dusk). The Emberrun splits the vale;
// one bridge, two fords of pinewood, the raiders' fort on the far bank.
const MAP_ROWS = [
  '^^..f..~.fF.',
  '^..ff..~..f.',
  '..f...h~....',
  '.v..f..~.hf.',
  '=======b====',
  '..f....~..f.',
  '.h..ff.~....',
  '...f.h.~.ff.',
  '^^..f..~..^.',
];

export function buildMap() {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) row.push(GLYPH[MAP_ROWS[y][x]]);
    tiles.push(row);
  }
  return tiles;
}

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[map[y][x]];
}

export function terrainKindAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return map[y][x];
}
