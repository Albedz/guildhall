// Compares classes: each takes the fourth place beside the same three allies. Run: node test/classes.mjs [fights]
import { loadGame, seeded } from './sim.mjs';
const N = +process.argv[2] || 250, G = loadGame(), rnd = seeded(5); G.rnd = rnd; G.newGame('x', 0, ['knight', 'ranger', 'cleric']);
const foes = { 8: ['orc', 'salamander', 'shaman', 'imp', 'skeleton', 'drowned', 'acolyte', 'ghost'], 16: ['frostwolf', 'icegolem', 'wraith', 'yeti', 'drake', 'cultist', 'dread', 'obsidian'] }, bosses = { 8: 'boneabbot', 16: 'colossus' };
const used = {}, make = (cls, lvl, promo) => { const h = G.makeHero({ cls, lvl: 1 }); h.traits = []; h.lvl = lvl; h.sp = lvl - 1; h.promo = promo || null; if (promo) h.skills[G.CLASSES[cls].promos[promo].skills[0]] = 1; G.autoSpend(h); const t = Math.ceil(lvl / 3.5); h.gear.weapon = { slot: 'weapon', kind: G.CLASSES[cls].kind, tier: t, rar: 1, plus: 1, perk: null }; h.gear.armor = { slot: 'armor', kind: 'armor', tier: t, rar: 1, plus: 1, perk: null }; h.hp = 9999; return h; };
function score(cls, lvl, promo) {
  let win = 0, left = 0, share = 0, time = 0;
  for (let i = 0; i < N; i++) {
    const me = make(cls, lvl, promo), hs = [make('knight', lvl), me, make('ranger', lvl), make('cleric', lvl)], L = lvl + (lvl > 10 ? 3 : 2);
    const ws = i % 3 ? [[0, 1, 2, 3].map(() => foes[lvl][Math.floor(rnd() * 8)]), [0, 1, 2, 3].map(() => foes[lvl][Math.floor(rnd() * 8)])] : [[bosses[lvl], foes[lvl][0]]];
    const b = new G.Battle(hs.map((h, k) => ({ ...G.heroUnit(h), row: h === me ? G.CLASSES[cls].row : k > 1 ? 1 : 0 })), ws.map(w => w.map(id => G.enemyUnit(id, L))));
    while (!b.over) for (const e of b.step()) if (e.t === 'use' && !e.basic) { const u = b.units.find(x => x.uid === e.u); if (u && u.hero === me) used[e.skill] = (used[e.skill] || 0) + 1 / N; }
    const party = b.side(0).filter(u => u.isHero), tot = party.reduce((a, u) => a + u.done.dmg + u.done.heal, 0), u = party.find(x => x.hero === me);
    win += b.over === 'win'; left += party.reduce((a, x) => a + x.hp / x.max, 0) / 4; share += (u.done.dmg + u.done.heal) / tot; time += b.time;
  }
  return `win ${(win / N * 100).toFixed(0).padStart(3)}%  health left ${(left / N * 100).toFixed(0).padStart(2)}%  share of work ${(share / N * 100).toFixed(0)}%  ${(time / N).toFixed(0)}s  power ${G.power(make(cls, lvl, promo))}`;
}
for (const c in G.CLASSES) console.log('8 ', c.padEnd(14), score(c, 8));
for (const c in G.CLASSES) for (const p in G.CLASSES[c].promos) console.log('16', (c.slice(0, 4) + ' ' + p).padEnd(19), score(c, 16, p));
console.log('casts per fight:', Object.keys(G.SKILLS).filter(k => !/^[em]_/.test(k) && !G.SKILLS[k].pas && G.SKILLS[k].cost).map(k => k + ' ' + (used[k] || 0).toFixed(1)).join(', '));
