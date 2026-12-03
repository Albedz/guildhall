'use strict';
/* Every picture in the game is drawn here from code, as pixel art. */

const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const toHex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const dark = (c, t = .28) => mix(c, '#1b1030', t);
const light = (c, t = .25) => mix(c, '#fff2c8', t);
const seedRnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;

class Pix { // small pixel canvas; k scales shapes for bosses without making bigger pixels
  constructor(w, h, k = 1) { this.k = k; this.c = document.createElement('canvas'); this.c.width = Math.round(w * k); this.c.height = Math.round(h * k); this.x = this.c.getContext('2d', { willReadFrequently: true }); }
  r(x, y, w, h, c) { const k = this.k; this.x.fillStyle = c; const X = Math.round(x * k), Y = Math.round(y * k); this.x.fillRect(X, Y, Math.max(1, Math.round((x + w) * k) - X), Math.max(1, Math.round((y + h) * k) - Y)); return this; }
  e(cx, cy, rx, ry, c, top) { // filled ellipse; top<1 draws only the upper part
    const k = this.k; cx *= k; cy *= k; rx *= k; ry *= k; this.x.fillStyle = c;
    for (let y = Math.floor(cy - ry); y <= cy + ry * (top ?? 1); y++) { const d = (y + .5 - cy) / ry; if (d * d > 1) continue; const w = rx * Math.sqrt(1 - d * d), a = Math.round(cx - w), b = Math.round(cx + w); if (b > a) this.x.fillRect(a, y, b - a, 1); } return this;
  }
  l(x1, y1, x2, y2, t, c) { const k = this.k, n = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) * k) || 1, s = Math.max(1, Math.round(t * k)); this.x.fillStyle = c; for (let i = 0; i <= n; i++) this.x.fillRect(Math.round((x1 + (x2 - x1) * i / n) * k - (s - 1) / 2), Math.round((y1 + (y2 - y1) * i / n) * k - (s - 1) / 2), s, s); return this; }
  t(pts, c) { // filled polygon by scanline, no smoothing
    const k = this.k, q = pts.map(([a, b]) => [a * k, b * k]), ys = q.map(p => p[1]); this.x.fillStyle = c;
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) { const xs = []; for (let i = 0; i < q.length; i++) { const [ax, ay] = q[i], [bx, by] = q[(i + 1) % q.length], Y = y + .5; if ((ay <= Y) !== (by <= Y)) xs.push(ax + (Y - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) this.x.fillRect(a, y, b - a, 1); } } return this;
  }
  erase(x, y, w, h) { const k = this.k; this.x.clearRect(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)); return this; }
  outline(c = '#1b1426') {
    const { width: w, height: h } = this.c, d = this.x.getImageData(0, 0, w, h), a = d.data, o = new Uint8ClampedArray(a), [R, G, B] = hex(c), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 120;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) { const i = (y * w + x) * 4; o[i] = R; o[i + 1] = G; o[i + 2] = B; o[i + 3] = 255; }
    d.data.set(o); this.x.putImageData(d, 0, 0); return this;
  }
}

const SKIN = ['#f6d2b0', '#eab98f', '#d39a6a', '#b0764a', '#85542f', '#5f3a22'];
const HAIR = ['#2d2230', '#5a3620', '#8e5426', '#c9862f', '#e8c766', '#b5452a', '#cfcfd4', '#4a5f7a'];
const STEEL = '#b9c4cf', WOOD = '#7d5230', GOLD = '#f2b632';

/* Hero on a 36x36 canvas, feet at y=33, facing right. pose: idle|walk|atk, f: frame */
function drawHero(o, pose = 'idle', f = 0) {
  const p = new Pix(36, 36), c = CLASSES[o.cls], promo = o.promo && c.promos[o.promo].color, main = !c ? o.color : promo ? mix(c.color, promo, .5) : c.color, trim = promo || (c ? light(main, .45) : dark(main)), md = dark(main), sk = SKIN[o.look.skin], sd = dark(sk, .22), hr = HAIR[o.look.hair], hd = dark(hr);
  const b = pose === 'idle' ? f % 2 : pose === 'walk' ? f % 2 : 0, y = b, cls = o.cls, lean = pose === 'atk' ? 2 : 0;
  // cape or long robe behind
  if (promo) p.t([[11, 19 + y], [17, 19 + y], [15, 32], [8 - lean, 32]], dark(promo, .12));
  // legs
  const st = pose === 'walk' ? [[0, 0], [3, -1], [0, 0], [-3, -1]][f % 4] : pose === 'atk' ? [3, 0] : [0, 0], robe = ['mage', 'cleric', 'warlock', 'druid'].includes(cls), boot = cls === 'knight' || cls === 'lancer' ? '#8c98a8' : cls === 'ranger' ? '#5b3d24' : '#3d2d35', leg = robe ? md : cls === 'knight' ? STEEL : cls === 'monk' ? '#f4ead0' : dark(main, .45);
  p.r(12 - st[0], 28, 4, 3, leg).r(12 - st[0], 31 + (st[0] < 0 ? st[1] : 0), 5, 2, boot);
  p.r(18 + st[0] * .7, 28, 4, 3, leg).r(18 + st[0] * .7, 31 + (st[0] > 0 ? st[1] : 0), 5, 2, boot);
  // back arm
  p.r(10 + lean, 21 + y, 3, 6, dark(md, .2));
  // torso
  if (robe) { p.t([[12 + lean, 19 + y], [22 + lean, 19 + y], [24, 31], [10, 31]], main).t([[12 + lean, 19 + y], [15 + lean, 19 + y], [14, 31], [10, 31]], md).r(17 + lean * .5, 21 + y, 2, 10 - y, trim).r(10, 30, 14, 1, trim); }
  else { p.r(12 + lean, 19 + y, 11, 10 - y, main).r(12 + lean, 19 + y, 3, 10 - y, md).r(12 + lean, 26 + y, 11, 2, dark(main, .5)).r(18 + lean, 26 + y, 2, 2, GOLD); }
  if (cls === 'knight') p.r(12 + lean, 19 + y, 11, 3, STEEL).r(15 + lean, 22 + y, 5, 4, trim).r(11 + lean, 19 + y, 4, 3, light(STEEL)).r(21 + lean, 19 + y, 4, 3, light(STEEL));
  if (cls === 'berserker') p.r(14 + lean, 19 + y, 7, 5, sk).r(14 + lean, 19 + y, 2, 5, sd).t([[10 + lean, 18 + y], [15 + lean, 18 + y], [13 + lean, 22 + y], [9 + lean, 22 + y]], '#8f7a62').r(20 + lean, 18 + y, 5, 3, '#8f7a62');
  if (cls === 'ranger') p.l(13 + lean, 19 + y, 22 + lean, 26 + y, 1, WOOD).r(8 + lean, 17 + y, 3, 9, WOOD).r(8 + lean, 14 + y, 1, 3, '#f3e7c8').r(10 + lean, 14 + y, 1, 3, '#d9402f');
  if (cls === 'rogue') p.r(13 + lean, 18 + y, 10, 3, trim).l(14 + lean, 22 + y, 21 + lean, 25 + y, 1, GOLD);
  if (cls === 'lancer') p.r(12 + lean, 19 + y, 11, 4, STEEL).r(14 + lean, 20 + y, 7, 1, light(STEEL)).r(10 + lean, 18 + y, 5, 4, main).r(10 + lean, 18 + y, 5, 1, trim).r(21 + lean, 19 + y, 4, 3, main);
  if (cls === 'monk') p.t([[14 + lean, 19 + y], [21 + lean, 19 + y], [17 + lean, 25 + y]], sk).l(21 + lean, 19 + y, 14 + lean, 26 + y, 1, trim).r(12 + lean, 25 + y, 11, 3, promo || '#7a2f2a').r(13 + lean, 28, 2, 4, promo || '#7a2f2a');
  if (cls === 'tinker') p.r(14 + lean, 20 + y, 8, 8 - y, '#5b4030').r(15 + lean, 21 + y, 2, 2, GOLD).r(19 + lean, 21 + y, 2, 2, GOLD).l(12 + lean, 19 + y, 22 + lean, 25 + y, 1, GOLD).r(7 + lean, 18 + y, 5, 9, '#6a4a34').r(7 + lean, 20 + y, 5, 1, GOLD).r(8 + lean, 15 + y, 2, 3, STEEL);
  if (cls === 'druid') p.r(12 + lean, 18 + y, 10, 3, '#5f7f34').r(11 + lean, 20 + y, 3, 2, '#86a848').r(16 + lean, 20 + y, 3, 2, '#86a848').r(20 + lean, 20 + y, 3, 2, '#86a848');
  if (cls === 'bard') p.r(17 + lean, 19 + y, 2, 7, GOLD).r(13 + lean, 18 + y, 10, 2, '#fff3dc');
  if (!c) p.r(15 + lean, 20 + y, 5, 8 - y, light(main, .5));
  // head
  const hx = 11 + lean, hy = 7 + y;
  p.r(hx + 1, hy, 11, 12, sk).r(hx, hy + 2, 13, 8, sk).r(hx, hy + 8, 12, 2, sd).r(hx + 1, hy + 10, 10, 1, sd);
  p.r(hx + 6, hy + 5, 2, 3, '#22182c').r(hx + 10, hy + 5, 2, 3, '#22182c').r(hx + 6, hy + 5, 1, 1, '#fff').r(hx + 10, hy + 5, 1, 1, '#fff').r(hx + 8, hy + 9, 2, 1, dark(sd, .2)).r(hx + 5, hy + 8, 1, 1, '#e58a78').r(hx + 12, hy + 8, 1, 1, '#e58a78');
  // hair
  const s = o.look.style;
  if (cls === 'monk') { p.r(hx + 1, hy - 1, 10, 1, sk).r(hx - 1, hy + 4, 2, 3, sd).r(hx + 3, hy - 1, 4, 1, light(sk, .4)); if (s === 1) p.r(hx + 1, hy - 4, 4, 4, hr).r(hx - 2, hy - 3, 3, 8, hr); if (s === 3) p.r(hx + 6, hy + 10, 6, 5, hr).r(hx + 8, hy + 15, 3, 2, hd); }
  else p.r(hx, hy - 1, 12, 4, hr).r(hx + 1, hy - 2, 10, 1, hr).r(hx - 1, hy + 1, 4, 6, hr).r(hx - 1, hy + 4, 2, 3, hd).r(hx + 3, hy - 2, 5, 1, light(hr));
  if (cls === 'monk') { /* shaved */ }
  else if (s === 1) p.r(hx - 2, hy + 3, 4, 10, hr).r(hx - 2, hy + 8, 2, 5, hd);
  if (s === 2 && cls !== 'monk') p.r(hx + 4, hy + 3, 3, 1, hr).r(hx + 9, hy + 2, 4, 2, hr).e(hx - 1, hy + 1, 3, 3, hr).r(hx - 3, hy + 3, 2, 2, hd);
  if (s === 3 && cls !== 'monk') p.r(hx + 2, hy - 4, 3, 3, hr).r(hx + 6, hy - 5, 3, 4, hr).r(hx - 1, hy - 2, 3, 3, hr).r(hx + 10, hy - 3, 2, 3, hr);
  // headgear
  if (cls === 'knight') { p.r(hx - 1, hy - 2, 14, 5, STEEL).r(hx, hy - 3, 11, 1, light(STEEL)).r(hx - 1, hy + 2, 5, 8, STEEL).r(hx - 1, hy + 2, 2, 8, dark(STEEL)).r(hx + 4, hy + 2, 9, 1, dark(STEEL)).r(hx + 8, hy + 2, 1, 5, STEEL).t([[hx + 3, hy - 3], [hx + 8, hy - 3], [hx + 1, hy - 7], [hx - 4, hy - 5], [hx - 3, hy]], promo || '#d9402f'); }
  if (cls === 'berserker') { p.r(hx + 5, hy + 3, 7, 1, '#d9402f').r(hx - 1, hy - 1, 13, 2, '#8f7a62').t([[hx - 1, hy], [hx + 2, hy - 1], [hx - 1, hy - 7], [hx - 4, hy - 6]], '#f0e6cc').t([[hx + 9, hy - 1], [hx + 12, hy], [hx + 15, hy - 6], [hx + 12, hy - 7]], '#f0e6cc'); if (s !== 1) p.r(hx + 5, hy + 10, 8, 3, hr).r(hx + 7, hy + 13, 4, 1, hd); }
  if (cls === 'ranger') p.t([[hx - 2, hy + 11], [hx - 2, hy], [hx + 2, hy - 4], [hx + 9, hy - 3], [hx + 13, hy + 2], [hx + 4, hy + 2], [hx + 3, hy + 11]], main).t([[hx - 2, hy + 11], [hx - 2, hy + 1], [hx, hy], [hx, hy + 11]], md).r(hx + 4, hy + 1, 9, 1, trim);
  if (cls === 'rogue') p.t([[hx - 2, hy + 11], [hx - 2, hy], [hx + 3, hy - 3], [hx + 9, hy - 3], [hx + 13, hy + 1], [hx + 13, hy + 3], [hx + 3, hy + 3], [hx + 2, hy + 11]], md).r(hx + 3, hy + 8, 10, 4, trim).r(hx - 4, hy + 9, 4, 2, trim);
  if (cls === 'mage') p.r(hx - 4, hy, 20, 2, main).r(hx - 4, hy + 1, 20, 1, md).t([[hx - 1, hy], [hx + 12, hy], [hx + 7, hy - 5], [hx + 3, hy - 9], [hx - 1, hy - 7], [hx + 1, hy - 4]], main).t([[hx - 1, hy], [hx + 2, hy], [hx + 3, hy - 4], [hx + 1, hy - 4]], md).r(hx, hy - 2, 11, 1, trim).r(hx + 6, hy - 3, 2, 2, GOLD);
  if (cls === 'cleric') p.t([[hx - 2, hy + 12], [hx - 2, hy], [hx + 1, hy - 3], [hx + 10, hy - 3], [hx + 13, hy + 1], [hx + 4, hy + 1], [hx + 2, hy + 12]], main).r(hx - 2, hy + 1, 2, 11, dark(main, .18)).r(hx + 2, hy - 1, 11, 2, promo || '#4f9ac0').r(hx + 7, hy - 2, 2, 4, GOLD);
  if (cls === 'bard') p.t([[hx - 3, hy + 1], [hx - 1, hy - 4], [hx + 8, hy - 4], [hx + 14, hy + 1]], main).r(hx - 3, hy, 17, 1, md).l(hx + 1, hy - 4, hx - 5, hy - 7, 2, promo || '#f6e7a0').r(hx - 6, hy - 7, 3, 1, '#fff');
  if (cls === 'warlock') p.t([[hx - 2, hy + 12], [hx - 2, hy - 1], [hx + 3, hy - 4], [hx + 9, hy - 4], [hx + 14, hy + 1], [hx + 13, hy + 3], [hx + 4, hy + 2], [hx + 2, hy + 12]], main).r(hx - 2, hy, 2, 12, md).r(hx + 4, hy + 1, 9, 1, trim).r(hx + 6, hy + 5, 2, 3, '#f25a3c').r(hx + 10, hy + 5, 2, 3, '#f25a3c').t([[hx + 1, hy - 3], [hx + 4, hy - 4], [hx + 1, hy - 8]], '#d8ccb0').t([[hx + 8, hy - 4], [hx + 11, hy - 2], [hx + 13, hy - 7]], '#d8ccb0');
  if (cls === 'lancer') p.t([[hx - 2, hy + 4], [hx - 2, hy - 1], [hx + 2, hy - 4], [hx + 9, hy - 4], [hx + 13, hy], [hx + 13, hy + 3]], main).r(hx - 2, hy + 2, 4, 7, md).r(hx + 2, hy + 2, 11, 1, STEEL).t([[hx + 9, hy - 3], [hx + 17, hy - 5], [hx + 12, hy + 1]], STEEL).t([[hx + 2, hy - 3], [hx - 5, hy - 9], [hx - 2, hy + 1]], trim).t([[hx + 6, hy - 4], [hx + 1, hy - 10], [hx + 2, hy - 2]], md);
  if (cls === 'monk') p.r(hx - 1, hy + 2, 14, 2, promo || '#7a2f2a').l(hx - 2, hy + 3, hx - 6, hy + 7, 1, promo || '#7a2f2a').l(hx - 2, hy + 3, hx - 5, hy + 10, 1, promo || '#7a2f2a');
  if (cls === 'tinker') p.t([[hx - 2, hy + 5], [hx - 2, hy], [hx + 2, hy - 3], [hx + 9, hy - 3], [hx + 12, hy + 1]], main).r(hx - 2, hy + 4, 3, 5, md).r(hx - 1, hy + 1, 14, 2, '#3a2c28').r(hx + 3, hy - 1, 5, 5, GOLD).r(hx + 4, hy, 3, 3, '#8fe0f0').r(hx + 9, hy - 1, 4, 5, GOLD).r(hx + 10, hy, 2, 3, '#8fe0f0').r(hx + 4, hy, 1, 1, '#fff').r(hx + 10, hy, 1, 1, '#fff');
  if (cls === 'druid') p.r(hx - 1, hy, 14, 2, '#4f7a2f').r(hx, hy - 1, 3, 2, '#8fb84a').r(hx + 5, hy - 2, 3, 3, '#8fb84a').r(hx + 10, hy - 1, 3, 2, '#8fb84a').l(hx + 1, hy - 1, hx - 4, hy - 9, 1, '#b08a5a').l(hx - 2, hy - 5, hx - 6, hy - 6, 1, '#b08a5a').l(hx + 10, hy - 2, hx + 14, hy - 9, 1, '#b08a5a').l(hx + 12, hy - 5, hx + 16, hy - 6, 1, '#b08a5a').r(hx + 5, hy - 1, 2, 1, trim);
  if (cls === 'mage' || cls === 'cleric') { if (s === 1 && cls === 'mage') p.r(hx + 5, hy + 10, 7, 5, '#e6e0d6').r(hx + 7, hy + 15, 3, 2, '#cfc6ba'); }
  // front hand and weapon
  const at = pose === 'atk', ax = at ? 26 : 22 + lean, ay = 22 + y - (at ? 1 : 0);
  const blade = (x1, y1, x2, y2, t, col) => p.l(x1, y1, x2, y2, t, col);
  if (cls === 'knight') { at ? (blade(27, 22, 35, 19, 2, light(STEEL)), p.l(27, 20, 27, 24, 1, GOLD)) : (blade(25, 21 + y, 29, 9 + y, 2, light(STEEL)), p.l(22, 20 + y, 28, 22 + y, 1, GOLD)); p.e(12 + lean, 25 + y, 5, 6, trim).e(12 + lean, 25 + y, 4, 5, main).r(11 + lean, 21 + y, 2, 9, trim).r(8 + lean, 24 + y, 8, 2, trim); }
  if (cls === 'berserker') at ? p.l(22, 24, 34, 18, 2, WOOD).t([[29, 14], [35, 13], [35, 23], [31, 20]], STEEL) : p.l(24, 29 + y, 28, 8 + y, 2, WOOD).t([[28, 6 + y], [34, 5 + y], [34, 15 + y], [28, 12 + y]], STEEL).r(33, 5 + y, 1, 10, '#fff');
  if (cls === 'ranger') { const bx = at ? 29 : 25; p.l(bx, 12 + y, bx + 3, 17 + y, 2, WOOD).l(bx + 3, 17 + y, bx + 3, 24 + y, 2, WOOD).l(bx + 3, 24 + y, bx, 29 + y, 2, WOOD).l(bx, 12 + y, at ? bx - 5 : bx, 21 + y, 1, '#f3e7c8').l(at ? bx - 5 : bx, 21 + y, bx, 29 + y, 1, '#f3e7c8'); if (at) p.l(22, 21, 34, 21, 1, '#f3e7c8'); }
  if (cls === 'rogue') at ? p.l(28, 22, 35, 20, 1, '#fff').l(27, 21, 28, 24, 1, GOLD) : p.l(25, 24 + y, 30, 18 + y, 1, '#fff').l(26, 24 + y, 31, 18 + y, 1, STEEL);
  if (cls === 'mage') p.l(at ? 29 : 26, 31, at ? 31 : 27, 11 + y, 2, WOOD).e(at ? 31.5 : 27.5, 9 + y, 3, 3, promo || '#ff9a3c').r(at ? 31 : 27, 7 + y, 1, 1, '#fff');
  if (cls === 'cleric') p.l(at ? 29 : 26, 31, at ? 30 : 26, 11 + y, 1, GOLD).r(at ? 28 : 24, 10 + y, 6, 2, GOLD).r(at ? 30 : 26, 7 + y, 2, 8, GOLD).r(at ? 30 : 26, 10 + y, 2, 2, '#fff');
  if (cls === 'bard') p.e(23 + lean, 26 + y, 4, 3.5, '#c9863f').e(23 + lean, 26 + y, 1.5, 1.5, '#4a2d1a').l(26 + lean, 24 + y, 32 + lean, 18 + y, 2, WOOD).r(31 + lean, 16 + y, 3, 3, dark(WOOD));
  if (cls === 'warlock') p.r(24 + lean, 20 + y, 7, 8, '#3a2030').r(25 + lean, 21 + y, 5, 6, promo || '#b060d0').r(26 + lean, 22 + y, 3, 3, '#f0e6cc').r(27 + lean, 23 + y, 1, 1, '#22182c');
  if (cls === 'lancer') at ? p.l(14, 25, 33, 20, 1, WOOD).t([[30, 18], [36, 19], [31, 23]], light(STEEL)) : p.l(25 + lean, 32, 29, 5 + y, 1, WOOD).t([[27, 7 + y], [30, -1 + y], [32, 7 + y]], light(STEEL)).r(26, 8 + y, 5, 2, promo || '#d9402f');
  if (cls === 'monk') { const w = promo || '#f4ead0'; at ? p.r(24, 20, 7, 3, sk).r(27, 19, 3, 5, w).r(30, 19, 5, 5, sk).r(34, 20, 1, 3, sd) : p.r(23 + lean, 18 + y, 4, 5, w).r(23 + lean, 15 + y, 5, 4, sk).r(9 + lean, 24 + y, 4, 3, w).r(8 + lean, 26 + y, 4, 4, sk); }
  if (cls === 'tinker') { const gx = at ? 25 : 22 + lean; p.r(gx, 22 + y, 11, 2, WOOD).r(gx + 1, 24 + y, 3, 3, dark(WOOD)).r(gx + 8, 18 + y, 2, 10, STEEL).r(gx + 10, 22 + y, 2, 2, light(STEEL)).r(gx + 3, 20 + y, 4, 2, GOLD); if (at) p.r(gx + 11, 21 + y, 2, 4, '#fff3b0'); }
  if (cls === 'druid') p.l(at ? 29 : 26, 31, at ? 31 : 27, 10 + y, 2, '#7a5a34').l(at ? 31 : 27, 11 + y, at ? 35 : 31, 7 + y, 1, '#7a5a34').l(at ? 31 : 27, 12 + y, at ? 27 : 23, 7 + y, 1, '#7a5a34').e(at ? 31.5 : 27.5, 7 + y, 2.5, 2.5, promo || '#b8f07a').r(at ? 34 : 30, 5 + y, 2, 2, '#8fb84a');
  if (cls !== 'monk') p.r(ax - 2, ay, 4, 3, cls === 'knight' || cls === 'lancer' ? STEEL : sk);
  return p.outline().c;
}

/* Enemies face left. f: idle frame 0/1 */
const FOE_ART = {
  turret(p, c, f) { const d = dark(c), y = f; p.l(16, 22, 8, 31, 2, WOOD).l(16, 22, 24, 31, 2, WOOD).l(16, 22, 16, 31, 2, dark(WOOD)).e(17, 18 + y, 7, 6, c).e(19, 20 + y, 5, 4, d).r(1, 15 + y, 13, 4, STEEL).r(1, 18 + y, 13, 1, dark(STEEL)).r(0, 14 + y, 3, 6, dark(STEEL)).r(14, 12 + y, 7, 2, GOLD).r(16, 8 + y, 3, 4, d).r(13, 16 + y, 3, 3, '#ffd84a').e(23, 13 + y, 3, 3, GOLD).e(23, 13 + y, 1, 1, d); },
  egg(p, c, f) { const d = dark(c), y = f * .5; p.l(6, 31, 1, 33, 1, '#fff').l(25, 30, 32, 33, 1, '#fff').l(8, 26, 2, 20, 1, '#fff').e(16, 23 + y, 9, 9 - y, d).e(15, 22 + y, 8, 8 - y, c).e(12, 18 + y, 3, 3, light(c, .6)).r(15, 22 + y, 2, 3, '#8a3040').r(19, 24 + y, 2, 2, '#8a3040').r(13, 27, 2, 2, '#8a3040').e(24, 27, 4, 4, c).e(7, 28, 3.5, 3.5, d); },
  slime(p, c, f, o) { const s = f; p.e(16, 23 + s * .5, 12 + s, 9 - s * .5, dark(c)).e(16, 22 + s, 11 + s, 8.5 - s * .5, c).e(13, 18 + s, 5, 3, light(c, .5)).r(0, 31, 32, 9, '#000').erase(0, 31, 32, 9).r(9, 21 + s, 2, 4, '#22182c').r(16, 21 + s, 2, 4, '#22182c').r(9, 21 + s, 1, 1, '#fff').r(16, 21 + s, 1, 1, '#fff').r(11, 26 + s, 5, 1, '#22182c').e(23, 25, 2, 2, light(c, .25)); if (o.boss) p.r(9, 12 + s, 12, 3, GOLD).t([[9, 12 + s], [9, 7 + s], [12, 11 + s], [15, 6 + s], [18, 11 + s], [21, 7 + s], [21, 12 + s]], GOLD).r(14, 12 + s, 2, 2, '#d9402f').r(10, 12 + s, 1, 1, '#5fc0d8').r(19, 12 + s, 1, 1, '#5fc0d8'); },
  wolf(p, c, f) { const d = dark(c), y = f; p.t([[24, 19 + y], [31, 10 + y], [32, 16 + y], [27, 23 + y]], c).r(10, 17 + y, 17, 8, c).r(10, 22 + y, 17, 3, d).r(9, 24, 3, 7, c).r(14, 24, 3, 7, d).r(22, 24, 3, 7, c).r(26, 23, 2, 8, d).t([[8, 14 + y], [16, 15 + y], [16, 24 + y], [8, 22 + y]], light(c, .2)).r(4, 12 + y, 10, 8, c).r(0, 16 + y, 6, 4, light(c, .35)).r(0, 16 + y, 2, 2, '#22182c').r(1, 20 + y, 5, 1, '#fff').t([[6, 12 + y], [7, 6 + y], [10, 12 + y]], d).t([[10, 12 + y], [12, 6 + y], [14, 12 + y]], c).r(5, 14 + y, 2, 2, '#f2c832'); },
  goblin(p, c, f) { const d = dark(c), y = f; p.r(12, 26, 3, 5, d).r(18, 26, 3, 5, d).r(11, 30, 4, 1, '#4a3424').r(17, 30, 4, 1, '#4a3424').r(11, 19 + y, 11, 8, '#7a5232').r(18, 19 + y, 4, 8, '#5b3b24').r(11, 24 + y, 11, 1, '#c9a24a').e(15, 13 + y, 7.5, 6, c).t([[21, 11 + y], [30, 7 + y], [22, 16 + y]], c).t([[9, 11 + y], [1, 7 + y], [8, 16 + y]], d).r(10, 12 + y, 3, 2, '#ffe25a').r(16, 12 + y, 3, 2, '#ffe25a').r(10, 12 + y, 1, 2, '#22182c').r(16, 12 + y, 1, 2, '#22182c').t([[12, 13 + y], [14, 13 + y], [11, 17 + y]], d).r(11, 17 + y, 7, 1, '#22182c').r(12, 17 + y, 1, 1, '#fff').r(16, 17 + y, 1, 1, '#fff').r(8, 21 + y, 4, 3, c).l(8, 23 + y, 3, 13 + y, 2, STEEL).l(6, 22 + y, 10, 24 + y, 1, WOOD); },
  shroom(p, c, f) { const y = f; p.r(12, 20, 9, 11, '#f0e0c0').r(17, 20, 4, 11, '#d2bb92').r(11, 29, 4, 2, '#d2bb92').r(18, 29, 4, 2, '#b89f78').e(16, 16 + y, 14, 10, dark(c), .25).e(16, 15 + y, 13, 10, c, .2).e(10, 11 + y, 2.5, 2, '#ffe9c8').e(18, 9 + y, 3, 2, '#ffe9c8').e(24, 14 + y, 2, 1.5, '#ffe9c8').r(13, 22, 2, 3, '#22182c').r(18, 22, 2, 3, '#22182c').r(15, 26, 3, 1, '#22182c'); },
  bat(p, c, f) { const d = dark(c), w = f ? 6 : -3; p.t([[12, 15], [1, 9 + w], [0, 20 + w * .7], [5, 17 + w * .6], [8, 22 + w * .3], [12, 19]], d).t([[20, 15], [31, 9 + w], [32, 20 + w * .7], [27, 17 + w * .6], [24, 22 + w * .3], [20, 19]], d).e(16, 17, 6, 6, c).t([[11, 13], [11, 7], [15, 12]], c).t([[17, 12], [21, 7], [21, 13]], c).r(12, 15, 3, 2, '#ffd84a').r(17, 15, 3, 2, '#ffd84a').r(13, 20, 1, 2, '#fff').r(17, 20, 1, 2, '#fff').r(13, 19, 5, 1, '#22182c'); },
  spider(p, c, f, o) { const d = dark(c), l = light(c, .2), y = f; for (const [a, b, e, g] of [[11, 2, 12, 31], [13, 6, 14, 31], [20, 24, 18, 31], [22, 29, 13, 31]]) p.l(a, 22 + y, b, e + y, 1.5, d).l(b, e + y, b + (b < 16 ? -2 : 2), g, 1.5, d); p.e(21, 19 + y, 8, 7.5, c).e(19, 16 + y, 4, 3, l).t([[21, 15 + y], [24, 19 + y], [21, 23 + y], [19, 19 + y]], o.boss ? GOLD : '#d9402f').e(10, 22 + y, 5.5, 5, d).r(6, 20 + y, 2, 2, '#ff5a4a').r(9, 19 + y, 2, 2, '#ff5a4a').r(12, 20 + y, 1, 1, '#ff5a4a').r(6, 26 + y, 1, 3, '#fff').r(9, 26 + y, 1, 3, '#fff'); if (o.boss) p.r(6, 15 + y, 9, 2, GOLD).t([[6, 15 + y], [6, 11 + y], [8, 14 + y], [10, 10 + y], [12, 14 + y], [15, 11 + y], [15, 15 + y]], GOLD); },
  golem(p, c, f, o) { const d = dark(c), l = light(c, .3), y = f; p.r(10, 24, 5, 7, d).r(19, 24, 6, 7, d).r(9, 29, 7, 2, c).r(18, 29, 8, 2, c).t([[8, 12 + y], [26, 11 + y], [27, 24 + y], [21, 27 + y], [10, 26 + y]], c).t([[20, 11 + y], [26, 11 + y], [27, 24 + y], [21, 27 + y]], d).t([[8, 12 + y], [17, 12 + y], [12, 16 + y]], l).r(1, 14 + y, 8, 6, c).r(1, 14 + y, 8, 1, l).r(0, 20 + y, 8, 9, d).r(0, 20 + y, 6, 7, c).r(25, 14 + y, 6, 6, d).r(26, 20 + y, 6, 8, d).r(11, 5 + y, 11, 8, c).r(18, 5 + y, 4, 8, d).r(11, 5 + y, 8, 1, l).r(12, 8 + y, 3, 2, o.eye || '#ffd84a').r(17, 8 + y, 3, 2, o.eye || '#ffd84a').l(14, 18 + y, 17, 22 + y, 1, o.eye || '#ffd84a').l(17, 22 + y, 15, 25 + y, 1, o.eye || '#ffd84a'); if (o.boss) p.t([[7, 12 + y], [4, 3 + y], [12, 11 + y]], '#e6f6ff').t([[22, 11 + y], [29, 2 + y], [28, 13 + y]], '#e6f6ff').t([[13, 5 + y], [16, -1 + y], [20, 5 + y]], '#e6f6ff'); },
  skeleton(p, c, f) { const d = dark(c, .35), y = f; p.r(13, 25, 2, 6, c).r(18, 25, 2, 6, d).r(11, 30, 4, 1, c).r(17, 30, 4, 1, d).r(15, 17 + y, 3, 9, d).r(11, 17 + y, 11, 2, c).r(12, 20 + y, 9, 1, c).r(12, 22 + y, 9, 1, c).r(12, 25 + y, 8, 2, c).e(15.5, 10.5 + y, 6.5, 6, c).r(11, 14 + y, 8, 4, c).r(10, 9 + y, 3, 4, '#22182c').r(15, 9 + y, 3, 4, '#22182c').r(11, 10 + y, 1, 1, '#ff5a4a').r(16, 10 + y, 1, 1, '#ff5a4a').r(12, 16 + y, 1, 2, d).r(14, 16 + y, 1, 2, d).r(16, 16 + y, 1, 2, d).l(11, 18 + y, 7, 23 + y, 1.5, c).l(7, 24 + y, 3, 9 + y, 2, '#93a0a8').l(5, 23 + y, 10, 22 + y, 1, '#8a5a30').l(22, 18 + y, 25, 23 + y, 1.5, d).e(25, 24 + y, 4, 5, '#7a5232').e(25, 24 + y, 1.5, 2, STEEL); },
  ghost(p, c, f) { const d = dark(c, .22), y = f * 2; p.e(16, 12 + y, 9, 9, c).r(7, 12 + y, 18, 11, c).r(20, 12 + y, 5, 11, d).t([[7, 22 + y], [12, 22 + y], [9, 29 + y]], c).t([[12, 22 + y], [19, 22 + y], [15, 31 + y]], c).t([[19, 22 + y], [25, 22 + y], [23, 28 + y]], d).e(5, 18 + y, 3, 2, c).e(26, 16 + y, 3, 2, d).r(10, 10 + y, 3, 5, '#2a2440').r(16, 10 + y, 3, 5, '#2a2440').e(14, 19 + y, 2, 3, '#2a2440').e(12, 6 + y, 3, 2, '#fff'); },
  cultist(p, c, f) { const d = dark(c), y = f; p.t([[11, 17 + y], [21, 17 + y], [25, 31], [8, 31]], c).t([[17, 17 + y], [21, 17 + y], [25, 31], [19, 31]], d).r(8, 30, 17, 1, GOLD).r(14, 18 + y, 2, 12, GOLD).t([[16, 1 + y], [24, 10 + y], [23, 19 + y], [9, 19 + y], [8, 10 + y]], c).t([[16, 1 + y], [24, 10 + y], [23, 19 + y], [19, 19 + y]], d).e(14, 13 + y, 4.5, 5, '#171022').r(11, 12 + y, 2, 2, '#ffb84a').r(15, 12 + y, 2, 2, '#ffb84a').r(6, 20 + y, 6, 3, d).l(6, 31, 6, 9 + y, 1.5, WOOD).e(6, 7 + y, 3, 3, '#ff7a3c').r(5, 6 + y, 1, 1, '#fff'); },
  imp(p, c, f) { const d = dark(c), y = f * 2; p.t([[19, 16 + y], [31, 6 + y], [30, 18 + y], [25, 17 + y], [22, 22 + y]], d).t([[12, 16 + y], [4, 7 + y], [5, 17 + y], [9, 21 + y]], d).e(16, 20 + y, 5, 5.5, c).e(15, 12 + y, 6.5, 5.5, c).t([[9, 9 + y], [8, 2 + y], [13, 8 + y]], '#f0e0c0').t([[17, 8 + y], [22, 2 + y], [21, 10 + y]], '#f0e0c0').r(10, 11 + y, 3, 2, '#ffe25a').r(16, 11 + y, 3, 2, '#ffe25a').r(11, 15 + y, 7, 1, '#22182c').r(12, 15 + y, 1, 2, '#fff').r(16, 15 + y, 1, 2, '#fff').r(13, 25 + y, 2, 4, d).r(18, 25 + y, 2, 4, d).l(20, 23 + y, 27, 27 + y, 1, d).t([[26, 25 + y], [31, 27 + y], [26, 30 + y]], c).e(8, 22 + y, 2.5, 2.5, '#ffb030').r(7, 20 + y, 2, 2, '#fff2a0'); },
  orc(p, c, f, o) { const d = dark(c), l = light(c, .25), y = f, a = o.boss ? '#b9402c' : '#6a4a34'; p.r(10, 25, 5, 6, '#4a3424').r(19, 25, 5, 6, '#3a281c').r(9, 30, 6, 1, '#22182c').r(18, 30, 6, 1, '#22182c').r(8, 15 + y, 18, 11, c).r(21, 15 + y, 5, 11, d).r(8, 15 + y, 18, 2, l).r(8, 23 + y, 18, 3, a).r(14, 23 + y, 4, 3, GOLD).l(9, 15 + y, 23, 23 + y, 2, a).r(3, 14 + y, 6, 6, '#8c98a8').r(3, 14 + y, 6, 1, '#dbe4ea').r(2, 20 + y, 5, 6, c).r(26, 16 + y, 4, 9, d).e(15, 9 + y, 6.5, 6, c).r(9, 11 + y, 11, 5, c).r(10, 8 + y, 3, 2, '#ff5a3c').r(15, 8 + y, 3, 2, '#ff5a3c').r(9, 7 + y, 10, 1, d).r(10, 13 + y, 8, 1, '#22182c').r(10, 10 + y, 2, 4, '#fff6dc').r(16, 10 + y, 2, 4, '#fff6dc').r(13, 1 + y, 4, 4, '#2d2230').r(15, 0 + y, 5, 3, '#2d2230').l(4, 28 + y, 3, 6 + y, 2, WOOD).t([[3, 4 + y], [-1, 3 + y], [-1, 13 + y], [3, 11 + y]], STEEL).t([[4, 4 + y], [9, 3 + y], [9, 12 + y], [4, 11 + y]], dark(STEEL)); },
  drake(p, c, f) { const d = dark(c), l = light(c, .45), y = f; p.t([[17, 15 + y], [26, 2 + y - f], [32, 8 + y], [28, 10 + y], [30, 15 + y], [24, 18 + y]], d).t([[22, 22 + y], [32, 25 + y], [31, 29], [20, 27 + y]], c).e(18, 21 + y, 9, 6, c).e(16, 24 + y, 7, 3, l).r(11, 25, 4, 6, d).r(21, 25, 4, 6, c).r(9, 30, 6, 1, l).r(19, 30, 6, 1, l).t([[10, 10 + y], [16, 14 + y], [16, 23 + y], [10, 20 + y]], c).t([[0, 11 + y], [5, 7 + y], [13, 7 + y], [14, 15 + y], [1, 15 + y]], c).r(1, 15 + y, 10, 1, '#fff').r(2, 16 + y, 9, 2, d).r(6, 9 + y, 2, 2, '#ffe25a').r(1, 11 + y, 1, 1, '#22182c').t([[10, 7 + y], [16, 3 + y], [14, 9 + y]], l).t([[15, 14 + y], [18, 11 + y], [19, 16 + y]], l); },
  dread(p, c, f) { const d = dark(c), l = light(c, .3), y = f; p.t([[18, 15 + y], [26, 16 + y], [29, 31], [17, 31]], '#7a1f2c').r(11, 25, 4, 6, d).r(18, 25, 4, 6, d).r(10, 29, 6, 2, c).r(17, 29, 6, 2, c).r(10, 15 + y, 13, 11, c).r(18, 15 + y, 5, 11, d).r(10, 15 + y, 13, 1, l).r(12, 19 + y, 6, 5, '#7a1f2c').r(6, 14 + y, 6, 5, l).r(21, 14 + y, 6, 5, c).r(10, 5 + y, 11, 10, c).r(17, 5 + y, 4, 10, d).r(10, 9 + y, 9, 2, '#171022').r(11, 9 + y, 2, 2, '#ff4a3c').r(15, 9 + y, 2, 2, '#ff4a3c').t([[10, 6 + y], [5, 0 + y], [13, 4 + y]], l).t([[18, 4 + y], [26, 0 + y], [21, 7 + y]], l).r(6, 20 + y, 4, 3, d).l(7, 23 + y, 1, 4 + y, 3, '#8a93a8').l(7, 23 + y, 1, 4 + y, 1, '#e08a8a').l(3, 22 + y, 11, 20 + y, 2, '#7a1f2c'); },
  lich(p, c, f) { const d = dark(c), y = f, b = '#e8e2c8'; p.t([[9, 17 + y], [23, 17 + y], [28, 31], [5, 31]], c).t([[18, 17 + y], [23, 17 + y], [28, 31], [20, 31]], d).r(5, 30, 23, 1, GOLD).r(13, 18 + y, 5, 12, '#d8c06a').r(14, 20 + y, 3, 1, c).r(15, 19 + y, 1, 4, c).t([[6, 16 + y], [26, 16 + y], [24, 21 + y], [8, 21 + y]], light(c, .15)).e(15.5, 11 + y, 6, 5.5, b).r(11, 14 + y, 8, 4, b).r(11, 10 + y, 3, 3, '#171022').r(16, 10 + y, 3, 3, '#171022').r(12, 11 + y, 1, 1, '#7affc8').r(17, 11 + y, 1, 1, '#7affc8').r(13, 16 + y, 1, 2, dark(b)).r(16, 16 + y, 1, 2, dark(b)).t([[9, 8 + y], [10, 1 + y], [15.5, -1 + y], [21, 1 + y], [22, 8 + y]], c).r(9, 7 + y, 13, 2, GOLD).r(15, 1 + y, 1, 6, GOLD).r(13, 3 + y, 5, 1, GOLD).l(4, 31, 4, 5 + y, 1.5, GOLD).e(4, 4 + y, 3, 3, GOLD).e(4, 4 + y, 1.4, 1.4, '#7affc8').r(3, 19 + y, 5, 2, b).r(24, 20 + y, 4, 2, b); },
  dragon(p, c, f) { const d = dark(c), dd = dark(c, .5), l = '#f0b860', y = f; // 92x74
    p.t([[46, 34 + y], [56, 4 + y - f * 2], [66, 10 + y], [80, 4 + y - f * 2], [84, 20 + y], [92, 24 + y], [80, 32 + y], [74, 44 + y], [58, 42 + y]], dd).l(52, 36 + y, 56, 5 + y - f * 2, 2, d).l(58, 38 + y, 80, 5 + y - f * 2, 2, d).l(60, 40 + y, 90, 24 + y, 2, d);
    p.t([[62, 54 + y], [82, 60], [90, 50], [92, 54], [84, 69], [60, 68]], c).t([[88, 52], [91, 42], [92, 54]], l);
    p.e(52, 52 + y, 22, 15, c).e(58, 55 + y, 16, 11, d).e(44, 58 + y, 15, 8, l).e(44, 60 + y, 14, 7, mix(l, c, .25));
    p.r(34, 58, 9, 13, c).r(30, 70, 13, 3, d).r(58, 60, 10, 11, d).r(54, 70, 14, 3, dd); for (let i = 0; i < 3; i++) p.r(30 + i * 4, 71, 2, 2, '#fff3d0').r(54 + i * 4, 71, 2, 2, '#fff3d0');
    p.t([[24, 20 + y], [38, 22 + y], [50, 42 + y], [38, 60 + y], [30, 52 + y], [32, 38 + y]], c).t([[24, 28 + y], [32, 36 + y], [32, 52 + y], [38, 60 + y], [30, 56 + y], [26, 40 + y]], l);
    p.t([[2, 24 + y], [10, 15 + y], [24, 11 + y], [36, 15 + y], [38, 27 + y], [26, 32 + y], [4, 30 + y]], c).t([[4, 31 + y], [26, 32 + y], [28, 38 + y], [8, 37 + y]], d); for (let i = 0; i < 5; i++) p.t([[5 + i * 4, 30 + y], [8 + i * 4, 30 + y], [6.5 + i * 4, 34 + y]], '#fff3d0');
    p.t([[26, 13 + y], [42, 2 + y], [36, 17 + y]], '#f0e0c0').t([[33, 17 + y], [48, 12 + y], [38, 22 + y]], '#d8c6a0').r(17, 18 + y, 5, 4, '#ffe25a').r(18, 18 + y, 2, 4, '#22182c').l(15, 16 + y, 23, 17 + y, 2, d).r(4, 23 + y, 2, 2, '#22182c');
    for (let i = 0; i < 5; i++) p.t([[40 + i * 6, 27 + i * 2.4 + y], [46 + i * 6, 31 + i * 2 + y], [46 + i * 5, 23 + i * 2.2 + y]], l); },
};
const cache = new Map();
const memo = (k, f) => { let v = cache.get(k); if (!v) { if (cache.size > 900) cache.clear(); cache.set(k, v = f()); } return v; };
const heroSprite = (h, pose = 'idle', f = 0) => memo(`h${h.cls}${h.promo}${h.color}${h.look.skin}${h.look.hair}${h.look.style}${pose}${f}`, () => drawHero(h, pose, f));
const foeSprite = (id, f = 0) => memo(`f${id}${f}`, () => { const e = ENEMIES[id] || MINIONS[id], big = e.spr === 'dragon', p = new Pix(big ? 94 : 34, big ? 76 : 34, e.k || 1); p.x.translate(Math.round(p.k), Math.round(p.k)); FOE_ART[e.spr](p, e.c, f, { boss: e.boss, eye: id === 'obsidian' ? '#ff5a3c' : id === 'icegolem' || id === 'colossus' ? '#2a5f9a' : null }); return p.outline().c; });
const flash = (cv, key, col = '#ffffff') => memo('w' + key + col, () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; });
const url = cv => cv._url || (cv._url = cv.toDataURL());
const heroImg = (h, cls = '') => `<img class="px ${cls}" alt="" src="${url(heroSprite(h))}">`;
const foeImg = (id, cls = '') => `<img class="px ${cls}" alt="" src="${url(foeSprite(id))}">`;

/* ---------- icons, 9x9 ---------- */
const IC = { r: '#e0482f', R: '#a82d22', o: '#f58a2c', y: '#f7c843', Y: '#c98a1c', w: '#ffffff', g: '#6fbf4a', G: '#3f7f34', b: '#5fb0e0', B: '#2f6fa8', p: '#a868d8', P: '#6b3f8f', k: '#22182c', s: '#c3ced8', S: '#7f8d9c', n: '#9a6a3c', N: '#6b4526', t: '#7fe0d0', m: '#e58ab8' };
const ICONS = {
  slash: '.......ww|......wws|.....wws.|....wws..|.y.wws...|.yyws....|..yy.....|.nnyy....|nn.......',
  pierce: '....ww...|...wwss..|...wwss..|....ns...|....n....|....n....|....n....|...rnr...|...r.r...',
  blunt: '.SSSSSS..|SssssssS.|SssssssS.|SssssssS.|.SSnnSS..|...nn....|...nn....|...nn....|...nn....',
  fire: '....r....|...rr..r.|..rror.r.|.rrooorr.|.roooyor.|rooyyyoor|royywwyor|.ryywwyr.|..rryyr..',
  frost: '....b....|.b..b..b.|..b.w.b..|...bwb...|bbwwwwwbb|...bwb...|..b.w.b..|.b..b..b.|....b....',
  holy: '....y....|....y....|.y..y..y.|..ywwwy..|yyywwwyyy|..ywwwy..|.y..y..y.|....y....|....y....',
  shadow: '..PPPP...|.PPpp....|PPp......|PPp......|PPp......|PPpp....P|.PPppppPP|..PPPPPP.|....PP...',
  nature: '......gg.|...ggggg.|..ggggGg.|.gggGGgg.|.ggGGggg.|.gGGggg..|.GGgg....|.G.......|G........',
  gold: '..yyyyy..|.yywwyyY.|yyw...yyY|yyw.y.yyY|yy..y.yyY|yy..y.yyY|yyy...yyY|.yyyyyYY.|..YYYYY..',
  crest: 'rrrrrrrrr|ryyyyyyyr|rryyyyyrr|rrrywyrrr|rrywwwyrr|.rryyyrr.|.Rrryrrr.|..RrrrR..|....R....',
  renown: '....y....|....y....|...yyy...|yyyywyyyy|.yyywyyy.|..yyyyy..|..yyyyy..|.yyY.Yyy.|.Y.....Y.',
  hide: '.n.....n.|nnnnnnnnn|.nnNnnnn.|..nnnnn..|..nnnNn..|..nnnnn..|.nnnnnnn.|nnn.n.nnn|.n..n..n.',
  ore: '...sss...|..sswss..|.sswwsSS.|sssssSSSS|ssbssSSsS|SssSSSbSS|.SSSSSSS.|..SSSSS..|.........',
  essence: '....t....|....t....|...twt...|..ttwtt..|.ttwwttt.|.ttwttttt|.tttttttt|..tttttt.|...tttt..',
  focus: '....b....|...bbb...|..bbwbb..|.bbwwbbb.|bbwwbbbBB|.bbbbbBB.|..bbbBB..|...bBB...|....B....',
  guard: 'sssssssss|sSSSSSSSs|sSwwwwwSs|sSwwwwwSs|sSwwwwwSs|.sSwwwSs.|.sSSwSSs.|..sSSSs..|...sss...',
  heart: '.rr...rr.|rrrr.rrrr|rwwrrrrrr|rwrrrrrrR|rrrrrrrrR|.rrrrrrR.|..rrrrR..|...rrR...|....R....',
  clock: '..sssss..|.swwkwws.|swwwkwwws|swwwkwwws|swwwkkkws|swwwwwwws|swwwwwwws|.swwwwws.|..sssss..',
  skull: '..wwwww..|.wwwwwww.|wwwwwwwww|wkkwwwkkw|wkkwwwkkw|wwwwkwwww|.wwwwwww.|..wkwkw..|..w.w.w..',
  up: '....g....|...ggg...|..ggggg..|.ggggggg.|...ggg...|...ggg...|...ggg...|...GGG...|.........',
  down: '...rrr...|...rrr...|...rrr...|...rrr...|.rrrrrrr.|..rrrrr..|...rrr...|....r....|.........',
  haste: '.........|b..b.....|bb.bb....|bbbbbb...|bbbbbbb..|bbbbbb...|bb.bb....|b..b.....|.........',
  star: '....y....|...yyy...|...yyy...|yyyyyyyyy|.yyyyyyy.|..yyyyy..|..yyyyy..|.yyy.yyy.|.y.....y.',
  bed: '.........|n........|n........|nww......|nwwrrrrrn|nnnnnnnnn|n.......n|n.......n|.........',
  hammer: '.SSSSS...|SsssssS..|SsssssSS.|.SSSSS...|...nn....|...nn....|...nn....|...nn....|...nn....',
  lock: '...SSS...|..S...S..|..S...S..|.yyyyyyy.|.yyykyyy.|.yyykyyy.|.yyyyyyy.|.YYYYYYY.|.........',
  snd: '....s....|...ss..s.|.sss.s.s.|ssss.s.s.|ssss.s.s.|ssss.s.s.|.sss.s.s.|...ss..s.|....s....',
  mute: '....s....|...ss....|.sss.r..r|ssss.rrr.|ssss..r..|ssss.rrr.|.sss.r..r|...ss....|....s....',
  board: 'nnnnnnnnn|nwwwnwwwn|nwSwnwSwn|nwwwnwwwn|nnnnnnnnn|nwwwwnwwn|nwSSwnwwn|nwwwwnwwn|nnnnnnnnn',
  people: '..nn.....|..nn..oo.|.rrrr.oo.|rrrrrbbbb|rrrrrbbbb|.rrrr.bb.|.rrrr.bb.|.k..k.kk.|.k..k.kk.',
  mug: '.wwwww...|wwwwwww..|ywwywwyyy|yyyyyyy.y|yoyoyoy.y|yoyoyoy.y|yoyoyoyyy|yoyoyoy..|YYYYYYY..',
  book: '.rrr.rrr.|rwwwrwwwr|rwSwrwSwr|rwwwrwwwr|rwSwrwSwr|rwwwrwwwr|rwwwrwwwr|rrrrrrrrr|....R....',
  house: '....r....|...rrr...|..rrrrr..|.rrrrrrr.|rrrrrrrrr|.wwwwwww.|.wbwnnww.|.wwwnnww.|.wwwnnww.',
};
Object.assign(ICONS, { atkUp: ICONS.up, atkDown: ICONS.down, defUp: ICONS.guard, shield: ICONS.guard, defDown: 'sss...sss|sSSs.sSSs|sSw...wSs|sSww.wwSs|sSw..wwSs|.sSw.wSs.|.sSS..Ss.|..sS.Ss..|...s.s...', burn: ICONS.fire, poison: ICONS.nature.replace(/g/g, 'p').replace(/G/g, 'P'), bleed: '....r....|....r....|...rrr...|..rrrrr..|.rrwrrrr.|.rwrrrrr.|.rrrrrrR.|..rrrrR..|...RRR...', stun: ICONS.star, slow: '.SSSSSSS.|..bbbbb..|...bbb...|....b....|...S.S...|..S.b.S..|.S.bbb.S.|.SbbbbbS.|.SSSSSSS.', mark: '..rrrrr..|.r..r..r.|r...r...r|r..rrr..r|rrrrwrrrr|r..rrr..r|r...r...r|.r..r..r.|..rrrrr..', regen: '...ggg...|...gwg...|...gwg...|ggggwgggg|gwwwwwwwg|ggggwgggg|...gwg...|...gwg...|...ggg...', taunt: '.........|.rrrrrrr.|rrwwwwwrr|rrrwwwrrr|rrrrwrrrr|.rrrrrrr.|...rr....|..rr.....|.........', evade: '..ss..ss.|.ss..ss..|ss..ss...|ss..ss...|.ss..ss..|..ss..ss.|...ss..ss|..ss..ss.|.ss..ss..' });
Object.assign(ICONS, { doom: ICONS.skull.replace(/w/g, 'p').replace(/k/g, 'y'), swallow: '..ggggg..|.gggwggg.|gggggggg.|gkkggkkgg|gkkggkkgg|ggggggggg|gkkkkkkkg|ggrrrrrgg|.ggggggg.', flag: 'n........|nrrrrrr..|nrrrrrrr.|nrryyrrrr|nrrrrrrr.|nrrrrrr..|n........|n........|n........', summon: '....g....|...ggg...|.g.ggg.g.|ggggggggg|.ggGnGgg.|...GnG...|....n....|...nnn...|..n.n.n..', zone: '.........|..rrrrr..|.r..o..r.|r..ooo..r|r.ooyoo.r|r..ooo..r|.r..o..r.|..rrrrr..|.........' });
function iconCanvas(k) { return memo('i' + k, () => { const p = new Pix(11, 11), g = (ICONS[k] || ICONS.star).split('|'); g.forEach((r, y) => [...r].forEach((ch, x) => ch !== '.' && p.r(x + 1, y + 1, 1, 1, IC[ch]))); return p.outline().c; }); }
const icon = (k, t = '') => `<img class="ic" alt="${t}" ${t ? `title="${t}"` : ''} src="${url(iconCanvas(k))}">`;

/* Guild crest: shield with a charge, in three palettes by shape */
const CREST_COLORS = [['#d9402f', '#f7c843'], ['#2f7f6a', '#f4ead0'], ['#3a62b0', '#f7c843'], ['#7a3f8f', '#f4ead0'], ['#e0912a', '#4a2030'], ['#34384a', '#e0503a']];
function crestCanvas(n) { return memo('c' + n, () => { const p = new Pix(22, 24), [a, b] = CREST_COLORS[n % 6];
  p.t([[2, 2], [20, 2], [20, 12], [17, 18], [11, 22], [5, 18], [2, 12]], a).t([[11, 2], [20, 2], [20, 12], [17, 18], [11, 22]], dark(a, .16)).r(2, 2, 18, 2, b);
  const art = [() => p.r(8, 8, 6, 8, b).r(9, 6, 4, 2, b).r(10, 4, 2, 2, b).r(10, 10, 2, 4, a).r(7, 16, 8, 1, b), () => p.l(5, 7, 16, 17, 2, b).l(16, 7, 5, 17, 2, b), () => p.t([[11, 5], [13, 10], [18, 10], [14, 13], [15, 18], [11, 15], [7, 18], [8, 13], [4, 10], [9, 10]], b), () => p.e(11, 11, 5, 5, b).e(13, 10, 4, 4, a), () => p.r(5, 9, 12, 7, b).r(5, 6, 3, 3, b).r(9.5, 6, 3, 3, b).r(14, 6, 3, 3, b).r(9.5, 12, 3, 4, a), () => p.t([[5, 6], [9, 10], [13, 10], [17, 6], [17, 13], [11, 19], [5, 13]], b).r(8, 12, 2, 2, a).r(12, 12, 2, 2, a)];
  art[n % 6](); return p.outline().c; }); }
const crestImg = n => `<img class="px crest" alt="" src="${url(crestCanvas(n))}">`;

/* ---------- battle backdrops ---------- */
function backdrop(id, w, h) { return memo(`b${id}${w}x${h}`, () => {
  const p = new Pix(w, h), R = seedRnd([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99999 + 1), G = Math.round(h * .52);
  const sky = (a, b) => { const n = 9; for (let i = 0; i < n; i++) p.r(0, Math.floor(G * i / n), w, Math.ceil(G / n) + 1, mix(a, b, i / (n - 1))); };
  const ridge = (base, amp, c, step = 14, sharp) => { let x = -10, pts = [[-10, G + 4]]; while (x < w + step) { pts.push([x, base - R() * amp]); if (!sharp) pts.push([x + step * .5, base - R() * amp * .6]); x += step * (.7 + R() * .7); } pts.push([w + 20, G + 4]); p.t(pts, c); };
  const floor = (a, b, spec, n = 120) => { const m = 6; for (let i = 0; i < m; i++) p.r(0, G + (h - G) * i / m, w, (h - G) / m + 1, mix(a, b, i / (m - 1))); for (let i = 0; i < n; i++) { const y = G + 3 + R() * (h - G - 4); spec(R() * w, y, (y - G) / (h - G)); } };
  if (id === 'moss') { sky('#8fd0c0', '#e8eeb0'); ridge(G - 22, 18, '#86b88a', 26); for (let i = 0; i < 26; i++) { const x = R() * w, s = 8 + R() * 7; p.r(x, G - 34, 3, 36, '#5b7f5a').e(x + 1, G - 36, s, s * .9, '#5f9a64').e(x - 2, G - 39, s * .6, s * .5, '#74ad6c'); } for (let i = 0; i < 9; i++) { const x = (i + R() * .7) * w / 8 - 10, s = 17 + R() * 10; p.r(x - 3, 0, 8, G + 3, '#4a3a30').r(x + 2, 0, 3, G + 3, '#33282a').e(x + 1, -2, s * 1.3, s, '#2f6a48').e(x - 4, -5, s, s * .7, '#3f8052'); } floor('#5f9a44', '#3c7238', (x, y, d) => { p.l(x, y, x + 1, y - 2 - d * 3, 1, R() < .5 ? '#7fb850' : '#34632f'); if (R() < .08) p.r(x, y - 3, 2, 2, pick(['#fff3c8', '#f2a0b8', '#f7d843'])); }); }
  if (id === 'mine') { sky('#2a2028', '#57402f'); ridge(G - 12, 22, '#463428', 18, 1); for (let i = 0; i < 18; i++) { const x = R() * w, l = 8 + R() * 26; p.t([[x - 5, 0], [x + 5, 0], [x + 1, l]], '#1e1820'); } for (let i = 0; i < 4; i++) { const x = 34 + i * w / 4; p.r(x, 14, 6, G - 12, '#7a5232').r(x + 4, 14, 2, G - 12, '#553620').r(x + 46, 14, 6, G - 12, '#7a5232').r(x - 6, 12, 64, 6, '#8f6238').r(x - 6, 16, 64, 2, '#553620').r(x + 24, 18, 2, 6, '#22182c').e(x + 25, 28, 12, 11, '#80602f').e(x + 25, 28, 7, 7, '#c99a3a').r(x + 22, 24, 6, 7, '#ffe28a'); } floor('#6b513a', '#443226', (x, y, d) => p.r(x, y, 2 + d * 4, 1 + d * 2, R() < .5 ? '#82654a' : '#35261e')); p.r(0, G + 9, w, 2, '#9aa3a8').r(0, G + 17, w, 2, '#b8c2c8'); for (let x = 0; x < w; x += 16) p.r(x, G + 7, 5, 14, '#553620'); p.r(0, G + 9, w, 1, '#b8c2c8').r(0, G + 17, w, 2, '#b8c2c8'); }
  if (id === 'crypt') { sky('#16303a', '#2f6468'); for (let i = 0; i < 6; i++) { const x = i * w / 5 - 20; p.r(x, 0, 20, G, '#244a52').r(x + 14, 0, 6, G, '#1a3740').r(x - 3, 0, 26, 6, '#3a6a70').r(x - 3, G - 6, 26, 7, '#3a6a70'); p.r(x + 34, G - 48, 22, 48, '#12252e').e(x + 45, G - 48, 11, 12, '#12252e').r(x + 44, G - 58, 2, 58, '#244a52'); } floor('#3f6f70', '#234a52', (x, y, d) => p.r(x, y, 6 + d * 12, 1, R() < .5 ? '#5f9a98' : '#1d3f48'), 90); for (let i = 0; i < 5; i++) { const x = R() * w; p.r(x, G - 10, 10, 13, '#6f8f8c').e(x + 5, G - 10, 5, 5, '#6f8f8c').r(x + 7, G - 10, 3, 13, '#527070').r(x + 4, G - 9, 2, 6, '#3f5f60').r(x + 2, G - 7, 6, 1, '#3f5f60'); } }
  if (id === 'ember') { sky('#5a2030', '#f08a3c'); p.e(w * .7, G - 20, 20, 20, '#ffd27a'); ridge(G - 18, 34, '#a8452f', 34, 1); ridge(G - 4, 18, '#6f2f2c', 22, 1); for (let i = 0; i < 5; i++) { const x = R() * w; p.l(x, G + 3, x + 2, G - 22, 2, '#331a20').l(x + 1, G - 12, x + 9, G - 20, 1, '#331a20').l(x + 2, G - 16, x - 6, G - 24, 1, '#331a20'); } floor('#b8683a', '#7a3a2c', (x, y, d) => p.r(x, y, 4 + d * 8, 1 + d, R() < .35 ? '#ff9a3c' : R() < .5 ? '#d08850' : '#5a2a28'), 110); }
  if (id === 'frost') { sky('#4f7fb0', '#d8eef6'); ridge(G - 14, 44, '#93b8d6', 40, 1); ridge(G - 4, 24, '#c3dcec', 30, 1); for (let i = 0; i < 12; i++) { const x = R() * w, s = 7 + R() * 5, b = G + 2; p.r(x - 1, b - 5, 3, 6, '#4a4450'); for (let j = 0; j < 3; j++) { p.t([[x - s + j * 2, b - 4 - j * 7], [x + s - j * 2, b - 4 - j * 7], [x, b - 16 - j * 8]], '#3f6f80').t([[x - s * .6 + j * 2, b - 9 - j * 7], [x + s * .5 - j, b - 9 - j * 7], [x, b - 17 - j * 8]], '#f2fafc'); } } floor('#eaf5fa', '#a9cbe0', (x, y, d) => p.r(x, y, 5 + d * 9, 1, R() < .5 ? '#ffffff' : '#8fb5d0'), 90); for (let i = 0; i < 60; i++) p.r(R() * w, R() * G, 1, 1, '#fff'); }
  if (id === 'crown') { sky('#1c1428', '#8a2a3a'); p.e(w * .3, 24, 15, 15, '#f0c0a0').e(w * .3 + 6, 20, 13, 13, '#2e1a30'); ridge(G - 20, 46, '#4a2034', 30, 1); ridge(G - 2, 26, '#2f1728', 20, 1); for (let i = 0; i < 5; i++) { const x = i * w / 4 - 8; p.r(x, G - 44, 14, 47, '#3a3048').r(x + 10, G - 44, 4, 47, '#241d33').r(x - 2, G - 48, 18, 6, '#514360').r(x + 3, G - 58, 8, 10, '#ff8a3c').r(x + 5, G - 56, 4, 8, '#ffe08a'); } floor('#54405a', '#2d2238', (x, y, d) => p.r(x, y, 8 + d * 14, 1, R() < .2 ? '#ff6a3c' : R() < .5 ? '#6f5a76' : '#1f172b'), 100); }
  if (id === 'yard') { sky('#8fc8d8', '#f2ecc0'); ridge(G - 12, 12, '#9cc08a', 24); for (let x = 0; x < w; x += 12) p.r(x, G - 22, 10, 25, '#8f6238').r(x + 7, G - 22, 3, 25, '#6b4526').t([[x, G - 22], [x + 10, G - 22], [x + 5, G - 27]], '#8f6238'); p.r(0, G - 14, w, 3, '#6b4526'); floor('#d8b878', '#b08a50', (x, y, d) => p.r(x, y, 3 + d * 5, 1, R() < .5 ? '#e8cc90' : '#94703c'), 100); }
  return p.c; }); }
