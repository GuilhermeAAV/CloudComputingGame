// Chapitre 7 : un très gros calcul, partagé entre des machines (MapReduce). Les lecteurs lisent chacun un morceau (map), l'échange regroupe par quartier (shuffle), les compteurs additionnent (reduce).
// Tout l'état tient dans s.c7 (JSON). Les chiffres du rapport sont vraiment calculés à partir des ronds reçus : un rapport faux l'est pour de bon.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';

export const REPORT_TIME = 80, KEYS = ['Gare', 'Port', 'Marché', 'Plage'], RUES = ['Lilas', 'Moulin', 'Bassin', 'Forge', 'École'], MAPS = ['m0', 'm1', 'm2', 'm3'], REDS = ['r0', 'r1'];
export const WHO7 = { m0: 'Lecteur 1', m1: 'Lecteur 2', m2: 'Lecteur 3', m3: 'Lecteur 4', r0: 'Compteur 1', r1: 'Compteur 2', ech: 'Échange', mai: 'Maître' };
export const SIZES = [4, 20, 200], SPARES = ['non', 'fin', 'tout'], TOP = 3, FAR = 300;
export const PAY7 = 80 * K[7];
const PAY = PAY7, LATE = 18, SILENT = 3, RENT7 = 12 * K[7];
export const STEPS7 = [
  { id: 'gros', done: s => s.has.couper && s.c7.t2 > 6 },
  { id: 'quatre', done: s => s.has.grouper && s.c7.ok2 >= 1 && s.c7.pause < 1 },
  { id: 'bouchon', done: s => s.has.resumer && s.c7.ok2 >= 1 && s.c7.pause < 1 },
  { id: 'moyenne', done: s => s.has.compter && s.c7.ok2 >= 1 && s.c7.pause < 1 },
  { id: 'panne7', done: s => s.has.maitre && s.c7.ok2 >= 2 && s.c7.pause < 1 },
  { id: 'lent7', done: s => s.has.secours && s.c7.ok2 >= 1 && s.c7.pause < 1 },
  { id: 'top3', done: s => s.has.marge && s.c7.ok2 >= 1 && s.c7.pause < 1 },
  { id: 'stations', done: s => s.has.kmeans && s.c7.km.stable && s.c7.pause < 1 },
  { id: 'rapport', done: s => s.c7.rush?.won },
  { id: 'fin7', done: s => s.ch === 8 },
];
export const ITEMS7 = {
  couper: { n: 'Couper le fichier', at: 'gros', wait: 'tropgros', price: () => 600, max: s => s.has.couper },
  grouper: { n: 'Des compteurs', at: 'quatre', wait: 'quatrerep', price: () => 800, max: s => s.has.grouper },
  resumer: { n: 'Résumer avant d’envoyer', at: 'bouchon', wait: 'bouchon7', price: () => 600, max: s => s.has.resumer },
  compter: { n: 'Envoyer aussi le nombre', at: 'moyenne', wait: 'fausse7', price: () => 500, max: s => s.has.compter },
  maitre: { n: 'Un maître', at: 'panne7', wait: 'manque7', price: () => 900, max: s => s.has.maitre },
  secours: { n: 'Copies de secours', at: 'lent7', wait: 'escargot7', price: () => 700, max: s => s.has.secours },
  marge: { n: 'Une marge', at: 'top3', wait: 'oubli7', price: () => 600, max: s => s.has.marge },
  kmeans: { n: 'Placer les stations', at: 'stations', wait: 'loin7', price: () => 900, max: s => s.has.kmeans },
};

/* ---------- les données ---------- */
// Huit tranches du fichier. Par quartier : [milliers de clients, minutes d'attente]. À la Gare, peu de monde la nuit, mais une longue attente.
const D = [
  [[4, 4], [1, 8], [3, 5], [2, 6]], [[4, 4], [2, 8], [2, 5], [2, 6]], [[0, 0], [4, 5], [3, 6], [3, 7]], [[1, 14], [5, 5], [1, 6], [3, 7]],
  [[4, 4], [2, 9], [3, 5], [1, 6]], [[3, 4], [3, 9], [2, 5], [2, 6]], [[1, 14], [3, 5], [4, 6], [2, 8]], [[0, 0], [4, 5], [3, 6], [3, 8]],
];
// Clients par rue, une tranche sur deux : l'exemple du cours. La rue de la Forge est quatrième partout, mais troisième au total.
const TOPS = [[12, 10, 8, 6, 0], [9, 8, 0, 4, 5]];
// Vingt-quatre clients sur le plan de la ville (100 sur 64), et trois stations posées au hasard.
export const PTS = [[14, 12], [22, 8], [26, 17], [18, 21], [30, 11], [11, 22], [24, 25], [33, 20], [72, 10], [80, 15], [88, 9], [76, 21], [85, 24], [92, 18], [69, 18], [81, 6], [44, 48], [52, 54], [58, 46], [49, 42], [62, 55], [40, 56], [55, 60], [66, 48]];
export const START = [[8, 52], [18, 57], [30, 50]], METER = 16;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), near = (p, C) => C.reduce((m, c, i) => (dist(p, c) < dist(p, C[m]) ? i : m), 0);
// Un tour de k-means : relier chaque client à la station la plus proche, puis mettre chaque station au milieu des siens.
export function round7(C, pts = PTS) { const a = pts.map(p => near(p, C)); return { a, far: pts.reduce((t, p, i) => t + dist(p, C[a[i]]), 0) / pts.length * METER, c: C.map((c, k) => { const l = pts.filter((_, i) => a[i] === k); return l.length ? [0, 1].map(x => l.reduce((t, p) => t + p[x], 0) / l.length) : c; }) }; }
export const same = (A, B) => A.every((a, i) => dist(a, B[i]) < 0.05);

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS7.findIndex(x => x.id === id), on = (s, id) => s.step - s.c7.base === idx(id);
export const at7 = (s, id) => s.step - s.c7.base >= idx(id);
export const readers = s => MAPS.filter(k => s.c7.nodes[k]);
export const up7 = (s, k) => ready(s.c7.nodes[k]);
export const accepted = s => { const { wo, wl } = s.c7; return wo + wl < 0.2 ? 1 : wo / (wo + wl); };
export const left7 = s => (s.c7.job ? s.c7.job.tk.filter(t => t.st < 2).length : 0);
export const pieces = s => s.c7.job?.P || (s.c7.rush?.on ? s.c7.size : s.has.maitre ? 8 : 4); // un calcul commencé garde ses morceaux
export const question = s => (s.c7.rush?.on ? 'fin' : on(s, 'stations') ? (s.has.kmeans ? 'km' : 'dis') : on(s, 'top3') ? 'top' : at7(s, 'stations') ? ['moy', 'top'][s.c7.no % 2] : at7(s, 'moyenne') ? 'moy' : 'nb');
const year = s => at7(s, 'bouchon');
// Les tranches réunies dans le morceau i
const slices = (s, i) => (pieces(s) === 8 ? [i] : year(s) ? [2 * i, 2 * i + 1] : [i]);
const cell = (s, i, k) => slices(s, i).reduce(([n, w], x) => [n + D[x][k][0], w + D[x][k][0] * D[x][k][1]], [0, 0]);
export const truth = (s, k) => { let n = 0, w = 0; for (let x = 0; x < (year(s) ? 8 : 4); x++) { n += D[x][k][0]; w += D[x][k][0] * D[x][k][1]; } return { n, w, a: w / n }; };
export const TRUETOP = RUES.map((r, i) => [r, 4 * (TOPS[0][i] + TOPS[1][i])]).sort((a, b) => b[1] - a[1]);
const near1 = x => Math.round(x * 10) / 10;

/* ---------- les messages ---------- */
const N = net({ st: s => s.c7, hop: (s, j) => j.d || 0.8, qmax: () => 500, work: (s, j, k) => (k === 'ech' ? (s.c7.rush?.on ? 0.06 : 0.22) : 0.1), back: (s, k) => { note(s, `${WHO7[k]} est de retour.`); s.c7.seen[k] = s.t; }, arrive, served });
const put = (s, k, r, x) => N.put(s, k, r, x), count = (s, k) => { const c = s.c7; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; };
const busy = (s, m) => s.c7.jobs.some(j => j.m === m && j.ph !== 'drop');
function arrive(s, j, k) { // rend vrai si le message est réglé tout de suite
  const c = s.c7;
  if (j.m === 'ord') { if (up7(s, k) && c.job?.no === j.no) { delete c.fly[k]; c.run[k] = { i: j.i2, p: 0, em: 0, dup: j.dup }; N.end(j); } else { if (!c.nodes.mai) delete c.fly[k]; N.out(s, j, 'Sans réponse'); } return true; }
  if (j.m === 'lig') { if (!up7(s, k)) N.out(s, j, ''); else N.end(j); return true; }
  if (j.m === 'sig') { N.end(j); return true; }
  if (j.m === 'par') { (c.part[j.q] ??= {})[j.r[0]] = j.n; N.end(j); return true; }
  if (j.m === 'res') { N.end(j); return true; }
  return false;
}
function served(s, j, k) { // un compteur ajoute ce qu'il reçoit
  if (k[0] !== 'r') return false; const a = (s.c7.acc[j.q] ??= { n: 0, v: 0, l: [], u: {}, x: 0, y: 0 });
  a.n += j.n; a.v += j.v || 0; if (j.a != null) a.l.push(j.a); if (j.ru != null) a.u[j.ru] = (a.u[j.ru] || 0) + j.n; a.x += j.x || 0; a.y += j.y || 0; N.end(j); return true;
}

/* ---------- un calcul, du début à la fin ---------- */
// tk : un morceau par ligne. st : 0 à lire, 1 en lecture, 2 lu. by : qui le lit. k : combien de fois on l'a donné.
function begin(s) { const c = s.c7, P = pieces(s); c.job = { no: ++c.no, q: question(s), t: 0, P, end: 0, tk: Array.from({ length: P }, () => ({ st: 0, by: [], k: 0 })) }; c.run = {}; c.fly = {}; c.acc = {}; c.part = {}; if (!c.nodes.mai) c.job.tk.forEach((t, i) => (t.own = MAPS[i % 4])); }
function clear(s) { const c = s.c7; N.drop(s, j => ['pai', 'par', 'res', 'ord'].includes(j.m)); c.job = null; c.run = {}; c.fly = {}; }
function fail(s, k, why) { const c = s.c7; count(s, k); c.wl++; c.bad++; c.rap = { q: 'non', why, ok: 0, t: s.t }; clear(s); c.pause = 3.5; }
const span = s => { const c = s.c7, P = pieces(s); return c.rush?.on ? 0.9 + 160 / P : c.job.q === 'km' ? 1.8 : P === 8 ? 3 : year(s) ? 5 : 4; };
const spare = s => (!s.has.secours ? 'non' : s.c7.rush?.on ? s.c7.spare : 'fin');
function give(s, m, i, dup) { const c = s.c7, t = c.job.tk[i]; if (t.st < 1) t.st = 1; t.by.push(m); t.k++; t.at ??= s.t; c.fly[m] = 1; put(s, 'ord', [c.nodes.mai ? 'mai' : 'fic', m], { m: 'ord', i2: i, no: c.job.no, dup: dup ? 1 : 0, d: c.rush?.on ? 0.3 : 0.6 }); }
function assign(s, dt) {
  const c = s.c7, J = c.job, idle = readers(s).filter(m => !c.run[m] && !c.fly[m]);
  if (!c.nodes.mai) { for (const m of idle) { const i = J.tk.findIndex(t => t.own === m && t.st === 0); if (i >= 0) give(s, m, i); } return; }
  // Le maître repère ceux qui se taisent, et redonne leur morceau.
  for (const m of readers(s)) if (!up7(s, m) && s.t - c.seen[m] > SILENT) { delete c.fly[m]; for (const t of J.tk) if (t.by.includes(m)) { t.by = t.by.filter(x => x !== m); if (t.st === 1 && !t.by.length) { t.st = 0; note(s, `Le maître redonne le morceau de ${WHO7[m]}.`); c.again++; } } }
  if ((c.dp = (c.dp || 0) - dt) > 0) return; const m = idle.find(m => s.t - c.seen[m] <= SILENT); if (!m) return; c.dp = c.rush?.on ? 0.05 : 0.15; const how = spare(s);
  let i = J.tk.findIndex(t => t.st === 0 || (how === 'tout' && t.k < 2 && !t.by.includes(m))); if (i >= 0) return give(s, m, i, J.tk[i].k > 0 && J.tk[i].st > 0);
  if (how !== 'fin') return; const old = J.tk.filter(t => t.st === 1 && t.by.length === 1 && t.by[0] !== m && s.t - t.at > span(s) * 1.3).sort((a, b) => a.at - b.at)[0]; if (old) { give(s, m, J.tk.indexOf(old), 1); c.dups++; }
}
// Ce qu'un lecteur envoie après avoir lu son morceau (ou pendant, s'il ne résume pas).
function pairs(s, i) {
  const q = s.c7.job.q, out = [];
  if (q === 'top') { const l = TOPS[i % 2].map((n, u) => ({ n, ru: u })).filter(x => x.n).sort((a, b) => b.n - a.n); return l.slice(0, TOP + (s.has.marge ? 1 : 0)).map(x => ({ q: 'rue', k: 'rue', n: x.n, ru: x.ru, r: 0 })); }
  if (q === 'km' || q === 'dis') { const C = s.c7.km.c, l = PTS.filter((_, x) => x % s.c7.job.P === i), G = {}; for (const p of l) { const k = near(p, C), g = (G[k] ??= { n: 0, x: 0, y: 0, v: 0 }); g.n++; g.x += p[0]; g.y += p[1]; g.v += dist(p, C[k]) * METER; } return Object.entries(G).map(([k, g]) => ({ q: 's' + k, k: 's' + k, ...g, r: k % 2 })); }
  if (q === 'fin') { const few = s.c7.job.P > 100; return KEYS.map((_, k) => ({ q: k, k: 'q' + k, n: 1, r: k % 2 })).filter((_, k) => !few || k === i % 4); }
  KEYS.forEach((_, k) => { const [n, w] = cell(s, i, k); if (!n) return; if (s.has.resumer) out.push({ q: k, k: 'q' + k, n, r: k % 2, ...(q === 'moy' ? (s.has.compter ? { v: w } : { a: w / n }) : {}) }); else for (let x = 0; x < n; x++) out.push({ q: k, k: 'q' + k, n: 1, r: k % 2, o: (x + k / 4) / n }); });
  return s.has.resumer ? out : out.sort((a, b) => a.o - b.o);
}
const emit = (s, m, x, wait) => { const { r, k, o, ...y } = x; put(s, k, [m, 'ech', 'r' + r], { m: 'pai', d: s.c7.rush?.on ? 0.5 : 0.9, ...y, ...(wait > 0 ? { ph: 'wait', t: wait } : {}) }); };
function finish(s, m, R) {
  const c = s.c7, J = c.job, t = J.tk[R.i]; delete c.run[m]; t.by = t.by.filter(x => x !== m); if (t.st === 2) { c.waste++; return; } t.st = 2; if (R.dup) c.saved++;
  if (spare(s) !== 'tout') for (const o of t.by) if (c.run[o]?.i === R.i) { delete c.run[o]; t.by = t.by.filter(x => x !== o); } // le premier a fini : les autres s'arrêtent
  if (!s.has.grouper) { KEYS.forEach((_, k) => put(s, 'q' + k, [m, 'rap'], { m: 'par', q: k, n: cell(s, R.i, k)[0], d: 1.4, ...(k ? { ph: 'wait', t: k * 0.35 } : {}) })); return; }
  if (s.has.resumer || !['nb', 'moy'].includes(J.q)) pairs(s, R.i).forEach((x, i) => emit(s, m, x, i * (c.rush?.on ? 0.12 : 0.35)));
}
function work(s, dt) {
  const c = s.c7; if (!c.job) { if ((c.pause -= dt) <= 0) begin(s); return; } const J = c.job; J.t += dt; assign(s, dt);
  for (const m of readers(s)) { const R = c.run[m]; if (!R || !up7(s, m)) continue; R.p += dt * (c.slow?.k === m ? c.slow.v : 1) / span(s); if (s.has.grouper && !s.has.resumer) { const l = pairs(s, R.i); while (R.em < l.length && R.em < R.p * l.length) emit(s, m, l[R.em++]); } if (R.p >= 1) finish(s, m, R); }
  const done = J.tk.every(t => t.st === 2);
  if (done && !J.end && !busy(s, 'pai')) { J.end = 1; const l = Object.keys(c.acc); l.forEach((q, i) => put(s, isNaN(q) ? q : 'q' + q, ['r' + (q === 'rue' ? 0 : (isNaN(q) ? +q[1] : +q) % 2), 'rap'], { m: 'res', q, n: 1, ...(i ? { ph: 'wait', t: i * 0.25 } : {}) })); return; }
  if (J.end && !busy(s, 'res') && !busy(s, 'par')) return deliver(s);
  if (!c.rush?.on && ((on(s, 'bouchon') && !s.has.resumer) || (on(s, 'lent7') && !s.has.secours)) && J.t > LATE) return fail(s, 'tard', 'Trop tard');
  if (!c.rush?.on && J.t > 30 && !c.nodes.mai) fail(s, 'bloque', 'Il manque un morceau');
}
function deliver(s) {
  const c = s.c7, J = c.job, q = J.q; let ok = true, v;
  if (!s.has.grouper) { c.rap = { q: 'par', v: c.part, ok: 0, t: s.t }; count(s, 'quatre'); c.wl++; c.bad++; clear(s); c.pause = 6; return; }
  if (q === 'fin') return; // la fin du grand rapport est gérée par finale()
  if (q === 'nb') { v = KEYS.map((_, k) => c.acc[k]?.n || 0); ok = v.every((x, k) => x === truth(s, k).n); }
  if (q === 'moy') { v = KEYS.map((_, k) => { const a = c.acc[k]; return near1(a.l.length ? a.l.reduce((x, y) => x + y, 0) / a.l.length : a.v / a.n); }); ok = v.every((x, k) => Math.abs(x - near1(truth(s, k).a)) < 0.05); }
  if (q === 'top') { v = Object.entries(c.acc.rue.u).map(([u, n]) => [RUES[u], n]).sort((a, b) => b[1] - a[1]).slice(0, TOP); ok = v.every((x, i) => x[0] === TRUETOP[i][0]); }
  if (q === 'km' || q === 'dis') {
    const K = c.km, A = [0, 1, 2].map(k => c.acc['s' + k]), n = A.reduce((t, a) => t + (a?.n || 0), 0); v = Math.round(A.reduce((t, a) => t + (a?.v || 0), 0) / n / 10) * 10; ok = v <= FAR;
    if (q === 'km') { const next = A.map((a, k) => (a ? [a.x / a.n, a.y / a.n] : K.c[k])); K.n++; if (same(next, K.c)) K.stable = 1; else { K.c = next; ok = null; } }
  }
  c.rap = { q, v, ok: ok ? 1 : 0, go: ok === null ? 1 : 0, no: J.no, t: s.t, d: Math.round(J.t) };
  if (ok) { c.ok++; c.ok2++; c.wo++; s.money += PAY; s.fin.rap = (s.fin.rap || 0) + PAY; s.rep = Math.min(5, s.rep + 0.02); } else if (ok === false) { c.wl++; c.bad++; count(s, q === 'dis' ? 'loin' : 'faux'); }
  clear(s); c.pause = ok === null ? 1.2 : 4;
}
function crash(s, m, d) { const c = s.c7; if (!c.nodes[m] || !up7(s, m)) return; c.nodes[m].down = d; delete c.run[m]; c.mark = { m, t: s.t }; note(s, `${WHO7[m]} ne répond plus.`); }

/* ---------- ateliers ---------- */
export const MRQ = [
  { q: 'Un lecteur lit la ligne « Gare, 8 h 12, Léa ». Il faut compter les clients par quartier. Que doit-il envoyer ?', a: ['Léa, 1', 'Gare, 1', '8 h 12, 1'], ok: 1, yes: 'D’abord ce qu’on cherche, le quartier : c’est la clé. Puis la valeur : un client de plus.', no: 'La question porte sur les quartiers. L’étiquette à envoyer est donc le quartier.' },
  { q: 'Deux lecteurs envoient chacun « Gare, 1 ». Où doivent aller ces deux messages ?', a: [['Chez le même compteur', 'celui de la Gare'], ['Chez deux compteurs', 'pour aller plus vite']], ok: 0, yes: 'Tout ce qui parle de la Gare arrive au même endroit. Sinon, on aurait encore deux réponses.', no: 'Si deux compteurs comptent la Gare, aucun des deux n’a le vrai total.' },
  { q: 'Le compteur a reçu « Gare : 1, 1, 1 ». Que fait-il ?', a: [['Il recopie tout', 'dans le rapport'], ['Il additionne', 'Gare, 3']], ok: 1, yes: 'Une seule ligne par quartier, et elle est juste.', no: 'La mairie ne veut pas une liste de 1. Elle veut un nombre par quartier.' },
];
export const AVGQ = [
  { q: 'Quelle est l’attente moyenne à la Gare ?', two: [['Lecteur 1', ['1 client', '10 minutes']], ['Lecteur 2', ['4 clients', '5 minutes chacun']]], a: ['5 min', '6 min', '7,5 min'], ok: 1, yes: 'En tout, 10 + 4 × 5 = 30 minutes d’attente, pour 5 clients : 6 minutes.', no: 'Additionne toutes les minutes d’attente, puis divise par le nombre total de clients.' },
  { q: 'Que doit envoyer chaque lecteur pour que le total soit juste ?', a: [['Sa moyenne', '« 5 minutes »'], ['Sa moyenne et son nombre', '« 5 minutes, 4 clients »']], ok: 1, yes: 'Avec le nombre de clients, le compteur sait quel poids donner à chaque moyenne.', no: 'Avec la moyenne seule, une nuit avec un client compte autant qu’une journée avec mille.' },
  { q: 'Et pour trouver l’attente la plus longue ? Faut-il aussi envoyer le nombre ?', a: [['Oui', 'comme pour la moyenne'], ['Non', 'le plus grand suffit']], ok: 1, yes: 'Le plus grand des plus grands est toujours juste. C’est pareil pour le plus petit, et pour une somme.', no: 'Si l’un dit « 10 au plus » et l’autre « 5 au plus », tu connais déjà la réponse : 10.' },
];
const LISTS = [['Lecteur 1', ['Lilas 12', 'Moulin 10', 'Bassin 8', 'Forge 6']], ['Lecteur 2', ['Lilas 9', 'Moulin 8', 'École 5', 'Forge 4']]];
export const TOPQ = [
  { q: 'On cherche les 3 rues les plus demandées. Chacun envoie ses 3 premières. Quelle rue est oubliée à tort ?', two: LISTS, cut: 3, a: ['Bassin', 'École', 'Forge'], ok: 2, yes: 'Forge fait 6 + 4 = 10, plus que Bassin (8). Elle est troisième, mais personne ne l’a envoyée.', no: 'Additionne les deux listes, rue par rue. Laquelle devrait être troisième ?' },
  { q: 'Ici, combien de rues chacun doit-il envoyer pour que le résultat soit juste ?', two: LISTS, a: ['2', '3', '4'], ok: 2, yes: 'Une de plus que demandé : c’est la marge. Combien en prendre ? Ça dépend des données. Sans garantie, on accepte un résultat presque juste.', no: 'Il faut que Forge fasse partie des rues envoyées.' },
  { q: 'Autre question : retrouver toutes les lignes avec le mot « parapluie ». Le lecteur envoie chaque ligne trouvée. Que fait le compteur ?', a: [['Il les additionne', 'comme d’habitude'], ['Rien', 'il les garde telles quelles']], ok: 1, yes: 'Ce calcul s’appelle un grep. Tout le travail est fait en lisant.', no: 'On veut les lignes elles-mêmes. Il n’y a rien à additionner.' },
];

/* ---------- actions ---------- */
export function start7(s) {
  if (s.c7 || s.ch !== 6) return false; s.ch = 7;
  s.c7 = { base: s.step + 1, nodes: { m0: mk(1) }, jobs: [], no: 0, job: null, run: {}, fly: {}, acc: {}, part: {}, rap: null, pause: 1, mem: 0, ok: 0, ok2: 0, bad: 0, wo: 0, wl: 0, cnt: {}, c0: {}, err: null, t2: 0, seen: {}, slow: null, mark: null, tm: {}, again: 0, dups: 0, saved: 0, waste: 0, km: { c: START.map(x => [...x]), n: 0, stable: 0 }, size: 4, spare: 'non', hs: [], rush: null };
  card(s, 'mairie7'); return true;
}
export function buy7(s, k) {
  const c = s.c7; s.has[k] = 1; c.t2 = 0; c.ok2 = 0;
  if (k === 'couper') { c.nodes.m0 = mk(1); for (const m of MAPS) { c.nodes[m] ??= mk(1); c.seen[m] = s.t; } c.mem = 0; N.drop(s, j => j.m === 'lig'); c.pause = 0.5; }
  if (k === 'grouper') { clear(s); c.nodes.ech = mk(1); for (const r of REDS) c.nodes[r] = mk(1); c.pause = 1; c.rap = null; }
  if (['resumer', 'compter', 'marge', 'kmeans'].includes(k)) { clear(s); c.pause = 1; c.rap = null; }
  if (k === 'maitre') { c.nodes.mai = mk(1); for (const m of MAPS) if (up7(s, m)) c.seen[m] = s.t; if (!c.job) c.nodes.m2.down = 0; else { c.job.t = 0; for (const t of c.job.tk) if (t.st === 1 && !t.by.some(m => up7(s, m))) t.by = [...t.by]; } if (c.nodes.m2.down > 0) c.nodes.m2.down = Math.max(12, c.nodes.m2.down); }
  if (k === 'secours') { if (c.job) c.job.t = 0; }
  card(s, k + '7'); return true;
}
export const canTune7 = s => !!s.c7 && on(s, 'rapport') && !s.c7.rush?.on;
export function setSize(s, n) { if (!canTune7(s) || !SIZES.includes(n)) return false; s.c7.size = n; return true; }
export function setSpare(s, x) { if (!canTune7(s) || !SPARES.includes(x)) return false; s.c7.spare = x; return true; }
export function startReport(s) {
  const c = s.c7; if (!canTune7(s)) return false; clear(s); for (const m of MAPS) { c.nodes[m].down = 0; c.seen[m] = s.t; } c.slow = null; c.rap = null; c.waste = c.again = c.saved = 0;
  c.rush = { on: true, t: 0, tries: (c.rush?.tries || 0) + 1, size: c.size, spare: c.spare }; begin(s); return true;
}

/* ---------- le temps qui passe ---------- */
export function tick7(s, dt) {
  const c = s.c7, T = s.t - (s.stepT || 0), r = c.rush?.on ? c.rush : null; c.t2 += dt; const every = (k, p) => (c.tm[k] = (c.tm[k] ?? p * rnd(s)) - dt) <= 0 && ((c.tm[k] = p), true);
  N.tick(s, dt); if (!s.has.couper) alone(s, dt, every); else work(s, dt);
  for (const m of readers(s)) if (up7(s, m)) { c.seen[m] = s.t; if (c.nodes.mai && !r && every('sig' + m, 2.6)) put(s, 'sig', [m, 'mai'], { m: 'sig', d: 0.9 }); }
  if (c.slow && c.slow.t != null && (c.slow.t -= dt) <= 0) c.slow = null;
  const e = Math.exp(-dt / 60); c.wo *= e; c.wl *= e; cost(s, 'cal', Object.keys(c.nodes).filter(k => k !== 'ech').length * RENT7 * dt / 60);
  trail(s); if (r) finale(s, r, dt); else story(s, T);
}
// Une seule machine veut tout garder en mémoire.
function alone(s, dt, every) {
  const c = s.c7; if (!up7(s, 'm0')) return; if (every('lig', 0.28)) put(s, 'lig', ['fic', 'm0'], { m: 'lig', d: 0.9 });
  if ((c.mem += dt / 9) >= 1) { c.mem = 0; c.nodes.m0.down = 5; count(s, 'plein'); c.wl++; note(s, 'La mémoire est pleine : le calcul s’arrête.'); }
}
// L'historique : qui lit quel morceau, et quand.
function trail(s) {
  const c = s.c7, set = (l, code, bad = 0, dup = 0) => { const h = c.hs.findLast(h => h.l === l && h.b == null); if (h && h.code === code && h.bad === bad) return; if (h) h.b = s.t; if (code) c.hs.push({ l, a: s.t, b: null, code, bad, dup }); };
  MAPS.forEach((m, i) => { const R = c.run[m], n = c.nodes[m]; if (!n) return; if (n.down > 0) set(i, 'En panne', 1); else if (R) set(i, String(R.i + 1), 0, R.dup ? 1 : 0); else set(i, !s.has.couper ? 'Tout le fichier' : ''); });
  set(4, busy(s, 'pai') ? 'Additionnent' : ''); c.hs = c.hs.filter(h => h.b == null || h.b > s.t - 42);
}
function finale(s, r, dt) {
  const c = s.c7, t0 = r.t; r.t += dt; const now = t => t0 < t && r.t >= t;
  if (now(26)) crash(s, 'm1', 16); if (now(34)) { c.slow = { k: 'm2', v: 0.06 }; note(s, 'Lecteur 3 devient très lent.'); } if (now(48)) crash(s, 'm0', 10);
  const J = c.job, won = !!J?.end && !busy(s, 'res'); if (!won && r.t < REPORT_TIME) return;
  r.on = false; r.won = won; r.read = J ? J.tk.filter(t => t.st === 2).length : 0; r.n = J?.P || c.size; c.slow = null; clear(s); c.pause = 3; for (const m of MAPS) c.nodes[m].down = 0;
  if (won) { c.ok++; c.wo++; c.rap = { q: 'gd', ok: 1, t: s.t, d: Math.round(r.t) }; s.money += 600 * K[7]; s.fin.rap = (s.fin.rap || 0) + 600 * K[7]; return; }
  c.wl++; c.rap = { q: 'non', why: 'Trop tard', ok: 0, t: s.t }; const k = r.size === 4 ? 'rapgros' : r.size === 200 ? 'rappetit' : r.spare === 'non' ? 'raplent' : 'rapdouble'; delete s.seen[k]; card(s, k);
}
function story(s, T) {
  const c = s.c7, J = c.job, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), seen = (k, w) => had(k) && s.t - c.err.t > w, lit = m => c.run[m] && c.run[m].p > 0.35 && c.run[m].p < 0.8;
  if (on(s, 'gros') && !s.has.couper && (seen('plein', 2) || T > 24)) card(s, 'tropgros');
  if (on(s, 'quatre') && !s.has.grouper && seen('quatre', 2.5)) card(s, 'quatrerep');
  if (on(s, 'bouchon') && !s.has.resumer && seen('tard', 1.5)) card(s, 'bouchon7');
  if (on(s, 'moyenne') && !s.has.compter && seen('faux', 2.5)) card(s, 'fausse7');
  if (on(s, 'panne7')) {
    if (!s.has.maitre) { if (lit('m2') && J.no !== c.hit) { c.hit = J.no; crash(s, 'm2', 40); } if (J && !up7(s, 'm2') && left7(s) === 1 && J.t > 13) card(s, 'manque7'); }
    else if (c.ok2 === 1 && lit('m0') && c.hit !== -1) { c.hit = -1; crash(s, 'm0', 9); }
  }
  if (on(s, 'lent7')) { if (!c.slow && (!s.has.secours || !c.ok2) && lit('m1')) { c.slow = { k: 'm1', v: 0.05, t: 60 }; note(s, 'Lecteur 2 devient très lent.'); } if (!s.has.secours && seen('tard', 1.5)) card(s, 'escargot7'); }
  if (on(s, 'top3') && !s.has.marge && seen('faux', 3)) card(s, 'oubli7');
  if (on(s, 'stations') && !s.has.kmeans && seen('loin', 2.5)) card(s, 'loin7');
}
export function enter7(s, id) {
  const c = s.c7; if (!STEPS7.some(x => x.id === id)) return; c.c0 = { ...c.cnt }; c.ok2 = 0;
  if (['bouchon', 'moyenne', 'top3', 'stations'].includes(id)) { clear(s); c.pause = 1.5; c.rap = null; } if (id === 'top3') c.slow = null;
  if (id === 'rapport') card(s, 'grandrapport'); if (id === 'fin7') card(s, 'fin7');
}
