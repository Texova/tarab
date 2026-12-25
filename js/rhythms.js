// The iqa'at. One character is one step; a string shorter than the bar is stretched over it,
// a longer one runs over several bars. "." is silence, small letters are ghost strokes.
//   drb darbuka  D dum  T tak  K ka  S slap        doh duholla (bass darbuka)
//   ben bendir   taa taarija   riq (j J = jingles) tar jingled tar of al-ala (R = roll)
//   tbl big drum (D left, T stick)   qrq qraqeb (A open, B closed)   clp claps   sag finger cymbals
//   tk: this part is a recorded performance (samples/takes.json); its pattern is used only until that has loaded
//   bs bass and cp plucked comping: scale steps above the bass note: 1 3 4 5 8, 7 = step below, v = fifth below, c = chord
// Four entries = variations A B C D (a missing one repeats the one before).
const M = (n, s, name) => ({ n, s, name });
const T68 = M(12, 6, '6/8'), T128 = M(24, 6, '12/8'), B44 = M(16, 4, '4/4'), B24 = M(8, 4, '2/4');
const c4 = 'C..C..C..C..', c4o = 'c..C..c..C..', up = '.tt.tt.tt.tt';
export const CATS = [
  { id: 'm6', ar: 'مغربي ٦/٨', en: 'Moroccan 6/8' }, { id: 'm4', ar: 'مغربي ثنائي', en: 'Moroccan 4/4' },
  { id: 'sh', ar: 'شرقي', en: 'Egypt, tarab' }, { id: 'kh', ar: 'خليجي', en: 'Gulf, Levant' }, { id: 'mw', ar: 'موشحات', en: 'Muwashshah' },
];
// Tempos are the usual ones: measured in recordings of chaabi, aita, jebli, reggada, gnawa, dakka, ahidous, abidat, hamadcha, malhoun,
// raï, modern Moroccan song, khaliji and dabke; in ternary styles the beat is the dotted quarter.
const S = [];
const add = (cat, id, ar, en, m, bpm, o) => S.push({ cat, id, ar, en, m, bpm, sway: 0, bass: 'bass', comp: 'oud', ...o });

/* ================= Moroccan 6/8 and 12/8 ================= */
// The backbone (documented as "the ternary rhythm of Morocco"): no dum ever falls on a beat, the claps do.
add('m6', 'chaabi', 'شعبي كازاوي', 'Chaabi Casablanca', T128, 156, { sway: 0.35, bass: 'ebass', comp: 'banjo',
  drb: ['T.T.D..T..D.', 'TkTkDkkTkkDk', 'TkTkDkkTkSDk', 'T.k.T.kkD.k.k.T.k.kkD.k.'], ben: ['..T.D..T..D.', '..T.D..T..D.', 'T.T.D..T.TD.'], taa: ['', '.tt.tt.tt.tt', 'TttTttTttTtt'], clp: ['', '', c4], riq: ['', '', '', 'TjjTjjTjjTjj'],
  bs: ['1...1..5..1.', '..1.1..5..1.', '..181..5..1.', '..181..5.v1.1.1.1..5.v81'], cp: ['', 'c.c..c.c..c.', 'c.cc.cc.cc.c'], st: ['', '', 'c.....c.....', 'c..c..c..c..'] });
add('m6', 'chaabi_rapid', 'شعبي سريع (الركزة)', 'Chaabi Rapid (Rekza)', T68, 176, { sway: 0.3, bass: 'ebass', comp: 'banjo',
  drb: ['T.T.D.', 'TkTkDk', 'TkTkDkTkTSDk', 'TkTkDkSkTkDk'], ben: ['..T.D.', 'T.T.D.'], taa: ['.tt.tt', 'TttTtt'], clp: ['', 'C..C..'], tbl: ['', '', '....D.', 'T...D.'], bs: ['1...1.', '1...1.5...v.', '1.1.1.5.5.v.'], cp: ['', 'c.cc.c'], st: ['', '', 'c..c..'] });
add('m6', 'marsaoui', 'العيطة المرساوية', 'Aita Marsaouia', T128, 136, { sway: 0.4, comp: 'oud',
  ben: ['..T.D..T..D.', 'T.T.D..T..D.', 'T.T.D.tT.tD.'], taa: ['T..T..T..T..', 'T.tT.tT.tT.t', 'TttTttTttTtt'], drb: ['', '..T.D..T..D.', 'TkTkDkkTkkDk', 'T.k.T.k.D.k.k.T.k.k.D.kk'], clp: ['', '', c4o, c4], bs: ['1...1..5..1.', '1...1..5..1.', '1...13.5.v1.'], cp: ['', '1.5.8..5..1.', '1.5.8.8583.1'] });
add('m6', 'hasbaoui', 'العيطة الحصباوية', 'Aita Hasbaouia', T128, 114, { sway: 0.5, comp: 'oud',
  ben: ['..T.D..T.SD.', 'T.T.D..T.SD.'], taa: ['T..T..T..T..', 'T.tT.tTttT.t', 'TttTttTttTtt'], drb: ['', '', '..T.D..T.SD.', 'TkTkDkkTkSDk'], tbl: ['', '....d.....d.'], clp: ['', '', '', c4], bs: ['1.....5...1.', '1...1.5...1.', '1...1.5..v1.'], cp: ['', '1..5..8..5..', '1.35.38.35.1'] });
add('m6', 'zaari', 'العيطة الزعرية', 'Aita Zaaria', T68, 150, { sway: 0.4, comp: 'oud',
  ben: ['T.T.D.', 'T.T.D.T.tTD.'], taa: ['TttTtt', 'TttTttTtTTtt'], drb: ['', 'TkTkDk', 'T.k.TkkkD.k.'], clp: ['', '', 'C..C..'], bs: ['1...1.', '1...1.5...1.'], cp: ['', 'c..c.c', 'c.cc.c'] });
add('m6', 'jebli', 'الطقطوقة الجبلية', 'Taktouka Jeblia', T68, 130, { sway: .3, comp: 'oud',
  tbl: ['D...D.', 'D..TD.', 'D.tTD.'], taa: ['T.TT.T', 'TttTTt'], tar: ['', 'T..T.t', 'T.tT.t'], drb: ['', '', 'D.TKD.', 'DkTkDk'], clp: ['', '', '', 'C..C..'], bs: ['1...5.', '1..15.', '1.315.'], cp: ['', '1.5.8.', '1358.5'], st: ['', '', '', 'c.....'] });
add('m6', 'berouali', 'بروالي', 'Berouali', T68, 145, { sway: 0.35, comp: 'oud',
  drb: ['TKTKD.', 'TkTkDk', 'TkTkDkTkTTDk'], riq: ['T..T..', 'TjtTjt', 'TjtTJt'], ben: ['', '....D.', 'T...D.'], clp: ['', '', '', 'C..C..'], bs: ['1...1.', '1...5.1...v.'], cp: ['', '1.5.8.', '1.5583'] });
add('m6', 'filalia', 'فيلالية', 'Filalia', T128, 134, { sway: 0.4, comp: 'banjo',
  ben: ['T.T.D..T.TD.', 'T.T.D..T.TD.', 'T.TtD.tT.TD.'], taa: ['', 'T.tT.tT.tT.t', 'TttTttTttTtt'], drb: ['', 'T.T.D..T.TD.', 'TkTkDkkTkTDk'], tbl: ['', '', '....D.....D.'], clp: ['', c4o, c4], bs: ['1...1..5..1.', '1...1..5.51.', '1.1.1..5.v1.'], cp: ['', 'c...c..c..c.', 'c.c.c.cc.cc.'] });
add('m6', 'gnawa68', 'كناوي ٦/٨', 'Gnawa 6/8', T68, 134, { tk: { qrq: 'q3' }, sway: 1, bass: 'guembri', comp: '',
  qrq: ['A.bA.b', 'AbbAbb', 'A.BAbB', 'AbBAbB'], tbl: ['', 'T.DTD.', 'T.DTD.'], clp: ['', 'C..C..', 'C.cC.c'], bs: ['1..5.1', '1.x5.1x.85x.', '1x.5x18x5.x1', '1x15x18x53x1'], pad: 0 });
add('m6', 'gnawa_trance', 'كناوي جذبة', 'Gnawa Jedba (trance)', T68, 160, { tk: { qrq: 'q3' }, sway: .8, bass: 'guembri', comp: '',
  qrq: ['AbbAbb', 'AbBAbB'], tbl: ['D..D..', 'D.TD.T', 'DtTDtT'], clp: ['', 'C..C..'], bs: ['1.x1.5', '1.x1.58.x5.1', '1x11x58x85x1'], pad: 0 });
add('m6', 'issawa', 'عيساوي', 'Issawa', T68, 134, { sway: .4, comp: '',
  tbl: ['D...D.', 'D.T.D.', 'DtT.Dt'], ben: ['T.TT.T', 'T.tT.t', 'TttTtT'], taa: ['', 'TttTtt'], tar: ['', '', 'T.tT.t'], clp: ['', '', '', 'C..C..'], drb: ['', '', '', 'T.T.D.'], bs: ['1.....', '1...1.', '1..51.'], drone: 1 });
add('m6', 'hamadcha', 'حمادشة', 'Hamadcha', T68, 136, { sway: 0.4, comp: '',
  drb: ['D.TD.T', 'D.TDkT', 'DkTDkT'], ben: ['....D.', 'T...D.'], taa: ['T..T..', 'TttTtt'], tbl: ['', '', 'D...D.'], clp: ['', '', 'C..C..'], bs: ['1.....', '1..1..', '1.51.5'], drone: 1 });
add('m6', 'ahidous', 'أحيدوس', 'Ahidous (Middle Atlas)', T128, 126, { sway: .3, comp: '',
  ben: ['t.D.t.t.D.t.', 'tDT.t.tDT.t.', 'tDTtT.tDTtT.'], tbl: ['', '....D.....D.', 'D...D.D...D.'], taa: ['', '', 'T..T..T..T..'], clp: ['', c4], bs: ['1.....1.....', '1...1.1...1.', '1...1.5...1.'], drone: 1 });
add('m6', 'houara', 'هوارة', 'Houara (Houariyat)', T128, 144, { sway: 0.45, comp: '',
  taa: ['T.TT.TT.TT.T', 'TtTTtTTtTTtT', 'TTTTtTTTTTtT'], ben: ['..T.D..T..D.', 'T.T.D..T..D.', 'T.TTD.TT.TD.'], qrq: ['', 'A..A..A..A..', 'AbbAbbAbbAbb'], clp: ['', 'C..C..C..C..', 'C.cC.cC.cC.c'], drb: ['', '', '', 'TkTkDkkTkkDk'], bs: ['1...1.....1.', '1...1..5..1.'], drone: 1 });
add('m6', 'dakka68', 'الدقة المراكشية (السريع)', 'Dakka Marrakchia, fast', T128, 158, { sway: 0.35, comp: '',
  taa: ['T..T..T..T..', 'TttTttTttTtt', 'TTtTTtTTtTTT'], ben: ['....D.....D.', 'T...D..T..D.'], qrq: ['A..A..A..A..', 'A.bA.bA.bA.b'], clp: [c4, 'C..C.CC..C.C', 'C.CC.CC.CC.C'], drb: ['', '', 'T.T.D..T..D.'], bs: ['1...........', '1.....5...1.'], drone: 1 });
add('m6', 'aissaoui_hadra', 'حضرة', 'Hadra', T68, 112, { sway: .2, comp: '', ben: ['D.TD.T', 'D.TDtT', 'DtTDtT'], tar: ['', 'T.tT.t'], clp: ['', '', 'C..C..'], tbl: ['', '', '', 'D..D..'], bs: ['1.....', '1..1..', '1..5..'], drone: 1 });
add('m6', 'quddam', 'ميزان القدام', 'Mizan Quddam (Ala)', T68, 112, { comp: 'oud',
  tar: ['T.tT.t', 'TttT.t', 'TttTtt'], drb: ['D.TT..', 'D.TTk.', 'DkTTkk'], riq: ['', '', 'D.jT.j'], bs: ['1..5..', '1..5.v', '1.35.1'], cp: ['1.5.5.', '1.5.58', '135853'], st: ['', '', 'c..c..'] });
add('m6', 'malhoun68', 'ملحون ٦/٨', 'Malhoun 6/8', T128, 132, { sway: .3, comp: 'oud',
  taa: ['T.TT.TT.TT.T', 'TtTTtTTtTTtT'], drb: ['..TTD.TT.TD.', 'T.T.D.tkT.T.tkT.D.tkt.k.'], clp: ['', '', c4o], tar: ['', 'T..t..T..t..'], bs: ['1...1..5..1.', '1...1..5.v1.'], cp: ['1.5.8.5.3.1.', '135.8.583.1.'] });
add('m6', 'andalus', 'أندلسي (الآلة) ١٢/٨', 'Andalusi 12/8', T128, 108, { comp: 'oud',
  drb: ['..TTD.TT.TD.', 'T.T.D.tkT.T.tkT.D.tkt.k.'], tar: ['T..T..T..T..', 'T.tT.tT.tT.t', 'TttTttTttTtt'], bs: ['1.....5.....', '1...1.5...1.'], cp: ['1.5.8.5.8.5.', '1.558.5.853.'], st: ['', '', '', 'c.....c.....'] });
add('m6', 'raicha', 'راي مغربي ٦/٨', 'Oujda Raï 6/8', T68, 130, { sway: .3, bass: 'ebass', comp: 'banjo', drb: ['D.TT.T', 'DkTTkT', 'DkTTkTDkTTTT'], tbl: ['D.....', 'D...D.'], clp: ['', '...C..', '...C.c'], qrq: ['', '', 'b.bb.b'], bs: ['1.11.5', '1.1185', '1.11.51.1v.7'], cp: ['', '..c..c', 'c.cc.c'], st: ['', '', '', 'c..c..'] });
// measured in a Berkane recording: dum 1 . tak 2 dum | . dum tak dum, eight even steps at about 98
add('m6', 'reggada', 'ركادة', 'Reggada (Berkane)', B24, 98, { sway: .3, comp: '',
  ben: ['D.TD.DT.', 'D.TDtDTD', 'DtTDtDTD'], tbl: ['D..D.D..', 'D..D.D.D', 'D.TD.DTD'], clp: ['', '', '..C...C.'], drb: ['', 'D.TD.DTD', 'DkTDkDTD'], bs: ['1..1.1..', '1..1.5.1', '1..1.518'], drone: 1 });
add('m6', 'allaoui', 'علاوي', 'Allaoui (Oriental)', M(12, 6, '6/8'), 116, { sway: 0, comp: '', ben: ['D..DT..DT...', 'D.tDT.tDT.t.'], tbl: ['D..D....D...', 'D..DT..DT...'], drb: ['', 'D.kDT.kDT.kk'], clp: ['', '', 'C.....C.....'], bs: ['1..1...51...'], drone: 1 });
add('m6', 'abidat', 'عبيدات الرمى', 'Abidat Rma', T128, 141, { sway: 0.45, comp: '',
  ben: ['..T.D..T..D.', 'T.TTD..T.TD.'], taa: ['TttTttTttTtt', 'TtTTtTTtTTtT'], clp: ['', c4], tbl: ['', '', '....D.....D.'], qrq: ['', '', '', 'A..A..A..A..'], bs: ['1...1.....1.', '1...1..5..1.'], drone: 1 });
add('m6', 'hassani', 'حساني (الكدرة)', 'Hassani (Guedra)', T68, 106, { sway: .5, comp: '', tbl: ['D..D.T', 'D.TD.T', 'DtTDtT'], clp: ['C.cC..', 'C.cC.c'], ben: ['', '', 'T.t.D.'], bs: ['1..1.5', '1..1.51..5.7'], drone: 1 });
add('m6', 'moroccan_slow', 'مغربي عصري هادئ', 'Moroccan Song, slow 6/8', T68, 94, { sway: .1, bass: 'ebass', comp: 'qanun',
  drb: ['D..T..', 'D.kT.k', 'D.k.T.kkT.k.', 'D.k.TkkkT.kk'], riq: ['', 'j.jT.j', 'jjjTjj'], bs: ['1....5', '1..5.1', '1.35.1'], cp: ['1.5.8.', '135853', '158385'], st: ['', '', '', 'c.....'] });
add('m6', 'chaabi_nass', 'مجموعات (الغيوان)', 'Nass / Majmouat', T128, 144, { sway: 0.45, bass: 'guembri', comp: 'banjo',
  ben: ['..T.D..T..D.', 'T.T.D..T..D.', 'T.TtD.tT.tD.'], drb: ['T.T.D..T..D.', 'TkTkDkkTkkDk'], qrq: ['', '', 'A..A..A..A..'], clp: ['', '', '', c4], tbl: ['', '....d.....d.', '....D.....D.'], bs: ['1...1..5..1.', '1..x1x.5.x1x', '1x.x18x5.v1x'], cp: ['1.1.8..5..1.', '1.1.8.853.1.', '1.118.8583.1'] });

/* ================= Moroccan binary and the mizans of al-Ala ================= */
add('m4', 'basit', 'ميزان البسيط', 'Mizan Basit', M(24, 4, '6/4'), 76, { comp: 'oud',
  drb: ['D.T.T.D.T...', 'D...T.k.T...D...T.k.t.k.', 'D.k.T.kkT.k.D.k.T.kkT.kk'], tar: ['T.t.T.T.t.t.', 'T.ttT.ttT.ttT.ttT.ttT.tt'], bs: ['1.....5.....', '1...1...5...1...5...v...'], cp: ['1.5.8.5.8.5.', '1.5.8.583.5.8.5.1.3.5.8.'], st: ['', '', '', 'c...........'] });
add('m4', 'qaim', 'القائم ونصف', "Mizan Qa'im wa Nisf", M(32, 4, '8/4'), 72, { comp: 'oud',
  drb: ['D...T.T.D.T.T...', 'D.k.T.T.D.T.T.kk'], tar: ['T.t.T.t.T.t.T.t.', 'TtttTtttTtttTttt'], bs: ['1.......5...1...', '1...1...5...v.1.'], cp: ['1.5.8.5.1.5.8.3.', '1.5.8.5313583513'] });
add('m4', 'btayhi', 'ميزان البطايحي', 'Mizan Btayhi', M(16, 4, '8/8  3+3+2'), 104, { comp: 'oud',
  drb: ['D..T..T.', 'D.kT.kTk', 'D.k.k.T.k.kkT.kk'], tar: ['T.tT.tT.', 'TttTttTt'], ben: ['', '', 'D..T..T.'], bs: ['1..5..1.', '1..5..v.', '1.35.51.'], cp: ['1.58.55.', '13583583'], st: ['', '', '', 'c..c..c.'] });
add('m4', 'darj', 'ميزان الدرج', 'Mizan Darj', B44, 96, { comp: 'oud', drb: ['D.TT..T.', 'D.TTk.Tk', 'D.k.TkTkk.k.T.kk'], tar: ['T.t.T.t.', 'TtttTttt'], bs: ['1...5...', '1..15.v.'], cp: ['1.5.8.5.', '13583531'], st: ['', '', '', 'c...c...'] });
add('m4', 'gnawa44', 'كناوي ٤/٤', 'Gnawa 4/4', B44, 116, { tk: { qrq: 'q4' }, sway: 1, gallop: 1, bass: 'guembri', comp: '',
  qrq: ['A.bbA.bb', 'A.bBA.bB', 'AbbBAbbB'], tbl: ['', 'D..TD.T.', 'D..TD.TT'], clp: ['', '', 'C...C...', 'C.C.C.C.'], bs: ['1..15.1.', '1.x15.1x', '1x.18x51x.1.5x7x'], pad: 0 });
add('m4', 'dakka', 'الدقة المراكشية', 'Dakka Marrakchia', B44, 100, { sway: .2, comp: '',
  taa: ['T...T.T.', 'T.ttT.T.', 'TtttTtTt'], ben: ['D.......', 'D...D...'], clp: ['C...C.C.', 'C...C.C.'], qrq: ['', 'A.bbA.bb'], tbl: ['', '', 'D...D.D.'], bs: ['1.......', '1...1.5.'], drone: 1 });
add('m4', 'ahwash', 'أحواش', 'Ahwash (Souss, High Atlas)', B44, 108, { comp: '', ben: ['D.DD', 'D.t.D.D.', 'D.tTD.Dt', 'DttTDtDT'], tbl: ['', 'D.....D.', 'D..TD.D.'], clp: ['', 'C.C.C.C.'], bs: ['1.......', '1...1.1.'], drone: 1 });
add('m4', 'rways', 'روايس', 'Rways (Souss)', B44, 116, { comp: 'banjo', drb: ['D..TD.T.', 'D.kTD.Tk'], ben: ['', 'D..TD.T.', 'D.tTDtTt'], sag: ['O...O...', 'O.c.O.c.'], clp: ['', '', '', 'C...C...'], bs: ['1..15.1.', '1..15.8.'], cp: ['1.81.581', '18185818'] });
add('m4', 'haddari', 'حضاري (ملحون)', 'Haddari (Malhoun)', B44, 96, { comp: 'oud', taa: ['T.T.T.TT', 'TtTtTtTT'], drb: ['D.T.D.TT', 'D.TkD.TT', 'DkTkDkTT'], clp: ['', '', 'c...C...'], tar: ['', 'T.t.T.t.'], bs: ['1...5...', '1.1.5.v.'], cp: ['1.5.8.5.', '1.5.8583'] });
add('m4', 'moroccan_asri', 'الأغنية المغربية العصرية', 'Moroccan Modern Song', B44, 100, { bass: 'ebass', comp: 'qanun',
  drb: ['D.T...T.D...T...', 'D.T.k.T.D.k.T.kk', 'DkT.kkT.D.k.TkTk'], riq: ['j.J.j.J.', 'jjTjjjTj'], doh: ['', '', 'D.......D.......'], bs: ['1.....1.5.......', '1.....1.5...v...', '1..1..1.5.3.v.7.'], cp: ['', '1.5.8.5.3.5.8.5.', '1.58.5835.38.531'], st: ['', '', '', 'c.....c.........'] });
add('m4', 'maghribi_pop', 'مغربي بوب', 'Moroccan Pop', B44, 106, { bass: 'ebass', comp: 'banjo', drb: ['D..kT...D.D.T...', 'D.kkT.kkD.D.T.kk'], tbl: ['D.......D.D.....', 'D.......D.D.....'], clp: ['....C.......C...', '....C.......C..c'], qrq: ['', 'b.b.b.b.', 'bbAbbbAb'], bs: ['1..1..1.5...1...', '1..1..1.5.5.1.v.'], cp: ['', '..c...c...c...c.', 'c.cc..c.c.cc..c.'], st: ['', '', 'c.......c.......'] });
add('m4', 'rai44', 'راي', 'Raï / Wahrani', B44, 100, { bass: 'ebass', comp: '', drb: ['TD..T.D.', 'TDk.TkD.', 'TDkkTkDk'], tbl: ['D...D...', 'D...D..D'], clp: ['', '..C...C.'], riq: ['', 'j.J.j.J.', 'jjJjjjJj'], bs: ['1..1..5.', '1..1.15.', '18.18.5v'], st: ['', '..c...c.', '..c..cc.'] });
add('m4', 'jilala', 'جيلالة', 'Jilala', B24, 108, { comp: '', ben: ['D..TD.T.', 'D.tTDtT.'], tar: ['', 'T.t.T.t.'], clp: ['', '', 'C...C...'], tbl: ['', '', '', 'D...D...'], bs: ['1...1...', '1..11.5.'], drone: 1 });

/* ================= Egyptian and tarab ================= */
add('sh', 'maqsum', 'مقسوم', 'Maqsum', B44, 104, { drb: ['DT.TD.T.', 'D.T.kkT.D.kkT.kk', 'DkT.kkTkD.kkTkkk', 'DkTkkkTkDkkkTkTk'], riq: ['DT.TD.T.', 'DTjTDjTj', 'DTJTDJTJ'], doh: ['', 'D...D...', 'DD..D...'], sag: ['', '', 'O.c.O.c.'], bs: ['1..15...', '1..15.v.', '1.115.v7'], cp: ['', 'c..c..c.', '1.5.8.5.3.5.8.5.'], st: ['', '', '..c...c.', '.c.c..c.'] });
add('sh', 'baladi', 'بلدي (مصمودي صغير)', 'Baladi', B44, 100, { drb: ['DD.TD.T.', 'D.D.kkT.D.kkT.kk', 'DkDkkkTkD.kkTkTk'], riq: ['DD.TD.T.', 'DDjTDjTj'], doh: ['', 'DD..D...'], sag: ['', '', 'O.c.O.c.'], bs: ['11..5...', '11.15.v.'], cp: ['', 'cc.c..c.', '1.1.8.5.3.5.8.5.'], st: ['', '', '', 'cc.c..c.'] });
add('sh', 'saidi', 'صعيدي', 'Saidi', B44, 108, { drb: ['DT.DD.T.', 'D.T.kkD.D.kkT.kk', 'DkTkkkD.DkkkTkTk'], tbl: ['', 'D..DD...', 'DT.DDTT.'], riq: ['DT.DD.T.', 'DTjDDjTj'], sag: ['', '', 'O.c.O.c.'], bs: ['1..11...', '1..11.5.'], cp: ['', 'c..cc.c.'], st: ['', '', '', '.c....c.'] });
add('sh', 'malfuf', 'ملفوف', 'Malfuf', B24, 126, { tk: { drb: 'malfuf' }, drb: ['D..T..T.', 'D.kTkkTk', 'DkkTkkTk', 'DkkTkkTkDkTTkkTk'], riq: ['D..T..T.', 'DjjTjjTj'], doh: ['', 'D.......'], bs: ['1..5..5.', '1..5..v.', '1.15.5v7'], cp: ['', 'c..c..c.'], st: ['', '', '', 'c..c..c.'] });
add('sh', 'fallahi', 'فلاحي', 'Fallahi', B24, 140, { drb: ['DT.TD.T.', 'DTkTDkTk'], riq: ['D.T.D.T.', 'DjTjDjTj'], clp: ['', '', '..C...C.'], bs: ['1...5...', '1..15.v.'], cp: ['', 'c..c..c.'] });
add('sh', 'ayyub', 'أيوب (زار)', 'Ayyub (Zar)', B24, 110, { drb: ['D..DT.', 'D..kD.T.', 'D.kkD.Tk', 'DkkkDkTk'].map((x, i) => i ? x : 'D..TD.T.'), ben: ['D...D.T.', 'D..tD.T.'], riq: ['', 'DjjTDjTj'], tbl: ['', '', 'D...D...'], bs: ['1...1...', '1..11.5.'], cp: ['', '', 'c..cc.c.'] });
add('sh', 'wahda', 'وحدة كبيرة', 'Wahda Kabira', B44, 80, { comp: 'qanun', drb: ['D.....t...t.T...', 'D..kk.t.k.t.T.kk', 'D.kkkkT.k.k.T.kk'], riq: ['D...j.j.', 'DjjjTjjjjjjjTjjj'], doh: ['', 'D.......'], bs: ['1.......5.......', '1.....1.5...v...'], cp: ['', '1.5.8.5.3.5.8.5.', '1.583.585.38.531'] });
add('sh', 'wahdanuss', 'وحدة ونص', 'Wahda w Nuss', B44, 92, { comp: 'qanun', drb: ['D..T..T.D...T...', 'D.kT.kT.D.kkT.kk', 'DkkTkkT.D.kkTkTk'], riq: ['D..T..T.D...T...', 'DjjTjjTjDjjjTjjj'], doh: ['', 'D.......D.......'], sag: ['', '', 'O.c.O.c.'], bs: ['1..1..1.5.......', '1..1..1.5...v.7.'], cp: ['', '1.5.8.5.3.5.8.5.'], st: ['', '', '', '...c..c.........'] });
add('sh', 'masmudi', 'مصمودي كبير', 'Masmudi Kabir', M(32, 4, '8/4'), 104, { comp: 'qanun', drb: ['D.D...T.D...T.T.', 'D...D.kk..kkT.kkD.kk..kkT.kkT.kk', 'D.kkD.kkk.kkT.kkD.kkk.kkT.kkT.Tk'], riq: ['D.DjjjT.DjjjT.Tj'], doh: ['', 'D.D.....D.......'], bs: ['1.1.....5.......', '1.1...5.1...v.7.'], cp: ['', '1.5.8.5.3.5.8.5.', '1.585.853.583.51'] });
add('sh', 'ciftetelli', 'شفتتلي (تقسيم)', 'Çiftetelli / Taqsim', M(32, 4, '8/4'), 84, { comp: 'qanun', drb: ['D..T.T.TD.D.T...', 'D..kk.T.k.T.k.T.D.kkD.kkT.kkk.kk'], riq: ['j.j.j.j.DjDjTjjj'], doh: ['', 'D.......D.D.....'], bs: ['1.......1.1.5...', '1.....5.1.1.v.7.'], cp: ['', '1.5.8.5.........'] });
add('sh', 'bambi', 'بمبي', 'Bambi', B44, 104, { drb: ['D..T..DD', 'D.kT.kDD', 'DkkTkkDDk.TkkkDD'], riq: ['D..T..DD', 'DjjTjjDD'], bs: ['1..5..11', '1..5.v11'], cp: ['', 'c..c....'], doh: ['', '', 'D.....DD'] });
add('sh', 'zaffa', 'زفة', 'Zaffa (wedding)', B44, 108, { drb: ['DTTTDTT.', 'D.TkTkT.D.T.T.kk'], tbl: ['D...D...', 'DTTTDTT.'], riq: ['DTTTDTT.', 'DTTTDTTj'], clp: ['', '', '..C...C.'], sag: ['', 'O.O.O.O.'], bs: ['1...5...', '1.1.5.v.'], cp: ['', 'cccc'], st: ['', '', 'c...c...'] });
add('sh', 'shaabi', 'شعبي مصري', 'Egyptian Shaabi', B44, 116, { bass: 'ebass', comp: '', drb: ['DT.TD.T.', 'DkT.kkT.D.kkT.kk', 'DkTkkTTkDkDkTkTT'], tbl: ['D...D...', 'D..DD...'], doh: ['D...D...', 'DD..D..D'], clp: ['', '..C...C.'], riq: ['', 'jjJjjjJj'], bs: ['1..15.1.', '11.15.v7'], st: ['', '', '.c.c..c.'] });
add('sh', 'karachi', 'كراتشي', 'Karachi', B24, 118, { drb: ['T.TD', 'TkkkTkD.', 'TkkkTkDk'], riq: ['T.TD', 'TjjjTjD.'], bs: ['1.....5.', '1..1..5.'], cp: ['', 'c.c.'], doh: ['', '......D.'] });
add('sh', 'rumba', 'رومبا عربية', 'Arabic Rumba / Bolero', B44, 96, { bass: 'ebass', comp: 'qanun', drb: ['D..T..D.', 'D.kT.kDk', 'DkkTkkDkkkTkkkDk'], riq: ['jjjjjjjj', 'jjJjjjJj'], doh: ['', 'D.....D.'], bs: ['1..5..8.', '1..5..8.1..5.3v.'], cp: ['', '1583583.', '15835853'], st: ['', '', '', 'c.......'] });
add('sh', 'tarab_slow', 'طربي هادئ', 'Slow Tarab Ballad', B44, 66, { bass: 'ebass', comp: 'qanun', drb: ['D.......T.......', 'D...k.k.T...k.kk', 'D..kk.k.T.k.k.kk'], riq: ['j.j.J.j.', 'jjjjJjjjjjjjJjjj'], bs: ['1.......5.......', '1.....1.5.....v.'], cp: ['1.5.8.5.3.5.8.5.', '1.583.585.38.531'], st: [''] });
add('sh', 'waltz', 'فالس', 'Arabic Waltz', M(12, 4, '3/4'), 120, { comp: 'qanun', drb: ['D.T.T.', 'D.TkTk', 'DkTkTk'], riq: ['D.T.T.', 'DjTjTj'], bs: ['1.....', '1...5.'], cp: ['..c.c.', '1.5.8.', '158585'], st: ['', '', '..c.c.'] });

/* ================= Gulf, Levant, Iraq ================= */
add('kh', 'khaliji', 'خليجي', 'Khaliji', B24, 164, { sway: .2, bass: 'ebass', comp: 'oud', drb: ['D..D..T.', 'D.kDkkT.', 'DkkDkkTk'], ben: ['D..D..T.', 'D.tDt.T.'], taa: ['', '..t..tT.', '.tt.ttTt'], clp: ['', '......C.', 'c.cc.cC.'], tbl: ['', 'D..D....'], bs: ['1..1..5.', '1..1..v.', '1.11.15v'], cp: ['1.5.8.5.', '158.5835'], st: ['', '', '', '......c.'] });
add('kh', 'khaliji_slow', 'خليجي هادئ (عدني)', 'Khaliji Adani', B44, 108, { sway: .2, bass: 'ebass', comp: 'oud', drb: ['D..D..T.D..D..T.', 'D.kD.kT.D.kDkkT.'], riq: ['j.j.j.J.', 'jjjjjjJj'], clp: ['', '', '......C.......C.', '..c...C.c.c...C.'], ben: ['', 'D..D..T.'], bs: ['1..1..5.', '1..1..5.1..1.3v.'], cp: ['1.5.8.5.3.5.8.5.', '1.583.585.38.531'] });
add('kh', 'dabke', 'دبكة (نَوَري)', 'Dabke / Nawari', B44, 138, { bass: 'ebass', comp: '', drb: ['TD.TD.T.', 'TDkTDkTk', 'TDkTDkTkTDTTDkTT'], tbl: ['.D..D...', 'TD.TD.T.'], riq: ['TD.TD.T.', 'TDjTDjTj'], clp: ['', '', '..C...C.'], bs: ['.1.15...', '11.15.v.'], st: ['', '', '.c.c..c.'] });
add('kh', 'chobi', 'جوبي عراقي', 'Iraqi Chobi', B44, 116, { bass: 'ebass', comp: '', drb: ['DD.DT.T.', 'DDkDTkTk'], tbl: ['DD.D....', 'DD.DT.T.'], clp: ['', '....C.C.'], riq: ['', 'DDjDTjTj'], bs: ['11.15.5.', '11.15.v.'], st: ['', '', 'cc.c....'] });
add('kh', 'jurjina', 'جورجينا', 'Jurjina', M(20, 4, '10/8'), 140, { comp: 'oud', drb: ['D.TT.D.T..', 'DkTTkDkTkk'], riq: ['D.TT.D.T..', 'DjTTjDjTjj'], clp: ['', '', 'C..C.C.C..'], bs: ['1..5.1.5..', '1.15.1.v..'], cp: ['1.58.5.3..', '1358.58353'] });
add('kh', 'sudasi', 'سداسي', 'Sudasi (dabke 6/4)', M(24, 4, '6/4'), 112, { comp: '', drb: ['D.TDD.TDD.T.', 'DkTDDkTDDkTk'], tbl: ['D..DD..DD...'], clp: ['', '', '..C...C...C.'], bs: ['1..11..15...'], st: ['', '', '..c...c...c.'] });
add('kh', 'hacha', 'هجع', 'Hacha', B44, 108, { drb: ['D.TTT.TT', 'DkTTTkTT'], riq: ['D.TTT.TT'], ben: ['', 'D.......'], bs: ['1...5...', '1..15.v.'], cp: ['', 'c.ccc.cc'] });

/* ================= Muwashshah and odd metres ================= */
add('mw', 'samai', 'سماعي ثقيل', 'Samai Thaqil', M(20, 4, '10/8'), 92, { comp: 'qanun', drb: ['D..T.DDT..', 'D.kTkDDTkk', 'D.k.kkT.k.D.D.T.kkkk'], riq: ['D..T.DDT..', 'DjjTjDDTjj'], bs: ['1..5.115..', '1..5.11v..'], cp: ['1.58.5135.', '1358535813'] });
add('mw', 'darij', 'سماعي دارج', 'Samai Darij', M(12, 4, '3/4'), 104, { comp: 'qanun', drb: ['D.T.T.', 'D.kkT.kkT.kk'], riq: ['D.T.T.', 'DjTjTj'], bs: ['1...5.'], cp: ['1.5.8.', '135835'] });
add('mw', 'yuruk', 'يورك سماعي', 'Yuruk Samai', T68, 104, { comp: 'qanun', drb: ['DTTDT.', 'DTTDTk'], riq: ['DTTDT.', 'DTTDTj'], bs: ['1..5..', '1.15.v'], cp: ['1.58.5', '135853'] });
add('mw', 'dawrhindi', 'دور هندي', 'Dawr Hindi', M(14, 4, '7/8'), 116, { comp: 'qanun', drb: ['DTTD.T.', 'DTTDkTk'], riq: ['DTTD.T.', 'DTTDjTj'], bs: ['1..5.1.'], cp: ['1.58.5.', '1358535'] });
add('mw', 'nawakht', 'نواخت', 'Nawakht', M(28, 4, '7/4'), 96, { comp: 'qanun', drb: ['D.TD.TT', 'D.kkT.kkT...D.kkT.kkT.kk'.length === 24 ? 'D.k.T.D.k.T.T.' : ''], riq: ['D.TD.TT'], bs: ['1..5..1'], cp: ['1.5.8.5.8.5.3.'] });
add('mw', 'aqsaqt', 'أقصاق تركي (ثريا)', 'Aqsaq Turki', M(10, 4, '5/8'), 112, { comp: 'qanun', drb: ['D.T.T', 'DkTkT'], riq: ['D.T.T', 'DjTjT'], bs: ['1...5'], cp: ['1.5.8', '13585'] });
add('mw', 'karsilama', 'أقصاق ٩/٨ (كارسيلاما)', 'Karsilama', M(18, 4, '9/8'), 132, { comp: 'oud', drb: ['D.T.D.TTT', 'DkTkDkTTT'], riq: ['D.T.D.TTT'], clp: ['', '', 'C.C.C.C..'], bs: ['1.5.1.5..', '1.5.1.v.7'], cp: ['', 'c.c.c.ccc'] });
add('mw', 'muhajjar', 'محجر', 'Muhajjar', M(28, 4, '14/8'), 100, { comp: 'qanun', drb: ['DDD.T.D.T.T.TT', 'DDDkTkDkTkTkTT'], riq: ['DDD.T.D.T.T.TT'], bs: ['1.1...5...1...'], cp: ['', '1.5.8.5.8.5.3.'] });
add('mw', 'murabba', 'مربع', "Murabba'", M(26, 4, '13/8'), 104, { comp: 'qanun', drb: ['DTTD.T.T.TTD.', 'DTTDkTkTkTTDk'], riq: ['DTTD.T.T.TTD.'], bs: ['1..5...1...5.'], cp: ['', '1.58.5.8.5.3.'] });
add('mw', 'mudawwar', 'مدور', 'Mudawwar', M(24, 4, '12/8'), 104, { comp: 'qanun', drb: ['T..D.T.DDD..', 'T.kDkTkDDDkk'], riq: ['T..D.T.DDD..'], bs: ['...1...111..'], cp: ['', '1.5.8.5.8.5.'] });
// measured loudness differences between the iqa'at (dB), evened out so that a change never jumps
const DB = {marsaoui:-2.5,chaabi:0.8,jebli:-3.3,filalia:-2.7,berouali:-4.3,zaari:-5.8,chaabi_rapid:-2.2,gnawa68:-0.3,issawa:-2.8,aissaoui_hadra:-0.1,hamadcha:-3.4,houara:-2.1,hassani:-5,abidat:-1.6,quddam:-2.3,allaoui:-5.6,raicha:-0.7,moroccan_slow:4.2,basit:2.2,qaim:5,chaabi_nass:0.6,gnawa44:3.7,dakka:2.5,btayhi:0.6,haddari:1.5,moroccan_asri:2.8,jilala:-2.2,rai44:2.1,maqsum:-2.6,baladi:-1,wahda:1,malfuf:-4.5,wahdanuss:-2.3,fallahi:-3.5,ayyub:-3.2,bambi:-2.1,tarab_slow:6,karachi:-2.4,rumba:2.3,waltz:2.9,khaliji_slow:2.4,chobi:2.1,jurjina:-2,nawakht:6,darij:4.2,yuruk:-2.8,aqsaqt:2.1,murabba:5.2,muhajjar:3.5,karsilama:-1.7,ahidous:-2.6,malhoun68:-2.3,reggada:-4.2,darj:0.8,maghribi_pop:1.1,ciftetelli:2.2,mudawwar:2.3,dabke:1.1,hasbaoui:-1.3,khaliji:-1.8,dakka68:-1.1};
for (const s of S) s.gain = 10 ** ((DB[s.id] || 0) / 20);
export const STYLES = S;
export const LAYERS = ['drb', 'doh', 'riq', 'ben', 'taa', 'tar', 'tbl', 'qrq', 'clp', 'sag'];
export const LAYER_NAMES = { drb: ['دربوكة', 'Darbuka'], doh: ['دهلة', 'Duholla'], riq: ['رق', 'Riq'], ben: ['بندير', 'Bendir'], taa: ['تعريجة', 'Taarija'], tar: ['طر', 'Tar'], tbl: ['طبل', 'Tbel'], qrq: ['قراقب', 'Qraqeb'], clp: ['تصفيق', 'Claps'], sag: ['صاجات', 'Sagat'] };

// stroke -> [sample key, level]. Capitals carry the iqa'; small letters are the touches in between, which real
// players keep 12 to 25 dB under the main strokes (measured from recordings).
export const STROKES = {
  drb: { D: ['dD', 1], d: ['dd', .42], T: ['dT', .74], t: ['dt', .24], K: ['dK', .52], k: ['dt', .17], S: ['dS', .8] },
  doh: { D: ['oD', 1], d: ['oD', .45], T: ['oT', .55], t: ['oT', .2] },
  riq: { D: ['rD', .85], T: ['rT', .72], t: ['rt', .3], j: ['rt', .19], J: ['rT', .42], S: ['rS', .7] },
  ben: { D: ['bD', 1], d: ['bd', .5], T: ['bT', .7], t: ['bt', .2], S: ['bT', .95] },
  taa: { D: ['aD', .7], T: ['aT', .62], t: ['aT', .17] },
  tar: { T: ['jT', .6], t: ['jT', .2], R: ['jR', .6] },
  tbl: { D: ['tD', 1], d: ['tD', .4], T: ['tT', .55], t: ['tT', .2] },
  qrq: { A: ['qA', .7], a: ['qA', .42], B: ['qA', .55], b: ['qB', .36] },
  clp: { C: ['cC', .75], c: ['cc', .4] },
  sag: { O: ['sO', .42], C: ['sC', .42], c: ['sC', .24] },
};
// The people behind the instruments. lean: ms before (-) or behind (+) the beat, loose: how much their timing wanders (ms),
// touch: chance of adding a light stroke of their own where the pattern is silent, tone: how far instruments of a group differ in size
export const PLAYERS = {
  drb: { n: 1, lean: 0, loose: 3.2, touch: .5, soft: 'k' }, doh: { n: 1, lean: 3, loose: 3 }, riq: { n: 1, lean: -3, loose: 4, touch: .4, soft: 'j' },
  ben: { n: 2, lean: 3, loose: 5, touch: .22, soft: 't', tone: .05 }, taa: { n: 3, lean: -1, loose: 6, touch: .28, soft: 't', tone: .06 }, tar: { n: 1, lean: 1, loose: 4, touch: .3, soft: 't' },
  tbl: { n: 1, lean: 4, loose: 3.5, touch: .12, soft: 't' }, qrq: { n: 2, lean: -2, loose: 4.5, tone: .05 }, clp: { n: 4, lean: 5, loose: 9, tone: .07 }, sag: { n: 1, lean: 0, loose: 3 },
};
/** pattern string -> array of bars, each a list of [step, char] */
export function parse(str, m) {
  if (!str) return null; const L = str.length, N = m.n, bars = L > N ? L / N : 1, k = L > N ? 1 : N / L;
  if (!Number.isInteger(bars) || !Number.isInteger(k)) {                    // a two-bar line written in half resolution
    if ((2 * N) % L === 0) return cut(str, N, 2 * N / L, 2); throw new Error(`pattern "${str}" does not fit ${N} steps`);
  }
  return cut(str, N, k, bars);
}
function cut(str, N, k, bars) { const out = Array.from({ length: bars }, () => []); [...str].forEach((c, i) => { if (c !== '.') out[Math.floor(i * k / N)].push([(i * k) % N, c]); }); return out; }
export const pick = (arr, v) => { if (!arr) return ''; let r = ''; for (let i = 0; i <= v && i < arr.length; i++) r = arr[i]; return r; };
