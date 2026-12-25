// Maqamat as cents above the tonic. A step ending in 50 is a quarter tone, played by the
// key above it lowered by 50 cents (so E half-flat is the E key, F half-sharp is the F# key).
export const NOTES = {
  do: ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'],
  abc: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
  ar: ['دو', 'دو♯', 'ري', 'مي♭', 'مي', 'فا', 'فا♯', 'صول', 'لا♭', 'لا', 'سي♭', 'سي'],
};
// on: usual tonic key. off: cents on the tonic itself (Sikah family starts on a quarter tone).
export const MAQAMAT = [
  { id: 'rast', ar: 'راست', en: 'Rast', on: 0, d: [0, 200, 350, 500, 700, 900, 1050], g: 'q' },
  { id: 'bayati', ar: 'بياتي', en: 'Bayati', on: 2, d: [0, 150, 300, 500, 700, 800, 1000], g: 'q' },
  { id: 'saba', ar: 'صبا', en: 'Saba', on: 2, d: [0, 150, 300, 400, 700, 800, 1000], g: 'q' },
  { id: 'sikah', ar: 'سيكاه', en: 'Sikah', on: 4, off: -50, d: [0, 150, 350, 550, 700, 850, 1050], g: 'q' },
  { id: 'huzam', ar: 'هزام', en: 'Huzam', on: 4, off: -50, d: [0, 150, 350, 450, 750, 850, 1050], g: 'q' },
  { id: 'husayni', ar: 'حسيني', en: 'Husayni', on: 2, d: [0, 150, 300, 500, 700, 850, 1000], g: 'q' },
  { id: 'suznak', ar: 'سوزناك', en: 'Suznak', on: 0, d: [0, 200, 350, 500, 700, 800, 1100], g: 'q' },
  { id: 'nairuz', ar: 'نيروز', en: 'Nairuz', on: 0, d: [0, 200, 350, 500, 700, 850, 1000], g: 'q' },
  { id: 'shuri', ar: 'بياتي شوري', en: 'Bayati Shuri', on: 2, d: [0, 150, 300, 500, 600, 900, 1000], g: 'q' },
  { id: 'jiharkah', ar: 'جهاركاه', en: 'Jiharkah', on: 5, d: [0, 200, 400, 500, 700, 900, 1050], g: 'q' },
  { id: 'iraq', ar: 'عراق', en: 'Iraq', on: 11, off: -50, d: [0, 150, 350, 500, 650, 850, 1050], g: 'q' },
  { id: 'hijaz', ar: 'حجاز', en: 'Hijaz', on: 2, d: [0, 100, 400, 500, 700, 800, 1000], g: 'p' },
  { id: 'hijazr', ar: 'حجاز (راست)', en: 'Hijaz, Rast upper', on: 2, d: [0, 100, 400, 500, 700, 850, 1000], g: 'q' },
  { id: 'hijazkar', ar: 'حجاز كار', en: 'Hijaz Kar', on: 0, d: [0, 100, 400, 500, 700, 800, 1100], g: 'p' },
  { id: 'nahawand', ar: 'نهاوند', en: 'Nahawand', on: 0, d: [0, 200, 300, 500, 700, 800, 1000], g: 'p' },
  { id: 'nahawandh', ar: 'نهاوند حجاز', en: 'Nahawand Hijaz', on: 0, d: [0, 200, 300, 500, 700, 800, 1100], g: 'p' },
  { id: 'kurd', ar: 'كرد', en: 'Kurd', on: 2, d: [0, 100, 300, 500, 700, 800, 1000], g: 'p' },
  { id: 'ajam', ar: 'عجم', en: 'Ajam', on: 10, d: [0, 200, 400, 500, 700, 900, 1100], g: 'p' },
  { id: 'nakriz', ar: 'نكريز', en: 'Nakriz', on: 0, d: [0, 200, 300, 600, 700, 900, 1000], g: 'p' },
  { id: 'nawaathar', ar: 'نوا أثر', en: 'Nawa Athar', on: 0, d: [0, 200, 300, 600, 700, 800, 1100], g: 'p' },
  { id: 'atharkurd', ar: 'أثر كرد', en: 'Athar Kurd', on: 0, d: [0, 100, 300, 600, 700, 800, 1100], g: 'p' },
  { id: 'zanjaran', ar: 'زنجران', en: 'Zanjaran', on: 0, d: [0, 100, 400, 500, 700, 900, 1000], g: 'p' },
  { id: 'maya', ar: 'طبع الماية', en: 'Al-Maya', on: 0, d: [0, 200, 400, 500, 700, 900, 1100], g: 'm' },
  { id: 'rasddhil', ar: 'رصد الذيل', en: 'Rasd ad-Dhil', on: 0, d: [0, 200, 400, 500, 700, 900, 1000], g: 'm' },
  { id: 'isbihan', ar: 'الإصبهان', en: 'Al-Isbihan', on: 2, d: [0, 100, 300, 500, 700, 800, 1000], g: 'm' },
  { id: 'hijazkbir', ar: 'الحجاز الكبير', en: 'Hijaz al-Kabir', on: 2, d: [0, 100, 400, 500, 700, 900, 1000], g: 'm' },
  { id: 'hijazmsh', ar: 'الحجاز المشرقي', en: 'Hijaz al-Mashriqi', on: 2, d: [0, 200, 300, 500, 700, 900, 1000], g: 'm' },
  { id: 'rasdm', ar: 'الرصد المغربي', en: 'Rasd (pentatonic)', on: 2, d: [0, 200, 500, 700, 900], g: 'm' },
  { id: 'gnawa', ar: 'كناوي خماسي', en: 'Gnawa pentatonic', on: 2, d: [0, 300, 500, 700, 1000], g: 'm' },
  { id: 'sous', ar: 'سوسي خماسي', en: 'Souss pentatonic', on: 7, d: [0, 200, 400, 700, 900], g: 'm' },
];
export const mod = (a, n) => ((a % n) + n) % n;

// the shapes of these scales on the keys (a half flat sits on its own key), for hearing by ear which one is being played
const SHAPES = [...new Map(MAQAMAT.filter(m => !m.off && m.d.length === 7).map(m => { const k = m.d.map(c => Math.ceil(c / 100)); return [k.join(), k]; })).values()];

export class Tuning {
  constructor() { this.maqam = MAQAMAT[0]; this.tonic = 0; this.pc = new Float32Array(12); this.key = {}; this.a4 = 440; this.transpose = 0; this.apply(); }
  /** set the 12 keys from the maqam; single-key changes are cleared */
  apply(maqam = this.maqam, tonic = this.tonic) {
    this.maqam = maqam; this.tonic = tonic; this.pc.fill(0); this.key = {};
    this.scale = maqam.d.map(c => {
      const abs = tonic * 100 + (maqam.off || 0) + c, k = Math.ceil(abs / 100 - 1e-6), pc = mod(k, 12);
      this.pc[pc] = abs - k * 100; return { k: k - tonic, pc };         // k = semitone keys above the tonic key
    });
  }
  /** no maqam is chosen any more: the keyboard listens. notes: [[key class, seconds]], the last one is where the melody rests now.
      Only the home note and the scale of the accompaniment follow; the keys keep the tuning the player gave them */
  learn(notes) {
    const W = new Float32Array(12); let sum = 0; notes.forEach(([pc, d], i) => { const w = Math.min(1, d + .12) * (.45 + .55 * (i + 1) / notes.length); W[pc] += w; sum += w; }); if (!sum) return;
    const last = notes.at(-1)[0], now = this.scale.map(s => s.k).join(); let best = -9, B = null;
    for (let t = 0; t < 12; t++) SHAPES.forEach((K, i) => { const inside = K.reduce((a, k) => a + W[(t + k) % 12], 0) / sum, s = inside - 1.6 * (1 - inside) + .5 * W[t] / sum + .06 * (W[(t + 7) % 12] > 0) + (last === t ? .1 : 0) + (notes[0][0] === t ? .06 : 0) + (t === this.tonic ? .07 : 0) + (t === this.tonic && K.join() === now ? .05 : 0) - i * .002; if (s > best) { best = s; B = [t, K]; } });
    this.tonic = B[0]; this.scale = B[1].map(k => ({ k, pc: (B[0] + k) % 12 }));
  }
  cents(key) { return key in this.key ? this.key[key] : this.pc[mod(key, 12)]; }
  /** sounding pitch of a key as a fractional midi number */
  pitch(key) { return key + this.cents(key) / 100 + this.transpose + 12 * Math.log2(this.a4 / 440); }
  toggle(key, one) {
    const v = this.cents(key) === 0 ? -50 : 0; this.set(key, v, one); return v;
  }
  set(key, v, one) {
    if (one) { if (v === this.pc[mod(key, 12)]) delete this.key[key]; else this.key[key] = v; }
    else { this.pc[mod(key, 12)] = v; for (const k in this.key) if (mod(+k, 12) === mod(key, 12)) delete this.key[k]; }
  }
  /** key number of scale degree n (0 = tonic, may be negative or above the octave) near an octave */
  degKey(n, oct) { const L = this.scale.length, o = Math.floor(n / L); return 12 * (oct + 1 + o) + this.tonic + this.scale[mod(n, L)].k; }
  degOf(key) { const pc = mod(key, 12); return this.scale.findIndex(s => s.pc === pc); }
  /** companions of a bass degree that ring true in this maqam: a third is only used when it is a real minor or major one */
  chord(deg) {
    const L = this.scale.length, p = i => this.pitch(this.degKey(deg + i, 3)), r = p(0), out = { root: 0, fifth: null, third: null };
    for (let i = 1; i < L; i++) { const d = p(i) - r; if (Math.abs(d - 7) < .2) out.fifth = i; if (out.third === null && (Math.abs(d - 3) < .2 || Math.abs(d - 4) < .2)) out.third = i; }
    if (out.fifth === null) for (let i = 1; i < L; i++) if (Math.abs(p(i) - r - 5) < .2) { out.fourth = i; break; }
    return out;
  }
}
