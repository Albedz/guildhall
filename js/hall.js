'use strict';
/* The cutaway guildhall: rooms, weather, and everyone walking about in it. */
const HW = 432, HH = 274, RX = 46, RY = 74, RW = 114, RH = 58, ROOM_W = 110, ROOM_H = 54;
const roomPos = id => { for (let r = 0; r < 3; r++) { const c = ROOM_GRID[r].indexOf(id); if (c >= 0) return { x: RX + c * RW, y: RY + r * RH }; } };
const SKIES = [[0, '#0f1838', '#26335c'], [5, '#1c2a52', '#5a4a78'], [6.5, '#5f7fb0', '#f0b088'], [8.5, '#79c0dc', '#dcefd8'], [16, '#74b8da', '#e6edc8'], [18.5, '#5a6aa8', '#f59a5c'], [20.5, '#222a58', '#7a4a70'], [22, '#0f1838', '#26335c'], [24, '#0f1838', '#26335c']];
function skyAt(h) { let i = 0; while (i < SKIES.length - 2 && SKIES[i + 1][0] <= h) i++; const a = SKIES[i], b = SKIES[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
const WALLS = { library: ['#6a3f4a', '#7c4c55'], beacon: ['#4a4a6c', '#57587e'], infirmary: ['#a9c8bd', '#b8d6ca'], barracks: ['#4f6a7c', '#5b788b'], desk: ['#a8523c', '#b95f46'], yard: ['#b99a62', '#c7a970'], tavern: ['#8a5a30', '#9a683a'], market: ['#4f7f5a', '#5c8f67'], forge: ['#4a4048', '#564b54'] };

function drawRoom(id, l) { return memo(`r${id}${l}`, () => {
  const p = new Pix(ROOM_W, ROOM_H), W = ROOM_W, F = 49, R = seedRnd(id.length * 977 + 5);
  if (!l) { p.r(0, 0, W, ROOM_H, '#2c2a36'); for (let i = 0; i < 26; i++) p.r(R() * W, R() * F, 5, 1, '#37343f'); p.r(0, F, W, 5, '#3d3638').r(12, F - 12, 13, 12, '#4d4038').r(12, F - 7, 13, 1, '#362d2a').r(22, F - 9, 11, 9, '#584a3e').l(0, 14, 16, 0, 1, '#4a4854').l(0, 7, 8, 0, 1, '#4a4854').l(2, 0, 8, 8, 1, '#4a4854').r(80, F - 22, 3, 22, '#4d4038').r(92, F - 22, 3, 22, '#4d4038'); for (let i = 0; i < 4; i++) p.r(80, F - 19 + i * 5, 14, 1, '#4d4038'); return p.c; }
  const [a, b] = WALLS[id], wood = '#8f6238', wd = '#6b4526';
  p.r(0, 0, W, ROOM_H, a); for (let x = 0; x < W; x += 10) p.r(x, 0, 5, F, b); p.r(0, F - 9, W, 9, dark(a, .18)).r(0, F - 9, W, 1, light(a, .2)).r(0, 0, W, 3, dark(a, .35));
  p.r(0, F, W, 5, id === 'yard' ? '#d8b878' : id === 'forge' ? '#6a6670' : id === 'infirmary' ? '#d9d3bd' : '#a87848'); for (let x = 4; x < W; x += 14) p.r(x, F + 1, 9, 1, id === 'yard' ? '#c2a062' : id === 'forge' ? '#55525c' : id === 'infirmary' ? '#bfb89f' : '#8a5f38');
  const win = x => p.r(x, 8, 14, 18, '#5b3d24').r(x + 2, 10, 10, 14, '#a9dce6').r(x + 6, 10, 1, 14, '#5b3d24').r(x + 2, 16, 10, 1, '#5b3d24').r(x + 3, 11, 2, 4, '#e8fbff');
  const lamp = x => p.r(x, 3, 1, 5, '#22182c').r(x - 3, 8, 7, 5, '#ffe28a').r(x - 4, 7, 9, 1, '#5b3d24').r(x - 1, 9, 3, 3, '#fff8dc');
  const bottle = (x, y, c) => p.r(x, y, 3, 5, c).r(x + 1, y - 2, 1, 2, c).r(x, y, 1, 3, light(c, .5)), CC = ['#6fbf4a', '#d9402f', '#5fb0e0', '#f7c843', '#a868d8'];
  if (id === 'tavern') {
    p.r(70, 10, 36, 2, wd).r(70, 20, 36, 2, wd); for (let i = 0; i < 4 + l; i++) bottle(71 + (i % 8) * 4.4, 5 + (i > 7 ? 10 : 0), CC[i % 5]); for (let i = 0; i < 6; i++) p.r(72 + i * 6, 16, 4, 4, '#e8dcc0').r(76 + i * 6, 17, 1, 2, '#e8dcc0');
    p.r(64, F - 17, 34, 17, wood).r(62, F - 19, 38, 3, '#b07d48').r(68, F - 13, 8, 10, wd).r(80, F - 13, 8, 10, wd).r(100, F - 14, 10, 14, '#7a5232').r(100, F - 12, 10, 1, '#c3ced8').r(100, F - 4, 10, 1, '#c3ced8').r(66, F - 23, 3, 4, '#f7c843').r(66, F - 24, 3, 1, '#fff');
    p.r(2, 18, 20, F - 18, '#8a8580').r(0, 16, 24, 3, '#a8a29a').r(6, 28, 12, F - 28, '#2a1e22').r(7, F - 3, 10, 2, wd); for (let i = 0; i < 9; i++) p.r(3 + (i * 7) % 17, 20 + (i * 5) % 8, 4, 1, '#6f6a68');
    for (let i = 0; i < Math.min(3, 1 + Math.ceil(l / 2)); i++) { const x = 25 + i * 13; p.r(x, F - 9, 10, 2, '#b07d48').r(x + 4, F - 7, 2, 7, wd).r(x + 2, F - 13, 3, 4, '#f7c843').r(x + 2, F - 13, 3, 1, '#fff'); }
    lamp(46); if (l > 2) lamp(84); if (l > 3) p.r(30, 9, 11, 9, wd).r(31, 10, 9, 7, '#d9402f').r(34, 11, 3, 5, '#f7c843');
  }
  if (id === 'market') {
    win(6); p.r(26, F - 16, 56, 16, wood).r(24, F - 18, 60, 3, '#b07d48').r(28, 18, 2, F - 34, wd).r(78, 18, 2, F - 34, wd); for (let i = 0; i < 8; i++) p.t([[24 + i * 7.5, 8], [31.5 + i * 7.5, 8], [31.5 + i * 7.5, 18], [24 + i * 7.5, 18]], i % 2 ? '#f4ead0' : '#d9402f').e(27.7 + i * 7.5, 18, 3.7, 3, i % 2 ? '#f4ead0' : '#d9402f');
    for (let i = 0; i < 4 + l * 2; i++) { const x = 28 + (i % 11) * 4.6; i % 3 ? p.e(x + 2, F - 20, 2, 2.4, CC[i % 5]) : bottle(x, F - 23, CC[(i * 2) % 5]); } for (let i = 0; i < 3; i++) p.r(31 + i * 17, F - 12, 12, 9, wd).e(37 + i * 17, F - 12, 5, 2.5, ['#e08a3c', '#c9453a', '#8fb84a'][i]);
    for (let i = 0; i < l; i++) p.r(88 + (i % 2) * 10, F - 9 - Math.floor(i / 2) * 9, 9, 9, '#a87848').r(88 + (i % 2) * 10, F - 5 - Math.floor(i / 2) * 9, 9, 1, wd); if (l > 1) lamp(96);
  }
  if (id === 'forge') {
    p.r(4, 10, 30, F - 10, '#76707a').r(2, 8, 34, 4, '#928b96').r(12, 0, 14, 8, '#5f5a64').r(9, 24, 20, F - 24, '#1f161c'); for (let i = 0; i < 12; i++) p.r(5 + (i * 11) % 26, 13 + (i * 3) % 10, 5, 1, '#5f5a64');
    p.r(46, F - 8, 12, 2, '#3a3a46').r(49, F - 6, 6, 4, '#2c2c36').r(46, F - 2, 12, 2, '#3a3a46').r(43, F - 12, 18, 4, '#6f7788').r(43, F - 12, 18, 1, '#b9c4cf').t([[43, F - 12], [43, F - 9], [38, F - 12]], '#6f7788');
    p.r(68, 9, 38, 3, wd).r(68, 24, 38, 2, wd); for (let i = 0; i < 2 + l; i++) { const x = 71 + i * 5; i % 2 ? p.l(x, 12, x, 23, 1, wood).r(x - 1, 12, 4, 5, STEEL) : p.l(x, 13, x, 23, 1.5, STEEL).r(x - 1, 13, 4, 1, GOLD); }
    p.r(70, F - 12, 12, 12, '#7a5232').r(70, F - 10, 12, 1, '#8f9aa6').r(71, F - 13, 10, 2, '#5fa0c0').r(88, F - 7, 18, 7, wood).r(90, F - 10, 6, 3, '#8f7a62').r(98, F - 11, 4, 4, '#7f8d9c'); if (l > 2) p.r(60, 12, 5, 12, '#d9402f').t([[60, 24], [65, 24], [62.5, 28]], '#d9402f');
  }
  if (id === 'barracks') {
    win(48); const n = Math.min(6, l + 1); for (let i = 0; i < n; i++) { const c = i % 3, x = [4, 66, 88][c] - (c === 2 ? 0 : 0), y = F - 8 - Math.floor(i / 3) * 17, w = c === 2 ? 20 : c ? 20 : 34; p.r(x, y + 3, w, 3, wood).r(x, y - 4, 2, 12, wd).r(x + w - 2, y - 1, 2, 9, wd).r(x + 2, y, w - 4, 3, ['#d9402f', '#3f72b8', '#4a8f3c', '#c9863f', '#7a3f8f', '#2f7f6a'][i]).r(x + 2, y - 1, 6, 3, '#fff6e0'); }
    p.r(44, F - 8, 14, 8, '#7a5232').r(44, F - 5, 14, 1, GOLD).r(50, F - 6, 2, 3, GOLD); lamp(32); for (let i = 0; i < 3; i++) p.r(66 + i * 9, 6, 1, 3, wd); p.r(64, 9, 6, 7, '#5b3d24').r(74, 9, 6, 6, '#4a8f3c');
  }
  if (id === 'desk') {
    p.r(5, 7, 34, 24, '#5b3d24').r(7, 9, 30, 20, '#b98a52'); for (let i = 0; i < 3 + l; i++) { const x = 8 + (i % 4) * 7, y = 10 + Math.floor(i / 4) * 10; p.r(x, y, 6, 8, '#fff6dc').r(x + 1, y + 2, 4, 1, '#a89c80').r(x + 1, y + 4, 3, 1, '#a89c80').r(x + 2, y, 2, 1, '#d9402f'); }
    p.r(46, 4, 18, 24, '#d9402f').t([[46, 28], [64, 28], [55, 35]], '#d9402f').r(46, 4, 18, 2, GOLD).r(54, 9, 3, 14, GOLD).r(50, 13, 11, 3, GOLD); win(88);
    p.r(60, F - 15, 38, 3, '#b07d48').r(62, F - 12, 34, 12, wood).r(65, F - 9, 9, 7, wd).r(84, F - 9, 9, 7, wd).r(66, F - 18, 10, 3, '#fff6dc').r(80, F - 21, 4, 6, '#f4ead0').r(81, F - 23, 2, 2, '#ff9a3c').r(88, F - 19, 5, 4, '#d9402f').r(88, F - 18, 5, 1, '#fff'); if (l > 2) p.e(74, 16, 7, 7, '#5fb0e0').e(72, 14, 3, 3, '#6fbf4a').e(77, 18, 2, 3, '#6fbf4a').r(73, 23, 2, 8, GOLD);
  }
  if (id === 'yard') {
    p.r(0, 0, W, 18, '#8fcbd8').r(0, 12, W, 8, '#a9d4b0'); for (let x = 0; x < W; x += 9) p.r(x, 16, 8, F - 16, '#a87848').r(x + 6, 16, 2, F - 16, wood).t([[x, 16], [x + 8, 16], [x + 4, 11]], '#a87848'); p.r(0, 24, W, 2, wd).r(0, 38, W, 2, wd);
    for (let i = 0; i < Math.min(3, 1 + Math.floor(l / 2)); i++) { const x = 18 + i * 30; p.r(x + 4, F - 10, 3, 10, wd).r(x, F - 24, 11, 14, '#d8b060').r(x, F - 18, 11, 1, wd).r(x - 4, F - 22, 19, 3, wd).e(x + 5.5, F - 28, 4.5, 4.5, '#e8c87a').r(x + 3, F - 29, 1, 2, '#22182c').r(x + 7, F - 29, 1, 2, '#22182c'); }
    p.l(94, F, 98, F - 18, 1.5, wd).l(106, F, 100, F - 18, 1.5, wd).e(99, F - 16, 8, 8, '#fff6dc').e(99, F - 16, 6, 6, '#d9402f').e(99, F - 16, 3.5, 3.5, '#fff6dc').e(99, F - 16, 1.5, 1.5, '#d9402f'); if (l > 1) p.l(99, F - 16, 90, F - 19, 1, wd);
  }
  if (id === 'library') {
    for (let s = 0; s < Math.min(3, 1 + Math.ceil(l / 2)); s++) { const x = [4, 78, 34][s]; p.r(x, 6, 28, F - 6, wd).r(x + 2, 8, 24, F - 10, '#3a2620'); for (let y = 0; y < 4; y++) { p.r(x + 2, 17 + y * 10, 24, 2, wood); let q = x + 3; while (q < x + 24) { const w = 1 + Math.floor(R() * 3), h = 5 + Math.floor(R() * 3); if (R() < .5 + l * .1) p.r(q, 17 + y * 10 - h, w, h, pick(['#d9402f', '#3f72b8', '#4a8f3c', '#c9863f', '#a868d8', '#e8dcc0'])); q += w + .5; } } }
    if (l < 3) win(48); p.r(44, F - 12, 26, 3, '#b07d48').r(46, F - 9, 2, 9, wd).r(66, F - 9, 2, 9, wd).r(50, F - 15, 12, 3, '#fff6dc').r(56, F - 15, 1, 3, '#a89c80').r(65, F - 18, 2, 6, '#f4ead0').r(65, F - 20, 2, 2, '#ff9a3c');
  }
  if (id === 'beacon') {
    p.t([[40, 4], [70, 4], [70, 32], [55, 38], [40, 32]], '#2c2c4a').t([[42, 6], [68, 6], [68, 31], [55, 36], [42, 31]], '#f7c843').t([[42, 6], [55, 6], [55, 20], [42, 20]], '#d9402f').t([[55, 20], [68, 20], [68, 31], [55, 36]], '#3f72b8').t([[42, 20], [55, 20], [55, 36], [42, 31]], '#4a8f3c').r(54, 5, 2, 32, '#2c2c4a').r(41, 19, 28, 2, '#2c2c4a');
    p.r(46, F - 6, 18, 6, '#7f8798').r(50, F - 10, 10, 4, '#666d80').t([[44, F - 18], [66, F - 18], [61, F - 10], [49, F - 10]], GOLD); for (let i = 0; i < Math.min(l, 4); i++) { const x = [10, 94, 24, 80][i]; p.r(x, 8, 8, 26, CREST_COLORS[i][0]).t([[x, 34], [x + 8, 34], [x + 4, 39]], CREST_COLORS[i][0]).r(x + 3, 14, 2, 10, CREST_COLORS[i][1]).r(x + 1, 17, 6, 2, CREST_COLORS[i][1]); }
    p.r(4, F - 14, 4, 14, '#7f8798').r(102, F - 14, 4, 14, '#7f8798');
  }
  if (id === 'infirmary') {
    win(46); p.r(68, 7, 38, 22, '#fffbe8').r(70, 9, 34, 18, '#8fb3a8').r(70, 17, 34, 2, '#fffbe8'); for (let i = 0; i < 3 + l * 2; i++) bottle(71 + (i % 7) * 4.8, 12 + (i > 6 ? 10 : 0), CC[(i * 3) % 5]);
    for (let i = 0; i < Math.min(3, 1 + Math.ceil(l / 2)); i++) { const x = [4, 72, 36][i]; p.r(x, F - 7, 32, 3, '#f4f4ea').r(x, F - 13, 2, 13, '#8c98a8').r(x + 30, F - 9, 2, 9, '#8c98a8').r(x + 2, F - 10, 28, 3, '#fff').r(x + 2, F - 11, 8, 3, '#dff0f6').r(x + 14, F - 10, 16, 4, '#7fc0b0'); }
    p.r(10, 8, 20, 18, '#fffbe8').r(17, 10, 6, 14, '#d9402f').r(13, 14, 14, 6, '#d9402f');
  }
  return p.c; }); }

const Hall = {
  folk: new Map(), patrons: [], coins: [], t: 0, built: 0,
  init(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.buf = document.createElement('canvas'); this.buf.width = HW; this.buf.height = HH; this.b = this.buf.getContext('2d'); new ResizeObserver(() => this.size()).observe(cv); this.size(); },
  size() { const k = clamp(Math.ceil(this.cv.clientWidth * devicePixelRatio / HW), 1, 5); this.cv.width = HW * k; this.cv.height = HH * k; this.x.imageSmoothingEnabled = false; },
  coin(id) { const q = roomPos(id); this.coins.push({ x: q.x + 72 + Math.random() * 16, y: q.y + 24, l: 1 }); },
  reset() { this.folk.clear(); this.patrons = []; this.coins = []; },
  goal(h) { // the room a hero would like to be in
    if (h.hurt) return room('infirmary') ? 'infirmary' : 'barracks';
    if (h.job) return h.job;
    if (S.hour < 6 || S.hour >= 23) return 'barracks';
    const open = ['tavern', 'desk', 'barracks', ...['yard', 'library', 'market', 'forge'].filter(room)]; return open[Math.floor(Math.random() * open.length)];
  },
  update(dt, sp) {
    this.t += dt; const d = dt * (sp ? 1 + (sp - 1) * .35 : 0);
    for (const h of S.heroes) {
      let a = this.folk.get(h.id);
      if (h.away) { if (a) this.folk.delete(h.id); continue; }
      if (!a) { const r = this.goal(h); a = { room: r, x: 12 + Math.random() * 80, tx: 50, wait: Math.random() * 3, face: 1, fade: 0 }; this.folk.set(h.id, a); }
      const must = h.hurt || h.job ? this.goal(h) : null;
      if (must && a.room !== must && !a.to) a.to = must;
      if (a.to) { a.fade -= d * 3; if (a.fade <= 0) { a.room = a.to; a.to = null; a.x = a.tx = 10 + Math.random() * 86; } continue; }
      a.fade = Math.min(1, a.fade + d * 3); if (h.hurt) { a.lie = 1; a.x = 18 + (h.id * 31) % 74; continue; } a.lie = 0;
      if (a.wait > 0) { a.wait -= d; a.walk = 0; continue; }
      const v = a.tx - a.x; if (Math.abs(v) < 1) { a.wait = 1.5 + Math.random() * 5; if (!h.job && Math.random() < .3) { const n = this.goal(h); if (n !== a.room) a.to = n; } else a.tx = h.job && h.job !== 'yard' ? 60 + Math.random() * 30 : 10 + Math.random() * 88; }
      else { a.face = Math.sign(v); a.x += a.face * Math.min(Math.abs(v), d * 17); a.walk = (a.walk || 0) + d * 7; }
    }
    for (const id of [...this.folk.keys()]) if (!hero(id)) this.folk.delete(id);
    const want = S.hour < 8 ? 0 : Math.round((S.hour < 16 ? 1 : S.hour < 23 ? 3 : 1) * (.6 + room('tavern') * .35) + (S.boost.tavern ? 2 : 0));
    if (this.patrons.filter(p => !p.out).length < Math.min(want, 7) && Math.random() < d * .9) this.patrons.push({ x: -14, tx: RX + 14 + Math.random() * 74, sit: 5 + Math.random() * 9, look: { skin: randInt(0, 5), hair: randInt(0, 7), style: randInt(0, 3) }, color: ['#8a6a4a', '#5f7a5a', '#6a6a8a', '#a05a4a', '#b08a3a'][Math.floor(Math.random() * 5)], w: 0 });
    for (const p of this.patrons) { const tx = p.out ? -18 : p.tx, v = tx - p.x; if (Math.abs(v) > 1) { p.face = Math.sign(v); p.x += p.face * Math.min(Math.abs(v), d * 26); p.w += d * 7; } else { p.w = 0; if (p.out) p.gone = 1; else if ((p.sit -= d) < 0) p.out = 1; } }
    this.patrons = this.patrons.filter(p => !p.gone);
    for (const c of this.coins) { c.l -= dt * .9; c.y -= dt * 16; } this.coins = this.coins.filter(c => c.l > 0);
  },
  draw() {
    const b = this.b, h = S.hour, t = this.t, [s1, s2] = skyAt(h), night = h < 6 || h > 20 ? 1 : h < 7.5 ? 1 - (h - 6) / 1.5 : h > 18.5 ? (h - 18.5) / 1.5 : 0, GY = RY + 3 * RH;
    const R = (x, y, w, hh, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh)); };
    for (let i = 0; i < 12; i++) R(0, i * 18, HW, 18, mix(s1, s2, i / 11));
    if (night > .3) { const r = seedRnd(77); b.globalAlpha = night; for (let i = 0; i < 70; i++) { const x = r() * HW, y = r() * 130; if (r() > .15 || Math.sin(t * 2 + i) > 0) R(x, y, 1, 1, '#fff8dc'); } b.globalAlpha = 1; }
    const orb = (f, c, rr, cut) => { const x = f * (HW + 40) - 20, y = 66 - Math.sin(f * Math.PI) * 50; b.fillStyle = c; for (let i = -rr; i <= rr; i++) { const w = Math.round(Math.sqrt(rr * rr - i * i)); b.fillRect(Math.round(x - w), Math.round(y + i), w * 2, 1); } if (cut) { b.fillStyle = s1; for (let i = -rr; i <= rr; i++) { const w = Math.round(Math.sqrt(rr * rr - i * i)); b.fillRect(Math.round(x - w + 5), Math.round(y + i - 2), w * 2, 1); } } };
    if (h > 5.5 && h < 20) orb((h - 5.5) / 14.5, h < 8 || h > 17.5 ? '#ffcf7a' : '#fff0a8', 9); else orb(((h + 4) % 24) / 9.5, '#f2ead0', 7, 1);
    const cl = memo('clouds', () => { const p = new Pix(200, 26); for (const [x, y, s] of [[26, 16, 1], [110, 12, 1.4], [170, 18, .8]]) p.e(x, y, 16 * s, 5 * s, '#ffffff').e(x - 6 * s, y - 4 * s, 7 * s, 5 * s, '#ffffff').e(x + 5 * s, y - 5 * s, 8 * s, 6 * s, '#ffffff'); return p.c; });
    b.globalAlpha = .75 - night * .55; for (let i = 0; i < 3; i++) b.drawImage(cl, Math.round((t * 2.2 + i * 220) % 660) - 200, 8 + (i % 2) * 16); b.globalAlpha = 1;
    // hills, town, ground
    const land = memo('land', () => { const p = new Pix(HW, HH), r = seedRnd(41); let pts = [[0, HH]]; for (let x = 0; x <= HW; x += 24) pts.push([x, 168 - Math.sin(x * .02) * 14 - r() * 5]); pts.push([HW, HH]); p.t(pts, '#7fae84'); pts = [[0, HH]]; for (let x = 0; x <= HW; x += 18) pts.push([x, 200 - Math.sin(x * .03 + 2) * 10 - r() * 4]); pts.push([HW, HH]); p.t(pts, '#5a8f5c'); for (const [x, y, s] of [[10, 196, 1], [30, 204, .8], [404, 200, 1.1], [424, 206, .8]]) p.r(x - 6 * s, y, 12 * s, 11 * s, '#e0d2a8').t([[x - 8 * s, y], [x + 8 * s, y], [x, y - 9 * s]], '#b5553c').r(x - 1, y + 4, 3, 3, '#5b3d24'); p.r(0, GY + 4, HW, 60, '#4a7f42').r(0, GY + 4, HW, 2, '#6fa852').r(0, GY + 9, HW, 10, '#b99a68').r(0, GY + 9, HW, 1, '#d8bb84').r(0, GY + 18, HW, 1, '#8f7448'); for (let i = 0; i < 60; i++) p.r(r() * HW, GY + 11 + r() * 6, 3, 1, r() < .5 ? '#a08556' : '#cdb07a'); return p.c; });
    b.drawImage(land, 0, 0);
    const tree = memo('tree', () => { const p = new Pix(44, 70); p.r(19, 40, 6, 30, '#6b4526').r(23, 40, 2, 30, '#4d3220').e(22, 28, 19, 17, '#3c7238').e(17, 22, 14, 12, '#5a9448').e(14, 18, 8, 6, '#7ab45c').e(31, 34, 9, 8, '#2f5f34'); return p.outline('#1f3324').c; });
    b.drawImage(tree, 388, GY - 62); b.drawImage(tree, -12, GY - 64);
    if (night > 0) { b.globalAlpha = night * .5; R(0, 120, HW, HH, '#141a3c'); b.globalAlpha = 1; }
    // house shell
    const top = RY - 4, L = RX - 5, WW = RW * 3 + 6;
    const shell = memo('shell' + S.crest + S.rank, () => { const p = new Pix(HW, HH), rf = ['#b5553c', '#a84a3c', '#4f7a8a', '#b08428', '#3f8f96', '#8a3f70', '#c23f32'][S.rank], rd = dark(rf), m = L + WW / 2;
      p.t([[L - 12, top], [L + 34, top - 36], [L + WW - 34, top - 36], [L + WW + 12, top]], rf); for (let y = 0; y < 9; y++) for (let x = 0; x < 70; x++) { const X = L - 12 + x * 6 + (y % 2) * 3, Y = top - 36 + y * 4, e = (36 - y * 4) * 1.28; if (X > L + 36 - 1 - (y * 4) * 1.28 && X < L + WW - 38 + (y * 4) * 1.28) p.r(X, Y + 3, 4, 1, rd); } p.r(L + 32, top - 38, WW - 64, 3, light(rf)).r(L - 14, top - 2, WW + 28, 4, '#5b3d24');
      p.r(L + 52, top - 52, 14, 24, '#8a8580').r(L + 50, top - 54, 18, 4, '#a8a29a').r(L + 62, top - 50, 4, 20, '#6f6a68');
      p.t([[m - 30, top], [m - 30, top - 26], [m, top - 50], [m + 30, top - 26], [m + 30, top]], '#e8d6a8').t([[m - 36, top - 22], [m, top - 54], [m + 36, top - 22], [m + 32, top - 18], [m, top - 46], [m - 32, top - 18]], rd); p.r(m - 30, top - 10, 60, 3, '#7a5232').r(m - 30, top - 20, 3, 20, '#7a5232').r(m + 27, top - 20, 3, 20, '#7a5232');
      p.r(L, top, WW, 3 * RH + 8, '#5b3d24'); p.r(L, top, 3, 3 * RH + 8, '#7a5232').r(L + WW - 3, top, 3, 3 * RH + 8, '#432c1c'); for (let i = 0; i < 4; i++) p.r(L, RY - 4 + i * RH, WW, 4, '#7a5232').r(L, RY - 4 + i * RH, WW, 1, '#9a6a3c'); return p.outline().c; });
    b.drawImage(shell, 0, 0); b.drawImage(crestCanvas(S.crest), L + WW / 2 - 11, top - 37);
    if (room('beacon')) { const x = L + WW / 2, y = top - 53; R(x - 5, y - 1, 10, 3, '#3a3a46'); for (let i = 0; i < 7; i++) { const f = Math.sin(t * 9 + i * 2) * 1.5; R(x - 4 + i, y - 4 - (3 - Math.abs(i - 3)) * 1.6 + f, 2, 4 + (3 - Math.abs(i - 3)) * 1.5, i % 2 ? '#ffd24a' : '#f5702c'); } }
    b.globalAlpha = .5; for (let i = 0; i < 5; i++) { const q = (t * .25 + i / 5) % 1; b.globalAlpha = .5 * (1 - q); R(L + 56 + Math.sin(q * 5 + i) * 4 + q * 10, top - 56 - q * 18, 4 + q * 5, 4 + q * 4, '#e8e4dc'); } b.globalAlpha = 1;
    // flag
    const fx = L + WW - 26, [fa, fb] = CREST_COLORS[S.crest % 6]; R(fx, top - 60, 2, 30, '#e8dcc0'); for (let i = 0; i < 20; i++) { const w = Math.sin(t * 4 - i * .4) * 1.6 * i / 14; R(fx + 2 + i, top - 59 + w, 1, 11, i % 8 < 4 ? fa : fa); R(fx + 2 + i, top - 55 + w, 1, 3, fb); }
    // rooms
    for (const row of ROOM_GRID) for (const id of row) {
      const q = roomPos(id), l = room(id); b.drawImage(drawRoom(id, l), q.x, q.y);
      if (l && id === 'tavern') for (let i = 0; i < 6; i++) { const f = Math.abs(Math.sin(t * 7 + i * 1.7)) * 5; R(q.x + 8 + i * 1.6, q.y + 44 - f, 2, f + 2, i % 2 ? '#ffd24a' : '#f5702c'); }
      if (l && id === 'forge') for (let i = 0; i < 9; i++) { const f = Math.abs(Math.sin(t * 6 + i * 1.3)) * 8; R(q.x + 10 + i * 2, q.y + 46 - f, 2, f + 3, i % 3 ? '#f58a2c' : '#ffe28a'); }
      if (l && id === 'beacon') for (let i = 0; i < 8; i++) { const f = Math.abs(Math.sin(t * 5 + i * 1.9)) * 7 + 3; R(q.x + 47 + i * 2, q.y + 31 - f, 2, f, i % 2 ? '#ffe28a' : '#d9402f'); }
    }
    // people
    const put = (sp, x, y, face, al = 1) => { b.globalAlpha = al; b.save(); b.translate(Math.round(x), Math.round(y)); if (face < 0) b.scale(-1, 1); b.drawImage(sp, -17, -34); b.restore(); b.globalAlpha = 1; };
    for (const p of this.patrons) put(heroSprite({ cls: 'folk', color: p.color, look: p.look }, p.w ? 'walk' : 'idle', p.w ? Math.floor(p.w) % 4 : Math.floor(t * 1.5 + p.tx) % 2), p.x, p.x > RX - 8 && p.x < RX + 100 ? RY + 2 * RH + 51 : GY + 12 - clamp((p.x - (RX - 30)) / 22, 0, 1) * 12, p.face || 1);
    for (const hr of S.heroes) { const a = this.folk.get(hr.id); if (!a || hr.away) continue; const q = roomPos(a.room), y = q.y + 51;
      if (a.lie) { b.save(); b.globalAlpha = clamp(a.fade, 0, 1); b.translate(Math.round(q.x + a.x), y - 8); b.rotate(-Math.PI / 2); b.drawImage(heroSprite(hr), -18, -18); b.restore(); b.globalAlpha = 1; continue; }
      const train = a.room === 'yard' && hr.job === 'yard' && !a.walk; put(heroSprite(hr, a.walk ? 'walk' : train && Math.sin(t * 5 + hr.id) > .4 ? 'atk' : 'idle', a.walk ? Math.floor(a.walk) % 4 : Math.floor(t * 1.6 + hr.id * .7) % 2), q.x + a.x, y, a.face, clamp(a.fade, 0, 1)); }
    if (S.building) { const q = roomPos(S.building.id); for (let i = 0; i < 4; i++) R(q.x + 4 + i * 33, q.y + 2, 2, 50, '#c99a5c'); for (let i = 0; i < 3; i++) R(q.x + 1, q.y + 12 + i * 15, 108, 2, '#a87848'); const s = Math.floor(t * 4) % 2; b.drawImage(iconCanvas('hammer'), q.x + 48 + s * 4, q.y + 20 + s * 3); }
    for (const c of this.coins) { b.globalAlpha = clamp(c.l * 2, 0, 1); b.drawImage(iconCanvas('gold'), Math.round(c.x), Math.round(c.y)); } b.globalAlpha = 1;
    this.x.imageSmoothingEnabled = false; this.x.drawImage(this.buf, 0, 0, this.cv.width, this.cv.height);
  },
};
