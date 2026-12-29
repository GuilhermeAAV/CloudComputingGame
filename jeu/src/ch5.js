// Chapitre 5 : trois centres de données gardent la même donnée, et ils ne sont pas toujours d'accord.
// Tout l'état tient dans s.c5 (JSON). Une demande est une « op » : un client parle à un centre, qui consulte ou prévient les autres.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';

export const STORM_TIME = 80, ERR_MAX = 2, LOSS_MAX = 12, SITES = ['r0', 'r1', 'r2'], SITE = { r0: 'Village', r1: 'Plage', r2: 'Montagne' }, NAMES = ['Léa', 'Sam', 'Inès', 'Noah', 'Mila', 'Hugo', 'Zoé', 'Adam'];
const RENT = 40 * K[5], GAIN = { res: 3 * K[5], pan: 2 * K[5], car: 0.6 * K[5], avi: 0.6 * K[5], vir: 2 * K[5] };
// Combien de copies faut-il attendre ? [pour écrire, pour lire]
export const MODES = { un: { n: 'Une copie', w: 1, r: 1 }, maj: { n: 'Majorité', w: 2, r: 2 }, tous: { n: 'Toutes', w: 3, r: 1 } };
// « k » : les données dont on parle à cette étape.
export const STEPS5 = [
  { id: 'seul', k: ['res'], done: s => s.has.geo && s.c5.t2 > 10 },
  { id: 'perime', k: ['res'], done: s => s.has.tous && s.c5.t2 > 11 },
  { id: 'bloque', k: ['res'], done: s => s.has.quorum && s.c5.t2 > 12 },
  { id: 'ordre', k: ['res'], done: s => s.has.horo && s.c5.t2 > 9 },
  { id: 'loin', k: ['res', 'car'], done: s => s.has.prim && s.c5.t2 > 9 },
  { id: 'avis', k: ['res', 'avi'], done: s => s.has.causal && s.c5.t2 > 11 },
  { id: 'coupe', k: ['res', 'pan'], done: s => s.has.dispo && s.c5.t2 > 10 },
  { id: 'conflit', k: ['res', 'pan'], done: s => s.has.vect && s.c5.t2 > 13 },
  { id: 'fusion', k: ['res', 'pan'], done: s => s.has.crdt && s.c5.t2 > 13 },
  { id: 'virement', k: ['res', 'vir'], done: s => s.has.tx && s.c5.t2 > 10 },
  { id: 'tempete', k: ['res', 'pan'], done: s => s.c5.rush?.won },
  { id: 'fin5', k: ['res', 'pan'], done: s => s.ch === 6 },
];
export const ITEMS5 = {
  geo: { n: 'Deux autres centres', at: 'seul', wait: 'noir', price: () => 700, max: s => s.has.geo },
  tous: { n: 'Écrire partout', at: 'perime', wait: 'perime', price: () => 600, max: s => s.has.tous },
  quorum: { n: 'Vote à la majorité', at: 'bloque', wait: 'bloque', price: () => 800, max: s => s.has.quorum },
  horo: { n: 'Écritures datées', at: 'ordre', wait: 'desaccord', price: () => 700, max: s => s.has.horo },
  prim: { n: 'Copie primaire', at: 'loin', wait: 'tropsur', price: () => 700, max: s => s.has.prim },
  causal: { n: 'Ordre des causes', at: 'avis', wait: 'repondre', price: () => 600, max: s => s.has.causal },
  dispo: { n: 'Paniers toujours ouverts', at: 'coupe', wait: 'fibre', price: () => 900, max: s => s.has.dispo },
  vect: { n: 'Vecteurs de versions', at: 'conflit', wait: 'conflit', price: () => 700, max: s => s.has.vect },
  crdt: { n: 'Fusion des paniers', at: 'fusion', wait: 'choisir', price: () => 800, max: s => s.has.crdt },
  tx: { n: 'Transactions', at: 'virement', wait: 'virement', price: () => 900, max: s => s.has.tx },
};

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS5.findIndex(x => x.id === id), on = (s, id) => s.step - s.c5.base === idx(id);
export const at5 = (s, id) => s.step - s.c5.base >= idx(id);
export const kinds5 = s => STEPS5[s.step - s.c5.base]?.k || STEPS5.at(-1).k;
export const sites = s => SITES.filter(k => s.c5.nodes[k]);
export const isDown = (s, k) => !ready(s.c5.nodes[k]);
export const cutOff = (s, a, b) => !!s.c5.cut && a[0] === 'r' && b[0] === 'r' && (a === s.c5.cut.k) !== (b === s.c5.cut.k);
// Le centre d'une région : le sien s'il marche, sinon le premier qui répond.
export const near = (s, i) => { const l = sites(s), own = SITES[i]; return (l.includes(own) && !isDown(s, own) ? own : l.find(k => !isDown(s, k))) || (l.includes(own) ? own : 'r0'); };
export const modeOf = (s, k) => { const m = s.c5.nodes.r1 ? s.c5.mode[k] || 'maj' : 'un'; return MODES[m]; };
const total = v => v.reduce((a, b) => a + b, 0), ge = (a, b) => a.every((x, i) => x >= b[i]), top = (a, b) => a.map((x, i) => Math.max(x, b[i]));
export const dishes = p => total(p.v);
export const newest = s => Math.max(...sites(s).map(k => s.c5.nodes[k].res.id));
export const agree = s => sites(s).filter(k => !isDown(s, k) && s.c5.nodes[k].res.id === newest(s)).length;
export const served5 = s => { const { wo, wl } = s.c5; return wo + wl < 1 ? 1 : wo / (wo + wl); };
export const bank = s => { const b = s.c5.bank, half = b.ph === 1; return !half ? [b.a, b.b] : s.has.tx ? [b.a, b.b] : b.dir > 0 ? [b.a - 20, b.b] : [b.a, b.b - 20]; };
export const name5 = id => NAMES[id % NAMES.length];

/* ---------- les messages ---------- */
const FAR = { r0r1: 1, r1r2: 1.2, r0r2: 1.5 }, dist = (a, b) => FAR[[a, b].sort().join('')] || 1;
const hop = (s, j) => { const [a, b] = j.r; if (j.slow) return j.slow; if (a[0] === 'r' && b[0] === 'r') return dist(a, b) * (j.lazy ? 2 : 1); return SITES[+(a[0] === 'c' ? a : b)[1]] === (a[0] === 'r' ? a : b) ? 0.45 : 1.1; };
const count = (s, k) => { const c = s.c5; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; };
const N = net({ st: s => s.c5, hop, qmax: () => 99, work: () => 0.01, back: s => { note(s, 'Le courant est revenu.'); heal(s); }, arrive(s, j, k, from) { if (!receive(s, j, k, from) && j.ph !== 'drop') N.end(j); return true; } });
const send = (s, k, a, b, x) => N.put(s, k, [a, b], x), others = (s, k) => sites(s).filter(x => x !== k);
const tint = op => (op.k === 'res' ? (op.w ? 'ecr' : 'lir') : op.k);
const find = (s, id) => s.c5.ops.find(o => o.id === id && o.st === 'go');

function begin(s, i, k, w) {
  const c = s.c5, at = near(s, i), op = { id: ++c.no, i, k, w, at, t0: s.t, got: 0, need: 1, st: 'go', x: null };
  c.ops.push(op); if (k === 'res') { c.hs.push({ op: op.id, i, w, a: s.t, b: null, v: null, bad: 0 }); c.proc[i].op = op.id; } send(s, tint(op), 'c' + i, at, { m: 'ask', op: op.id }); return op;
}
function receive(s, j, k, from) { // rend vrai si le rond continue de vivre (message perdu ou réponse)
  const c = s.c5, n = c.nodes[k];
  if (k[0] === 'c') { const o = c.ops.find(o => o.id === j.op); if (o) finish(s, o); N.out(s, j, '', !(o?.bad)); if (o?.bad) j.code = o.bad; return true; }
  if (!ready(n)) { const o = j.m === 'ask' && find(s, j.op); if (o) fail(s, o, 'Sans réponse'); return false; }
  if (cutOff(s, from, k)) return false;
  if (j.m === 'ask') { const o = find(s, j.op); if (o) exec(s, o, k); }
  else if (j.m === 'cop') { apply(s, k, j.x); if (j.op) send(s, 'cop', k, from, { m: 'ack', op: j.op }); }
  else if (j.m === 'pan') { mergePan(s, k, j.x); if (j.op) send(s, 'cop', k, from, { m: 'ack', op: j.op }); }
  else if (j.m === 'lis') send(s, 'cop', k, from, { m: 'val', op: j.op, x: { ...n.res } });
  else if (j.m === 'ack' || j.m === 'val') { const o = find(s, j.op); if (o) { o.got++; if (j.x && o.x && j.x.id > o.x.id) o.x = j.x; check(s, o); } }
  else if (j.m === 'syn') { if (j.x.res.id > n.res.id) n.res = { ...j.x.res }; n.car = Math.max(n.car, j.x.car); mergePan(s, k, j.x.pan); }
  else if (j.m === 'car') n.car = Math.max(n.car, j.x);
  else if (j.m === 'avi') review(s, k, j.x);
  return false;
}
// Une écriture arrive dans un centre. Sans date, la dernière arrivée gagne, même si elle est plus ancienne.
function apply(s, k, x) { const n = s.c5.nodes[k]; if (x.id > n.res.id || (on(s, 'ordre') && !s.has.horo)) n.res = { ...x }; }
function exec(s, o, k) {
  const c = s.c5, n = c.nodes[k], M = modeOf(s, o.k), duel = on(s, 'ordre') && !s.has.horo; o.got = 1;
  if (o.k === 'res' && o.w) { o.x = { id: ++c.nv }; apply(s, k, o.x); o.need = M.w; for (const b of others(s, k)) send(s, 'cop', k, b, { m: 'cop', op: o.id, x: o.x, lazy: M.w === 1 ? 1 : 0 }); }
  else if (o.k === 'res') { o.x = { ...n.res }; o.need = duel ? 1 : M.r; if (o.need > 1) for (const b of others(s, k)) send(s, 'cop', k, b, { m: 'lis', op: o.id }); }
  else if (o.k === 'car') { o.need = s.has.prim ? 1 : 2; if (o.need > 1) for (const b of others(s, k)) send(s, 'cop', k, b, { m: 'lis', op: o.id }); }
  else if (o.k === 'pan') { n.pan.v[+k[1]]++; o.need = M.w; for (const b of others(s, k)) send(s, 'cop', k, b, { m: 'pan', op: o.id, x: snap(n.pan), lazy: M.w === 1 ? 1 : 0 }); }
  else if (o.k === 'vir' && o.w) { c.bank.ph = 1; c.bank.t = 2.2; }
  else if (o.k === 'vir') { const [a, b] = bank(s); if (a + b !== 120) o.bad = 'Faux total'; }
  check(s, o);
}
function check(s, o) { if (o.got >= o.need) { o.st = 'rep'; send(s, tint(o), o.at, 'c' + o.i, { m: 'rep', op: o.id }); } }
const free = (s, o) => { const p = s.c5.proc[o.i]; o.st = 'fin'; if (p.op === o.id) { p.op = 0; p.t = 0.4 + 0.7 * rnd(s); } };
function finish(s, o) {
  const c = s.c5, h = c.hs.find(h => h.op === o.id), d = s.t - o.t0, r = c.rush?.on ? c.rush : null; free(s, o); if (r) r.n++;
  if (o.k === 'res') { const k = o.w ? 'w' : 'r'; c.lat[k] += (d - c.lat[k]) * (c.lat[k] ? 0.2 : 1); }
  if (o.k === 'res' && o.w) { c.wr.push({ id: o.x.id, t: s.t }); if (c.wr.length > 24) c.wr.shift(); }
  // Périmé : une écriture plus récente était déjà terminée avant que cette lecture commence.
  if (o.k === 'res' && !o.w && c.wr.some(w => w.id > o.x.id && w.t < o.t0)) { o.bad = 'Périmé'; count(s, 'vieux'); if (r) r.err++; s.rep = Math.max(1, s.rep - 0.01); cost(s, 'rem', 3 * K[5]); }
  if (o.k === 'car') { c.lat.c = d; if (d > 2) { o.bad = 'Trop lent'; count(s, 'lent'); } } if (o.bad === 'Faux total') count(s, 'vir');
  if (h) { h.b = s.t; h.v = o.x.id; h.bad = o.bad ? 1 : 0; }
  if (o.bad) { c.wl++; c.sl++; } else { c.ok++; c.wo++; s.money += GAIN[o.k]; s.fin.rsv = (s.fin.rsv || 0) + GAIN[o.k]; }
}
function fail(s, o, code) {
  const c = s.c5, h = c.hs.find(h => h.op === o.id); free(s, o); c.lost++; c.wl++; c.sl++; s.rep = Math.max(1, s.rep - 0.006); if (c.rush?.on) { c.rush.n++; c.rush.lost++; }
  count(s, { 'Sans réponse': 'noir', Bloquée: 'bloque', Refusée: 'refus' }[code]); if (h) { h.b = s.t; h.bad = 1; h.code = code; }
  send(s, tint(o), o.at, 'c' + o.i, { ph: 'drop', p: 0.97, t: 0, code });
}
// Quand un centre ou une fibre revient, les centres s'échangent ce qu'ils ont manqué.
const snap = p => ({ e: p.e, v: [...p.v] }), state = n => ({ res: { ...n.res }, car: n.car, pan: snap(n.pan) });
function heal(s) { for (const a of sites(s)) for (const b of others(s, a)) if (!isDown(s, a) && !isDown(s, b)) send(s, 'cop', a, b, { m: 'syn', x: state(s.c5.nodes[a]) }); }

/* ---------- les paniers : un compteur de plats par centre ---------- */
function mergePan(s, k, q) {
  const n = s.c5.nodes[k], p = n.pan; if (q.e < p.e) return; if (q.e > p.e) { n.pan = snap(q); return; }
  if (ge(q.v, p.v)) { p.v = [...q.v]; if (p.alt && ge(p.v, p.alt)) p.alt = null; return; } if (ge(p.v, q.v)) return;
  if (s.has.crdt || !at5(s, 'conflit')) { p.v = top(p.v, q.v); p.alt = null; }
  else if (s.has.vect) { if (!p.alt) count(s, 'conf'); p.alt = [...q.v]; }
  else { const gone = total(top(p.v, q.v)) - total(q.v); p.v = [...q.v]; count(s, 'plat'); s.c5.gone = (s.c5.gone || 0) + gone; }
}
function checkout(s) { // la famille commande : on repart avec un panier vide
  const l = sites(s).map(k => s.c5.nodes[k]), P = l.map(n => n.pan), same = P.every(p => p.e === P[0].e && !p.alt && ge(p.v, P[0].v) && ge(P[0].v, p.v)), most = Math.max(...P.map(p => total(p.v)));
  if ((same && most >= 9) || most >= 18) { const e = Math.max(...P.map(p => p.e)) + 1; for (const n of l) n.pan = { e, v: [0, 0, 0], alt: null }; }
}

/* ---------- les avis : une question, puis sa réponse ---------- */
function review(s, k, x) {
  const c = s.c5, n = c.nodes[k]; if (n.avi.n < x.n) n.avi = { n: x.n, q: 0, a: 0, w: 0 }; else if (n.avi.n > x.n) return;
  if (x.q) { n.avi.q = 1; if (n.avi.w) { n.avi.w = 0; n.avi.a = 1; } if (k === 'r0') { send(s, 'avi', 'r0', 'r1', { m: 'avi', x }); send(s, 'avi', 'r0', 'r2', { m: 'avi', x, slow: 5.2 }); } if (k === 'r1') c.av.a = 0.7; return; }
  if (!n.avi.q) { if (s.has.causal) n.avi.w = 1; else { n.avi.a = 1; count(s, 'avis'); c.wl++; } } else { n.avi.a = 1; s.money += GAIN.avi; }
  if (k === 'r1') for (const b of ['r0', 'r2']) send(s, 'avi', 'r1', b, { m: 'avi', x });
}

/* ---------- ateliers ---------- */
// Un historique : « l » la ligne du client, de « a » à « b », « w » écrit la valeur ou « r » la lit. Avant tout, la valeur est v0.
export const LIN = [
  { q: 'Peux-tu placer les points ?', v0: 'Sam', n: ['Client 1', 'Client 2'], o: [{ l: 0, a: 1, b: 6, w: 'Léa' }, { l: 1, a: 2, b: 4.5, r: 'Sam' }, { l: 1, a: 7, b: 9, r: 'Léa' }], ok: true, yes: 'La première lecture se place juste avant l’écriture. Tout s’explique : cet historique est linéarisable.' },
  { q: 'Et celui-ci ?', v0: 'Sam', n: ['Client 1', 'Client 2'], o: [{ l: 0, a: 1, b: 4, w: 'Léa' }, { l: 1, a: 5.5, b: 8, r: 'Sam' }], ok: false, yes: 'L’écriture était finie avant le début de la lecture. Aucun point ne peut expliquer « Sam » : c’est exactement ce que tu viens de vivre.' },
  { q: 'Un dernier, avec trois clients', v0: 'Sam', n: ['Client 1', 'Client 2', 'Client 3'], o: [{ l: 0, a: 0.5, b: 9.5, w: 'Léa' }, { l: 1, a: 1.5, b: 4, r: 'Léa' }, { l: 2, a: 5.5, b: 8, r: 'Sam' }], ok: false, yes: 'Le client 2 a déjà lu « Léa ». Le client 3 lit ensuite « Sam » : la donnée est revenue en arrière. C’est interdit.' },
];
// Les points expliquent-ils toutes les lectures ? Rend -1 si oui, sinon le numéro de la lecture en faute.
export function checkPoints(h, pts) { let v = h.v0; for (const i of h.o.map((_, i) => i).sort((a, b) => pts[a] - pts[b])) { const o = h.o[i]; if (o.w) v = o.w; else if (o.r !== v) return i; } return -1; }
const ANS = ['Linéarisable', 'Séquentiel seulement', 'Ni l’un ni l’autre'];
export const SEQ = [
  { q: 'Que vaut cet historique ?', a: ANS, ok: 1, fig: { v0: '', n: ['Client 1', 'Client 2'], o: [{ l: 0, a: 0.4, b: 2.4, w: 'Sam' }, { l: 0, a: 3, b: 5, w: 'Léa' }, { l: 1, a: 5.6, b: 7.4, r: 'Sam' }, { l: 1, a: 7.9, b: 9.7, r: 'Léa' }] }, yes: 'La lecture « Sam » arrive trop tard pour être linéarisable. Mais le client 2 voit bien Sam puis Léa, dans le bon ordre, avec du retard.', no: 'Regarde deux choses. La lecture « Sam » commence-t-elle après la fin de l’écriture « Léa » ? Et l’ordre Sam puis Léa est-il respecté ?' },
  { q: 'Et celui-ci ?', a: ANS, ok: 2, fig: { v0: '', n: ['Client 1', 'Client 2', 'Client 3', 'Client 4'], o: [{ l: 0, a: 0.4, b: 3, w: 'Sam' }, { l: 1, a: 0.4, b: 3, w: 'Léa' }, { l: 2, a: 3.6, b: 5.8, r: 'Sam' }, { l: 2, a: 6.6, b: 8.8, r: 'Léa' }, { l: 3, a: 3.6, b: 5.8, r: 'Léa' }, { l: 3, a: 6.6, b: 8.8, r: 'Sam' }] }, yes: 'Les clients 3 et 4 voient les écritures dans deux ordres différents. Il n’existe pas un ordre unique qui marche pour tout le monde.', no: 'Compare les clients 3 et 4 : voient-ils Sam et Léa dans le même ordre ?' },
  { q: 'Et le dernier ?', a: ANS, ok: 0, fig: { v0: '', n: ['Client 1', 'Client 2'], o: [{ l: 0, a: 0.4, b: 2.4, w: 'Sam' }, { l: 0, a: 3.4, b: 8, w: 'Léa' }, { l: 1, a: 3.9, b: 5.6, r: 'Sam' }, { l: 1, a: 6.2, b: 9, r: 'Léa' }] }, yes: 'La lecture « Sam » a lieu pendant l’écriture de Léa : elle peut se placer juste avant. Chaque point tombe dans son rectangle.', no: 'L’écriture « Léa » dure longtemps. Son point peut se placer entre les deux lectures.' },
];
export const COPIES = [1, 2, 3];
export function checkQuorum({ w, r }) {
  if (w === 3 && r === 3) return { ok: false, why: 'Toujours juste, mais si un seul centre tombe, plus rien ne marche.' };
  if (w === 3) return { ok: false, why: 'C’est ce que tu fais déjà. Un centre en panne, et plus personne ne peut réserver.' };
  if (r === 3) return { ok: false, why: 'Les réservations passent, mais si un centre tombe, plus aucun contrôleur ne peut lire.' };
  if (w + r <= 3) return { ok: false, why: 'La lecture peut tomber sur des centres qui n’ont pas encore la dernière écriture. Elle rendrait une vieille réponse.' };
  return { ok: true, why: 'Deux centres sur trois pour écrire, deux sur trois pour lire : il y en a forcément un en commun. Et un centre peut tomber.' };
}
const CP = 'Refuser', AP = 'Répondre quand même', CH = [[CP, 'attendre la réparation'], [AP, 'au risque de se tromper']];
export const CAP = [
  { q: 'Réserver un taxi', a: CH, ok: 0, yes: 'Réserver deux fois la même place coûte cher. Mieux vaut dire « réessaie dans une minute ».', no: 'Si les deux côtés répondent, deux clients auront le même taxi.' },
  { q: 'Ajouter un plat au panier', a: CH, ok: 1, yes: 'Un panier un peu faux se corrige avant de payer. Un panier qui refuse, c’est une vente perdue.', no: 'Est-ce si grave si le panier a un petit défaut ? Le client le revoit avant de payer.' },
  { q: 'Virer de l’argent à un autre voyageur', a: CH, ok: 0, yes: 'On ne prend pas de risque avec l’argent : le même euro pourrait être dépensé deux fois.', no: 'Des deux côtés de la coupure, on pourrait dépenser le même argent.' },
  { q: 'Afficher la carte des taxis', a: CH, ok: 1, yes: 'Une position vieille d’une minute vaut mieux qu’un écran vide.', no: 'Une carte un peu ancienne est encore utile. Un message d’erreur, non.' },
];
const V = ['Le panier A remplace B', 'Le panier B remplace A', 'Conflit : aucun n’a tout vu'];
export const VEC = [
  { q: 'Quel panier garder ?', vec: [[2, 0, 0], [3, 1, 0]], a: V, ok: 1, yes: 'Chaque compteur de B est au moins aussi grand que celui de A. B a déjà vu tout ce que A a vu.', no: 'Compare les compteurs un par un. L’un des deux paniers est-il partout plus grand ou égal ?' },
  { q: 'Et ici ?', vec: [[2, 1, 0], [2, 0, 1]], a: V, ok: 2, yes: 'A a vu une écriture de la Plage que B ignore, et B en a vu une de la Montagne que A ignore. Personne n’a tort.', no: 'A est plus grand pour la Plage, B est plus grand pour la Montagne. Aucun ne contient l’autre.' },
  { q: 'Et pour finir ?', vec: [[1, 3, 2], [1, 2, 2]], a: V, ok: 0, yes: 'Les compteurs de A sont tous plus grands ou égaux. B n’apporte rien de nouveau.', no: 'Regarde bien les trois compteurs : lequel des deux paniers est plus petit ou égal partout ?' },
];

/* ---------- actions ---------- */
const site = () => mk(1, { res: { id: 1 }, car: 0, pan: { e: 0, v: [0, 0, 0], alt: null }, avi: { n: 0, q: 0, a: 0, w: 0 } });
export function start5(s) {
  if (s.c5 || s.ch !== 4) return false; s.ch = 5;
  s.c5 = { base: s.step + 1, nodes: { r0: site() }, jobs: [], ops: [], no: 0, nv: 1, proc: [0.3, 0.9, 1.5].map(t => ({ t, op: 0 })), pt: [1, 2, 3], hs: [], wr: [], cnt: {}, c0: {}, err: null, lat: { w: 0, r: 0, c: 0 }, mode: { res: 'un', pan: 'maj' }, cut: null, t2: 0, ok: 0, lost: 0, sl: 0, wo: 0, wl: 0, bank: { a: 100, b: 20, ph: 0, t: 0, dir: 1 }, av: { n: 0, t: 1, a: 0 }, du: 1, ct: 0, rush: null };
  card(s, 'centres'); return true;
}
export function buy5(s, k) {
  const c = s.c5; s.has[k] = 1; c.t2 = 0; c.sl = 0;
  if (k === 'geo') { const n = c.nodes.r0; for (const x of ['r1', 'r2']) c.nodes[x] = { ...site(), res: { ...n.res } }; n.down = 0; }
  if (k === 'tous') c.mode.res = 'tous'; if (k === 'quorum') c.mode.res = 'maj'; if (['tous', 'quorum', 'horo'].includes(k)) for (const x of sites(s)) c.nodes[x].res = { id: newest(s) }; if (k === 'dispo') c.mode.pan = 'un';
  if (k === 'crdt') for (const x of sites(s)) { const p = c.nodes[x].pan; if (p.alt) p.v = top(p.v, p.alt); p.alt = null; } if (k === 'crdt') heal(s);
  card(s, k + '5'); return true;
}
export const canMode = s => !!s.c5 && on(s, 'tempete') && !s.c5.rush?.on;
export function setMode(s, k, m) { if (!canMode(s) || !MODES[m] || !['res', 'pan'].includes(k)) return false; s.c5.mode[k] = m; return true; }
export function startStorm(s) { const c = s.c5; if (!canMode(s)) return false; c.rush = { on: true, t: 0, n: 0, lost: 0, err: 0, tries: (c.rush?.tries || 0) + 1 }; c.cut = null; for (const k of sites(s)) c.nodes[k].down = 0; return true; }
const blackout = (s, k, d) => { s.c5.nodes[k].down = d; note(s, `Coupure de courant : ${SITE[k]}.`); };
const cutLink = (s, k, d) => { s.c5.cut = { k, t: d }; note(s, `La fibre de « ${SITE[k]} » est coupée.`); };

/* ---------- le temps qui passe ---------- */
export function tick5(s, dt) {
  const c = s.c5, T = s.t - (s.stepT || 0), K = kinds5(s), r = c.rush?.on ? c.rush : null, full = !!c.nodes.r1; c.t2 += dt;
  if (c.cut && (c.cut.t -= dt) <= 0) { c.cut = null; note(s, 'La fibre est réparée.'); heal(s); }
  for (const j of c.jobs) if (j.ph === 'mv' && j.p > 0.45 && j.p < 0.75 && cutOff(s, ...j.r)) N.out(s, j, ''); // le message n'arrivera jamais
  N.tick(s, dt);
  // Trop d'attente : on abandonne.
  for (const o of c.ops) if (o.st === 'go') { const d = s.t - o.t0; if (isDown(s, o.at) && d > 1) fail(s, o, 'Sans réponse'); else if (o.need === 3 && d > 5.5) fail(s, o, 'Bloquée'); else if (o.need === 2 && d > (c.cut || sites(s).some(k => isDown(s, k)) ? 3.6 : 6)) fail(s, o, 'Refusée'); }
  c.ops = c.ops.filter(o => o.st !== 'fin');
  // Chaque région enchaîne les demandes sur le taxi 7 : une à la fois, comme les « processus » du cours.
  if (on(s, 'ordre')) { if ((c.du -= dt) <= 0) { c.du = 8; if (!c.proc[0].op && !c.proc[1].op) for (const i of [0, 1]) begin(s, i, 'res', 1); c.dr = 4; } if (c.dr > 0 && (c.dr -= dt) <= 0) for (const i of [0, 1, 2]) if (!c.proc[i].op) begin(s, i, 'res', 0); }
  else c.proc.forEach((p, i) => { if (!p.op && (p.t -= dt) <= 0) begin(s, i, 'res', rnd(s) < (K.length > 1 ? 0.35 : 0.45) ? 1 : 0); });
  for (const [k, gap] of [['car', 2.6], ['pan', 2.8]]) if (K.includes(k)) c.pt.forEach((t, i) => { if ((c.pt[i] -= dt) <= 0) { c.pt[i] = gap * (0.7 + 0.6 * rnd(s)); begin(s, i, k, k === 'pan' ? 1 : 0); } });
  if (full && at5(s, 'loin') && !isDown(s, 'r0') && K.includes('car') && (c.ct -= dt) <= 0) { c.ct = 2.5; c.nodes.r0.car++; for (const b of ['r1', 'r2']) send(s, 'cop', 'r0', b, { m: 'car', x: c.nodes.r0.car, lazy: 1 }); }
  if (K.includes('avi')) { const v = c.av; if ((v.t -= dt) <= 0) { v.t = 8; v.n++; send(s, 'avi', 'c0', 'r0', { m: 'avi', x: { n: v.n, q: 1 } }); } if (v.a > 0 && (v.a -= dt) <= 0) send(s, 'avi', 'c1', 'r1', { m: 'avi', x: { n: v.n, a: 1 } }); }
  if (K.includes('vir')) { const b = c.bank; if (b.ph === 1 && (b.t -= dt) <= 0) { b.ph = 0; if (b.dir > 0) { b.a -= 20; b.b += 20; } else { b.a += 20; b.b -= 20; } if (b.a <= 20 || b.b <= 20) b.dir = b.a <= 20 ? -1 : 1; } c.pt.forEach((t, i) => { if ((c.pt[i] -= dt) <= 0) { c.pt[i] = i ? 2.2 : 5; if (i || b.ph === 0) begin(s, i, 'vir', i ? 0 : 1); } }); }
  if (K.includes('pan')) checkout(s);
  const e = Math.exp(-dt / 25); c.wo *= e; c.wl *= e; c.hs = c.hs.filter(h => h.b == null || h.b > s.t - 18); cost(s, 'ctr', sites(s).length * RENT * dt / 60);
  story(s, T); if (r) storm(s, r, dt);
}
function storm(s, r, dt) {
  const c = s.c5, t0 = r.t; r.t += dt; const now = t => t0 < t && r.t >= t;
  if (now(5)) cutLink(s, 'r2', 16); if (now(28)) blackout(s, 'r0', 14); if (now(45)) cutLink(s, 'r1', 16); if (now(66)) blackout(s, 'r2', 11);
  if (r.t < STORM_TIME) return; r.on = false; r.rate = r.lost / Math.max(1, r.n) * 100; r.won = r.err <= ERR_MAX && r.rate <= LOSS_MAX;
  if (!r.won) { const k = r.err > ERR_MAX ? 'tempetefausse' : 'tempeteperdue'; delete s.seen[k]; card(s, k); }
}
function story(s, T) {
  const c = s.c5, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), every = (a, p) => T > a && (c.ev == null || T - c.ev >= p) && ((c.ev = T), true), once = (k, t) => s.has[k] && c.t2 >= t && c.did !== k && ((c.did = k), true);
  if (on(s, 'seul')) { if (!s.has.geo && every(5, 40)) blackout(s, 'r0', 11); if (had('noir') >= 4 || T > 25) card(s, 'noir'); if (once('geo', 1.5)) blackout(s, 'r0', 7); }
  if (on(s, 'perime') && !s.has.tous && (had('vieux') >= 3 || T > 35)) card(s, 'perime');
  if (on(s, 'bloque')) { if (!s.has.quorum && every(4, 45)) blackout(s, 'r2', 24); if (had('bloque') >= 3 || T > 26) card(s, 'bloque'); if (once('quorum', 1.5)) { c.nodes.r2.down = 0; blackout(s, 'r1', 9); } }
  if (on(s, 'ordre') && (had('vieux') >= 2 || T > 26)) card(s, 'desaccord');
  if (on(s, 'loin') && (had('lent') >= 4 || T > 18)) card(s, 'tropsur');
  if (on(s, 'avis') && (had('avis') >= 1 || T > 24)) card(s, 'repondre');
  if (on(s, 'coupe')) { if (s.has.dispo) { if (c.t2 < 9 && !c.cut) cutLink(s, 'r2', 9 - c.t2); else if (c.cut) c.cut.t = Math.max(0.1, 9.5 - c.t2); } else if (every(4, 50)) cutLink(s, 'r2', 34); if (had('refus') >= 4 || T > 24) card(s, 'fibre'); }
  if (on(s, 'conflit')) { if (!s.has.vect && every(1, 16)) cutLink(s, 'r2', 7); if (had('plat') >= 1 || T > 30) card(s, 'conflit'); if (once('vect', 1)) cutLink(s, 'r2', 7); }
  if (on(s, 'fusion')) { if (!s.has.crdt && every(1, 16)) cutLink(s, 'r2', 5); if (T > 9) card(s, 'choisir'); if (once('crdt', 1.5)) cutLink(s, 'r2', 6); }
  if (on(s, 'virement') && (had('vir') >= 2 || T > 22)) card(s, 'virement');
}
export function enter5(s, id) {
  const c = s.c5; c.sl = 0; c.c0 = { ...c.cnt }; c.ev = null; c.did = null; c.pt = [0.6, 1.5, 2.4]; if (!STEPS5.some(x => x.id === id)) return;
  if (id === 'coupe') for (const k of sites(s)) c.nodes[k].pan = { e: 1, v: [0, 0, 0], alt: null };
  if (id === 'tempete') { c.mode = { res: 'tous', pan: 'tous' }; card(s, 'tempete'); } if (id === 'fin5') { c.mode = { res: 'maj', pan: 'un' }; card(s, 'fin5'); }
}
