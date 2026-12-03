'use strict';
/* Wiring: clicks, the clock, and what happens when the simulation speaks up. */
const queue = []; // reports and events wait here until no dialog is open
function flush() { if ($('#dlg').open || BV.on || !S) return; if (queue.length) return queue.shift()(); if (S.event) eventDialog(); }
const changed = () => { UI.dirty = true; };

on((type, d) => {
  if (type === 'change') changed();
  if (type === 'toast') toast(d.txt, d.kind);
  if (type === 'coin') { Hall.coin(d.room); }
  if (type === 'arrive') { toast(`Ready to fight: ${d.q.name}`); Sfx.play('horn'); }
  if (type === 'report') queue.push(() => reportDialog(d));
  if (type === 'errand') { toast(d.win ? `${d.q.name}: +${d.gold} gold` : `${d.q.name}: no luck`, d.win ? '' : 'bad'); if (d.win) Sfx.play('coin'); d.heroes.filter(x => x.after > x.before).forEach(x => toast(`${hero(x.id).name} is level ${x.after}`)); }
  if (type === 'event') Sfx.play('horn');
  if (type === 'built') { toast(`${ROOMS[d].name} is ready`); Sfx.play('build'); }
  if (type === 'level') { toast(`${d.name} is level ${d.lvl}`); Sfx.play('level'); changed(); }
  if (type === 'day') { if (d.unpaid) toast('Not enough gold for wages', 'bad'); save(); }
  if (type === 'hour' && UI.tab === 'ledger' && !UI.room) changed();
});

const two = v => { const i = v.indexOf(','); return [v.slice(0, i), v.slice(i + 1)]; };
const find = id => hero(+id);
const A = {
  tab(v) { closeDialog(); UI.tab = v; UI.room = null; UI.hero = null; UI.quest = null; UI.gear = null; UI.jump = true; },
  room(v) { UI.room = UI.room === v ? null : v; UI.jump = true; },
  back() { if (UI.room) UI.room = null; else { UI.hero = null; UI.quest = null; UI.gear = null; } UI.jump = true; },
  speed(v) { UI.speed = +v; }, menu: menuDialog, help: helpDialog, close: closeDialog,
  claim() { const r = claimGoal(); if (r) { Sfx.play('coin'); toast('Goal complete'); } },
  quest(v) { UI.quest = +v; const q = S.quests.find(x => x.id === +v); UI.picks = [null, null, null, null]; if (q.waves) UI.picks = bestParty(q); UI.jump = true; },
  bestparty(v) { UI.picks = bestParty(S.quests.find(x => x.id === +v)); },
  pick(v) { const id = +v, q = S.quests.find(x => x.id === UI.quest), i = UI.picks.indexOf(id); if (i >= 0) { UI.picks[i] = null; return; }
    const order = q.max < 4 ? [0, 1].slice(0, q.max) : CLASSES[hero(id).cls].row ? [2, 3, 1, 0] : [0, 1, 2, 3], s = order.find(k => !UI.picks[k]); if (s === undefined) { if (q.max === 1) UI.picks[0] = id; else toast('The party is full. Remove someone first.'); } else UI.picks[s] = id; },
  unpick(v) { UI.picks[+v] = null; },
  send(v) { const q = S.quests.find(x => x.id === +v); let p = UI.picks.slice(0, q.max); if (!p[0] && !p[1] && q.max === 4) p = [p[2], p[3], null, null]; const rows = p; // keep the chosen rows
    if (send(q, p.filter(Boolean))) { const t = S.trips.at(-1); t.rows = t.ids.map(id => rows.indexOf(id) < 2 ? 0 : 1); UI.quest = null; Sfx.play('horn'); if (!UI.speed) toast('Time is paused'); if (innerWidth <= 960) $('#trips').scrollIntoView({ block: 'center' }); } },
  fight(v) { const t = S.trips.find(x => x.id === +v); if (t && t.phase === 'ready') BV.open(t, res => { const r = finishTrip(t, res); save(); changed(); reportDialog(r); }); },
  leave(v) { const t = S.trips.find(x => x.id === +v); if (t && t.phase === 'ready') reportDialog(autoFight(t)); },
  autofight(v, el) { S.auto = el.checked; if (S.auto) for (const t of S.trips) if (t.phase === 'ready' && t.q.type !== 'trial') { const r = autoFight(t); queue.push(() => reportDialog(r)); } },
  cut(v) { S.policy.cut = +v; }, ale(v) { S.policy.ale = +v; },
  hero(v) { UI.hero = +v; UI.gear = null; UI.jump = true; },
  hold(v, el) { const [h, s] = two(v), x = find(h); x.held = (x.held || []).filter(k => k !== s); if (!el.checked) x.held.push(s); },
  learn(v) { const [h, s] = two(v); if (learn(find(h), s)) Sfx.play('buff'); }, autospend(v) { autoSpend(find(v)); Sfx.play('buff'); },
  slot(v) { UI.gear = UI.gear === v ? null : v; }, wear(v) { const [h, i] = two(v); if (equip(find(h), findItem(+i))) { UI.gear = null; Sfx.play('build'); } }, takeoff(v) { const [h, s] = two(v); unequip(find(h), s); }, wearbest(v) { equipBest(find(v)); Sfx.play('build'); },
  promote(v) { const [h, p] = two(v); if (promote(find(h), p)) { const x = find(h); Sfx.play('win'); dialog(`<h2>${clsName(x)}</h2><div class="call">${port(x, 'lg')}<div><b class="nm">${esc(x.name)} has earned an advanced class.</b><br>New skill: ${SKILLS[promoOf(x).skills[0]].name}<br><span class="mut">At level ${PROMO_SKILL2} they can also learn ${SKILLS[promoOf(x).skills[1]].name}.</span></div></div><div class="row end">${btn('close', '', 'Splendid', { c: 'main' })}</div>`); } },
  retrain(v) { rest(find(v)); },
  rename(v) { const h = find(v); dialog(`<h2>Rename</h2><label for="rn">New name for ${esc(h.name)}</label><input id="rn" class="field" maxlength="26" value="${esc(h.name)}"><div class="row end" style="margin-top:12px">${btn('close', '', 'Cancel')}${btn('dorename', v, 'Save', { c: 'main' })}</div>`); $('#rn').select(); },
  dorename(v) { const n = $('#rn').value.trim(); if (n) find(v).name = n; closeDialog(); },
  dismiss(v) { const h = find(v); dialog(`<h2>Dismiss ${esc(h.name)}?</h2><p>They leave for good. Their gear goes back to the armoury.</p><div class="row end">${btn('close', '', 'Keep them')}${btn('dodismiss', v, 'Dismiss', { c: 'main' })}</div>`); }, dodismiss(v) { dismiss(find(v)); UI.hero = null; closeDialog(); },
  post(v) { const [h, r] = two(v); if (setJob(find(h), r)) Sfx.play('click'); }, unpost(v) { setJob(find(v), null); },
  hire(v) { const h = S.seekers.find(x => x.id === +v); if (h && hire(h)) joinDialog(h, 'Signed on'); }, round() { if (buyRound()) Sfx.play('coin'); }, summon() { const h = summon(); if (h) joinDialog(h, h.rar === 3 ? 'A legend answers' : 'Someone saw the fire'); }, apprentice(v) { if (trainApprentice(v)) Sfx.play('buff'); },
  build(v) { if (build(v)) { Sfx.play('build'); if (!UI.speed) toast('Time is paused'); } },
  fslot(v) { UI.forge.slot = v; }, fkind(v) { UI.forge.kind = v; },
  forge(v) { const it = forgeItem(UI.forge.slot, UI.forge.slot === 'weapon' ? UI.forge.kind : UI.forge.slot, +v); if (it) { Sfx.play('build'); toast(`Forged ${it.name} (${RARITY[it.rar].name})`); } },
  improve(v) { if (improve(findItem(+v))) Sfx.play('build'); }, sellitem(v) { const i = findItem(+v); S.items = S.items.filter(x => x !== i); earn('Gear', itemValue(i)); Sfx.play('coin'); }, scrap(v) { const i = findItem(+v), s = salvage(i); S.items = S.items.filter(x => x !== i); S.mats[s.k] += s.n; Sfx.play('build'); }, sellmat(v) { const [k, n] = two(v); if (sellMat(k, +n)) Sfx.play('coin'); },
  event(v) { const out = chooseEvent(+v); if (out) dialog(`<h2>So be it</h2><p>${esc(out)}</p><div class="row end">${btn('close', '', 'Carry on', { c: 'main' })}</div>`, { close: flush }); },
  sound() { Sfx.toggle(); menuDialog(); },
  export() { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); dialog(`<h2>Save code</h2><p>Keep this text somewhere safe. Loading it brings back this exact guild.</p><textarea id="code" class="field" readonly>${code}</textarea><div class="row end" style="margin-top:12px">${btn('copy', '', 'Copy')}${btn('close', '', 'Done', { c: 'main' })}</div>`); },
  copy() { const t = $('#code'); t.select(); (navigator.clipboard?.writeText(t.value) || Promise.reject()).then(() => toast('Copied')).catch(() => toast('Press Ctrl+C to copy')); },
  import() { dialog(`<h2>Load a save code</h2>${S ? '<p>This replaces your current guild.</p>' : ''}<label for="code">Paste the code</label><textarea id="code" class="field"></textarea><p id="cerr" class="bad" role="alert"></p><div class="row end">${btn(S ? 'close' : 'newgame', '', 'Cancel')}${btn('doimport', '', 'Load', { c: 'main' })}</div>`, { lock: !S }); },
  doimport() { let ok = false; try { ok = load(decodeURIComponent(escape(atob($('#code').value.trim())))); } catch { /* not a code */ } if (!ok) { $('#cerr').textContent = 'That code did not work. Check that you copied all of it.'; return; } closeDialog(); enter(); },
  newgame: startDialog, classbook: classDialog, crest(v) { START.crest = +v; startDialog(); },
  founder(v) { const i = START.cls.indexOf(v); if (i >= 0) START.cls.splice(i, 1); else { if (START.cls.length > 2) START.cls.shift(); START.cls.push(v); } startDialog(); },
  begin() { START.name = $('#gname').value.trim() || 'The Copper Lantern'; newGame(START.name, START.crest, START.cls); closeDialog(); UI.tab = 'board'; UI.room = UI.hero = UI.quest = null; UI.speed = 1; save(); enter(); },
};
function enter() { queue.length = 0; $('#app').hidden = false; if (!Hall.cv) Hall.init($('#hall')); Hall.reset(); Hall.size(); draw(); flush(); }

addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || BV.on) return; const a = b.dataset.a, keepUi = ['classbook', 'crest', 'founder', 'copy', 'doimport', 'rename'].includes(a);
  if (!b.matches('input')) Sfx.play('click'); A[a](b.dataset.v, b); if (S && !keepUi && !BV.on) { save(); draw(); }
});
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); if (!UI.lock) { closeDialog(); if (S) draw(); } });
$('#dlg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('#rn')) $('[data-a=dorename]').click(); });
addEventListener('keydown', e => { if (!S || BV.on || $('#dlg').open || e.target.matches('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); UI.speed = UI.speed ? 0 : UI.last || 1; drawTop(); } if ('123'.includes(e.key)) { UI.speed = [1, 3, 8][e.key - 1]; drawTop(); } if (UI.speed) UI.last = UI.speed; if (e.key === 'Escape') { A.back(); draw(); } });
addEventListener('pointerdown', () => { UI.held = true; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => setTimeout(() => { UI.held = false; }, 0));
addEventListener('pagehide', () => S && save()); document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(); });

let last = performance.now(), lt = 0, liveGoal = false;
function loop(n) {
  const dt = Math.min(.1, (n - last) / 1000); last = n;
  if (S && !BV.on && !$('#app').hidden) {
    const stop = $('#dlg').open; if (!stop && UI.speed) { let left = dt * UI.speed / HOUR; while (left > 0 && !S.event) { const s = Math.min(.1, left); tick(s); left -= s; } }
    if (!document.hidden) { Hall.update(dt, stop ? 0 : UI.speed); Hall.draw(); }
    if ((lt += dt) > .2) { lt = 0; live(); const g = !!goalDone(); if (g !== liveGoal) { liveGoal = g; drawGoal(); if (g) Sfx.play('coin'); } }
    if (UI.dirty && !UI.held) draw();
    if (!stop && (queue.length || S.event)) flush();
  }
  requestAnimationFrame(loop);
}
Sfx.init(); if (load()) enter(); else startDialog(); requestAnimationFrame(loop);
