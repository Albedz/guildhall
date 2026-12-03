'use strict';
/* Guild state and simulation. No drawing here either, so tests can run whole campaigns. */

const SAVE_KEY = 'guildhall.save.v1';
const DAY_SECONDS = 48, HOUR = DAY_SECONDS / 24; // seconds of real time per game hour at 1x
let S = null;
/* The interface listens here: log, toast, battle-ready, event, level-up, day. */
const listeners = [];
const on = f => listeners.push(f);
const emit = (type, data) => listeners.forEach(f => f(type, data));
const say = (txt, kind = '') => { S.log.unshift({ d: S.day, h: Math.floor(S.hour), txt, kind }); S.log.length = Math.min(S.log.length, 60); emit('log', { txt, kind }); };

const uid = () => S.nextId++;
const hero = id => S.heroes.find(h => h.id === id);
const room = id => S.rooms[id] || 0;
const tier = () => Math.min(6, S.rank + 1);
const xpNeed = l => Math.round(34 * Math.pow(l, 1.42));
const MAX_LEVEL = 20;

/* ---------- heroes ---------- */
function rollRarity(odds) { let r = rnd(); for (let i = 0; i < 4; i++) if ((r -= odds[i]) < 0) return i; return 0; }
function makeHero(o = {}) {
  const cls = o.cls || pick(Object.keys(CLASSES)), rar = o.rar ?? 0, c = CLASSES[cls];
  const keys = Object.keys(TRAITS).filter(t => !(c.main === 'atk' && t === 'gifted') && !(c.main === 'mag' && t === 'strong'));
  const traits = []; const n = rar >= 2 ? 2 : rar === 1 ? randInt(1, 2) : 1;
  while (traits.length < n) { const t = pick(keys); if (!traits.includes(t)) traits.push(t); }
  const used = S ? new Set([...S.heroes, ...S.seekers].map(h => h.name.split(' ')[0])) : new Set();
  let first = pick(NAMES), tries = 0; while (used.has(first) && tries++ < 30) first = pick(NAMES);
  const h = { id: uid(), name: first + ' ' + pick(SURNAMES), cls, promo: null, rar, lvl: 1, xp: 0, sp: 0,
    skills: { [c.tree[0][0]]: 1, [c.tree[1][0]]: 1 }, traits, gear: { weapon: null, armor: null, trinket: null },
    hp: 1, morale: 70, look: { skin: randInt(0, 5), hair: randInt(0, 7), style: randInt(0, 3) }, job: null, away: false, hurt: false, kills: 0, quests: 0 };
  const lvl = o.lvl || 1;
  for (let i = 1; i < lvl; i++) { h.lvl++; h.sp++; }
  if (lvl > 1 && o.spend !== false) autoSpend(h);
  h.hp = stats(h).hp;
  return h;
}
/* Spend skill points sensibly; used for hired veterans and the "spend for me" button. */
function autoSpend(h) {
  const t = skillTree(h).map(x => x[0]);
  let guard = 0;
  while (h.sp > 0 && guard++ < 60) {
    const can = t.filter(id => canLearn(h, id)); if (!can.length) break;
    const fresh = can.filter(id => !h.skills[id]);
    learn(h, fresh[0] || can.sort((a, b) => h.skills[a] - h.skills[b])[0]);
  }
}
const SKILL_MAX = 5;
const skillReq = (h, id) => (skillTree(h).find(x => x[0] === id) || [0, 99])[1];
const canLearn = (h, id) => h.sp > 0 && (h.skills[id] || 0) < SKILL_MAX && h.lvl >= skillReq(h, id);
function learn(h, id) { if (!canLearn(h, id)) return false; h.sp--; h.skills[id] = (h.skills[id] || 0) + 1; return true; }

function itemStats(it) {
  const m = [1, 1.18, 1.38, 1.65][it.rar] * (1 + .12 * it.plus), t = it.tier, r = {};
  if (it.slot === 'weapon') r[it.kind === 'arcane' ? 'mag' : 'atk'] = Math.round((2.5 + t * 3.4) * m);
  if (it.slot === 'armor') { r.def = Math.round((1.5 + t * 2.4) * m); r.hp = Math.round((4 + t * 11) * m); }
  if (it.slot === 'trinket') { if (it.alt === 0) r.crit = Math.round((3 + t) * m); if (it.alt === 1) r.spd = Math.round((2.5 + t * .9) * m); if (it.alt === 2) r.hp = Math.round((8 + t * 13) * m); if (it.alt === 3) r.power = Math.round((1 + t * 1.7) * m); }
  return r;
}
function makeItem(o = {}) {
  const t = o.tier || 1, rar = o.rar ?? rollRarity([.6, .28, .1, .02]);
  const slot = o.slot || pick(['weapon', 'weapon', 'armor', 'armor', 'trinket']);
  const kind = slot === 'weapon' ? (o.kind || pick(['heavy', 'light', 'arcane'])) : slot;
  const perk = rar >= 1 && (rar > 1 || slot === 'trinket' || rnd() < .5) ? pick(Object.keys(PERKS)) : null;
  return { id: uid(), slot, kind, tier: t, rar, plus: 0, perk, alt: randInt(0, 3), name: (perk ? PERKS[perk].name + ' ' : '') + GEAR_NAMES[kind][t - 1] };
}
const canWear = (h, it) => it.slot !== 'weapon' || it.kind === CLASSES[h.cls].kind;

/* Everything that feeds a hero's final numbers. */
function stats(h) {
  const c = CLASSES[h.cls], g = (1 + .13 * (h.lvl - 1)) * RARITY[h.rar].mul;
  const s = { hp: c.hp * g, atk: c.atk * g, mag: c.mag * g, def: c.def * g, spd: c.spd, crit: c.crit };
  const pct = { hp: 0, atk: 0, mag: 0, def: 0, spd: 0 }, pas = {}, perks = {};
  const add = m => { for (const k in m) if (k === 'crit') s.crit += m.crit; else if (k in pct) pct[k] += m[k]; else pas[k] = (pas[k] || 0) + m[k]; };
  h.traits.forEach(t => add(TRAITS[t].m || {}));
  if (h.promo) add(promoOf(h).m);
  for (const id in h.skills) { const p = SKILLS[id].pas; if (p) { const r = h.skills[id], o = {}; for (const k in p) o[k] = p[k] * r; add(o); } }
  for (const k in h.gear) { const it = h.gear[k]; if (!it) continue; const b = itemStats(it);
    for (const q in b) if (q === 'power') s[c.main] += b[q]; else s[q] += b[q]; if (it.perk) perks[it.perk] = 1; }
  for (const k in pct) s[k] *= 1 + pct[k];
  const mood = h.morale >= 85 ? 1.06 : h.morale < 25 ? .9 : 1;
  s.atk *= mood; s.mag *= mood;
  const wit = s.mag / (1 + .13 * (h.lvl - 1)); // magic for this level: levels make spells hit harder, talent and gear make them flow faster
  return { hp: Math.round(s.hp), atk: Math.round(s.atk), mag: Math.round(s.mag), def: Math.round(s.def), spd: Math.round(s.spd), crit: Math.round(s.crit), mana: Math.round((45 + wit * 2 + h.lvl * 1.5) * (1 + (pas.pool || 0))), regen: Math.round((.9 + wit * .1) * (1 + (pas.pool || 0)) * 10) / 10, pas, perks };
}
function power(h) {
  const s = stats(h), main = Math.max(s.atk, s.mag);
  const sk = Object.values(h.skills).reduce((a, b) => a + b, 0);
  return Math.round((main * 2.2 + s.hp * .28 + s.def * 1.1) * (s.spd / 100) * (1 + s.crit / 200) * (1 + sk * .008));
}
function questPower(q) { // strength the guild clerk suggests for a comfortable win
  const k = enemyScale(q.lvl);
  const waves = q.waves || []; if (!waves.length) return 0;
  const sum = w => w.reduce((a, id) => { const e = ENEMIES[id]; return a + e.atk * 2.2 + e.hp * .28 * (e.boss ? .75 : 1) + e.def; }, 0);
  const worst = Math.max(...waves.map(sum)), tot = waves.map(sum).reduce((a, b) => a + b, 0);
  return Math.round(k * (worst * .55 + tot * .32) * (q.type === 'trial' ? 2.2 : 1.75));
}
function heroUnit(h) {
  const s = stats(h), c = CLASSES[h.cls];
  return { hid: h.id, isHero: true, hero: h, name: h.name.split(' ')[0], lvl: h.lvl, max: s.hp, hp: clamp(h.hp, 1, s.hp), atk: s.atk, mag: s.mag, def: s.def, spd: s.spd, crit: s.crit,
    pas: s.pas, perks: s.perks, maxMana: s.mana, mana: Math.min(s.mana, Math.round(s.mana * .35) + (s.perks.focus ? 30 : 0)), regen: s.regen, weak: [], pips: 0, maxPips: 0, cds: {}, boss: false,
    skills: Object.keys(h.skills).filter(id => !SKILLS[id].pas && !(h.held || []).includes(id)).map(id => ({ id, rank: h.skills[id] })), row: c.row };
}
function gainXp(h, x, quiet) {
  if (h.lvl >= MAX_LEVEL) return 0;
  let m = 1; h.traits.forEach(t => m += TRAITS[t].xp || 0); if (Object.values(h.gear).some(g => g && g.perk === 'scholar')) m += .2;
  h.xp += x * m; let ups = 0;
  while (h.lvl < MAX_LEVEL && h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); const was = stats(h).hp; h.lvl++; h.sp++; ups++; h.hp += stats(h).hp - was; }
  if (h.lvl >= MAX_LEVEL) h.xp = 0;
  if (ups && !quiet) { say(`${h.name} reached level ${h.lvl}.`, 'good'); emit('level', h); }
  return ups;
}
const wage = h => Math.max(1, Math.round((3 + h.lvl * 1.6) * RARITY[h.rar].wage * (1 + h.traits.reduce((a, t) => a + (TRAITS[t].wage || 0), 0))));
const hireFee = h => Math.round((RARITY[h.rar].fee + (h.lvl - 1) * 38 * RARITY[h.rar].wage) / 5) * 5;
function mood(h, d) { h.morale = clamp(h.morale + d, h.traits.includes('loyal') ? 50 : 0, 100); }
/* Who is free, for the counts in the header */
const headcount = () => ({ all: S.heroes.length, beds: bedCap(), free: S.heroes.filter(ready).length, away: S.heroes.filter(h => h.away).length, hurt: S.heroes.filter(h => !h.away && h.hurt).length, learning: S.apprentices.length, out: S.trips.length, parties: partyCap() });
const status = h => h.away ? 'On a quest' : h.hurt ? 'Recovering' : h.job ? (h.job === 'yard' ? 'Training' : 'Posted: ' + ROOMS[h.job].name) : 'Idle';
const ready = h => !h.away && !h.hurt;
const bedCap = () => [0, 5, 7, 10, 13, 16][room('barracks')];
const partyCap = () => [0, 2, 3, 3, 4, 5][room('desk')];
const bedsLeft = () => bedCap() - S.heroes.length - S.apprentices.length;

/* ---------- money ---------- */
function earn(src, n) { n = Math.round(n); S.gold += n; S.today.in[src] = (S.today.in[src] || 0) + n; S.total.gold += n; return n; }
function spend(src, n) { if (S.gold < n) return false; S.gold -= n; S.today.out[src] = (S.today.out[src] || 0) + n; return true; }
const postOf = id => S.heroes.filter(h => h.job === id && !h.away && !h.hurt);
function postBonus(id, base) { // 1 + base, scaled up by a fitting class and by level
  const h = postOf(id)[0]; if (!h) return 1;
  return 1 + base * (ROOMS[id].best.includes(h.cls) ? 1.5 : 1) * (1 + h.lvl * .02);
}
function tavernHourly(hour = S.hour) {
  if (!room('tavern')) return 0;
  const curve = hour < 10 ? .15 : hour < 16 ? .8 : hour < 23 ? 2.1 : .5; // averages to about 1
  let b = postBonus('tavern', .25); S.heroes.forEach(h => { if (!h.away) { b += h.traits.reduce((a, t) => a + (TRAITS[t].tavern || 0), 0); if (h.job === 'tavern' && h.skills.crowd) b += .05 * h.skills.crowd; } });
  return [0, 45, 80, 130, 195, 280][room('tavern')] / 24 * curve * (1 + S.rank * .12) * POLICY.ale[S.policy.ale].inc * b * (S.boost.tavern > 0 ? 1.5 : 1);
}
function marketHourly(hour = S.hour) {
  if (!room('market') || hour < 8 || hour >= 20) return 0;
  return [0, 22, 45, 80, 125, 190][room('market')] / 12 * (1 + S.rank * .1) * postBonus('market', .3);
}
const matPrice = k => Math.max(1, Math.round(S.prices[k] * [50, 80, 95, 110, 125, 140][room('market')] / 100));
function sellMat(k, n) { n = Math.min(n, S.mats[k]); if (n <= 0) return 0; S.mats[k] -= n; const g = earn('Materials', n * matPrice(k)); emit('change'); return g; }
const roomCost = id => Math.round(ROOMS[id].cost * Math.pow(2.15, room(id)) / 5) * 5;
const roomHours = id => 5 + room(id) * 5;
const roomLimit = () => Math.min(MAX_ROOM, S.rank + 2);
function build(id) {
  if (S.building || room(id) >= roomLimit()) return false;
  if (!spend('Building', roomCost(id))) return false;
  S.building = { id, left: roomHours(id), total: roomHours(id) };
  say(`Work began on the ${ROOMS[id].name}.`); emit('change'); return true;
}
function salvage(it) { const n = it.tier + it.rar * 2 + it.plus, k = it.slot === 'weapon' ? 'ore' : it.slot === 'armor' ? 'hide' : 'essence'; return { k, n }; }
const itemValue = it => Math.round((12 + it.tier * 14) * [1, 1.8, 3.4, 7][it.rar] * (1 + it.plus * .25));
const forgeMul = () => 1 / postBonus('forge', .25);
function forgeCost(t, slot) { const m = forgeMul(), n = 3 + t * 2; return { gold: Math.round((40 + t * 45) * m), mats: slot === 'weapon' ? { ore: n } : slot === 'armor' ? { hide: n } : { essence: n } }; }
function plusCost(it) { const m = forgeMul(), k = salvage(it).k; return { gold: Math.round((20 + it.tier * 22) * (it.plus + 1) * m), mats: { [k]: 2 + it.tier + it.plus * 2 } }; }
const canPay = c => S.gold >= c.gold && Object.keys(c.mats || {}).every(k => S.mats[k] >= c.mats[k]);
function pay(src, c) { if (!canPay(c)) return false; spend(src, c.gold); for (const k in c.mats || {}) S.mats[k] -= c.mats[k]; return true; }
function forgeItem(slot, kind, t) {
  if (t > room('forge') && !(t === 6 && room('forge') === 5) || !pay('Forge', forgeCost(t, slot))) return null;
  const l = room('forge'), it = makeItem({ slot, kind, tier: t, rar: rollRarity([.58 - l * .05, .3, .1 + l * .035, .02 + l * .015]) });
  S.items.push(it); S.total.forged++; say(`The forge made ${it.name} (${RARITY[it.rar].name}).`, it.rar > 1 ? 'good' : ''); emit('change'); return it;
}
function improve(it) { if (it.plus >= room('forge') || !pay('Forge', plusCost(it))) return false; it.plus++; S.total.forged++; emit('change'); return true; }
const findItem = id => S.items.find(i => i.id === id) || S.heroes.flatMap(h => Object.values(h.gear)).find(i => i && i.id === id);
function equip(h, it) {
  if (h.away || !canWear(h, it)) return false;
  const old = h.gear[it.slot], frac = h.hp / stats(h).hp;
  S.items = S.items.filter(x => x !== it); if (old) S.items.push(old);
  h.gear[it.slot] = it; h.hp = Math.max(1, Math.round(frac * stats(h).hp)); emit('change'); return true;
}
function unequip(h, slot) { if (h.away || !h.gear[slot]) return; S.items.push(h.gear[slot]); h.gear[slot] = null; h.hp = Math.min(h.hp, stats(h).hp); emit('change'); }
const itemScore = (h, it) => { const b = itemStats(it), m = CLASSES[h.cls].main; return (b[m] || 0) * 2.2 + (b.power || 0) * 2.2 + (b.hp || 0) * .28 + (b.def || 0) * 1.1 + (b.spd || 0) * 2 + (b.crit || 0) * 1.2 + (it.perk ? 6 : 0); };
function equipBest(h) {
  for (const slot of ['weapon', 'armor', 'trinket']) {
    const opts = S.items.filter(i => i.slot === slot && canWear(h, i)).sort((a, b) => itemScore(h, b) - itemScore(h, a));
    if (opts[0] && (!h.gear[slot] || itemScore(h, opts[0]) > itemScore(h, h.gear[slot]))) equip(h, opts[0]);
  }
}

/* ---------- getting adventurers ---------- */
function newSeekers() {
  const n = clamp([0, 2, 3, 3, 4, 5][room('tavern')] + POLICY.ale[S.policy.ale].seek, 1, 6), q = room('tavern') * .03 + S.rank * .02;
  S.seekers = [];
  for (let i = 0; i < n; i++) S.seekers.push(makeHero({ rar: rollRarity([.74 - q * 1.6, .21 + q * .8, .045 + q * .6, .005 + q * .2]), lvl: clamp(randInt(-1, 1) + S.rank * 2 + 1, 1, 16) }));
}
const roundCost = () => 25 + S.rank * 20;
function buyRound() { if (!spend('Tavern rounds', roundCost())) return false; newSeekers(); S.heroes.forEach(h => { if (!h.away) mood(h, 2); }); emit('change'); return true; }
function join(h, how) { h.hp = stats(h).hp; S.heroes.push(h); S.total.hired++; say(`${h.name} the ${CLASSES[h.cls].name} joined ${how}.`, 'good'); emit('change'); }
function hire(h) {
  if (bedsLeft() < 1 || !spend('Hiring', hireFee(h))) return false;
  S.seekers = S.seekers.filter(x => x !== h); join(h, 'from the tavern'); return true;
}
const SUMMON_COST = 10, PITY = 10;
function summon() {
  if (!room('beacon') || bedsLeft() < 1 || S.crests < SUMMON_COST) return null;
  S.crests -= SUMMON_COST; S.pity++;
  let rar = rollRarity(BEACON_ODDS[room('beacon')]); if (S.pity >= PITY && rar < 2) rar = 2; if (rar >= 2) S.pity = 0;
  const h = makeHero({ rar, lvl: Math.max(1, S.rank * 2 + 1) }); join(h, 'at the signal fire'); S.total.summoned++; return h;
}
const apprenticeCost = () => 70 + room('library') * 40;
function trainApprentice(cls) {
  if (!room('library') || S.apprentices.length >= 1 + Math.floor(room('library') / 3) || bedsLeft() < 1 || !spend('Apprentices', apprenticeCost())) return false;
  const t = [0, 60, 48, 40, 32, 24][room('library')]; S.apprentices.push({ cls, left: t, total: t }); say(`A young ${CLASSES[cls].name} began an apprenticeship.`); emit('change'); return true;
}
function dismiss(h) {
  if (h.away || S.heroes.length < 2) return false;
  Object.values(h.gear).forEach(g => g && S.items.push(g)); S.heroes = S.heroes.filter(x => x !== h); say(`${h.name} left the guild.`); emit('change'); return true;
}
const promoCost = () => 400;
function promote(h, p) {
  if (h.promo || h.lvl < PROMO_LEVEL || !room('library') || h.away || !spend('Promotions', promoCost())) return false;
  h.promo = p; const d = CLASSES[h.cls].promos[p]; h.skills[d.skills[0]] = 1; h.hp = stats(h).hp; S.total.promoted++;
  say(`${h.name} is now a ${d.name}.`, 'good'); emit('change'); emit('promote', h); return true;
}
function setJob(h, id) {
  if (h.away) return false;
  if (id) { const slots = ROOMS[id].slots ? ROOMS[id].slots(room(id)) : 1, cur = S.heroes.filter(x => x.job === id && x !== h); if (!room(id)) return false; if (cur.length >= slots) cur[0].job = null; }
  h.job = id; emit('change'); return true;
}
function rest(h) { // respec
  const c = 40 * h.lvl; if (h.away || !spend('Retraining', c)) return false;
  const t = CLASSES[h.cls].tree; h.skills = { [t[0][0]]: 1, [t[1][0]]: 1 }; if (h.promo) h.skills[promoOf(h).skills[0]] = 1; h.sp = h.lvl - 1; h.held = []; h.hp = Math.min(h.hp, stats(h).hp); emit('change'); return true;
}

/* ---------- quests ---------- */
function foeGroup(region, n) {
  const f = region.foes.map(id => [id, ENEMIES[id].row]), front = f.filter(x => !x[1]).map(x => x[0]), back = f.filter(x => x[1]).map(x => x[0]), out = [];
  const b = n >= 4 ? 2 : n >= 2 ? (rnd() < .75 ? 1 : 0) : 0;
  for (let i = 0; i < n - b; i++) out.push(pick(front)); for (let i = 0; i < b; i++) out.push(pick(back));
  return out.sort((a, c) => ENEMIES[a].row - ENEMIES[c].row);
}
const goldFor = l => 34 + l * 17;
const freshName = list => { const free = list.filter(n => !S.quests.some(q => q.name === (n.name || n))); return pick(free.length ? free : list); };
function makeQuest(type, atLvl) {
  const t = Math.max(1, tier() - (rnd() < .25 ? 1 : 0)), region = REGIONS[t - 1], inRank = t === tier();
  const lvl = atLvl || clamp((t - 1) * 3 + randInt(1, inRank ? 3 : 4), 1, 20);
  const q = { id: uid(), type, tier: t, lvl, days: randInt(2, 4), max: 4 };
  if (type === 'errand') {
    const e = freshName(ERRANDS), sc = 1 + .13 * (lvl - 1);
    return { ...q, name: e.name, stat: e.stat, need: Math.round(26 * sc * (.85 + rnd() * .4)), max: 2, hours: randInt(6, 10), gold: Math.round(goldFor(lvl) * .62), renown: 1 + Math.floor(t / 2), xp: 12 + lvl * 7, mats: {}, crests: 0 };
  }
  if (type === 'duel') {
    const champ = makeHero({ rar: rollRarity([0, .68, .27, .05]), lvl: clamp((S.heroes.reduce((a, h) => Math.max(a, h.lvl), 1)) - randInt(0, 1), 1, 18) });
    return { ...q, name: `${champ.name.split(' ')[0]} Seeks a Worthy Guild`, champ, lvl: champ.lvl, max: 1, hours: 2, gold: 0, renown: 3, xp: 30 + champ.lvl * 10, mats: {}, crests: 0, days: 3 };
  }
  const hard = rnd() < .3, waves = [];
  const nw = t === 1 && lvl < 2 ? 1 : randInt(1, hard ? 3 : 2), base = lvl <= 1 ? 2 : 3;
  for (let i = 0; i < nw; i++) waves.push(foeGroup(region, clamp(base + (rnd() < .4 ? 1 : 0) + (hard && i === nw - 1 ? 1 : 0) - (nw > 1 && i === 0 ? 1 : 0), 2, 4)));
  const n = waves.flat().length, sz = .55 + n * .13, mats = {};
  waves.flat().forEach(id => { const d = ENEMIES[id].drop; mats[d] = (mats[d] || 0) + 1; });
  Object.assign(q, { region: region.id, name: freshName(HUNT_NAMES[region.id]), waves, hours: 4 + t + randInt(0, 3), gold: Math.round(goldFor(lvl) * sz * 1.25 / 5) * 5,
    renown: Math.round((3 + t * 1.6) * sz), xp: Math.round((16 + lvl * 11) * sz), mats, crests: t > 1 && rnd() < .35 ? randInt(1, 2) : rnd() < .15 ? 1 : 0, loot: .35 + n * .04 });
  if (type === 'rescue') { q.captive = makeHero({ rar: rollRarity([.35, .45, .17, .03]), lvl: Math.max(1, lvl - 1) }); q.name = `Rescue ${q.captive.name.split(' ')[0]} ${q.captive.name.split(' ')[1]}`; q.gold = Math.round(q.gold * .4); q.days = 3; }
  return q;
}
function makeTrial() {
  const t = tier(), r = REGIONS[t - 1], lvl = [0, 4, 7, 10, 13, 16, 19][t];
  return { id: uid(), type: 'trial', tier: t, lvl, region: r.id, name: `${RANKS[S.rank].name} Trial: ${ENEMIES[r.boss].name}`, waves: [foeGroup(r, 2), [r.boss, ...(t > 2 ? [r.foes[0]] : [])]], max: 4, hours: 6, days: 999,
    gold: 150 + t * 130, renown: 5, xp: 70 + lvl * 24, mats: { hide: t * 2, ore: t * 2, essence: t * 2 }, crests: 10 + t * 2, loot: 1, lootRar: 2 };
}
function fillBoard(full) {
  const cap = 3 + room('desk'); let n = S.quests.filter(q => q.type !== 'trial').length;
  let add = full ? cap - n : Math.min(cap - n, 2 + room('desk'));
  while (add-- > 0) {
    const has = t => S.quests.some(q => q.type === t), er = S.quests.filter(q => q.type === 'errand').length;
    let type = 'hunt';
    if (S.quests.filter(q => q.type === 'hunt').length >= 1) type = er < 1 ? 'errand' : S.day > 2 && !has('rescue') && rnd() < .22 ? 'rescue' : S.day > 3 && !has('duel') && rnd() < .2 ? 'duel' : rnd() < .25 ? 'errand' : 'hunt';
    S.quests.push(makeQuest(type));
  }
  checkTrial();
}
function checkTrial() {
  if (S.rank < 6 && S.renown >= RANKS[S.rank].need && !S.quests.some(q => q.type === 'trial') && !S.trips.some(t => t.q.type === 'trial')) {
    S.quests.unshift(makeTrial()); say(`The ${RANKS[S.rank].name} Trial is open. Win it to raise the guild's rank.`, 'good'); emit('toast', { txt: 'A rank trial is on the board', kind: 'good' });
  }
}
function errandStat(h, k) { const s = stats(h); return k === 'might' ? s.atk : k === 'wits' ? s.mag : k === 'grit' ? s.def * .9 + s.hp * .06 : s.spd * .17 * (1 + .13 * (h.lvl - 1)) * 1.0; }
const errandChance = (q, hs) => hs.length ? clamp(.2 + .62 * hs.reduce((a, h) => a + errandStat(h, q.stat), 0) / q.need, .2, .97) : 0;
function goldMul(hs) { let m = 1; hs.forEach(h => { const s = stats(h); m += (s.pas.gold || 0) + h.traits.reduce((a, t) => a + (TRAITS[t].gold || 0), 0) + (s.perks.gilded ? .1 : 0); }); return m * postBonus('desk', .08); }
const keepOf = (q, hs = []) => Math.round(q.gold * POLICY.cut[S.policy.cut].keep * goldMul(hs));
function send(q, ids) {
  const hs = ids.map(hero).filter(h => h && ready(h));
  if (!hs.length || hs.length !== ids.length || hs.length > q.max || S.trips.length >= partyCap()) return false;
  hs.forEach(h => { h.away = true; h.backTo = h.job; h.job = null; });
  S.quests = S.quests.filter(x => x !== q);
  S.trips.push({ id: uid(), q, ids, phase: 'out', t: 0, total: q.hours });
  say(`${hs.map(h => h.name.split(' ')[0]).join(', ')} set out: ${q.name}.`); emit('change'); return true;
}
function makeBattle(trip) {
  const q = trip.q, party = trip.ids.map(hero).map(heroUnit);
  party.forEach((u, i) => { u.row = trip.ids.length === 1 ? 0 : trip.rows ? trip.rows[i] : i < 2 ? 0 : 1; });
  const waves = q.champ ? [[{ ...heroUnit(q.champ), side: 1, row: 0, weak: ['slash', 'holy', 'nature'], pips: 4, maxPips: 4, champ: true }]] : q.waves.map(w => w.map(id => enemyUnit(id, q.lvl)));
  return new Battle(party, waves);
}
/* Apply a finished battle (or errand) and start the walk home. Returns a report. */
function finishTrip(trip, res) {
  const q = trip.q, hs = trip.ids.map(hero), rep = { q, win: res.win, heroes: [], gold: 0, items: [], mats: {}, crests: 0, renown: 0, joined: null, rankUp: null };
  if (res.battle) {
    hs.forEach(h => { const u = res.battle.units.find(x => x.hid === h.id && x.side === 0); h.hp = Math.max(1, u ? u.hp : 1); if (!u || u.hp <= 0) { h.hurt = true; h.hp = 1; mood(h, -6); } });
    S.total.kills += q.champ ? 0 : res.battle.killed.length;
  }
  const xp = res.win ? q.xp : Math.round(q.xp * .3);
  hs.forEach(h => { const before = h.lvl, gained = Math.round(h.lvl > q.lvl + 4 ? xp * .5 : xp); const pct0 = h.xp / xpNeed(h.lvl); gainXp(h, gained, true); rep.heroes.push({ id: h.id, before, after: h.lvl, xp: gained, pct0, pct: h.lvl >= MAX_LEVEL ? 1 : h.xp / xpNeed(h.lvl), hurt: h.hurt, done: res.battle && (res.battle.units.find(x => x.hid === h.id && x.side === 0) || {}).done }); if (res.win) h.quests++; });
  if (res.win) {
    rep.gold = earn('Quests', keepOf(q, hs)); rep.renown = q.renown; S.renown += q.renown; rep.crests = q.crests; S.crests += q.crests;
    for (const k in q.mats) { const n = Math.round(q.mats[k] * (1 + rnd() * .6)); rep.mats[k] = n; S.mats[k] += n; }
    if (q.loot && rnd() < q.loot) { const it = makeItem({ tier: q.tier, ...(q.lootRar ? { rar: rnd() < .15 ? 3 : 2 } : {}) }); S.items.push(it); rep.items.push(it); }
    hs.forEach(h => mood(h, POLICY.cut[S.policy.cut].morale)); S.total.quests++; S.total[q.type] = (S.total[q.type] || 0) + 1;
    const extra = q.captive || q.champ;
    if (extra) { if (bedsLeft() > 0) { join(extra, q.champ ? 'after a fair duel' : 'after the rescue'); rep.joined = extra; if (q.champ) extra.hp = Math.round(stats(extra).hp * .4); } else { const g = earn('Quests', 120 + extra.lvl * 20); rep.gold += g; rep.noBed = extra; } }
    if (q.type === 'trial') { S.rank++; rep.rankUp = RANKS[S.rank]; S.heroes.forEach(h => mood(h, 10)); say(`The guild is now ${RANKS[S.rank].name} rank.`, 'good'); if (S.rank === 6) S.won = S.day; }
    say(`${q.name}: success. +${rep.gold} gold.`, 'good');
  } else { hs.forEach(h => mood(h, -5)); say(`${q.name}: ${res.fled ? 'the party retreated' : 'failed'}.`, 'bad'); }
  trip.phase = 'back'; trip.total = Math.max(2, Math.round(q.hours * (res.win ? .6 : .8))); trip.t = 0; trip.win = res.win;
  emit('change'); return rep;
}
function autoFight(trip) { const b = makeBattle(trip); b.resolve(); return finishTrip(trip, { win: b.over === 'win', battle: b }); }

/* ---------- random events ---------- */
const alive = () => S.heroes.filter(h => !h.away);
const EVENTS = [
  { id: 'brawl', title: 'A chair goes through the window', txt: 'Two regulars are fighting over a card game, and half the taproom has picked a side.', need: () => room('tavern'),
    opts: [{ t: 'Break it up and pay for the damage', c: () => 30 + S.rank * 15, f: c => { spend('Events', c); S.renown += 2; return 'Order is restored. +2 renown.'; } }, { t: 'Take bets on the winner', f: () => { if (rnd() < .55) { const g = earn('Events', 45 + S.rank * 30); return `The house always wins. +${g} gold.`; } S.renown = Math.max(0, S.renown - 3); return 'The magistrate was drinking in the corner. -3 renown.'; } }] },
  { id: 'caravan', title: 'A caravan stops at the gate', txt: 'The trader has one locked chest left and wants to travel light.',
    opts: [{ t: 'Buy the chest unseen', c: () => 60 + S.rank * 50, f: c => { spend('Events', c); const it = makeItem({ tier: tier(), rar: rollRarity([.25, .4, .27, .08]) }); S.items.push(it); return `Inside: ${it.name} (${RARITY[it.rar].name}).`; } }, { t: 'Sell them supper instead', f: () => `They eat well and tip better. +${earn('Events', 25 + S.rank * 15)} gold.` }] },
  { id: 'egg', title: 'An egg on the doorstep', txt: 'It is warm, the size of a loaf, and someone has drawn a face on it.',
    opts: [{ t: 'Sell it to the alchemist', f: () => `The alchemist asks no questions. +${earn('Events', 70 + S.rank * 40)} gold.` }, { t: 'Let the guild raise it', f: () => { S.heroes.forEach(h => mood(h, 8)); return 'It hatches into a very loud goose. Everyone adores it. Morale +8.'; } }] },
  { id: 'poach', title: 'A rival guild is buying drinks', txt: h => `The Gilded Boar has offered ${h.name} better pay to leave you.`, need: () => S.heroes.length > 3 && alive().length, who: () => alive().sort((a, b) => b.lvl - a.lvl)[0],
    opts: [{ t: 'Match the offer', c: () => 50 + S.rank * 45, f: (c, h) => { spend('Events', c); mood(h, 20); return `${h.name} stays, and tells everyone about it. Morale +20.`; } }, { t: 'Trust their loyalty', f: (c, h) => { if (h.morale >= 45 || h.traits.includes('loyal')) { mood(h, 5); S.renown += 2; return `${h.name} pours the drink over the recruiter. +2 renown.`; } mood(h, -25); return `${h.name} stays for now, but is sulking. Morale -25.`; } }] },
  { id: 'tax', title: 'The Crown\'s assessor', txt: 'A thin clerk with a thick book would like to see yours.', need: () => S.gold > 250,
    opts: [{ t: 'Pay what is owed', c: () => Math.round(S.gold * .1), f: c => { spend('Events', c); S.renown += 3; return 'The clerk is so surprised that word gets around. +3 renown.'; } }, { t: 'Show the other book', f: () => { if (rnd() < .5) return 'The clerk nods, stamps something and leaves.'; const g = Math.round(S.gold * .22); spend('Events', g); return `The clerk has seen better forgeries. Fined ${g} gold.`; } }] },
  { id: 'festival', title: 'The harvest fair', txt: 'The village wants the guild to host this year. It would fill the taproom for days.', need: () => S.day > 5,
    opts: [{ t: 'Host it properly', c: () => 80 + S.rank * 50, f: c => { spend('Events', c); S.boost.tavern = 3; S.renown += 4; S.heroes.forEach(h => mood(h, 5)); return 'Tavern takings +50% for 3 days. +4 renown.'; } }, { t: 'Send a nice ham', f: () => { S.renown += 1; return 'It is a nice ham. +1 renown.'; } }] },
  { id: 'teacher', title: 'An old master passes through', txt: h => `A retired swordmaster watches ${h.name} practise, sighs loudly, and offers one lesson.`, need: () => alive().length, who: () => pick(alive()),
    opts: [{ t: 'Pay for the lesson', c: () => 45 + S.rank * 30, f: (c, h) => { spend('Events', c); const x = Math.round(xpNeed(h.lvl) * .6); gainXp(h, x); return `${h.name} gains ${x} experience.`; } }, { t: 'Politely decline', f: () => 'The master sighs all the way down the road.' }] },
  { id: 'crestfind', title: 'Something under the floorboards', txt: 'The builders found a tin box older than the hall.',
    opts: [{ t: 'Open it carefully', f: () => { const n = randInt(3, 6); S.crests += n; return `Old guild crests, still good. +${n} crests.`; } }, { t: 'Sell it sealed', f: () => `A collector pays for the mystery. +${earn('Events', 60 + S.rank * 35)} gold.` }] },
  { id: 'cold', title: 'Something is going round the bunkroom', txt: 'Half the guild is sneezing. The other half has started to.', need: () => S.heroes.length > 2 && S.day > 4,
    opts: [{ t: 'Buy remedies', c: () => 35 + S.rank * 20, f: c => { spend('Events', c); S.heroes.forEach(h => mood(h, 3)); return 'It tastes awful, so it must work. Morale +3.'; } }, { t: 'Let them sweat it out', f: () => { alive().forEach(h => { h.hp = Math.max(1, Math.round(h.hp * .6)); mood(h, -3); }); return 'Everyone at home loses some health. Morale -3.'; } }] },
];
function rollEvent() {
  const list = EVENTS.filter(e => e.id !== S.lastEvent && (!e.need || e.need())); if (!list.length) return;
  const e = pick(list), h = e.who ? e.who() : null; S.lastEvent = e.id;
  S.event = { id: e.id, hero: h ? h.id : null }; emit('event', S.event);
}
function eventView() {
  const e = EVENTS.find(x => x.id === S.event.id), h = hero(S.event.hero);
  return { ...e, h, txt: typeof e.txt === 'function' ? e.txt(h) : e.txt, opts: e.opts.map(o => ({ t: o.t, cost: o.c ? o.c() : 0 })) };
}
function chooseEvent(i) {
  const e = EVENTS.find(x => x.id === S.event.id), o = e.opts[i], c = o.c ? o.c() : 0; if (S.gold < c) return null;
  const out = o.f(c, hero(S.event.hero)); S.event = null; say(`${e.title}. ${out}`); checkTrial(); emit('change'); return out;
}

/* ---------- goals: the tutorial and the long road ---------- */
const GOALS = [
  { t: 'Send a party on a hunt', d: 'Open the Board, pick a hunt and choose who goes.', ok: () => S.trips.some(t => t.q.waves) || S.total.quests > 0, r: { gold: 40 } },
  { t: 'Win your first battle', d: 'When the party arrives, watch the fight or skip to the result.', ok: () => (S.total.hunt || 0) + (S.total.rescue || 0) > 0, r: { gold: 60 } },
  { t: 'Spend a skill point', d: 'Open an adventurer in the Roster after they level up.', ok: () => S.heroes.some(h => Object.values(h.skills).reduce((a, b) => a + b, 0) > 2), r: { gold: 40 } },
  { t: 'Hire a fourth adventurer', d: 'Job-seekers wait in the tavern. See the Recruit tab.', ok: () => S.heroes.length >= 4, r: { gold: 60 } },
  { t: 'Build the Training Yard', d: 'Click the empty room in your hall.', ok: () => room('yard') >= 1, r: { gold: 50 } },
  { t: 'Give someone a post', d: 'Put an idle adventurer to work from any room.', ok: () => S.heroes.some(h => h.job), r: { mats: { ore: 5, hide: 5 } } },
  { t: 'Build the Forge', d: 'Better gear makes the biggest difference early on.', ok: () => room('forge') >= 1, r: { mats: { ore: 4, hide: 4, essence: 4 } } },
  { t: 'Forge or improve a piece of gear', d: 'Open the Armoury.', ok: () => S.total.forged > 0, r: { crests: 4 } },
  { t: 'Reach Iron rank', d: 'Earn 40 renown, then win the Copper Trial.', ok: () => S.rank >= 1, r: { gold: 150, crests: 4 } },
  { t: 'Light the Signal Fire', d: 'Build it, then spend 10 crests to call a hero.', ok: () => S.total.summoned > 0, r: { crests: 10 } },
  { t: 'Win a duel or a rescue', d: 'Both bring you a new adventurer for free.', ok: () => (S.total.duel || 0) + (S.total.rescue || 0) > 0, r: { gold: 200 } },
  { t: 'Train an apprentice', d: 'The Scriptorium lets you choose the class.', ok: () => S.total.apprentices > 0, r: { gold: 200 } },
  { t: 'Reach Silver rank', d: 'The Brood Queen waits in the Old Mines.', ok: () => S.rank >= 2, r: { gold: 300, crests: 10 } },
  { t: 'Earn an advanced class', d: 'At level 10, promote someone in the Scriptorium.', ok: () => S.total.promoted > 0, r: { gold: 300, crests: 5 } },
  { t: 'Reach Gold rank', d: 'Put the Bone Abbot to rest.', ok: () => S.rank >= 3, r: { gold: 500, crests: 10 } },
  { t: 'Raise any room to level 5', d: 'Room limits rise with your rank.', ok: () => Object.values(S.rooms).some(l => l >= 5), r: { gold: 800 } },
  { t: 'Reach Mithril rank', d: 'Break Warlord Gruk.', ok: () => S.rank >= 4, r: { gold: 900, crests: 15 } },
  { t: 'Reach Adamant rank', d: 'Bring down the Frost Colossus.', ok: () => S.rank >= 5, r: { gold: 1500, crests: 20 } },
  { t: 'Slay the dragon', d: 'Vharaxis holds the Crown. End it.', ok: () => S.rank >= 6, r: { gold: 5000 } },
];
const goal = () => GOALS[S.goal];
const goalDone = () => goal() && goal().ok();
function claimGoal() {
  if (!goalDone()) return null; const r = goal().r;
  if (r.gold) earn('Goals', r.gold); if (r.crests) S.crests += r.crests; for (const k in r.mats || {}) S.mats[k] += r.mats[k];
  S.goal++; emit('change'); return r;
}

/* ---------- the clock ---------- */
function newGame(name, crest, classes) {
  S = { v: 1, name, crest, gold: 220, renown: 0, crests: 0, rank: 0, day: 1, hour: 7, rooms: { tavern: 1, barracks: 1, desk: 1 }, building: null, heroes: [], seekers: [], apprentices: [], quests: [], trips: [], items: [],
    mats: { hide: 2, ore: 2, essence: 0 }, prices: { hide: 5, ore: 6, essence: 8 }, policy: { ale: 1, cut: 1 }, boost: { tavern: 0 }, log: [], nextId: 1, pity: 0, goal: 0, event: null, lastEvent: null, auto: false, won: 0,
    today: { in: {}, out: {} }, ledger: [], frac: { tavern: 0, market: 0 }, total: { gold: 0, quests: 0, kills: 0, hired: 0, summoned: 0, forged: 0, promoted: 0, apprentices: 0 } };
  classes.forEach(cls => { const h = makeHero({ cls, rar: 0 }); h.founder = true; S.heroes.push(h); });
  S.quests.push(makeQuest('hunt', 1)); newSeekers(); fillBoard(true); say(`${name} opened its doors.`);
  return S;
}
function newDay() {
  S.day++;
  let due = 0, unpaid = 0;
  for (const h of S.heroes) { const w = wage(h); if (spend('Wages', w)) due += w; else { unpaid++; mood(h, -18); } }
  const upkeep = Object.entries(S.rooms).reduce((a, [, l]) => a + l * 2, 0); spend('Upkeep', Math.min(S.gold, upkeep));
  if (unpaid) say(`${unpaid} adventurer${unpaid > 1 ? 's' : ''} went unpaid. Morale is falling.`, 'bad');
  const cheer = S.heroes.filter(h => h.traits.includes('cheery')).length;
  S.heroes.forEach(h => { mood(h, POLICY.ale[S.policy.ale].morale + cheer + (h.morale < 60 ? 2 : h.morale > 75 ? -1 : 0)); });
  for (const h of [...S.heroes]) if (!h.away && h.morale <= 5 && S.heroes.length > 2 && rnd() < .4) { dismiss(h); say(`${h.name} had enough and walked out.`, 'bad'); emit('toast', { txt: `${h.name} walked out`, kind: 'bad' }); }
  if (S.boost.tavern > 0) S.boost.tavern--;
  if (room('beacon') && S.day % 2 === 0) S.crests += room('beacon') * (postOf('beacon').length ? 2 : 1);
  for (const k in MATS) S.prices[k] = clamp(S.prices[k] * (.8 + rnd() * .42) * .7 + MATS[k].price * .3, MATS[k].price * .5, MATS[k].price * 2);
  S.ledger.push({ d: S.day - 1, in: S.today.in, out: S.today.out, gold: S.gold }); if (S.ledger.length > 30) S.ledger.shift();
  S.today = { in: {}, out: {} };
  S.quests.forEach(q => q.days--); S.quests = S.quests.filter(q => q.days > 0);
  newSeekers(); fillBoard(false);
  emit('day', { due, unpaid }); emit('change');
}
/* Advance by a fraction of an hour. Small steps keep arrivals on time. */
function tick(dh) {
  if (!S || S.event) return;
  const was = Math.floor(S.hour); S.hour += dh;
  if (S.hour >= 24) { S.hour -= 24; newDay(); }
  for (const k of ['tavern', 'market']) {
    S.frac[k] += (k === 'tavern' ? tavernHourly() : marketHourly()) * dh;
    const unit = Math.max(2, 1 + room(k) * 2); if (S.frac[k] >= unit) { const n = Math.floor(S.frac[k]); S.frac[k] -= n; earn(k === 'tavern' ? 'Tavern' : 'Market', n); emit('coin', { room: k, n }); }
  }
  if (S.building && (S.building.left -= dh) <= 0) { const id = S.building.id; S.building = null; S.rooms[id] = room(id) + 1; say(`${ROOMS[id].name} is now level ${S.rooms[id]}.`, 'good'); emit('built', id); if (id === 'desk') fillBoard(true); emit('change'); }
  for (const a of S.apprentices) a.left -= dh * (postOf('library').length ? 1.3 : 1);
  const grad = S.apprentices.filter(a => a.left <= 0);
  if (grad.length) { S.apprentices = S.apprentices.filter(a => a.left > 0); grad.forEach(a => { const h = makeHero({ cls: a.cls, rar: rollRarity([.55, .35, .09, .01]), lvl: [0, 1, 3, 6, 9, 12][room('library')] , spend: false }); S.total.apprentices++; join(h, 'from the Scriptorium'); emit('toast', { txt: `${h.name} finished training`, kind: 'good' }); }); }
  const heal = (3 + [0, 3, 5, 8, 12, 18][room('infirmary')] * postBonus('infirmary', .4)) / 100;
  for (const h of S.heroes) {
    if (h.away) continue;
    const m = stats(h).hp;
    if (h.hp < m) { h.hp = Math.min(m, h.hp + m * heal * dh * (h.traits.includes('healer') ? 2 : 1)); if (h.hurt && h.hp >= m * .4) { h.hurt = false; emit('change'); } }
    if (h.job === 'yard' && !h.hurt && h.lvl < [0, 5, 8, 12, 16, 20][room('yard')]) { if (gainXp(h, [0, 3, 6, 11, 18, 28][room('yard')] * dh)) emit('change'); }
  }
  for (const t of [...S.trips]) {
    if (t.phase === 'ready') continue;
    t.t += dh; if (t.t < t.total) continue;
    if (t.phase === 'out') {
      if (t.q.type === 'errand') { const ok = rnd() < errandChance(t.q, t.ids.map(hero)); const r = finishTrip(t, { win: ok }); emit('errand', r); }
      else if (S.auto && t.q.type !== 'trial') emit('report', autoFight(t));
      else { t.phase = 'ready'; emit('arrive', t); emit('change'); }
    } else { S.trips = S.trips.filter(x => x !== t); t.ids.map(hero).forEach(h => { if (!h) return; h.away = false; if (h.backTo && room(h.backTo) && postOf(h.backTo).length < (ROOMS[h.backTo].slots ? ROOMS[h.backTo].slots(room(h.backTo)) : 1)) h.job = h.backTo; h.backTo = null; }); emit('home', t); emit('change'); }
  }
  const now = Math.floor(S.hour);
  if (now !== was) { checkTrial(); if (now === 11 && S.day > 2 && rnd() < .38) rollEvent(); emit('hour'); }
}

/* ---------- saving ---------- */
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch { return false; } }
function load(raw) { try { const s = JSON.parse(raw ?? localStorage.getItem(SAVE_KEY)); if (!s || s.v !== 1 || !Array.isArray(s.heroes) || !s.rooms) return false; S = s; return true; } catch { return false; } }
const wipe = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* storage blocked */ } };
