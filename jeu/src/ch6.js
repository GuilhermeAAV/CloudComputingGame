// Chapitre 6 : une équipe de machines. Un chef distribue les demandes à des ouvriers, et un tableau commun (ZooKeeper) les met d'accord.
// Tout l'état tient dans s.c6 (JSON). « b » : ce qui est écrit sur le tableau.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';

export const NIGHT_TIME = 80, FLAP_MAX = 4, LATE_MAX = 10, CHEFS = ['ca', 'cb'], WHO = { ca: 'Chef A', cb: 'Chef B', w0: 'Ouvrier 1', w1: 'Ouvrier 2', w2: 'Ouvrier 3', w3: 'Ouvrier 4', eq: 'Équipe de nuit' };
const PAY = 4 * K[6], TOO_LATE = 9, RENT6 = { chef: 20 * K[6], srv: 15 * K[6] };
// Combien d'écritures par seconde le tableau accepte, selon le nombre de serveurs. Mêmes proportions que dans la mesure du cours.
export const SRV = [1, 3, 5, 9], WRITES = { 1: 2.4, 3: 2.1, 5: 1.8, 9: 1.2 }, PATIENCE = [1, 4, 20];
export const STEPS6 = [
  { id: 'sanschef', k: ['dem'], done: s => s.has.second && s.c6.t2 > 13 },
  { id: 'deuxchefs', k: ['dem'], done: s => s.has.zk && s.c6.t2 > 10 },
  { id: 'nomreste', k: ['dem', 'sig'], done: s => s.has.ephem && s.c6.t2 > 12 },
  { id: 'absents', k: ['dem', 'sig'], done: s => s.has.membres && s.c6.t2 > 14 },
  { id: 'sonder', k: ['dem', 'lis', 'sig'], done: s => s.has.watch && s.c6.t2 > 13 },
  { id: 'tabseul', k: ['dem', 'sig'], done: s => s.has.ensemble && s.c6.t2 > 17 },
  { id: 'comptes', k: ['dem', 'cpt'], done: s => s.has.verrou && s.c6.t2 > 11 },
  { id: 'troupeau', k: ['dem', 'cpt'], done: s => s.has.filev && s.c6.t2 > 14 },
  { id: 'prix6', k: ['dem', 'cfg'], done: s => s.has.pret && s.c6.t2 > 14 },
  { id: 'pannes', k: ['dem', 'not', 'sig'], done: s => s.c6.rush?.won },
  { id: 'fin6', k: ['dem', 'sig'], done: s => s.ch === 7 },
];
export const ITEMS6 = {
  second: { n: 'Un chef de secours', at: 'sanschef', wait: 'plusdechef', price: () => 600, max: s => s.has.second },
  zk: { n: 'Un tableau commun', at: 'deuxchefs', wait: 'doublon', price: () => 800, max: s => s.has.zk },
  ephem: { n: 'Notes qui s’effacent', at: 'nomreste', wait: 'fantome', price: () => 600, max: s => s.has.ephem },
  membres: { n: 'Liste des présents', at: 'absents', wait: 'absent', price: () => 600, max: s => s.has.membres },
  watch: { n: 'Prévenir au changement', at: 'sonder', wait: 'sonde', price: () => 700, max: s => s.has.watch },
  ensemble: { n: 'Trois serveurs pour le tableau', at: 'tabseul', wait: 'tabmort', price: () => 900, max: s => s.has.ensemble },
  verrou: { n: 'Un verrou', at: 'comptes', wait: 'melange', price: () => 700, max: s => s.has.verrou },
  filev: { n: 'File numérotée', at: 'troupeau', wait: 'troupe', price: () => 800, max: s => s.has.filev },
  pret: { n: 'La note « prêt »', at: 'prix6', wait: 'moitie', price: () => 700, max: s => s.has.pret },
};

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS6.findIndex(x => x.id === id), on = (s, id) => s.step - s.c6.base === idx(id);
export const at6 = (s, id) => s.step - s.c6.base >= idx(id);
export const kinds6 = s => STEPS6[s.step - s.c6.base]?.k || STEPS6.at(-1).k;
export const workers = s => ['w0', 'w1', 'w2', 'w3'].filter(k => s.c6.nodes[k]);
export const up6 = (s, k) => ready(s.c6.nodes[k]);
export const leaders = s => CHEFS.filter(k => s.c6.me[k] && up6(s, k));
export const alive6 = s => s.c6.b.dn.filter(x => x <= 0).length;
export const majority = n => Math.floor(n / 2) + 1;
export const boardUp = s => !!s.c6.nodes.zk && alive6(s) >= majority(s.c6.b.dn.length) && !(s.c6.b.el > 0);
export const served6 = s => { const { wo, wl } = s.c6; return wo + wl < 1 ? 1 : wo / (wo + wl); };
export const known6 = s => (s.has.membres ? s.c6.known : ['w0', 'w1', 'w2']);
export const nameOf = w => (w?.startsWith('eq') ? `Nuit ${w.slice(2)}` : WHO[w] || '');
export const priceOk = s => s.c6.cfg.p.every(x => x === s.c6.cfg.p[0]);
const nodeOf = w => (w.startsWith('eq') ? 'eq' : w), alone = s => on(s, 'sonder') && !s.has.watch;

/* ---------- les messages ---------- */
const N = net({ st: s => s.c6, hop: (s, j) => j.d || 0.8, qmax: k => (k === 'zk' ? 16 : 60), lost: (s, j, code) => { if (code !== 'Plein') return; if (j.m === 'not') lose(s, j.o, 'Trop tard', 'tard'); else count(s, 'plein'); },
  back: (s, k) => { note(s, `${WHO[k]} est de retour.`); if (s.c6.nodes.zk) s.c6.b.seen[k] = s.t; },
  work: (s, j, k) => (k === 'zk' ? (j.m === 'lis' || j.m === 'lcf' ? 0.16 / Math.max(1, alive6(s)) : j.m === 'not' ? 1 / (WRITES[s.c6.b.dn.length] || 2) : 0.08) : k[0] === 'c' ? 0.22 + (alone(s) ? Math.min(1.5, s.c6.nodes.zk.q.length * 0.12) : 0) : 1.2),
  arrive, served });
const send = (s, k, a, b, x) => N.put(s, k, [a, b], x), count = (s, k) => { const c = s.c6; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; };
const again = (s, o) => { s.c6.att.unshift(o); }; // la demande retourne chez le client, qui insiste
function lose(s, o, code, k, a = 'cli', b = 'ca') {
  const c = s.c6; c.lost++; c.wl++; s.rep = Math.max(1, s.rep - 0.006); if (c.rush?.on) { c.rush.lost++; c.rush.n++; } count(s, k); send(s, 'dem', a, b, { ph: 'drop', p: 0.04, t: 0, code });
}
function win(s) { const c = s.c6; c.ok++; c.wo++; if (c.rush?.on) c.rush.n++; s.money += PAY; s.fin.equ = (s.fin.equ || 0) + PAY; }

function arrive(s, j, k, from) { // rend vrai si le message est réglé tout de suite
  const c = s.c6, b = c.b, ok = up6(s, k);
  if (k === 'cpt') { c.bill.push({ w: j.who, t: s.has.verrou ? 0.5 : 0.9, bad: 0 }); if (c.bill.length > 1) for (const x of c.bill) x.bad = 1; N.end(j); return true; }
  if (k === 'zk') {
    if (!boardUp(s)) { if (j.m === 'not') again(s, j.o); N.out(s, j, j.m === 'sig' ? '' : 'Sans réponse'); return true; }
    if (j.m === 'sig') { N.end(j); return true; }
    if (j.m === 'cre') { if (b.chef == null) { b.chef = from; b.seen[from] = s.t; c.flap++; if (c.rush?.on) c.rush.flap++; note(s, `${WHO[from]} écrit son nom sur le tableau.`); tell(s, 'chef', from); N.end(j); } else if (b.chef !== from) { N.out(s, j, 'Déjà pris'); } else N.end(j); return true; }
    return false;
  }
  if (!ok) { // une machine éteinte ne répond pas
    if (j.m === 'dem') { if (!j.probe) again(s, j.o); N.out(s, j, 'Sans réponse'); }
    else if (j.m === 'tra') { N.out(s, j, 'Sans réponse'); if (s.has.membres) again(s, j.o); else { c.lost++; c.wl++; count(s, 'perdu'); s.rep = Math.max(1, s.rep - 0.006); } }
    else N.end(j); return true;
  }
  if (j.m === 'dem') { if (j.probe || !c.me[k]) { if (!j.probe) again(s, j.o); N.end(j); return true; } return false; }
  if (j.m === 'tra') return false;
  if (j.m === 'lst') { c.known = [...b.ouv]; send(s, 'lis', k, 'zk', { m: 'lis', re2: 1 }); } // une surveillance ne sert qu'une fois : on relit et on la repose
  else if (j.m === 'go') send(s, 'cpt', k, 'cpt', { m: 'ecr', who: j.who, d: 0.5 });
  else if (j.m === 'reveil') send(s, 'ver', k, 'zk', { m: 'ver', who: j.who, d: 0.45 + 0.35 * rnd(s) });
  else if (j.m === 'rcf' && j.bad) { N.out(s, j, 'Mauvais prix'); c.wl++; count(s, 'prix'); return true; }
  N.end(j); return true;
}
function served(s, j, k) {
  const c = s.c6, b = c.b;
  if (k === 'zk') {
    if (j.m === 'lis' && j.r[0] === b.chef) c.known = [...b.ouv];
    if (j.m === 'ver') ask(s, j.who); if (j.m === 'lib') free(s, j.who);
    if (j.m === 'not') { const late = s.t - j.o.t > 12; if (late) lose(s, j.o, 'Trop tard', 'tard', j.r[0], 'zk'); else win(s); }
    if (j.m === 'part') c.cfg.p[j.i2] = j.v; if (j.m === 'off') b.ready = 0;
    if (j.m === 'on') { b.ready = 1; c.cfg.p = c.cfg.p.map(() => c.cfg.v); for (const w of c.wr) send(s, 'ave', 'zk', w, { m: 'rcf' }); c.wr = []; }
    if (j.m === 'lcf') { if (s.has.pret && !b.ready) { if (!c.wr.includes(j.r[0])) c.wr.push(j.r[0]); } else send(s, 'cfg', 'zk', j.r[0], { m: 'rcf', bad: priceOk(s) ? 0 : 1 }); }
    N.end(j); return true;
  }
  if (j.m === 'dem') { const l = known6(s); if (!l.length) { again(s, j.o); N.end(j); return true; } const w = l[c.rr++ % l.length]; send(s, 'dem', k, w, { m: 'tra', o: j.o }); N.end(j); return true; }
  if (j.m === 'tra') { // l'ouvrier a fini
    if (c.did.includes(j.o.id)) { count(s, 'double'); c.wl++; cost(s, 'rem', 5 * K[6]); N.out(s, j, 'En double'); return true; }
    c.did.push(j.o.id); if (c.did.length > 40) c.did.shift(); if (c.rush?.on) { send(s, 'not', k, 'zk', { m: 'not', o: j.o }); N.end(j); } else { win(s); N.out(s, j, '', true); } return true;
  }
  N.end(j); return true;
}
// Le tableau prévient ceux qui surveillent.
function tell(s, what, by) {
  if (!s.has.watch) return; const c = s.c6, b = c.b;
  if (what === 'ouv' && b.chef && up6(s, b.chef)) send(s, 'ave', 'zk', b.chef, { m: 'lst' });
  if (what === 'chef') { c.known = [...b.ouv]; for (const k of CHEFS) if (k !== by && up6(s, k)) send(s, 'ave', 'zk', k, { m: 'x' }); }
}

/* ---------- le verrou des comptes ---------- */
// b.lock : { h: qui le tient, q: ceux qui attendent, n: le dernier numéro donné }
function ask(s, w) { const L = s.c6.b.lock; if (!s.c6.want[w] || L.h?.w === w) return; if (!L.h) { L.h = { w, n: ++L.n }; L.q = L.q.filter(x => x.w !== w); grant(s, w); } else if (!L.q.some(x => x.w === w)) L.q.push({ w, n: ++L.n }); else if (!s.has.filev) count(s, 'vain'); }
const grant = (s, w) => { s.c6.b.lock.t = s.t; send(s, 'ave', 'zk', nodeOf(w), { m: 'go', who: w, d: 0.5 }); };
function free(s, w) {
  const c = s.c6, L = c.b.lock; delete c.want[w]; L.q = L.q.filter(x => x.w !== w); if (L.h?.w !== w) return; L.h = null; if (!L.q.length) return;
  if (s.has.filev) { L.h = L.q.shift(); grant(s, L.h.w); } else for (const x of L.q) send(s, 'ave', 'zk', nodeOf(x.w), { m: 'reveil', who: x.w, d: 0.5 });
}
function wish(s, w) { // un ouvrier veut écrire dans les comptes
  const c = s.c6; if (c.want[w] || !up6(s, nodeOf(w))) return; if (!s.has.verrou) { send(s, 'cpt', nodeOf(w), 'cpt', { m: 'ecr', who: w, d: 0.7 + 0.3 * rnd(s) }); return; }
  c.want[w] = s.t; send(s, 'ver', nodeOf(w), 'zk', { m: 'ver', who: w, d: 0.5 });
}

/* ---------- ateliers ---------- */
export const WATCHQ = [
  { q: 'Une note surveillée change. Que t’envoie le tableau ?', a: [['Un avertissement', 'juste « ça a changé »'], ['La nouvelle valeur', 'directement']], ok: 0, yes: 'Le tableau dit seulement que quelque chose a changé. À toi d’aller relire la note.', no: 'L’avertissement est tout petit : il ne contient pas la nouvelle valeur.' },
  { q: 'La note change une deuxième fois. Es-tu prévenu ?', a: [['Oui', 'à chaque changement'], ['Non', 'une surveillance ne sert qu’une fois']], ok: 1, yes: 'Une surveillance s’use. Pour continuer, il faut la reposer.', no: 'Pense à une sonnette à usage unique : une fois utilisée, il faut en remettre une.' },
  { q: 'Que fais-tu en recevant l’avertissement ?', a: [['Relire, puis surveiller', 'en deux demandes'], ['Relire et surveiller', 'en une seule demande']], ok: 1, yes: 'En une seule demande, aucun changement ne peut se glisser entre les deux.', no: 'Entre deux demandes séparées, la note pourrait changer sans que tu le saches.' },
];
export const ENSQ = [
  { q: 'Avec trois serveurs, combien peuvent tomber ?', a: ['Aucun', 'Un', 'Deux'], ok: 1, yes: 'Il en reste deux sur trois : c’est encore une majorité.', no: 'Pour décider, il faut plus de la moitié des serveurs. Combien peut-on en enlever ?' },
  { q: 'Et avec quatre serveurs ?', a: ['Un', 'Deux', 'Trois'], ok: 0, yes: 'La majorité de quatre, c’est trois. Le quatrième serveur coûte de l’argent sans rien apporter : on choisit donc toujours un nombre impair.', no: 'Deux sur quatre, c’est la moitié, pas plus de la moitié. Il en faut trois.' },
  { q: 'Tu veux survivre à deux pannes. Combien de serveurs ?', a: ['Trois', 'Cinq', 'Sept'], ok: 1, yes: 'Cinq moins deux, il en reste trois : la majorité. La règle : pour survivre à f pannes, il faut 2f + 1 serveurs.', no: 'Après deux pannes, il doit rester plus de la moitié du total, et on ne paie pas de serveur inutile.' },
];
export const FILEQ = [
  { q: 'L’ouvrier 04 a fini. Qui faut-il prévenir ?', file: [['04', 'écrit'], ['05', 'attend'], ['06', 'attend'], ['07', 'attend']], a: ['Tout le monde', 'Le 05 seulement', 'Le dernier arrivé'], ok: 1, yes: 'Un seul est réveillé, et c’est le premier arrivé. Les autres dorment tranquillement.', no: 'Un seul peut écrire à la fois. Réveiller les autres ne sert à rien.' },
  { q: 'Quelle note le 06 doit-il surveiller ?', file: [['04', 'écrit'], ['05', 'attend'], ['06', 'attend']], a: ['Le 04, qui écrit', 'Le 05, juste devant lui', 'Toutes'], ok: 1, yes: 'Chacun surveille seulement celui juste devant lui. Quand cette note disparaît, c’est peut-être son tour.', no: 'S’il surveille le 04, il sera réveillé en même temps que le 05. Un des deux pour rien.' },
  { q: 'Le 05 tombe en panne pendant qu’il attend. Que se passe-t-il ?', file: [['04', 'écrit'], ['05', 'en panne', 1], ['06', 'attend']], a: [['La file est bloquée', 'pour toujours'], ['Sa note s’efface', 'le 06 est prévenu']], ok: 1, yes: 'Sa note est éphémère. Le 06 est prévenu, relit la liste, voit le 04 devant lui, et se met à surveiller le 04.', no: 'Souviens-toi : ces notes s’effacent quand leur machine ne répond plus.' },
  { q: 'Et si 05 et 06 veulent seulement lire les comptes, pas écrire ?', file: [['04', 'écrit'], ['05', 'veut lire'], ['06', 'veut lire']], a: [['Ils lisent ensemble', 'après le 04'], ['L’un après l’autre', 'comme pour écrire']], ok: 0, yes: 'Lire à plusieurs ne gêne personne. Un lecteur attend seulement qu’il n’y ait plus d’écriture devant lui.', no: 'Deux personnes peuvent lire la même page en même temps. C’est écrire à deux qui pose problème.' },
];
export const READY = { SUPPR: 'Effacer la note « prêt »', PRIX: 'Changer les trois prix', PRET: 'Recréer la note « prêt »' };
export function checkReady(o) {
  const [a, b, c] = ['SUPPR', 'PRIX', 'PRET'].map(k => o.indexOf(k));
  if (a > b) return { ok: false, why: 'Tu changes les prix alors que la note « prêt » est encore là. Un ouvrier peut lire au milieu du changement.' };
  if (c < b) return { ok: false, why: 'La note « prêt » revient avant la fin du changement. Elle ment : les prix ne sont pas prêts.' };
  if (c < a) return { ok: false, why: 'Tu recrées une note que tu n’as pas encore effacée. Le tableau refuse : elle existe déjà.' };
  return { ok: true, why: 'Sans note « prêt », personne ne lit. Quand elle revient, les trois prix sont déjà bons.' };
}

/* ---------- actions ---------- */
export function start6(s) {
  if (s.c6 || s.ch !== 5) return false; s.ch = 6;
  s.c6 = { base: s.step + 1, nodes: { ca: mk(1), w0: mk(1), w1: mk(1), w2: mk(1) }, jobs: [], no: 0, nt: 1, rr: 0, att: [], did: [], ok: 0, lost: 0, wo: 0, wl: 0, cnt: {}, c0: {}, err: null, t2: 0, me: { ca: true, cb: false }, sil: 0, cut: 0, slow: null, flap: 0, tm: {}, known: ['w0', 'w1', 'w2'], want: {}, bill: [], wr: [], bt: 1, pr: 1, cfg: { v: 1, p: [1, 1, 1], i: -1, t: 3 }, pat: 4,
    b: { chef: null, seen: {}, ouv: [], dn: [0], lead: 0, el: 0, ready: 1, lock: { h: null, q: [], n: 3 } }, hs: [], rush: null };
  card(s, 'equipe'); return true;
}
export function buy6(s, k) {
  const c = s.c6; s.has[k] = 1; c.t2 = 0;
  if (k === 'second') { c.nodes.cb = mk(1); c.nodes.ca.down = 0; c.sil = 0; }
  if (k === 'zk') { c.nodes.zk = mk(1); c.cut = 0; c.me = { ca: false, cb: false }; for (const x of Object.keys(c.nodes)) c.b.seen[x] = s.t; }
  if (k === 'ephem') { const d = c.nodes[c.b.chef]; if (d?.down > 0) d.down = Math.max(d.down, 9); }
  if (k === 'watch') N.drop(s, j => j.m === 'lis');
  if (k === 'ensemble') { c.b.dn = [0, 0, 0]; c.b.lead = 0; c.b.el = 0; awake(s); }
  if (k === 'verrou') { c.bill = []; } if (k === 'filev') { N.drop(s, j => ['ver', 'reveil', 'go', 'lib', 'ecr'].includes(j.m)); c.want = {}; c.bill = []; c.b.lock = { h: null, q: [], n: 3 }; }
  if (k === 'pret') { c.cfg = { v: c.cfg.v, p: [c.cfg.v, c.cfg.v, c.cfg.v], i: -1, t: 2 }; N.drop(s, j => ['part', 'lcf'].includes(j.m)); }
  card(s, k + '6'); return true;
}
export const canTune = s => !!s.c6 && on(s, 'pannes') && !s.c6.rush?.on;
export function setSrv(s, n) { if (!canTune(s) || !SRV.includes(n)) return false; s.c6.b.dn = Array(n).fill(0); s.c6.b.lead = 0; s.c6.b.el = 0; return true; }
export function setPat(s, n) { if (!canTune(s) || !PATIENCE.includes(n)) return false; s.c6.pat = n; return true; }
export function startNight(s) {
  const c = s.c6; if (!canTune(s)) return false; for (const k in c.nodes) if (c.nodes[k].down > 0) c.nodes[k].down = 0; c.b.dn = c.b.dn.map(() => 0); c.b.el = 0; c.slow = null; awake(s);
  c.rush = { on: true, t: 0, n: 0, lost: 0, flap: 0, tries: (c.rush?.tries || 0) + 1 }; return true;
}
const awake = s => { for (const k in s.c6.nodes) s.c6.b.seen[k] = s.t; }; // le tableau revient : on ne punit personne pour son absence
function crash(s, k, d) {
  const c = s.c6, n = c.nodes[k]; if (!n) return; n.down = d; note(s, `${WHO[k]} ne répond plus.`); c.bill = c.bill.filter(x => x.w !== k); if (!c.nodes.zk && c.nodes.cb) c.me[k] = false;
  for (const j of c.jobs) if (j.ph === 'q' && j.r[j.i] === k) { if (j.m === 'dem' || s.has.membres) again(s, j.o); else lose(s, j.o, 'Perdue', 'perdu', 'ca', k); } N.drop(s, j => j.ph === 'q' && j.r[j.i] === k);
}
function fall(s, i, d) { const b = s.c6.b; b.dn[i] = d; note(s, b.dn.length > 1 ? `Un serveur du tableau tombe${i === b.lead ? ' : c’était son leader' : ''}.` : 'Le serveur du tableau tombe.'); if (i === b.lead && alive6(s) >= majority(b.dn.length)) { b.lead = b.dn.findIndex(x => x <= 0); b.el = 1.4; } }

/* ---------- le temps qui passe ---------- */
export function tick6(s, dt) {
  const c = s.c6, b = c.b, T = s.t - (s.stepT || 0), r = c.rush?.on ? c.rush : null, zk = c.nodes.zk, was = boardUp(s); c.t2 += dt; const every = (k, p) => (c.tm[k] = (c.tm[k] ?? p * rnd(s)) - dt) <= 0 && ((c.tm[k] = p), true);
  if (zk) { if (b.el > 0) b.el -= dt; b.dn.forEach((x, i) => { if (x > 0 && (b.dn[i] = Math.max(0, x - dt)) <= 0) note(s, 'Un serveur du tableau est réparé.'); }); if (b.dn[b.lead] > 0 && alive6(s) >= majority(b.dn.length)) { b.lead = b.dn.findIndex(x => x <= 0); b.el = 1; } const y = boardUp(s); if (y && !was) awake(s); zk.n = zk.up = y ? 1 : 0; }
  if (c.slow && (c.slow.t -= dt) <= 0) c.slow = null; if (c.cut > 0 && (c.cut -= dt) <= 0) { c.cut = 0; note(s, 'Les deux chefs s’entendent à nouveau.'); }
  N.tick(s, dt); lead(s, dt, every); if (zk) board(s, dt, every);
  // Les demandes arrivent, et partent chez le chef. S'il y en a deux, chacun reçoit la même.
  if ((c.nt -= dt) <= 0) { c.nt = (r ? 0.67 : 1.25) * (0.8 + 0.4 * rnd(s)); c.att.push({ id: ++c.no, t: s.t }); }
  const L = leaders(s); c.dp = (c.dp || 0) - dt; if (L.length && c.att.length && c.dp <= 0) { c.dp = 0.22; const o = c.att.shift(); for (const k of L) send(s, 'dem', 'cli', k, { m: 'dem', o }); }
  if (!L.length && c.att.length && every('probe', 1.6)) send(s, 'dem', 'cli', CHEFS.find(k => c.me[k] || c.b.chef === k) || 'ca', { m: 'dem', probe: 1 });
  for (const o of c.att.filter(o => s.t - o.t > TOO_LATE)) lose(s, o, 'Trop tard', 'tard'); c.att = c.att.filter(o => s.t - o.t <= TOO_LATE);
  books(s, dt); if (at6(s, 'prix6')) prices(s, dt, every);
  const e = Math.exp(-dt / 25); c.wo *= e; c.wl *= e; cost(s, 'zkp', ((c.nodes.cb ? 2 : 1) * RENT6.chef + (zk ? b.dn.length * RENT6.srv : 0)) * dt / 60);
  trail(s); story(s, T); if (r) night(s, r, dt);
}
function lead(s, dt, every) { // qui se croit chef ?
  const c = s.c6, b = c.b;
  if (!c.nodes.zk) { if (!c.nodes.cb) { c.me.ca = true; return; } const a = up6(s, 'ca'), ok = a && !c.cut; c.sil = ok ? 0 : c.sil + dt; c.me.ca = a; if (ok) c.me.cb = false; else if (c.sil > 2.5 && up6(s, 'cb')) { if (!c.me.cb) note(s, 'Chef B n’entend plus Chef A : il prend sa place.'); c.me.cb = true; } if (a && every('dis', 1.3)) send(s, 'sig', 'ca', 'cb', c.cut ? { m: 'sig', ph: 'drop', p: 0.5, t: 0, code: '' } : { m: 'sig' }); return; }
  const y = boardUp(s); for (const k of CHEFS) { c.me[k] = y && b.chef === k && up6(s, k); if (y && b.chef !== k && up6(s, k) && (b.chef == null || (!s.has.ephem && !up6(s, b.chef))) && every('cre' + k, b.chef == null ? 0.7 : 3)) send(s, 'cre', k, 'zk', { m: 'cre', d: 0.6 + 0.2 * rnd(s) }); }
}
function board(s, dt, every) {
  const c = s.c6, b = c.b, y = boardUp(s), all = [...CHEFS, ...(s.has.membres ? workers(s) : [])].filter(k => c.nodes[k]); if (!y) return;
  for (const k of all) if (up6(s, k) && c.slow?.k !== k) b.seen[k] = s.t;
  if (s.has.ephem) { for (const k of all) if (up6(s, k) && every('sig' + k, 3)) send(s, 'sig', k, 'zk', { m: 'sig', d: 1.1 }); if (b.chef && s.t - b.seen[b.chef] > c.pat) { note(s, `La note de ${WHO[b.chef]} s’efface.`); b.chef = null; } }
  if (s.has.membres) { for (const k of workers(s)) { const i = b.ouv.indexOf(k); if (i < 0 && up6(s, k) && every('in' + k, 0.6)) { b.ouv.push(k); b.ouv.sort(); tell(s, 'ouv'); } if (i >= 0 && s.t - b.seen[k] > c.pat) { b.ouv.splice(i, 1); note(s, `La note de ${WHO[k]} s’efface.`); tell(s, 'ouv'); } } if (every('sure', 6)) c.known = [...b.ouv]; }
  if (!s.has.watch) for (const k of alone(s) ? [...CHEFS, ...workers(s)] : CHEFS) if (up6(s, k) && every('lis' + k, alone(s) ? 0.34 : 2.4)) send(s, 'lis', k, 'zk', { m: 'lis' });
}
function books(s, dt) { // les comptes : un seul fichier, où tout le monde écrit
  const c = s.c6, L = c.b.lock; for (const x of c.bill) x.t -= dt;
  for (const x of c.bill.filter(x => x.t <= 0)) { if (x.bad) { count(s, 'melange'); c.wl++; send(s, 'cpt', nodeOf(x.w), 'cpt', { ph: 'drop', p: 0.97, t: 0, code: 'Mélangé' }); } if (s.has.verrou) send(s, 'ver', nodeOf(x.w), 'zk', { m: 'lib', who: x.w, d: 0.5 }); } c.bill = c.bill.filter(x => x.t > 0);
  // Celui qui tient le verrou, ou qui attend, est tombé : sa note s'efface.
  if (s.has.verrou && c.nodes.zk && boardUp(s)) { for (const x of [...L.q]) if (!up6(s, nodeOf(x.w)) && s.t - (c.b.seen[nodeOf(x.w)] || 0) > c.pat) { L.q = L.q.filter(q => q !== x); delete c.want[x.w]; } if (L.h && s.t - L.t > 6) free(s, L.h.w); for (const w in c.want) if (s.t - c.want[w] > 40 && L.h?.w !== w) free(s, w); if (!L.h && L.q.length && s.t - (L.t || 0) > 7) { L.t = s.t; for (const x of L.q) send(s, 'ave', 'zk', nodeOf(x.w), { m: 'reveil', who: x.w, d: 0.5 }); } }
  if (!at6(s, 'comptes') || (c.bt -= dt) > 0) return; const herd = on(s, 'troupeau'), l = workers(s).filter(k => up6(s, k));
  c.bt = on(s, 'comptes') ? 2.8 : herd ? 1.2 : 7; if (herd) for (let i = 1; i <= 6; i++) wish(s, 'eq' + i); const i = (rnd(s) * l.length) | 0; if (l.length) wish(s, l[i]); if (l.length > 1 && on(s, 'comptes')) wish(s, l[(i + 1) % l.length]);
}
function prices(s, dt, every) { // le chef change trois prix, l'un après l'autre
  const c = s.c6, f = c.cfg, k = leaders(s)[0], calm = !on(s, 'prix6'); if (k && (f.t -= dt) <= 0) {
    const seq = s.has.pret ? ['off', 0, 1, 2, 'on'] : [0, 1, 2]; if (++f.i >= seq.length) { f.i = -1; f.t = calm ? 25 : 5; } else { if (!f.i) f.v++; const x = seq[f.i]; send(s, 'cfg', k, 'zk', typeof x === 'string' ? { m: x } : { m: 'part', i2: x, v: f.v }); f.t = 1.1; } }
  if (every('lcf', calm ? 6 : 1)) { const l = workers(s).filter(w => up6(s, w) && !c.wr.includes(w)); if (l.length) send(s, 'cfg', l[(rnd(s) * l.length) | 0], 'zk', { m: 'lcf' }); }
}
// L'historique : qui est chef, et ce qui se passe à côté.
function trail(s) {
  const c = s.c6, L = leaders(s), set = (l, code, bad) => { const h = c.hs.findLast(h => h.l === l && h.b == null); if (h && h.code === code && h.bad === bad) return; if (h) h.b = s.t; if (code) c.hs.push({ l, a: s.t, b: null, code, bad }); };
  CHEFS.forEach((k, i) => set(i, L.includes(k) ? 'Chef' : '', L.length > 1 ? 1 : 0));
  if (on(s, 'comptes') || on(s, 'troupeau')) set(2, c.bill.length > 1 ? 'Mélangé' : c.bill.length ? nameOf(c.bill[0].w) : '', c.bill.length > 1 || c.bill.some(x => x.bad) ? 1 : 0); else set(2, !L.length ? 'Personne' : '', 1);
  c.hs = c.hs.filter(h => h.b == null || h.b > s.t - 42);
}
function night(s, r, dt) {
  const c = s.c6, t0 = r.t; r.t += dt; const now = t => t0 < t && r.t >= t, chef = () => c.b.chef || 'ca', other = i => c.b.dn.findIndex((x, j) => x <= 0 && j !== c.b.lead && j >= i);
  if (now(6)) crash(s, chef(), 22); for (const t of [2, 14, 32, 37, 42, 47, 74]) if (now(t)) { c.slow = { k: chef(), t: 2.4 }; note(s, `${WHO[chef()]} répond lentement.`); }
  if (now(22)) fall(s, other(0) < 0 ? 0 : other(0), 24); if (now(25)) fall(s, other(0) < 0 ? 0 : other(0), 20); if (now(40)) crash(s, 'w1', 14); if (now(53)) crash(s, chef(), 22);
  if (r.t < NIGHT_TIME) return; r.on = false; /* la nuit est finie : plus rien à noter */ { const gone = new Set(c.jobs.filter(j => j.k === 'not').map(j => j.id)); c.jobs = c.jobs.filter(j => !gone.has(j.id)); for (const n of Object.values(c.nodes)) n.q = n.q.filter(id => !gone.has(id)); } for (const o of c.att) if (s.t - o.t > 6) { r.lost++; r.n++; } r.rate = r.lost / Math.max(1, r.n) * 100; r.won = r.flap <= FLAP_MAX && r.rate <= LATE_MAX;
  if (!r.won) { const k = r.rate > LATE_MAX ? 'nuitperdue' : 'nuitflap'; delete s.seen[k]; card(s, k); }
}
function story(s, T) {
  const c = s.c6, b = c.b, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), every = (a, p) => T > a && (c.ev == null || T - c.ev >= p) && ((c.ev = T), true), once = (k, t, n = 1) => s.has[k] && c.t2 >= t && (c.did2 || 0) < n && ((c.did2 = n), true);
  if (on(s, 'sanschef')) { if (!s.has.second && every(5, 40)) crash(s, 'ca', 17); if (had('tard') >= 3 || T > 28) card(s, 'plusdechef'); if (once('second', 1.5)) crash(s, 'ca', 9); }
  if (on(s, 'deuxchefs') && !s.has.zk) { if (every(4, 40)) { c.cut = 26; note(s, 'Le câble entre les deux chefs est coupé.'); } if (had('double') >= 4 || T > 26) card(s, 'doublon'); }
  if (on(s, 'nomreste') && !s.has.ephem) { if (every(3, 60) && b.chef) crash(s, b.chef, 45); if (had('tard') >= 3 || T > 26) card(s, 'fantome'); }
  if (on(s, 'absents')) { if (!s.has.membres && every(3, 45)) crash(s, 'w1', 32); if (had('perdu') >= 3 || T > 26) card(s, 'absent'); if (once('membres', 7)) { c.nodes.w3 = mk(1); b.seen.w3 = s.t; note(s, 'Un nouvel ouvrier arrive.'); } }
  if (on(s, 'sonder')) { if (had('plein') >= 8 || T > 20) card(s, 'sonde'); if (once('watch', 2)) crash(s, 'w2', 8); }
  if (on(s, 'tabseul')) { if (!s.has.ensemble && every(4, 60)) fall(s, 0, 45); if (had('tard') >= 3 || T > 26) card(s, 'tabmort'); if (once('ensemble', 1.5)) fall(s, (b.lead + 1) % 3, 6); if (once('ensemble', 10, 2)) fall(s, b.lead, 6); }
  if (on(s, 'comptes') && (had('melange') >= 4 || T > 25)) card(s, 'melange');
  if (on(s, 'troupeau')) { if (had('vain') >= 14 || T > 25) card(s, 'troupe'); if (once('filev', 4)) crash(s, 'w0', 8); }
  if (on(s, 'prix6') && (had('prix') >= 3 || T > 28)) card(s, 'moitie');
}
export function enter6(s, id) {
  const c = s.c6; if (!STEPS6.some(x => x.id === id)) return; c.c0 = { ...c.cnt }; c.ev = null; c.did2 = 0; c.bt = 1.5;
  if (id === 'troupeau') c.nodes.eq = mk(1); if (id === 'prix6') { c.nodes.w3 ??= mk(1); c.cfg.t = 1.5; }
  if (id === 'pannes') { c.b.dn = [0, 0, 0]; c.b.lead = 0; c.pat = 1; card(s, 'nuitpannes'); } if (id === 'fin6') { c.b.dn = c.b.dn.map(() => 0); card(s, 'fin6'); }
}
