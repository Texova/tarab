// Sound engine: plays the recorded notes at any pitch (so quarter tones are exact), with
// vibrato, slides and natural starts; four sound slots, a hall, and a warm master chain.
import { INST, patch } from './instruments.js';
const ratio = st => Math.pow(2, st / 12), db = d => Math.pow(10, d / 20);

// bus: level, share sent to the hall (set from measured loudness: melody on top, percussion just under it)
export const LEVELS = [['lead', 2.3, .3], ['bass', 1.25, .04], ['pad', .72, .42], ['comp', .95, .26], ['stab', 1, .34], ['perc', .84, .1]];
const LAYER_DB = { doh: -5, tbl: -3, clp: 2, sag: 5, tar: 2 };
// where each percussion player sits on the stage (left -1 .. right 1); several numbers = several players
export const SEATS = { drb: [-.1], doh: [.14], riq: [.42], ben: [-.4, .3], taa: [.5, -.55, .2], tar: [.36], tbl: [.04], qrq: [-.5, .52], clp: [-.7, .65, -.3, .28], sag: [.6] };
const SOFT = { dt: ['bandpass', 1100, .45], dK: ['bandpass', 1300, .4], bt: ['bandpass', 900, .4], aT: ['lowpass', 5200, .5], tT: ['lowpass', 3000, .5], dd: ['lowpass', 1500, .5], bd: ['lowpass', 1200, .5] };
const smooth = [[.12, .04], [.25, .16], [.4, .35], [.5, .5], [.6, .65], [.75, .84], [.88, .96], [1, 1]];   // how a finger travels: slow, fast, slow

export class Engine {
  constructor(ctx, base = 'samples/') {
    this.ctx = ctx; this.base = base; this.meta = null; this.buf = {}; this.loading = {}; this.voices = new Set(); this.rr = {}; this.lfo = {}; this.bend = 0; this.vibAmt = 1; this.maxVoices = 110; this.onload = () => {};
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const eq = (type, f, gain, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain || 0; if (q) n.Q.value = q; return n; };
    this.mix = g(1);
    this.eqs = [eq('highpass', 32, 0, .7), eq('lowshelf', 105, 3.5), eq('peaking', 2600, 1, .7), eq('highshelf', 6500, 2.5)];
    this.comp = ctx.createDynamicsCompressor(); Object.entries({ threshold: -18, knee: 14, ratio: 2.6, attack: .012, release: .22 }).forEach(([k, v]) => this.comp[k].value = v);
    this.limit = ctx.createDynamicsCompressor(); Object.entries({ threshold: -4, knee: 2, ratio: 18, attack: .002, release: .1 }).forEach(([k, v]) => this.limit[k].value = v);
    this.master = g(.8); this.meter = ctx.createAnalyser(); this.meter.fftSize = 512;
    [this.mix, ...this.eqs, this.comp, this.limit, this.master, this.meter, ctx.destination].reduce((a, b) => (a.connect(b), b));
    this.hall = ctx.createConvolver(); this.hall.normalize = true; this.hall.buffer = hallIR(ctx); this.wet = g(1, this.mix); this.hall.connect(this.wet);
    // a small live room that all percussion shares, so separate strokes sound like people in one place
    this.room = ctx.createConvolver(); this.room.normalize = true; this.room.buffer = roomIR(ctx); this.room.connect(g(.5, this.mix));
    // echo in time with the iqa', left then right, each repeat darker
    const lp = eq('lowpass', 2600, 0, .5), hp = eq('highpass', 260, 0, .5), D = [ctx.createDelay(1.5), ctx.createDelay(1.5)], fb = g(.3), me = ctx.createChannelMerger(2); this.delays = D; D.forEach(d => d.delayTime.value = .36);
    this.echoIn = g(.34, lp); this.repeats = fb; lp.connect(hp); hp.connect(D[0]); D[0].connect(D[1]); D[1].connect(fb); fb.connect(lp); D[0].connect(me, 0, 0); D[1].connect(me, 0, 1); this.echo = g(.5, this.mix); me.connect(this.echo); this.echo.connect(g(.35, this.hall));
    // buses: level into the mix, and how much of each goes to the hall
    this.bus = {}; this.send = {};
    for (const [k, v, s] of LEVELS) { this.bus[k] = g(v, this.mix); this.send[k] = g(s, this.hall); this.bus[k].connect(this.send[k]); }
    this.bus.lead.connect(this.echoIn); this.bus.perc.connect(g(.3, this.room));
    this.crisp = eq('highshelf', 2300, 3.5); this.percIn = g(1, this.crisp); this.crisp.connect(this.bus.perc);
    this.percBus = {};
    this.slots = [];
  }
  async init() { const get = async f => (await fetch(this.base + f)).json(); [this.meta, this.takes, this.groups] = await Promise.all([get('samples.json'), get('takes.json').catch(() => null), get('loops.json').catch(() => null)]); }
  /** a take of a whole percussion group. A click at 10 ms tells where the sound begins, whatever silence the decoder of this device puts in front */
  loadGroup(n) {
    const G = this.grp ??= {}, L = this.grpBusy ??= {}; if (G[n]) { G[n].used = this.ctx.currentTime; return Promise.resolve(G[n]); }
    return L[n] ||= (async () => {
      const r = await fetch(`${this.base}loops/${n}.mp3`); if (!r.ok) throw new Error(n + ' ' + r.status); const data = await r.arrayBuffer(), b = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); });
      const x = b.getChannelData(0), m = Math.min(x.length, Math.floor(b.sampleRate * .095)); let k = 0; for (let i = 1; i < m; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i;
      const T = G[n] = { ...this.groups[n], n, b, at: Math.abs(x[k]) > .1 ? k / b.sampleRate - .01005 : 0, used: this.ctx.currentTime };
      const all = Object.values(G).sort((p, q) => p.used - q.used); for (const o of all.slice(0, Math.max(0, all.length - 14))) if (o !== T) delete G[o.n];      // a tablet's memory is not endless
      return T;
    })().finally(() => { delete L[n]; });
  }
  /** one stroke of the group, up to where its next one begins. Slower than the take: the sound of the drum is drawn out; faster: it makes way */
  groupStroke(T, ev, t, gap, rate, g) {
    const c = this.ctx, live = this.grpLive ??= new Set(), F = .003, from = T.at + ev[1] / 1000, own = ev[2] / 1000 / rate, out = this.layerBus('grp'); if (t < c.currentTime) { if (t < c.currentTime - .05) return; t = c.currentTime; }
    const part = (at, src, len, a, b, lv) => { const s = c.createBufferSource(), e = c.createGain(); s.buffer = T.b; s.playbackRate.value = rate; e.gain.value = 0; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(lv, at + a); if (len > a) e.gain.setValueAtTime(lv, at + len); e.gain.linearRampToValueAtTime(0, at + Math.max(len, a) + b); s.connect(e); e.connect(out); s.start(at, Math.max(0, src)); s.stop(at + Math.max(len, a) + b + .002); const q = { s, e }; live.add(q); s.onended = () => { live.delete(q); e.disconnect(); }; };
    if (gap <= own + .006) return part(t, from, Math.max(gap, .012), F, F, g);
    // the last part of the sound once more, softly joined, until the next stroke
    const x = Math.min(.012, own * .3), rest = Math.min(gap - own, own * .55, .16); part(t, from, own - x, F, x, g); part(t + own - x, from + (own - x - rest * .9) * rate, rest * .4, x, rest * .6 + .01, g * .85);
  }
  hush() { const t = this.ctx.currentTime; for (const q of this.grpLive || []) { q.e.gain.cancelScheduledValues(t); q.e.gain.setTargetAtTime(0, t, .012); try { q.s.stop(t + .08); } catch { /* ended */ } } }
  load(inst) {
    return this.loading[inst] ||= (async () => {
      const r = await fetch(this.base + inst + '.flac'); if (!r.ok) throw new Error(inst + ' ' + r.status);
      const data = await r.arrayBuffer();
      this.buf[inst] = await new Promise((ok, no) => { const p = this.ctx.decodeAudioData(data, ok, no); if (p && p.catch) p.catch(no); });
      this.onload(inst);
    })().catch(e => { delete this.loading[inst]; throw e; });
  }
  layerBus(l) { return this.percBus[l] ||= (() => { const g = this.ctx.createGain(); g.connect(l === 'grp' ? this.bus.perc : this.percIn); g.seats = (SEATS[l] || [0]).map(p => { const n = this.ctx.createStereoPanner(); n.pan.value = p; n.connect(g); return n; }); return g; })(); }
  /** vibrato of one player: its speed wanders a little, as a hand does */
  vib(key, rate) { return this.lfo[key] ||= (() => { const c = this.ctx, o = c.createOscillator(), w = c.createOscillator(), m = c.createGain(); o.frequency.value = rate * (.95 + Math.random() * .1); w.frequency.value = .11 + Math.random() * .13; m.gain.value = rate * .07; w.connect(m); m.connect(o.frequency); w.start(); o.start(); return o; })(); }
  /** 0 none, 1 usual, 3 very deep: louder, and with more repeats */
  setEcho(x) { this.echo.gain.value = .5 * x * (1 + .2 * Math.max(0, x - 1)); this.repeats.gain.value = Math.min(.55, .2 + .1 * x); }
  /** echo length follows the iqa': a dotted step in binary, two thirds of a beat in ternary */
  tempo(bpm, ternary) { let d = 60 / bpm * (ternary ? 2 / 3 : .75); while (d > .52) d /= 2; while (d < .2) d *= 2; if (Math.abs(d - (this.dl || 0)) < .002) return; this.dl = d; this.delays.forEach(n => n.delayTime.setTargetAtTime(d, this.ctx.currentTime, .12)); }

  zone(inst, p, other = 0) {
    const z = this.meta[inst].zones, near = z.map((q, i) => [Math.abs(q.r - p), i]).sort((a, b) => a[0] - b[0]);
    if (!INST[inst]?.pl) return z[near[Math.min(other, near.length - 1)][1]];
    // plucked: alternate between neighbouring recordings so that repeated notes never sound copied
    const pool = near.filter(n => n[0] < near[0][0] + 1.3).slice(0, 3), n = this.rr[inst] = ((this.rr[inst] ?? -1) + 1);
    return z[pool[n % pool.length][1]];
  }
  /** start one recorded note. p: pitch (fractional midi). from: the pitch being left; the note then grows out of the one before instead of starting anew */
  voice(inst, p, t, { g = 1, out, from = null, glide = .09, det = 0, vib = 1, dur = 0, turn = 0, soft = 0, scoop = 1, desk = 0 } = {}) {
    const buf = this.buf[inst]; if (!buf) { this.load(inst).catch(() => {}); return null; }
    const c = this.ctx, d = INST[inst], z = this.zone(inst, p, desk), s = c.createBufferSource(), e = c.createGain(), lv = g * (this.meta[inst].g || 1);
    t = Math.max(t, c.currentTime); s.buffer = buf;
    const rate = q => ratio(q + this.bend + det / 100 - z.r), R = s.playbackRate, joined = from !== null && !d.pl && z.l, port = glide > .02, slid = from !== null && d.pl && port;
    let path = null; // a connected note begins exactly on its own pitch; only when a slide is asked for does it travel there
    if (joined && !port) R.setValueAtTime(rate(p), t); else if (joined || slid) path = this.travel(R, rate, from, p, t, glide);
    else if (turn) { R.setValueAtTime(rate(p + turn), t); R.setValueAtTime(rate(p + turn), t + .055); path = this.travel(R, rate, p + turn, p, t + .055, .05); }
    else if (d.scoop && scoop) path = this.travel(R, rate, p - d.scoop / 100 * scoop * .3 * (.6 + Math.random() * .8), p, t, .07);   // a faint lean into the first note of a phrase, never heard as another pitch
    else R.setValueAtTime(rate(p), t);
    const a = joined ? (port ? glide * .7 + .035 : .055) : slid ? .012 : Math.max(d.a, soft), v = { inst, z, src: s, env: e, p, det, t, lv, a, joined, rel: d.r, end: 0, rate, path, live: true };
    if (d.vib && d.vib[1] && vib) {
      const m = v.vg = c.createGain(), dep = rate(p) * (ratio(d.vib[1] * vib * this.vibAmt * (.8 + Math.random() * .4) / 100) - 1), w = d.vib[2] * (joined ? .55 : 1); v.dep = dep; v.lk = inst + desk;
      m.gain.value = 0; m.gain.setValueAtTime(0, t); m.gain.setValueAtTime(0, t + w); m.gain.linearRampToValueAtTime(dep * .75, t + w + .4); m.gain.linearRampToValueAtTime(dep * 1.25, t + w + 1.6);
      this.vib(v.lk, d.vib[0]).connect(m); m.connect(R);
    }
    // the bow leans in: a sung note starts a little under its level and opens up
    e.gain.value = 0; e.gain.setValueAtTime(0, t); if (d.pl) e.gain.linearRampToValueAtTime(lv, t + a); else { const k = joined ? .92 : .8; v.open = k; if (joined) e.gain.linearRampToValueAtTime(lv * k * .72, t + a * .36); e.gain.linearRampToValueAtTime(lv * k, t + a); e.gain.linearRampToValueAtTime(lv, t + a + .32); }
    s.connect(e); e.connect(out);
    if (z.l) { s.loop = true; s.loopStart = z.l[0]; s.loopEnd = z.l[1]; s.start(t, joined ? z.l[0] + Math.random() * (z.l[1] - z.l[0]) * .7 : z.s); }
    else { const o = slid ? Math.min(.018, z.d * .1) : 0; s.start(t, z.s + o, z.d - o); }
    s.onended = () => { v.live = false; this.voices.delete(v); try { e.disconnect(); v.vg?.disconnect(); if (v.vg) this.lfo[v.lk].disconnect(v.vg); } catch { /* already gone */ } };
    this.voices.add(v); if (dur) this.stop(v, t + dur);
    if (this.voices.size > this.maxVoices) { let old = null; for (const q of this.voices) if (q !== v && !q.cut && (!old || (q.end && !old.end) || (!!q.end === !!old.end && q.t < old.t))) old = q; if (old) { old.cut = true; this.stolen = (this.stolen || 0) + (old.end ? 0 : 1); this.stop(old, c.currentTime, .03); } }
    return v;
  }
  /** pitch moves from a to b the way a finger moves on a string */
  travel(R, rate, a, b, t, dur) { R.setValueAtTime(rate(a), t); for (const [x, y] of smooth) R.linearRampToValueAtTime(rate(a + (b - a) * y), t + dur * x); return { a, b, t, dur }; }
  /** where a voice is right now, worked out rather than read back (browsers differ in what they report during a slide) */
  pitchOf(v, t) { const q = v.path; if (!q || t >= q.t + q.dur) return v.p; let x0 = 0, y0 = 0; const x = Math.max(0, (t - q.t) / q.dur); for (const [x1, y1] of smooth) { if (x <= x1) return q.a + (q.b - q.a) * (y0 + (y1 - y0) * (x - x0) / (x1 - x0)); x0 = x1; y0 = y1; } return q.b; }
  levelOf(v, t) { const u = v.end ? Math.min(t, v.end) : t, x = Math.max(0, u - v.t), k = v.open ?? 1, l = v.lv * (x < v.a ? k * (v.joined ? (x < v.a * .36 ? .72 * x / (v.a * .36) : .72 + .28 * (x / v.a - .36) / .64) : x / v.a) : k + (1 - k) * Math.min(1, (x - v.a) / .32)); return v.end && t > v.end ? l * Math.exp(-(t - v.end) / (v.tau || v.rel / 2.4)) : l; }
  /** the note being left fades under the new one; with a slide it also travels along */
  handOver(v, p, t, glide) {
    if (!v?.live) return; const G = v.env.gain, R = v.src.playbackRate; if (INST[v.inst].pl) return this.stop(v, t, Math.min(v.rel, .16));
    const from = this.pitchOf(v, t), l = this.levelOf(v, t), port = glide > .02; if (port && Math.abs(p - from) < 13) { R.cancelScheduledValues(t); v.path = this.travel(R, v.rate, from, p, t, glide); v.p = p; }
    G.cancelScheduledValues(t); G.setValueAtTime(l, t); v.tau = port ? glide * .34 + .016 : .02; const h = v.end && v.end <= t ? .004 : port ? glide * .55 : .014; G.setTargetAtTime(0, t + h, v.tau); v.end = t + h; try { v.src.stop(t + glide * 3 + .2); } catch { /* ended */ }
  }
  drop(v) { v.live = false; this.voices.delete(v); try { v.src.stop(); v.env.disconnect(); } catch { /* already gone */ } }
  stop(v, t, r = v.rel) {
    if (!v || !v.live || (v.end && v.end <= t)) return; t = Math.max(t, this.ctx.currentTime, v.t + .02); const G = v.env.gain;
    if (v.end) G.setTargetAtTime(0, t, .008);                                 // already fading: only hurry
    else { const l = this.levelOf(v, t); G.cancelScheduledValues(t); G.linearRampToValueAtTime(l, t); v.tau = r / 2.4; G.setTargetAtTime(0, t, v.tau); }
    v.end = t; try { v.src.stop(t + r * 2.8 + .05); } catch { /* ended */ }
  }
  setPitch(v, p, glide = .04) {
    if (!v?.live) return; const t = Math.max(this.ctx.currentTime, v.t), from = this.pitchOf(v, t), R = v.src.playbackRate; R.cancelScheduledValues(t); v.path = this.travel(R, v.rate, from, p, t, glide); v.p = p;
  }
  setVib(v, x) { if (v?.live && v.vg) { const t = this.ctx.currentTime; hold(v.vg.gain, t); v.vg.gain.linearRampToValueAtTime(v.dep * x, t + .08); } }
  setBend(st) { this.bend = st; for (const v of this.voices) if (!v.end && v.lead) this.setPitch(v, v.p, .02); }

  /** one stroke. Picks a recording that was really played about that softly or loudly, never one of the last few */
  perc(k, t, g, layer, seat = 0, rate = 1) {
    const buf = this.buf.percussion; if (!buf) return; const P = this.percZ ||= this.meta.percussion.zones.reduce((m, z) => ((m[z.k] ||= []).push(z), m), {});
    const L = P[k], used = this.rr[k] ||= [], want = 20 * Math.log10(Math.max(g, .02)); let z = null, best = 1e9;
    for (const q of L) { if (used.includes(q)) continue; const c = Math.abs((q.v || 0) - want) * .35 + Math.random() * 3; if (c < best) { best = c; z = q; } }
    z ||= L[0]; used.push(z); while (used.length > Math.min(5, L.length - 1)) used.shift();
    const c = this.ctx, s = c.createBufferSource(), e = c.createGain(), bus = this.layerBus(layer); s.buffer = buf; s.playbackRate.value = rate * (1 + (Math.random() - .5) * (L.length < 4 ? .055 : L.length < 6 ? .035 : .012));
    // measured: a light touch has 7 dB less treble than a full stroke, and a light tak no bass at all
    let into = e; if (SOFT[k] && g < .3) { const f = into = c.createBiquadFilter(); f.type = SOFT[k][0]; f.frequency.value = SOFT[k][1] * (.8 + Math.random() * .5) * (.7 + 1.5 * g); f.Q.value = SOFT[k][2]; f.connect(e); }
    t = Math.max(t, c.currentTime); e.gain.value = 0; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * db(LAYER_DB[layer] || 0) * (into === e ? 1 : 1.35), t + .0015); s.connect(into); e.connect(bus.seats[seat % bus.seats.length]); s.start(t, z.s, z.d); s.onended = () => e.disconnect();
  }
  grpLv = 1;
  // loudness of the recorded passages next to the single strokes
  takeLv = { qrq: .56, drb: 1.2, whole: 1 };
  /** one stroke out of an unbroken recorded passage; it ends exactly where the player's next stroke begins */
  slice(ev, t, g, layer, seat = 0, whole = 0) {
    const buf = this.buf.takes; if (!buf) return; const c = this.ctx, s = c.createBufferSource(), e = c.createGain(), bus = this.layerBus(layer), d = Math.max(ev[2], .03) / (whole || 1), f = whole ? .005 : Math.min(.03, d * .4); s.buffer = buf; if (whole) s.playbackRate.value = whole; g *= ev[4] || 1; t = Math.max(t, c.currentTime);
    e.gain.value = 0; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .001); e.gain.setValueAtTime(g, t + d - f); e.gain.linearRampToValueAtTime(0, t + d); s.connect(e); e.connect(bus.seats[seat % bus.seats.length]); s.start(t, ev[1]); s.stop(t + d + .002); s.onended = () => e.disconnect();
  }

  /* ---- the four sound slots under the fingers ---- */
  /** a piano holds every key that is down; the other sounds sing one connected line */
  get poly() { const on = this.slots.filter(s => s?.on); return on.length > 0 && on.every(s => s.id.startsWith('piano')); }
  setSlot(n, { id, vol = .8, oct = 0, on = true }) {
    const old = this.slots[n];
    if (old && old.id === id) { old.vol = vol; old.oct = oct; old.on = on; old.out.gain.setTargetAtTime(vol * vol * old.lv, this.ctx.currentTime, .02); return old; }
    if (old) setTimeout(() => { old.out.disconnect(); old.out.lfos?.forEach(o => o.stop()); }, 4000);
    const c = this.ctx, out = c.createGain(), def = patch(id); const lv = db(def.db || 0) * 1.4; out.gain.value = vol * vol * lv; out.connect(this.bus.lead);
    // every player breathes: two slow, unrelated waves move the level a little, never in step with the others
    const parts = def.parts.map(p => { const pan = c.createStereoPanner(), br = c.createGain(); pan.pan.value = p.p; br.connect(pan); pan.connect(out); if (!INST[p.i].pl) for (const f of [.17 + Math.random() * .12, .41 + Math.random() * .2]) { const o = c.createOscillator(), m = c.createGain(); o.frequency.value = f; m.gain.value = .07; o.connect(m); m.connect(br.gain); o.start(); (out.lfos ||= []).push(o); } return { ...p, out: br }; });
    parts.forEach(p => this.load(p.i).catch(() => {}));
    return this.slots[n] = { id, def, vol, oct, on, out, parts, lv };
  }
  ready(n) { const s = this.slots[n]; return !s || s.parts.every(p => this.buf[p.i]); }
  /** press a key: every active slot, every part. prev = the note being left: each player carries on from it, in their own time */
  noteOn(p, { vel = 1, prev = null, turn = 0, glide = .09, t = this.ctx.currentTime } = {}) {
    const note = { p, vel, on: true, t, voices: [], pl: [], next: t };
    this.slots.forEach((s, si) => { if (!s?.on) return; s.parts.forEach((q, qi) => {
      const d = INST[q.i], big = s.parts.length > 1, key = si * 100 + qi; let x = p + 12 * (s.oct + q.o);
      if (big) { while (x < d.lo - .6) x += 12; while (x > d.hi + .6) x -= 12; } else { while (x < d.lo - 12) x += 12; while (x > d.hi + 9) x -= 12; }
      const old = prev?.voices.filter(v => v.key === key && v.live && (v.t <= t + .03 || (this.drop(v), false))) || [], last = old.at(-1), step = last ? Math.abs(x - last.p) : 99, own = glide * (big ? .8 + Math.random() * .55 : 1), lag = q.d * (.7 + Math.random() * .6) * (prev ? .6 : 1);
      const from = last && step > .05 && step < 13 && (!d.pl || (d.sl && step < 2.6)) ? last.p : null; old.forEach(v => this.handOver(v, x, t + lag, from === null ? 0 : own));
      const v = this.voice(q.i, x, t + lag, { g: q.g * vel * .5 * (d.pl && from !== null ? .8 : 1), out: q.out, from, glide: d.pl ? Math.min(own, .06) : own, turn, det: q.det, desk: q.k || 0, vib: big ? .7 : 1, scoop: prev ? 0 : big ? .5 : 1 });
      if (v) { v.lead = true; v.key = key; v.shift = x - p; note.voices.push(v); } if (d.pl && d.rash) note.pl.push({ q, x, key, shift: x - p, t0: t + lag, n: 0, last: v, trem: big, next: t + lag + (big ? 1.15 / d.rash : .16) });
    }); });
    return note;
  }
  noteOff(note, t = this.ctx.currentTime) { if (!note?.on) return; note.on = false; note.voices.forEach(v => v.t > t + .004 && v.live ? this.drop(v) : this.stop(v, t)); }
  repitch(note, p, glide) { note.p = p; note.voices.forEach(v => this.setPitch(v, p + v.shift, glide)); note.pl.forEach(a => a.x = p + a.shift); }
  /** tremolo picking (rash) for the plucked parts of held notes; called by the clock. In a group the oud, the qanun and the banjo always
      play it, as they do in an orchestra; alone they do when asked (all). Down and up strokes differ, the hand hurries and slackens a little,
      and every stroke damps the one before on the same string */
  rash(notes, until, all) {
    const now = this.ctx.currentTime;
    for (const n of notes) if (n.on) for (const a of n.pl) {
      if (!a.trem && !all) { a.next = Math.max(a.next, now + .03); continue; }
      while (a.next < until) {
        const d = INST[a.q.i], age = Math.min(1, (a.next - a.t0) / .5), down = a.n++ % 2 === 0, g = (a.trem ? .3 + .1 * age : .31) * (down ? 1.06 : .9) * (.92 + Math.random() * .16), t = Math.max(a.next, now);
        const v = this.voice(a.q.i, a.x, t, { g: a.q.g * n.vel * g, out: a.q.out, det: a.q.det }); if (v) { if (a.last) this.stop(a.last, t + .002, .05); a.last = v; v.lead = true; v.key = a.key; v.shift = a.shift; n.voices.push(v); }
        a.next = t + (1 / d.rash) * (1 + .05 * Math.sin((t - a.t0) * 2.3 + a.key)) * (.95 + Math.random() * .1); if (n.voices.length > 40) n.voices = n.voices.filter(q => q.live);
      }
    }
  }
  set(bus, v, glide = .03) { (this.bus[bus] || this.layerBus(bus)).gain.setTargetAtTime(v, this.ctx.currentTime, glide); }
}
function hold(param, t, value = null) { const now = value ?? param.value; param.cancelScheduledValues(t); param.setValueAtTime(now, t); }

/** a concert hall: separate early reflections left and right, then a dense tail in which bass lasts longest and high notes die first */
function hallIR(ctx, len = 3.2) {
  const sr = ctx.sampleRate, n = Math.floor(sr * len), b = ctx.createBuffer(2, n, sr); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const cuts = [350, 1400, 4200].map(f => 1 - Math.exp(-2 * Math.PI * f / sr)), T60 = [2.5, 2.3, 1.7, .8], K = T60.map(s => Math.exp(-6.91 / (s * sr))), amp = [1.1, 1, .8, .5];
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch), pre = Math.floor(sr * .024), l = [0, 0, 0], E = [...amp]; let hp = 0;
    for (let i = pre; i < n; i++) { let x = rnd(), y = 0, low = 0; for (let j = 0; j < 3; j++) { l[j] += cuts[j] * (x - l[j]); y += (l[j] - low) * E[j] * (j ? 1 : 2.2); low = l[j]; } y += (x - low) * E[3]; for (let j = 0; j < 4; j++) E[j] *= K[j]; hp += .018 * (y - hp); d[i] = (y - hp) * Math.min(1, (i - pre) / (sr * .05) + .1); }
    for (const [ms, a] of [[13, .9], [21, .75], [29, .7], [37, .55], [46, .5], [61, .4], [78, .3]]) { const at = Math.floor(sr * (ms * (ch ? 1.09 : 1) + ch * 1.7) / 1000); for (let j = 0; j < 40; j++) d[at + j] += a * (ch ? -1 : 1) * Math.exp(-j / 9) * .9; }
  }
  return b;
}
/** a small tiled room, for the percussion */
function roomIR(ctx) {
  const sr = ctx.sampleRate, n = Math.floor(sr * .42), b = ctx.createBuffer(2, n, sr); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0, hp = 0; for (let i = Math.floor(sr * .003); i < n; i++) { const s = i / sr; lp += (.6 * Math.exp(-s * 5) + .08) * (rnd() - lp); hp += .02 * (lp - hp); const early = s < .045 ? (Math.abs(rnd()) > .985 ? 5 : .25) : 1; d[i] = (lp - hp) * early * Math.exp(-s * 15); } }
  return b;
}
export { db, ratio };
