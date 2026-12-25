import { Engine, LEVELS } from './engine.js';
import { INST, COMBOS, GROUPS, patch } from './instruments.js';
import { MAQAMAT, NOTES, Tuning, mod } from './maqam.js';
import { STYLES, CATS, LAYER_NAMES, PERF, perform, own, disown } from './rhythms.js';
import { Arranger, bandIO, players } from './arranger.js';
import { read } from './midi.js';
import { Player } from './player.js';
import { CREDITS } from './credits.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('tarab.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('tarab.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const tap = (el, fn) => { el.addEventListener('pointerdown', e => { e.preventDefault(); fn(e); }); el.addEventListener('click', e => { if (e.detail === 0) fn(e); }); };   // act on touch, not on lift

/* ---------- what is remembered ---------- */
const SOUND4 = (a, b, c, d) => [a, b || 'strings', c || 'nay', d || 'altosax'].map((id, i) => ({ id, vol: i ? .7 : .85, oct: 0, on: i === 0 }));
const FACTORY = [
  { slots: SOUND4('orchestra', 'violin'), style: 'maqsum', v: 1, maqam: 'rast', tonic: 0 }, { slots: SOUND4('chaabi', 'kamanja', 'banjo', 'ghaita'), style: 'chaabi', v: 2, maqam: 'bayati', tonic: 2 },
  { slots: SOUND4('kamanja', 'oud', 'chaabi'), style: 'marsaoui', v: 1, maqam: 'hijaz', tonic: 2 }, { slots: SOUND4('ala', 'oud', 'kamanja'), style: 'btayhi', v: 1, maqam: 'maya', tonic: 0 },
  { slots: SOUND4('gnawaf', 'guembri', 'flute'), style: 'gnawa68', v: 2, maqam: 'gnawa', tonic: 2 }, { slots: SOUND4('ghaita', 'nay', 'orchestra'), style: 'reggada', v: 2, maqam: 'kurd', tonic: 2 },
  { slots: SOUND4('strqanun', 'oud', 'nay'), style: 'khaliji', v: 2, maqam: 'sikah', tonic: 4 }, { slots: SOUND4('strnaysax', 'violin', 'qanun'), style: 'wahda', v: 1, maqam: 'nahawand', tonic: 0 }];
const S = { slots: FACTORY[0].slots, style: 'maqsum', v: 1, maqam: 'rast', tonic: 0, pc: null, names: 'do', first: 60, whites: 15, cat: 'sh', legato: true, slur: 0, echo: 1, feel: 4, orn: false, rash: false, hold: false, one: false, keepTempo: false, autoFill: true, runs: true, rmode: 'auto', sway: 1, hall: .9, a4: 440, transpose: 0, mix: {}, ...store.get('state', {}) };
if (S.feel !== 4) Object.assign(S, { feel: 4, legato: true, slur: 0, echo: 1, hall: 1, keepTempo: false });      // connected notes without a slide, every iqa' at its own tempo
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store.set('state', S), 400); };

/* ---------- the pieces ---------- */
const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPadOS */ }      // sound even with the mute switch on
const E = new Engine(ctx), T = new Tuning(), A = new Arranger(bandIO(E, { beat, change: () => later(drawArr) }), T), P = new Player(E, A, T, () => later(drawPressed));
const queue = new Set(); function later(fn) { if (!queue.size) requestAnimationFrame(() => { const q = [...queue]; queue.clear(); q.forEach(f => f()); }); queue.add(fn); }

/* ---------- transport ---------- */
$('vars').innerHTML = [...'ABCD'].map(c => `<button data-v="${'ABCD'.indexOf(c)}">${c}</button>`).join('');
const start = intro => { wake(); if (A.running) return; A.start(ctx.currentTime + .06, { intro }); pump(); };
tap($('play'), () => A.running ? A.stop(ctx.currentTime) : start(false)); tap($('intro'), () => start(true));
tap($('sync'), () => { wake(); P.sync = !P.sync; drawArr(); });
tap($('fillb'), () => A.ask('fill')); tap($('brk'), () => A.ask('brk')); tap($('end'), () => A.ask('end'));
$('vars').querySelectorAll('button').forEach(b => tap(b, () => { A.setVariation(+b.dataset.v); S.v = +b.dataset.v; save(); }));
// the tempo knob: turn it, or drag up and down; tap it twice for the usual tempo of the iqa'
{ const k = $('knob'); let q = null, last = 0; const set = b => A.setBpm(b);
  k.addEventListener('pointerdown', e => { e.preventDefault(); k.setPointerCapture(e.pointerId); const r = k.getBoundingClientRect(), n = performance.now(); q = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, x: e.clientX, y: e.clientY, bpm: A.bpm, moved: 0, again: n - last < 350 }; last = n; });
  k.addEventListener('pointermove', e => { if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.moved += Math.hypot(dx, dy); if (q.moved < 4) return; last = 0;
    const rx = q.x - q.cx, ry = q.y - q.cy, r = Math.hypot(rx, ry) || 1, ux = rx / r, uy = ry / r, out = dx * ux + dy * uy, round = (dy * ux - dx * uy) / Math.max(r, 24), far = r > 12;      // the movement, split into turning and pulling
    q.bpm = Math.max(36, Math.min(240, q.bpm + (far ? round * 14 + (out * ux - out * uy) * .28 : (dx - dy) * .28))); q.x = e.clientX; q.y = e.clientY; set(Math.round(q.bpm)); });
  for (const n of ['pointerup', 'pointercancel']) k.addEventListener(n, () => { if (q?.again && q.moved < 4) { set(A.style.bpm); last = 0; } q = null; });
  k.addEventListener('wheel', e => { e.preventDefault(); set(Math.round(A.bpm) - Math.sign(e.deltaY)); }, { passive: false });
  k.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); set(Math.round(A.bpm) + d); } }); }
let taps = []; tap($('tap'), () => { const n = performance.now(); taps = taps.filter(t => n - t < 2500); taps.push(n); if (taps.length > 2) { taps = taps.slice(-6); A.setBpm(Math.round(60000 * (taps.length - 1) / (taps.at(-1) - taps[0]))); } });
function beat(b) {
  setTimeout(() => {
    const L = $('lamps'); if (L.children.length !== b.beats) L.innerHTML = '<u></u>'.repeat(b.beats); [...L.children].forEach((u, i) => u.className = i === b.beat && A.running ? 'a' : '');
    const w = document.querySelector('#slist .wait s'); if (w) w.textContent = b.left || '';
  }, Math.max(0, (b.t - ctx.currentTime + (ctx.outputLatency || 0)) * 1000));
}
function pump() { const n = ctx.currentTime; if (ctx.state === 'running') { A.tick(n + .16); P.tick(n + .1); } }
setInterval(pump, 25);
function drawArr() {
  $('play').className = 'go' + (A.running ? ' on' : ''); $('play').innerHTML = A.running ? '<b lang="ar">وقف</b><i>Stop</i>' : '<b lang="ar">إيقاع</b><i>Start</i>';
  $('sync').classList.toggle('on', P.sync); { const b = Math.round(A.bpm), a = (b - 36) / 204 * 270; if ($('bpm').textContent !== '' + b || !$('knob').hasAttribute('aria-valuenow')) { $('bpm').textContent = b; $('knob').setAttribute('aria-valuenow', b); $('knob').querySelector('g').setAttribute('transform', `rotate(${a - 135})`); $('knob').querySelector('.fl').setAttribute('stroke-dasharray', `${a} 400`); } } if (!A.running) [...$('lamps').children].forEach(u => u.className = '');
  $('vars').querySelectorAll('button').forEach((b, i) => b.className = i === A.v ? 'on' : i === A.pend.v ? 'wait' : '');
  for (const [id, k] of [['fillb', 'fill'], ['brk', 'brk'], ['end', 'end']]) $(id).classList.toggle('wait', !!A.pend[k]);
  $('slist').querySelectorAll('[data-s]').forEach(b => { const on = b.dataset.s === A.style.id, w = A.pend.style?.id === b.dataset.s; b.className = w ? 'wait' : on ? 'on' : ''; const s = b.querySelector('s'); if (w && !s) b.insertAdjacentHTML('beforeend', `<s>${A.beatsLeft()}</s>`); else if (!w && s) s.remove(); });
  $('degs').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.pc === A.root)); if (S.style !== A.style.id) { S.style = A.style.id; save(); }
}

/* ---------- iqa'at ---------- */
function drawStyles() {
  $('cats').innerHTML = CATS.map(c => `<button data-c="${c.id}" class="${c.id === S.cat ? 'on' : ''}" title="${esc(c.en)}"><b lang="ar" style="font-size:13px">${c.ar}</b><i>${esc(c.en.replace(' and ', ', '))}</i></button>`).join('');
  $('slist').innerHTML = STYLES.filter(s => s.cat === S.cat).sort((a, b) => !!PERF.styles[b.id] - !!PERF.styles[a.id]).map(s => `<button data-s="${s.id}"><b lang="ar">${esc(s.ar)}</b><i>${PERF.styles[s.id] && s.cat !== 'my' ? '<em>MIDI</em> ' : ''}${esc(s.en)} · ${s.m.name.split(' ')[0]}</i></button>`).join('') + (S.cat === 'my' ? '<button id="addmid" class="add"><b lang="ar">أضف ملف</b><i>Add .mid or .sty files</i></button>' + (mine().length ? '<button id="delmid" class="add"><b lang="ar">احذف</b><i>Remove the one playing</i></button>' : '<p>Rhythms from MIDI files or Yamaha style files you own play here with the sounds of this keyboard. They stay on this iPad.</p>') : ''); drawArr();
}
$('cats').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { S.cat = b.dataset.c; save(); drawStyles(); } });
$('slist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'addmid') $('file').click(); else if (b.id === 'delmid') removeMine(); else pickStyle(b.dataset.s); });
// the player's own files: read here, kept on this device, never sent anywhere
function mine() { return store.get('mine', []); }
$('file').addEventListener('change', async e => {
  const bad = [], list = mine(); let last; for (const f of e.target.files) { try { const p = read(new Uint8Array(await f.arrayBuffer())), name = f.name.replace(/\.\w+$/, '').slice(0, 40), id = 'my:' + name; for (const k in p.sec) if (/^[ie]/.test(k)) delete p.sec[k]; const i = list.findIndex(x => x.id === id), x = { id, name, p }; if (i < 0) list.push(x); else list[i] = x; own(id, name, p); last = id; } catch (err) { bad.push(`${f.name}: ${err.message}`); } }
  e.target.value = ''; try { localStorage.setItem('tarab.mine', JSON.stringify(list)); } catch { bad.push('There is no room to keep more files: they play now but are gone when the app closes'); }
  drawStyles(); if (last) pickStyle(last); if (bad.length) sheet(`<h3>Could not add everything</h3>${bad.map(b => `<p>${esc(b)}</p>`).join('')}`);
});
function removeMine() { const id = (A.pend.style || A.style).id; if (!id.startsWith('my:')) return; if (A.running) A.stop(ctx.currentTime); store.set('mine', mine().filter(x => x.id !== id)); disown(id); A.setStyle(STYLES.find(s => s.cat === 'my')?.id || 'chaabi'); drawStyles(); }
function pickStyle(id) { const s = STYLES.find(x => x.id === id); needs(s); A.setStyle(id); }
const needs = s => [...(s.tk ? ['takes'] : []), 'percussion', 'strings', 'lowstrings', 'spiccato', 'qanun', s.bass, s.comp].filter(Boolean).forEach(i => E.load(i).catch(() => {}));

/* ---------- maqam and quarter tones ---------- */
const nm = pc => NOTES[S.names][mod(pc, 12)], half = c => c === 0 ? '' : c === -50 ? '½♭' : (c > 0 ? '+' : '−') + Math.abs(Math.round(c));
$('mlist').innerHTML = MAQAMAT.map(m => `<button data-m="${m.id}"><b lang="ar">${esc(m.ar)}</b><i>${esc(m.en)}</i></button>`).join('');
$('mlist').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMaqam(b.dataset.m); });
function setMaqam(id, tonic) { const m = MAQAMAT.find(x => x.id === id); S.maqam = id; S.tonic = tonic ?? m.on; S.pc = null; T.apply(m, S.tonic); tuned(); }
function tuned() { P.retune(); if (A.rootMode === 'auto' && !A.running) A.root = T.tonic; S.pc = { pc: [...T.pc], key: T.key }; save(); drawTuning(); drawArr(); }
function drawTuning() {
  $('tonics').innerHTML = [...Array(12)].map((_, i) => `<button data-t="${i}" class="${i === S.tonic ? 'on' : ''}">${nm(i)}</button>`).join('');
  $('mlist').querySelectorAll('button').forEach((b, i) => b.className = (MAQAMAT[i].id === S.maqam ? 'on ' : '') + (MAQAMAT[i].d.some(d => d % 100) || MAQAMAT[i].off ? 'q' : ''));
  const m = T.maqam; $('now').textContent = `${m.en}, ${nm(S.tonic)}${half(T.pc[S.tonic])}`;
  $('degs').innerHTML = T.scale.map(s => `<button data-pc="${s.pc}">${nm(s.pc)}${T.pc[s.pc] ? '<br>' + half(T.pc[s.pc]) : ''}</button>`).join(''); drawKeysState(); drawArr();
}
$('tonics').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMaqam(S.maqam, +b.dataset.t); });
$('rmode').innerHTML = [['auto', 'Auto'], ['pads', 'Pads'], ['left', 'Left hand']].map(([k, n]) => `<button data-r="${k}">${n}</button>`).join('');
$('rmode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) rootMode(b.dataset.r); });
function rootMode(m) { S.rmode = A.rootMode = m; P.split = m === 'left' ? 60 : null; if (m === 'left' && S.first >= 60) { S.first = 48; S.whites = Math.max(S.whites, 22); } if (m === 'auto' && !A.running) A.root = T.tonic; $('rmode').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.r === m)); save(); buildKeys(); drawArr(); }
$('degs').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (S.rmode === 'auto') rootMode('pads'); A.setRoot(+b.dataset.pc); if (!A.running) E.voice(A.style.bass, A.bassAt(0), ctx.currentTime, { g: .5, out: E.bus.bass, dur: .9 }); });

/* ---------- keyboard ---------- */
const WH = [0, 2, 4, 5, 7, 9, 11], isW = k => WH.includes(mod(k, 12)); let K = [], W = 80;
function buildKeys() {
  const w = $('keys').clientWidth; W = w / S.whites; K = []; let x = 0, k = S.first;
  for (let n = 0; n < S.whites; k++) { if (isW(k)) { K.push({ k, x: x * W, w: W, b: false }); x++; n++; } else if (x > 0) K.push({ k, x: x * W - W * .3, w: W * .6, b: true }); }
  $('keys').innerHTML = K.map(q => `<div class="k ${q.b ? 'b' : 'w'}" style="left:${q.x}px;width:${q.w}px"><svg viewBox="-50 -50 100 100"><use href="#star"/></svg><span></span></div>`).join('');
  const bw = Math.min(W * .485, 54); $('qs').innerHTML = K.map(q => `<button data-k="${q.k}" class="${q.b ? 'bk' : ''}" style="left:${q.x + q.w / 2 - bw / 2}px;width:${bw - 2}px"></button>`).join('');
  $('qs').className = W < 62 ? 'sm' : ''; K.forEach((q, i) => { q.el = $('keys').children[i]; q.q = $('qs').children[i]; }); $('oct').textContent = `${nm(0)}${Math.floor(S.first / 12) - 1}`; drawKeysState(); drawPressed();
}
function drawKeysState() {
  const inS = new Set(T.scale.map(s => s.pc)); K.forEach(q => {
    const pc = mod(q.k, 12), c = T.cents(q.k), base = `k ${q.b ? 'b' : 'w'}${inS.has(pc) ? ' s' : ''}${pc === S.tonic ? ' o' : ''}${c ? ' q' : ''}${P.split !== null && q.k < P.split ? ' low' : ''}`; q.base = base; q.el.className = base;
    q.el.lastChild.innerHTML = `${W > 44 || !q.b ? nm(pc) : ''}${c && !q.b ? '<br>' + half(c) : ''}`; q.q.className = (q.b ? 'bk' : '') + (c ? ' q' : ''); q.q.innerHTML = nm(pc) + (c ? '<br>' + half(c) : ''); q.q.setAttribute('aria-label', `Quarter tone on ${nm(pc)}`);
  }); drawPressed();
}
function drawPressed() { const on = new Set([...P.down.values(), ...P.latched].map(d => d.key)); K.forEach(q => { const c = q.base + (on.has(q.k) ? ' p' : ''); if (q.el.className !== c) q.el.className = c; }); }
let box; const keyAt = (e, last) => {
  const x = e.clientX - box.left, y = e.clientY - box.top;
  if (last !== undefined) { const q = K.find(z => z.k === last); if (q && x > q.x - 7 && x < q.x + q.w + 7 && (q.b ? y < box.height * .66 : y > box.height * .58)) return q; }   // a little grip, so vibrato does not slip off
  if (y < box.height * .61) { const b = K.find(q => q.b && x >= q.x - 2 && x < q.x + q.w + 2); if (b) return b; } return K.find(q => !q.b && x >= q.x && x < q.x + q.w);
};
const kb = $('keys'), touch = new Map();
kb.addEventListener('pointerdown', e => { e.preventDefault(); wake(); box = kb.getBoundingClientRect(); const q = keyAt(e); if (!q) return; try { kb.setPointerCapture(e.pointerId); } catch { /* synthetic */ } const y = (e.clientY - box.top) / (box.height * (q.b ? .61 : 1)); touch.set(e.pointerId, { y: e.clientY, k: q.k }); P.press(e.pointerId, q.k, .68 + .32 * Math.min(1, Math.max(0, y))); if (A.running) pump(); });
kb.addEventListener('pointermove', e => { const s = touch.get(e.pointerId); if (!s) return; const q = keyAt(e, s.k); if (q && q.k !== s.k) { s.k = q.k; s.y = e.clientY; P.slide(e.pointerId, q.k); } else { const d = Math.abs(e.clientY - s.y); if (d > 8) P.express(e.pointerId, Math.min(3.2, 1 + (d - 8) / 32)); } });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) kb.addEventListener(n, e => { if (touch.delete(e.pointerId)) P.release(e.pointerId); });
const oct = d => { S.first = Math.max(24, Math.min(84, S.first + 12 * d)); save(); buildKeys(); }; tap($('od'), () => oct(-1)); tap($('ou'), () => oct(1));
const Z = [8, 10, 12, 15, 17, 22, 29], zoom = d => { S.whites = Z[Math.max(0, Math.min(Z.length - 1, Z.indexOf(S.whites) + d))] || 15; save(); buildKeys(); }; tap($('kz'), () => zoom(-1)); tap($('kZ'), () => zoom(1));
// quarter-tone strip: tap = half flat on/off, keep the finger down = fine tuning of that key
let qh; $('qs').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const k = +b.dataset.k; let long = false; qh = setTimeout(() => { long = true; fine(k, b); }, 420); const up = () => { clearTimeout(qh); if (!long) { T.toggle(k, S.one); tuned(); } removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); });
function fine(k, b) {
  const p = $('pop'), r = b.getBoundingClientRect(), draw = () => { const c = T.cents(k); p.innerHTML = `<b>${nm(k)} ${c ? (c > 0 ? '+' : '−') + Math.abs(c) + ' cents' : 'natural'}</b><input id="fc" type="range" min="-100" max="100" step="5" value="${c}" aria-label="Fine tuning in cents"><div><button data-c="0">0</button><button data-c="-50">½♭</button><button data-c="50">½♯</button><button data-one="0" class="${S.one ? '' : 'on'}">All octaves</button><button data-one="1" class="${S.one ? 'on' : ''}">This key</button></div>`; };
  draw(); p.hidden = false; p.style.left = Math.max(8, Math.min(innerWidth - 308, r.left - 130)) + 'px'; p.style.bottom = innerHeight - r.top + 8 + 'px';
  p.oninput = e => { T.set(k, +e.target.value, S.one); tuned(); p.querySelector('b').textContent = `${nm(k)} ${half(+e.target.value) || 'natural'}`; }; p.onclick = e => { const q = e.target.closest('button'); if (!q) return; if (q.dataset.one) S.one = q.dataset.one === '1'; else T.set(k, +q.dataset.c, S.one); tuned(); draw(); };
}
addEventListener('pointerdown', e => { if (!$('pop').hidden && !e.target.closest('#pop, #echob')) $('pop').hidden = true; }, true);
for (const [id, k] of [['legato', 'legato'], ['orn', 'orn'], ['rash', 'rash'], ['hold', 'hold']]) { const draw = () => { $(id).classList.toggle('on', S[k]); if (k === 'hold') P.setHold(S[k]); else P[k] = S[k]; }; tap($(id), () => { S[k] = !S[k]; save(); draw(); }); draw(); }

/* ---------- sounds ---------- */
function drawSlots() {
  $('slots').innerHTML = S.slots.map((s, i) => { const d = patch(s.id); return `<div class="slot ${s.on ? '' : 'off'} ${E.ready(i) ? '' : 'busy'}" data-i="${i}"><button class="pw ${s.on ? 'on' : ''}" aria-label="Sound ${i + 1} on or off">${i + 1}</button><button class="nm"><b lang="ar">${esc(d.ar)}</b><i>${esc(d.en)}</i></button><div class="rt"><button class="oc" aria-label="Octave">${s.oct > 0 ? '+' : ''}${s.oct}</button><input id="sv${i}" type="range" min="0" max="1" step=".01" value="${s.vol}" aria-label="Volume of sound ${i + 1}"></div></div>`; }).join('');
}
const slot = i => { E.setSlot(i, S.slots[i]); save(); };
$('slots').addEventListener('click', e => { const el = e.target.closest('.slot'); if (!el) return; const i = +el.dataset.i, s = S.slots[i]; if (e.target.closest('.pw')) { s.on = !s.on; slot(i); drawSlots(); } else if (e.target.closest('.oc')) { s.oct = s.oct === 1 ? -1 : s.oct + 1; slot(i); drawSlots(); } else if (e.target.closest('.nm')) picker(i); });
$('slots').addEventListener('input', e => { const i = +e.target.closest('.slot').dataset.i; S.slots[i].vol = +e.target.value; slot(i); });
E.onload = () => later(() => { drawSlots(); });
function sheet(html) { const s = $('sheet'); s.innerHTML = `<button class="x">Close</button>` + html; s.hidden = false; s.scrollTop = 0; s.oninput = s.onclick = null; s.querySelector('.x').onclick = () => { s.hidden = true; $('mixb').classList.remove('on'); }; return s; }
function picker(i) {
  const draw = () => sheet(`<h3>Sound ${i + 1}: play the keys to try it</h3>` + GROUPS.map(g => `<h3><span lang="ar">${g.ar}</span> ${g.en}</h3><div class="pick">${g.ids.map(id => { const d = patch(id); return `<button data-p="${id}" class="${id === S.slots[i].id ? 'on' : d.star ? 'star' : ''}"><b lang="ar">${esc(d.ar)}</b><i>${esc(d.en)}</i></button>`; }).join('')}</div>`).join(''));
  const s = draw(); s.addEventListener('click', s.pick = e => { const b = e.target.closest('[data-p]'); if (!b || s.pickI !== i) return; S.slots[i].id = b.dataset.p; S.slots[i].on = true; slot(i); s.querySelectorAll('[data-p]').forEach(q => q.className = q === b ? 'on' : q.dataset.p === 'orchestra' ? 'star' : ''); drawSlots(); }); s.pickI = i;
}

/* ---------- mixer and settings ---------- */
const BUS = [['perc', 'الإيقاع', 'All percussion'], ['bass', 'الباص', 'Bass'], ['comp', 'النقر', 'Oud / banjo comping'], ['pad', 'خلفية وترية', 'String background'], ['stab', 'ضربات وترية', 'String answers']], LV = Object.fromEntries(LEVELS);
// two main volumes, the sounds under the fingers (lead) and the whole rhythm section (band), and under the second one a level for each of its parts
const mixOf = k => S.mix[k] ?? 1, setMix = (k, x) => { S.mix[k] = x; if (k === 'band') BUS.forEach(b => setMix(b[0], mixOf(b[0]))); else E.set(k, (LV[k] ?? 1) * x * x * (BUS.some(b => b[0] === k) ? mixOf('band') ** 2 : 1)); drawVol(); save(); };
const drawVol = () => { for (const k of ['lead', 'band']) for (const el of [$('v-' + k), $('r-' + k)]) if (el && +el.value !== mixOf(k)) { el.value = mixOf(k); if (el.nextElementSibling?.tagName === 'OUTPUT') el.nextElementSibling.textContent = Math.round(mixOf(k) * 100); } };
for (const k of ['lead', 'band']) $('v-' + k).addEventListener('input', e => setMix(k, +e.target.value));
const rowH = (k, ar, en, v, min = 0, max = 1.4, st = .02, f = x => Math.round(x * 100)) => `<label><span><span lang="ar">${ar}</span> ${esc(en)}</span><input type="range" data-k="${k}" id="r-${k}" min="${min}" max="${max}" step="${st}" value="${v}"><output>${f(v)}</output></label>`;
function mixer() {
  const seg = (k, opts, v) => opts.map(([x, n]) => `<button data-o="${k}" data-x="${x}" class="${String(v) === String(x) ? 'on' : ''}">${n}</button>`).join('');
  const s = sheet(`<h3>Volume: your sounds and the rhythm</h3><div class="cols">${rowH('lead', 'الأصوات', 'Sounds (what you play)', mixOf('lead'))}${rowH('band', 'الإيقاع', 'Rhythm (the whole band)', mixOf('band'))}</div><h3>Inside the rhythm</h3><div class="cols">${BUS.map(b => rowH(b[0], b[1], b[2], mixOf(b[0]))).join('')}</div><h3>Percussion of ${esc(A.style.en)}</h3><div class="cols">${players(A.style).map(l => rowH(l, ...LAYER_NAMES[l], mixOf(l))).join('')}</div>
  <h3>Feel and space</h3><div class="cols">${rowH('sway', 'ميلان', 'Groove (sway of the rhythm)', S.sway, 0, 2, .05)}${rowH('slur', 'ربط', 'Slide between notes', S.slur, 0, 2.5, .05)}${rowH('hall', 'قاعة', 'Hall', S.hall, 0, 2, .05)}${rowH('echo', 'صدى', 'Echo', S.echo, 0, 3, .05)}${rowH('a4', 'دوزان', 'Tuning of La (Hz)', S.a4, 430, 450, 1, x => x)}${rowH('transpose', 'تصوير', 'Transpose (half tones)', S.transpose, -12, 12, 1, x => (x > 0 ? '+' : '') + x)}</div>
  <h3>When the iqa' changes</h3><div class="opt">${seg('keepTempo', [['false', 'Glide to its usual tempo'], ['true', 'Keep my tempo']], S.keepTempo)}</div>
  <div class="opt">${seg('autoFill', [['true', 'Fill before each variation'], ['false', 'No fill']], S.autoFill)} ${seg('runs', [['true', 'String answers on'], ['false', 'Off']], S.runs)}</div>
  <h3>Note names</h3><div class="opt">${seg('names', [['do', 'Do Ré Mi'], ['abc', 'C D E'], ['ar', 'دو ري مي']], S.names)}</div>
  <h3>Setups 1 to 8</h3><p>Tap a number to call it up. Keep your finger on a number to store everything you hear now under it.</p><div class="opt"><button id="fac">Restore the original 8 setups</button><button id="panic">Stop all notes</button></div>
  <h3>Playing chords with five fingers</h3><p>If the iPad jumps to another app while you play, turn off Settings, Multitasking &amp; Gestures, Four &amp; Five Finger Gestures. Bluetooth speakers and headphones add a delay; use the iPad speakers or a cable for playing.</p>
  <h3>About the sounds and rhythms</h3>${CREDITS}`);
  $('mixb').classList.add('on');
  s.oninput = e => { const k = e.target.dataset.k, x = +e.target.value; if (!k) return; e.target.nextElementSibling.textContent = k === 'a4' ? x : k === 'transpose' ? (x > 0 ? '+' : '') + x : Math.round(x * 100); if (['sway', 'hall', 'echo', 'slur', 'a4', 'transpose'].includes(k)) { S[k] = x; applySet(); P.retune(); save(); } else setMix(k, x); };
  s.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) { const k = b.dataset.o, x = b.dataset.x; S[k] = x === 'true' ? true : x === 'false' ? false : x; s.querySelectorAll(`[data-o="${k}"]`).forEach(q => q.classList.toggle('on', q === b)); applySet(); save(); if (k === 'names') { buildKeys(); drawTuning(); } } if (b.id === 'panic') P.panic(); if (b.id === 'fac') { store.set('regs', null); b.textContent = 'Restored'; } };
}
tap($('mixb'), () => { if ($('mixb').classList.contains('on')) { $('sheet').hidden = true; $('mixb').classList.remove('on'); } else mixer(); });
function applySet() { A.sway = S.sway; A.keepTempo = S.keepTempo; A.autoFill = S.autoFill; A.runs = S.runs; T.a4 = S.a4; T.transpose = S.transpose; E.wet.gain.value = S.hall; E.setEcho(S.echo); P.slur = S.slur; drawEcho(); }

/* ---------- echo, one tap away ---------- */
const drawEcho = () => { $('echob').lastChild.textContent = S.echo ? `Echo ${Math.round(S.echo * 100)}` : 'Echo off'; $('echob').classList.toggle('on', S.echo > 0); };
function echoPop() {
  const p = $('pop'), r = $('echob').getBoundingClientRect(), Q = [['Off', 0], ['Light', .5], ['Medium', 1], ['Strong', 2]];
  const row = (k, ar, en, max) => `<label for="p-${k}"><span lang="ar">${ar}</span> ${en}</label><input type="range" id="p-${k}" data-k="${k}" min="0" max="${max}" step=".05" value="${S[k]}">`;
  p.innerHTML = `${row('echo', 'صدى', 'Echo', 3)}<div>${Q.map(([n, x]) => `<button data-x="${x}">${n}</button>`).join('')}</div>${row('hall', 'قاعة', 'Hall', 2)}`;
  const mark = () => { p.querySelectorAll('[data-x]').forEach(b => b.classList.toggle('on', +b.dataset.x === S.echo)); drawEcho(); applySet(); save(); }; mark();
  p.hidden = false; p.style.left = Math.max(8, Math.min(innerWidth - 308, r.left - 90)) + 'px'; p.style.bottom = innerHeight - r.top + 8 + 'px';
  p.oninput = e => { S[e.target.dataset.k] = +e.target.value; mark(); }; p.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { S.echo = +b.dataset.x; $('p-echo').value = S.echo; mark(); } };
}
let echoOpen = false; $('echob').addEventListener('pointerdown', () => { echoOpen = !$('pop').hidden && !!$('p-echo'); }, true); tap($('echob'), () => { if (echoOpen) { $('pop').hidden = true; echoOpen = false; } else echoPop(); });

/* ---------- setups 1 to 8 ---------- */
$('regs').innerHTML = [...Array(8)].map((_, i) => `<button data-i="${i}" aria-label="Setup ${i + 1}">${i + 1}</button>`).join('');
const regs = () => store.get('regs', null) || structuredClone(FACTORY);
$('regs').querySelectorAll('button').forEach((b, i) => { let h, long; b.addEventListener('pointerdown', e => { e.preventDefault(); long = false; h = setTimeout(() => { long = true; const r = regs(); r[i] = structuredClone({ slots: S.slots, style: (A.pend.style || A.style).id, v: A.v, bpm: Math.round(A.bpm), maqam: S.maqam, tonic: S.tonic, pc: S.pc, mix: S.mix }); store.set('regs', r); b.textContent = '✓'; setTimeout(() => b.textContent = i + 1, 900); }, 650); }); b.addEventListener('pointerup', () => { clearTimeout(h); if (!long) recall(i); }); b.addEventListener('pointercancel', () => clearTimeout(h)); b.addEventListener('click', e => { if (e.detail === 0) recall(i); }); });
function recall(i) {
  const r = regs()[i]; S.slots = structuredClone(r.slots); S.slots.forEach((_, n) => slot(n)); drawSlots(); const st = STYLES.find(s => s.id === r.style) || STYLES[0]; S.cat = st.cat; pickStyle(st.id); if (r.bpm && !A.running) A.setBpm(r.bpm);
  if (A.running && A.pend.style) { if (r.v !== A.v) A.pend.v = r.v; } else A.setVariation(r.v); setMaqam(r.maqam, r.tonic); if (r.pc) { T.pc.set(r.pc.pc); T.key = { ...r.pc.key }; tuned(); } if (r.mix) { S.mix = { ...r.mix, lead: mixOf('lead'), band: mixOf('band') }; applyMix(); } drawStyles(); $('regs').querySelectorAll('button').forEach((b, n) => b.classList.toggle('on', n === i)); $('sheet').hidden = true; $('mixb').classList.remove('on');
}
const applyMix = () => { setMix('lead', mixOf('lead')); for (const b of BUS) setMix(b[0], mixOf(b[0])); for (const l in LAYER_NAMES) setMix(l, mixOf(l)); };

/* ---------- recording to a file ---------- */
let mr = null, dest = null; tap($('rec'), () => {
  if (mr) { mr.stop(); mr = null; $('rec').classList.remove('on'); $('rec').lastChild.textContent = 'Record'; return; } if (!window.MediaRecorder) { $('rec').lastChild.textContent = 'Not on this iPad'; return; }
  if (!dest) { dest = ctx.createMediaStreamDestination(); E.master.connect(dest); } const type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = [], r = mr = new MediaRecorder(dest.stream, { mimeType: type, audioBitsPerSecond: 192000 });
  r.ondataavailable = e => parts.push(e.data); r.onstop = () => { const f = new File(parts, `tarab-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.${type === 'audio/mp4' ? 'm4a' : 'webm'}`, { type }), u = URL.createObjectURL(f); const s = sheet(`<h3>Your recording</h3><audio controls src="${u}" style="width:100%;margin:8px 0"></audio><div class="opt"><button id="keep">Save or share</button></div>`); s.querySelector('#keep').onclick = async () => { if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* closed */ } } else { const a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); } }; };
  r.start(); $('rec').classList.add('on'); $('rec').lastChild.textContent = 'Stop';
});

/* ---------- MIDI keyboard and computer keys ---------- */
navigator.requestMIDIAccess?.().then(m => { const hook = () => m.inputs.forEach(i => i.onmidimessage = ({ data: [s, k, v] }) => { const c = s & 240; if (c === 144 && v) P.press('m' + k, k, .4 + v / 127 * .6); else if (c === 128 || (c === 144 && !v)) P.release('m' + k); else if (c === 176 && k === 64) P.setHold(v > 63); else if (c === 224) E.setBend(((v << 7 | k) - 8192) / 4096); }); hook(); m.onstatechange = hook; }).catch(() => {});
const PC = 'awsedftgyhujkolp'; addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.target.tagName === 'INPUT') return; if (e.code === 'Space') { e.preventDefault(); return A.running ? A.stop(ctx.currentTime) : start(false); } const i = PC.indexOf(e.key); if (i >= 0) { wake(); P.press('c' + e.key, 60 + i); } }); addEventListener('keyup', e => P.release('c' + e.key));

/* ---------- waking, sleeping, sizing ---------- */
let lock; function wake() { if (ctx.state !== 'running') ctx.resume(); if (!lock && navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { lock = l; l.onrelease = () => lock = null; }).catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (A.running) A.stop(ctx.currentTime); P.panic(); touch.clear(); A.heard = []; } });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
new ResizeObserver(() => { if (Math.abs($('keys').clientWidth / S.whites - W) > .2) buildKeys(); }).observe($('keys'));

/* ---------- start ---------- */
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
$('tip').textContent = standalone ? '' : 'On iPad: Share, then Add to Home Screen, to play full screen.';
if ('serviceWorker' in navigator && !/^(localhost|127)/.test(location.hostname) || location.search.includes('sw')) { 
  // a newer version takes over when the app is opened, never once playing has begun (then it waits for the next opening)
  let begun = false; $('go').addEventListener('click', () => { begun = true; }, true); const had = !!navigator.serviceWorker?.controller;
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (had && !begun) location.reload(); });
  navigator.serviceWorker?.register('sw.js').then(r => { const swap = () => { if (had && !begun) r.waiting?.postMessage('go'); }; swap(); r.addEventListener('updatefound', () => { const n = r.installing; n?.addEventListener('statechange', () => { if (n.state === 'installed') swap(); }); }); }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {}); navigator.serviceWorker?.ready.then(() => { $('tip').textContent += ' Everything is stored: it now also plays without internet.'; }); }
if (S.pc) { T.apply(MAQAMAT.find(m => m.id === S.maqam) || MAQAMAT[0], S.tonic); T.pc.set(S.pc.pc); T.key = { ...S.pc.key }; } else T.apply(MAQAMAT.find(m => m.id === S.maqam) || MAQAMAT[0], S.tonic);
for (const x of mine()) own(x.id, x.name, x.p);
A.setStyle(STYLES.some(s => s.id === S.style) ? S.style : 'chaabi'); A.v = S.v; S.cat = STYLES.find(s => s.id === A.style.id).cat; applySet(); drawStyles(); buildKeys(); rootMode(S.rmode === 'pads' ? 'auto' : S.rmode); drawTuning(); drawSlots();
(async () => {
  try {
    const midi = fetch('midi.json').then(r => r.json()).then(d => { perform(d); drawStyles(); }); await E.init(); await midi; applyMix(); S.slots.forEach((s, i) => E.setSlot(i, s)); needs(A.style);
    const must = [...new Set(['percussion', A.style.bass, ...S.slots.filter(s => s.on).flatMap(s => patch(s.id).parts.map(p => p.i))])]; let n = 0; const show = () => $('load').textContent = `Loading sounds ${Math.round(n / must.length * 100)}%`; show();
    await Promise.all(must.map(i => E.load(i).then(() => { n++; show(); }))); $('load').textContent = 'Tap to play'; $('go').disabled = false;
  } catch (e) { $('load').textContent = 'Sounds did not load. Tap to retry'; $('go').disabled = false; $('go').onclick = () => location.reload(); console.error(e); return; }
  $('go').onclick = () => { wake(); $('start').remove(); };
})();
window.tarab = { PERF, E, A, T, P, S, ctx, recall, setMaqam, pickStyle, INST, COMBOS };
