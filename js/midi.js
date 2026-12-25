// Reads MIDI performances: arranger style files (.sty: a Standard MIDI File with a marker per section) and plain .mid files.
// Every drum note becomes a stroke of the app's own instruments; the player's timing and force are kept exactly.

// Drum charts, note = instrument + stroke + level in dB, after the "Drum/key Assignment List" of the Yamaha PSR-A2000 data list.
// x: nothing like it here, left out. Kick, snare, hats and shakers go to tbel, tar and the riq's jingles.
const K = s => Object.fromEntries(s.split(' ').flatMap(i => { const [n, v] = i.split('='); return n.split(',').map(k => [k, v === 'x' ? 0 : [v.slice(0, 3), v[3], +v.slice(4) || 0]]); }));
const ARABIC1 = K('13=drbk 14=drbd 15=drbk 16=drbT-2 17=drbD 18=tblD-3 19=drbT 20=tblT-2 21=drbS 22=tblT-6 23=drbR 24,26,28=clpC 25,27=x 29,33=tblT 31=tblD 30,32=sagO 34=sagC 35,36,38=riqt 37,39,40=riqT-4 41=riqJ 42,44=riqj 46,47=riqJ-3 43=riqJ-3 45=riqS 48,50=riqT 49,51=riqJ 52=riqD 53=tarT 54=dohD 55,57=dohS 56,58=dohT 59,60=dohS 61,63=dohT 62=dohD 64=drbS 65,84=drbD 66=drbR 67,69,71,72=drbk 68,70=drbR 73,74,75,76=drbt 77,78,79,80=drbT 81,83=drbS 82=drbR');
const ARABIC2 = K('24,27=tblD 26,28=tblT 25=riqt-4 29=benT-2 30=benD-4 31=benT-4 32=benT 33=benD 34,35=x 36=tblD-2 37=tarT-6 38,40=tarT-2 39=clpC 41,43,45=tblD-3 47,48,50=tblT-2 42,44=riqt-2 46=riqj 49,52,51=sagO-4 54=riqJ 56,58=x 53=dohD 55=dohT 57=dohS 59=benD 64=benT 60=dohD 61,63=dohT 62=dohS 65=drbD 66,68=drbT 67=drbt 69=drbS 70=drbR 71=drbT 72,76=sagO 74=sagC 73=tblD 75=tblT 77=riqD 78,80=riqT 79,81,84=riqt 82=riqJ 83=riqS');
const KHALIJI = K('13,16=benD 14,15,18=benT 17,23=tblT 19,21=tblD 20,22=sagO-3 24,27=tblD 25,26,28,29=tblT 30,32,34=drbS 31=drbD 33=drbt 35=riqj 36,39=sagC 37,38=sagO 40,42,43,45,48,50=benD 41,44,46,49,51=benT 47,52,53=clpC 54,55=taaD 56,57=taaT 58,59=taaT 60,64=benD 61,62,63,65=benT 66,68=tblD 67,69=tblT 70=tblT 71=tblD 72,74,76=tblD-2 77,79=tblT-1 73,75=tblT-6 78,81,86,88,89=tblD 80,82,83,84=tblT 85=riqJ 87=riqj');
const ARABMIX = K('13,14=benT-3 15=benD-3 16,20,29,31,33,35,36,38,40=x 17,21,24=tblD 18,22=tarT-6 19,23,25,26,28=tarT-2 27=clpC 30=riqt-2 32=riqj 34,39=riqJ-3 37=sagO-3 41=tblD-3 43=tblT-3 42=benT 44=benT-6 46=benD-3 45=riqJ-3 47,48,50,52,57,59=x 49=drbT-4 51=drbd 53=tblD 55=tblT 54,56,58=riqt-3 60,63,64=sagO 61,62=sagC 65=tblD-2 67,69=tblT 71=tblT-6 66,73=benD 68,70,75=benT 72=tblD 74,76=tblT 77=drbD 78,80=drbT 79=drbR 81,83,84=drbt 82=drbS');
const KHALMIX = K('13,14,15,31,49,50,51,65,69,71,76,77=x 16,17=tblT-3 18=benT-6 19=drbT-4 21=drbd 20=benT 22=benD-3 23=riqt-3 24=drbD 25,27=drbk 26,28,29=drbt 30=drbR 32=clpC 33=riqJ-3 34,38=tarT-2 40=tarT-6 35,36=tblD 37,39=sagO-4 41,43,45=tblD-3 47,48=tblT-3 42,44=riqt-2 46=riqj 52,53,54=riqJ 55,57,60=riqj 56=riqJ-3 58=riqS 59=riqD 61=drbT 62=drbD 63=drbS 64=drbk 66,70=benT 67=benD 68=x 72=tblD-3 73=tblT-3 74=x 75=tblT-3 78=drbT 79=drbD 80=drbk 81=drbT 82=drbS 83=riqt-3 84=riqj 85,86=benT 87,88,90=tblD 89,91=tblT');
const IRAN = K('36=benD 37,39=riqt 38,40=benT 41,42,43=x 44=clpC 45=x 46=x 47=tblD-3 48,49,50,51=tblT-3 52,55=tblD 53,57=tblT 54,56=tblD-2 58,59=drbR 60,65=drbD 61,63,68=drbk 62,67=drbT 64,69,71=drbS 66=drbT 70,72=drbR 73,78=x 74=riqD 75=riqt 76=riqT 77=riqS');
const IRANMIX = { ...IRAN, ...K('13=drbT-4 14=drbd 15=benT 16=benD-3 17,19,21=tblD-3 18,20=riqt-2 22=riqj 23=sagO-6 24=tblD 25=tarT-6 26,28=tarT-2 27=sagO-3 29=tblD 30,31=tblT 32=dohS 33=dohD 34,35=dohT 79,81=sagO 80,82=sagC 83,84=tblT-3') };
const TURK = K('13,16,20=tblD 14,15,17,18,19=tblT 21,22,24=bent 23,25=benT 26=benT 27=benD 28,30=sagC 29,31=sagO 32,34,44=riqt 33,35=riqT 36,47=riqD 37=riqJ 38=riqj 39=x 40,41=riqj 42,45,46=riqT 43=riqJ 48,49=tblT-3 50=tblD 51,52=clpC-6 53,54,58=dohT 55,56,57=dohT-8 59,60=dohS 61=dohD 62,63=drbR 64,67,68=drbt 65,66,71,74=drbT 69,70,72,73=drbk 75,76=drbS 77=drbD 78=drbR 79,80,81,83=drbT-3 82=drbS-3 84=drbd');
const STANDARD = K('35,36,33=tblD 38,40,31,34=tarT-2 37=tarT-6 39=clpC 41,43,45=tblD-4 47,48,50=tblT-3 22,42,44=riqt-2 26,46=riqj 58=tblD-4 49,57,55,52=sagO-5 51,59,53=riqt-6 54=riqJ-3 60=drbT-4 61=drbd 62=benT-6 63=benT 64=benD-3 65,66=tblT-5 69,70,82=riqt-3');
const KIT = { 36: ARABIC1, 35: ARABIC2, 37: KHALIJI, 64: ARABMIX, 65: KHALMIX, 66: IRANMIX, 38: IRAN, 67: TURK };
// how loud a full stroke of each kind is; the velocity scales it from there
const FULL = { drb: { D: 1, d: .6, T: .92, t: .46, k: .4, S: 1 }, doh: { D: .7, d: .4, T: .55, t: .3 }, riq: { D: .75, T: .75, t: .42, j: .34, J: .6, S: .75 }, ben: { D: .85, d: .5, T: .92, t: .4, S: 1.05 }, taa: { D: .6, T: .75, t: .36 }, tar: { T: .65, t: .34, R: .6 }, tbl: { D: .42, d: .26, T: .42, t: .25 }, clp: { C: 1, c: .6 }, sag: { O: .62, C: .62, c: .42 } };
export const LANES = Object.keys(FULL);

function varlen(b, i) { let v = 0, c; do { c = b[i++]; v = v << 7 | c & 127; } while (c > 127); return [v, i]; }
/** all events of a Standard MIDI File in time order: [tick, status, data]; meta events have status 256 + type */
export function events(b) {
  const D = new DataView(b.buffer, b.byteOffset, b.length), id = i => String.fromCharCode(...b.subarray(i, i + 4)); if (b.length < 22 || id(0) !== 'MThd') throw new Error('not a MIDI file');
  const n = D.getUint16(10), div = D.getUint16(12), out = []; if (!div || div & 0x8000) throw new Error('unsupported time base'); let p = 8 + D.getUint32(4);
  for (let k = 0; k < n && p + 8 < b.length && id(p) === 'MTrk'; k++) {
    let i = p + 8, end = Math.min(b.length, i + D.getUint32(p + 4)), t = 0, run = 0, d, len; p = end;
    while (i < end) {
      [d, i] = varlen(b, i); t += d; let s = b[i]; if (s > 127) i++; else s = run;
      if (s === 255) { const ty = b[i]; [len, i] = varlen(b, i + 1); out.push([t, 256 + ty, b.subarray(i, i + len)]); i += len; } else if (s === 240 || s === 247) { [len, i] = varlen(b, i); i += len; } else if (s < 128) throw new Error('damaged MIDI file');
      else { run = s; len = s >> 4 === 12 || s >> 4 === 13 ? 1 : 2; out.push([t, s, b.subarray(i, i + len)]); i += len; }
    }
  }
  return { div, ev: out.map((e, i) => [e, i]).sort((x, y) => x[0][0] - y[0][0] || x[1] - y[1]).map(x => x[0]) };
}
const r3 = x => Math.round(x * 1000) / 1000;

/** bytes -> { bpm, beats (in a bar), tern, sec: { A: { n: beats, ev: [[beat, lane, stroke, gain]], bs: [[beat, length, semitones, gain]] }, …, fA: fill } } */
export function read(bytes) {
  const { div, ev } = events(bytes), marks = [], S = [], B = [], bank = {}, prog = {}, vol = {}, on = {}; let tempo = 0, num = 4, den = 4, last = 0, kc = 10;
  for (const [t, s, x] of ev) {
    const b = t / div; last = Math.max(last, b);
    if (s === 0x151) tempo ||= 6e7 / (x[0] << 16 | x[1] << 8 | x[2]); else if (s === 0x158 && b < 1) { num = x[0]; den = 2 ** x[1]; }
    else if (s === 0x106) { const m = String.fromCharCode(...x).trim(); if (/^(Main|Fill|Intro|Ending)/.test(m)) marks.push([b, m]); else if (marks.length) marks.push([b, '']); }
    if (s > 255) continue; const h = s >> 4, c = s & 15, v = (vol[c + 'v'] ?? 100) / 100 * (vol[c + 'x'] ?? 127) / 127;
    if (h === 11) { if (x[0] === 0) bank[c] = x[1]; else if (x[0] === 7) vol[c + 'v'] = x[1]; else if (x[0] === 11) vol[c + 'x'] = x[1]; } else if (h === 12) prog[c] = x[0];
    else if (h === 8 || h === 9) {
      if (c === kc && on[x[0]]) { const [b0, g] = on[x[0]]; delete on[x[0]]; B.push([b0, b - b0, x[0], g]); }
      if (h === 9 && x[1]) {
        if (c === kc) on[x[0]] = [b, x[1] * v];
        else if (c === 9 || (c === 8 && ((bank[c] ?? 0) > 125))) { const k = (bank[c] === 126 && KIT[prog[c]]) || STANDARD, q = k[x[0]]; if (q) S.push([b, q[0], q[1], x[1] * v * 10 ** (q[2] / 32)]); }
      }
    }
  }
  if (S.length < 4) throw new Error('no drum part in this file');
  if (marks.length) marks.push([last, '']); else B.length = 0;                                       // in a plain song file channel 11 can be any instrument
  const compound = den === 8 && num % 3 === 0, q = compound ? 1.5 : 4 / den < 1 && num % 2 ? .5 : 1, beats = num * 4 / den / q;    // the beat, in quarter notes
  const pos = S.map(e => ((e[0] / q) % 1 + 1.04) % 1 - .04), near = (...a) => pos.filter(p => a.some(z => Math.abs(p - z) < .055)).length, tern = compound || near(1 / 3, 2 / 3, .38) > 1.2 * near(.25, .5, .75);
  const top = S.map(e => e[3]).sort((a, b) => a - b)[Math.floor(S.length * .85)], out = {};
  const cut = (from, to) => {
    const n = Math.round((to - from) / q), ev = [], tie = {};
    for (const [b, l, c0, v] of S) {
      const p = (b - from) / q; if (p < -.04 || p >= n - .04) continue; const F = FULL[l], g = v => Math.min(1.25, (v / top) ** 1.5);
      if (c0 === 'R' && l === 'drb') { for (let i = 0; i < 5; i++) ev.push([r3(p + i * .046 * (tempo || 120) / 60 / q), l, 'Tktkt'[i], r3(g(v) * F.t * (1.1 - .12 * i))]); continue; }
      const c = F[c0] ? c0 : { S: 'T', d: 'D', D: 'T', k: 't' }[c0] || 'T', key = l + c + Math.round(p * 24), w = r3(g(v) * F[c]);
      if (tie[key]) { tie[key][3] = Math.max(tie[key][3], w); continue; } if (w < .012) continue; ev.push(tie[key] = [r3(p), l, c, w]);
    }
    const N = B.filter(e => e[0] >= from - .04 * q && e[0] < to - .04 * q), lo = N.length ? Math.min(...N.map(e => e[2])) : 0, count = {}; for (const e of N) if (e[2] % 12 === 0) count[e[2]] = (count[e[2]] || 0) + 1;
    const root = +Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] || lo - lo % 12, bs = N.map(([b, d, k, v]) => [r3((b - from) / q), r3(Math.min(d / q, 4)), Math.max(-7, Math.min(12, k - root)), r3(.6 + .4 * Math.min(1, v / 110))]);
    return { n, ev: ev.sort((a, b) => a[0] - b[0]), ...(bs.length ? { bs } : {}) };
  };
  if (marks.length) {
    for (let i = 0; i < marks.length - 1; i++) {
      const m = /^(Main|Fill In|Intro|Ending) (\w+)/.exec(marks[i][1]); if (!m) continue; const k = { Main: '', 'Fill In': 'f', Intro: 'i', Ending: 'e' }[m[1]] + m[2][0]; if (out[k] || (m[1] === 'Fill In' && m[2] === 'BA')) continue;
      const c = cut(marks[i][0], marks[i + 1][0]); if (c.ev.length > 2 && c.n >= 2 && c.n < 200) out[k] = c;
    }
  } else {                                                                                            // a song: its drum part from the first to the last full bar, up to 32 bars
    const bar = beats * q, a = Math.floor(S[0][0] / bar + .05) * bar, z = Math.max(a + bar, Math.min(a + 32 * bar, Math.floor((S.at(-1)[0] + .1) / bar) * bar + bar)); out.A = cut(a, z);
  }
  if (!['A', 'B', 'C', 'D'].some(k => out[k])) throw new Error('no rhythm found in this file');
  return { bpm: Math.round((tempo || 120) / q), beats, tern, sec: out };
}
