'use strict';
/* The battle screen. battle.js runs the fight; this draws it live and shows how each adventurer is doing.
   The player watches, sets the pace, and can click an enemy to make the party focus on it. */
const SCENE = 222; // height of the painted scene; tall windows get more sky and ground
let FIELD = 420, BW = FIELD, BH = SCENE; // the fight happens in a field this wide, centred in a scene as wide as the window
const TYPE_COL = { slash: ['#ffffff', '#c3ced8'], pierce: ['#ffffff', '#f7e7b0'], blunt: ['#ffe2a0', '#c9a06a'], fire: ['#ffd24a', '#f5602c'], frost: ['#ffffff', '#6fc0f0'], holy: ['#fffbe0', '#f7c843'], shadow: ['#c08af0', '#6b3a9a'], nature: ['#b8f07a', '#4a9a3c'], heal: ['#d8ffd0', '#58c05a'], buff: ['#ffffff', '#7fc0ff'] };
/* A hero's skills each get their own icon: what it does first, then its side effects if that icon is taken */
const skillIcons = ids => { const used = new Set(), out = {}; for (const id of ids) { const s = SKILLS[id], l = [s.summon && 'summon', s.type, (s.heal || s.revive || s.mend) && 'heart', s.shield && 'guard', s.focus && 'focus', ...[...(s.fx || []), ...(s.self || []), ...(s.party || [])].map(f => f[0]), s.execute && 'skull', s.leap && 'haste', s.hits && 'star', s.push && 'zone', s.leech && 'heart', s.vs && s.vs[0][0], s.cleanse && 'holy', s.tgt === 'row' && 'zone', 'up', 'mark'].filter(Boolean); used.add(out[id] = l.find(k => !used.has(k)) || l[0]); } return out; };
const BV = {
  speed: 1, on: false, paused: false,
  open(trip, done) {
    Object.assign(this, { trip, done, b: makeBattle(trip), v: new Map(), el: $('#battle'), fx: [], shots: [], ghosts: [], t: 0, shake: 0, acc: 0, hold: 1, on: true, paused: false, ended: 0, beat: 0, snds: {} });
    try { this.speed = +localStorage.getItem('guildhall.bspeed') || 1; } catch { /* storage blocked */ }
    $('#toasts').innerHTML = ''; const el = this.el; el.hidden = false;
    el.innerHTML = `<div class="bt"><h2>${esc(trip.q.name)}</h2><span class="num" id="bwave"></span><div class="r"><button class="btn sm" data-b="pause" title="Space">Pause</button>${[1, 2, 4].map(s => `<button class="btn sm" data-b="speed" data-n="${s}" title="Key ${s === 4 ? 3 : s}">${s}x</button>`).join('')}<button class="btn sm" data-b="skip" title="Jump to the result">Skip</button><button class="btn sm" data-b="flee">Retreat</button></div></div>
      <div class="arena"><div class="scene"><canvas></canvas><div class="ov"></div></div></div><div class="cmd"><div class="squad">${this.b.side(0).map(u => this.card(u)).join('')}</div><p class="hint">Pick an enemy to make the whole party go for it. Red circles are about to burst.</p></div>`;
    this.cv = $('canvas', el); this.x = this.cv.getContext('2d'); this.ov = $('.ov', el); this.scene = $('.scene', el);
    el.onclick = e => this.click(e); this.key = e => this.keys(e); addEventListener('keydown', this.key);
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe($('.arena', el)); this.size(); this.opts(); this.wave();
    this.banner(this.b.waves.length > 1 ? `Wave 1 of ${this.b.waves.length}` : 'Fight!', 1, 1000);
    let last = performance.now(); const loop = n => { if (!this.on) return; const dt = Math.min(.06, (n - last) / 1000); last = n; this.frame(dt); if (this.on) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  },
  close(res) { if (!this.on) return; this.on = false; removeEventListener('keydown', this.key); this.ro.disconnect(); this.el.hidden = true; this.el.innerHTML = ''; this.done(res); },
  size() {
    const a = $('.arena', this.el); if (!a.clientHeight) return; FIELD = a.clientWidth < a.clientHeight * 1.6 ? 350 : 420;
    BW = clamp(Math.ceil(a.clientWidth / a.clientHeight * SCENE / 20) * 20, FIELD, 900); BH = BW > FIELD ? SCENE : Math.max(SCENE, Math.round(BW * a.clientHeight / a.clientWidth)); this.oy = Math.round((BH - SCENE) * .6); this.off = (BW - FIELD) / 2; this.bg = backdrop(this.trip.q.region || 'yard', BW, SCENE);
    const w = BW > FIELD ? Math.max(a.clientWidth, a.clientHeight * BW / BH) : Math.min(a.clientWidth, a.clientHeight * BW / BH); this.scene.style.width = w + 'px'; this.scene.style.height = w * BH / BW + 'px';
    this.k = clamp(Math.ceil(w * devicePixelRatio / BW), 1, 5); this.cv.width = BW * this.k; this.cv.height = BH * this.k; this.px = w / BW;
  },
  opts() { $('[data-b=pause]', this.el).classList.toggle('on', this.paused); this.el.querySelectorAll('[data-b=speed]').forEach(b => b.classList.toggle('on', +b.dataset.n === this.speed)); try { localStorage.setItem('guildhall.bspeed', this.speed); } catch { /* storage blocked */ } },
  wave() { $('#bwave').textContent = this.b.waves.length > 1 ? `Wave ${this.b.wave + 1}/${this.b.waves.length}` : ''; },
  img(u, f = 0, pose = 'idle') { return u.isHero ? heroSprite(u.hero, pose, f) : foeSprite(u.key, f); },
  snd(k) { const n = performance.now(); if (n - (this.snds[k] || 0) > 70) { this.snds[k] = n; Sfx.play(k); } },
  X(u) { return u.x * FIELD / 420; },

  /* ---- party cards ---- */
  card(u) {
    const h = u.hero, ic = skillIcons(u.skills.filter(s => s.id !== u.basic).map(s => s.id));
    return `<article class="card" data-c="${u.uid}"><span class="port" style="--rar:${RARITY[h.rar].color}">${heroImg(h)}</span><div class="cb"><div class="row sp"><b class="nm">${esc(u.name)}</b><span class="num did"></span></div>
      <div class="meter hp"><i></i><span class="num"></span></div><div class="meter mp"><i></i><span class="num"></span></div></div>
      <div class="chips">${u.skills.filter(s => s.id !== u.basic).map(s => `<span class="chip" data-k="${s.id}" title="${esc(`${SKILLS[s.id].name}, ${manaCost(s.id)} mana. ${describeSkill(s.id, s.rank)}`)}">${icon(ic[s.id], SKILLS[s.id].name)}<i></i><small>${manaCost(s.id)}</small></span>`).join('')}</div></article>`;
  },
  cards() {
    for (const u of this.b.side(0)) {
      if (u.minion) continue; const c = $(`[data-c="${u.uid}"]`, this.el), [hp, mp] = c.querySelectorAll('.meter'); if (!c) continue;
      c.classList.toggle('down', u.hp <= 0); hp.firstChild.style.width = u.hp / u.max * 100 + '%'; hp.classList.toggle('low', u.hp < u.max * .35); hp.lastChild.textContent = `${Math.ceil(u.hp)}/${u.max}`;
      mp.firstChild.style.width = u.mana / u.maxMana * 100 + '%'; mp.lastChild.textContent = `${Math.floor(u.mana)}/${u.maxMana}`;
      $('.did', c).textContent = u.hp <= 0 ? 'Down' : u.done.heal > u.done.dmg ? `${fmt(u.done.heal)} healed` : `${fmt(u.done.dmg)} dealt`;
      c.querySelectorAll('.chip').forEach(e => { const id = e.dataset.k; e.querySelector('i').style.height = clamp((u.cds[id] || 0) / coolTime(id, u.spd), 0, 1) * 100 + '%'; e.classList.toggle('poor', u.mana < manaCost(id)); e.classList.toggle('hot', !!u.cast && u.cast.id === id); });
    }
  },

  /* ---- bars and icons that follow each fighter ---- */
  plates() {
    const seen = new Set();
    for (const u of this.b.units) {
      if (u.hp <= 0 || u.st.swallow) continue; const v = this.v.get(u.uid); if (!v) continue; seen.add(String(u.uid));
      let e = v.el; const sp = this.img(u), h = sp.height - (u.isHero ? 4 : 1);
      if (!e) { e = v.el = document.createElement('div'); e.className = 'uw ' + (u.side ? 'e' : 'a') + (u.boss ? ' boss' : ''); e.dataset.id = u.uid; e.innerHTML = `${u.side ? `<button class="un" data-u="${u.uid}" aria-label="Focus on ${esc(u.name)}" title="${esc(u.name)}: focus on this enemy"></button>` : ''}<div class="pl"></div>`; this.ov.append(e); }
      e.style.transform = `translate(${(v.x + this.off) * this.px}px,${(v.y + this.oy - v.up) * this.px}px)`; e.style.zIndex = Math.round(v.y); e.style.setProperty('--h', h * this.px + 'px'); e.style.setProperty('--w', Math.min(sp.width, 70) * this.px + 'px');
      const st = Object.keys(u.st).filter(k => k !== 'shield'), sig = [st, u.pips, !!u.broken, u.charging, this.b.focus === u.uid, !!u.st.shield].join('|');
      if (sig !== v.sig) { v.sig = sig; $('.pl', e).innerHTML = `${this.b.focus === u.uid ? `<div class="ln">${icon('mark')}</div>` : ''}${u.charging ? `<div class="chg">${SKILLS[u.charging].name}<b></b></div>` : ''}<div class="ln">${st.map(k => icon(k, STATUS[k].name)).join('')}</div>${u.boss || u.champ || u.hatch ? `<span>${esc(u.name)}</span>` : ''}<div class="hb"><i></i><u></u></div>${u.maxMana ? '<div class="mb"><i></i></div>' : ''}${u.maxPips ? `<div class="ln">${u.broken ? '<span class="brk">Broken</span>' : `<span class="gd">${icon('guard')}${u.pips}</span>${u.weak.map(w => icon(w, 'Weak to ' + TYPES[w])).join('')}`}</div>` : ''}`; }
      $('.hb i', e).style.width = u.hp / u.max * 100 + '%'; $('.hb u', e).style.width = u.st.shield ? Math.min(100, u.st.shield.v / u.max * 100) + '%' : 0; if (u.maxMana) $('.mb i', e).style.width = u.mana / u.maxMana * 100 + '%';
      if (u.charging && u.cast) $('.chg b', e).style.width = (1 - u.cast.t / u.cast.total) * 100 + '%';
    }
    for (const e of [...this.ov.children]) if (e.dataset.id && !seen.has(e.dataset.id)) { const v = this.v.get(+e.dataset.id); if (v) { v.el = null; v.sig = null; } e.remove(); }
  },
  float(u, txt, cls = '') {
    const v = this.v.get(u.uid); if (!v || (this.speed > 2 && /dot|st$/.test(cls))) return; const life = 900 / Math.sqrt(this.speed), d = document.createElement('div'), h = Math.min(60, this.img(u).height); d.className = 'fl ' + cls; d.textContent = txt;
    d.style.left = clamp((v.x + this.off + (Math.random() - .5) * 22) / BW * 100, 11, 89) + '%'; d.style.top = (v.y - v.up + this.oy - h * (.75 + Math.random() * .3)) / BH * 100 + '%'; d.style.animationDuration = life + 'ms'; this.scene.append(d); setTimeout(() => d.remove(), life);
  },
  banner(txt, big, ms = 900) { if (!big) this.scene.querySelectorAll('.ban:not(.big)').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'ban' + (big ? ' big' : ''); d.textContent = txt; this.scene.append(d); setTimeout(() => d.remove(), ms); },
  burst(u, type, n = 14) {
    const v = this.v.get(u.uid); if (!v) return; const c = TYPE_COL[type] || TYPE_COL.slash, h = Math.min(26, this.img(u).height / 2), up = type === 'heal' || type === 'buff';
    for (let i = 0; i < n && this.fx.length < 500; i++) { const a = Math.random() * 6.28, s = 20 + Math.random() * 60; this.fx.push({ x: v.x + (up ? (Math.random() - .5) * 26 : 0), y: v.y - v.up - (up ? Math.random() * 10 : h), vx: up ? 0 : Math.cos(a) * s, vy: up ? -20 - Math.random() * 40 : Math.sin(a) * s - 15, g: up ? 0 : type === 'fire' ? -60 : 90, l: .3 + Math.random() * .4, c: c[i % 2], s: 1 + Math.floor(Math.random() * 3) }); }
  },
  cut(u, type, from) { const v = this.v.get(u.uid); if (v) this.fx.push({ cut: type, x: v.x, y: v.y - Math.min(24, this.img(u).height / 2), l: .2, m: .2, dir: from && from.x < u.x ? -1 : 1 }); },

  /* ---- what just happened ---- */
  play(ev) {
    for (const e of ev) {
      const u = this.b.units.find(x => x.uid === e.u), v = u && this.v.get(u.uid);
      if (e.u && !v) continue;
      switch (e.t) {
        case 'use': { v.pose = .24; const s = SKILLS[e.skill], t = this.b.units.find(x => x.uid === e.tgt[0]);
          if (s.m && t && t !== u) { const d = Math.hypot(t.x - u.x, t.y - u.y) || 1; v.lx = (t.x - u.x) / d * 9; v.ly = (t.y - u.y) / d * 5; }
          if (s.leap) { this.burst(u, 'shadow', 16); v.snap = 1; }
          if (!e.basic) { this.float(u, s.name, 'cast ' + (u.side ? 'foe' : '')); this.burst(u, s.type || (s.heal ? 'heal' : 'buff'), 12); if (s.mag || ['fire', 'frost', 'shadow', 'holy'].includes(s.type)) this.snd('magic'); }
          if (s.m && s.pow) for (const id of e.tgt) { const x = this.b.units.find(q => q.uid === id); if (x) this.cut(x, s.type, u); } break; }
        case 'shot': { const to = this.v.get(e.to), from = v; this.shots.push({ a: from, b: to, type: e.type, t: -e.wait, d: e.time, h: Math.min(22, this.img(u).height * .5) }); break; }
        case 'blast': for (const id of e.tgt) { const to = this.v.get(id); if (to) for (let i = 0; i < 7; i++) this.shots.push({ a: { x: to.x - 26 + i * 3, y: to.y - 110 - i * 9 }, b: { x: to.x - 12 + i * 4, y: to.y }, type: e.type, t: -i * .02, d: e.time, h: 0 }); } break;
        case 'hit': v.fl = .1; if (!e.dot) v.hitx = u.side ? 4 : -4; this.float(u, e.d || 'Blocked', e.crit ? 'crit' : e.dot || e.thorns || e.recoil ? 'dot' : e.weak ? 'weak' : u.side ? '' : 'ouch'); if (!e.dot) { this.burst(u, e.type || 'blunt', e.crit ? 22 : 8); this.snd(e.crit ? 'crit' : 'hit'); if (e.crit) this.shake = Math.max(this.shake, 3.5); } break;
        case 'heal': this.float(u, '+' + e.v, 'heal'); this.burst(u, 'heal', 7); if (e.v > u.max * .06) this.snd('heal'); break;
        case 'miss': this.float(u, 'Dodged', 'st'); v.hitx = u.side ? 8 : -8; break;
        case 'st': if (e.txt || ['shield', 'stun', 'doom', 'swallow'].includes(e.k)) this.float(u, e.txt || (e.k === 'shield' ? `+${e.v} shield` : { stun: 'Stunned', doom: 'Doomed!', swallow: 'Swallowed!' }[e.k]), 'st'); if (!e.k || !STATUS[e.k].bad) { this.burst(u, 'buff', 6); this.snd('buff'); } break;
        case 'break': this.float(u, 'BREAK!', 'brk'); this.burst(u, 'holy', 36); this.shake = 6; this.snd('break'); if (e.stop) this.banner('Attack interrupted!', 0, 1300); break;
        case 'charge': this.banner(`${u.name} prepares ${SKILLS[e.skill].name}. Break its guard!`, 0, 2200); this.snd('charge'); break;
        case 'enrage': this.banner(`${u.name} is enraged!`, 0, 1400); this.shake = 6; this.snd('charge'); break;
        case 'revive': this.burst(u, 'holy', 30); this.float(u, 'Back up!', 'heal'); this.snd('heal'); break;
        case 'ko': this.snd('ko'); this.burst(u, 'blunt', 24); if (u.side || u.minion) this.ghosts.push({ sp: this.img(u), x: v.x, y: v.y - v.up, al: 1, flip: u.isHero ? u.side : !u.side }); break;
        case 'phase': this.banner(e.txt, 0, 2600); this.shake = 5; this.snd('charge'); break;
        case 'summon': this.burst(u, u.side ? 'shadow' : 'nature', 22); this.snd('magic'); break;
        case 'gone': this.burst(u, u.hatch ? 'nature' : 'slash', 16); if (u.hatch) this.float(u, 'Hatched!', 'st'); break;
        case 'burst': { const c = TYPE_COL[e.type] || TYPE_COL.blunt; for (let i = 0; i < 46 && this.fx.length < 600; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()); this.fx.push({ x: e.x * FIELD / 420 + Math.cos(a) * e.r * q, y: e.y + Math.sin(a) * e.r * q / 1.5, vx: Math.cos(a) * 18, vy: -40 - Math.random() * 80, g: 190, l: .35 + Math.random() * .4, c: c[i % 2], s: 2 + Math.floor(Math.random() * 3) }); } this.shake = Math.max(this.shake, 4); this.snd('break'); break; }
        case 'free': this.float(u, 'Free!', 'heal'); this.burst(u, 'nature', 18); v.snap = 1; break;
        case 'doom': this.float(u, 'DOOM', 'brk'); this.burst(u, 'shadow', 34); this.shake = 5; this.snd('crit'); break;
        case 'fly': case 'land': this.burst(u, 'blunt', 34); this.shake = 6; this.snd('break'); break;
        case 'wave': this.wave(); this.banner(`Wave ${e.n + 1} of ${this.b.waves.length}`, 1, 1100); break;
        case 'over': { const win = e.r === 'win'; this.ended = 1.7; this.banner(win ? 'Victory' : 'Defeat', 1, 1900); Sfx.play(win ? 'win' : 'lose'); break; }
      }
    }
  },
  finish(fled) { this.close({ win: !fled && this.b.over === 'win', battle: this.b, fled }); },
  click(e) {
    const b = e.target.closest('[data-b]'), u = e.target.closest('[data-u]');
    if (u) { const id = +u.dataset.u; this.b.focus = this.b.focus === id ? null : id; Sfx.play('click'); return; }
    if (!b) return; Sfx.play('click'); const k = b.dataset.b;
    if (k === 'pause') this.paused = !this.paused; if (k === 'speed') { this.speed = +b.dataset.n; this.paused = false; } this.opts();
    if (k === 'skip' && !this.b.over) { this.b.resolve(); this.finish(); }
    if (k === 'flee' && !this.b.over) { if (b.dataset.sure) this.finish(true); else { b.dataset.sure = 1; b.textContent = 'Sure? Quest fails'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Retreat'; } }, 2500); } }
  },
  keys(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ') { e.preventDefault(); if (!e.repeat) { this.paused = !this.paused; this.opts(); } }
    if ('123'.includes(e.key)) { this.speed = [1, 2, 4][e.key - 1]; this.paused = false; this.opts(); }
  },

  frame(dt) {
    const x = this.x, d = this.paused ? 0 : dt * this.speed; this.t += this.paused ? 0 : dt;
    if (this.hold > 0) this.hold -= dt; else if (this.ended) { if ((this.ended -= dt) <= 0) return this.finish(); }
    else { this.acc += d; while (this.acc >= STEP && !this.b.over) { this.acc -= STEP; const ev = this.b.step(); this.track(0); this.play(ev); } }
    this.track(dt * Math.max(1, this.speed));
    if ((this.beat -= dt) <= 0) { this.beat = .08; this.cards(); } this.plates();
    this.shake *= Math.pow(.02, dt); const sh = this.shake > .4 ? Math.round((Math.random() - .5) * this.shake) : 0;
    x.setTransform(this.k, 0, 0, this.k, 0, 0); x.imageSmoothingEnabled = false; if (this.oy) { x.drawImage(this.bg, 0, 0, BW, 1, 0, 0, BW, this.oy); x.drawImage(this.bg, 3, SCENE - 1, 1, 1, 0, this.oy + SCENE - 1, BW, BH); } x.translate(0, this.oy); x.drawImage(this.bg, sh, 0); if (sh) x.drawImage(this.bg, sh > 0 ? sh - BW : sh + BW, 0); x.translate(this.off, 0);
    for (const z of this.b.zones) { // danger circles, drawn as chunky pixel ellipses
      const Z = Math.round(z.x * FIELD / 420), c = TYPE_COL[z.s.type] || TYPE_COL.blunt, q = z.pool ? 1 : 1 - z.t / z.total, ry = z.r / 1.5, blink = !z.pool && z.t < .4 && Math.floor(this.t * 14) % 2;
      const disc = (k, col, al) => { x.globalAlpha = al; x.fillStyle = col; for (let i = -Math.floor(ry * k); i <= ry * k; i += 2) { const w = Math.round(z.r * k * Math.sqrt(Math.max(0, 1 - (i / (ry * k)) ** 2))); x.fillRect(Z - w, Math.round(z.y) + i, w * 2, 2); } };
      if (z.pool) { disc(1, c[1], .34 * Math.min(1, z.t)); for (let i = 0; i < 12; i++) { const a = i * 2.4, w = ((this.t * .7 + i * .37) % 1), k = Math.sqrt((i + .5) / 12); x.globalAlpha = (1 - w) * Math.min(1, z.t); x.fillStyle = c[i % 2]; x.fillRect(Math.round(Z + Math.cos(a) * z.r * k), Math.round(z.y + Math.sin(a) * ry * k - w * 12), 2, 3); } }
      else { disc(1, '#d1261c', blink ? .6 : .3); disc(Math.max(.05, q), '#ff5a3c', .42); x.globalAlpha = .95; x.fillStyle = blink ? '#fff' : '#ff6a4a'; for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; x.fillRect(Math.round(Z + Math.cos(a) * z.r) - 1, Math.round(z.y + Math.sin(a) * ry) - 1, 2, 2); } }
      x.globalAlpha = 1;
    }
    const shadow = (X, Y, w, al) => { x.globalAlpha = .32 * al; x.fillStyle = '#100818'; for (let i = -3; i <= 3; i++) { const q = Math.round(w * Math.sqrt(1 - i * i / 12)); x.fillRect(X - q, Y + i, q * 2, 1); } x.globalAlpha = 1; };
    for (const g of this.ghosts) { g.al -= d * 2; if (g.al <= 0) continue; x.globalAlpha = g.al; x.save(); x.translate(Math.round(g.x), Math.round(g.y)); if (g.flip) x.scale(-1, 1); x.drawImage(g.sp, -Math.round(g.sp.width / 2), -g.sp.height + 1); x.restore(); x.globalAlpha = 1; } this.ghosts = this.ghosts.filter(g => g.al > 0);
    for (const u of [...this.b.units].sort((a, b) => a.y - b.y)) {
      const v = this.v.get(u.uid); if (!v || u.st.swallow || (u.hp <= 0 && (u.side || u.minion))) continue; const down = u.hp <= 0, win = this.b.over === 'win' && !down && !u.side;
      const pose = down ? 'idle' : v.pose > 0 ? 'atk' : u.moving && this.hold <= 0 ? 'walk' : 'idle', f = down ? 0 : pose === 'walk' ? Math.floor(this.t * 9 * Math.min(2, this.speed) + u.uid) % 4 : Math.floor(this.t * 2.4 + u.uid * .37) % 2;
      const sp = u.isHero ? this.img(u, pose === 'atk' ? 0 : f, pose) : this.img(u, u.moving ? Math.floor(this.t * 8 + u.uid) % 2 : f), key = (u.isHero ? 'h' + u.hid + u.side + pose : u.key) + f;
      const hop = win ? Math.abs(Math.sin(this.t * 6 + u.uid)) * 8 : u.charging ? Math.abs(Math.sin(this.t * 14)) * 2 : 0, X = Math.round(v.x + v.lx + v.hitx + sh), Y = Math.round(v.y + v.ly - hop - v.up), ay = -sp.height + (u.isHero ? 2 : 1), ax = -Math.round(sp.width / 2);
      shadow(X, Math.round(v.y), Math.round(Math.min(sp.width, 80) * .36), 1);
      if (u.cast && u.maxMana && u.cast.id !== u.basic) { const c = TYPE_COL[SKILLS[u.cast.id].type] || TYPE_COL.buff; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + this.t * 5; x.fillStyle = c[i % 2]; x.fillRect(Math.round(X + Math.cos(a) * 15), Math.round(v.y + Math.sin(a) * 5), 2, 2); } }
      x.save(); x.translate(X, Y); if (u.isHero ? v.face < 0 : v.face > 0) x.scale(-1, 1);
      if (down) { x.translate(0, -8); x.rotate(-Math.PI / 2); x.globalAlpha = .7; x.drawImage(sp, -14, -18); }
      else { x.drawImage(v.fl > 0 ? flash(sp, key) : sp, ax, ay); if (u.broken || u.st.stun) { x.globalAlpha = .4; x.drawImage(flash(sp, key, '#4a3a80'), ax, ay); } else if (u.enraged) { x.globalAlpha = .16 + Math.sin(this.t * 8) * .08; x.drawImage(flash(sp, key, '#ff3020'), ax, ay); } }
      x.restore(); x.globalAlpha = 1;
      if ((u.broken || u.st.stun) && !down) for (let i = 0; i < 3; i++) { const a = this.t * 4 + i * 2.1; x.fillStyle = '#ffd84a'; x.fillRect(X + Math.round(Math.cos(a) * 12), Y + ay + 4 + Math.round(Math.sin(a) * 3), 3, 3); }
      if (u.st.shield && !down) { const q = Math.max(1, sp.height / 36); x.strokeStyle = '#8fd0ff'; x.globalAlpha = .55; x.lineWidth = 1; x.beginPath(); x.ellipse(X, Y - 15 * q, 18 * q, 20 * q, 0, 0, 6.3); x.stroke(); x.globalAlpha = 1; }
    }
    for (const s of this.shots) { s.t += d; if (s.t < 0 || !s.a || !s.b) continue; const q = clamp(s.t / s.d, 0, 1), c = TYPE_COL[s.type] || TYPE_COL.slash, dx = s.b.x - s.a.x, dy = s.b.y - (s.b.up || 0) - s.a.y, n = Math.hypot(dx, dy) || 1, sharp = s.type === 'pierce' || s.type === 'slash';
      for (let i = 0; i < (sharp ? 9 : 6); i++) { const g = q * n - i * (sharp ? 1.3 : 3); if (g < 0) continue; const z = sharp ? 1 : Math.max(1, 4 - i * .6); x.fillStyle = i < 2 ? c[0] : c[1]; x.fillRect(Math.round(s.a.x + dx / n * g - z / 2), Math.round(s.a.y - s.h + dy / n * g - Math.sin(q * 3.14) * (s.h ? 7 : 0) - z / 2), Math.ceil(z), Math.ceil(z)); } }
    this.shots = this.shots.filter(s => s.t < s.d);
    for (const p of this.fx) { p.l -= d; if (p.cut) { const q = 1 - p.l / p.m; x.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const a = i / 15; if (a > q * 1.6 || a < q * 1.6 - .9) continue; if (p.cut === 'slash') x.fillRect(Math.round(p.x + p.dir * (16 - a * 30)), Math.round(p.y - 16 + a * 30 - Math.sin(a * 3.1) * 8), 3, 3); else if (p.cut === 'pierce') x.fillRect(Math.round(p.x + p.dir * (22 - a * 42)), Math.round(p.y), 4, 2); else { const g = a * 6.28; x.fillRect(Math.round(p.x + Math.cos(g) * (5 + q * 13)), Math.round(p.y + Math.sin(g) * (5 + q * 13)), 2, 2); } } continue; }
      p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; x.globalAlpha = clamp(p.l * 4, 0, 1); x.fillStyle = p.c; x.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); } x.globalAlpha = 1; this.fx = this.fx.filter(p => p.l > 0);
  },
  /* Smooth the rules' positions into what is drawn */
  track(dt) {
    for (const u of this.b.units) {
      const X = this.X(u); let v = this.v.get(u.uid); if (!v) { v = { x: X, y: u.y, fl: 0, hitx: 0, lx: 0, ly: 0, pose: 0, up: 0, face: u.side ? -1 : 1 }; this.v.set(u.uid, v); }
      if (!dt) continue; const k = v.snap ? 1 : Math.min(1, dt * 14); v.snap = 0; v.x += (X - v.x) * k; v.y += (u.y - v.y) * k; v.up += ((u.flying ? 44 + Math.sin(this.t * 3) * 4 : 0) - v.up) * Math.min(1, dt * 4); v.fl -= dt; v.pose -= dt; const q = Math.pow(.0005, dt); v.hitx *= q; v.lx *= q; v.ly *= q;
      const t = this.b.rest > 0 || !u.tgt || u.tgt.hp <= 0 ? null : u.tgt, w = t ? t.x - u.x : u.side ? -1 : 1; if (Math.abs(w) > 3 || !t) v.face = Math.sign(w);
    }
  },
};
