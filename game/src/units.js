// units.js — who fights in Dawnbanner Tactics: six dawn classes with a signature
// skill each, the dusk raiders who oppose them, and the opening deployment.

export const CLASSES = {
  knight:   { title: 'Knight',   weapon: 'Dawnblade',  hp: 36, atk: 12, def: 8,  spd: 5, mov: 5,
              minRange: 1, maxRange: 1, magic: false, crit: 5,
              skill: { name: 'Sunder', cd: 3, kind: 'heavy',
                       text: 'A crushing blow: +7 damage, ignores terrain DEF.' } },
  cavalier: { title: 'Cavalier', weapon: 'Sunlance',   hp: 32, atk: 11, def: 6,  spd: 8, mov: 7,
              minRange: 1, maxRange: 1, magic: false, crit: 10,
              skill: { name: 'Full Charge', cd: 2, kind: 'charge',
                       text: '+1 damage for every tile moved this turn.' } },
  archer:   { title: 'Archer',   weapon: 'Longbow',    hp: 26, atk: 11, def: 4,  spd: 7, mov: 5,
              minRange: 2, maxRange: 3, magic: false, crit: 15,
              skill: { name: 'Arrow Volley', cd: 3, kind: 'volley',
                       text: 'Rain arrows on a cross of 5 tiles at range 2-3.' } },
  mage:     { title: 'Pyromancer', weapon: 'Ember Tome', hp: 24, atk: 13, def: 3, spd: 6, mov: 5,
              minRange: 1, maxRange: 2, magic: true, crit: 10,
              skill: { name: 'Ember Nova', cd: 3, kind: 'nova',
                       text: 'Explode a 3×3 block at range 1–2.' } },
  cleric:   { title: 'Cleric',   weapon: 'Dawn Mace',  hp: 25, atk: 8,  def: 5,  spd: 6, mov: 5,
              minRange: 1, maxRange: 1, magic: false, crit: 0, healer: true, healPower: 14,
              skill: { name: 'Radiance', cd: 3, kind: 'radiance',
                       text: 'Heal every ally within 2 tiles for 10 HP.' } },
  warden:   { title: 'Warden',   weapon: 'Thorn Spear', hp: 31, atk: 10, def: 6, spd: 6, mov: 5,
              minRange: 1, maxRange: 2, magic: false, crit: 10,
              skill: { name: 'Thorn Snare', cd: 2, kind: 'snare',
                       text: 'Strike at range 1–2 and root the foe in place.' } },
  raider:   { title: 'Raider',   weapon: 'Rust Axe',   hp: 25, atk: 10, def: 5,  spd: 5, mov: 5,
              minRange: 1, maxRange: 1, magic: false, crit: 5 },
  crossbow: { title: 'Crossbow', weapon: 'Crossbow',   hp: 23, atk: 10, def: 4,  spd: 5, mov: 5,
              minRange: 2, maxRange: 3, magic: false, crit: 10 },
  hexer:    { title: 'Hexer',    weapon: 'Gloom Hex',  hp: 21, atk: 11, def: 3,  spd: 6, mov: 5,
              minRange: 1, maxRange: 2, magic: true, crit: 10 },
  brute:    { title: 'Brute',    weapon: 'Maul',       hp: 36, atk: 14, def: 6,  spd: 3, mov: 4,
              minRange: 1, maxRange: 1, magic: false, crit: 5 },
  wolf:     { title: 'Dusk Wolf', weapon: 'Fangs',     hp: 18, atk: 10, def: 3,  spd: 9, mov: 7,
              minRange: 1, maxRange: 1, magic: false, crit: 15 },
  captain:  { title: 'Captain',  weapon: 'Nightbrand', hp: 34, atk: 13, def: 7,  spd: 7, mov: 5,
              minRange: 1, maxRange: 1, magic: false, crit: 15, boss: true },
};

let nextId = 1;
export function makeUnit(cls, side, name, x, y) {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side, name, x, y,
    hp: c.hp, maxHp: c.hp, acted: false, movedTiles: 0,
    skillCd: 0, rooted: false, alive: true,
    px: x, py: y, flash: 0, lungeX: 0, lungeY: 0, bobSeed: Math.random() * 6.28,
  };
}

// The dawn company west of the river; the raiders hold the bridge and the fort.
export function openingDeployment() {
  nextId = 1;
  return [
    makeUnit('knight',   'dawn', 'Bram',   2, 4),
    makeUnit('cavalier', 'dawn', 'Sera',   1, 5),
    makeUnit('archer',   'dawn', 'Wren',   2, 3),
    makeUnit('mage',     'dawn', 'Ilya',   1, 3),
    makeUnit('cleric',   'dawn', 'Mira',   1, 4),
    makeUnit('warden',   'dawn', 'Tomas',  3, 5),
    makeUnit('raider',   'dusk', 'Ghor',   8, 4),
    makeUnit('raider',   'dusk', 'Skarn',  9, 5),
    makeUnit('crossbow', 'dusk', 'Vess',   10, 3),
    makeUnit('hexer',    'dusk', 'Mother Umbra', 10, 1),
    makeUnit('brute',    'dusk', 'Hulda',  9, 2),
    makeUnit('wolf',     'dusk', 'Ashfang', 8, 6),
    makeUnit('raider',   'dusk', 'Pell',   10, 6),
    makeUnit('captain',  'dusk', 'Captain Vex', 10, 0),
  ];
}

// Turn 4: the raiders loose two more wolves from the eastern treeline.
export function reinforcementWave() {
  return [
    makeUnit('wolf', 'dusk', 'Gloomfang', 11, 4),
    makeUnit('wolf', 'dusk', 'Nightpaw', 11, 6),
  ];
}
