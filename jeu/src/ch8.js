// Chapitre 8 : aller plus vite. D'abord en gardant les données en mémoire (Spark), puis en répondant en direct, client par client (Flink).
// Tout l'état tient dans s.c8 (JSON). Les réponses et les totaux sont vraiment calculés à partir des ronds reçus.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';
import { FAR, PTS, START, KEYS, round7, same } from './ch7.js';

export const MACH = ['e0', 'e1', 'e2', 'e3'], LECT = ['l0', 'l1'], CPT = ['k0', 'k1', 'k2', 'k3'];
export const WHO8 = { e0: 'Machine 1', e1: 'Machine 2', e2: 'Machine 3', e3: 'Machine 4', ras: 'Échange', l0: 'Lecture 1', l1: 'Lecture 2', k0: 'Compteur 1', k1: 'Compteur 2', k2: 'Compteur 3', k3: 'Compteur 4' };
export const OPS = ['Nuit', 'Port', 'Attente', 'Compter'], LATE8 = 18, SOSMAX = 3, WIN = 10, LAGMAX = 15, FEST_TIME = 80, COUNTERS = [1, 2, 4], EVERY = [2, 10, 40];
const PAY = 70 * K[8], READ = 3, CREDIT = 6, ROOM = 8, RENT8 = 12 * K[8];
export const STEPS8 = [
  { id: 'relire', done: s => s.has.memoire && s.c8.ok2 >= 2 && s.c8.pause < 1 },
  { id: 'etapes', done: s => s.has.recette && s.c8.ok2 >= 1 && s.c8.pause < 1 },
  { id: 'efface', done: s => s.has.lignage && s.c8.redo >= 1 && s.c8.ok2 >= 1 && s.c8.pause < 1 },
  { id: 'egal', done: s => s.has.rang && s.c8.ok2 >= 1 && s.c8.pause < 1 },
  { id: 'direct', done: s => s.has.lots && s.c8.t2 > 14 },
  { id: 'alarme', done: s => s.has.flux && s.c8.sosok >= 2 },
  { id: 'deborde', done: s => s.has.vanne && s.c8.pk2 >= 1 && unread(s) < 4 },
  { id: 'zero', done: s => s.has.marques && calm8(s) },
  { id: 'lourd', done: s => s.has.tiroirs && calm8(s) },
  { id: 'festival', done: s => s.c8.rush?.won },
  { id: 'fin8', done: s => s.ch === 9 },
];
export const ITEMS8 = {
  memoire: { n: 'Garder en mémoire', at: 'relire', wait: 'relire8', price: () => 700, max: s => s.has.memoire },
  recette: { n: 'Une recette', at: 'etapes', wait: 'etapes8', price: () => 600, max: s => s.has.recette },
  lignage: { n: 'Refaire la part perdue', at: 'efface', wait: 'efface8', price: () => 600, max: s => s.has.lignage },
  rang: { n: 'Des points qui circulent', at: 'egal', wait: 'egal8', price: () => 800, max: s => s.has.rang },
  lots: { n: 'Des petits lots', at: 'direct', wait: 'vieux8', price: () => 800, max: s => s.has.lots },
  flux: { n: 'Un client à la fois', at: 'alarme', wait: 'alarme8', price: () => 900, max: s => s.has.flux },
  vanne: { n: 'Freiner la source', at: 'deborde', wait: 'deborde8', price: () => 600, max: s => s.has.vanne },
  marques: { n: 'Des repères et des photos', at: 'zero', wait: 'zero8', price: () => 900, max: s => s.has.marques },
  tiroirs: { n: 'Ranger par tiroirs', at: 'lourd', wait: 'lourd8', price: () => 700, max: s => s.has.tiroirs },
};

/* ---------- les données ---------- */
// Où vont les clients : de la Gare, tous vont à la Plage, et ainsi de suite. C'est le graphe de PageRank du cours (url_1 à url_4).
export const LINKS = [[3], [0], [0, 1], [0, 2]], ROUNDS = 10;
export const give8 = r => LINKS.flatMap((l, i) => l.map(k => ({ i, k, v: r[i] / l.length })));
export const rank8 = r => { const n = [0, 0, 0, 0]; for (const x of give8(r)) n[x.k] += x.v; return n.map(x => 0.15 + 0.85 * x); };
export const NIGHT8 = [3, 5, 2, 4]; // milliers de clients trouvés dans chaque part
export const MORNING = [486, 92, 137, 54]; // déjà comptés depuis ce matin, avant que l'écran s'allume
export const HOURS = ['Le matin', 'À midi', 'Le soir'];
const turn = (p, v) => [v ? 100 - p[0] : p[0], v === 2 ? 68 - p[1] : p[1]];
export const pts8 = v => PTS.map(p => turn(p, v)), start8pts = v => START.map(p => turn(p, v));

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS8.findIndex(x => x.id === id), on = (s, id) => s.step - s.c8.base === idx(id);
export const at8 = (s, id) => s.step - s.c8.base >= idx(id);
export const live = s => !!s.c8.live;
export const up8 = (s, k) => ready(s.c8.nodes[k]);
export const mode8 = s => (s.has.flux ? 'flux' : s.has.lots ? 'lots' : 'gros');
export const owner = (s, q) => CPT[q > 3 || s.c8.P === 1 ? 0 : s.c8.P === 2 ? q % 2 : q];
export const counters = s => CPT.slice(0, s.c8.P);
const LOT = { gros: 14, lots: 3 };
export const unread = s => LECT.reduce((t, l) => t + s.c8.lb[l] + s.c8.log[l].length - s.c8.pos[l], 0); // ce que le journal garde encore à lire
// Le retard de l'écran : l'âge du plus vieux client qui n'y est pas encore.
export function lag8(s) { const c = s.c8; let m = Infinity; for (const j of c.jobs) if ((j.m === 'ev' || j.m === 'maj') && j.ph !== 'drop' && j.a0 < m) m = j.a0; for (const l of LECT) { const e = c.log[l][c.pos[l] - c.lb[l]]; if (e && e[1] < m) m = e[1]; } return m === Infinity ? 0 : s.t - m; }
// Ce qui manque ou ce qui est en trop dans les totaux, une fois mis de côté ce qui est encore en route. Zéro : chaque client est compté une seule fois.
export function drift(s) { const c = s.c8, d = c.vrai.map((v, q) => v - c.tot[q]); for (const j of c.jobs) if (j.m === 'ev' && j.ph !== 'drop' && j.q < 4) d[j.q] -= j.n; for (const l of LECT) c.log[l].slice(c.pos[l] - c.lb[l]).forEach(e => e[0] < 4 && d[e[0]]--); return d; }
export const recent = (s, q) => s.c8.scr.win.reduce((t, w) => t + (w[1] === q && w[0] > s.t - WIN ? w[2] : 0), 0);
export const accepted8 = s => { const { wo, wl } = s.c8; return wo + wl < 0.2 ? 1 : wo / (wo + wl); };
const calm8 = s => s.c8.hit === 2 && s.c8.stop <= 0 && s.t - s.c8.hitT > 9 && lag8(s) < 4;
const ask8 = s => (on(s, 'etapes') ? 'ask' : on(s, 'egal') ? (s.has.rang ? 'rang' : 'arr') : 'km');

/* ---------- les messages ---------- */
const N = net({ st: s => s.c8, hop: (s, j) => j.d || 0.7, qmax: (k, n) => (k[0] === 'k' ? 999 : 500), work, back: (s, k) => note(s, `${WHO8[k]} est de retour.`), arrive, served });
const put = (s, k, r, x) => N.put(s, k, r, x), count = (s, k) => { const c = s.c8; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; };
const busy = (s, m) => s.c8.jobs.some(j => j.m === m && j.ph !== 'drop'), cents = x => Math.round(x * 100) / 100;
function work(s, j, k) { if (k === 'ras') return 0.1; if (k[0] === 'l') return j.m === 'rep' ? 0.02 : { gros: 1, lots: 0.08, flux: 0.03 }[mode8(s)]; return j.m === 'rep' ? (s.c8.rush?.on ? 0.95 : 0.3) : j.q > 3 ? 0.03 : s.c8.rush?.on ? 0.19 : 0.24; }
function arrive(s, j, k) {
  const c = s.c8;
  if (j.m === 'dsk' || j.m === 'res') { N.end(j); return true; }
  if (k === 'jou') { const l = j.q > 3 ? 'l0' : LECT[(c.nx = 1 - c.nx)]; c.log[l].push([j.q, cents(s.t)]); if (j.q < 4) c.vrai[j.q]++; N.end(j); return true; }
  if (k === 'ecr') { show(s, j); N.end(j); return true; }
  if (k === 'sto') { N.end(j); const P = c.pend; if (P?.e === j.e) { P.ack[j.r[0]] = 1; if (counters(s).every(x => P.ack[x])) { c.good = { e: P.e, off: P.off, tot: KEYS.map((_, q) => P.tot[q]), t: P.t }; c.pend = null; c.fresh8++; trim(s); } } return true; }
  if (k[0] === 'k' && j.m === 'ev') {
    if (c.al[k]?.[j.l]) { j.ph = 'hold'; return true; } // cette lecture a déjà donné son repère : on la met en attente
    if (!s.has.vanne && c.nodes[k].q.length >= ROOM) { c.gone += j.n; count(s, 'plein8'); N.out(s, j, 'Perdu'); return true; }
  }
  return false;
}
function served(s, j, k) {
  const c = s.c8; if (k === 'ras') { const a = (c.acc[j.q] ??= { n: 0, x: 0, y: 0, v: 0 }); a.n += j.n; a.x += j.x || 0; a.y += j.y || 0; a.v += j.v || 0; N.end(j); return true; }
  if (k[0] !== 'k') return false; if (j.m === 'rep') return align(s, j, k); N.end(j);
  if (j.q > 3) { put(s, 'sos', [k, 'ecr'], { m: 'maj', q: 4, a0: j.a0, d: 0.45 }); return true; }
  c.tot[j.q] += j.n; put(s, 'q' + j.q, [k, 'ecr'], { m: 'maj', q: j.q, n: j.n, v: c.tot[j.q], a0: j.a0, d: 0.45 }); return true;
}
function show(s, j) {
  const c = s.c8, S = c.scr; if (j.q > 3) { const d = s.t - j.a0; S.sos = { d, t: s.t }; if (d <= SOSMAX) c.sosok++; else count(s, 'sos'); return; }
  S.tot[j.q] = j.v; S.t = s.t; S.win.push([cents(s.t), j.q, j.n]); if (j.v > c.mx[j.q]) { const x = (j.v - c.mx[j.q]) * 0.6 * K[8]; c.mx[j.q] = j.v; s.money += x; s.fin.dir = (s.fin.dir || 0) + x; }
}

/* ---------- première partie : quatre machines qui gardent leurs données ---------- */
// La part i des données : mem (0 à 1) dit si elle est en mémoire, own dit quelle machine s'en occupe.
function begin(s) {
  const c = s.c8, q = ask8(s); c.job = { no: ++c.no, q, t: 0, r: 1, tk: [0, 0, 0, 0] }; c.run = {}; c.acc = {}; c.lst = {};
  MACH.forEach((m, i) => { if (c.own[i] !== m && up8(s, m)) { c.own[i] = m; c.mem[i] = 0; } }); if (!s.has.memoire) c.mem = [0, 0, 0, 0];
  if (q === 'km') { const v = c.hour = (c.hour + 1) % 3; c.km = { v, c: start8pts(v) }; } if (q === 'rang') c.rk = [1, 1, 1, 1];
}
function clear(s) { const c = s.c8; N.drop(s, j => ['pai', 'dsk', 'res'].includes(j.m)); c.job = null; c.run = {}; c.lst = {}; }
function fail(s, k, why) { const c = s.c8; count(s, k); c.wl++; c.bad++; c.rap = { q: 'non', why, ok: 0, t: s.t }; const L = c.lst; clear(s); if (k === 'memplein') c.lst = L; /* la barre reste pleine, le temps de la voir */ c.pause = 3.5; }
const span8 = q => ({ km: 0.5, rang: 0.3, arr: 0.9, ask: 1.8 })[q];
function pairs(s, i) {
  const c = s.c8, q = c.job.q; if (q === 'ask') return [{ q: 'n', k: 'q1', n: NIGHT8[i] }];
  if (q === 'arr') return LINKS[i].map(k => ({ q: k, k: 'q' + k, n: 1 })); if (q === 'rang') return give8(c.rk).filter(x => x.i === i).map(x => ({ q: x.k, k: 'q' + x.k, n: 1, v: x.v }));
  const G = {}, P = pts8(c.km.v), a = round7(c.km.c, P); P.forEach((p, x) => { if (x % 4 !== i) return; const k = a.a[x], g = (G[k] ??= { n: 0, x: 0, y: 0 }); g.n++; g.x += p[0]; g.y += p[1]; }); return Object.entries(G).map(([k, g]) => ({ q: +k, k: 's' + k, ...g }));
}
function crunch(s, dt) {
  const c = s.c8; if (!c.job) { if ((c.pause -= dt) <= 0) begin(s); return; } const J = c.job; J.t += dt;
  for (const m of MACH) {
    if (!up8(s, m)) continue; let R = c.run[m];
    if (!R) { const i = J.tk.findIndex((t, i) => t === 0 && c.own[i] === m); if (i < 0) continue; J.tk[i] = 1; R = c.run[m] = { i, ph: c.mem[i] >= 1 ? 'calc' : 'lit', p: 0, op: 0, re: c.own[i] !== MACH[i] ? 1 : 0 }; if (R.ph === 'lit') c.mem[i] = 0; }
    if (R.ph === 'lit') { R.p += dt / READ; c.mem[R.i] = Math.min(1, R.p); if ((R.dk = (R.dk || 0) - dt) <= 0 && R.p < 0.8) { R.dk = 0.55; put(s, 'dsk', ['dis', m], { m: 'dsk', d: 0.8 }); } if (R.p >= 1) { R.ph = 'calc'; R.p = 0; } continue; }
    const slow = J.q === 'ask' && !s.has.recette; R.p += dt / (slow ? 1.7 : span8(J.q)); if (slow) { c.lst[m] = 0.3 * (R.op + Math.min(1, R.p)); if (c.lst[m] > 0.62) return fail(s, 'memplein', 'Mémoire pleine'); }
    if (R.p < 1) continue; if (slow && R.op < 3) { R.op++; R.p = 0; continue; }
    J.tk[R.i] = 2; delete c.run[m]; pairs(s, R.i).forEach((x, n) => put(s, x.k, [m, 'ras'], { m: 'pai', ...x, d: 0.7, ...(n ? { ph: 'wait', t: n * 0.18 } : {}) }));
  }
  if (J.end) { if (!busy(s, 'res')) deliver(s); return; }
  if (J.tk.every(t => t === 2) && !busy(s, 'pai')) return reduce(s);
  if (J.t > LATE8 && (J.q === 'km' && ((on(s, 'relire') && !s.has.memoire) || (on(s, 'efface') && !s.has.lignage)))) fail(s, 'tard8', 'Trop tard');
}
function reduce(s) { // tous les ronds d'un tour sont arrivés
  const c = s.c8, J = c.job, A = c.acc; let again = false;
  if (J.q === 'km') { const next = [0, 1, 2].map(k => (A[k]?.n ? [A[k].x / A[k].n, A[k].y / A[k].n] : c.km.c[k])); again = !same(next, c.km.c); c.km.c = next; }
  if (J.q === 'rang') { c.rk = c.rk.map((_, k) => 0.15 + 0.85 * (A[k]?.v || 0)); again = J.r < ROUNDS; }
  if (again) { J.r++; J.tk = [0, 0, 0, 0]; c.acc = {}; if (!s.has.memoire) c.mem = [0, 0, 0, 0]; return; }
  J.end = 1; put(s, 'res', ['ras', 'rap'], { m: 'res', d: 0.7 });
}
function deliver(s) {
  const c = s.c8, J = c.job, q = J.q, A = c.acc; let ok = true, v;
  if (q === 'km') { v = Math.round(round7(c.km.c, pts8(c.km.v)).far / 10) * 10; ok = v <= FAR; } if (q === 'ask') v = A.n.n; if (q === 'rang') v = [...c.rk]; if (q === 'arr') { v = KEYS.map((_, k) => A[k]?.n || 0); ok = false; }
  c.rap = { q, v, ok: ok ? 1 : 0, no: J.no, t: s.t, d: Math.round(J.t) }; if (ok) { c.ok++; c.ok2++; c.wo++; s.money += PAY; s.fin.dir = (s.fin.dir || 0) + PAY; s.rep = Math.min(5, s.rep + 0.02); } else { c.wl++; c.bad++; count(s, 'egalite'); }
  clear(s); c.pause = 3;
}
// Une machine tombe : tout ce qu'elle avait en mémoire disparaît.
function wipe(s, m, d) {
  const c = s.c8, J = c.job; c.nodes[m].down = d; delete c.run[m]; delete c.lst[m]; note(s, `${WHO8[m]} s’arrête : sa mémoire est vide.`); const next = MACH.find(x => x !== m && up8(s, x) && !c.own.some((o, i) => o === x && MACH[i] !== x));
  c.own.forEach((o, i) => { if (o !== m) return; c.mem[i] = 0; if (J && J.tk[i] === 1) J.tk[i] = 0; if (s.has.lignage) { c.own[i] = next; c.redo++; } });
  if (s.has.lignage || !J) return; count(s, 'refait'); N.drop(s, j => j.m === 'pai'); c.mem = [0, 0, 0, 0]; c.run = {}; c.acc = {}; J.tk = [0, 0, 0, 0]; J.r = 1; if (J.q === 'km') c.km.c = start8pts(c.km.v); note(s, 'Une part manque : tout le calcul recommence.');
}

/* ---------- seconde partie : le direct ---------- */
const zero4 = () => [0, 0, 0, 0];
function goLive(s) {
  const c = s.c8; clear(s); c.live = 1; c.nodes = { l0: mk(1), k0: mk(1), k1: mk(1) }; if (s.has.flux) c.nodes.l1 = mk(1); recount(s); c.lt = 5; c.hs = [];
}
// On repart d'une soirée vide : plus rien en route, tous les totaux à zéro.
function recount(s) { const c = s.c8; N.drop(s, () => true); c.log = { l0: [], l1: [] }; c.lb = { l0: 0, l1: 0 }; c.pos = { l0: 0, l1: 0 }; c.tot = zero4(); c.vrai = zero4(); c.mx = zero4(); c.scr = { tot: zero4(), win: [], t: null, sos: null }; c.al = {}; c.pend = null; c.stop = 0; c.good = { e: 0, off: { l0: 0, l1: 0 }, tot: zero4(), t: s.t }; c.ep = 0; for (const k in c.nodes) { c.nodes[k].down = 0; c.nodes[k].q = []; } }
function trim(s) { const c = s.c8; for (const l of LECT) { const to = s.has.marques ? c.good.off[l] : c.pos[l]; if (to > c.lb[l]) { c.log[l].splice(0, to - c.lb[l]); c.lb[l] = to; } } }
const PEAK = [0.6, 0.12, 0.16, 0.12], FEST = [0.29, 0.23, 0.28, 0.2];
export const rate8 = s => { const c = s.c8; return c.rush?.on ? (c.rush.t > 6 && c.rush.t < 38 ? 12 : 4) : c.pk?.t > 0 ? 7 : at8(s, 'zero') ? 2 : 1.7; };
function feed(s, dt) {
  const c = s.c8, r = c.rush?.on ? c.rush : null; if (c.pk && (c.pk.t -= dt) <= 0) { c.pk = null; c.pk2++; }
  c.ft -= dt; while (c.ft <= 0) { let q = 0; if (r) { FEST.forEach((w, i) => (r.due[i] += w)); q = r.due.indexOf(Math.max(...r.due)); r.due[q]--; } /* au festival, une foule régulière : seul le réglage compte */ else { const w = c.pk ? PEAK : KEYS.map((_, i) => (i === Math.floor(s.t / 24) % 4 ? 0.49 : 0.17)); let x = rnd(s); while (q < 3 && (x -= w[q]) > 0) q++; } put(s, 'q' + q, ['tel', 'jou'], { m: 'cl', q, d: 0.5 }); c.ft += (r ? 1 : 0.6 + 0.8 * rnd(s)) / rate8(s); }
}
export const alarm8 = s => put(s, 'sos', ['tel', 'jou'], { m: 'cl', q: 4, d: 0.5 });
const flying = (s, k) => s.c8.jobs.filter(j => j.m === 'ev' && j.r[2] === k && j.ph !== 'drop').length;
const send = (s, l, q, x) => put(s, q > 3 ? 'sos' : 'q' + q, ['jou', l, owner(s, q)], { m: 'ev', q, l, d: 0.45, ...x });
function read(s, dt) {
  const c = s.c8, m = mode8(s); if (c.stop > 0) { c.stop = Math.max(0, c.stop - dt); return; }
  if (m !== 'flux') { // tout ce qui attend part ensemble
    if ((c.lt -= dt) > 0) return; c.lt = LOT[m]; const G = {}; for (const l of LECT) { for (const [q, at] of c.log[l].slice(c.pos[l] - c.lb[l])) { const g = (G[q] ??= { n: 0, a0: at }); g.n++; g.a0 = Math.min(g.a0, at); } c.pos[l] = c.lb[l] + c.log[l].length; }
    Object.entries(G).forEach(([q, g], i) => send(s, 'l0', +q, { ...g, ...(i ? { ph: 'wait', t: i * 0.12 } : {}) })); trim(s); if (on(s, 'alarme') && c.t2 > 5 && ++c.fl % 3 === 1) alarm8(s); return;
  }
  for (const l of LECT) {
    c.rt[l] = Math.max(0, (c.rt[l] || 0) - dt); const e = c.log[l][c.pos[l] - c.lb[l]]; if (!e || c.rt[l] > 0) continue;
    if (s.has.vanne && flying(s, owner(s, e[0])) >= CREDIT) { c.br[l] = s.t; continue; } // le compteur est plein : on attend, et le journal garde la suite
    send(s, l, e[0], { n: 1, a0: e[1] }); c.pos[l]++; c.rt[l] = 0.08;
  }
  if (!s.has.marques) trim(s);
}
/* Les repères. Chaque lecture en glisse un entre deux clients. Un compteur qui a reçu les deux prend une photo de son total. */
function epoch(s, dt) {
  const c = s.c8; if (!s.has.marques || !live(s) || c.stop > 0) return; const P = c.pend;
  c.ct -= dt; if (!P) { if (c.ct <= 0) { c.ct = c.it; c.pend = { e: ++c.ep, off: {}, tot: {}, ack: {}, t: s.t, w: { l0: 0, l1: 0.7 } }; } return; }
  for (const l of LECT) if (P.w[l] != null && (P.w[l] -= dt) <= 0) { delete P.w[l]; P.off[l] = c.pos[l]; for (const k of counters(s)) put(s, 'rep', ['jou', l, k], { m: 'rep', e: P.e, l, d: 0.45 }); }
}
function align(s, j, k) {
  const c = s.c8, o = (c.al[k] ??= {}), n = c.nodes[k]; N.end(j); if (c.pend?.e !== j.e) return true; o[j.l] = 1;
  if (LECT.some(l => !o[l])) { for (const x of c.jobs) if (x.m === 'ev' && x.l === j.l && x.ph === 'q' && x.r[x.i] === k) x.ph = 'hold'; const H = new Set(c.jobs.filter(x => x.ph === 'hold').map(x => x.id)); n.q = n.q.filter(id => !H.has(id)); return true; }
  KEYS.forEach((_, q) => { if (owner(s, q) === k) c.pend.tot[q] = c.tot[q]; }); release(s, k); put(s, 'img', [k, 'sto'], { m: 'img', e: j.e, d: heavy(s) ? 15 : 1.1, big: heavy(s) ? 1 : 0 }); return true;
}
export const heavy = s => at8(s, 'lourd') && !s.has.tiroirs;
function release(s, k) { const c = s.c8, n = c.nodes[k]; delete c.al[k]; for (const x of c.jobs) if (x.ph === 'hold' && x.r[x.i] === k) { x.ph = 'q'; x.w = work(s, x, k); n.q.push(x.id); } }
function abort(s) { const c = s.c8; N.drop(s, j => j.m === 'rep' || j.m === 'img'); for (const k in c.al) release(s, k); c.al = {}; c.pend = null; }
export function fallK(s, k, d) { // un compteur s'arrête : ce qu'il avait en mémoire disparaît
  const c = s.c8; c.nodes[k].down = d; c.hitT = s.t; note(s, `${WHO8[k]} s’arrête.`);
  if (!s.has.marques) { N.drop(s, j => j.m === 'ev' && j.r[2] === k && (j.ph === 'q' || j.i === 1)); KEYS.forEach((_, q) => { if (owner(s, q) === k) c.tot[q] = c.scr.tot[q] = 0; }); count(s, 'zero'); return; }
  N.drop(s, j => j.m !== 'cl'); c.al = {}; c.pend = null; c.tot = [...c.good.tot]; c.scr.tot = [...c.good.tot]; c.pos = { ...c.good.off }; c.stop = d; c.rec++; c.back = Math.round(s.t - c.good.t); c.ct = c.it; note(s, `On remet la photo d’il y a ${c.back} s, et on relit la suite du journal.`);
}

/* ---------- ateliers ---------- */
export const WINQ = [
  { q: 'Il est 23 h. Où envoyer les taxis libres ?', two: [['Depuis ce matin', ['Gare : 500 clients', 'Plage : 60 clients']], ['Dix dernières minutes', ['Gare : 2 clients', 'Plage : 30 clients']]], a: ['À la Gare', 'À la Plage'], ok: 1, yes: 'Ce qui compte, c’est maintenant. On ne regarde donc que les dernières minutes.', no: 'La foule de la Gare, c’était ce matin. Regarde qui attend en ce moment.' },
  { q: 'On compte les dix dernières minutes. Il est 8 h 12. Un client a appelé à 8 h 01. Est-il compté ?', a: [['Oui', 'il a appelé ce matin'], ['Non', 'il est sorti du compte']], ok: 1, yes: 'On compte de 8 h 02 à 8 h 12. Ce morceau de temps qui avance s’appelle une fenêtre glissante.', no: 'Dix minutes avant 8 h 12, il était 8 h 02.' },
  { q: 'On fait maintenant un petit calcul toutes les quelques secondes. Un client appelle juste après le départ d’un lot. Que lui arrive-t-il ?', a: ['Il est perdu', 'Il attend le lot suivant', 'Il passe devant'], ok: 1, yes: 'Il partira avec le prochain lot. Retiens cette petite attente, on en reparlera.', no: 'Pense à un bus : si tu arrives juste après son départ…' },
];
export const MARKQ = [
  { q: 'Un compteur tombe. On remet le total de sa dernière photo. Que faire des clients passés depuis la photo ?', a: [['Les oublier', 'ils sont déjà partis'], ['Les relire', 'dans le journal']], ok: 1, yes: 'Le journal a tout gardé. On relit à partir de l’endroit exact de la photo.', no: 'Le total serait trop petit. Où retrouver ces clients ?' },
  { q: 'Pour savoir où reprendre, on glisse un repère entre deux clients. Que doit contenir la photo ?', a: [['Ce qui est passé avant', 'et rien d’autre'], ['Tout ce qui est arrivé', 'même après le repère']], ok: 0, yes: 'Avant le repère : dans la photo. Après : à relire. Personne n’est oublié, personne n’est compté deux fois.', no: 'Ce qui suit le repère sera relu après une panne. S’il est aussi dans la photo, il compte double.' },
  { q: 'Un compteur écoute deux lectures. Le repère de la Lecture 1 est là, pas encore celui de la Lecture 2. Que fait-il des clients de la Lecture 1 ?', a: [['Il les compte', 'sans attendre'], ['Il les fait patienter', 'jusqu’à l’autre repère']], ok: 1, yes: 'Ils viennent après le repère, donc ils ne doivent pas être sur la photo. Cette courte attente s’appelle l’alignement.', no: 'La photo n’est pas encore prise. Ces clients se retrouveraient dessus alors qu’ils viennent après le repère.' },
];
export const LSMQ = [
  { q: 'Léa gagne un point. Le fichier des points a 300 000 lignes, sur le disque. Où noter ce point le plus vite ?', a: [['Dans le fichier', 'on cherche sa ligne'], ['Sur une petite liste', 'en mémoire']], ok: 1, yes: 'On note tout de suite, et on range plus tard, beaucoup de points à la fois.', no: 'Un disque SSD ne sait pas changer une seule ligne : il réécrit un gros bloc entier, et il s’use.' },
  { q: 'La petite liste est pleine. On la range, triée, dans un nouveau tiroir du disque qu’on ne modifiera plus. Où chercher les points de Léa ?', a: [['Du plus récent', 'au plus ancien tiroir'], ['Du plus ancien', 'au plus récent tiroir']], ok: 0, yes: 'Le premier trouvé est le bon : c’est le plus récent. De temps en temps, on réunit les tiroirs pour en avoir moins.', no: 'Dans un vieux tiroir, tu trouverais un vieux nombre de points.' },
  { q: 'Depuis la dernière photo, un seul tiroir a été ajouté. Que faut-il envoyer pour la nouvelle photo ?', a: [['Tous les tiroirs', 'pour être sûr'], ['Le nouveau tiroir', 'les autres n’ont pas changé']], ok: 1, yes: 'C’est une photo incrémentale : seulement ce qui a changé.', no: 'Les anciens tiroirs ne sont jamais modifiés, et ils sont déjà dans la photo d’avant.' },
];

/* ---------- actions ---------- */
export function start8(s) {
  if (s.c8 || s.ch !== 7) return false; s.ch = 8;
  s.c8 = { base: s.step + 1, nodes: { ras: mk(1), ...Object.fromEntries(MACH.map(m => [m, mk(1)])) }, jobs: [], live: 0, no: 0, job: null, run: {}, acc: {}, own: [...MACH], mem: zero4(), lst: {}, km: { v: 0, c: start8pts(0) }, hour: -1, rk: [1, 1, 1, 1], rap: null, pause: 1, ok: 0, ok2: 0, bad: 0, wo: 0, wl: 0, cnt: {}, c0: {}, err: null, t2: 0, redo: 0, hs: [],
    P: 2, it: 8, set: { P: 2, it: 40 }, log: { l0: [], l1: [] }, lb: { l0: 0, l1: 0 }, pos: { l0: 0, l1: 0 }, nx: 0, tot: zero4(), vrai: zero4(), mx: zero4(), scr: { tot: zero4(), win: [], t: null, sos: null }, al: {}, pend: null, good: null, ep: 0, ct: 4, stop: 0, rec: 0, back: 0, fresh8: 0, lt: 5, fl: 0, ft: 1, rt: {}, br: {}, pk: null, pk2: 0, gone: 0, sosok: 0, hit: 0, hitT: -99, hl: [], lag: 0, rush: null };
  card(s, 'intro8'); return true;
}
export function buy8(s, k) {
  const c = s.c8; s.has[k] = 1; c.t2 = 0; c.ok2 = 0;
  if (['memoire', 'recette', 'lignage', 'rang'].includes(k)) { clear(s); for (const m of MACH) c.nodes[m].down = 0; c.pause = 1; c.rap = null; c.hit = 0; c.redo = 0; }
  if (k === 'lots') c.lt = 1; if (k === 'flux') { c.nodes.l1 = mk(1); c.sosok = 0; c.tsos = 4; }
  if (k === 'vanne') { c.pk = { t: 14 }; c.pk2 = 0; c.gone = 0; }
  if (k === 'marques') { recount(s); c.hit = 1; c.ct = 3; c.fresh8 = 0; } if (k === 'tiroirs') { abort(s); c.hit = 1; c.ct = 2; c.fresh8 = 0; }
  card(s, k + '8'); return true;
}
export const canTune8 = s => !!s.c8 && on(s, 'festival') && !s.c8.rush?.on;
export function setCounters(s, n) { if (!canTune8(s) || !COUNTERS.includes(n)) return false; s.c8.set.P = n; resize(s, n); return true; }
export function setEvery(s, n) { if (!canTune8(s) || !EVERY.includes(n)) return false; s.c8.set.it = n; return true; }
function resize(s, n) { const c = s.c8; c.P = n; for (const k of CPT) { if (counters(s).includes(k)) c.nodes[k] ??= mk(1); else delete c.nodes[k]; } recount(s); }
export function startFest(s) { const c = s.c8; if (!canTune8(s)) return false; resize(s, c.set.P); c.it = c.set.it; c.ct = c.it; c.pk = null; c.hl = []; c.ft = 0; c.rush = { on: true, t: 0, tries: (c.rush?.tries || 0) + 1, P: c.set.P, it: c.set.it, max: 0, due: zero4() }; return true; }

/* ---------- le temps qui passe ---------- */
export function tick8(s, dt) {
  const c = s.c8, T = s.t - (s.stepT || 0), r = c.rush?.on ? c.rush : null; c.t2 += dt; const every = (k, p) => (c[k] = (c[k] ?? p) - dt) <= 0 && ((c[k] = p), true);
  if (live(s)) { feed(s, dt); read(s, dt); epoch(s, dt); } else crunch(s, dt); N.tick(s, dt);
  const e = Math.exp(-dt / 60); c.wo *= e; c.wl *= e; cost(s, 'spk', (live(s) ? Object.keys(c.nodes).length + 1 : 5) * RENT8 * dt / 60);
  if (live(s)) { c.lag = lag8(s); c.scr.win = c.scr.win.filter(w => w[0] > s.t - WIN); if (every('ts', 0.5)) { c.hl.push([cents(s.t), cents(c.lag)]); c.hl = c.hl.filter(h => h[0] > s.t - 46); } } else trail(s);
  if (r) finale(s, r, dt); else story(s, T, every);
}
// L'historique de la première partie : ce que fait chaque machine, et quand.
function trail(s) {
  const c = s.c8, slow = c.job?.q === 'ask' && !s.has.recette; MACH.forEach((m, l) => { const R = c.run[m], h = c.hs.findLast(h => h.l === l && h.b == null), down = c.nodes[m].down > 0, code = down ? 'En panne' : !R ? '' : R.ph === 'lit' ? (R.re ? `Relit la part ${R.i + 1}` : 'Disque') : slow ? OPS[R.op] : c.job.q === 'ask' ? 'Tout en un passage' : 'Calcul', k = down ? 'bad' : R?.ph === 'lit' ? (R.re ? 'dbl' : 'lir') : 'ecr'; if (h && h.code === code) return; if (h) h.b = s.t; if (code) c.hs.push({ l, a: s.t, b: null, code, k }); });
  c.hs = c.hs.filter(h => h.b == null || h.b > s.t - 34);
}
function finale(s, r, dt) {
  const c = s.c8, t0 = r.t; r.t += dt; const now = t => t0 < t && r.t >= t; if (now(35)) fallK(s, c.P > 1 ? 'k1' : 'k0', 2); if (now(62)) fallK(s, 'k0', 2); r.max = Math.max(r.max, c.lag);
  const lost = c.lag > LAGMAX; if (!lost && r.t < FEST_TIME) return; r.on = false; r.won = !lost; c.it = 8;
  if (r.won) { s.money += 700 * K[8]; s.fin.dir = (s.fin.dir || 0) + 700 * K[8]; return; } count(s, 'fest'); const k = r.P < 4 ? 'festpeu' : r.it === 2 ? 'festsouvent' : 'festrare'; delete s.seen[k]; recount(s); card(s, k);
}
function story(s, T, every) {
  const c = s.c8, J = c.job, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), seen = (k, w) => had(k) && s.t - c.err.t > w;
  if (on(s, 'relire') && !s.has.memoire && seen('tard8', 1.5)) card(s, 'relire8');
  if (on(s, 'etapes') && !s.has.recette && seen('memplein', 1.8)) card(s, 'etapes8');
  if (on(s, 'efface')) { if (J?.q === 'km' && J.r === 4 && c.hit !== J.no && c.run.e2) { c.hit = J.no; wipe(s, 'e2', s.has.lignage ? 7 : 2); } if (!s.has.lignage && seen('tard8', 1.5)) card(s, 'efface8'); }
  if (on(s, 'egal') && !s.has.rang && seen('egalite', 3)) card(s, 'egal8');
  if (on(s, 'direct') && !s.has.lots && c.scr.t && c.lag > 13 && T > 20) card(s, 'vieux8');
  if (on(s, 'alarme')) { if (!s.has.flux && seen('sos', 1.5)) card(s, 'alarme8'); if (s.has.flux && every('tsos', 7)) alarm8(s); }
  if (on(s, 'deborde')) { if (!c.pk && every('tpk', 26)) c.pk = { t: 16 }; if (!s.has.vanne && c.gone >= 5 && s.t - c.err.t > 0.5) card(s, 'deborde8'); }
  if (on(s, 'zero')) { if (!s.has.marques) { if (!c.hit && T > 9 && c.tot[0] > 4) { c.hit = 1; fallK(s, 'k0', 3); } if (seen('zero', 5)) card(s, 'zero8'); } else if (c.hit === 1 && c.fresh8 >= 2 && !c.pend && s.t - c.good.t > 5) { c.hit = 2; fallK(s, 'k1', 3); } }
  if (on(s, 'lourd')) { if (!s.has.tiroirs) { if (!c.hit && c.pend && s.t - c.pend.t > 12 && s.t - c.good.t > 20) { c.hit = 1; fallK(s, 'k0', 3); count(s, 'loin8'); } if (seen('loin8', 4.5)) card(s, 'lourd8'); } else if (c.hit === 1 && c.fresh8 >= 2 && !c.pend && s.t - c.good.t > 4) { c.hit = 2; fallK(s, 'k1', 3); } }
}
export function enter8(s, id) {
  const c = s.c8; if (!STEPS8.some(x => x.id === id)) return; c.c0 = { ...c.cnt }; c.ok2 = 0; c.t2 = 0; c.hit = 0;
  if (['etapes', 'efface', 'egal'].includes(id)) { clear(s); c.pause = 1.5; c.rap = null; } if (id === 'direct') goLive(s);
  if (id === 'alarme') c.fl = 0; if (id === 'deborde') { c.gone = 0; c.tpk = 4; c.pk2 = 0; } if (id === 'zero') { c.pk = null; recount(s); }
  if (id === 'festival') card(s, 'festival8'); if (id === 'fin8') card(s, 'fin8');
}
