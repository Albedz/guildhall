// Plays whole campaigns with a simple bot. Run: node test/sim.mjs [runs] [days]
import vm from 'node:vm'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js');
export function loadGame() {
  const src = ['data', 'classes', 'battle', 'guild'].map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n');
  const ctx = vm.createContext({ console, Math, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
  vm.runInContext(src + `\n;globalThis.G={get S(){return S},set S(v){S=v},set rnd(f){rnd=f},CLASSES,SKILLS,MINIONS,skillTree,headcount,autoSpendHero:autoSpend,ENEMIES,ROOMS,GOALS,EVENTS,TRAITS,PERKS,Battle,enemyUnit,heroUnit,makeHero,makeItem,stats,power,questPower,newGame,tick,send,autoFight,build,roomCost,roomLimit,room,hire,hireFee,bedsLeft,partyCap,ready,autoSpend,equipBest,setJob,claimGoal,goalDone,promote,summon,chooseEvent,eventView,forgeItem,forgeCost,canPay,improve,trainApprentice,sellMat,tier,describeSkill,on,hero,makeBattle,load,learn,canWear,itemStats,wage,makeQuest,errandChance,makeTrial,finishTrip};`, ctx);
  return ctx.G;
}
export function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function campaign(G, seed, days, party = ['knight', 'ranger', 'cleric']) {
  G.rnd = seeded(seed); G.newGame('Sim', 0, party);
  const st = { win: {}, lose: {}, ranks: [], ratio: [] }; const byRank = k => { const s = st[k]; s[G.S.rank] = (s[G.S.rank] || 0) + 1; };
  let lastRank = 0;
  while (G.S.day <= days && G.S.rank < 6) {
    G.tick(.25); const S = G.S;
    if (S.event) { const v = G.eventView(); G.chooseEvent(v.opts[0].cost <= S.gold * .3 ? 0 : 1); }
    if (G.goalDone()) G.claimGoal();
    for (const t of S.trips) if (t.phase === 'ready') { const r = G.autoFight(t); byRank(r.win ? 'win' : 'lose'); }
    if (S.rank > lastRank) { lastRank = S.rank; st.ranks.push([S.rank, S.day, +(S.heroes.map(h => h.lvl).sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0) / 4).toFixed(1), S.heroes.length, S.gold]); }
    if (Math.floor(S.hour * 4) % 8) continue;
    S.heroes.forEach(h => { G.autoSpend(h); if (!h.away) G.equipBest(h); if (h.lvl >= 10 && !h.promo && S.gold > 600) G.promote(h, Object.keys(G.CLASSES[h.cls].promos)[h.id % 3]); });
    const want = ['yard', 'barracks', 'forge', 'infirmary', 'tavern', 'desk', 'market', 'library', 'beacon'].filter(r => G.room(r) < G.roomLimit()).sort((a, b) => G.room(a) - G.room(b));
    if (want[0] && !S.building && S.gold > G.roomCost(want[0]) + 60) G.build(want[0]);
    if (S.heroes.length < 8 && G.bedsLeft() > 0) { const c = [...S.seekers].sort((a, b) => b.rar - a.rar)[0]; if (c && S.gold > G.hireFee(c) + 80) G.hire(c); if (S.crests >= 10) G.summon(); }
    if (G.room('forge')) { const t = Math.min(G.tier(), G.room('forge')); for (const h of S.heroes) for (const sl of ['weapon', 'armor']) if (!h.away && (!h.gear[sl] || h.gear[sl].tier < t) && S.gold > G.forgeCost(t, sl).gold + 100) G.forgeItem(sl, sl === 'weapon' ? G.CLASSES[h.cls].kind : sl, t); }
    const avail = S.heroes.filter(h => G.ready(h) && h.hp > G.stats(h).hp * .75).sort((a, b) => G.power(b) - G.power(a));
    const qs = [...S.quests].filter(q => q.waves || q.type === 'errand').sort((a, b) => (b.type === 'trial') - (a.type === 'trial') || b.gold - a.gold);
    for (const q of qs) {
      if (S.trips.length >= G.partyCap()) break;
      const free = avail.filter(h => !h.away);
      if (q.type === 'errand') { if (free.length > 4 || (free.length && S.trips.length)) G.send(q, free.slice(-1).map(h => h.id)); continue; }
      const p = free.slice(0, 4), pw = p.reduce((a, h) => a + G.power(h), 0);
      if (pw >= G.questPower(q) * .95) { p.sort((a, b) => G.CLASSES[a.cls].row - G.CLASSES[b.cls].row); G.send(q, p.map(h => h.id)); }
    }
  }
  st.day = G.S.day; st.end = G.S; return st;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const runs = +process.argv[2] || 6, days = +process.argv[3] || 120;
  for (let i = 1; i <= runs; i++) { const G = loadGame(), s = campaign(G, i, days); console.log(`#${i} day ${s.day} rank ${s.end.rank} gold ${s.end.gold} | rank:[day,lvl,n,gold]`, s.ranks.map(r => r.join('/')).join('  '), '| W', JSON.stringify(s.win), 'L', JSON.stringify(s.lose)); }
  const G = loadGame(); // power calibration: win rate by party power / suggested power
  const b = {}; G.rnd = seeded(99); G.newGame('x', 0, ['knight', 'ranger', 'cleric']);
  const cl = Object.keys(G.CLASSES);
  for (let i = 0; i < 6000; i++) { G.S.rank = i % 6; const trial = i % 5 === 0, q = trial ? G.makeTrial() : G.makeQuest('hunt'); const p = Array.from({ length: 4 }, () => { const h = G.makeHero({ lvl: Math.max(1, q.lvl + Math.floor(Math.random() * 7) - 3), rar: Math.floor(Math.random() * 3), cls: cl[Math.floor(Math.random() * cl.length)] }); if (Math.random() < .7) { h.gear.weapon = G.makeItem({ slot: 'weapon', kind: G.CLASSES[h.cls].kind, tier: q.tier }); h.gear.armor = G.makeItem({ slot: 'armor', tier: q.tier }); } h.hp = 9999; return h; }).sort((a, c) => G.CLASSES[a.cls].row - G.CLASSES[c.cls].row);
    const r = p.reduce((a, h) => a + G.power(h), 0) / G.questPower(q), k = (trial ? 'T ' : 'H ') + (Math.floor(r * 5) / 5).toFixed(1);
    G.S.heroes = p; const bt = G.makeBattle({ q, ids: p.map(h => h.id) }); bt.resolve(); b[k] = b[k] || [0, 0, 0, 0]; b[k][3] += bt.side(0).filter(u => u.isHero).reduce((a, u) => a + u.hp / u.max, 0) / 4; b[k][0]++; b[k][1] += bt.over === 'win'; b[k][2] += bt.time; }
  Object.keys(b).sort().filter(k => b[k][0] > 25).forEach(k => console.log(k, 'n', b[k][0], 'win', (b[k][1] / b[k][0] * 100).toFixed(0) + '%', 'seconds', (b[k][2] / b[k][0]).toFixed(0), 'hp left', (b[k][3] / b[k][0] * 100).toFixed(0) + '%'));
}
