// Chapitre 2 : la livraison de repas. Ici on ne voit plus les machines, seulement des programmes qui se parlent.
// Tout l'état tient dans s.c2 (JSON). Une « tâche » suit un chemin de blocs ; un bloc traite ses tâches, copie par copie.
import { PLACES, card, cost, note, pick, rnd } from './core.js';

export const MAX_RIDERS = 18, MAX_COPIES = 5, RUSH_TIME = 75;
const QMAX = 8, RESTOS = ['Sushi', 'Burger', 'Tacos', 'Crêperie', 'Wok', 'Kebab', 'Salades', 'Couscous'];
// « price » : par copie et par minute. « hold » : garde les messages jusqu'à ce que le destinataire soit prêt. « pass » : ne fait que transmettre.
export const NODES = {
  site: { n: 'Site', price: 60, boot: 9 }, fn: { n: 'Photos', price: 0 }, file: { n: 'File', price: 5, hold: 1 }, fact: { n: 'Factures', price: 18, boot: 5 },
  cmd: { n: 'Commandes', price: 18, boot: 3 }, paie: { n: 'Paiement', price: 18, boot: 3 }, livr: { n: 'Livreurs', price: 18, boot: 3 }, msg: { n: 'Messages', price: 18, boot: 3 },
  gw: { n: 'Gateway', price: 15, pass: 1 }, bus: { n: 'Canal', price: 15, hold: 1 },
};
const SERVICES = ['cmd', 'paie', 'livr', 'msg', 'fact'];
export const FN_CALL = 0.4;

// « r2 » : commandes par seconde. « rate » (les taxis) est ajouté par engine.js.
export const STEPS2 = [
  { id: 'livrer', r2: 0.19, done: s => s.c2.done >= 8 },
  { id: 'site', r2: 0.26, done: s => s.has.site },
  { id: 'photos', r2: 0.32, done: s => s.has.fn },
  { id: 'factures', r2: 0.4, done: s => s.has.worker },
  { id: 'api', r2: 0.42, done: s => s.has.api },
  { id: 'copie', r2: 0.8, done: s => s.c2.nodes.site.n >= 2 },
  { id: 'jeton', r2: 0.8, done: s => s.has.jeton },
  { id: 'doublons', r2: 0.7, done: s => s.has.idem },
  { id: 'version', r2: 0.75, done: s => s.c2.v >= 1 && ready(s.c2.nodes.site) },
  { id: 'decouper', r2: 0.75, done: s => s.has.micro },
  { id: 'livrer2', r2: 0.75, done: s => s.c2.v >= 2 && ready(s.c2.nodes.fact) },
  { id: 'cloner', r2: 1.12, done: s => s.c2.nodes.paie.n >= 2 },
  { id: 'gateway', r2: 1, done: s => s.has.gw },
  { id: 'evenements', r2: 1, done: s => s.has.bus && ready(s.c2.nodes.msg) && held(s, 'bus', 'msg').length < 3 },
  { id: 'mesh', r2: 1, done: s => s.has.mesh },
  { id: 'samedi', r2: 1, done: s => s.c2.rush?.won },
  { id: 'fin2', r2: 1, done: s => s.ch === 3 },
];
// « wait » : on attend que le joueur ait vu le problème avant de vendre la solution.
export const ITEMS2 = {
  scooter: { n: 'Scooter', at: 'livrer', price: s => Math.round(110 * 1.14 ** ((s.c2?.riders.length || 1) - 1) / 5) * 5, max: s => !s.c2 || s.c2.riders.length >= MAX_RIDERS },
  site: { n: 'Site sur une plateforme', at: 'site', price: () => 700, max: s => s.has.site },
  fn: { n: 'Fonction serverless', at: 'photos', wait: 'photos', price: () => 600, max: s => s.has.fn },
  worker: { n: 'File d’attente et worker', at: 'factures', wait: 'factures', price: () => 800, max: s => s.has.worker },
  api: { n: 'API REST', at: 'api', price: () => 600, max: s => s.has.api },
  jeton: { n: 'Jeton de connexion', at: 'jeton', wait: 'session', price: () => 600, max: s => s.has.jeton },
  idem: { n: 'Numéro de demande', at: 'doublons', wait: 'doublons', price: () => 800, max: s => s.has.idem },
  micro: { n: 'Microservices', at: 'decouper', price: () => 2000, max: s => s.has.micro },
  gw: { n: 'API Gateway', at: 'gateway', wait: 'adresses', price: () => 1200, max: s => s.has.gw },
  bus: { n: 'Canal d’événements', at: 'evenements', wait: 'chaine', price: () => 900, max: s => s.has.bus },
  mesh: { n: 'Service mesh', at: 'mesh', wait: 'coupures', price: () => 1200, max: s => s.has.mesh },
};

/* ---------- lecture de l'état ---------- */
const ready = n => !!n && !(n.down > 0);
const held = (s, at, to) => s.c2.jobs.filter(j => j.ph === 'hold' && j.r[j.i] === at && (!to || j.r[j.i + 1] === to));
export { held, ready };
const idx = id => STEPS2.findIndex(x => x.id === id);
const at = (s, id) => s.step - s.c2.base >= idx(id), on = (s, id) => s.step - s.c2.base === idx(id);
export const freeRiders = s => s.c2.riders.filter(r => !r.ride).length;
export const waiting2 = s => s.c2.orders.filter(o => o.st === 'wait');
export const readyOrders = s => s.c2.orders.filter(o => o.st === 'ready').length;
export const demand2 = s => (STEPS2[s.step - s.c2.base]?.r2 ?? 1) * (0.55 + 0.1 * s.rep) * (s.c2.rush?.on ? 1.4 : 1);
export const busy2 = n => ready(n) && n.qe > 2.2 * n.n;
export const price2 = (s, k) => NODES[k].price * s.c2.nodes[k].n;
export const canCopy = (s, k) => at(s, 'copie') && s.c2.nodes[k] && k !== 'fn' && !NODES[k].hold && !NODES[k].pass;
export const photos = s => at(s, 'photos'), canUpdate = (s, k) => at(s, 'version') && !!NODES[k].boot && (k === 'site' || at(s, 'livrer2'));
export const invoices = s => at(s, 'factures'), chains = s => !!s.has.api, moved = s => s.c2.moved && !s.has.gw;

/* ---------- actions du joueur ---------- */
const mk = () => ({ n: 1, up: 1, b: 0, q: [], load: 0, qe: 0, down: 0 });
export function start2(s) {
  if (s.c2 || s.ch === 2) return false;
  s.ch = 2; s.c2 = { base: s.step + 1, riders: [{ id: s.nid++, ride: null }], orders: [], jobs: [], nodes: {}, again: [], recent: [], done: 0, lost: 0, dup: 0, next: 1, nextP: 0, nextS: 0, v: 0, err: null, cnt: {}, rush: null, moved: 0 };
  card(s, 'livraison'); return true;
}
export function send2(s, id) { const o = s.c2.orders.find(o => o.id === id && o.st === 'wait'), r = s.c2.riders.find(r => !r.ride); if (!o || !r) return false; ride(s, r, o); return true; }
function ride(s, r, o) { const d = 8 * o.len; o.st = 'ride'; r.ride = { o: o.id, to: o.b, left: d, d }; }
export function buy2(s, k) {
  const c = s.c2, N = c.nodes;
  if (k === 'scooter') { c.riders.push({ id: s.nid++, ride: null }); return true; }
  s.has[k] = 1;
  if (k === 'site') N.site = mk();
  if (k === 'fn') { N.fn = mk(); c.jobs.forEach(j => { if (j.k === 'photo' && j.ph !== 'drop') end(s, j); }); }
  if (k === 'worker') { N.file = mk(); N.fact = mk(); c.jobs.forEach(j => { if (j.ph === 'q' && j.k === 'cmd') j.w = Math.min(j.w, 1.3); }); }
  if (k === 'micro') { reroute(s, j => j.r.includes('site')); delete N.site; for (const x of ['cmd', 'paie', 'livr', 'msg']) N[x] = mk(); }
  if (k === 'gw') { N.gw = mk(); c.jobs.forEach(j => { if (j.k === 'suivi') end(s, j); }); }
  if (k === 'bus') { N.bus = mk(); reroute(s, j => j.k === 'cmd' && j.r.includes('cmd')); c.jobs.forEach(j => { if (j.k === 'fact' && j.r[1] === 'file') { if (j.ph === 'mv' && j.i === 0) { j.i = 1; } if (j.i === 1 && j.ph === 'mv') { j.ph = 'hold'; } j.r[1] = 'bus'; } }); delete N.file; if (N.msg.down > 0) N.msg.down = 14; }
  clean(s); card(s, { api: 'api2', site: 'site2', jeton: 'jeton', worker: 'worker' }[k] || k); return true;
}
// Changer de version : le programme redémarre. Un monolithe s'arrête en entier, un microservice s'arrête seul.
export function update(s, k) {
  const n = s.c2.nodes[k]; if (!ready(n) || !NODES[k].boot || !at(s, 'version')) return false;
  if (k === 'site') reroute(s, j => j.r.includes('site')); n.down = n.d = NODES[k].boot; n.boot = 1; n.load = n.qe = 0;
  s.c2.v = Math.max(s.c2.v, k === 'site' ? 1 : 2); note(s, `${NODES[k].n} : nouvelle version, redémarrage.`); return true;
}
export function copies(s, k, d) { const n = s.c2.nodes[k]; if (!canCopy(s, k) || n.n + d < 1 || n.n + d > MAX_COPIES) return false; n.n += d; n.up = Math.min(n.up, n.n); if (d > 0) n.b = Math.max(n.b, 1.5); return true; }
export function startRush(s) { if (!s.c2 || !on(s, 'samedi') || s.c2.rush?.on) return false; s.c2.rush = { on: true, t: 0, n: 0, lost: 0, tries: (s.c2.rush?.tries || 0) + 1 }; return true; }

/* ---------- les ateliers ---------- */
// L'atelier REST : pour chaque besoin, choisir un verbe et une adresse.
export const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
export const REST = [
  { q: 'La pizzeria veut commander une nouvelle livraison.', a: ['/livraisons', '/livraisons/12', '/creerLivraison'], v: 'POST', u: 0, code: '201 Créé', r: 'Une livraison a été ajoutée à la collection. Elle porte le numéro 12.' },
  { q: 'Elle veut la liste de ses livraisons du jour.', a: ['/listerLivraisons', '/livraisons', '/livraisons/12'], v: 'GET', u: 1, code: '200 OK', r: 'GET lit sans rien changer. On peut le refaire autant de fois qu’on veut.' },
  { q: 'Elle veut savoir où en est la livraison 12.', a: ['/livraisons/12', '/livraisons', '/suivreLivraison?n=12'], v: 'GET', u: 0, code: '200 OK', r: 'Même verbe que pour la liste, mais l’adresse désigne une seule livraison.' },
  { q: 'Le client a déménagé : elle veut changer l’adresse de la livraison 12, et rien d’autre.', a: ['/changerAdresse', '/livraisons', '/livraisons/12'], v: 'PATCH', u: 2, code: '200 OK', r: 'PATCH modifie seulement ce qu’on lui donne. PUT aurait remplacé la livraison entière.' },
  { q: 'Le client annule la livraison 12.', a: ['/livraisons', '/livraisons/12', '/annuler?n=12'], v: 'DELETE', u: 1, code: '200 OK', r: 'La livraison 12 est supprimée. La demander encore donnerait une erreur 404, introuvable.' },
];
export function checkRest(i, v, u) {
  const Q = REST[i], a = Q.a[u], coll = a === '/livraisons', item = a === '/livraisons/12';
  if (v === Q.v && u === Q.u) return { ok: true, code: Q.code, why: Q.r };
  if (!coll && !item) return { code: '404 Introuvable', why: 'L’adresse désigne une chose, jamais une action. L’action, c’est le verbe qui la dit.' };
  if (u === Q.u) {
    if (v === 'PUT' && Q.v === 'PATCH') return { code: '400 Requête mal formée', why: 'PUT remplace toute la livraison : il faudrait renvoyer aussi le client, le plat et le prix. Pour changer un seul détail, il y a un autre verbe.' };
    if (v === 'DELETE') return { code: 'Demande annulée à temps', why: `Attention : DELETE supprime. Tu allais effacer ${coll ? 'toutes les livraisons' : 'la livraison 12'}.` };
    if (v === 'GET') return { code: '200 OK', why: 'GET ne fait que lire. Rien n’a changé, donc la demande de la pizzeria n’est pas faite.' };
    if (v === 'POST' && coll) return { code: '201 Créé', why: 'POST ajoute quelque chose. Tu viens de créer une livraison vide, alors que la pizzeria voulait lire.' };
    if (v === 'PATCH' && coll) return { code: '501 Opération non supportée', why: 'PATCH modifie une seule chose à la fois. Ici, l’adresse désigne toute la collection.' };
    if (v === 'POST') return { code: '501 Opération non supportée', why: 'POST sert à ajouter une livraison à la collection. La livraison 12 existe déjà.' };
    return { code: '400 Requête mal formée', why: v === 'PUT' ? 'PUT remplace ce qui se trouve à cette adresse. Ce n’est pas ce que la pizzeria demande.' : 'PATCH modifie. La pizzeria voulait seulement lire.' };
  }
  if (v === 'DELETE' && coll) return { code: 'Demande annulée à temps', why: 'Attention : à cette adresse, DELETE supprimerait toutes les livraisons. Désigne une seule livraison.' };
  return coll ? { code: v === Q.v && v === 'GET' ? '200 OK' : '501 Opération non supportée', why: '/livraisons désigne toute la collection. Ici, il s’agit d’une seule livraison : ajoute son numéro.' }
    : { code: '404 Introuvable', why: Q.v === 'POST' ? 'La livraison 12 n’existe pas encore. On ajoute à la collection, et c’est le programme qui choisit le numéro.' : '/livraisons/12 désigne une seule livraison. Ici, il s’agit de toute la collection.' };
}
// L'atelier des événements : attendre la réponse, ou annoncer et continuer ?
export const ASKS = [
  { k: 'paie', n: 'Paiement', q: 'La carte est-elle acceptée ?', sync: true, ok: 'Sans paiement, pas de livraison. Il faut la réponse avant de continuer.', no: 'Si tu n’attends pas, tu livres aussi les cartes refusées.' },
  { k: 'livr', n: 'Livreurs', q: 'Quel scooter part ?', sync: false, ok: 'Le client sait déjà que sa commande est prise. Le scooter peut être choisi juste après.', no: 'Le client n’a pas besoin de savoir tout de suite quel scooter viendra. Pourquoi le faire patienter ?' },
  { k: 'msg', n: 'Messages', q: 'Le restaurant est-il prévenu ?', sync: false, ok: 'Le message peut partir quelques secondes plus tard. Et une panne ici ne bloque plus personne.', no: 'C’est justement ce qui bloque tout en ce moment : « Commandes » attend une réponse qui ne vient pas.' },
  { k: 'fact', n: 'Factures', q: 'La facture est-elle fabriquée ?', sync: false, ok: 'Personne n’attend sa facture devant l’écran.', no: 'Fabriquer un PDF est long. Tu l’avais déjà sorti du site pour cette raison.' },
];
export const checkAsks = a => ASKS.every(x => a[x.k] === x.sync);

/* ---------- le temps qui passe ---------- */
const hop = s => (s.has.micro ? 0.75 : 1.1);
const order = (s, id) => s.c2.orders.find(o => o.id === id);
const clean = s => { const c = s.c2; for (const n of Object.values(c.nodes)) n.q = n.q.filter(id => c.jobs.some(j => j.id === id && j.ph === 'q')); c.jobs = c.jobs.filter(j => !j.dead); };
const end = (s, j) => { j.dead = 1; j.ph = 'end'; };
const out = (s, j, code, good) => { j.ph = 'drop'; j.t = 0; j.code = code; j.good = good; const o = j.o && order(s, j.o); if (!good && o?.st === 'sys' && (j.k === 'cmd')) lose(s, o); };
const count = (s, k) => { s.c2.cnt[k] = (s.c2.cnt[k] || 0) + 1; s.c2.err = { k, t: s.t }; };
function lose(s, o) { o.st = 'gone'; s.c2.lost++; s.rep = Math.max(1, s.rep - 0.05); if (o.rush && s.c2.rush) s.c2.rush.lost++; }
// Le système change : les commandes en cours reviennent au départ, rien n'est perdu.
function reroute(s, f) { for (const j of s.c2.jobs) if (j.ph !== 'drop' && j.ph !== 'end' && f(j)) { const o = j.o && order(s, j.o); if (o?.st === 'sys' && j.k === 'cmd') o.st = 'wait'; end(s, j); } clean(s); }
function put(s, k, r, o, x = {}) { const j = { id: s.nid++, k, o, r, i: 0, ph: 'mv', p: 0, w: 0, f: 0, ...x }; s.c2.jobs.push(j); if (r[0] !== 'file' && r[0] !== 'bus') fate(s, j); return j; }
// Entre deux services, le réseau perd parfois un message.
export const INNER = ['cmd', 'paie', 'livr', 'msg'];
function fate(s, j) { j.f = at(s, 'mesh') && j.k === 'cmd' && INNER.includes(j.r[j.i]) && INNER.includes(j.r[j.i + 1]) && rnd(s) < (on(s, 'mesh') ? 0.14 : 0.07) ? 0.5 : 0; }
const move = (s, j) => { j.ph = 'mv'; j.p = 0; fate(s, j); };
function route(s, o) {
  const c = s.c2, src = o.chn ? 'chn' : 'cli', first = c.nodes[s.has.micro ? 'cmd' : 'site']; if (!ready(first)) return false;
  put(s, 'cmd', s.has.micro ? [src, ...(s.has.gw ? ['gw'] : []), 'cmd', 'paie', 'cmd', ...(s.has.bus ? ['bus'] : ['msg', 'cmd', 'livr', 'scoot'])] : [src, 'site', 'scoot'], o.id); o.st = 'sys'; return true;
}
function spawn(s) {
  const len = 0.8 + rnd(s) * 0.4, chn = s.has.api && rnd(s) < 0.45, o = { id: s.nid++, a: chn ? 'Pizzeria' : pick(s, RESTOS), b: pick(s, PLACES), len, pay: Math.round(9 * len + rnd(s) * 4), left: 30, max: 30, st: 'wait' };
  if (chn) o.chn = 1; if (s.c2.rush?.on) { o.rush = 1; s.c2.rush.n++; } s.c2.orders.push(o); if (s.has.site) route(s, o);
}
function work(s, j, to) {
  if (to === 'site') return j.k === 'photo' ? 1.7 : 1.3 + (invoices(s) && !s.has.worker ? 1.6 : 0);
  if (to === 'fn') return 1.4; if (to === 'fact') return 0.75; if (to === 'paie') return 0.95;
  if (to === 'cmd') return j.i > 1 && j.r[j.i - 1] !== 'gw' && !['cli', 'chn'].includes(j.r[j.i - 1]) ? 0.02 : 0.3; return 0.25;
}
function arrive(s, j) {
  const c = s.c2, from = j.r[j.i], to = j.r[++j.i], n = c.nodes[to], last = j.i === j.r.length - 1;
  if (to === 'scoot') { const o = order(s, j.o); if (o?.st === 'sys') o.st = 'ready'; return end(s, j); }
  if (to === 'cli' || to === 'chn' || !n) return end(s, j);
  if (to === 'gw') return move(s, j);
  if (to === 'livr' && from === 'cli' && moved(s)) { count(s, '404'); s.rep = Math.max(1, s.rep - 0.015); return out(s, j, '404'); }
  if (to === 'site' && j.k === 'cmd' && n.up > 1 && !s.has.jeton && rnd(s) < 0.5) { count(s, '401'); return out(s, j, '401'); }
  if (to === 'bus') { // une annonce, et chaque abonné en reçoit une copie
    if (j.k !== 'cmd') { j.ph = 'hold'; return; }
    put(s, 'cmd', ['bus', 'livr', 'scoot'], j.o, { ph: 'hold' }); put(s, 'msg', ['bus', 'msg'], 0, { ph: 'hold' }); put(s, 'fact', ['bus', 'fact'], 0, { ph: 'hold' }); return end(s, j);
  }
  if (NODES[to].hold) { j.ph = 'hold'; return; }
  if (to !== 'fn' && n.q.length >= QMAX * n.n) { count(s, 'plein'); return out(s, j, 'Plein'); }
  j.ph = 'q'; j.w = work(s, j, to); j.last = last; n.q.push(j.id);
}
function served(s, j) {
  const c = s.c2, k = j.r[j.i];
  if (k === 'fn') cost(s, 'fn', FN_CALL);
  if (k === 'site' && j.k === 'cmd') {
    const o = order(s, j.o);
    if (o?.dup && s.has.idem) { o.st = 'gone'; return out(s, j, 'Déjà reçu', 1); }
    if (s.has.worker) put(s, 'fact', ['site', 'file', 'fact'], 0);
    if (o && !o.dup && (on(s, 'doublons') || on(s, 'version')) && rnd(s) < 0.4) { put(s, 'rep', ['site', j.r[0]], 0, { f: 0.45 }); c.again.push({ t: 2, o: o.id, a: o.a, b: o.b, len: o.len, pay: o.pay, chn: o.chn }); }
  }
  if (k === 'cmd' && j.r[j.i - 1] === 'paie' && !s.has.bus) put(s, 'fact', ['cmd', 'file', 'fact'], 0);
  if (j.i === j.r.length - 1) return end(s, j); move(s, j);
}
export function tick2(s, dt) {
  const c = s.c2, N = c.nodes, T = s.t - (s.stepT || 0), e = 1 - Math.exp(-dt / 5);
  // arrivées : commandes, photos des restaurants, demandes de suivi, clients qui recommencent
  if ((c.next -= dt) <= 0) { spawn(s); c.next += (0.6 + 0.8 * rnd(s)) / demand2(s); }
  if (at(s, 'photos') && (c.nextP -= dt) <= 0) { put(s, 'photo', ['rest', N.fn ? 'fn' : 'site'], 0); c.nextP += (0.4 + 1.2 * rnd(s)) / (N.fn ? 0.4 : 0.5); }
  if (s.has.micro && (c.nextS -= dt) <= 0) { put(s, 'suivi', s.has.gw ? ['cli', 'gw', 'livr', 'gw', 'cli'] : ['cli', 'livr', 'cli'], 0); c.nextS += 2 + 1.6 * rnd(s); }
  for (const a of c.again) if ((a.t -= dt) <= 0) { const { t, o, ...x } = a, d = { ...x, id: s.nid++, dup: 1, left: 30, max: 30, st: 'wait' }; if (N.site) { c.orders.push(d); if (!route(s, d)) d.st = 'gone'; } }
  c.again = c.again.filter(a => a.t > 0);
  // patience
  for (const o of c.orders) if (o.st !== 'ride' && o.st !== 'gone') { o.left -= dt; if (o.left <= 0) { const j = c.jobs.find(j => j.o === o.id && j.k === 'cmd' && j.ph !== 'end'); if (o.dup) o.st = 'gone'; else lose(s, o); if (j) out(s, j, 'Trop tard'); } else if (o.st === 'wait' && s.has.site) route(s, o); }
  // déplacements
  for (const j of c.jobs.slice()) {
    if (j.ph === 'mv') {
      j.p += dt / hop(s);
      if (j.f && j.p >= j.f) {
        if (j.k === 'rep') { out(s, j, 'Perdue'); count(s, 'rep'); }
        else if (s.has.mesh) { j.p = 0; j.re = 1; j.f = 0; c.retry = (c.retry || 0) + 1; }
        else { count(s, 'net'); out(s, j, 'Perdu'); }
      } else if (j.p >= 1) { j.re = 0; arrive(s, j); }
    } else if (j.ph === 'hold') {
      const from = j.r[j.i], to = j.r[j.i + 1], n = N[to], free = n && ready(n) && n.q.length + c.jobs.filter(x => x.ph === 'mv' && x.r[x.i] === from && x.r[x.i + 1] === to).length < n.up + (to === 'fact' ? 1 : 3); if (free) move(s, j);
    } else if (j.ph === 'drop' && (j.t += dt) > 1.3) j.dead = 1;
  }
  // travail
  for (const k in N) {
    const n = N[k]; if (n.down > 0 && (n.down -= dt) <= 0) { n.down = 0; n.boot = 0; n.up = n.n; note(s, `${NODES[k].n} : de nouveau en marche.`); }
    if (n.up < n.n && ready(n) && (n.b -= dt) <= 0) { n.up++; n.b = 1.5; }
    const act = ready(n) ? n.q.slice(0, k === 'fn' ? 99 : n.up) : []; let done = false;
    for (const id of act) { const j = c.jobs.find(j => j.id === id); if (!j) { done = true; continue; } if ((j.w -= dt) <= 0) { done = true; n.q = n.q.filter(x => x !== id); served(s, j); } }
    if (done) n.q = n.q.filter(id => c.jobs.some(j => j.id === id && j.ph === 'q'));
    n.load += (Math.min(1, act.length / Math.max(1, n.up)) - n.load) * e * 0.8; n.qe += (n.q.length - n.qe) * e; if (NODES[k].price) cost(s, 'paas', price2(s, k) * dt / 60);
  }
  // scooters
  for (const r of c.riders) {
    if (r.ride && (r.ride.left -= dt) <= 0) {
      const o = order(s, r.ride.o); r.ride = null;
      if (o) { o.st = 'gone'; if (o.dup) { c.dup++; cost(s, 'rem', o.pay); s.rep = Math.max(1, s.rep - 0.03); c.recent.unshift({ id: o.id, a: o.a, b: o.b, g: -o.pay }); note(s, `${o.a} → ${o.b} : livré deux fois, remboursé.`); } else { s.money += o.pay; s.fin.liv = (s.fin.liv || 0) + o.pay; c.done++; s.rep = Math.min(5, s.rep + 0.02); c.recent.unshift({ id: o.id, a: o.a, b: o.b, g: o.pay }); s.pops.push({ taxi: 'r' + r.id, g: o.pay, t: s.t }); } c.recent.length = Math.min(4, c.recent.length); }
    }
    if (!r.ride) { const o = c.orders.find(o => o.st === 'ready'); if (o) ride(s, r, o); }
  }
  c.orders = c.orders.filter(o => o.st !== 'gone'); c.jobs = c.jobs.filter(j => !j.dead);
  story(s, T);
  const R = c.rush; if (R?.on && (R.t += dt) >= RUSH_TIME) { R.on = false; R.rate = R.lost / Math.max(1, R.n); R.won = R.rate <= 0.1; if (!R.won) { delete s.seen.samediperdu; card(s, 'samediperdu'); } }
}
// Les problèmes du chapitre : chacun se montre d'abord dans le schéma, puis une fenêtre l'explique.
function story(s, T) {
  const c = s.c2, N = c.nodes, n = k => c.cnt[k] || 0, full = N.site && N.site.qe > 3;
  if (on(s, 'photos') && ((T > 9 && full) || T > 28)) card(s, 'photos');
  if (on(s, 'factures') && ((T > 9 && full) || T > 28)) card(s, 'factures');
  if (on(s, 'jeton') && (n('401') >= 3 || T > 25)) card(s, 'session');
  if (on(s, 'doublons') && (c.dup >= 1 || T > 35)) card(s, 'doublons');
  if (on(s, 'gateway')) { if (T > 7 && !c.moved) { c.moved = 1; note(s, 'Le service Livreurs a changé d’adresse.'); } if (n('404') >= 3 || T > 30) card(s, 'adresses'); }
  if (on(s, 'evenements') && !s.has.bus) { if (T > 7 && !N.msg.down) { N.msg.down = 1e9; note(s, 'Le service Messages est tombé en panne.'); } if (N.msg.q.length >= 5 || T > 28) card(s, 'chaine'); }
  if (on(s, 'mesh') && (n('net') >= 3 || T > 28)) card(s, 'coupures');
}
export function enter2(s, id) {
  const c = { site: 'debord2', api: 'api', decouper: 'monolithe', gateway: 'cube', samedi: 'samedi', fin2: 'fin2' }[id]; if (c) card(s, c);
}
