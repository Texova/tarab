// The rhythm section. It keeps one unbroken beat: whatever changes (iqa', variation, tempo relation,
// maqam, bass note), the change lands on a bar line of that same beat.
import { STYLES, LAYERS, STROKES, PLAYERS, HANDS, PERF, GROUP, performance, parse, pick } from './rhythms.js';
import { mod } from './maqam.js';

const cache = new Map();
/** all strokes and notes of a style's variation, ready to look up by bar and step */
export function compile(style, v) {
  const key = style.id + v; if (cache.has(key)) return cache.get(key);
  const out = { layers: {}, lead: null };
  for (const l of LAYERS) { const b = parse(pick(style[l], v), style.m); if (b) { out.layers[l] = b; out.lead ||= l; } }
  for (const k of ['bs', 'cp', 'st']) {
    const bars = parse(pick(style[k], v), style.m); if (!bars) continue;
    const all = bars.flatMap((b, i) => b.map(([s, c]) => [i * style.m.n + s, c])), len = bars.length * style.m.n;   // each note lasts until the next one
    out[k] = bars.map((b, i) => b.map(([s, c]) => { const at = i * style.m.n + s, nx = all.find(a => a[0] > at); return [s, c, (nx ? nx[0] : len + all[0][0]) - at]; }));
  }
  cache.set(key, out); return out;
}
/** the strokes (or bass notes) of a performance, sorted into beats. A stroke a little ahead of the beat still belongs to it */
const EARLY = .04, byBeat = new WeakMap();
function beatsOf(sec, k = 'ev') { let m = byBeat.get(sec); if (!m) byBeat.set(sec, m = {}); return m[k] ||= (sec[k] || []).reduce((a, e) => ((a[Math.floor(e[0] + EARLY)] ||= []).push(e), a), []); }
/** every instrument heard in this iqa' */
export function players(style) { if (GROUP[style.id]) return ['grp']; const P = PERF.styles[style.id], on = P ? new Set(Object.values(P).flat().flatMap(s => s.ev?.map(e => e[1]) || [])) : compile(style, 3).layers; return LAYERS.filter(l => P ? on.has(l) : on[l]); }
/** a source of chance that always tells the same story for the same name: every iqa' keeps its own figures */
function fate(name) { let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const at = (bars, bar, step) => bars ? bars[bar % bars.length].filter(e => e[0] === step) : [];
// one beat of fill, by how the beat divides
const FILL = { 6: ['T.k.T.', 'TkTkTk', 'D.T.kk', 'T.kkTk', 'TkkTkk'], 4: ['T.kk', 'TkTk', 'D.Tk', 'TTkk', 'T.TT'], end6: ['T.T.TT', 'TkTkTT', 'S.TkTT'], end4: ['T.TT', 'TkTT', 'TTTT'] };
const AS = { ben: { k: 't', K: 't' }, taa: { k: 't', K: 'T', S: 'T' }, tar: { D: 'T', k: 't', K: 't', S: 'T' }, tbl: { k: 't', K: 't', S: 'T' }, qrq: { D: 'A', T: 'A', S: 'A', k: 'b', K: 'b' }, riq: { k: 't', K: 't' } };

export class Arranger {
  /** io: { perc(layer, char, t, level), note(role, inst, pitch, t, dur, level), pad(pitches, t, level), beat(info), change() } */
  constructor(io, tuning, rnd = Math.random) {
    Object.assign(this, { io, tuning, rnd, running: false, style: STYLES[0], v: 0, bpm: STYLES[0].bpm, sway: 1, pend: {}, keepTempo: true, autoFill: true, runs: true, level: { bass: 1, comp: 1, pad: 1, stab: 1 } });
    this.drift = {}; this.rootMode = 'auto'; this.root = 0; this.heard = []; this.glide = null;
  }
  get beats() { return this.style.m.n / this.style.m.s; }

  start(t, { intro = false } = {}) {
    Object.assign(this, { running: true, next: t, step: 0, bar: 0, count: 0, fill: null, pend: this.pend.style ? { style: this.pend.style } : {}, special: intro ? 'intro' : null, padKey: '', glide: null });
    if (this.pend.style) { this.style = this.pend.style; this.bpm = this.style.bpm; this.pend = {}; }
    if (this.rootMode !== 'pads') this.root = this.rootMode === 'auto' ? this.tuning.tonic : this.root;
    this.io.change();
  }
  stop(t, ring) { if (!ring) this.io.hush?.(); this.running = false; this.pend = {}; this.fill = null; this.io.pad([], t, 0); this.io.change(); }

  /** ask for another iqa'. While playing it is prepared now and enters on the next bar line that leaves room for a proper lead-in */
  setStyle(id) {
    const st = STYLES.find(s => s.id === id); if (!st) return;
    if (!this.running) { this.style = st; this.bpm = st.bpm; this.pend = {}; } else if (st === this.style) { delete this.pend.style; } else this.pend.style = st;
    this.io.change();
  }
  setVariation(v) { if (!this.running || v === this.v) { this.v = v; delete this.pend.v; } else this.pend.v = v; this.io.change(); }
  ask(what) { if (this.running) { this.pend[what] = true; this.io.change(); } }                       // fill, brk, end
  setBpm(b) { this.bpm = Math.min(240, Math.max(36, b)); this.glide = null; this.io.change(); }
  /** beats until a requested change enters (for the countdown on the button) */
  beatsLeft() { const s = this.style.m.s, left = (this.style.m.n - this.step) / s; return Math.ceil(this.fits() ? left : left + this.beats); }
  fillLen() { return this.beats >= 4 ? 2 : 1; }
  fits() { return !!this.fill || this.step <= this.style.m.n - this.fillLen() * this.style.m.s; }

  /** where in time a step falls inside its beat. Measured from real qraqeb playing: the three strokes of a ternary beat fall at
      0, 43 and 72 % (not 33 and 67), a gallop. Chaabi, swaken and dakka songs: the second stroke late, at 37 to 38 %, the third early, at 61 to 68 %.
      Binary styles swing late. */
  warp(x, s, sway) {
    const k = sway * this.sway; if ((!k && !PERF.styles[this.style.id] && !this.grp) || x === 0) return x;
    const P = s === 6 && this.grp ? [[0, 0], [1 / 3, 1 / 3 + .027 * this.sway], [2 / 3, 2 / 3 + .023 * this.sway], [1, 1]] : s === 6 && PERF.styles[this.style.id] ? [[0, 0], [1 / 3, 1 / 3 + .042 * this.sway], [2 / 3, 2 / 3 + .05 * this.sway], [1, 1]] : s === 6 ? [[0, 0], [1 / 3, 1 / 3 + .095 * k], [2 / 3, 2 / 3 + (sway < .6 ? -.04 : .055) * k], [1, 1]] : this.style.gallop ? [[0, 0], [.25, .25 + .04 * k], [.5, .5 + .04 * k], [.75, .75 - .06 * k], [1, 1]] : [[0, 0], [.25, .25 + .035 * k], [.5, .5], [.75, .75 + .035 * k], [1, 1]];
    for (let i = 1; i < P.length; i++) if (x <= P[i][0] + 1e-9) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (x - a) / (c - a) * (d - b); }
    return x;
  }
  /** how far a place inside the beat moves away from where it was written, for a group take: the lilt of the 6/8 is in the takes already */
  bump(x, s) { if (s === 6) { const k = this.sway - 1; return x <= 0 ? 0 : x < .36 ? x / .36 * .027 * k : x < .69 ? (.027 - (x - .36) / .33 * .004) * k : (1 - x) / .31 * .023 * k; } return x > 0 && x < 1 ? this.warp(x, 4, this.style.sway) - x : 0; }
  /** the group takes of this iqa' and variation, as an endless row of beats; null while they are still being fetched */
  plan(style = this.style, v = this.v) {
    const W = GROUP[style.id]?.[v]; if (!W || !this.io.group) return null; const key = style.id + v, P = this.plans ??= {}, T = W.map(x => this.io.group(x.n)); if (T.some(t => !t)) return null;
    return P[key] ||= W.map(({ half }, i) => { const t = T[i], N = t.bars.length, split = GROUP[style.id].some(q => q.some(x => x.half && x.n === t.n)), top = t.load.indexOf(Math.max(...t.load)), h = Math.min(4, N);
      return { n: t.n, seq: split && !i && W.length < 2 ? Array.from({ length: 4 }, (_, k) => half ? N - h + k % h : k % h) : [...Array(7).keys()].map(k => (k + i * 3) % N).concat(top) }; });      // the busiest bar turns the phrase of eight around
  }
  /** one beat of the group: every stroke where the take has it, stretched or drawn together to the tempo of the moment */
  group(beat, t0, spb, inFill, end) {
    const PL = this.grp, F = inFill && this.fill.grp, at = Math.floor(this.step / this.style.m.s), s = this.style.m.s;
    PL.forEach((P, i) => {
      if (F && i) return; const name = F ? F.n : P.n, T = this.io.group(name); if (!T) return; const bar = F ? F.bar : P.seq[Math.floor(beat / 4) % P.seq.length], b = F ? 4 - (end - at) : beat % 4, last = F && end - at === 1;
      const r = 60 / spb / T.bpm, rate = Math.max(.87, Math.min(1.12, r ** .4)), lv = this.arc(this.step, this.style.m.n, s) * (i ? .56 : PL.length > 1 ? .9 : 1), play = (e, x, nx, g) => this.io.stroke(T, e, t0 + x * spb, (nx - x) * spb, rate, g);
      if (last) {                                                        // the group's hardest strokes, one on every place: all hands together into the next bar
        const hard = T.bars[bar].flat().filter(e => e[2] > 60).sort((p, q) => q[3] - p[3]).slice(0, 5), q = this.fill.s2 === 6 ? [0, .36, .69, 1] : [0, .25, .5, .75, 1]; if (hard.length) { for (let k = 0; k < q.length - 1; k++) play(hard[(k * 2 + this.count) % hard.length], q[k], q[k + 1], 1 + .06 * k); return; }
      }
      const E = T.bars[bar][Math.max(0, b)], nb = b < 3 ? T.bars[bar][b + 1] : T.bars[F ? bar : P.seq[(Math.floor(beat / 4) + 1) % P.seq.length]][0], X = E.map(e => e[0] + this.bump(e[0], s)); E.forEach((e, k) => play(e, X[k], k + 1 < E.length ? X[k + 1] : 1 + Math.min(.1, nb[0][0]), lv));
    });
  }
  /** a hard, deep stroke of the group for a break or an ending */
  big() { const T = this.io.group(this.grp[0].n); let best = null; for (const e of T.bars.flat(2)) if (e[2] > 90 && (!best || e[3] * .5 + e[4] > best[3] * .5 + best[4])) best = e; return best && [T, best]; }
  tick(until) { let guard = 4000; while (this.running && this.next < until && guard--) this.doStep(); }

  doStep() {
    if (this.step === 0) { this.barLine(); if (!this.running) return; }
    if (this.step % this.style.m.s === 0) { this.spb = 60 / this.bpm; if (!this.grp && !this.fill) this.grp = this.plan(); }                                     // the tempo knob is heard from the next beat on, everyone together
    const { style, step } = this, { n, s } = style.m, spb = this.spb, t0 = this.next, C = compile(style, this.v), bar = this.bar;
    const x = (step % s) / s, t = t0 + (this.warp(x, s, style.sway) - x) * spb, sp = this.special, onBeat = step % s === 0, beat = Math.floor(step / s), perf = performance(style.id, this.v);
    if (onBeat) {
      this.io.tempo?.(this.bpm, s === 6);
      this.io.beat({ t: t0, beat: step / s, beats: Math.ceil(n / s), bar: this.count, left: this.pend.style ? this.beatsLeft() : 0 });
      if (this.glide) { const d = this.glide - this.bpm, m = this.bpm * .035; this.bpm = Math.abs(d) < 1 ? this.glide : this.bpm + Math.max(-m, Math.min(m, d * .22)); if (this.bpm === this.glide) this.glide = null; }
    }
    if (step && step === Math.floor(n / s / 2) * s && n / s >= 4) this.follow(t0);
    // decide on a lead-in while there is still room for it
    const fl = this.fillLen() * s;
    // the player's own fill starts on the very next beat and runs to the end of the bar, as on an arranger keyboard
    if ((perf || this.grp) && !this.fill && onBeat && this.pend.fill && step < n - fl && !sp) this.fill = this.makeFill(C, step);
    if (!this.fill && step === n - fl && (this.pend.fill || this.pend.style || this.pend.end || (this.pend.v !== undefined && this.autoFill) || sp === 'intro' || sp === 'brk')) this.fill = this.makeFill(C, step);
    const inFill = this.fill && step >= this.fill.from, silent = sp === 'brk' && step > 0, lively = [.45, .75, 1, 1.25][this.v];
    if (this.grp) { if (onBeat && (!silent || inFill)) { const B = sp === 'brk' && !inFill && this.big(); if (B) this.io.stroke(B[0], B[1], t0, .5, 1, 1.15); else this.group(bar * Math.round(n / s) + beat, t0, spb, inFill, n / s); } }
    else if (perf) this.perform(perf, bar * Math.round(n / s) + beat, step % s, s, t0, spb, { silent, inFill, end: n / s });
    else for (const l in C.layers) {
      if (silent || (inFill && l === this.fill.lead)) continue;
      const thin = inFill && this.pend.style && !this.pend.style[l] ? .72 : 1;                          // an instrument that is about to leave steps back
      const tk = style.tk?.[l] && this.io.take?.(style.tk[l]); if (tk) { this.take(tk, l, bar * (n / s) + Math.floor(step / s), step % s, s, t0, spb, thin * this.arc(step, n, s)); continue; }
      // chaabi and its family lift the stroke after the beat; elsewhere the beat itself carries more
      const lift = style.cat === 'm6' && style.sway > 0, shape = step === 0 ? 1 : lift ? (onBeat ? .8 : step % s === 2 ? 1.08 : .92) : onBeat ? .93 : .84;
      for (const e of this.phrase(l, C, lively)[bar % 8]) if (e.step === step) this.hit(l, e.c, t + e.dt + this.touch(l, step, s)[0] * spb + (e.h & 1 ? .5 * spb / s : 0), thin * this.arc(step, n, s) * (e.rest ? 1 : shape) * e.g * this.touch(l, step, s)[1], spb, e.rest);
    }
    if (!perf && !this.grp && !inFill && !sp && !silent) this.colour(C, step, t0, spb);
    if (inFill) for (const f of this.fill.ev) if (f.pos >= step / s - 1e-6 && f.pos < (step + 1) / s - 1e-6) this.hit(f.l, f.c, f.native ? t0 + (this.warp(f.pos % 1, s, style.sway) - step % s / s) * spb : t0 + (f.pos - step / s) * spb, f.g * (.9 + this.rnd() * .2), spb);
    if (sp !== 'intro' && !silent) this.band(C, bar, step, t, spb / s, inFill, perf?.bs && perf);
    this.next = t0 + spb / s; this.step = (step + 1) % n; if (this.step === 0) { this.bar++; this.count++; }
  }
  /** plays the MIDI performance: every stroke where the player put it and as hard as they hit it. During a fill only the fill is heard,
      unless it is a written lead-in, which replaces the lead drum alone */
  perform(sec, beat, sub, s, t0, spb, { silent, inFill, end }) {
    if (silent) return; const F = inFill && this.fill.sec, a = sub / s, b = (sub + 1) / s; let S = F || sec, p = F ? S.n - (end - Math.floor(this.step / s)) : beat % sec.n, only = null;
    // a short performance would come round unchanged every bar: each fourth time the same player's next variation takes the bar, on the instruments already playing
    if (!F && sec.n <= 2 * end && Math.floor(beat / sec.n) % 4 === 3) { const o = performance(this.style.id, this.v < 3 ? this.v + 1 : 2); if (o && o !== sec && o.n >= sec.n) { only = this.heardIn(sec); S = o; p = beat % o.n; } }
    const g = this.arc(this.step, this.style.m.n, s), G = s === 6 ? 6 : 8, lean = y => (y - Math.round(y * G) / G) * (this.sway - 1);      // the groove slider: more or less of the player's own displacement
    for (const e of beatsOf(S)[p] || []) { const x = Math.max(0, e[0] - p + EARLY); if (x < a || x >= b || (only && !only.has(e[1])) || (inFill && !F && e[1] === this.fill.lead)) continue; this.hit(e[1], e[2], t0 + (x - EARLY - a + lean(x - EARLY)) * spb, g * e[3] / STROKES[e[1]][e[2]][1], spb, false, true); }
  }
  heardIn(sec) { return (this.sets ??= new Map()).get(sec) || (this.sets.set(sec, new Set(sec.ev.map(e => e[1]))), this.sets.get(sec)); }
  /** an iqa' without a MIDI performance of its own takes its touch from one: how far this stroke sits from its place (in beats) and how hard it falls */
  touch(l, step, s) {
    const F = PERF.feel[s === 6 ? 3 : 4]; if (!F) return [0, 1]; const q = F.q, k = Math.floor(step % s * q / s), i = ((this.count * Math.round(this.beats) + Math.floor(step / s) + LAYERS.indexOf(l) * 7) * q + k) % F.o.length, [d, g] = F.o[i]; return [Math.max(-.035, Math.min(.035, d)), g];
  }
  /** plays a recorded performance on this beat: its strokes in their own order, at the player's own places inside the beat */
  take(tk, l, beat, sub, s, t0, spb, g) {
    const N = tk.beats, a = sub / s, b = (sub + 1) / s;
    for (let i = 0; i < (l === 'qrq' ? 2 : 1); i++) {                                                 // two groups of qraqeb: the other side plays another passage
      const T = tk.takes[(Math.floor(beat / N) + i) % tk.takes.length], p = beat % N; for (const ev of T) { let x = ev[0] - p; if (x < -.5) x += N; else if (x > N - .5) x -= N; x += .04; if (x >= a && x < b) this.io.slice(ev, Math.max(t0, t0 + (x - .04 - a) * spb), g * this.style.gain * (i ? .8 : 1), l, i, tk.bpm ? Math.max(.88, Math.min(1.14, this.bpm / tk.bpm)) : 0); }
    }
  }
  /** How a drummer thinks: a figure with its own habits, kept and repeated; the second bar varies it a little, the fourth answers, the eighth
      turns around. Each iqa' has three such figures, eight bars each. Round the strokes of the iqa' the hands keep rolling softly (HANDS). */
  phrase(l, C, lively) {
    const M = this.mem ??= {}, spb = 60 / this.bpm, { n, s } = this.style.m, third = s === 6, quick = spb / s < (third ? .1 : .092), turn = Math.floor(this.bar / 8) % 3, id = this.style.id + this.v + turn + (quick ? 'q' : ''); if (M[l]?.id === id) return M[l].bars;
    const W = PLAYERS[l] || {}, H = HANDS[l], B = C.layers[l], own = fate(id + l), big = c => c === c.toUpperCase(), lv = db => 10 ** (db / 20), soft = c => STROKES[l][c]?.[1] || .2, fill = Math.min(1.1, .35 + .65 * lively);
    const habit = Array.from({ length: n }, () => [.94 + own() * .12, (own() + own() - 1) * (W.loose || 3) * .8 / 1000]), rest = Array.from({ length: 2 * n }, () => [own(), own() * 5 - 2.5]);
    // what a place in the bar is worth: 'e' an eighth, 'x' between eighths, 'y' between those again
    const kind = h => third ? (h % 2 ? null : h % 4 ? 'x' : 'e') : h % 2 ? 'y' : h % 4 ? 'x' : 'e';
    const make = (b, alter, R) => {
      const main = B[b % B.length].map(([step, c]) => ({ step, h: 2 * step, c, g: habit[step][0], dt: habit[step][1] }));
      for (let k = 0; k < alter; k++) { const e = main[Math.floor(R() * main.length)], q = R(); if (!e) break; if (!big(e.c)) { if (STROKES[l].T && q < .5) e.c = 'T', e.g *= .5; else e.g *= .6; } else if (e.c === 'T' && l === 'drb' && q < .6) e.c = 'S'; else e.g *= .86 + R() * .2; }
      if (!H) return main; const E = [...main], has = new Set(main.map(e => e.h));
      for (let h = 0; h < 2 * n; h++) {
        const k = kind(h); if (!k || has.has(h) || (quick && (k === 'y' || (third && k === 'x')))) continue;
        let back = 0; if (H.after) for (let j = 1; j <= H.after.length; j++) { const e = main.find(q => q.h === h - j * (third || quick ? 2 : 1)); if (e) { if (e.c === 'D') back = j; break; } }
        const [often, loud] = H[k], [luck, shade] = rest[h]; if (!often && !back) continue;
        const roll = back && luck < .85 * fill, c = roll && STROKES[l].d ? 'd' : W.soft; if (!roll && luck > often * fill) continue;
        E.push({ step: h >> 1, h, c, g: lv((roll ? H.after[back - 1] : loud) + shade + (R() - .5) * 2) / soft(c), dt: habit[h >> 1][1], rest: true });
      }
      return E;
    };
    const k = 1 + Math.round(lively), bars = [0, k, 0, 2 * k, 0, k, 0, 2 * k].map((a, b) => make(b, a, fate(id + l + (a ? b : 0)))); M[l] = { id, bars }; return bars;
  }
  /** the bar has a shape, and so has the phrase of four bars: it leans forward, then settles */
  arc(step, n, s) { const q = this.count % 4; return (1 + [0, -.05, .02, .07][q] * (.6 + .4 * step / n)) * (1 - .05 * ((step / s) % 2 >= 1)); }
  /** one stroke of a layer, by everyone who plays that instrument. Each keeps their own time: it wanders slowly instead of jumping about */
  hit(l, c, t, g, spb = .5, rest = false, real = false) {
    const W = PLAYERS[l] || { n: 1, lean: 0, loose: 3 }, big = c === c.toUpperCase(), R = this.rnd, gain = g * (real ? PERF.styles[this.style.id]?.gain || 1 : this.style.gain); 
    for (let i = 0; i < W.n; i++) {
      if (i && (rest || (!big && R() < .35))) continue; const k = l + i, D = this.drift[k] ??= { x: 0, tone: 1 + (W.tone || 0) * (i ? (i % 2 ? 1 : -1) * (.6 + .4 * R()) : 0) };
      D.x = D.x * .86 + (R() + R() + R() - 1.5) * W.loose * .72; const late = (real && !i ? D.x * .25 : W.lean + D.x + i * 1.5 + (big || real ? 0 : 1.5)) / 1000, v = gain * (real ? .95 + R() * .1 : big ? .94 + R() * .12 : .85 + R() * .3) / (W.n > 1 ? 1 + .35 * (W.n - 1) : 1) * (i ? .85 : 1);
      this.io.perc(l, c, Math.max(t + late, 0), v, i, D.tone);
      if (!real && big && i === 0 && (c === 'T' || c === 'S') && l !== 'tar' && R() < .07) this.io.perc(l, l === 'drb' ? 'k' : 't', t + late - .024 - R() * .012, v * .55, i, D.tone);       // a grace stroke just before
    }
  }
  /** small turns of the lead drum at the end of a phrase: a quick roll into the next bar */
  colour(C, step, t0, spb) {
    const l = C.lead, { n, s } = this.style.m; if (step !== n - s || !['drb', 'riq', 'ben', 'taa'].includes(l) || this.v === 0) return; const q = this.bar % 8; if (q % 4 !== 3 || this.rnd() > (q === 7 ? .85 : .4)) return;
    const soft = PLAYERS[l].soft, m = s === 6 ? 6 : 8, from = s === 6 ? 4 : this.rnd() < .5 ? 4 : 6; for (let i = from; i < m; i++) this.io.perc(l, i % 2 ? soft : (l === 'drb' ? 't' : soft), t0 + (i / m) * spb + (this.rnd() - .5) * .004, this.style.gain * (.8 + .9 * (i - from) / (m - from)));
  }

  barLine() {
    const p = this.pend, t = this.next, swap = p.style && (this.fill || !this.count);
    if (p.end && this.fill) return this.finish(t);
    if (this.special && this.count) { this.special = null; this.padKey = ''; }
    if (swap) {
      const from = this.bpm, to = p.style.bpm; this.style = p.style; this.bar = 0; delete p.style;
      // the tempo stays exactly as it is, unless the player chose to go to the usual one: then it glides there, from half or double when that is nearer
      if (!this.keepTempo && Math.abs(Math.log(to / from)) > Math.log(1.5)) for (const m of [.5, 2]) if (Math.abs(Math.log(to / (from * m))) < Math.abs(Math.log(to / this.bpm))) this.bpm = from * m;
      this.glide = this.keepTempo ? null : to; this.padKey = '';
    }
    if (p.v !== undefined && (this.fill || !this.autoFill)) { this.v = p.v; this.bar = 0; delete p.v; }
    if (this.fill) { delete p.fill; this.accent(t, swap); }
    if (p.brk && !swap) { this.special = 'brk'; delete p.brk; }
    this.fill = null; this.grp = this.plan(); this.follow(t); this.io.change();
  }
  accent(t, swap) { if (this.grp && !swap) return; if (PERF.styles[this.style.id] && !swap) return; const L = Object.fromEntries(players(this.style).map(l => [l, 1])); if (swap && !L.tbl) this.io.perc('tbl', 'd', t, .55); if (L.sag || swap) this.io.perc('sag', 'O', t, .5); }
  finish(t) {
    const B = this.grp && this.big(); if (B) this.io.stroke(B[0], B[1], t, .6, .94, 1.2); if (this.grp) this.io.perc('tbl', 'D', t, .6);
    else for (const l of players(this.style)) this.io.perc(l, { drb: 'D', doh: 'D', riq: 'D', ben: 'D', taa: 'D', tar: 'T', tbl: 'D', qrq: 'A', clp: 'C', sag: 'O' }[l], t, 1);
    const H = this.harm(this.root); this.io.note('bass', this.style.bass, this.bassAt(0), t, 1.6, 1); this.io.stab([0, H.fifth ?? H.fourth ?? 12, 12].map(k => this.pitch(57, k)), t, 1.2, .9);
    this.stop(t + .05, true); this.io.beat({ t, beat: 0, beats: Math.ceil(this.beats), end: true });
  }
  /** a lead-in for the rest of the bar. Its last beat already divides the way the next iqa' does, so the ear is ready for it */
  makeFill(C, from) {
    const s = this.style.m.s, total = this.beats, len = this.fillLen(), s2 = (this.pend.style || this.style).m.s, ev = [], one = a => a[Math.floor(this.rnd() * a.length)];
    const run = this.runs && !this.style.drone && this.style.comp ? (s2 === 6 ? 3 : 4) : 0;                // the strings lead back to the bass note
    // a player's own fill: of the iqa' that is coming when it divides the beat the same way, else of this one
    const to = this.pend.style, own = PERF.styles[this.style.id], next = to && s === s2 && PERF.styles[to.id], pool = (next && next.f) || ((!to || s === s2) && own?.f);
    if (own && pool && !this.grp) { const v = this.pend.v ?? this.v; return { from, lead: null, ev, run, s2, sec: pool[Math.min(this.pend.v !== undefined || !this.count ? v : (v + this.count) % pool.length, pool.length - 1)] }; }
    // the group's own lead-in, out of its busiest bars; when the coming iqa' has a group as well, that one already takes over
    const G = this.grp && [...new Set([...(to && this.plan(to, this.pend.v ?? this.v) || this.grp), ...this.grp].map(p => p.n))].flatMap(n => { const T = this.io.group(n), m = T ? T.load.reduce((a, b) => a + b, 0) / T.load.length : 1; return T ? T.load.map((x, bar) => ({ n, bar, x: x / m })) : []; }).slice(0, 9).sort((a, b) => b.x - a.x);
    if (G?.length) return { from, lead: null, ev, run, s2, grp: G[this.count % Math.min(3, G.length)] };
    const lead = own ? ['drb', 'ben', 'tbl', 'riq'].find(l => players(this.style).includes(l)) : C.lead, map = c => AS[lead]?.[c] || c;
    for (let b = 0; b < len; b++) {
      const last = b === len - 1, q = last ? s2 : s, str = one(FILL[(last ? 'end' : '') + q]);
      [...str].forEach((c, i) => { if (c !== '.') ev.push({ pos: total - len + b + i / q, l: lead, c: map(c), g: .82 + .2 * (b * q + i) / (len * q), native: q === s }); });
      if (last && this.pend.style) { ev.push({ pos: total - 1, l: 'clp', c: 'C', g: .6, native: true }, { pos: total - .5, l: 'clp', c: 'C', g: .7, native: false }); }
    }
    return { from, lead, ev, run, s2 };
  }

  /* ---- bass, comping, strings: all taken from the keys as they are tuned right now ---- */
  /** which companions of a bass key ring true: quarter-tone thirds and fifths are left out */
  harm(pc) {
    const T = this.tuning, inS = new Set(T.scale.map(s => s.pc)), c0 = T.pc[pc], ok = (k, c) => inS.has(mod(pc + k, 12)) && Math.abs(k * 100 + T.pc[mod(pc + k, 12)] - c0 - c) < 12;
    let below = -1, above = 1; while (!inS.has(mod(pc + below, 12))) below--; while (!inS.has(mod(pc + above, 12))) above++;
    return { third: ok(3, 300) ? 3 : ok(4, 400) ? 4 : null, fourth: ok(5, 500) ? 5 : null, fifth: ok(7, 700) ? 7 : null, below, above };
  }
  /** sounding pitch of the bass key + k keys, with the root placed in the octave above lo */
  pitch(lo, k, pc = this.root) { return this.tuning.pitch(lo + mod(pc - lo, 12) + k); }
  bassAt(k) { return this.pitch({ guembri: 36, ebass: 32, bass: 30 }[this.style.bass] || 32, k); }
  follow(t) {
    if (this.rootMode !== 'auto') return; const T = this.tuning, now = t, spb = 60 / this.bpm, win = Math.max(2, Math.min(4, this.beats)) * spb;
    this.heard = this.heard.filter(h => (h.off ?? now) > now - win * 2);
    const W = this.heard.map(h => { const a = Math.max(h.on, now - win), b = Math.min(h.off ?? now, now), d = Math.max(0, b - a) / spb; return [mod(h.key, 12), (Math.min(d, 2) + .15) * (h.off ? 1 : 1.7) * ((h.off ?? now) > now - win ? 1 : .2)]; });
    const sum = W.reduce((a, w) => a + w[1], 0), was = this.root;
    if (!W.length) this.root = T.tonic;
    else {
      let best = -9; for (const { pc, k } of T.scale) {
        const H = this.harm(pc), good = H.fifth !== null || H.fourth !== null;
        const m = W.reduce((a, [q, w]) => { const i = mod(q - pc, 12); return a + w * (i === 0 ? 1 : i === H.fifth ? .72 : i === H.third ? .66 : i === H.fourth && H.fifth === null ? .5 : -.25); }, 0) / sum;
        const sc = m + (k === 0 ? .42 : k === 5 || k === 7 ? .2 : 0) + (pc === was ? .16 : 0) - (good ? 0 : .3); if (sc > best) { best = sc; this.root = pc; }
      }
    }
    if (was !== this.root) this.io.change();
  }
  setRoot(pc) { this.root = mod(pc, 12); this.io.change(); }
  keyOn(key, t) { const h = { key, on: t }; this.heard.push(h); if (this.heard.length > 64) this.heard.shift(); if (this.tuning.auto) { const M = this.memory ??= []; M.push(h); if (M.length > 28) M.shift(); if (t - (M[0]?.on ?? t) > 40) M.shift(); this.tuning.learn(M.map(n => [mod(n.key, 12), (n.off ?? t) - n.on])); } return h; }

  band(C, bar, step, t, sd, inFill, line) {
    const { io, style } = this, H = this.harm(this.root), fifth = H.fifth ?? H.fourth ?? 0, K = { 1: 0, 3: H.third ?? H.fourth ?? 0, 4: H.fourth ?? fifth, 5: fifth, 7: H.below, 8: 12, v: fifth ? fifth - 12 : 0 }, s = style.m.s;
    const run = inFill && this.fill.run, lastBeat = step >= style.m.n - s;
    const hand = (k, loose) => { const D = this.drift[k] ??= { x: 0 }; D.x = D.x * .85 + (this.rnd() + this.rnd() - 1) * loose; return D.x / 1000; };
    if (line) {                                                                                    // the bass line of the performance, moved onto the maqam and the bass note of the moment
      const p = (bar * Math.round(style.m.n / s) + Math.floor(step / s)) % line.n, a = step % s / s, t0 = this.next, spb = sd * s;
      const on = q => { const o = Math.floor(q / 12) * 12, r = q - o; return o + [0, H.above, H.above, K[3], K[3], K[4], K[4], fifth, fifth, H.below + 12, H.below + 12, H.below + 12][r]; };
      for (const e of beatsOf(line, 'bs')[p] || []) { const x = Math.max(0, e[0] - p + EARLY); const y = x - EARLY, z = this.grp && s === 6 && Math.abs(y * 3 - Math.round(y * 3)) < .3 ? this.warp(Math.round(y * 3) / 3, 6, 0) : y; if (x >= a && x < a + 1 / s - 1e-9) io.note('bass', style.bass, this.bassAt(on(e[2])), t0 + (z - a) * spb + hand('bass', 2), Math.min(Math.max(e[1] * spb * .95, .09), 2.4), e[3] * (.92 + this.rnd() * .12)); }
    } else for (const [, c, d] of at(C.bs, bar, step)) {
      const p = this.bassAt(c === 'x' ? 0 : K[c]), tt = t + .003 + hand('bass', 4);
      if (c === 'x') io.note('bass', style.bass, p, tt, .05, .22); else { io.note('bass', style.bass, p, tt, Math.min(d * sd * (.9 + this.rnd() * .08), 2.4), style.gain * (step ? .82 : 1) * (.86 + this.rnd() * .2)); }
    }
    if (C.cp && style.comp && !(run && lastBeat)) for (const [, c, d] of at(C.cp, bar, step)) {
      if (step && step % s && this.rnd() < .07) continue; const g = (.62 + this.rnd() * .3) * (step % s ? .78 : 1) * this.arc(step, style.m.n, s), tt = t + .002 + hand('comp', 6), up = c === 'c' && step % s ? -1 : 1;
      if (c === 'c') [0, H.third ?? fifth, H.third !== null ? fifth : 12].forEach((k, i) => io.note('comp', style.comp, this.pitch(48, k), tt + (up > 0 ? i : 2 - i) * (.009 + this.rnd() * .006), Math.min(d * sd * 1.3, .7), g * (.5 + this.rnd() * .16)));
      else { io.note('comp', style.comp, this.pitch(48, K[c]), tt, Math.min(d * sd * 1.6, 1.8), g); if (this.v > 1 && d * sd > .3 && this.rnd() < .16) io.note('comp', style.comp, this.pitch(48, K[c]), tt + d * sd / 2, d * sd, g * .42); }
    }
    if (C.st) for (const [, , d] of at(C.st, bar, step)) io.stab([0, H.third ?? fifth, 12].map(k => this.pitch(57, k)), t, Math.min(d * sd * .6, .35), .75);
    if (run && lastBeat && (step % (s === 6 ? 2 : 1)) === 0 && this.fill.s2 === s) {                     // scale run down (or up) to the bass note
      const L = this.tuning.scale.length, i = (step - (style.m.n - s)) / (s === 6 ? 2 : 1), dir = this.count % 2 ? -1 : 1; let k = 0; for (let j = 0; j < run - i; j++) { let q = k + dir; while (!this.tuning.scale.some(z => z.pc === mod(this.root + q, 12))) q += dir; k = q; }
      if (L) io.run(this.pitch(60, k), t, sd * (s === 6 ? 2 : 1), .7);
    }
    if (step === 0 || (style.m.n / s >= 4 && step === Math.floor(style.m.n / s / 2) * s)) {
      if (style.pad === 0) { if (this.padKey !== 'off') { this.padKey = 'off'; io.pad([], t, 0); } return; }
      const parts = style.drone ? [0, fifth || 12] : [0, fifth || 12, H.third !== null ? H.third + 12 : 12], pp = [this.pitch(43, 0), ...parts.slice(1).map(k => this.pitch(55, k > 12 ? k - 12 : k))], key = pp.map(p => p.toFixed(2)).join() + this.v;
      if (key !== this.padKey) { this.padKey = key; io.pad(pp, t, [.55, .7, .85, 1][this.v] * (style.drone ? .7 : 1)); }
    }
  }
}

/** connects the arranger to the sound engine */
export function bandIO(E, ui = {}) {
  const lines = [], seats = {}, side = inst => seats[inst] ||= (() => { const n = E.ctx.createStereoPanner(); n.pan.value = { oud: .3, banjo: .38, qanun: -.34 }[inst] || .2; n.connect(E.bus.comp); return n; })();
  return {
    // a recorded performance, once it is loaded; until then the written pattern plays
    take: id => { if (!E.takes?.[id]) return null; if (!E.buf.takes) { E.load('takes').catch(() => {}); return null; } return E.takes[id]; }, slice: (ev, t, g, l, seat, whole) => E.slice(ev, t, g * (whole ? E.takeLv.whole : E.takeLv?.[l] ?? 1), l, seat, whole),
    // group takes: null until this one is ready to play
    group: n => { if (!E.groups?.[n]) return null; const T = E.grp?.[n]; if (T) T.used = E.ctx.currentTime; else E.loadGroup(n).catch(() => {}); return T || null; }, stroke: (T, ev, t, gap, rate, g) => E.groupStroke(T, ev, t, gap, rate, g * E.grpLv), hush: () => E.hush(),
    beat: ui.beat || (() => {}), change: ui.change || (() => {}), tempo: (bpm, ternary) => E.tempo(bpm, ternary),
    perc(l, c, t, g, seat = 0, tone = 1) { const S = STROKES[l][c]; if (S) E.perc(S[0], t, S[1] * g, l, seat, tone); },
    note(role, inst, p, t, dur, g, from = null) { E.voice(inst, p, t, { g: g * .5 * ({ bass: .62, guembri: .75 }[inst] || 1), out: role === 'comp' ? side(inst) : E.bus[role], dur, vib: .6, from, glide: .06 }); },
    stab(pp, t, dur, g) { pp.forEach((p, i) => { E.voice('spiccato', p, t + i * .004 + Math.random() * .008, { g: g * .34 * (.85 + Math.random() * .3), out: E.bus.stab, dur: Math.max(dur, .2) }); if (dur > .8) E.voice('strings', p, t, { g: g * .3, out: E.bus.stab, dur }); }); },
    run(p, t, dur, g) { E.voice('spiccato', p, t, { g: g * .5, out: E.bus.stab, dur }); E.voice('qanun', p, t + .006, { g: g * .34, out: E.bus.stab, dur: dur * 1.5 }); },
    // background strings: every part passes to its next note without a gap
    pad(pp, t, g) {
      for (let i = 0; i < Math.max(pp.length, lines.length); i++) {
        const L = lines[i], p = pp[i]; if (p === undefined) { L?.v.forEach(v => E.stop(v, t + .03, .9)); lines[i] = undefined; continue; }
        if (L && Math.abs(L.p - p) < .01 && Math.abs(L.g - g) < .01 && L.v.some(v => v?.live && !v.end)) continue;
        const slide = L && L.g === g && Math.abs(L.p - p) > .01 && Math.abs(L.p - p) < 13, glide = 0;
        const v = (i ? [0, 1] : [0]).map(k => { const old = L?.v[k]; if (old) slide ? E.handOver(old, p, t, glide) : E.stop(old, t + .1, .9); return E.voice(i ? 'strings' : 'lowstrings', p, t, { g: g * (i ? .17 : .3), out: E.bus.pad, soft: .45, vib: .6, scoop: 0, desk: k, det: k ? 5 : -2, from: slide && old ? L.p : null, glide }); });
        lines[i] = { p, g, v };
      }
    },
  };
}
