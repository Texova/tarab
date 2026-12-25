// What the fingers do: notes, slides, ornaments, hold, vibrato by moving up and down on a key.
import { mod } from './maqam.js';

export class Player {
  constructor(E, A, tuning, onkeys = () => {}) { Object.assign(this, { E, A, tuning, onkeys, down: new Map(), latched: [], legato: true, slur: 0, orn: false, rash: false, hold: false, split: null, sync: false }); }
  get now() { return this.E.ctx.currentTime; }
  notes() { return [...this.down.values(), ...this.latched].filter(d => d.note).map(d => d.note); }

  press(id, key, vel = .9) {
    const t = this.now; if (this.down.has(id)) this.release(id);
    if (this.sync && !this.A.running) { this.sync = false; this.A.start(t + .01); }
    if (this.split !== null && key < this.split) { this.A.setRoot(key); this.down.set(id, { key }); if (!this.A.running) this.E.voice(this.A.style.bass, this.A.bassAt(0), t, { g: .5, out: this.E.bus.bass, dur: .9 }); return this.onkeys(); }
    if (this.latched.length && ![...this.down.values()].some(d => d.note)) { this.latched.forEach(d => this.end(d)); this.latched = []; }
    let prev = null; const held = [...this.down.values()].filter(d => d.note && !d.mute), p = this.tuning.pitch(key);
    if (this.legato) {
      if (held.length === 1 && t - held[0].note.t > .05 && Math.abs(held[0].note.p - p) < 13) { const d = held[0]; prev = d.note; prev.on = false; d.mute = true; if (d.h) d.h.off ||= t; }
      else if (!held.length && this.last && t - this.last.off < .26 && Math.abs(this.last.note.p - p) < 13) prev = this.last.note;      // finger lifted a moment ago: still one breath
    }
    this.last = null; this.down.set(id, this.begin(key, vel, prev)); this.onkeys();
  }
  /** how long the slide takes, 0 = no slide: longer for wide steps, shorter in quick passages */
  glide(p, prev) { const step = Math.abs(p - prev.p), since = this.now - prev.t; return Math.min(.05 + .012 * step, .17, since * .42) * this.slur; }
  begin(key, vel, prev) {
    const T = this.tuning, p = T.pitch(key); let turn = 0;
    if (this.orn && !prev) { let k = key + 1; while (!T.scale.some(s => s.pc === mod(k, 12))) k++; turn = T.pitch(k) - p; }
    return { key, vel, note: this.E.noteOn(p, { vel, prev, turn, glide: prev ? this.glide(p, prev) : .09 }), h: this.A.keyOn(key, this.now) };
  }
  // a connected line lingers a moment after the finger, so the next note can take over from a sounding one
  end(d) { this.E.noteOff(d.note, this.now + (this.legato ? .07 : 0)); if (d.h && !d.h.off) d.h.off = this.now; }
  release(id) {
    const d = this.down.get(id); if (!d) return; this.down.delete(id);
    if (d.note) {
      if (this.hold && !d.mute) this.latched.push(d); else if (!d.mute) { this.end(d); this.last = this.down.size ? null : { note: d.note, off: this.now }; }
      const back = [...this.down.values()].filter(q => q.mute).at(-1);                         // slide back to the key still held (trills)
      if (this.legato && !d.mute && back) { const n = this.begin(back.key, back.vel, d.note); Object.assign(back, n, { mute: false }); }
    }
    this.onkeys();
  }
  /** finger moved onto another key */
  slide(id, key) { const d = this.down.get(id); if (!d || d.key === key) return; const vel = d.vel || .85; if (d.note && !this.legato) { const n = this.begin(key, vel, d.note); d.note.on = false; if (d.h) d.h.off ||= this.now; this.down.set(id, n); this.onkeys(); } else { if (d.note) { const n = this.begin(key, vel, d.note); d.note.on = false; if (d.h) d.h.off ||= this.now; this.down.set(id, n); } else { this.down.delete(id); this.press(id, key, vel); } this.onkeys(); } }
  express(id, x) { this.down.get(id)?.note?.voices.forEach(v => this.E.setVib(v, x)); }
  setHold(on) { this.hold = on; if (!on) { this.latched.forEach(d => this.end(d)); this.latched = []; this.onkeys(); } }
  /** the tuning changed under the fingers */
  retune() { for (const d of [...this.down.values(), ...this.latched]) if (d.note?.on) { const p = this.tuning.pitch(d.key); if (Math.abs(p - d.note.p) > .001) this.E.repitch(d.note, p, .05); } }
  panic() { [...this.down.keys()].forEach(id => this.release(id)); this.latched.forEach(d => this.end(d)); this.latched = []; for (const v of this.E.voices) this.E.stop(v, this.now, .08); this.onkeys(); }
  tick(until) { if (this.rash) this.E.rash(this.notes(), until); else for (const n of this.notes()) n.pl.forEach(a => a.next = Math.max(a.next, this.now + .03)); }
}
