# Dawnbanner Tactics

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yhb1688168-beep/dawnbanner-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/yhb1688168-beep/dawnbanner-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser, entered in the
[make.fun best turn-based tactics game bounty](https://make.fun/c/best-turn-based-tactics-game-20261213-1600).

Six of the dawn company — knight, cavalier, archer, pyromancer, cleric and
warden, each with a signature skill — cross Sunspire Vale to rout the Dusk
Raiders holding the bridge and the fort. Blue tiles are where a unit can
move, red tiles where it can strike, and every attack shows a damage
forecast (damage, hit chance, crit, counterattack, and exactly how much
cover the terrain gives) before you commit. Forests and forts blunt enemy
aim, hills extend bow and spell range, the village and fort mend their
guest, wolves reinforce the raiders on turn 4, and Captain Vex holds his
fort until you come to him. Win a battle grade from S to C by turns taken
and survivors standing.

Played with mouse or keyboard (arrows/WASD cursor, Enter select, Tab next
unit, E end turn, Esc step back). All art is drawn in code on a canvas and
every sound is synthesised with WebAudio — no assets, no network.

## Run it

Serve `game/` with any static server, or from this directory:

```
node serve.ts        # then open http://localhost:8080
```

`main.ts` (Node 22) is the make.fun hand-in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored kit library. MIT licensed.
