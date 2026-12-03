# Guildhall

A tycoon game about running an adventurers' guild, with live auto-battles. Open `index.html` in a browser. There is nothing to install.

## The loop

1. Earn gold from the tavern, market and quests. Spend it on rooms, people and gear.
2. Find adventurers: hire in the tavern, light the Signal Fire, train an apprentice, win a duel, or rescue someone.
3. Level them up, spend skill points, equip them, and promote them to an advanced class at level 10. There are 12 classes with 3 advanced classes each. The Class book in the menu lists them all.
4. Win six rank trials. The last one is the dragon.

## Battles

Fights run on their own in real time. You decide who goes, where they stand, what they wear and which skills they may use.

- **Speed** sets attack rate, walking, cast time and cooldowns.
- **Magic** sets mana pool, mana regeneration and spell power. Landing basic attacks and taking hits also gives mana.
- Each adventurer scores every ability against the situation and saves mana when a better one is close.
- Red circles on the ground burst after a moment. Fighters run out of them, and speed decides who makes it.
- Every monster has abilities, and bosses change the fight as they weaken: they split, lay eggs, raise the dead, take flight. A contract's party screen lists what its enemies can do.
- Some classes summon helpers. Damage they deal counts as the summoner's.
- Click an enemy to focus the party on it. Breaking a boss's guard while it winds up cancels the attack.

## Files

| File | What it holds |
|---|---|
| `js/data.js` | Monsters and their skills, regions, rooms, items, text |
| `js/classes.js` | Classes, advanced classes, hero skills, summoned helpers, skill descriptions |
| `js/guild.js` | Economy, heroes, quests, events, goals, saving |
| `js/battle.js` | Live battle rules and the AI for both sides |
| `js/battleview.js` | The battle screen |
| `js/sprites.js` | All pixel art, drawn in code |
| `js/hall.js` | The animated cutaway hall |
| `js/ui.js`, `js/main.js` | Panels, dialogs, clicks, the clock |

## Tuning

- Difficulty: the `FOE` line at the top of `js/battle.js`.
- Battle feel: `PACE` (damage), `BEAT` (attack speed), `HIT_MANA` and `coolTime` in `js/battle.js`. Mana pool and regeneration are in `stats()` in `js/guild.js`.
- Length of a day: `DAY_SECONDS` in `js/guild.js`.
- New class or hero skill: `js/classes.js`. New enemy, boss phase or monster skill: `js/data.js`. Both files explain their fields at the top. A new look needs a drawing in `js/sprites.js`.

## Tests

```sh
node --test test/rules.test.mjs   # rules, saves, events, full campaigns
node test/sim.mjs 6 150           # a bot plays 6 campaigns, then prints win rates by party power
node test/classes.mjs 200         # compares every class and advanced class, and counts how often each skill is cast
```

Fonts in `fonts/` (Jacquard 24, Jersey 20, Alegreya Sans) are under the SIL Open Font License.
