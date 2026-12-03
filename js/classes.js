'use strict';
/* Every class, advanced class and hero skill. Loaded after data.js. */

/* Skill fields
   tgt: foe | foes | row (an area) | rand | ally | allies | self     m: melee     reach: melee range when longer than usual
   cost: 1 point is 10 mana. Durations are in beats of 1.7 seconds.
   pow: multiplier of the user's attack or magic (mag: 1)   hits, pips (guard damage per weak hit)
   fx: [[status, chance, beats]] on targets                 self: same, on the user      party: same, on the party
   heal, shield: multipliers of magic                       mend: share of the target's own health
   leap: jumps to the target    push: knocks targets back   leech: share of damage       recoil: share of max HP
   execute: extra damage under 40% health                   vs: [statuses, extra damage if the target has one]
   prism: always strikes a weakness                         summon: [minion, how many]
   pas: passive, per rank. Stats (hp atk mag def spd crit), or leech dodge thorns tithe (mana per basic hit)
        pool (mana and regeneration) minion heal dot rage gold tavern */
Object.assign(SKILLS, {
  // Knight
  strike: { name: 'Sword Strike', cost: 0, tgt: 'foe', m: 1, type: 'slash', pow: 1 },
  bash: { name: 'Shield Bash', cost: 2, tgt: 'foe', m: 1, type: 'blunt', pow: 1.2, pips: 2, fx: [['stun', .35, 1]] },
  stand: { name: 'Stand Fast', cost: 2, tgt: 'self', self: [['taunt', 1, 3], ['defUp', 1, 3]], shield: .8 },
  cleave: { name: 'Cleave', cost: 3, tgt: 'row', m: 1, type: 'slash', pow: 1.15 },
  bulwark: { name: 'Bulwark', cost: 4, tgt: 'allies', shield: 1.1 },
  oath: { name: "Guardian's Oath", cost: 3, tgt: 'ally', shield: 2, cleanse: 1, self: [['taunt', 1, 2]] },
  ironskin: { name: 'Iron Skin', pas: { def: .08 } },
  veteran: { name: 'Old Soldier', pas: { hp: .05 } },
  judgement: { name: 'Judgement', cost: 4, tgt: 'foe', type: 'holy', pow: 2.5, pips: 2, partyHeal: .5 },
  aegis: { name: 'Holy Aegis', cost: 5, tgt: 'allies', shield: 1, mend: .06, cleanse: 1 },
  lastwall: { name: 'Last Wall', cost: 4, tgt: 'allies', shield: 1.5, fx: [['defUp', 1, 2]], self: [['taunt', 1, 2]] },
  spikes: { name: 'Spiked Plate', pas: { thorns: .08, def: .03 } },
  soulreaver: { name: 'Soul Reaver', cost: 4, tgt: 'foe', m: 1, type: 'shadow', pow: 2.4, leech: .5 },
  dread: { name: 'Dread Aura', cost: 4, tgt: 'foes', fx: [['atkDown', 1, 3], ['slow', .6, 3]], self: [['defUp', 1, 3]] },
  // Berserker
  chop: { name: 'Axe Chop', cost: 0, tgt: 'foe', m: 1, type: 'slash', pow: 1.05 },
  reckless: { name: 'Reckless Swing', cost: 2, tgt: 'foe', m: 1, type: 'slash', pow: 2.1, recoil: .07 },
  warcry: { name: 'War Cry', cost: 3, tgt: 'allies', fx: [['atkUp', 1, 3]] },
  skull: { name: 'Skullsplitter', cost: 3, tgt: 'foe', m: 1, type: 'blunt', pow: 1.9, pips: 2, fx: [['defDown', .8, 3]] },
  bloodbath: { name: 'Bloodbath', cost: 4, tgt: 'row', m: 1, type: 'slash', pow: 1.5, fx: [['bleed', .7, 3]] },
  slam: { name: 'Leaping Slam', cost: 3, tgt: 'row', leap: 1, type: 'blunt', pow: 1.3, push: 22 },
  rage: { name: 'Blood Rage', pas: { rage: .12 } },
  thirst: { name: 'Bloodthirst', pas: { leech: .03 } },
  thousand: { name: 'Thousand Cuts', cost: 5, tgt: 'rand', type: 'slash', pow: .95, hits: 5 },
  banner: { name: 'Raise the Banner', cost: 5, tgt: 'allies', fx: [['atkUp', 1, 3], ['haste', 1, 3]] },
  feast: { name: 'Red Feast', cost: 4, tgt: 'foe', m: 1, type: 'slash', pow: 2.7, leech: .6 },
  frenzy: { name: 'Frenzy', pas: { spd: .025, leech: .02 } },
  quake: { name: 'Earthshaker', cost: 5, tgt: 'foes', type: 'blunt', pow: 1.4, fx: [['stun', .25, 1]] },
  unstoppable: { name: 'Unstoppable', pas: { hp: .05, def: .05 } },
  // Ranger
  shot: { name: 'Quick Shot', cost: 0, tgt: 'foe', type: 'pierce', pow: 1 },
  twin: { name: 'Twin Shot', cost: 2, tgt: 'foe', type: 'pierce', pow: .85, hits: 2 },
  hmark: { name: "Hunter's Mark", cost: 1, tgt: 'foe', fx: [['mark', 1, 4], ['defDown', 1, 2]] },
  frostarrow: { name: 'Frost Arrow', cost: 2, tgt: 'foe', type: 'frost', pow: 1.5, fx: [['slow', .8, 3]] },
  rain: { name: 'Arrow Rain', cost: 4, tgt: 'foes', type: 'pierce', pow: 1.05 },
  finisher: { name: 'Finishing Shot', cost: 3, tgt: 'foe', type: 'pierce', pow: 1.7, execute: .8 },
  keen: { name: 'Keen Eye', pas: { crit: 4 } },
  fletcher: { name: 'Master Fletcher', pas: { atk: .04 } },
  heartseeker: { name: 'Heartseeker', cost: 4, tgt: 'foe', type: 'pierce', pow: 2.1, sure: 1 },
  headshot: { name: 'Between the Eyes', cost: 5, tgt: 'foe', type: 'pierce', pow: 2.6, execute: 1, fx: [['mark', 1, 3]] },
  pack: { name: 'Call the Pack', cost: 5, tgt: 'foes', type: 'nature', pow: 1.3, fx: [['bleed', .8, 3]], party: [['haste', 1, 2]] },
  wolfcall: { name: 'Loyal Wolf', cost: 3, tgt: 'self', summon: ['packwolf', 1] },
  snares: { name: 'Snare Field', cost: 4, tgt: 'foes', type: 'pierce', pow: .85, fx: [['slow', 1, 3], ['defDown', .6, 2]] },
  beartrap: { name: 'Bear Trap', cost: 3, tgt: 'foe', type: 'pierce', pow: 1.8, fx: [['stun', .9, 1], ['bleed', 1, 3]] },
  // Rogue
  stab: { name: 'Quick Stab', cost: 0, tgt: 'foe', m: 1, type: 'slash', pow: .95 },
  backstab: { name: 'Backstab', cost: 2, tgt: 'foe', type: 'pierce', pow: 1.8, critUp: 25, leap: 1 },
  venom: { name: 'Venom Blade', cost: 2, tgt: 'foe', m: 1, type: 'nature', pow: 1.2, fx: [['poison', 1, 4]] },
  smoke: { name: 'Smoke Bomb', cost: 3, tgt: 'foes', fx: [['atkDown', 1, 2]], self: [['evade', 1, 2]] },
  flurry: { name: 'Flurry', cost: 4, tgt: 'foe', m: 1, type: 'slash', pow: .75, hits: 4 },
  hamstring: { name: 'Twist the Knife', cost: 3, tgt: 'foe', m: 1, type: 'slash', pow: 1.6, vs: [['poison', 'bleed'], .6], fx: [['bleed', .7, 3]] },
  pickpocket: { name: 'Pickpocket', pas: { gold: .06 } },
  nimble: { name: 'Nimble', pas: { dodge: .03 } },
  deathmark: { name: 'Death Mark', cost: 4, tgt: 'foe', type: 'shadow', pow: 2.8, refund: 3, leap: 1 },
  nightshade: { name: 'Nightshade', pas: { dot: .12, crit: 3 } },
  bladedance: { name: 'Blade Dance', cost: 4, tgt: 'foes', type: 'slash', pow: 1.3, self: [['haste', 1, 2], ['evade', 1, 2]] },
  riposte: { name: 'Riposte', pas: { dodge: .03, thorns: .06 } },
  umbral: { name: 'Umbral Strike', cost: 4, tgt: 'row', type: 'shadow', pow: 1.8, leap: 1, fx: [['defDown', .6, 2]] },
  vanish: { name: 'Vanishing Act', cost: 4, tgt: 'allies', fx: [['evade', 1, 2]], self: [['haste', 1, 3]] },
  // Mage
  spark: { name: 'Spark', cost: 0, tgt: 'foe', mag: 1, type: 'fire', pow: .9 },
  icelance: { name: 'Ice Lance', cost: 2, tgt: 'foe', mag: 1, type: 'frost', pow: 1.65, fx: [['slow', .6, 2]] },
  fireball: { name: 'Fireball', cost: 3, tgt: 'row', mag: 1, type: 'fire', pow: 1.25, fx: [['burn', .7, 3]] },
  kindle: { name: 'Kindle', cost: 1, tgt: 'ally', focus: 3 },
  blizzard: { name: 'Blizzard', cost: 5, tgt: 'foes', mag: 1, type: 'frost', pow: 1.4, fx: [['slow', .7, 2]] },
  shatter: { name: 'Shatter', cost: 3, tgt: 'foe', mag: 1, type: 'frost', pow: 1.8, vs: [['slow', 'stun'], .6] },
  arcane: { name: 'Arcane Study', pas: { mag: .05 } },
  well: { name: 'Deep Well', pas: { pool: .06 } },
  meteor: { name: 'Meteor', cost: 6, tgt: 'foes', mag: 1, type: 'fire', pow: 2.1, pips: 2, fx: [['burn', 1, 3]] },
  combust: { name: 'Combust', cost: 4, tgt: 'foes', mag: 1, type: 'fire', pow: 1.1, vs: [['burn'], .8] },
  zero: { name: 'Absolute Zero', cost: 5, tgt: 'foe', mag: 1, type: 'frost', pow: 2.8, pips: 2, fx: [['stun', 1, 1]] },
  iceward: { name: 'Ice Ward', cost: 4, tgt: 'allies', shield: 1, fx: [['defUp', 1, 2]] },
  prism: { name: 'Prismatic Volley', cost: 5, tgt: 'rand', mag: 1, type: 'holy', pow: .82, hits: 5, prism: 1 },
  insight: { name: 'Insight', pas: { pool: .06, spd: .02 } },
  // Cleric
  smite: { name: 'Smite', cost: 0, tgt: 'foe', mag: 1, type: 'holy', pow: .9 },
  mend: { name: 'Mend', cost: 2, tgt: 'ally', heal: 2 },
  purge: { name: 'Blessing', cost: 1, tgt: 'ally', cleanse: 1, shield: 1.3 },
  sanctuary: { name: 'Sanctuary', cost: 4, tgt: 'allies', heal: 1.1, fx: [['regen', 1, 3]] },
  radiance: { name: 'Radiance', cost: 4, tgt: 'foes', mag: 1, type: 'holy', pow: 1.15 },
  guardlight: { name: 'Guiding Light', cost: 3, tgt: 'ally', heal: 1.6, fx: [['atkUp', 1, 3], ['regen', 1, 3]] },
  devotion: { name: 'Devotion', pas: { heal: .08 } },
  grace: { name: 'Vestments', pas: { def: .06, hp: .02 } },
  miracle: { name: 'Miracle', cost: 6, tgt: 'allies', heal: 2, revive: .4, cleanse: 1 },
  angel: { name: 'Guardian Angel', cost: 4, tgt: 'ally', heal: 2.6, shield: 1.6, cleanse: 1 },
  sunlance: { name: 'Sunlance', cost: 4, tgt: 'foe', mag: 1, type: 'holy', pow: 2.7, pips: 2, fx: [['defDown', 1, 2]] },
  verdict: { name: 'Verdict', cost: 3, tgt: 'foe', mag: 1, type: 'holy', pow: 1.8, execute: .8 },
  foresight: { name: 'Foresight', cost: 5, tgt: 'allies', shield: .9, focus: 1, fx: [['haste', 1, 3]] },
  fate: { name: 'Thread of Fate', cost: 4, tgt: 'foes', fx: [['mark', 1, 4], ['defDown', 1, 2]] },
  // Bard
  discord: { name: 'Discord', cost: 0, tgt: 'foe', mag: 1, type: 'blunt', pow: .95 },
  march: { name: 'Marching Song', cost: 2, tgt: 'allies', fx: [['haste', 1, 3]] },
  ballad: { name: 'Ballad of Steel', cost: 3, tgt: 'allies', fx: [['atkUp', 1, 3]] },
  lullaby: { name: 'Lullaby', cost: 3, tgt: 'foe', fx: [['stun', .8, 1], ['slow', 1, 3]] },
  encore: { name: 'Encore', cost: 3, tgt: 'ally', again: 1, focus: 1 },
  satire: { name: 'Cutting Satire', cost: 3, tgt: 'foe', mag: 1, type: 'slash', pow: 1.7, fx: [['atkDown', 1, 3], ['defDown', .6, 2]] },
  crowd: { name: 'Crowd Pleaser', pas: { mag: .04, tavern: .05 } },
  tempo: { name: 'Tempo', pas: { spd: .025 } },
  finale: { name: 'Grand Finale', cost: 5, tgt: 'allies', focus: 2, fx: [['atkUp', 1, 3], ['haste', 1, 3]] },
  refrain: { name: 'Soothing Refrain', cost: 4, tgt: 'allies', heal: .9, fx: [['regen', 1, 3]] },
  thunder: { name: 'Thunder Verse', cost: 4, tgt: 'foes', mag: 1, type: 'blunt', pow: 1.6, fx: [['stun', .25, 1]] },
  saga: { name: 'Saga of Storms', pas: { mag: .04, crit: 2 } },
  punchline: { name: 'Punchline', cost: 4, tgt: 'foes', mag: 1, type: 'blunt', pow: 1.1, fx: [['atkDown', .8, 2], ['defDown', .5, 2]] },
  pratfall: { name: 'Pratfall', pas: { dodge: .04, tithe: .5 } },
  // Warlock
  hex: { name: 'Hex Bolt', cost: 0, tgt: 'foe', mag: 1, type: 'shadow', pow: .92 },
  drain: { name: 'Drain Life', cost: 2, tgt: 'foe', mag: 1, type: 'shadow', pow: 1.5, leech: .6 },
  curse: { name: 'Curse', cost: 2, tgt: 'foe', fx: [['atkDown', 1, 3], ['defDown', 1, 3]] },
  plague: { name: 'Plague', cost: 3, tgt: 'foes', mag: 1, type: 'nature', pow: .65, fx: [['poison', 1, 4]] },
  raise: { name: 'Raise the Fallen', cost: 5, tgt: 'ally', revive: .45, heal: .5, dead: 1 },
  wither: { name: 'Wither', cost: 3, tgt: 'foe', mag: 1, type: 'shadow', pow: 1.7, vs: [['poison', 'burn', 'bleed'], .7] },
  malice: { name: 'Malice', pas: { dot: .15 } },
  tithe: { name: 'Soul Tithe', pas: { tithe: 1 } },
  bones: { name: 'Army of Bones', cost: 5, tgt: 'rand', mag: 1, type: 'shadow', pow: .95, hits: 5 },
  skeletons: { name: 'Raise Skeletons', cost: 4, tgt: 'self', summon: ['bones', 2] },
  pact: { name: 'Black Pact', cost: 4, tgt: 'foe', mag: 1, type: 'shadow', pow: 3.3, recoil: .14 },
  demon: { name: 'Bind Demon', cost: 5, tgt: 'self', summon: ['demon', 1] },
  pandemic: { name: 'Pandemic', cost: 5, tgt: 'foes', mag: 1, type: 'nature', pow: 1.1, vs: [['poison'], .6], fx: [['poison', 1, 4]] },
  carrion: { name: 'Carrion Feast', pas: { leech: .02, dot: .1 } },
  // Monk
  palm: { name: 'Open Palm', cost: 0, tgt: 'foe', m: 1, type: 'blunt', pow: .95 },
  fists: { name: 'Swift Fists', cost: 2, tgt: 'foe', m: 1, type: 'blunt', pow: .55, hits: 3 },
  calm: { name: 'Inner Calm', cost: 2, tgt: 'self', mend: .14, cleanse: 1, self: [['evade', 1, 2]] },
  sweepkick: { name: 'Sweeping Kick', cost: 3, tgt: 'row', m: 1, type: 'blunt', pow: 1.1, push: 20, fx: [['slow', .8, 2]] },
  skykick: { name: 'Rising Crane', cost: 3, tgt: 'foe', m: 1, type: 'blunt', pow: 2, pips: 2, fx: [['stun', .4, 1]] },
  mantra: { name: 'Mantra', cost: 4, tgt: 'allies', mend: .1, fx: [['defUp', 1, 2]] },
  windstep: { name: 'Wind Step', pas: { dodge: .03 } },
  temper: { name: 'Tempered Body', pas: { hp: .03, atk: .025 } },
  hundred: { name: 'Hundred Palms', cost: 5, tgt: 'foe', m: 1, type: 'blunt', pow: .55, hits: 6 },
  stillwater: { name: 'Still Water', pas: { tithe: 1, spd: .015 } },
  serenity: { name: 'Serenity', cost: 5, tgt: 'allies', mend: .2, cleanse: 1 },
  innerlight: { name: 'Inner Light', cost: 4, tgt: 'foe', m: 1, type: 'holy', pow: 2.4, pips: 2, leech: .4 },
  stagger: { name: 'Drunken Dance', cost: 4, tgt: 'row', m: 1, type: 'blunt', pow: 1.5, self: [['evade', 1, 2], ['haste', 1, 2]] },
  firewater: { name: 'Firewater', cost: 4, tgt: 'row', type: 'fire', pow: 1.5, fx: [['burn', 1, 3]] },
  // Lancer
  thrust: { name: 'Spear Thrust', cost: 0, tgt: 'foe', m: 1, reach: 62, type: 'pierce', pow: 1 },
  skewer: { name: 'Skewer', cost: 2, tgt: 'row', m: 1, reach: 66, type: 'pierce', pow: 1.05 },
  jump: { name: 'High Jump', cost: 3, tgt: 'foe', type: 'pierce', pow: 2, leap: 1, pips: 2 },
  brace: { name: 'Set Spears', cost: 2, tgt: 'self', shield: 1, self: [['defUp', 1, 3], ['atkUp', 1, 2]] },
  phalanx: { name: 'Phalanx', cost: 4, tgt: 'allies', shield: .7, fx: [['defUp', 1, 3]] },
  impale: { name: 'Impale', cost: 3, tgt: 'foe', m: 1, reach: 66, type: 'pierce', pow: 1.9, fx: [['bleed', 1, 3], ['defDown', .6, 2]] },
  drill: { name: 'Spear Drill', pas: { atk: .04 } },
  footing: { name: 'Sure Footing', pas: { def: .06, hp: .02 } },
  comet: { name: 'Comet Dive', cost: 5, tgt: 'row', type: 'pierce', pow: 2, leap: 1, pips: 2 },
  dragonblood: { name: 'Dragon Blood', pas: { atk: .03, leech: .02 } },
  charge: { name: 'Cavalry Charge', cost: 4, tgt: 'foe', type: 'pierce', pow: 2.1, leap: 1, push: 34, fx: [['stun', .6, 1]], party: [['haste', 1, 2]] },
  rally: { name: 'Rally the Line', cost: 4, tgt: 'allies', shield: .5, mend: .05, fx: [['atkUp', 1, 3]] },
  reap: { name: 'Wide Reap', cost: 4, tgt: 'row', m: 1, reach: 72, type: 'slash', pow: 1.6, push: 22, fx: [['bleed', .8, 3]] },
  headsman: { name: "Headsman's Due", cost: 3, tgt: 'foe', m: 1, reach: 72, type: 'slash', pow: 1.8, execute: .9, refund: 2 },
  // Druid
  thorn: { name: 'Thornlash', cost: 0, tgt: 'foe', mag: 1, type: 'nature', pow: .9 },
  rejuv: { name: 'Rejuvenate', cost: 2, tgt: 'ally', heal: 1.3, fx: [['regen', 1, 4]] },
  entangle: { name: 'Entangle', cost: 3, tgt: 'row', mag: 1, type: 'nature', pow: .9, fx: [['slow', 1, 3], ['bleed', .5, 2]] },
  thornling: { name: 'Wake the Wood', cost: 4, tgt: 'self', summon: ['thornling', 1] },
  hurricane: { name: 'Hurricane', cost: 4, tgt: 'foes', mag: 1, type: 'nature', pow: 1.15, push: 16 },
  barkskin: { name: 'Barkskin', cost: 2, tgt: 'ally', shield: 1.3, fx: [['defUp', 1, 3]] },
  wildgrowth: { name: 'Wild Growth', pas: { heal: .07 } },
  kinship: { name: 'Kinship', pas: { minion: .08, mag: .02 } },
  grove: { name: 'Sacred Grove', cost: 5, tgt: 'allies', heal: 1.3, shield: .6, fx: [['regen', 1, 3]] },
  ancient: { name: 'Ancient Oak', cost: 6, tgt: 'self', summon: ['oak', 1] },
  stampede: { name: 'Stampede', cost: 5, tgt: 'foes', mag: 1, type: 'blunt', pow: 1.6, push: 28 },
  hunt: { name: 'Wild Hunt', cost: 4, tgt: 'self', summon: ['packwolf', 2], party: [['haste', 1, 2]] },
  winter: { name: 'Winterstorm', cost: 5, tgt: 'foes', mag: 1, type: 'frost', pow: 1.5, fx: [['slow', 1, 3]] },
  skyfire: { name: 'Skyfire', cost: 4, tgt: 'rand', mag: 1, type: 'fire', pow: .95, hits: 4, fx: [['burn', .4, 2]] },
  // Tinker
  bolt: { name: 'Crossbolt', cost: 0, tgt: 'foe', type: 'pierce', pow: .95 },
  firebomb: { name: 'Firebomb', cost: 2, tgt: 'row', type: 'fire', pow: .95, fx: [['burn', .6, 3]] },
  turret: { name: 'Bolt Turret', cost: 4, tgt: 'self', summon: ['turret', 1] },
  patch: { name: 'Patch Up', cost: 2, tgt: 'ally', mend: .15, shield: .8 },
  flashbang: { name: 'Flashbang', cost: 3, tgt: 'foes', fx: [['atkDown', .9, 2], ['stun', .25, 1]] },
  mortar: { name: 'Mortar', cost: 4, tgt: 'foes', type: 'blunt', pow: 1.2 },
  overclock: { name: 'Overclock', pas: { minion: .1 } },
  gadgets: { name: 'Good Tools', pas: { atk: .02, crit: 2 } },
  siege: { name: 'Siege Engine', cost: 6, tgt: 'self', summon: ['siege', 1] },
  repairs: { name: 'Field Repairs', cost: 4, tgt: 'allies', mend: .1, shield: .6 },
  bigone: { name: 'The Big One', cost: 5, tgt: 'row', type: 'fire', pow: 2.2, push: 24, fx: [['burn', 1, 3]] },
  cluster: { name: 'Cluster Bombs', cost: 4, tgt: 'rand', type: 'fire', pow: .85, hits: 5 },
  elixir: { name: 'Red Elixir', cost: 4, tgt: 'allies', mend: .13, fx: [['atkUp', 1, 3]] },
  acid: { name: 'Acid Flask', cost: 3, tgt: 'foes', type: 'nature', pow: .7, fx: [['defDown', .8, 3], ['poison', .7, 3]] },
  // What minions do
  m_shot: { name: 'Bolt', tgt: 'foe', type: 'pierce', pow: 1 },
  m_shell: { name: 'Shell', tgt: 'row', type: 'blunt', pow: 1 },
});
for (const k in SKILLS) SKILLS[k].id = k;

/* Summoned helpers, for heroes and for bosses. hp and atk are shares of the summoner's. They leave after `life` seconds.
   taunt: seconds of drawing attacks. rooted: never moves. hatch: turns into this when its time is up */
const MINIONS = {
  packwolf: { name: 'Wolf', spr: 'wolf', c: '#a08a6a', hp: .45, atk: .42, spd: 118, skills: ['e_bite'], life: 18 },
  bones: { name: 'Skeleton', spr: 'skeleton', c: '#d8e0c0', hp: .35, atk: .3, spd: 96, skills: ['e_hit'], life: 18 },
  demon: { name: 'Bound Demon', spr: 'imp', c: '#8a3fb0', hp: .6, atk: .62, spd: 112, skills: ['e_ember', 'e_savage'], life: 20 },
  thornling: { name: 'Thornling', spr: 'golem', c: '#6f9a4a', hp: .75, atk: .35, spd: 84, skills: ['e_hit'], life: 18, taunt: 6 },
  oak: { name: 'Ancient Oak', spr: 'golem', c: '#8a6a3a', k: 1.25, hp: 1.2, atk: .62, spd: 82, skills: ['e_hit', 'e_sweep'], life: 22, taunt: 9 },
  turret: { name: 'Bolt Turret', spr: 'turret', c: '#b5813a', hp: .5, atk: .45, spd: 118, skills: ['m_shot'], life: 18, rooted: 1 },
  siege: { name: 'Siege Engine', spr: 'turret', c: '#7f8d9c', k: 1.25, hp: .8, atk: .6, spd: 84, skills: ['m_shell'], life: 20, rooted: 1 },
  // Called by bosses
  slimelet: { name: 'Slimelet', spr: 'slime', c: '#7fd0a0', k: .75, hp: .06, atk: .4, spd: 104, skills: ['e_hit'], life: 60, pips: 1, weak: ['slash', 'fire'] },
  egg: { name: 'Egg Sac', spr: 'egg', c: '#e6dcc0', hp: .05, atk: .4, spd: 100, skills: ['e_bite'], life: 8, rooted: 1, idle: 1, hatch: 'spiderling', pips: 0, weak: ['fire', 'blunt'] },
  spiderling: { name: 'Spiderling', spr: 'spider', c: '#8a4a62', k: .8, hp: .08, atk: .5, spd: 118, skills: ['e_bite', 'e_venom'], life: 60, pips: 1, weak: ['fire', 'blunt'] },
  guard: { name: 'Risen Brother', spr: 'skeleton', c: '#cfc7a0', hp: .1, atk: .5, spd: 94, skills: ['e_hit', 'e_rattle'], life: 60, pips: 2, weak: ['holy', 'blunt'] },
  raider: { name: 'Drummer', spr: 'orc', c: '#8fa05a', k: .9, hp: .1, atk: .5, spd: 98, skills: ['e_hit', 'e_sweep'], life: 60, pips: 2, weak: ['pierce', 'frost'] },
  shard: { name: 'Living Shard', spr: 'golem', c: '#bfe6f6', k: .75, hp: .08, atk: .45, spd: 100, skills: ['e_hit', 'e_boulder'], life: 60, pips: 2, weak: ['fire', 'blunt'] },
  zealot: { name: 'Zealot', spr: 'cultist', c: '#c0402f', hp: .07, atk: .5, spd: 104, skills: ['e_ember', 'e_firepool'], life: 60, pips: 2, weak: ['holy', 'slash'] },
};

/* tree: [skill, required level]; the first two are known from the start.
   promos: advanced classes, from level 10. skills: the first comes with the promotion, the second can be learned at 14.
   m: stat bonuses. post: what they are good at round the hall is in ROOMS.best */
const PROMO_LEVEL = 10, PROMO_SKILL2 = 14;
const CLASSES = {
  knight: { name: 'Knight', job: 'Tank', role: 'Shields the party and breaks enemy guard', kind: 'heavy', main: 'atk', row: 0, color: '#3f72b8',
    hp: 132, atk: 17, mag: 8, def: 18, spd: 92, crit: 5, tree: [['strike', 1], ['bash', 1], ['stand', 2], ['cleave', 4], ['bulwark', 7], ['oath', 9], ['ironskin', 3], ['veteran', 6]],
    promos: {
      paladin: { name: 'Paladin', role: 'Holy blows that heal the party', skills: ['judgement', 'aegis'], m: { hp: .1, mag: .2, atk: .1 }, color: '#e8c24a' },
      warden: { name: 'Warden', role: 'The hardest wall to get past', skills: ['lastwall', 'spikes'], m: { hp: .2, def: .2 }, color: '#4f9a8a' },
      darkknight: { name: 'Dark Knight', role: 'Drains life and frightens everyone', skills: ['soulreaver', 'dread'], m: { atk: .18, hp: .08 }, color: '#5a2f6a' } } },
  berserker: { name: 'Berserker', job: 'Damage', role: 'Heavy hitter who trades health for damage', kind: 'heavy', main: 'atk', row: 0, color: '#c4452d',
    hp: 128, atk: 24, mag: 5, def: 11, spd: 98, crit: 9, tree: [['chop', 1], ['reckless', 1], ['warcry', 3], ['skull', 4], ['bloodbath', 7], ['slam', 9], ['rage', 2], ['thirst', 6]],
    promos: {
      warlord: { name: 'Warlord', role: 'Many blows, and a banner to follow', skills: ['thousand', 'banner'], m: { atk: .15, spd: .06 }, color: '#d98a2b' },
      ravager: { name: 'Ravager', role: 'Eats what it kills', skills: ['feast', 'frenzy'], m: { hp: .2, atk: .08 }, color: '#8a1f3c' },
      juggernaut: { name: 'Juggernaut', role: 'Shakes the ground and will not fall', skills: ['quake', 'unstoppable'], m: { hp: .16, def: .16, atk: .05 }, color: '#7f8d9c' } } },
  lancer: { name: 'Lancer', job: 'Damage', role: 'Long reach. Strikes past the front and jumps on targets', kind: 'heavy', main: 'atk', row: 0, color: '#2f8a94',
    hp: 114, atk: 21, mag: 7, def: 13, spd: 102, crit: 9, tree: [['thrust', 1], ['skewer', 1], ['jump', 2], ['brace', 4], ['phalanx', 7], ['impale', 9], ['drill', 3], ['footing', 6]],
    promos: {
      dragoon: { name: 'Dragoon', role: 'Falls on a crowd from a great height', skills: ['comet', 'dragonblood'], m: { atk: .15, spd: .05 }, color: '#8a2f4a' },
      cavalier: { name: 'Cavalier', role: 'Leads the charge and lifts the line', skills: ['charge', 'rally'], m: { hp: .12, atk: .08, spd: .05 }, color: '#e6e0c8' },
      halberdier: { name: 'Halberdier', role: 'Keeps crowds at bay and ends the wounded', skills: ['reap', 'headsman'], m: { atk: .12, def: .12 }, color: '#4a4a5c' } } },
  monk: { name: 'Monk', job: 'Damage', role: 'Very fast fists. Dodges blows and heals alone', kind: 'light', main: 'atk', row: 0, color: '#e08a2e',
    hp: 100, atk: 17, mag: 10, def: 10, spd: 116, crit: 9, tree: [['palm', 1], ['fists', 1], ['calm', 2], ['sweepkick', 4], ['skykick', 7], ['mantra', 9], ['windstep', 3], ['temper', 6]],
    promos: {
      grandmaster: { name: 'Grandmaster', role: 'A storm of blows on one target', skills: ['hundred', 'stillwater'], m: { atk: .14, spd: .05 }, color: '#c23a2e' },
      ascetic: { name: 'Ascetic', role: 'A healer who fights in the front row', skills: ['serenity', 'innerlight'], m: { hp: .16, def: .1 }, color: '#f4ead0' },
      drunkard: { name: 'Drunken Master', role: 'Nobody can guess the next step, or hit it', skills: ['stagger', 'firewater'], m: { atk: .1, hp: .08, crit: 5 }, color: '#4f8a5a' } } },
  rogue: { name: 'Rogue', job: 'Damage', role: 'Fast and poisonous. Leaps at the back line', kind: 'light', main: 'atk', row: 0, color: '#5d5570',
    hp: 104, atk: 22, mag: 7, def: 11, spd: 117, crit: 18, tree: [['stab', 1], ['backstab', 1], ['venom', 2], ['smoke', 4], ['flurry', 7], ['hamstring', 9], ['pickpocket', 3], ['nimble', 6]],
    promos: {
      assassin: { name: 'Assassin', role: 'One leap, one body', skills: ['deathmark', 'nightshade'], m: { atk: .15, crit: 6 }, color: '#8a2030' },
      duelist: { name: 'Duelist', role: 'Cuts everyone and answers every blow', skills: ['bladedance', 'riposte'], m: { spd: .08, hp: .1, atk: .06 }, color: '#b8475f' },
      shadowdancer: { name: 'Shadowdancer', role: 'Hides the whole party from harm', skills: ['umbral', 'vanish'], m: { atk: .1, spd: .06, hp: .05 }, color: '#4a6fb5' } } },
  ranger: { name: 'Ranger', job: 'Damage', role: 'Steady damage from a distance', kind: 'light', main: 'atk', row: 1, color: '#4a8f3c',
    hp: 90, atk: 21.5, mag: 8, def: 8, spd: 107, crit: 12, tree: [['shot', 1], ['twin', 1], ['hmark', 2], ['frostarrow', 4], ['rain', 7], ['finisher', 9], ['keen', 3], ['fletcher', 6]],
    promos: {
      sharpshooter: { name: 'Sharpshooter', role: 'Never misses what matters', skills: ['heartseeker', 'headshot'], m: { atk: .15, crit: 6 }, color: '#2f6f6a' },
      beastmaster: { name: 'Beastmaster', role: 'Fights beside a wolf', skills: ['pack', 'wolfcall'], m: { hp: .12, atk: .08, spd: .05 }, color: '#9a6a34' },
      trapper: { name: 'Trapper', role: 'Slows, snares and bleeds everything', skills: ['snares', 'beartrap'], m: { atk: .1, def: .12, hp: .08 }, color: '#c9a23a' } } },
  tinker: { name: 'Tinker', job: 'Damage', role: 'Throws bombs, patches allies and builds turrets', kind: 'light', main: 'atk', row: 1, color: '#9a5f3a',
    hp: 92, atk: 19, mag: 10, def: 10, spd: 100, crit: 9, tree: [['bolt', 1], ['firebomb', 1], ['turret', 2], ['patch', 4], ['flashbang', 7], ['mortar', 9], ['overclock', 3], ['gadgets', 6]],
    promos: {
      engineer: { name: 'Engineer', role: 'Brings heavy machinery', skills: ['siege', 'repairs'], m: { hp: .12, def: .12, atk: .06 }, color: '#5f7f9a' },
      bombardier: { name: 'Bombardier', role: 'Bigger bombs, and more of them', skills: ['bigone', 'cluster'], m: { atk: .18 }, color: '#d8552a' },
      alchemist: { name: 'Alchemist', role: 'Elixirs for friends, acid for the rest', skills: ['elixir', 'acid'], m: { atk: .1, hp: .08, spd: .05 }, color: '#6fb04a' } } },
  mage: { name: 'Mage', job: 'Damage', role: 'Deep mana pool, fire and frost over wide areas', kind: 'arcane', main: 'mag', row: 1, color: '#4b54b5',
    hp: 76, atk: 7, mag: 22, def: 6, spd: 97, crit: 7, tree: [['spark', 1], ['icelance', 1], ['fireball', 2], ['kindle', 4], ['blizzard', 7], ['shatter', 9], ['arcane', 3], ['well', 6]],
    promos: {
      pyromancer: { name: 'Pyromancer', role: 'Sets everything alight, then sets it off', skills: ['meteor', 'combust'], m: { mag: .18 }, color: '#d8552a' },
      cryomancer: { name: 'Cryomancer', role: 'Freezes one enemy and wards the party', skills: ['zero', 'iceward'], m: { mag: .12, def: .15, hp: .08 }, color: '#5fb4d8' },
      archmage: { name: 'Archmage', role: 'Always finds the weakness', skills: ['prism', 'insight'], m: { mag: .12, spd: .05 }, color: '#c86fd8' } } },
  warlock: { name: 'Warlock', job: 'Damage', role: 'Curses, plagues and stolen life', kind: 'arcane', main: 'mag', row: 1, color: '#6b3f8f',
    hp: 84, atk: 7, mag: 21, def: 7, spd: 100, crit: 8, tree: [['hex', 1], ['drain', 1], ['curse', 2], ['plague', 4], ['raise', 7], ['wither', 9], ['malice', 3], ['tithe', 6]],
    promos: {
      necromancer: { name: 'Necromancer', role: 'Never fights alone', skills: ['bones', 'skeletons'], m: { mag: .14, hp: .1 }, color: '#5f9a6a' },
      demonologist: { name: 'Demonologist', role: 'Pays in blood and keeps a demon', skills: ['pact', 'demon'], m: { mag: .2 }, color: '#a82d3c' },
      plaguebringer: { name: 'Plaguebringer', role: 'Poison that feeds on itself', skills: ['pandemic', 'carrion'], m: { mag: .12, hp: .1, def: .08 }, color: '#a8b03a' } } },
  cleric: { name: 'Cleric', job: 'Healer', role: 'Heals, shields and smites the dead', kind: 'arcane', main: 'mag', row: 1, color: '#e9e4d0',
    hp: 92, atk: 9, mag: 18, def: 11, spd: 95, crit: 5, tree: [['smite', 1], ['mend', 1], ['purge', 2], ['sanctuary', 4], ['radiance', 7], ['guardlight', 9], ['devotion', 3], ['grace', 6]],
    promos: {
      priest: { name: 'High Priest', role: 'Brings the whole party back', skills: ['miracle', 'angel'], m: { mag: .15, hp: .1 }, color: '#f0c850' },
      inquisitor: { name: 'Inquisitor', role: 'A healer with a temper', skills: ['sunlance', 'verdict'], m: { mag: .18, def: .08 }, color: '#b03a3a' },
      oracle: { name: 'Oracle', role: 'Hastens friends and dooms enemies', skills: ['foresight', 'fate'], m: { mag: .1, spd: .07, hp: .05 }, color: '#5f8fd0' } } },
  druid: { name: 'Druid', job: 'Healer', role: 'Heals over time and wakes a thornling to fight', kind: 'arcane', main: 'mag', row: 1, color: '#7f9a3a',
    hp: 94, atk: 9, mag: 18, def: 10, spd: 98, crit: 6, tree: [['thorn', 1], ['rejuv', 1], ['entangle', 2], ['thornling', 4], ['hurricane', 7], ['barkskin', 9], ['wildgrowth', 3], ['kinship', 6]],
    promos: {
      archdruid: { name: 'Archdruid', role: 'Grows a grove around the party', skills: ['grove', 'ancient'], m: { mag: .14, hp: .1 }, color: '#3f8a5a' },
      wildheart: { name: 'Wildheart', role: 'Runs with the herd and the pack', skills: ['stampede', 'hunt'], m: { mag: .12, spd: .06, hp: .06 }, color: '#b5713a' },
      stormcaller: { name: 'Stormcaller', role: 'Brings down the weather', skills: ['winter', 'skyfire'], m: { mag: .18 }, color: '#6f9fd8' } } },
  bard: { name: 'Bard', job: 'Support', role: 'Speeds up and strengthens everyone else', kind: 'arcane', main: 'mag', row: 1, color: '#c9568e',
    hp: 88, atk: 10, mag: 17, def: 9, spd: 110, crit: 8, tree: [['discord', 1], ['march', 1], ['ballad', 2], ['lullaby', 4], ['encore', 7], ['satire', 9], ['crowd', 3], ['tempo', 6]],
    promos: {
      maestro: { name: 'Maestro', role: 'Brings out the best in everyone', skills: ['finale', 'refrain'], m: { mag: .1, spd: .08 }, color: '#e0a63a' },
      skald: { name: 'Skald', role: 'Sings loud enough to hurt', skills: ['thunder', 'saga'], m: { mag: .16, hp: .1 }, color: '#4a6fa5' },
      jester: { name: 'Jester', role: 'Makes fools of the enemy', skills: ['punchline', 'pratfall'], m: { mag: .1, spd: .05, crit: 5, hp: .05 }, color: '#6fb04a' } } },
};
const promoOf = h => h.promo ? CLASSES[h.cls].promos[h.promo] : null;
/* Everything a hero can learn, with the level each skill needs */
const skillTree = h => CLASSES[h.cls].tree.concat(h.promo ? promoOf(h).skills.map((id, i) => [id, i ? PROMO_SKILL2 : PROMO_LEVEL]) : []);

const PAS_TEXT = {
  hp: v => `+${v}% health`, atk: v => `+${v}% attack`, mag: v => `+${v}% magic`, def: v => `+${v}% guard`, spd: v => `+${v}% speed`, crit: v => `+${v}% critical chance`,
  leech: v => `Heals for ${v}% of all damage dealt`, dodge: v => `+${v}% chance to dodge`, thorns: v => `Returns ${v}% of melee damage taken`, tithe: v => `Basic attacks give ${v} more mana`,
  pool: v => `+${v}% mana and mana regeneration`, minion: v => `Summoned allies are ${v}% stronger`, heal: v => `+${v}% healing and shields`, dot: v => `+${v}% burn, poison and bleed damage`,
  rage: v => `Up to +${v}% damage as health falls`, gold: v => `+${v}% quest gold when in the party`, tavern: v => `Tavern post bonus +${v}%`,
};
const skillMul = r => 1 + .12 * (Math.max(1, r) - 1);
function describeSkill(id, rank = 1) {
  const s = SKILLS[id], cap = t => t[0].toUpperCase() + t.slice(1);
  if (s.pas) return Object.entries(s.pas).map(([k, v]) => PAS_TEXT[k](+(v * Math.max(1, rank) * (k === 'crit' || k === 'tithe' ? 1 : 100)).toFixed(1))).join('. ') + '.';
  const mul = skillMul(rank), pc = x => Math.round(x * mul * 100) + '%', secs = t => Math.round(t * 1.7) + 's';
  const who = id.startsWith('e_') ? { foe: 'one adventurer', foes: 'the whole party', row: 'a cluster of adventurers', ally: 'one monster', allies: 'every monster', self: 'itself' }[s.tgt] : { foe: 'one enemy', foes: 'all enemies', row: 'a cluster of enemies', rand: 'random enemies', ally: 'one ally', allies: 'the whole party', self: 'self' }[s.tgt];
  const names = l => l.map(k => STATUS[k].name.toLowerCase()).join(l.length > 2 ? ', ' : ' or ');
  const out = [];
  if (s.zone) out.push(`Marks ${s.zone.n > 1 ? s.zone.n + ' circles' : 'a circle'} on the ground. ${s.zone.t}s later anyone still inside takes ${pc(s.pow)} ${TYPES[s.type].toLowerCase()} damage${s.zone.linger ? `, and the ground hurts for ${s.zone.linger}s more` : ''}`);
  else if (s.pow) out.push(`${s.hits ? s.hits + ' hits of ' : ''}${pc(s.pow)} ${s.prism ? '' : TYPES[s.type].toLowerCase() + ' '}damage to ${who}`);
  if (s.prism) out.push('Takes whatever form the target is weak to');
  if (s.summon) { const m = MINIONS[s.summon[0]]; out.push(`Summons ${s.summon[1] > 1 ? `${s.summon[1]} ${m.name.replace(/f$/, 've').toLowerCase()}s` : `a ${m.name.toLowerCase()}`.replace(/^a (?=[aeiou])/, 'an ')} ${m.hatch ? `that hatch after ${m.life}s` : m.life < 60 ? `for ${m.life}s` : ''}${m.taunt ? ' that draws enemies to it' : ''}`); }
  if (s.revive) out.push(`Revives ${s.tgt === 'ally' ? 'a fallen ally' : 'fallen allies'} at ${Math.round(s.revive * 100)}% health`);
  if (s.heal) out.push(`Heals ${who} for ${pc(s.heal)} of magic`);
  if (s.mend) out.push(`Heals ${who} for ${pc(s.mend)} of their health`);
  if (s.shield) out.push(`Shields ${who} for ${pc(s.shield)} of guard or magic`);
  if (s.cleanse) out.push('Removes harmful effects');
  if (s.focus) out.push(`Gives ${who} ${s.focus * 10} mana`);
  if (s.again) out.push('That ally attacks at once and all their cooldowns reset');
  if (s.partyHeal) out.push(`Heals the party for ${pc(s.partyHeal)} of magic`);
  const f = (l, w) => (l || []).forEach(([k, c, t]) => out.push(`${c < 1 ? Math.round(c * 100) + '% chance: ' : ''}${STATUS[k].name} ${w} for ${secs(t)}`));
  f(s.fx, s.pow ? '' : 'on ' + who); f(s.self, id.startsWith('e_') ? 'on itself' : 'on self'); f(s.party, 'on the party');
  if (s.vs) out.push(`+${Math.round(s.vs[1] * 100)}% damage if the target has ${names(s.vs[0])}`);
  if (s.execute) out.push(`+${Math.round(s.execute * 100)}% damage to anyone under 40% health`);
  if (s.leap) out.push('Leaps straight to the target');
  if (s.push) out.push(s.push < 0 ? 'Pulls them out of line' : 'Knocks them back');
  if (s.shell) out.push(`Shields itself for ${Math.round(s.shell * 100)}% of its health`);
  if (s.fly) out.push(`Flies for ${s.fly}s. Melee attacks cannot reach it`);
  if (s.charge) out.push('Long wind-up: break its guard to stop it');
  if (s.leech) out.push(`Heals for ${Math.round(s.leech * 100)}% of damage dealt`);
  if (s.recoil) out.push(`Costs ${Math.round(s.recoil * 100)}% of own health`);
  if (s.sure) out.push('Always a critical hit');
  if (s.critUp) out.push(`+${s.critUp}% critical chance`);
  if (s.refund) out.push(`Gives back ${s.refund * 10} mana on a kill`);
  if (s.pips > 1) out.push(`Breaks ${s.pips} guard on a weakness`);
  return out.map(t => cap(t.replace(/\s+/g, ' ').trim())).join('. ') + '.';
}
