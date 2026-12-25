// Single instruments: how each one starts, ends and sings.
//   a attack, r release (seconds) - vib [rate Hz, depth cents, delay s] - scoop: cents below the note at the start
//   lo/hi: comfortable range; a combination folds notes outside it by octaves - pl: plucked - sl: slides between neighbouring notes - rash: tremolo speed
export const INST = {
  strings: { ar: 'وتريات عربية', en: 'Arabic strings', a: .035, r: 0.42, vib: [5.3, 5, .3], scoop: 22, lo: 50, hi: 92 },
  lowstrings: { ar: 'تشيلو وكونترباص', en: 'Low strings', a: .07, r: 0.45, vib: [5, 4, .3], scoop: 8, lo: 30, hi: 62 },
  tremstrings: { ar: 'وتريات تريمولو', en: 'Tremolo strings', a: .06, r: 0.4, vib: [5, 0, 0], lo: 55, hi: 88 },
  spiccato: { ar: 'وتريات قصيرة', en: 'Short strings', a: .002, r: .12, pl: 1, lo: 55, hi: 88 },
  pizzicato: { ar: 'نقر وتريات', en: 'Pizzicato', a: .001, r: 0.4, pl: 1, lo: 36, hi: 86 },
  violin: { ar: 'كمان شرقي', en: 'Solo violin', a: .035, r: 0.28, vib: [5.8, 15, .22], scoop: 38, lo: 55, hi: 96 },
  kamanja: { ar: 'كمنجة مغربية', en: 'Moroccan kamanja', a: .04, r: 0.27, vib: [6.1, 17, .18], scoop: 50, lo: 50, hi: 84 },
  piano: { ar: 'بيانو', en: 'Grand piano', a: .001, r: .42, pl: 1, lo: 24, hi: 105 },
  oud: { ar: 'عود', en: 'Oud', a: .001, r: 0.75, pl: 1, sl: 1, rash: 11, lo: 39, hi: 77 },
  qanun: { ar: 'قانون', en: 'Qanun', a: .001, r: 0.9, pl: 1, rash: 13, lo: 53, hi: 90 },
  nay: { ar: 'ناي عربي', en: 'Arabic nay', a: .045, r: 0.26, vib: [5.1, 17, .3], scoop: 45, lo: 55, hi: 86 },
  turkishney: { ar: 'ناي تركي', en: 'Turkish ney', a: .06, r: 0.32, vib: [4.6, 13, .4], scoop: 30, lo: 50, hi: 84 },
  flute: { ar: 'فلوت', en: 'Flute', a: .035, r: 0.24, vib: [5.2, 6, .3], scoop: 12, lo: 60, hi: 96 },
  oboe: { ar: 'أوبوا', en: 'Oboe', a: .03, r: 0.2, vib: [5.3, 8, .25], scoop: 20, lo: 57, hi: 88 },
  ghaita: { ar: 'غيطة / مزمار', en: 'Ghaita / Mizmar', a: .012, r: 0.13, vib: [6, 14, .2], scoop: 45, lo: 55, hi: 86 },
  altosax: { ar: 'ساكسفون ألطو', en: 'Alto sax', a: .025, r: 0.22, vib: [5.4, 13, .28], scoop: 40, lo: 49, hi: 82 },
  sopsax: { ar: 'ساكسفون سوبرانو', en: 'Soprano sax', a: .025, r: 0.22, vib: [5.5, 13, .28], scoop: 35, lo: 56, hi: 88 },
  tenorsax: { ar: 'ساكسفون تينور', en: 'Tenor sax', a: .025, r: 0.23, vib: [5.2, 13, .28], scoop: 40, lo: 44, hi: 78 },
  banjo: { ar: 'بانجو شعبي', en: 'Chaabi banjo', a: .001, r: 0.4, pl: 1, sl: 1, rash: 12, lo: 39, hi: 74 },
  guembri: { ar: 'كمبري', en: 'Guembri', a: .001, r: 0.3, pl: 1, sl: 1, lo: 30, hi: 60 },
  bass: { ar: 'كونترباص', en: 'Double bass', a: .002, r: 0.22, pl: 1, sl: 1, lo: 26, hi: 48 },
  ebass: { ar: 'باص', en: 'Electric bass', a: .001, r: 0.18, pl: 1, sl: 1, lo: 24, hi: 60 },
};

// Combinations: every part is a real instrument with its own place, octave, level and tiny delay.
const P = (i, g, p = 0, o = 0, d = 0, det = 0, x = {}) => ({ i, g, p, o, d, det, ...x });
// A string section is several desks: each its own recording, place, tuning and speed of sliding.
const desks = (g, o = 0, w = 1) => [P('strings', .6 * g, -.5 * w, o, 0, -5, { k: 0 }), P('strings', .52 * g, .48 * w, o, .016, 6, { k: 1 }), P('strings', .44 * g, -.08, o, .03, 1, { k: 2 })];
export const COMBOS = [
  { id: 'orchestra', ar: 'أوركسترا عربية', en: 'Arabic Orchestra', star: 1, parts: [
    ...desks(1), P('lowstrings', .5, .3, -1, .008), P('violin', .34, -.42, 0, .006, 4), P('kamanja', .26, -.55, 0, .014, -5),
    P('oud', .25, .34, 0, .002), P('qanun', .22, .55, 0, .007), P('qanun', .07, .62, 1, .016), P('nay', .42, -.24, 0, .012),
    P('turkishney', .3, .18, 0, .02, 3), P('oboe', .24, .1, 0, .01, -2), P('flute', .16, -.3, 1, .018)] },
  { id: 'takht', ar: 'تخت شرقي', en: 'Takht', parts: [P('oud', .6, .32), P('qanun', .5, .55, 0, .008), P('nay', .55, -.3, 0, .012), P('violin', .55, -.5, 0, .006)] },
  { id: 'ala', ar: 'جوق الآلة الأندلسية', en: 'Andalusi orchestra (Ala)', parts: [P('kamanja', .8, -.45), P('violin', .55, -.2, 0, .009, 5), P('kamanja', .4, .1, -1, .015, -4), P('oud', .68, .4, 0, .003), P('banjo', .13, .55, 0, .008), P('lowstrings', .35, .2, -1, .01)] },
  { id: 'chaabi', ar: 'جوق شعبي مغربي', en: 'Moroccan chaabi band', parts: [P('kamanja', 1, -.2), P('violin', .4, .3, 0, .012, 6), P('banjo', .27, .5, 0, .004), P('oud', .38, -.5, 0, .007)] },
  { id: 'strnay', ar: 'وتريات وناي', en: 'Strings + nay', parts: [...desks(.9), P('nay', .75, -.15, 0, .01), P('lowstrings', .35, .3, -1, .006)] },
  { id: 'strsax', ar: 'وتريات وساكسفون', en: 'Strings + sax', parts: [...desks(.8), P('altosax', .75, .12, 0, .006)] },
  { id: 'strnaysax', ar: 'وتريات وناي وساكسفون', en: 'Strings + nay + sax', parts: [...desks(.85), P('nay', .55, -.4, 0, .012), P('altosax', .55, .4, 0, .006)] },
  { id: 'strqanun', ar: 'وتريات وقانون', en: 'Strings + qanun', parts: [...desks(.75), P('qanun', .8, .3, 0, .004), P('qanun', .3, .45, 1, .012)] },
  { id: 'oudnay', ar: 'عود وناي', en: 'Oud + nay', parts: [P('oud', .66, .2), P('nay', .7, -.2, 0, .008)] },
  { id: 'oudqanun', ar: 'عود وقانون', en: 'Oud + qanun', parts: [P('oud', .9, -.3), P('qanun', .75, .35, 0, .009)] },
  { id: 'bigstrings', ar: 'وتريات كبيرة (أوكتاف)', en: 'Grand strings, octaves', parts: [...desks(.9), P('strings', .45, .2, 1, .012, 4), P('strings', .5, .1, -1, .008, -4), P('lowstrings', .4, .3, -1, .01), P('violin', .25, -.4, 0, .01, 6)] },
  { id: 'gnawaf', ar: 'فيوجن كناوي', en: 'Gnawa fusion', parts: [P('altosax', .8, .1), P('guembri', .8, 0, -1), P('flute', .3, -.4, 1, .01)] },
  { id: 'pianostr', ar: 'بيانو ووتريات', en: 'Piano + strings', parts: [P('piano', .85), ...desks(.5), P('lowstrings', .25, .3, -1, .006)] },
  { id: 'neys', ar: 'نايات', en: 'Two neys, octaves', parts: [P('nay', .8, -.3), P('turkishney', .6, .3, -1, .015, 3)] },
];

export const GROUPS = [
  { ar: 'مجموعات', en: 'Together', ids: COMBOS.map(c => c.id).filter(id => id !== 'pianostr') },
  { ar: 'بيانو', en: 'Piano', ids: ['piano', 'pianostr'] },
  { ar: 'وتريات', en: 'Strings', ids: ['strings', 'violin', 'kamanja', 'lowstrings', 'tremstrings', 'spiccato', 'pizzicato'] },
  { ar: 'آلات النقر', en: 'Plucked', ids: ['oud', 'qanun', 'banjo', 'guembri', 'bass', 'ebass'] },
  { ar: 'آلات النفخ', en: 'Wind', ids: ['nay', 'turkishney', 'altosax', 'tenorsax', 'sopsax', 'flute', 'oboe', 'ghaita'] },
];
// loudness correction in dB, from measuring every sound with the same melody
const DB = {orchestra: -.6, takht: 3, strsax: 2, chaabi: 2.8, ala: 1.8, oudnay: 3, strnaysax: 1.5, oudqanun: 1.8, strqanun: 2, gnawaf: -1.5, bigstrings: 0.5, strings: 2.5, neys: 2, piano: 6, pianostr: 2, violin: 5, kamanja: 5, lowstrings: -1, tremstrings: 5, spiccato: 4, pizzicato: 1, oud: 4, qanun: 5, guembri: -3, bass: -5, nay: 2, altosax: 2, turkishney: 2, tenorsax: 2, sopsax: 4, flute: 4, oboe: 3.5, ghaita: 4.5};
export const patch = id => ({ ...(COMBOS.find(c => c.id === id) || single(id)), db: DB[id] || 0 });
const single = id => ({ id, ...INST[id], parts: id === 'strings' ? desks(1) : id === 'kamanja' ? [P(id, .85, -.1), P(id, .3, .3, 0, .014, 5, { k: 1 })] : [P(id, 1, 0, 0, 0, 0, { solo: 1 })] });
