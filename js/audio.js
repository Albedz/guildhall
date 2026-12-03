'use strict';
/* Tiny synthesised sound effects. Nothing plays before the first click. */
const Sfx = {
  ctx: null, off: false,
  init() { try { this.off = localStorage.getItem('guildhall.mute') === '1'; } catch { /* storage blocked */ } addEventListener('pointerdown', () => this.wake(), { once: true }); },
  wake() { try { this.ctx = this.ctx || new AudioContext(); this.ctx.resume(); } catch { /* no audio */ } },
  toggle() { this.off = !this.off; try { localStorage.setItem('guildhall.mute', this.off ? '1' : '0'); } catch { /* storage blocked */ } },
  tone(f, d = .1, { type = 'square', v = .05, to = f, at = 0 } = {}) {
    if (this.off || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + d);
  },
  noise(d = .12, v = .08, f = 1200, at = 0) {
    if (this.off || !this.ctx || this.ctx.state !== 'running') return;
    const n = Math.floor(this.ctx.sampleRate * d), b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), q = this.ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(this.ctx.destination); s.start(this.ctx.currentTime + at);
  },
  seq(notes, step = .09, o = {}) { notes.forEach((n, i) => n && this.tone(n, step * 1.6, { ...o, at: i * step })); },
  play(k) {
    ({ click: () => this.tone(420, .05, { v: .025 }), coin: () => this.seq([988, 1319], .06, { v: .03 }), hit: () => { this.noise(.1, .12, 1800); this.tone(160, .08, { to: 60, v: .06 }); }, crit: () => { this.noise(.18, .18, 3000); this.tone(220, .16, { to: 50, v: .09 }); },
      magic: () => this.tone(300, .25, { to: 900, type: 'triangle', v: .07 }), heal: () => this.seq([523, 659, 784], .07, { type: 'triangle', v: .06 }), buff: () => this.seq([440, 587], .07, { type: 'triangle', v: .06 }), ko: () => this.tone(300, .4, { to: 50, type: 'sawtooth', v: .05 }),
      break: () => { this.noise(.3, .2, 5000); this.seq([880, 660, 440], .06, { v: .05 }); }, charge: () => this.tone(80, .6, { to: 240, type: 'sawtooth', v: .06 }), win: () => this.seq([523, 659, 784, 1047, 784, 1047], .11, { v: .05 }), lose: () => this.seq([392, 330, 262, 196], .16, { type: 'triangle', v: .07 }),
      level: () => this.seq([659, 784, 988, 1319], .07, { v: .04 }), build: () => { for (let i = 0; i < 3; i++) this.noise(.06, .14, 900, i * .13); }, horn: () => this.seq([294, 0, 294, 440], .13, { type: 'sawtooth', v: .04 }) })[k]?.();
  },
};
