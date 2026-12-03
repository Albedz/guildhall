'use strict';
/* Game content: statuses, enemies, regions, rooms, items, names. Classes and their skills are in classes.js.
   Files are plain scripts sharing one scope, so index.html works from disk. */

const TYPES = {
  slash: 'Slash', pierce: 'Pierce', blunt: 'Blunt', fire: 'Fire',
  frost: 'Frost', holy: 'Holy', shadow: 'Shadow', nature: 'Nature',
};

const STATUS = {
  burn: { name: 'Burn', bad: 1, desc: 'Takes fire damage every second' },
  poison: { name: 'Poison', bad: 1, desc: 'Takes poison damage every second' },
  bleed: { name: 'Bleed', bad: 1, desc: 'Takes damage every second' },
  stun: { name: 'Stun', bad: 1, desc: 'Cannot act, and stops casting' },
  slow: { name: 'Slow', bad: 1, desc: 'Attacks, moves and casts 30% slower' },
  atkDown: { name: 'Weak', bad: 1, desc: 'Deals 25% less damage' },
  defDown: { name: 'Exposed', bad: 1, desc: 'Takes 30% more damage' },
  mark: { name: 'Marked', bad: 1, desc: '+30% chance to be critically hit' },
  regen: { name: 'Regen', desc: 'Heals every second' },
  atkUp: { name: 'Fury', desc: 'Deals 30% more damage' },
  defUp: { name: 'Braced', desc: 'Takes 30% less damage' },
  haste: { name: 'Haste', desc: 'Attacks, moves and casts 30% faster' },
  taunt: { name: 'Taunt', desc: 'Enemies must target this unit' },
  evade: { name: 'Evade', desc: '50% chance to dodge attacks' },
  shield: { name: 'Shield', desc: 'Absorbs damage' },
  doom: { name: 'Doom', bad: 1, desc: 'Terrible damage when the time runs out. Cleanse it, or break or beat the caster' },
  swallow: { name: 'Swallowed', bad: 1, desc: 'Trapped and losing health until the swallower is broken' },
};

/* Enemy skills. Hero skills, and what every field means, are in classes.js. Extra fields for monsters:
   cd: cooldown in beats x 1.3   charge: a long wind-up that breaking guard cancels
   aim: back | any    who it is aimed at; otherwise whoever they are fighting
   zone: { r, t, n, linger, land } marks n circles on the ground that burst after t seconds. Fighters run out of them,
         so speed saves them. linger: the ground keeps hurting. land: the caster comes down in the first circle
   fly: seconds in the air, where melee cannot reach     air: only used while flying     shell: shield as a share of own health */
const SKILLS = {
  e_hit: { name: 'Attack', tgt: 'foe', m: 1, type: 'blunt', pow: 1 },
  e_bite: { name: 'Bite', tgt: 'foe', m: 1, type: 'pierce', pow: 1.05 },
  e_throw: { name: 'Throw Knife', tgt: 'foe', type: 'pierce', pow: .9 },
  e_bolt: { name: 'Dark Bolt', tgt: 'foe', type: 'shadow', pow: 1 },
  e_ember: { name: 'Ember', tgt: 'foe', type: 'fire', pow: .95, fx: [['burn', .4, 3]] },
  e_chill: { name: 'Chill Touch', tgt: 'foe', type: 'frost', pow: .95, fx: [['slow', .5, 2]] },
  e_savage: { name: 'Savage', tgt: 'foe', m: 1, type: 'slash', pow: 1.6, cd: 3 },
  e_venom: { name: 'Venom Fang', tgt: 'foe', m: 1, type: 'nature', pow: .8, cd: 2, fx: [['poison', .9, 3]] },
  e_spores: { name: 'Spore Cloud', tgt: 'foes', type: 'nature', pow: .35, cd: 4, fx: [['poison', .6, 2]] },
  e_web: { name: 'Web', tgt: 'foe', cd: 4, aim: 'any', fx: [['slow', 1, 3], ['defDown', 1, 2]] },
  e_howl: { name: 'Howl', tgt: 'allies', cd: 5, fx: [['atkUp', 1, 2]] },
  e_mend: { name: 'Dark Mend', tgt: 'ally', cd: 3, heal: 1.8 },
  e_wail: { name: 'Wail', tgt: 'foes', type: 'shadow', pow: .5, cd: 4, fx: [['atkDown', .7, 2]] },
  e_harden: { name: 'Harden', tgt: 'self', cd: 5, self: [['defUp', 1, 3]], shield: .8 },
  e_sweep: { name: 'Sweep', tgt: 'row', m: 1, type: 'blunt', pow: .95, cd: 2 },
  e_breath: { name: 'Fire Breath', tgt: 'foes', type: 'fire', pow: .7, cd: 3, fx: [['burn', .5, 2]] },
  e_pounce: { name: 'Pounce', tgt: 'foe', aim: 'back', leap: 1, type: 'pierce', pow: 1.2, cd: 4, fx: [['bleed', .7, 3]] },
  e_spit: { name: 'Acid Puddle', tgt: 'foe', aim: 'any', type: 'nature', pow: .8, cd: 4, zone: { r: 34, t: 1.6, n: 1, linger: 4 } },
  e_bomb: { name: 'Powder Keg', tgt: 'foe', aim: 'any', type: 'fire', pow: 1.6, cd: 4, zone: { r: 40, t: 1.8, n: 1 } },
  e_boulder: { name: 'Boulder', tgt: 'foe', aim: 'back', type: 'blunt', pow: 1.7, cd: 4, zone: { r: 38, t: 1.7, n: 1 }, fx: [['stun', .4, 1]] },
  e_sip: { name: 'Blood Sip', tgt: 'foe', m: 1, type: 'pierce', pow: 1.2, cd: 3, leech: 1 },
  e_rattle: { name: 'Bone Wall', tgt: 'allies', cd: 5, shield: .7 },
  e_fade: { name: 'Fade', tgt: 'self', cd: 5, self: [['evade', 1, 3]] },
  e_drag: { name: 'Drag Under', tgt: 'foe', aim: 'back', type: 'frost', pow: .7, cd: 5, push: -110, fx: [['slow', 1, 2]] },
  e_grip: { name: 'Shadow Grip', tgt: 'foe', aim: 'back', type: 'shadow', pow: .9, cd: 5, push: -130, fx: [['defDown', 1, 2]] },
  e_doom: { name: 'Grave Mark', tgt: 'foe', aim: 'any', cd: 7, fx: [['doom', 1, 5]] },
  e_firepool: { name: 'Burning Ground', tgt: 'foe', aim: 'any', type: 'fire', pow: .9, cd: 4, zone: { r: 38, t: 1.5, n: 1, linger: 5 } },
  e_dive: { name: 'Dive', tgt: 'row', aim: 'back', leap: 1, type: 'pierce', pow: 1.1, cd: 5 },
  e_stomp: { name: 'Ground Slam', tgt: 'foe', type: 'blunt', pow: 1.5, cd: 4, zone: { r: 52, t: 1.7, n: 1 }, fx: [['slow', .7, 2]] },
  // Bosses
  e_engulf: { name: 'Royal Engulf', tgt: 'foe', aim: 'any', type: 'nature', pow: 1.3, charge: 1, cd: 5, fx: [['swallow', 1, 4]] },
  e_flop: { name: 'Belly Flop', tgt: 'foe', aim: 'back', type: 'blunt', pow: 1.7, cd: 4, zone: { r: 54, t: 2, n: 1, land: 1 }, fx: [['slow', 1, 2]] },
  e_split: { name: 'Split', tgt: 'self', cd: 99, summon: ['slimelet', 3] },
  e_brood: { name: 'Brood Swarm', tgt: 'foes', type: 'nature', pow: 1, charge: 1, cd: 4, fx: [['poison', 1, 3]] },
  e_eggs: { name: 'Lay Eggs', tgt: 'self', cd: 99, summon: ['egg', 3] },
  e_cocoon: { name: 'Cocoon', tgt: 'foe', aim: 'any', cd: 5, fx: [['stun', 1, 2]] },
  e_requiem: { name: 'Requiem', tgt: 'foes', type: 'shadow', pow: 1.4, charge: 1, cd: 4, fx: [['atkDown', 1, 2]] },
  e_bell: { name: 'The Bell Tolls', tgt: 'foe', aim: 'any', cd: 7, fx: [['doom', 1, 5]] },
  e_rise: { name: 'Rise, Brothers', tgt: 'self', cd: 99, summon: ['guard', 2] },
  e_crush: { name: 'Skull Crusher', tgt: 'row', type: 'blunt', pow: 1.9, charge: 1, cd: 4, fx: [['stun', .3, 1]] },
  e_split3: { name: 'Earth Split', tgt: 'foe', aim: 'any', type: 'blunt', pow: 1.5, cd: 4, zone: { r: 40, t: 1.8, n: 3 }, fx: [['stun', .3, 1]] },
  e_drums: { name: 'War Drums', tgt: 'allies', cd: 99, summon: ['raider', 2], fx: [['atkUp', 1, 4]] },
  e_blood: { name: 'Blood for Gruk', tgt: 'self', cd: 99, self: [['haste', 1, 8], ['atkUp', 1, 8]] },
  e_avalanche: { name: 'Avalanche', tgt: 'foes', type: 'frost', pow: 1.5, charge: 1, cd: 4, fx: [['slow', 1, 2]] },
  e_icicles: { name: 'Falling Ice', tgt: 'foe', aim: 'any', type: 'frost', pow: 1.4, cd: 4, zone: { r: 36, t: 1.7, n: 4 }, fx: [['slow', 1, 2]] },
  e_shell: { name: 'Ice Shell', tgt: 'self', cd: 99, shell: .12, summon: ['shard', 2] },
  e_inferno: { name: 'Crownfire', tgt: 'foes', type: 'fire', pow: 1.7, charge: 1, cd: 4, fx: [['burn', 1, 3]] },
  e_takeoff: { name: 'Take Flight', tgt: 'self', cd: 99, fly: 9 },
  e_strafe: { name: 'Strafing Fire', tgt: 'foe', aim: 'any', air: 1, type: 'fire', pow: 1.2, cd: .9, zone: { r: 44, t: 1.6, n: 2, linger: 4 } },
  e_faithful: { name: 'Call the Faithful', tgt: 'self', cd: 99, summon: ['zealot', 2] },
  e_tail: { name: 'Tail Lash', tgt: 'row', m: 1, type: 'blunt', pow: 1.1, cd: 3, push: 40 },
};

const RARITY = [
  { name: 'Common', mul: 1, wage: 1, fee: 60, color: '#8b9688' },
  { name: 'Skilled', mul: 1.09, wage: 1.4, fee: 130, color: '#3f8f5f' },
  { name: 'Elite', mul: 1.2, wage: 2, fee: 300, color: '#3d76c9' },
  { name: 'Legendary', mul: 1.34, wage: 3, fee: 800, color: '#d98a1f' },
];

const TRAITS = {
  stout: { name: 'Stout', desc: '+14% health', m: { hp: .14 } },
  strong: { name: 'Strong Arm', desc: '+10% attack', m: { atk: .1 } },
  gifted: { name: 'Gifted', desc: '+10% magic', m: { mag: .1 } },
  swift: { name: 'Swift', desc: '+7% speed', m: { spd: .07 } },
  tough: { name: 'Thick Skin', desc: '+15% guard', m: { def: .15 } },
  lucky: { name: 'Lucky', desc: '+6% critical chance', m: { crit: 6 } },
  learner: { name: 'Quick Learner', desc: '+20% experience', xp: .2 },
  humble: { name: 'Humble', desc: 'Half wages', wage: -.5 },
  loyal: { name: 'Loyal', desc: 'Morale never falls below 50', loyal: 1 },
  cheery: { name: 'Cheery', desc: 'Lifts everyone\'s morale each day', cheery: 1 },
  healer: { name: 'Fast Healer', desc: 'Recovers twice as fast at home', heal: 1 },
  haggler: { name: 'Haggler', desc: '+8% quest gold when in the party', gold: .08 },
  greedy: { name: 'Greedy', desc: '+60% wages, +8% attack and magic', wage: .6, m: { atk: .08, mag: .08 } },
  frail: { name: 'Frail', desc: '-10% health, +10% speed', m: { hp: -.1, spd: .1 } },
  drunk: { name: 'Big Drinker', desc: 'Slower by 5%, tavern takings +4%', m: { spd: -.05 }, tavern: .04 },
};

const NAMES = ('Aldo Bryn Corvin Dessa Edric Fenna Garrick Hollis Isolde Jorin Kessa Lorcan Maren Nils Odette Perrin Quill Rowan Sorrel Tamsin Ulric Vesper Wren Yara Zane ' +
  'Ansel Birch Calla Dorn Elowen Finch Greta Hale Ivo Juniper Kip Linnet Moss Nell Osric Petra Rook Saffron Thorne Una Vance Willa Ash Bram Cleo').split(' ');
const SURNAMES = ('Ashdown Barrowby Copperpot Dunmere Eastfold Fairwind Greyling Hobbs Inkwell Jory Kettle Larkspur Millstone Nettleby Oakhand Pike Quarrier ' +
  'Redfern Stoutly Thistle Underhill Vane Wainwright Yarrow Brackwater Candlewick Duskmantle Flint Goosefeather Hawthorn').split(' ');

const E = (name, spr, hp, atk, def, spd, pips, weak, skills, drop, o = {}) => ({ name, spr, hp, atk, def, spd, pips, weak, skills, drop, row: 0, ...o });
const ENEMIES = {
  slime: E('Moss Slime', 'slime', 54, 11, 5, 80, 2, ['slash', 'fire'], ['e_hit', 'e_spit'], 'essence', { c: '#6dbb4a' }),
  wolf: E('Grey Wolf', 'wolf', 46, 13, 5, 112, 2, ['fire', 'pierce'], ['e_bite', 'e_howl', 'e_pounce'], 'hide', { c: '#8a8f98', dive: 1 }),
  goblin: E('Goblin', 'goblin', 50, 12, 7, 98, 2, ['slash', 'frost'], ['e_hit', 'e_savage', 'e_bomb'], 'ore', { c: '#7ea63c' }),
  shroom: E('Sporecap', 'shroom', 44, 11, 5, 84, 2, ['fire', 'slash'], ['e_bolt', 'e_spores'], 'essence', { c: '#d0563f', row: 1 }),
  bat: E('Cave Bat', 'bat', 40, 13, 4, 122, 2, ['pierce', 'holy'], ['e_bite', 'e_wail', 'e_sip'], 'hide', { c: '#6a5480', row: 1, dive: 1 }),
  spider: E('Tunnel Spider', 'spider', 52, 13, 7, 104, 2, ['fire', 'blunt'], ['e_bite', 'e_venom', 'e_web'], 'essence', { c: '#4c4a5e' }),
  thrower: E('Goblin Thrower', 'goblin', 46, 14, 6, 102, 2, ['slash', 'frost'], ['e_throw', 'e_bomb'], 'ore', { c: '#b39a3e', row: 1 }),
  rockling: E('Rockling', 'golem', 70, 12, 14, 76, 3, ['blunt', 'frost'], ['e_hit', 'e_harden', 'e_boulder'], 'ore', { c: '#9a8f80' }),
  skeleton: E('Crypt Guard', 'skeleton', 56, 14, 9, 94, 3, ['blunt', 'holy'], ['e_hit', 'e_savage', 'e_rattle'], 'ore', { c: '#e3dfc8' }),
  ghost: E('Pale Shade', 'ghost', 46, 14, 5, 108, 2, ['holy', 'fire'], ['e_chill', 'e_wail', 'e_fade'], 'essence', { c: '#bfe0e0', row: 1 }),
  drowned: E('Drowned One', 'goblin', 74, 13, 8, 82, 3, ['slash', 'holy'], ['e_hit', 'e_venom', 'e_drag'], 'hide', { c: '#5f9490' }),
  acolyte: E('Grave Acolyte', 'cultist', 48, 14, 6, 98, 2, ['pierce', 'slash'], ['e_bolt', 'e_mend', 'e_doom'], 'essence', { c: '#3f5a52', row: 1 }),
  imp: E('Cinder Imp', 'imp', 46, 15, 6, 116, 2, ['frost', 'holy'], ['e_ember', 'e_firepool'], 'essence', { c: '#d4502c', row: 1 }),
  orc: E('Orc Raider', 'orc', 78, 15, 10, 92, 3, ['pierce', 'frost'], ['e_hit', 'e_savage', 'e_sweep'], 'ore', { c: '#6f8f4a' }),
  salamander: E('Salamander', 'drake', 66, 14, 10, 96, 3, ['frost', 'blunt'], ['e_bite', 'e_breath', 'e_firepool'], 'hide', { c: '#d8772b' }),
  shaman: E('Orc Shaman', 'orc', 56, 14, 7, 98, 2, ['slash', 'shadow'], ['e_ember', 'e_howl', 'e_mend'], 'essence', { c: '#8a7a4a', row: 1 }),
  frostwolf: E('Rime Wolf', 'wolf', 58, 15, 7, 116, 2, ['fire', 'blunt'], ['e_bite', 'e_howl', 'e_pounce'], 'hide', { c: '#a9cfe6', dive: 1 }),
  icegolem: E('Ice Golem', 'golem', 86, 14, 15, 78, 4, ['fire', 'blunt'], ['e_hit', 'e_stomp', 'e_harden'], 'ore', { c: '#8fc3dc' }),
  wraith: E('Snow Wraith', 'ghost', 52, 16, 6, 110, 2, ['holy', 'fire'], ['e_chill', 'e_wail', 'e_fade', 'e_grip'], 'essence', { c: '#9aa8e0', row: 1 }),
  yeti: E('Yeti', 'orc', 88, 15, 10, 90, 3, ['fire', 'pierce'], ['e_hit', 'e_sweep', 'e_boulder'], 'hide', { c: '#dfe8ea' }),
  drake: E('Crown Drake', 'drake', 78, 16, 11, 104, 3, ['frost', 'pierce'], ['e_bite', 'e_breath', 'e_dive'], 'hide', { c: '#b23a4a' }),
  cultist: E('Flame Cultist', 'cultist', 56, 16, 7, 100, 2, ['holy', 'slash'], ['e_ember', 'e_mend', 'e_doom'], 'essence', { c: '#8f2f2a', row: 1 }),
  obsidian: E('Obsidian Golem', 'golem', 92, 15, 16, 80, 4, ['blunt', 'nature'], ['e_hit', 'e_stomp', 'e_harden'], 'ore', { c: '#4a4458' }),
  dread: E('Dread Knight', 'dread', 80, 17, 13, 96, 3, ['holy', 'shadow'], ['e_hit', 'e_savage', 'e_sweep', 'e_grip'], 'ore', { c: '#3a3f52' }),
  // Bosses
  kingslime: E('King Slime', 'slime', 330, 13, 7, 92, 5, ['slash', 'fire'], ['e_hit', 'e_sweep', 'e_flop', 'e_engulf'], 'essence', { c: '#4aa87a', boss: 1, phases: [[.7, 'e_split', 'The King comes apart!'], [.35, 'e_split', 'The King comes apart again!']], k: 1.9 }),
  broodqueen: E('Brood Queen', 'spider', 350, 13, 9, 104, 5, ['fire', 'blunt'], ['e_bite', 'e_web', 'e_venom', 'e_cocoon', 'e_brood'], 'essence', { c: '#6a3a52', boss: 1, phases: [[.75, 'e_eggs', 'She lays eggs. Smash them before they hatch!'], [.4, 'e_eggs', 'More eggs!']], k: 1.9 }),
  boneabbot: E('The Bone Abbot', 'lich', 360, 15, 9, 100, 5, ['holy', 'blunt'], ['e_bolt', 'e_wail', 'e_bell', 'e_requiem'], 'essence', { c: '#4a3f7a', boss: 1, phases: [[.65, 'e_rise', 'The Abbot calls the dead to prayer'], [.3, 'e_rise', 'The crypt answers once more']], k: 1.7 }),
  warlordgruk: E('Warlord Gruk', 'orc', 410, 16, 11, 98, 6, ['pierce', 'frost'], ['e_hit', 'e_sweep', 'e_howl', 'e_split3', 'e_crush'], 'ore', { c: '#4f7a3f', boss: 1, phases: [[.7, 'e_drums', 'War drums! Raiders join the fight'], [.35, 'e_blood', 'Gruk sees red']], k: 1.8 }),
  colossus: E('Frost Colossus', 'golem', 460, 16, 14, 90, 7, ['fire', 'blunt'], ['e_hit', 'e_sweep', 'e_icicles', 'e_avalanche'], 'ore', { c: '#6aa8d0', boss: 1, phases: [[.7, 'e_shell', 'Ice closes over the Colossus'], [.35, 'e_shell', 'The ice grows back']], k: 1.9 }),
  dragon: E('Vharaxis', 'dragon', 560, 17, 13, 106, 8, ['frost', 'pierce'], ['e_bite', 'e_tail', 'e_breath', 'e_firepool', 'e_inferno', 'e_strafe'], 'hide', { c: '#c02f2f', boss: 1, phases: [[.75, 'e_takeoff', 'Vharaxis takes to the air! Only arrows and spells can reach it'], [.5, 'e_faithful', 'Zealots rush to the dragon'], [.3, 'e_takeoff', 'Vharaxis takes flight again!']], k: 1 }),
};

const REGIONS = [
  { id: 'moss', name: 'Mosswood', foes: ['slime', 'wolf', 'goblin', 'shroom'], boss: 'kingslime', color: '#4f8a4a' },
  { id: 'mine', name: 'The Old Mines', foes: ['bat', 'spider', 'thrower', 'rockling'], boss: 'broodqueen', color: '#8a6f4c' },
  { id: 'crypt', name: 'The Drowned Crypt', foes: ['skeleton', 'ghost', 'drowned', 'acolyte'], boss: 'boneabbot', color: '#3f7d80' },
  { id: 'ember', name: 'The Ember Waste', foes: ['imp', 'orc', 'salamander', 'shaman'], boss: 'warlordgruk', color: '#c2602e' },
  { id: 'frost', name: 'The Frost Reach', foes: ['frostwolf', 'icegolem', 'wraith', 'yeti'], boss: 'colossus', color: '#5f98bd' },
  { id: 'crown', name: "Dragon's Crown", foes: ['drake', 'cultist', 'obsidian', 'dread'], boss: 'dragon', color: '#a3343f' },
];

const RANKS = [
  { name: 'Copper', need: 40, color: '#c47a45' },
  { name: 'Iron', need: 130, color: '#9aa3a8' },
  { name: 'Silver', need: 280, color: '#d5dde0' },
  { name: 'Gold', need: 500, color: '#f2b632' },
  { name: 'Mithril', need: 800, color: '#7fd0d8' },
  { name: 'Adamant', need: 1180, color: '#c85fa0' },
  { name: 'Legend', need: Infinity, color: '#f25a3c' },
];

const HUNT_NAMES = {
  moss: ['Trouble at the Mill', 'Howls After Dark', 'The Missing Beehives', 'Clear the Charcoal Road', 'Goblins in the Turnips'],
  mine: ['Reopen Shaft Nine', 'Silk for the Tailor', 'The Miners Won\'t Go Back', 'Lights Below', 'Stolen Payroll'],
  crypt: ['Bells Under the Water', 'The Sexton\'s Request', 'Quiet the Lower Vault', 'A Debt to the Dead', 'Recover the Reliquary'],
  ember: ['Burning Caravans', 'Raiders on the Salt Road', 'Break the War Drums', 'Glass for the Alchemist', 'The Ash Toll'],
  frost: ['No Word from Highwatch', 'The Frozen Pass', 'Tracks Like Cartwheels', 'Bring Back the Beacon', 'Winter Came Early'],
  crown: ['Smoke on the Summit', 'Break the Flame Rite', 'The Black Garrison', 'Scales for the Crown', 'The Last Watchtower'],
};
const ERRANDS = [
  { name: 'Escort the Wool Merchant', stat: 'grit' }, { name: 'Guard the Harvest Cart', stat: 'grit' },
  { name: 'Haul Stone for the Bridge', stat: 'might' }, { name: 'Win the Village Arm-Wrestle', stat: 'might' },
  { name: 'Translate an Old Map', stat: 'wits' }, { name: 'Settle a Boundary Dispute', stat: 'wits' },
  { name: 'Deliver an Urgent Letter', stat: 'speed' }, { name: 'Chase Down a Prize Pig', stat: 'speed' },
];
const ERRAND_STATS = { grit: 'Grit', might: 'Might', wits: 'Wits', speed: 'Speed' };

const MAX_ROOM = 5;
const ROOMS = {
  library: { name: 'Scriptorium', cost: 320, blurb: 'Train apprentices into any class. Veterans earn advanced classes here.',
    fx: l => [`Apprentice training: ${[0, 60, 48, 40, 32, 24][l]}h`, `Apprentices start at level ${[0, 1, 3, 6, 9, 12][l]}`, 'Advanced classes from level 10'], best: ['mage', 'warlock'], post: 'Apprentices learn 30% faster' },
  beacon: { name: 'Signal Fire', cost: 450, blurb: 'Light it with crests and heroes answer from far away.',
    fx: l => [`Elite or better: ${Math.round((BEACON_ODDS[l][2] + BEACON_ODDS[l][3]) * 100)}%`, `${l} crest${l > 1 ? 's' : ''} every 2 days`], best: ['bard', 'monk'], post: 'Doubles the crests it makes' },
  infirmary: { name: 'Infirmary', cost: 160, blurb: 'Gets wounded adventurers back on their feet.',
    fx: l => [`Healing at home: ${3 + [0, 3, 5, 8, 12, 18][l]}% of health an hour`], best: ['cleric', 'druid'], post: 'Healing +40%' },
  barracks: { name: 'Bunkroom', cost: 120, blurb: 'Beds. You can only employ as many adventurers as you can house.',
    fx: l => [`Room for ${[0, 5, 7, 10, 13, 16][l]} adventurers`], best: [], post: null },
  desk: { name: 'Contract Desk', short: 'Contracts', cost: 140, blurb: 'Where quests come in and parties go out.',
    fx: l => [`${3 + l} contracts on the board`, `${[0, 2, 3, 3, 4, 5][l]} parties out at once`], best: ['knight', 'lancer'], post: 'Quest gold +8%' },
  yard: { name: 'Training Yard', short: 'Yard', cost: 140, blurb: 'Adventurers posted here earn experience while you do other things.',
    fx: l => [`${l} training place${l > 1 ? 's' : ''}`, `${[0, 3, 6, 11, 18, 28][l]} experience an hour`, `Trains up to level ${[0, 5, 8, 12, 16, 20][l]}`], best: [], post: 'Train here', slots: l => l },
  tavern: { name: 'Tavern', cost: 110, blurb: 'Your steady income. Travellers drink here, and some look for work.',
    fx: l => [`About ${[0, 45, 80, 130, 195, 280][l]} gold a day before bonuses`, `${[0, 2, 3, 3, 4, 5][l]} job-seekers each morning`], best: ['bard'], post: 'Takings +25%' },
  market: { name: 'Market Stall', short: 'Market', cost: 170, blurb: 'Sells trinkets to visitors and gets better prices for materials.',
    fx: l => [`About ${[0, 22, 45, 80, 125, 190][l]} gold a day`, `Materials sell at ${[50, 80, 95, 110, 125, 140][l]}% of the going rate`], best: ['rogue', 'ranger'], post: 'Stall income +30%' },
  forge: { name: 'Forge', cost: 200, blurb: 'Makes and improves weapons, armour and charms.',
    fx: l => [`Forges tier ${l} gear`, `Improves gear up to +${l}`], best: ['berserker', 'tinker'], post: 'Forging costs 20% less' },
};
const BEACON_ODDS = [[1, 0, 0, 0], [.4, .42, .15, .03], [.32, .45, .19, .04], [.24, .46, .24, .06], [.16, .45, .3, .09], [.08, .42, .37, .13]];
const ROOM_GRID = [['library', 'beacon', 'infirmary'], ['barracks', 'desk', 'yard'], ['tavern', 'market', 'forge']];

const GEAR_NAMES = {
  heavy: ['Rusted Blade', 'Iron Cleaver', 'Crypt Breaker', 'Warforged Edge', 'Glacier Maul', 'Dragonbone Greatsword'],
  light: ['Bent Shortbow', 'Tunnel Fang', 'Gravewood Bow', 'Ember Stiletto', 'Frostwind Bow', 'Drakewing Bow'],
  arcane: ['Crooked Wand', 'Lantern Staff', 'Reliquary Rod', 'Cinder Sceptre', 'Icicle Staff', 'Crownfire Staff'],
  armor: ['Padded Coat', 'Miner\'s Mail', 'Sexton\'s Plate', 'Salt Road Harness', 'Yeti-Hide Coat', 'Scale of the Crown'],
  trinket: ['Copper Charm', 'Glowworm Vial', 'Finger Bone', 'Ember Glass', 'Frozen Tear', 'Dragon\'s Tooth'],
};
const KIND_NAMES = { heavy: 'Heavy weapon', light: 'Light weapon', arcane: 'Arcane focus', armor: 'Armour', trinket: 'Charm' };
const PERKS = {
  leech: { name: 'Thirsting', desc: 'Heals for 10% of damage dealt' },
  focus: { name: 'Clear-Minded', desc: 'Starts battle with +30 mana' },
  thorns: { name: 'Barbed', desc: 'Returns 20% of melee damage taken' },
  ember: { name: 'Smouldering', desc: 'Basic attacks have a 40% chance to burn' },
  breaker: { name: 'Shattering', desc: 'Weak hits break 1 extra guard' },
  slayer: { name: 'Giant-Killing', desc: '+18% damage to bosses' },
  scholar: { name: 'Studious', desc: '+20% experience' },
  gilded: { name: 'Gilded', desc: '+10% quest gold' },
  mending: { name: 'Mending', desc: 'Begins each battle with Regen' },
};
const MATS = { hide: { name: 'Hide', price: 5 }, ore: { name: 'Ore', price: 6 }, essence: { name: 'Essence', price: 8 } };

const POLICY = {
  ale: [
    { name: 'Cheap', inc: .75, morale: 2, seek: 1, desc: 'Less income. Morale rises and one more job-seeker turns up.' },
    { name: 'Fair', inc: 1, morale: 0, seek: 0, desc: 'Nobody complains.' },
    { name: 'Steep', inc: 1.3, morale: -2, seek: -1, desc: 'More income. Morale falls and one fewer job-seeker turns up.' }],
  cut: [
    { name: 'Generous', keep: .6, morale: 8, desc: 'Guild keeps 60% of quest gold. Parties come home happy.' },
    { name: 'Fair', keep: .75, morale: 3, desc: 'Guild keeps 75% of quest gold.' },
    { name: 'Tight', keep: .9, morale: -5, desc: 'Guild keeps 90% of quest gold. Morale drops after every quest.' }],
};
