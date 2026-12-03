// Run: node --test test/
import test from 'node:test'; import assert from 'node:assert/strict';
import { loadGame, seeded, campaign } from './sim.mjs';
const G0 = loadGame();
const fresh = (seed = 1, party = ['knight', 'ranger', 'cleric']) => { const G = loadGame(); G.rnd = seeded(seed); G.newGame('Test', 0, party); return G; };
const sane = (G, where) => JSON.stringify(G.S, (k, v) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), `${k} is ${v} ${where}`); return v; });

test('every class tree, promotion and enemy refers to real skills', () => {
  const G = loadGame();
  for (const c of Object.values(G.CLASSES)) { for (const [id] of c.tree) assert.ok(G.SKILLS[id], id); for (const p of Object.values(c.promos)) { assert.equal(p.skills.length, 2, p.name); for (const id of p.skills) assert.ok(G.SKILLS[id], id); } }
  for (const e of Object.values(G.ENEMIES)) for (const s of e.skills) assert.ok(G.SKILLS[s], s);
  for (const id in G.SKILLS) if (!id.startsWith('e_')) assert.doesNotMatch(G.describeSkill(id, 2), /undefined|NaN|\[object/, id);
});

const bout = (G, party, foes, lvl = 8) => new G.Battle(party.map(cls => G.heroUnit(G.makeHero({ cls, lvl }))), [foes.map(e => G.enemyUnit(e, lvl))]);
test('every hero and enemy skill can be used without breaking a fight', () => {
  const G = fresh(5), names = Object.keys(G.SKILLS).filter(s => !G.SKILLS[s].pas);
  for (const id of names) {
    const b = bout(G, ['knight', 'mage', 'cleric', 'bard'], ['orc', 'orc', 'imp']), u = b.side(id.startsWith('e_') ? 1 : 0)[0]; u.skills.push({ id, rank: 3 }); u.mana = u.maxMana = 100; b.units.forEach((x, i) => { x.x = 200 + i * 3; });
    if (G.SKILLS[id].dead) b.side(0)[1].hp = 0;
    const t = b.targets(u, id); assert.ok(t.length, id + ' has targets'); b.ev = []; b.use(u, id, t[0]); assert.ok(b.ev.some(e => e.t === 'use' && e.skill === id), id);
    for (let i = 0; i < 100; i++) b.step(); for (const x of b.units) { assert.ok(Number.isFinite(x.hp + x.x + x.y + x.mana) && x.hp >= 0 && x.hp <= x.max, id); assert.ok(x.mana >= 0 && x.mana <= x.maxMana, id + ' mana'); }
  }
});

test('abilities cost mana and go on cooldown; nobody casts what they cannot afford', () => {
  const G = fresh(9), b = bout(G, ['mage'], ['golem' in G.ENEMIES ? 'golem' : 'icegolem']), m = b.side(0)[0]; m.mana = 50; b.use(m, 'icelance', b.side(1)[0]); assert.equal(m.mana, 30); assert.ok(m.cds.icelance > 0); assert.equal(b.canUse(m, 'icelance'), false);
  m.mana = 5; m.cds = {}; assert.equal(b.choose(m), null); b.use(m, 'icelance', b.side(1)[0]); assert.equal(m.mana, 5, 'no cast without mana');
});

test('speed means more attacks, magic means more casting', () => {
  const G = fresh(10), count = tweak => { let hits = 0, casts = 0; for (let i = 0; i < 12; i++) { const b = bout(G, ['mage'], ['icegolem']), m = b.side(0)[0], e = b.side(1)[0]; tweak(m); m.max = m.hp = e.max = e.hp = 1e6; for (let s = 0; s < 600; s++) for (const v of b.step()) if (v.t === 'use' && v.u === m.uid) v.basic ? hits++ : casts++; } return { hits, casts }; };
  const base = count(() => {}), fast = count(m => { m.spd *= 1.5; }), wise = count(m => { m.maxMana *= 1.6; m.regen *= 1.6; });
  assert.ok(fast.hits + fast.casts > (base.hits + base.casts) * 1.2, JSON.stringify({ base, fast })); assert.ok(wise.casts > base.casts * 1.1, JSON.stringify({ base, wise }));
});

test('breaking a boss cancels its charged attack and leaves it helpless', () => {
  const G = fresh(2), b = bout(G, ['mage'], ['kingslime'], 5), [m] = b.side(0), [k] = b.side(1);
  b.begin(k, 'e_engulf', m); assert.equal(k.charging, 'e_engulf'); k.pips = 1; b.ev = []; b.strike(m, k, G.SKILLS.spark, 1, true);
  assert.ok(b.ev.some(e => e.t === 'break' && e.stop)); assert.equal(k.charging, null); assert.equal(k.cast, null); const x = k.x; m.hp = m.max = 1e5; for (let i = 0; i < 40; i++) b.step(); assert.equal(k.x, x, 'does not move while broken'); for (let i = 0; i < 40; i++) b.step(); assert.ok(!k.broken && k.pips > 0);
});

test('red circles burst on whoever stays, and quick fighters get out more often', () => {
  const G = fresh(11), rate = spd => { let hit = 0; for (let i = 0; i < 60; i++) { const b = bout(G, ['knight'], ['icegolem']), [k] = b.side(0), [g] = b.side(1); k.spd = spd; k.x = 100; k.max = k.hp = 1e5; g.x = 137; g.y = k.y; g.wait = 99; g.skills = [g.basic].map(id => ({ id, rank: 1 })); k.wait = 99; b.use(g, 'e_stomp', k); assert.equal(b.zones.length, 1); for (let s = 0; s < 40; s++) b.step(); hit += k.hp < 1e5; assert.equal(b.zones.length, 0); } return hit / 60; };
  const slow = rate(70), fast = rate(160); assert.ok(slow > fast + .3, `slow ${slow}, fast ${fast}`);
});

test('swallowed and doomed heroes are let go when the boss is broken', () => {
  const G = fresh(12), b = bout(G, ['knight', 'mage', 'ranger'], ['kingslime'], 5), [a, m, r] = b.side(0), [k] = b.side(1);
  b.inflict(k, a, [['swallow', 1, 4]]); b.inflict(k, r, [['doom', 1, 5]]); assert.ok(a.st.swallow && r.st.doom); assert.ok(!b.targets(k, 'e_hit').includes(a)); assert.ok(b.alive(0).includes(a));
  k.pips = 1; b.strike(m, k, G.SKILLS.spark, 1, true); assert.ok(k.broken && !a.st.swallow && !r.st.doom);
});

test('bosses change the fight as they weaken, and their helpers do not outlive them', () => {
  for (const id in G0.ENEMIES) { const e = G0.ENEMIES[id]; if (!e.boss) continue; assert.ok(e.phases.length >= 2, id); const G = fresh(13), b = bout(G, ['knight', 'mage', 'ranger', 'cleric'], [id], 10), [k] = b.side(1); b.units.forEach(u => { if (!u.side) u.max = u.hp = 1e6; });
    k.max = k.hp = 1e5; k.hp = k.max * .2; b.hurt(k, 1); const seen = new Set(); for (let i = 0; i < 1600 && k.plan.length | k.cast; i++) for (const v of b.step()) if (v.t === 'phase') seen.add(v.txt); assert.equal(seen.size, e.phases.length, id);
    b.hurt(k, 1e9); b.step(); assert.equal(b.over, 'win', id); }
});

test('summoned allies fight, credit their summoner, leave, and cannot save a lost fight', () => {
  const G = fresh(14), b = bout(G, ['tinker'], ['icegolem']), [t] = b.side(0), [g] = b.side(1); g.max = g.hp = 1e6; t.max = t.hp = 1e6; t.mana = 100; t.skills = t.skills.filter(s => s.id === 'bolt').concat({ id: 'turret', rank: 1 });
  b.use(t, 'turret', t); const w = b.units.find(u => u.minion); assert.ok(w); assert.ok(b.hasMinion(t, G.SKILLS.turret)); const x = w.x; let before = t.done.dmg, shots = 0; for (let i = 0; i < 300; i++) for (const e of b.step()) if (e.t === 'use' && e.u === w.uid) shots++; assert.ok(shots > 3 && t.done.dmg > before); assert.equal(w.x, x, 'turrets stay put'); for (let i = 0; i < 120; i++) b.step(); assert.ok(!b.units.includes(w), 'gone in time');
  t.mana = 100; b.use(t, 'turret', t); b.hurt(t, 1e9); b.step(); assert.equal(b.over, 'lose');
});

test('old saves keep working: a promoted hero from before can learn the new skills', () => {
  const G = fresh(15), h = G.S.heroes[0]; h.lvl = 15; h.promo = 'paladin'; h.skills = { strike: 2, bash: 1, judgement: 1 }; h.sp = 12; const j = JSON.stringify(G.S); assert.ok(G.load(j)); const n = G.S.heroes[0]; assert.ok(G.learn(n, 'aegis')); assert.ok(G.learn(n, 'oath')); G.autoSpend(n); assert.equal(n.sp, 0); sane(G, 'old save');
  const c = G.headcount(); assert.equal(c.all, 3); assert.equal(c.beds, 5); assert.equal(c.free, 3);
});

test('taunt, focus and held skills are respected', () => {
  const G = fresh(3), b = bout(G, ['knight', 'berserker', 'mage'], ['goblin', 'shroom']), g = b.side(1)[0], [a, , c] = b.side(0);
  c.x = g.x - 30; c.y = g.y; assert.equal(b.target(g).uid, c.uid); a.x = g.x - 90; a.y = g.y; a.st.taunt = { t: 2 }; assert.equal(b.target(g).uid, a.uid);
  const far = b.side(1)[1]; b.focus = far.uid; assert.equal(b.target(a).uid, far.uid); far.hp = 0; assert.notEqual(b.target(a).uid, far.uid);
  const h = G.S.heroes[0]; h.held = ['bash']; assert.ok(!G.heroUnit(h).skills.some(s => s.id === 'bash'));
});

test('duels, rescues and errands pay out', () => {
  const G = fresh(4); G.S.rooms.barracks = 5; const boss = G.S.heroes[0]; boss.lvl = 20; boss.hp = 9999;
  for (const type of ['duel', 'rescue', 'errand']) {
    const q = G.makeQuest(type); if (q.champ) q.champ.lvl = 1; if (q.waves) q.waves = [['slime']]; G.S.quests.push(q); const n = G.S.heroes.length;
    assert.ok(G.send(q, [boss.id]), type); const t = G.S.trips[0]; const r = type === 'errand' ? G.finishTrip(t, { win: true }) : G.autoFight(t);
    assert.ok(r.win, type); if (type !== 'errand') assert.equal(G.S.heroes.length, n + 1, type); for (let i = 0; i < 60 && G.S.trips.length; i++) { if (G.S.event) G.S.event = null; G.tick(1); } assert.equal(boss.away, false); boss.hp = 9999;
  }
});

test('you cannot spend what you do not have', () => {
  const G = fresh(6); G.S.gold = 0; assert.equal(G.build('yard'), false); assert.equal(G.hire(G.S.seekers[0]), false); assert.equal(G.summon(), null); assert.equal(G.trainApprentice('mage'), false); assert.equal(G.S.gold, 0);
  const q = G.S.quests.find(x => x.waves), id = G.S.heroes[0].id; assert.ok(G.send(q, [id])); assert.equal(G.send(G.S.quests[0], [id]), false, 'already away');
});

test('every event choice resolves', () => {
  for (const e of fresh().EVENTS) for (const i of [0, 1]) { const G = fresh(7); G.S.gold = 5000; G.S.day = 9; G.S.heroes.push(G.makeHero()); G.S.event = { id: e.id, hero: G.S.heroes[0].id }; const v = G.eventView(); assert.doesNotMatch(v.txt, /undefined/); const out = G.chooseEvent(i); assert.ok(out && !/undefined|NaN/.test(out), e.id); assert.equal(G.S.event, null); sane(G, e.id); }
});

test('a save survives a round trip and bad saves are refused', () => {
  const G = fresh(8); for (let i = 0; i < 100; i++) { G.S.event = null; G.tick(.5); } const j = JSON.stringify(G.S); assert.ok(G.load(j)); assert.equal(JSON.stringify(G.S), j); assert.equal(G.load('{"v":9}'), false); assert.equal(G.load('nope'), false); assert.equal(JSON.stringify(G.S), j);
});

test('campaigns can be won with any starting trio', () => {
  for (const [i, p] of [['knight', 'ranger', 'cleric'], ['berserker', 'rogue', 'bard'], ['mage', 'warlock', 'cleric'], ['mage', 'ranger', 'bard']].entries()) {
    const G = loadGame(), s = campaign(G, 20 + i, 200, p); sane(G, p.join()); assert.equal(s.end.rank, 6, `${p} reached rank ${s.end.rank} by day ${s.day}`);
  }
});
