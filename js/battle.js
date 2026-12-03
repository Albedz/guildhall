'use strict';
/* Battle rules: a live auto-battler. No drawing here. step() moves the fight on by a
   fixed slice of time and returns events; the battle screen draws them, the simulator ignores them.

   What stats do:  speed  -> attack rate, walking, cast time, cooldowns
                   magic  -> mana pool, mana regeneration, spell power (see stats() in guild.js)
   Basic attacks and being hit also give mana. Abilities spend it. */

let rnd = Math.random;
const pick = a => a[Math.floor(rnd() * a.length)];
const randInt = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const STEP = .05;            // seconds per step
const BEAT = 1.7;            // seconds between attacks at 100 speed; "turns" in data.js are this long
const PACE = .42;            // scales all damage and healing, so fights last long enough to watch
const MANA = 10;             // mana per point of skill cost in data.js
const HIT_MANA = 5;          // mana gained by landing a basic attack
const BROKEN = 3.2, CHARGE = 3.2; // seconds a broken enemy reels, seconds a boss winds up
const AREA = { x0: 20, x1: 400, y0: 136, y1: 206 }, BLAST = 66, MELEE = 37, REACH = 235;
const enemyScale = l => 1 + .165 * (l - 1);
const FOE = { hp: 1.56, atk: 2.3, bossHp: 1.8, bossAtk: 2.3 }; // difficulty dials; check with test/sim.mjs

const attackTime = spd => BEAT * 100 / spd;
const manaCost = id => (SKILLS[id].cost || 0) * MANA;
const coolTime = (id, spd = 100) => (1.8 + SKILLS[id].cost * .8) * 100 / spd;
const castTime = (id, spd = 100) => (.25 + (SKILLS[id].cost || 0) * .09) * 100 / spd;

function enemyUnit(id, lvl) {
  const e = ENEMIES[id], k = enemyScale(lvl), hp = Math.round(e.hp * k * (e.boss ? FOE.bossHp : FOE.hp)), atk = e.atk * k * (e.boss ? FOE.bossAtk : FOE.atk);
  return { key: id, side: 1, name: e.name, spr: e.spr, color: e.c, k: e.k || 1, boss: !!e.boss, lvl, r: id === 'dragon' ? 34 : e.boss ? 18 : 0, dive: !!e.dive, phases: e.phases || null, phase: 0, plan: [],
    max: hp, hp, atk, mag: atk, def: e.def * k, spd: e.spd, crit: 5, mana: 0, maxMana: 0, regen: 0,
    pips: e.pips, maxPips: e.pips, weak: e.weak, skills: e.skills.map(s => ({ id: s, rank: 1 })), cds: {}, row: e.row, perks: {}, pas: {} };
}

class Battle {
  /* party: hero units, waves: arrays of enemy units */
  constructor(party, waves) {
    this.units = []; this.waves = waves; this.wave = -1; this.uid = 1; this.time = 0; this.over = null; this.killed = []; this.later = []; this.ev = []; this.focus = null; this.rest = 0; this.zones = [];
    this.stand(party.map((u, i) => this.add({ ...u, side: 0, row: u.row ?? (i < 2 ? 0 : 1), slot: i })));
    for (const u of this.side(0)) if (u.perks.mending) u.st.regen = { t: 8, v: u.max * .03 };
    this.nextWave();
  }
  add(u) {
    Object.assign(u, { uid: this.uid++, st: {}, cds: {}, wait: .3 + rnd() * .7, think: 0, tick: rnd(), cast: null, tgt: null, r: u.r || 0, done: { dmg: 0, heal: 0, taken: 0, casts: 0 } });
    u.basic = u.skills.find(s => u.isHero ? !SKILLS[s.id].cost : !SKILLS[s.id].cd && !SKILLS[s.id].charge).id;
    for (const { id } of u.skills) if (id !== u.basic) u.cds[id] = u.isHero ? .5 + rnd() : 1 + rnd() * 3 + (SKILLS[id].charge ? 5 : 0);
    this.units.push(u); return u;
  }
  /* Starting places, by side and row */
  stand(list) {
    for (const r of [0, 1]) {
      const g = list.filter(u => u.row === r), n = g.length, boss = list.some(u => u.boss);
      g.forEach((u, i) => {
        let x = (r ? 62 : 138) + (n > 1 && i % 2 ? 14 : 0), y = [[], [170], [152, 192], [144, 170, 196], [140, 160, 180, 200]][n][i];
        if (boss) { if (u.boss) { x = u.key === 'dragon' ? 112 : 122; y = 182; } else { x = 60; y = 150 + i * 30; } }
        u.x = u.hx = u.side ? 420 - x : x; u.y = u.hy = y;
      });
    }
  }
  nextWave() {
    this.wave++; this.focus = null; this.zones = [];
    this.units = this.units.filter(u => u.side === 0 && u.hp > 0 || u.isHero && !u.side);
    const g = this.waves[this.wave].map((u, i) => this.add({ ...u, slot: i })); this.stand(g);
    if (this.wave) for (const u of g) u.x += 70; // later waves walk on from the edge
  }
  side(s) { return this.units.filter(u => u.side === s); }
  alive(s) { return this.units.filter(u => u.side === s && u.hp > 0); }
  standing(s) { return this.units.some(u => u.side === s && u.hp > 0 && !u.minion); } // minions cannot win or lose a fight
  rate(u) { return (u.st.haste ? 1.3 : 1) * (u.st.slow ? .7 : 1); }
  dist(a, b) { return Math.hypot(a.x - b.x, (a.y - b.y) * 1.5) - a.r - b.r; }
  reach(id) { return SKILLS[id].m ? SKILLS[id].reach || MELEE : REACH; }

  /* ---- the clock ---- */
  step(dt = STEP) {
    this.ev = []; if (this.over) return this.ev;
    this.time += dt; this.units = this.units.filter(u => !u.minion || u.hp > 0);
    if (this.later.length) { const due = this.later.filter(l => (l.t -= dt) <= 0); this.later = this.later.filter(l => l.t > 0); for (const l of due) l.f(); }
    for (const u of [...this.units]) if (u.hp > 0 && !this.over) this.run(u, dt);
    this.ground(dt); this.spread(dt); this.check(dt);
    return this.ev;
  }
  run(u, dt) {
    const k = this.rate(u);
    if (u.minion && (u.life -= dt) <= 0) { u.hp = 0; this.ev.push({ t: 'gone', u: u.uid }); if (u.hatch) this.spawn(u.owner, u.hatch, 1, 1, u); return; }
    if ((u.tick -= dt) <= 0) {
      u.tick += 1;
      if (u.st.regen) this.heal(u, u.st.regen.v, u.st.regen.by);
      for (const d of ['burn', 'poison', 'bleed', 'swallow']) if (u.st[d] && u.hp > 0) this.hurt(u, u.st[d].v, { dot: d, by: u.st[d].by });
      if (u.hp <= 0) return;
    }
    for (const s in u.st) if ((u.st[s].t -= dt) <= 0) {
      const by = u.st[s].by; if (s === 'swallow') { this.free(u); continue; } delete u.st[s];
      if (s === 'doom') { this.ev.push({ t: 'doom', u: u.uid }); this.hurt(u, u.max * (by && by.boss ? .38 : .24), { type: 'shadow', by }); if (u.hp <= 0) return; }
    }
    if (u.st.swallow) { u.x = u.st.swallow.by.x; u.y = u.st.swallow.by.y; return; }
    if (u.flying && (u.flying -= dt) <= 0) { u.flying = 0; this.ev.push({ t: 'land', u: u.uid }); }
    if (u.maxMana) u.mana = Math.min(u.maxMana, u.mana + u.regen * dt);
    if (u.broken) { if ((u.broken -= dt) <= 0) { u.broken = 0; u.pips = u.maxPips; this.ev.push({ t: 'pip', u: u.uid }); } return; }
    if (u.st.stun) return;
    for (const c in u.cds) if (u.cds[c] > 0) u.cds[c] -= dt * k;
    if (u.cast) { if ((u.cast.t -= dt * (u.cast.charge ? 1 : k)) <= 0) { const c = u.cast; u.cast = null; this.use(u, c.id, c.tgt); u.wait = attackTime(u.spd); } return; }
    u.wait -= dt * k; u.moving = false;
    if (this.rest > 0) { this.walk(u, u.hx, u.hy, dt * k, 2); return; }
    if (u.idle) return;
    if (this.dodge(u, dt * k)) return;
    const t = this.target(u); if (!t) return;
    if (u.plan && u.plan.length) { const p = u.plan.shift(); this.ev.push({ t: 'phase', u: u.uid, txt: p[2] }); return this.begin(u, p[1], SKILLS[p[1]].tgt === 'foe' ? t : u); }
    if (u.wait <= 0 && (u.think -= dt) <= 0) {
      u.think = .15;
      const c = this.choose(u); if (c) return this.begin(u, c.id, c.tgt);
      if (!u.flying && !(t.flying && SKILLS[u.basic].m) && this.dist(u, t) <= this.reach(u.basic) + 2) return this.begin(u, u.basic, t);
    }
    if (!u.flying && this.dist(u, t) > this.reach(u.basic)) this.walk(u, t.x, t.y, dt * k, 0);
  }
  walk(u, x, y, dt, near) {
    const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy); if (d <= near || u.rooted) return;
    const v = Math.min(d, 62 * u.spd / 100 * dt); u.x += dx / d * v; u.y += dy / d * v; u.moving = true;
  }
  /* ---- danger on the ground ---- */
  within(z, x, y, more = 0) { return Math.hypot(x - z.x, (y - z.y) * 1.5) < z.r + more; }
  mark(u, s, tgt) {
    const z = s.zone, rest = this.alive(1 - u.side).filter(x => x !== tgt && !x.st.swallow).sort(() => rnd() - .5), at = [tgt, ...rest];
    for (let i = 0; i < z.n; i++) {
      const a = at[i], x = a ? a.x : 60 + rnd() * 240, y = a ? a.y : AREA.y0 + rnd() * (AREA.y1 - AREA.y0);
      this.zones.push({ x, y, r: z.r, t: z.t + i * .18, total: z.t + i * .18, s, by: u, linger: z.linger || 0, land: z.land && !i, tick: 0, seen: {} });
    }
  }
  ground(dt) {
    for (const z of this.zones) {
      z.t -= dt; if (!z.pool && z.by.hp <= 0) z.t = z.linger = -1;
      const inside = () => this.alive(1 - z.by.side).filter(x => !x.st.swallow && this.within(z, x.x, x.y));
      if (z.pool) { if ((z.tick -= dt) <= 0) { z.tick = .8; for (const x of inside()) this.hurt(x, z.by.atk * PACE * .22, { dot: z.s.type === 'fire' ? 'burn' : 'poison', by: z.by }); } continue; }
      if (z.t > 0 || z.linger < 0) continue;
      this.ev.push({ t: 'burst', x: z.x, y: z.y, r: z.r, type: z.s.type });
      if (z.land) { z.by.x = clamp(z.x, 120, 320); z.by.y = z.y; z.by.tgt = null; }
      for (const x of inside()) this.strike(z.by, x, z.s, 1, false);
      if (z.linger) Object.assign(z, { pool: 1, t: z.linger, total: z.linger });
    }
    this.zones = this.zones.filter(z => z.t > 0);
  }
  /* Step out of a marked circle by the shortest clear way. Quick fighters notice sooner and run faster. */
  dodge(u, dt) {
    const bad = this.zones.filter(z => z.by.side !== u.side); if (!bad.length || u.rooted) return false;
    const z = bad.find(q => this.within(q, u.x, u.y, 5) && (q.pool || q.total - q.t > (q.seen[u.uid] = q.seen[u.uid] || (.55 + rnd() * .75) * 100 / u.spd))); if (!z) return false;
    let best = null, near = 1e9;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283, x = z.x + Math.cos(a) * (z.r + 9), y = z.y + Math.sin(a) * (z.r + 9) / 1.5;
      if (x < AREA.x0 || x > AREA.x1 || y < AREA.y0 || y > AREA.y1) continue;
      const d = Math.hypot(x - u.x, y - u.y) + (bad.some(q => q !== z && this.within(q, x, y)) ? 60 : 0); if (d < near) { near = d; best = [x, y]; }
    }
    if (best) this.walk(u, best[0], best[1], dt * .9, 1); return !!best;
  }
  free(x) { const s = x.st.swallow; if (!s) return; delete x.st.swallow; x.x = clamp(s.by.x + (s.by.side ? -1 : 1) * (44 + s.by.r), AREA.x0, AREA.x1); x.wait = .4; this.ev.push({ t: 'free', u: x.uid }); }
  /* A broken or beaten caster lets go of everyone */
  release(u) { for (const x of this.units) { if (x.st.swallow && x.st.swallow.by === u) this.free(x); if (x.st.doom && x.st.doom.by === u) { delete x.st.doom; this.ev.push({ t: 'st', u: x.uid, txt: 'Doom lifted' }); } } }

  /* Nobody stands inside anybody else */
  spread(dt) {
    const a = this.units.filter(u => u.hp > 0 && !u.st.swallow && !u.flying);
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], rx = 33 + p.r + q.r, dx = q.x - p.x, dy = q.y - p.y || (i % 2 ? .5 : -.5), d = Math.hypot(dx / rx, dy / 23); if (d >= 1) continue;
      const f = (1 - d) * 110 * dt, n = Math.hypot(dx, dy * 2) || 1, fp = p.boss || p.rooted, fq = q.boss || q.rooted, wp = fp ? 0 : fq ? 2 : 1, wq = fq ? 0 : fp ? 2 : 1;
      p.x -= dx / n * f * wp; p.y -= dy * 2 / n * f * wp; q.x += dx / n * f * wq; q.y += dy * 2 / n * f * wq;
    }
    for (const u of a) { if (u.x <= AREA.x1) u.x = Math.max(u.x, AREA.x0 + u.r); u.y = clamp(u.y, AREA.y0, AREA.y1); }
  }

  /* ---- who to hit ---- */
  target(u) {
    const foes = this.alive(1 - u.side).filter(f => !f.st.swallow), m = SKILLS[u.basic].m; if (!foes.length) return null;
    const pull = foes.filter(f => f.st.taunt && this.dist(u, f) < 170); if (pull.length) return (u.tgt = pull[0]);
    if (u.side === 0 && this.focus) { const f = foes.find(x => x.uid === this.focus); if (f) return (u.tgt = f); this.focus = null; }
    const score = f => this.dist(u, f) - (f === u.tgt ? 25 : 0) - (f.broken ? 30 : 0) - (1 - f.hp / f.max) * 20 - (u.dive && f.row ? 150 : 0) - (f.hatch ? 40 : 0) + (f.flying && m ? 500 : 0);
    return (u.tgt = foes.reduce((a, b) => score(b) < score(a) ? b : a));
  }
  targets(u, id) {
    const s = SKILLS[id];
    if (s.tgt === 'self') return [u];
    if (s.tgt === 'ally') return s.dead ? this.side(u.side).filter(x => x.hp <= 0 && !x.minion) : this.alive(u.side);
    if (s.tgt === 'allies') return this.alive(u.side);
    const all = this.alive(1 - u.side).filter(x => !x.st.swallow && !(x.flying && s.m)); if (s.tgt === 'foes' || s.tgt === 'rand') return all;
    const t = all.filter(x => this.dist(u, x) <= this.reach(id) + 4), pull = t.filter(x => x.st.taunt); return pull.length ? pull : t;
  }
  group(u, id, tgt) {
    const s = SKILLS[id];
    if (s.tgt === 'foes') return this.alive(1 - u.side).filter(x => !x.st.swallow);
    if (s.tgt === 'allies') return s.revive ? this.side(u.side).filter(x => x.hp > 0 || !x.minion) : this.alive(u.side);
    if (s.tgt === 'row') return this.alive(1 - u.side).filter(x => !x.st.swallow && !(x.flying && s.m)).filter(x => x === tgt || this.dist(x, tgt) <= BLAST);
    return [tgt];
  }
  /* What an ability does to this target: prismatic ones turn into the first weakness */
  kind(s, x) { return s.prism && x.weak.length ? x.weak[0] : s.type; }
  hasMinion(u, s) { return this.units.some(x => x.owner === u && x.hp > 0 && x.key === s.summon[0]); }
  canUse(u, id) { return id !== u.basic && !SKILLS[id].pas && !(u.cds[id] > 0) && (!u.isHero || u.mana >= manaCost(id)); }

  /* ---- what to cast. Returns {id, tgt}, or nothing for a plain attack ---- */
  choose(u) { return u.isHero ? this.heroPick(u) : this.enemyPick(u); }
  enemyPick(u) {
    const mates = this.alive(1 - u.side).filter(x => !x.st.swallow).length, list = u.skills.map(s => s.id).filter(id => this.canUse(u, id) && !!SKILLS[id].air === !!u.flying && !(mates < 2 && (SKILLS[id].fx || []).some(f => f[0] === 'swallow')) && !(SKILLS[id].summon && this.hasMinion(u, SKILLS[id])) && this.targets(u, id).length && !(SKILLS[id].heal && !this.alive(u.side).some(x => x.hp < x.max * .6)));
    if (!list.length) return null;
    const big = list.find(id => SKILLS[id].charge), id = big || pick(list), t = this.targets(u, id), aim = SKILLS[id].aim;
    if (aim) { const back = t.filter(x => x.row && !x.minion); return { id, tgt: pick(aim === 'back' && back.length ? back : t) }; }
    return { id, tgt: SKILLS[id].heal ? t.reduce((a, b) => b.hp / b.max < a.hp / a.max ? b : a) : t.includes(u.tgt) ? u.tgt : pick(t) };
  }
  heroPick(u) {
    const foes = this.alive(1 - u.side), pals = this.alive(u.side), avg = Math.max(u.atk, u.mag), unit = avg * PACE, near = this.targets(u, u.basic);
    const danger = foes.some(f => f.charging), full = u.mana / u.maxMana;
    let best = null, bar = near.length ? 8 : 4, dream = null, hope = bar;
    for (const { id, rank } of u.skills) {
      if (id === u.basic || u.cds[id] > 0) continue;
      const s = SKILLS[id], mul = skillMul(rank), afford = u.mana >= manaCost(id);
      if (s.summon && this.hasMinion(u, s)) continue;
      for (const t of this.targets(u, id)) {
        let v = 0; const all = this.group(u, id, t);
        if (s.pow) {
          const n = s.hits || 1, div = s.tgt === 'rand' ? foes.length : 1;
          for (const x of s.tgt === 'rand' ? foes : all) {
            const d = this.estimate(u, x, s, mul) * n / div * (s.sure ? 1.6 : 1);
            v += Math.min(d, x.hp) / unit * 10; if (d >= x.hp) v += 5;
            if (x.weak.includes(this.kind(s, x)) && !x.broken) { const p = (s.pips || 1) * n / div; v += 1.5 * p; if (p >= x.pips) v += 5 + (x.charging ? 25 : 0); }
            for (const [k, ch] of s.fx || []) if (!x.st[k]) v += ch * ({ stun: x.boss ? 0 : 5, burn: 4, poison: 5, bleed: 4, slow: 2, defDown: 3, atkDown: 3 }[k] || 2);
          }
          if (s.leap) v += t.row ? 4 : 0;
          if (s.self) for (const [k] of s.self) if (!u.st[k]) v += 1.5;
          if (s.party) v += pals.filter(p => !p.st[s.party[0][0]]).length * 1.5;
          if (s.leech) v += Math.min(u.max - u.hp, this.estimate(u, t, s, mul) * s.leech) / unit * 8;
          if (s.recoil) v -= s.recoil * 50 * (u.hp < u.max * .35 ? 3 : .6);
          if (s.partyHeal) for (const p of pals) v += Math.min(p.max - p.hp, u.mag * PACE * s.partyHeal) / unit * 6;
          if (t.uid === this.focus) v += 6;
        } else {
          if (s.summon) { const m = MINIONS[s.summon[0]], left = foes.reduce((a, f) => a + f.hp, 0) + (this.wave + 1 < this.waves.length ? unit * 20 : 0); v += left > unit * 7 ? s.summon[1] * (m.atk * 52 + m.hp * 14) * mul : 2; }
          for (const x of all) {
            const pressed = 1 + .6 * foes.filter(f => f.tgt === x).length; // worth guarding whoever is being hit
            if (s.revive && x.hp <= 0) { v += 40; continue; }
            if (s.heal) { const h = Math.min(x.max - x.hp, u.mag * PACE * s.heal * mul); v += h / unit * 8 * (x.hp < x.max * .4 ? 2 : x.hp < x.max * .7 ? 1.1 : .4); }
            if (s.mend) { const h = Math.min(x.max - x.hp, x.max * s.mend * mul); v += h / unit * 8 * (x.hp < x.max * .4 ? 2 : x.hp < x.max * .7 ? 1.1 : .4) * (x.minion ? .4 : 1); }
            if (s.shield && !x.st.shield) v += 2.4 * s.shield * (danger ? 2 : 1) * (x.hp < x.max * .6 ? 1.5 : .8) * pressed * (x.minion ? .5 : 1);
            if (s.cleanse) for (const k in x.st) if (STATUS[k].bad) v += k === 'doom' || k === 'swallow' ? 16 : k === 'stun' ? 5 : 2;
            if (s.focus && x !== u) v += Math.min(s.focus * MANA, x.maxMana - x.mana) / MANA * (x.mag > x.atk ? 4.5 : 3);
            if (s.again) v += x === u ? -20 : 4 + Object.values(x.cds).filter(c => c > 1).length * 5;
            for (const [k, ch] of s.fx || []) {
              if (x.st[k]) continue;
              const big = x.boss || foes.length > 1 || x.hp > unit * 5 ? 1 : .4;
              v += ch * ({ atkUp: 5, haste: 4.4, evade: 3 * pressed, defUp: 1.9 * pressed, regen: 2.4, defDown: 6, atkDown: 5, mark: 3.5, stun: x.boss ? 0 : 12, slow: 3 }[k] || 2) * big * (x.minion ? .5 : 1);
            }
          }
          if (s.self && !s.pow) for (const [k] of s.self) if (!u.st[k]) v += { taunt: pals.length > 1 ? 8 : 0, defUp: 4, evade: 4, atkUp: 5, haste: 5 }[k] || 2;
        }
        v -= (s.cost || 0) * (1.9 - 1.5 * full); // thrifty when low, generous when the pool is full
        v *= .95 + rnd() * .1;
        if (v > hope) { hope = v; dream = id; }
        if (afford && v > bar) { bar = v; best = { id, tgt: t }; }
      }
    }
    // Save up when the ability they really want is nearly affordable, unless something is urgent.
    if (best && dream !== best.id && manaCost(dream) <= u.maxMana && u.mana >= manaCost(dream) * .45 && hope > bar * 1.15 && !((SKILLS[best.id].heal || SKILLS[best.id].mend) && bar > 22)) return null;
    return best;
  }

  /* ---- casting ---- */
  begin(u, id, tgt) {
    const s = SKILLS[id], basic = id === u.basic, t = s.charge ? CHARGE : basic ? .16 * 100 / u.spd : u.isHero ? castTime(id, u.spd) : .4 * 100 / u.spd;
    u.cast = { id, tgt, t, total: t, charge: !!s.charge }; u.moving = false;
    if (s.charge) { u.charging = id; this.ev.push({ t: 'charge', u: u.uid, skill: id }); }
  }
  use(u, id, tgt) {
    const s = SKILLS[id], basic = id === u.basic, rank = (u.skills.find(x => x.id === id) || { rank: 1 }).rank, mul = skillMul(rank);
    u.charging = null;
    if (!s.dead && (!tgt || tgt.hp <= 0)) { const t = this.targets(u, id); if (!t.length) return; tgt = t.includes(u.tgt) ? u.tgt : t[0]; }
    if (s.dead && tgt.hp > 0) return;
    if (!basic) { if (u.isHero) { if (u.mana < manaCost(id)) return; u.mana -= manaCost(id); } u.cds[id] = u.isHero ? coolTime(id, u.spd) : (s.cd || 3) * 2.2; u.done.casts++; }
    const all = this.group(u, id, tgt);
    if (s.summon) this.spawn(u, s.summon[0], s.summon[1], mul);
    if (s.shell) { u.st.shield = { v: Math.round(u.max * s.shell), t: 14 }; this.ev.push({ t: 'st', u: u.uid, k: 'shield', v: u.st.shield.v }); }
    if (s.fly) { u.flying = s.fly; u.cds = { ...u.cds, e_strafe: 0 }; this.ev.push({ t: 'fly', u: u.uid }); }
    if (s.leap) { u.x = clamp(tgt.x + (u.side ? -1 : 1) * (32 + tgt.r), AREA.x0, AREA.x1); u.y = tgt.y + 1; u.tgt = tgt; }
    this.ev.push({ t: 'use', u: u.uid, skill: id, basic, tgt: all.map(x => x.uid) });
    if (s.zone) this.mark(u, s, tgt);
    else if (s.pow) {
      const hits = s.hits || 1;
      for (let h = 0; h < hits; h++) {
        const hit = () => { for (const x of s.tgt === 'rand' ? [pick(this.alive(1 - u.side))].filter(Boolean) : all) if (x.hp > 0) this.strike(u, x, s, mul, basic); };
        let wait = h * .13;
        if (!s.m && !s.leap && (s.tgt === 'foe')) { const fly = Math.max(.08, this.dist(u, tgt) / 330); wait += fly; this.ev.push({ t: 'shot', u: u.uid, to: tgt.uid, type: this.kind(s, tgt), time: fly, wait: h * .13 }); }
        else if (s.tgt !== 'rand' && !s.m && !s.leap) { wait += .28; this.ev.push({ t: 'blast', tgt: all.map(x => x.uid), type: s.type, time: .28 }); }
        wait > 0 ? this.later.push({ t: wait, f: hit }) : hit();
      }
      if (s.recoil && u.hp > 1) this.hurt(u, Math.min(u.hp - 1, u.max * s.recoil), { recoil: 1 });
    } else for (const x of all) {
      if (s.revive && x.hp <= 0) { x.hp = Math.max(1, Math.round(x.max * s.revive)); x.st = {}; x.wait = .6; x.cast = null; this.ev.push({ t: 'revive', u: x.uid }); }
      if (x.hp <= 0) continue;
      const power = u.mag * PACE * mul * (1 + (u.pas.heal || 0));
      if (s.cleanse) { this.free(x); for (const k in x.st) if (STATUS[k].bad) delete x.st[k]; }
      if (s.heal) this.heal(x, power * s.heal, u);
      if (s.mend) this.heal(x, x.max * s.mend * mul * (1 + (u.pas.heal || 0)), u);
      if (s.shield) {
        const v = Math.round(Math.max(u.mag, u.def) * PACE * mul * (1 + (u.pas.heal || 0)) * s.shield);
        x.st.shield = { v: Math.max(v, x.st.shield ? x.st.shield.v : 0), t: 12 }; u.done.heal += v; this.ev.push({ t: 'st', u: x.uid, k: 'shield', v });
      }
      if (s.focus) { x.mana = Math.min(x.maxMana, x.mana + s.focus * MANA); this.ev.push({ t: 'st', u: x.uid, txt: `+${s.focus * MANA} mana` }); }
      if (s.again && x !== u) { x.wait = 0; for (const c in x.cds) x.cds[c] = 0; this.ev.push({ t: 'st', u: x.uid, txt: 'Encore!' }); }
      this.inflict(u, x, s.fx);
    }
    this.inflict(u, u, s.self);
    if (s.party) for (const x of this.alive(u.side)) this.inflict(u, x, s.party);
    if (s.partyHeal) for (const x of this.alive(u.side)) this.heal(x, u.mag * PACE * mul * s.partyHeal, u);
  }

  /* Helpers are weaker copies of the summoner's strength. The damage they do counts as the summoner's. */
  spawn(u, key, n, mul, at) {
    const m = MINIONS[key], p = mul * (1 + (u.pas.minion || 0)), fwd = u.side ? -1 : 1, dir = u.x + fwd * (60 + u.r) < AREA.x0 || u.x + fwd * (60 + u.r) > AREA.x1 ? -fwd : fwd, atk = Math.max(u.atk, u.mag) * m.atk * p;
    for (let i = 0; i < n; i++) {
      const x = clamp(at ? at.x : u.x + dir * (m.idle ? -10 + rnd() * 80 : m.rooted ? 20 : 44 + u.r), AREA.x0, AREA.x1), y = clamp(at ? at.y : u.y + (i - (n - 1) / 2) * 30 + (n > 1 ? 0 : 14), AREA.y0, AREA.y1), max = Math.round(u.max * m.hp * p);
      const w = this.add({ key, side: u.side, minion: 1, owner: u, name: m.name, spr: m.spr, color: m.c, k: m.k || 1, boss: false, lvl: u.lvl, max, hp: max, atk, mag: atk, def: u.def * .9, spd: m.spd, crit: 5, mana: 0, maxMana: 0, regen: 0,
        pips: m.pips || 0, maxPips: m.pips || 0, weak: m.weak || [], skills: m.skills.map(id => ({ id, rank: 1 })), row: 0, perks: {}, pas: {}, life: m.life, rooted: !!m.rooted, idle: !!m.idle, hatch: m.hatch, x, y, hx: x, hy: y });
      if (m.taunt) w.st.taunt = { t: m.taunt }; this.ev.push({ t: 'summon', u: w.uid });
    }
  }

  estimate(u, x, s, mul = 1) {
    const K = 40 + 10 * u.lvl;
    let d = (s.mag ? u.mag : u.atk) * PACE * s.pow * mul * K / (K + x.def);
    if (x.weak.includes(this.kind(s, x))) d *= 1.3;
    if (s.execute && x.hp < x.max * .4) d *= 1 + s.execute;
    if (s.vs && s.vs[0].some(k => x.st[k])) d *= 1 + s.vs[1];
    if (x.broken) d *= 1.5;
    if (u.st.atkUp) d *= 1.3; if (u.st.atkDown) d *= .75;
    if (x.st.defUp) d *= .7; if (x.st.defDown) d *= 1.3;
    if (u.pas.rage) d *= 1 + u.pas.rage * (1 - u.hp / u.max);
    if (u.perks.slayer && x.boss) d *= 1.18;
    if (u.enraged) d *= 1.2;
    if (this.time > 75) d *= 1 + (this.time - 75) / 50; // nobody fights forever
    return d;
  }
  strike(u, x, s, mul, basic) {
    if (rnd() < (x.st.evade ? .5 : 0) + (x.pas.dodge || 0)) { this.ev.push({ t: 'miss', u: x.uid }); return; }
    const crit = s.sure || rnd() * 100 < u.crit + (s.critUp || 0) + (x.st.mark ? 30 : 0), type = this.kind(s, x), weak = x.weak.includes(type);
    const d = this.estimate(u, x, s, mul) * (.93 + rnd() * .14) * (crit ? 1.6 : 1), dealt = this.hurt(x, d, { crit, weak, type, by: u });
    if (basic && u.maxMana) u.mana = Math.min(u.maxMana, u.mana + HIT_MANA + (u.pas.tithe || 0));
    const leech = (s.leech || 0) + (u.perks.leech ? .1 : 0) + (u.pas.leech || 0); if (leech && u.hp > 0) this.heal(u, dealt * leech, u);
    if (x.hp > 0) {
      if (weak && !x.broken && x.maxPips) {
        x.pips = Math.max(0, x.pips - (s.pips || 1) - (u.perks.breaker ? 1 : 0)); this.ev.push({ t: 'pip', u: x.uid });
        if (!x.pips) { const stop = !!x.charging; x.broken = BROKEN; x.charging = null; x.cast = null; x.flying = 0; this.release(x); this.ev.push({ t: 'break', u: x.uid, stop }); }
      }
      if (s.push && !x.boss && !x.rooted) x.x = clamp(s.push < 0 ? x.x + Math.sign(u.x - x.x) * Math.min(-s.push, Math.max(0, Math.abs(u.x - x.x) - 34)) : x.x + (u.side ? -1 : 1) * s.push, AREA.x0 + x.r, AREA.x1);
      this.inflict(u, x, s.fx); if (basic && u.perks.ember && rnd() < .4) this.inflict(u, x, [['burn', 1, 2]]);
    } else if (s.refund) u.mana = Math.min(u.maxMana, u.mana + s.refund * MANA);
    const spikes = (x.perks.thorns ? .2 : 0) + (x.pas.thorns || 0); if (s.m && spikes && u.hp > 0) this.hurt(u, dealt * spikes, { thorns: 1, by: x });
  }
  inflict(u, x, fx) {
    for (const [k, ch, t] of fx || []) {
      if (x.hp <= 0 || rnd() > ch) continue;
      if (k === 'stun' && x.boss || x.minion && (k === 'swallow' || k === 'doom') || k === 'doom' && x.st.doom) continue;
      const p = Math.max(u.atk, u.mag) * PACE / BEAT * (1 + (u.pas.dot || 0)), v = { burn: p * .36, bleed: p * .34, poison: p * .4, swallow: p * .5, regen: u.mag * PACE / BEAT * .45 * (1 + (u.pas.heal || 0)) }[k] || 0;
      x.st[k] = { t: t * BEAT, v, by: u }; if (k === 'stun' || k === 'swallow') x.cast = null;
      this.ev.push({ t: 'st', u: x.uid, k });
    }
  }
  hurt(x, d, o = {}) {
    d = Math.max(1, Math.round(d)); const full = d;
    if (x.st.shield && !o.recoil) { const a = Math.min(d, x.st.shield.v); x.st.shield.v -= a; d -= a; if (x.st.shield.v <= 0) delete x.st.shield; }
    d = Math.min(d, Math.ceil(x.hp)); x.hp = Math.max(0, x.hp - d); x.done.taken += d; if (o.by && o.by !== x) (o.by.owner || o.by).done.dmg += d;
    if (x.maxMana && !o.dot && x.hp > 0) x.mana = Math.min(x.maxMana, x.mana + Math.min(8, 40 * d / x.max));
    const { by, ...rest } = o; this.ev.push({ t: 'hit', u: x.uid, d, abs: full - d, ...rest });
    if (x.boss && !x.enraged && x.hp > 0 && x.hp < x.max * .5) { x.enraged = true; x.spd *= 1.12; this.ev.push({ t: 'enrage', u: x.uid }); }
    if (x.phases && x.hp > 0) while (x.phase < x.phases.length && x.hp < x.max * x.phases[x.phase][0]) x.plan.push(x.phases[x.phase++]);
    if (x.hp <= 0) { if (x.side !== 0 || x.minion) this.release(x); x.st = {}; x.flying = 0; x.charging = null; x.cast = null; x.broken = 0; if (x.side === 1 && !x.minion) this.killed.push(x); this.ev.push({ t: 'ko', u: x.uid }); }
    return d;
  }
  heal(x, v, by) { v = Math.min(Math.round(v), Math.round(x.max - x.hp)); if (v <= 0 || x.hp <= 0) return; x.hp += v; if (by) by.done.heal += v; this.ev.push({ t: 'heal', u: x.uid, v }); }

  check(dt) {
    if (this.over) return;
    if (!this.standing(0)) { this.over = 'lose'; this.ev.push({ t: 'over', r: 'lose' }); return; }
    if (this.standing(1)) { if (this.time > 260) { this.over = 'lose'; this.ev.push({ t: 'over', r: 'lose' }); } return; }
    if (this.wave + 1 >= this.waves.length) { this.over = 'win'; this.ev.push({ t: 'over', r: 'win' }); return; }
    if (this.rest <= 0) { this.rest = 1.8; return; }  // a breather: walk back to formation
    if ((this.rest -= dt) <= 0) { this.rest = 0; this.later = []; this.nextWave(); this.ev.push({ t: 'wave', n: this.wave }); }
  }
  /* Play the fight to the end without showing it. */
  resolve() { while (!this.over) this.step(); return this.over; }
}
