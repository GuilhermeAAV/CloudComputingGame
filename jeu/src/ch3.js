// Chapitre 3 : les données. Des villes partenaires utilisent l'appli, et il faut ranger ce qu'elles envoient.
// Tout l'état tient dans s.c3 (JSON). Les blocs sont des services et des bases ; net.js fait circuler les tâches.
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';

export const PROMO_TIME = 75, MAX_SHARDS = 6, COMMISSION = 2, BIG = [900, 1800];
// « price » : par copie et par minute.
export const STORES = {
  cmd: { n: 'Commandes', price: 15 }, cmd2: { n: 'Commandes 2', price: 15 }, dis: { n: 'Disque', price: 0 }, dis2: { n: 'Disque 2', price: 0 },
  sql: { n: 'Base SQL', price: 40, max: MAX_SHARDS }, sec: { n: 'Secondaires', price: 30, max: 4 }, kv: { n: 'Positions', price: 12, max: 6 }, obj: { n: 'Photos', price: 10 }, doc: { n: 'Menus', price: 25, max: 4 },
  bus: { n: 'Canal', price: 15 }, livr: { n: 'Livreurs', price: 15 }, vue: { n: 'Vue client', price: 20 },
};
// « r » : tâches par seconde. ecr = commandes à écrire, lire = lectures, gps = positions, img = photos vues, che = recherches, his = « mes commandes ».
export const STEPS3 = [
  { id: 'disque', r: { ecr: 0.5 }, done: s => s.has.ebs && s.c3.crash >= 2 && ready(s.c3.nodes.cmd) },
  { id: 'base', r: { ecr: 0.45, lire: 0.6 }, done: s => s.has.sql },
  { id: 'lectures', r: { ecr: 0.3, lire: 1.45 }, done: s => s.has.repl && s.c3.nodes.sec?.n >= 2 },
  { id: 'ecritures', r: { ecr: 1.4, lire: 1.4 }, done: s => s.has.shard },
  { id: 'quatrieme', r: { ecr: 1.9, lire: 1.7 }, done: s => s.c3.nodes.sql.n >= 4 && !(s.c3.mv > 0) },
  { id: 'positions', r: { ecr: 1.8, lire: 1.6, gps: 3.2 }, done: s => s.has.kv },
  { id: 'objets', r: { ecr: 1.8, lire: 1.6, gps: 2.4, img: 1.4 }, done: s => s.has.obj },
  { id: 'familles', r: { ecr: 1.8, lire: 1.6, gps: 2, img: 1, che: 0.5 }, done: s => s.has.doc },
  { id: 'fichiers', r: { ecr: 1.6, lire: 1.3, gps: 1.8, img: 0.8, che: 0.4 }, done: s => s.has.chunks },
  { id: 'double', r: { ecr: 1.4, lire: 1.2, gps: 1.6, img: 0.6, che: 0.3 }, done: s => s.has.es && s.c3.replay === 2 },
  { id: 'cqrs', r: { ecr: 1.4, lire: 1.1, gps: 1.6, img: 0.6, che: 0.3, his: 2 }, done: s => s.has.cqrs },
  { id: 'promo', r: { ecr: 2.6, lire: 1.8, gps: 2, img: 0.7, che: 0.4, his: 1.2 }, done: s => s.c3.rush?.won },
  { id: 'fin3', r: { ecr: 1.8, lire: 1.4, gps: 1.8, img: 0.7, che: 0.3, his: 1 }, done: s => s.ch === 4 },
];
export const ITEMS3 = {
  ebs: { n: 'Disque persistant', at: 'disque', wait: 'perte', price: () => 500, max: s => s.has.ebs },
  sql: { n: 'Base de données SQL', at: 'base', wait: 'separe', price: () => 1200, max: s => s.has.sql },
  repl: { n: 'Copies de lecture', at: 'lectures', wait: 'lectures', price: () => 1200, max: s => s.has.repl },
  shard: { n: 'Sharding', at: 'ecritures', wait: 'ecritures', price: () => 1500, max: s => s.has.shard },
  kv: { n: 'Base clé/valeur', at: 'positions', wait: 'positions', price: () => 1500, max: s => s.has.kv },
  obj: { n: 'Stockage objet', at: 'objets', wait: 'images', price: () => 1400, max: s => s.has.obj },
  doc: { n: 'Base de documents', at: 'familles', wait: 'recherche', price: () => 1400, max: s => s.has.doc },
  chunks: { n: 'Fichiers en morceaux', at: 'fichiers', wait: 'fichiers', price: () => 1300, max: s => s.has.chunks },
  es: { n: 'Journal d’événements', at: 'double', wait: 'double', price: () => 2000, max: s => s.has.es },
  cqrs: { n: 'Vue toute prête (CQRS)', at: 'cqrs', wait: 'croise', price: () => 1800, max: s => s.has.cqrs },
};

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS3.findIndex(x => x.id === id), at = (s, id) => s.step - s.c3.base >= idx(id), on = (s, id) => s.step - s.c3.base === idx(id);
export const at3 = at;
export const rates3 = s => STEPS3[s.step - s.c3.base]?.r ?? STEPS3.at(-1).r;
export const busy3 = n => ready(n) && n.qe > (n.lanes ? 1.5 : 2.2) * n.n;
export const canGrow = (s, k) => !!STORES[k]?.max && !!s.c3.nodes[k] && (k !== 'sql' || (at(s, 'quatrieme') && !!s.has.shard));
export const bigger = s => (s.has.sql ? BIG[s.c3.big] : null);
export const price3 = (s, k) => STORES[k].price * s.c3.nodes[k].n * (k === 'sql' ? 1 + 0.6 * s.c3.big : 1);

/* ---------- le réseau ---------- */
const WORK = { ecr: 0.8, lire: 0.6, gps: 0.5, img: 1.2, che: 0.9, his: 0.5, meta: 0.3 };
const count = (s, k) => { s.c3.cnt[k] = (s.c3.cnt[k] || 0) + 1; s.c3.err = { k, t: s.t }; };
const N = net({
  st: s => s.c3, hop: 0.8, qmax: (k, n) => (['livr', 'vue', 'obj'].includes(k) ? 400 : (n.lanes ? 5 : 8) * n.n),
  speed: (s, k) => (k === 'sql' ? (1 + 0.35 * s.c3.big) * (s.c3.mv > 0 ? 0.35 : 1) : 1),
  work: (s, j, k) => ({ sql: WORK[j.k], sec: j.k === 'cop' ? 0.2 : 0.6, kv: 0.3, doc: 0.35, obj: 0.3, livr: 0.2, vue: 0.05, dis: 0.2, dis2: 0.2 })[k] ?? 0.1,
  lost: (s, j, code) => { if (j.dup) return; s.c3.lost++; s.rep = Math.max(1, s.rep - 0.01); if (j.rush && s.c3.rush) s.c3.rush.lost++; if (code === 'Plein') count(s, 'plein'); },
  back: (s, k) => { note(s, `${STORES[k].n} : de nouveau en marche.`); if (k === 'livr' && s.c3.replay === 0.5) { s.c3.replay = 1; for (let i = 0; i < 14; i++) N.put(s, 'rejeu', ['sql', 'bus', 'livr'], { ph: 'wait', t: i * 0.22, dup: 1 }); note(s, 'Livreurs relit le journal pour retrouver où il en était.'); } },
  arrive(s, j, k) {
    const n = s.c3.nodes[k];
    if (k === 'bus') { if (s.has.cqrs && j.k === 'evt') N.put(s, 'evt', ['bus', 'vue'], { dup: 1 }); N.move(j); return true; }
    if ((k === 'cmd' || k === 'cmd2') && !ready(n)) { N.out(s, j, 'En panne'); return true; }
    if ((k === 'dis' || k === 'dis2') && j.k === 'lire' && !s.has.sql && rnd(s) < 0.5) { count(s, 'absent'); N.out(s, j, 'Introuvable'); return true; }
    if (k === 'sql' && j.k === 'che' && n.n > 1 && !j.fan) { // une recherche interroge tous les morceaux
      j.fan = 1; j.ln = 0; for (let i = 1; i < n.n; i++) { const x = N.put(s, 'che', j.r, { i: j.i, ph: 'q', w: WORK.che, ln: i, fan: 1, last: true, dup: 1 }); n.q.push(x.id); }
    }
    return false;
  },
  served(s, j, k) {
    const c = s.c3;
    if (j.k === 'ecr' && j.last) {
      c.rows++; if (k.startsWith('dis')) c[k] = (c[k] || 0) + 1; s.money += COMMISSION; s.fin.com = (s.fin.com || 0) + COMMISSION;
      if (c.nodes.sec) N.put(s, 'cop', ['sql', 'sec'], { dup: 1 });
      if (c.nodes.bus) { const x = N.put(s, 'evt', [s.has.es ? 'sql' : 'cmd', 'bus', 'livr'], { dup: 1 }); if (!s.has.es && rnd(s) < 0.3) { x.p = 0.35; count(s, 'oubli'); N.out(s, x, 'Pas annoncée'); s.rep = Math.max(1, s.rep - 0.02); } }
    }
    return false;
  },
});
const PATH = {
  ecr: s => { const c = two(s); return ['vil', c, s.has.sql ? 'sql' : c === 'cmd' ? 'dis' : 'dis2']; },
  lire: s => { const c = two(s); return s.has.doc ? ['vil', 'doc'] : ['vil', c, s.has.sql ? (s.c3.nodes.sec ? 'sec' : 'sql') : c === 'cmd' ? 'dis' : 'dis2']; },
  gps: s => (s.has.kv ? ['gps', 'kv'] : ['gps', 'cmd', 'sql']), img: s => (s.has.obj ? ['vil', 'obj'] : ['vil', 'cmd', 'sql']), che: s => (s.has.doc ? ['vil', 'doc'] : ['vil', 'cmd', 'sql']),
  his: s => (s.has.cqrs ? ['vil', 'vue'] : ['vil', 'cmd', 'sql', 'cmd', 'sql', 'cmd', 'sql']),
};
const two = s => (s.c3.nodes.cmd2 && rnd(s) < 0.5 ? 'cmd2' : 'cmd');

/* ---------- actions du joueur ---------- */
export function start3(s) {
  if (s.c3 || s.ch !== 2) return false; s.ch = 3;
  s.c3 = { base: s.step + 1, nodes: { cmd: mk(), dis: mk() }, jobs: [], nx: {}, rows: 0, lost: 0, crash: 0, big: 0, mv: 0, replay: 0, cnt: {}, err: null, rush: null, nf: 4 };
  card(s, 'villes'); return true;
}
export function buy3(s, k) {
  const c = s.c3, n = c.nodes; s.has[k] = 1;
  if (k === 'ebs') c.t2 = 0;
  if (k === 'sql') { N.drop(s, j => j.r.some(x => /2$|^dis/.test(x))); delete n.cmd2; delete n.dis; delete n.dis2; n.cmd = mk(3); n.sql = mk(1, { lanes: 1 }); }
  if (k === 'repl') n.sec = mk();
  if (k === 'shard') { N.drop(s, j => j.r.includes('sec')); delete n.sec; n.sql = { ...mk(3, { lanes: 1 }), q: n.sql.q }; }
  if (k === 'kv') { n.kv = mk(4, { lanes: 1 }); N.drop(s, j => j.k === 'gps'); }
  if (k === 'obj') { n.obj = mk(); n.obj.up = n.obj.n = 1; N.drop(s, j => j.k === 'img'); }
  if (k === 'doc') { n.doc = mk(); N.drop(s, j => j.k === 'che' || j.k === 'lire'); }
  if (k === 'es') { c.t2 = 0; }
  if (k === 'cqrs') { n.vue = mk(); N.drop(s, j => j.k === 'his'); }
  card(s, k + '3'); return true;
}
// Ajouter ou retirer un serveur. Avec un hachage simple, changer le nombre de morceaux fait déménager presque tout.
export function grow(s, k, d) {
  const c = s.c3, n = c.nodes[k]; if (!canGrow(s, k) || n.n + d < (k === 'sql' ? 3 : 1) || n.n + d > STORES[k].max || (k === 'sql' && c.mv > 0)) return false;
  const a = n.n; n.n += d; if (n.lanes) { n.up = n.n; n.ll = null; } else { n.up = Math.min(n.up, n.n); if (d > 0) n.b = 1.5; }
  if (k === 'sql') { c.mv = c.mvd = 10; c.part = Math.round(100 * (1 - 1 / Math.max(a, n.n))); note(s, `${n.n} morceaux : ${c.part} % des commandes déménagent.`); }
  if (k === 'kv') note(s, `${n.n} serveurs clé/valeur : seules les clés de deux voisins ont bougé.`); return true;
}
export function enlarge(s) { const p = bigger(s); if (!p || s.money < p) return false; s.money -= p; s.c3.big++; note(s, 'La base SQL tourne sur une machine plus grosse.'); return true; }
export function startPromo(s) { if (!s.c3 || !on(s, 'promo') || s.c3.rush?.on) return false; s.c3.rush = { on: true, t: 0, n: 0, lost: 0, tries: (s.c3.rush?.tries || 0) + 1 }; return true; }

/* ---------- les ateliers : une suite de questions à choix ---------- */
export const HASH = [
  { q: 'Le scooter 12 envoie sa position. Son rangement porte le numéro 8. Quel serveur la garde ?', bar: [['S1', 25, '0 à 24'], ['S2', 25, '25 à 49'], ['S3', 25, '50 à 74'], ['S4', 25, '75 à 99']], a: ['S1', 'S2', 'S3', 'S4'], ok: 0, yes: 'Le numéro 8 est entre 0 et 24. Un seul serveur est contacté, les trois autres ne font rien.', no: 'Regarde les numéros sous chaque serveur : 8 est entre 0 et 24.' },
  { q: 'On demande la position du scooter 40, rangée au numéro 53. À qui faut-il parler ?', bar: [['S1', 25, '0 à 24'], ['S2', 25, '25 à 49'], ['S3', 25, '50 à 74'], ['S4', 25, '75 à 99']], a: ['À S3 seulement', 'Aux quatre serveurs', 'À S1, qui demande aux autres'], ok: 0, yes: 'Le calcul donne directement le bon serveur. Avec deux fois plus de serveurs, on répond à deux fois plus de demandes.', no: 'Pas besoin de chercher : 53 est entre 50 et 74, donc un seul serveur peut l’avoir.' },
  { q: 'Ça ne suffit plus. Tu glisses un serveur S5 entre S2 et S3. Qui doit lui donner des données ?', bar: [['S1', 25, '0 à 24'], ['S2', 17, '25 à 41'], ['S5', 16, '42 à 57', 1], ['S3', 17, '58 à 74'], ['S4', 25, '75 à 99']], a: ['Tout le monde', 'S2 et S3 seulement', 'Personne'], ok: 1, yes: 'Seuls ses deux voisins lui cèdent une partie de leurs numéros. S1 et S4 n’ont rien remarqué. C’est ça, le hachage cohérent.', no: 'Compare avec avant : S1 garde 0 à 24, et S4 garde 75 à 99. Pour eux, rien n’a changé.' },
];
const FAMS = [['Relationnelle', 'des tableaux et des transactions'], ['Clé/valeur', 'un numéro, une valeur'], ['Objets', 'des fichiers qui ne changent pas'], ['Documents', 'des fiches où l’on cherche'], ['Graphe', 'des liens entre des choses'], ['Colonnes', 'des calculs sur une énorme table']];
export const FAMILIES = [
  { q: 'La dernière position de chaque scooter', ok: 1, yes: 'On demande toujours « où est le scooter 12 ? », jamais une recherche compliquée.', no: 'On ne fait que ranger et reprendre une valeur, à partir du numéro du scooter.' },
  { q: 'Les paiements : retirer 20 € d’un compte et les mettre sur un autre', ok: 0, yes: 'Les deux changements doivent réussir ensemble. C’est le travail d’une transaction.', no: 'Si on retire les 20 € et que tout s’arrête, l’argent a disparu. Il faut une base qui garantit « tout ou rien ».' },
  { q: 'Les photos et les vidéos des plats', ok: 2, yes: 'De gros fichiers qu’on ne modifie jamais. Chacun a son adresse web.', no: 'Ce sont de gros fichiers, qu’on dépose une fois et qu’on télécharge souvent.' },
  { q: 'Les menus, qu’on cherche par prix ou par ingrédient', ok: 3, yes: 'Chaque menu est une fiche JSON, et la base sait chercher dans les champs.', no: 'Il faut pouvoir chercher à l’intérieur de la fiche : « sans gluten », « moins de 12 € ».' },
  { q: 'Qui recommande quel restaurant à qui', ok: 4, yes: 'Des personnes, des restaurants, et des liens entre eux.', no: 'Ce qui compte ici, ce sont les liens entre les gens et les restaurants.' },
  { q: 'Le prix moyen de toutes les commandes en cinq ans', ok: 5, yes: 'On lit une seule colonne, le prix, sans toucher au reste.', no: 'Le calcul parcourt des millions de lignes, mais n’a besoin que d’une seule information : le prix.' },
].map(x => ({ ...x, a: FAMS }));

/* ---------- le temps qui passe ---------- */
export function tick3(s, dt) {
  const c = s.c3, n = c.nodes, T = s.t - (s.stepT || 0), R = rates3(s), up = c.rush?.on ? 2 : 1;
  for (const k in R) { c.nx[k] = (c.nx[k] ?? 0.5 + rnd(s)) - dt * R[k] * up; if (c.nx[k] <= 0) { c.nx[k] += 0.6 + 0.8 * rnd(s); const x = c.rush?.on ? { rush: 1 } : {}; if (x.rush) c.rush.n++; N.put(s, k, PATH[k](s), x); } }
  // les restaurants modifient leurs vidéos : dix morceaux à chaque fois, ou seulement celui qui a changé
  if (at(s, 'fichiers') && (c.nf -= dt) <= 0) { c.nf = 7; const m = s.has.chunks ? 1 : 10; for (let i = 0; i < m; i++) N.put(s, 'fic', ['res', 'obj'], { ph: 'wait', t: i * 0.3, dup: 1 }); cost(s, 'sto', m * 1.5); c.sent = (c.sent || 0) + m; if (m === 1) N.put(s, 'meta', ['res', 'cmd', 'sql'], { dup: 1 }); }
  N.tick(s, dt);
  if (c.mv > 0 && (c.mv -= dt) <= 0) { c.mv = 0; note(s, 'Déménagement des commandes terminé.'); }
  for (const k in n) cost(s, 'base', price3(s, k) * dt / 60);
  story(s, T, dt);
  const r = c.rush; if (r?.on && (r.t += dt) >= PROMO_TIME) { r.on = false; r.rate = r.lost / Math.max(1, r.n); r.won = r.rate <= 0.1; if (!r.won) { delete s.seen.promoperdue; card(s, 'promoperdue'); } }
}
function crash(s) { const c = s.c3; c.crash++; c.gone = c.rows; c.nodes.cmd.down = 6; N.drop(s, j => j.r.includes('cmd')); if (!s.has.ebs) c.rows = c.dis = 0; note(s, `La VM de Commandes s’est arrêtée.${s.has.ebs ? '' : ` ${c.gone} ${c.gone > 1 ? 'commandes effacées' : 'commande effacée'}.`}`); }
function story(s, T, dt) {
  const c = s.c3, n = c.nodes, k = x => c.cnt[x] || 0, full = n.sql && busy3(n.sql);
  if (on(s, 'disque')) {
    if (!c.crash && T > 22) crash(s); if (c.crash === 1 && ready(n.cmd) && !s.has.ebs) card(s, 'perte');
    if (s.has.ebs && c.crash === 1 && (c.t2 += dt) > 9) crash(s);
  }
  if (on(s, 'base') && (k('absent') >= 3 || T > 25)) card(s, 'separe');
  if (on(s, 'lectures') && ((T > 9 && full) || T > 30)) card(s, 'lectures');
  if (on(s, 'ecritures') && ((T > 10 && full) || T > 30)) card(s, 'ecritures');
  if (on(s, 'positions') && ((T > 8 && full) || T > 28)) card(s, 'positions');
  if (on(s, 'objets') && ((T > 8 && full) || T > 28)) card(s, 'images');
  if (on(s, 'familles') && ((T > 9 && full) || T > 28)) card(s, 'recherche');
  if (on(s, 'fichiers') && (c.sent || 0) >= 20) card(s, 'fichiers');
  if (on(s, 'double')) {
    if (!s.has.es && (k('oubli') >= 3 || T > 28)) card(s, 'double');
    if (s.has.es) { c.t2 += dt; if (!c.replay && c.t2 > 9) { c.replay = 0.5; n.livr.down = 5; note(s, 'Livreurs est tombé en panne et a tout oublié.'); } if (c.replay === 1 && !c.jobs.some(j => j.k === 'rejeu')) c.replay = 2; }
  }
  if (on(s, 'cqrs') && ((T > 9 && full) || T > 30)) card(s, 'croise');
}
export function enter3(s, id) {
  const c = s.c3, n = c.nodes;
  if (id === 'base') { n.cmd2 = mk(); n.dis2 = mk(); note(s, 'Une deuxième copie de Commandes démarre, avec son propre disque.'); }
  if (id === 'double') { n.bus = mk(); n.livr = mk(); note(s, 'Commandes prévient maintenant Livreurs par un canal.'); }
  const w = { positions: 'rehash', promo: 'promo', fin3: 'fin3' }[id]; if (w) card(s, w);
}
