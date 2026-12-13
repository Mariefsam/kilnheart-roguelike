# Kilnheart, stoke the kiln, draft the deck, do not crack

![competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mariefsam/kilnheart-roguelike/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Mariefsam/kilnheart-roguelike/reward.svg)

[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600),
a complete original roguelike deckbuilder that plays offline in a desktop browser from static files.

## The game

You are a clay golem with a kiln for a heart. **Heat is the twist:** fire cards stoke the
kiln from 0 to 10 and every attack gains +1 damage per 3 Heat, so a hot turn hits like a
hammer. Push to 9 Heat and your clay cracks for 4 damage and vents. Glaze cards cool you
down and shield, so every hand is a decision: burn brighter, or glaze and survive the
intent you can already see above the enemy.

- **Complete run:** a branching map of 9 rooms, battles, elites, rest sites, a shop and
  mysteries, ending at the boss THE FIRST FIRING. Death ends the run, every seed redraws it.
- **Deckbuilding:** draft 1 of 3 cards after every battle, 24 original cards that combine
  (Bellows into Magma Fist, Crackle into Sunder, Quench to save a hot turn), upgrades at
  rest sites, card removal and healing in the shop, relics from elites.
- **Readable combat:** deck, hand, discard, energy orb, Heat gauge and enemy intents are
  always on screen, with a turn log, floating damage numbers and synth sound.
- **Controls:** click a card to play it, click an enemy to target, keys 1-9 play cards,
  E or Space ends the turn.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output`
and writes `/output/dossier.json` with the vendored make.fun library.
Local check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Files

- `game/src/card-catalog.js`, every card, starter deck, reward pool, relics
- `game/src/enemy-catalog.js`, enemies, intent patterns, battle groups
- `game/src/run-map.js`, seeded branching map of rooms
- `game/src/main.js`, combat engine, rooms, rendering, input
- `game/src/audio-synth.js`, original WebAudio sounds, no files
- `game/src/shots-staging.js`, staged screenshot scenes from real game states
- `game/src/style.css`, clay and kiln-fire look

Original work: own idea, art, sounds and names. No commercial game copied.
