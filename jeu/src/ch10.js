// Chapitre 10 : l'hôpital te confie ses dossiers. À chaque étape, quelqu'un d'autre arrive à les lire, et on lui ferme la porte.
// Tout l'état tient dans s.c10 (JSON). Chaque message porte un dossier (x), et on sait à tout moment s'il est lisible ou chiffré (lk).
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net } from './net.js';

export const PATIENTS = [['Léa', 'asthme'], ['Omar', 'cœur'], ['Nina', 'diabète'], ['Tom', 'allergie'], ['Zoé', 'genou'], ['Hugo', 'migraine'], ['Inès', 'grippe'], ['Paul', 'dos']];
export const KEYLEN = 6, LATE10 = 12, AUDIT_TIME = 62, INS = ['cle', 'prog', 'tout'], WHENS = ['code', 'mesure', 'preuve'], MES_OK = '4c1e', MES_KO = '90b7';
const KEYD = '581307', HOP10 = 0.75, PAY = 9 * K[10], FINE = 3 * K[10], HOST10 = 60 * K[10];
export const STEPS10 = [
  { id: 'ouvert', done: s => s.has.droits && s.c10.stop >= 3 },
  { id: 'ecoute', done: s => s.has.chiffre && s.c10.blind >= 5 },
  { id: 'truque', done: s => s.has.sceau && s.c10.stop >= 3 },
  { id: 'voisine', done: s => s.has.correctif && s.c10.stop >= 5 },
  { id: 'photo10', done: s => s.has.homo && s.c10.blind >= 4 },
  { id: 'lenteur', done: s => s.has.oignon && s.c10.ok >= 5 },
  { id: 'impossible', done: s => s.has.enclave && s.c10.amb >= 3 && s.c10.blind >= 2 },
  { id: 'modifie', done: s => s.has.mesure && s.c10.stop >= 2 },
  { id: 'imite', done: s => s.has.attest && s.c10.stop >= 2 },
  { id: 'audit', done: s => s.c10.rush?.won },
  { id: 'fin10', done: () => false },
];
export const ITEMS10 = {
  droits: { n: 'Des droits au plus juste', at: 'ouvert', wait: 'ouvert10', price: () => 500, max: s => s.has.droits },
  chiffre: { n: 'Tout chiffrer', at: 'ecoute', wait: 'ecoute10', price: () => 700, max: s => s.has.chiffre },
  sceau: { n: 'Un sceau par message', at: 'truque', wait: 'truque10', price: () => 600, max: s => s.has.sceau },
  correctif: { n: 'Les correctifs d’urgence', at: 'voisine', wait: 'voisine10', price: () => 600, max: s => s.has.correctif },
  homo: { n: 'Calculer sans ouvrir', at: 'photo10', wait: 'photo10', price: () => 700, max: s => s.has.homo },
  oignon: { n: 'Une base chiffrée en couches', at: 'lenteur', wait: 'lenteur10', price: () => 900, max: s => s.has.oignon },
  enclave: { n: 'Un coffre dans le processeur', at: 'impossible', wait: 'impossible10', price: () => 1000, max: s => s.has.enclave },
  mesure: { n: 'Mesurer le code', at: 'modifie', wait: 'modifie10', price: () => 700, max: s => s.has.mesure },
  attest: { n: 'Exiger une preuve signée', at: 'imite', wait: 'imite10', price: () => 800, max: s => s.has.attest },
};

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS10.findIndex(x => x.id === id), on = (s, id) => s.step - s.c10.base === idx(id);
export const at10 = (s, id) => s.step - s.c10.base >= idx(id);
// Un dossier chiffré : une suite de signes, toujours la même pour le même numéro.
export function scr(n, len = 5) { const A = 'x7k2q9f4mz8bw3tr6v5#%&'; let h = (n * 2654435761) >>> 0, o = ''; for (let i = 0; i < len; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; o += A[h % A.length]; } return o; }
export const clear10 = (x, ask) => (ask ? `${PATIENTS[x][0]} ?` : PATIENTS[x].join(' : '));
export const digit10 = i => KEYD[i];
export const audit10 = s => (s.c10.rush?.on ? s.c10.rush : null);
export const badCode = s => s.c10.code === 'bad';
// Qui peut lire les dossiers ? no : lit ou change tout ; mid : devine quelque chose ; ok : ne peut rien en faire.
export function watchers(s) {
  const h = s.has, r = s.c10.rush, tune = at10(s, 'audit') && !at10(s, 'fin10') && !r?.on ? ['mid', 'Selon ton réglage'] : null, W = (n, a) => [n, ...a];
  return [
    W('Le site public', h.droits ? ['ok', 'Droit refusé'] : ['no', 'Peut tout lire']),
    W('Un pirate', h.sceau ? ['ok', 'Ne peut rien changer'] : h.chiffre ? ['mid', 'Peut encore modifier'] : ['no', 'Lit au passage']),
    W('Un voleur de disque', h.chiffre ? ['ok', 'Disque illisible'] : ['no', 'Lit tout']),
    W('Une VM voisine', h.correctif ? ['ok', 'N’entend plus rien'] : ['no', 'Peut deviner la clé']),
    W('Tes employés', tune || (r?.why === 'auditcle' ? ['no', 'Lisent la mémoire'] : h.enclave ? ['ok', 'Voient des signes'] : h.oignon ? ['mid', 'Devinent des indices'] : h.homo ? ['ok', 'Voient des signes'] : ['no', 'Lisent la mémoire'])),
    W('Le coffre', tune || (r?.why && r.why !== 'auditcle' ? ['no', r.why === 'audittout' ? 'Trop gros pour être sûr' : 'Cru sur parole'] : h.attest ? ['ok', 'Prouvé'] : h.mesure ? ['mid', 'Mesuré, pas prouvé'] : h.enclave ? ['no', 'Peut être modifié'] : ['na', 'Pas encore de coffre'])),
  ];
}

/* ---------- les messages ---------- */
const N = net({ st: s => s.c10, hop: (s, j) => j.d || HOP10, qmax: () => 500, work: (s, j, k) => (k === 'cpu' ? (j.m !== 'req' ? 0.1 : s.has.homo && !s.has.oignon ? 7 : 0.5) : { int: 0.03, vmd: 0.45, dsk: 0.4, site: 0.4, prx: 0.3, enc: 0.7 }[k] ?? 0.05), arrive, served });
const count = (s, k) => { const c = s.c10; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; }, stop = (s, j, code) => { s.c10.stop++; N.out(s, j, code, 1); };
const put = (s, k, r, x) => N.put(s, k, r, x);
// Le message est-il lisible sur ce bout de chemin ?
function locked(s, a, b) {
  const p = s.c10.ph, h = s.has; if (p === 1) return !!h.chiffre; if (p === 3) return true;
  if (a === 'cpu' || b === 'cpu') return !!h.homo; return !(h.oignon && (a === 'hop' || b === 'hop')); // entre l'hôpital et son traducteur, on est chez l'hôpital
}
function dress(s, j) { const a = j.r[j.i], b = j.r[j.i + 1]; if (!b) return; j.lk = locked(s, a, b) ? 1 : 0; j.k = j.lk ? 'chf' : 'clr'; j.ask = j.i < j.half ? 1 : 0; j.tx = j.lk ? scr(j.n + (j.ask ? 0 : 500)) : j.amb ? (j.ask ? 'Quelle ambulance ?' : 'Ambulance 4') : clear10(j.x, j.ask); }
const ROUTES = { 1: () => ['hop', 'int', 'vmd', 'dsk', 'vmd', 'int', 'hop'], 2: s => (s.has.oignon ? ['hop', 'prx', 'vmd', 'cpu', 'vmd', 'prx', 'hop'] : ['hop', 'vmd', 'cpu', 'vmd', 'hop']), 3: () => ['hop', 'vmd', 'enc', 'vmd', 'hop'] };
export function ask10(s, x = {}) { const c = s.c10, r = ROUTES[c.ph](s), j = put(s, 'clr', r, { m: 'req', x: c.n % PATIENTS.length, n: ++c.n, a0: s.t, half: (r.length - 1) / 2, ...x }); if (j.x == null) j.x = 0; dress(s, j); return j; }
// Quelqu'un reçoit un dossier qui n'est pas pour lui. S'il est lisible, il est volé.
function see(s, who, x, n, lk) {
  const c = s.c10, l = (c.got[who] ??= []); l.unshift({ t: lk ? scr(n) : clear10(x), ok: lk ? 1 : 0, at: s.t }); l.length = Math.min(3, l.length);
  if (lk) { c.blind++; return; } c.leak++; const f = Math.min(s.money, FINE); s.money -= f; s.fin.vol = (s.fin.vol || 0) + f; if (c.rush?.on) c.rush.leak++;
}
const remember = (s, j) => { const c = s.c10; if (j.amb) return; c.mem.unshift({ x: j.x, n: j.n }); c.mem.length = Math.min(3, c.mem.length); };
function arrive(s, j, k) {
  const c = s.c10;
  if (j.m === 'req') {
    if (k === 'hop') { N.end(j); c.ok++; c.tot = (c.tot || 0) + 1; if (j.amb) c.amb++; c.lat += (s.t - j.a0 - c.lat) * 0.2; s.money += PAY; s.fin.hop = (s.fin.hop || 0) + PAY; return true; }
    if (k === 'int' && j.i === 5 && c.spy) put(s, j.k, ['int', 'pir'], { m: 'spy', x: j.x, n: j.n, lk: j.lk, tx: j.tx, d: 0.8 });
    if (k === 'vmd' && j.mod) { if (s.has.sceau) { stop(s, j, 'Sceau cassé'); c.redo.push(j.x); } else { count(s, 'faux10'); N.out(s, j, 'Mauvaise adresse'); } return true; }
    if (k === 'vmd' && j.amb && c.ph === 2) { count(s, 'imposs10'); N.out(s, j, 'Impossible'); return true; }
    return false;
  }
  if (j.m === 'spy') { N.end(j); see(s, 'pir', j.x, j.n, j.lk); if (!j.lk) count(s, 'ecoute10'); return true; }
  if (j.m === 'vol') { if (k === 'dsk' && s.has.droits) { stop(s, j, 'Refusé'); return true; } if (k === 'pir') { N.end(j); see(s, 'pir', j.x, j.n, 0); count(s, 'vol10'); return true; } return false; }
  if (j.m === 'mod') { N.end(j); const q = c.jobs.find(q => q.id === j.to && !q.dead); if (q) { q.mod = 1; q.k = 'mod'; } return true; }
  if (j.m === 'sonde') { if (k !== 'voi') return false; N.end(j); if (s.has.correctif) { c.stop++; return true; } if (c.key < KEYLEN) { c.key++; return true; } see(s, 'voi', j.x, j.n, 0); count(s, 'cle10'); return true; }
  if (j.m === 'photo') { if (k !== 'adm') return false; N.end(j); const lk = c.ph === 3 ? !(audit10(s)?.in === 'cle') : !!s.has.homo, L = c.mem.length ? c.mem.slice(0, 2) : [{ x: 0, n: 1 }]; for (const m of L) see(s, 'adm', m.x, m.n + 500, lk); if (!lk) { count(s, 'photo10'); caught(s, 'auditcle'); } return true; }
  if (j.m === 'charge') { N.end(j); return loaded(s, j); }
  if (j.m === 'fuite') { N.end(j); see(s, 'adm', j.x, j.n, 0); count(s, 'code10'); return true; }
  if (j.m === 'faux') return fake(s, j, k);
  if (j.m === 'faille') { if (audit10(s)?.in === 'tout') { N.end(j); see(s, 'adm', c.mem[0]?.x || 0, 1, 0); caught(s, 'audittout'); } else stop(s, j, 'Rien à voler'); return true; }
  if (j.m === 'cle') { N.end(j); return true; }
  return false;
}
function served(s, j, k) {
  const c = s.c10;
  if (j.m === 'vol') { j.tx = k === 'dsk' ? clear10(j.x) : j.tx; j.k = k === 'dsk' || (k === 'site' && j.i > 2) ? 'clr' : 'atk'; return false; }
  if (j.m === 'sonde') { j.tx = s.has.correctif ? '???' : c.key < KEYLEN ? `« ${KEYD[c.key]} »` : clear10(j.x); return false; }
  if (j.m === 'photo') { j.tx = 'copie'; return false; }
  if (j.m !== 'req') return false;
  if (k === 'vmd' && c.ph < 3) remember(s, j); if (k === 'enc') { remember(s, j); if (badCode(s)) put(s, 'clr', ['enc', 'adm'], { m: 'fuite', x: j.x, n: j.n, tx: clear10(j.x), d: 1 }); }
  dress(s, j); return false;
}

/* ---------- l'enclave : charger, mesurer, prouver ---------- */
// Quelqu'un a remplacé le programme avant son chargement.
function loaded(s, j) {
  const c = s.c10; if (s.has.mesure) { c.last = MES_KO; c.lastT = s.t; stop(s, j, 'Mauvaise mesure'); note(s, 'Le processeur a mesuré un programme modifié. L’hôpital ne lui envoie rien.'); return true; }
  c.code = 'bad'; note(s, 'Le programme du coffre a été remplacé.'); return true;
}
// Une machine qui se fait passer pour la tienne : elle recopie la bonne mesure.
function fake(s, j, k) {
  const c = s.c10, r = audit10(s), sure = r ? r.when === 'preuve' : s.has.attest; if (k === 'hop') { if (sure) { stop(s, j, 'Pas signé'); return true; } N.end(j); put(s, 'clr', ['hop', 'fau'], { m: 'faux', x: j.x, n: j.n, tx: 'la clé', d: 1 }); c.duped = 3; c.dt = 1; return true; }
  N.end(j); see(s, 'fau', j.x, j.n, 0); count(s, 'imite10'); caught(s, 'auditimite'); return true;
}
const caught = (s, why) => { const r = audit10(s); if (r && !r.why) { r.why = why; r.end = s.t + 2.2; } };

/* ---------- ateliers ---------- */
export const DROITQ = [
  { q: 'Le site public montre les heures de visite. Que doit-il pouvoir lire sur le disque ?', a: [['Tout', 'ça évitera les erreurs'], ['Les heures de visite', 'et rien d’autre']], ok: 1, yes: 'S’il se fait pirater, le voleur n’aura que les heures de visite.', no: 'C’est justement ce qui a laissé passer le pirate. De quoi ce site a-t-il vraiment besoin ?' },
  { q: 'Ton programme de sauvegarde copie les dossiers chaque nuit. Quels droits lui donner ?', a: [['Lire', 'les dossiers'], ['Lire et effacer', 'au cas où']], ok: 0, yes: 'Pour copier, il suffit de lire. Un bug dans ce programme ne pourra donc rien effacer.', no: 'A-t-on besoin d’effacer pour faire une copie ?' },
  { q: 'Un vieux programme de test n’a pas servi depuis un an. Il a encore accès à tout.', a: [['Le laisser', 'il ne gêne personne'], ['Lui retirer ses droits', 'tout de suite']], ok: 1, yes: 'Une clé oubliée est une porte ouverte que plus personne ne surveille.', no: 'Personne ne s’en sert, donc personne ne remarquera si un pirate l’utilise.' },
];
export const CLEQ = [
  { q: 'L’hôpital et ta VM ferment et ouvrent les messages avec la même clé. Quel est le problème, au tout début ?', a: [['Se donner la clé', 'sans que le pirate la voie'], ['La vitesse', 'c’est trop lent']], ok: 0, yes: 'Cette méthode est très rapide. Mais il faut d’abord partager la clé, et le pirate écoute.', no: 'Au contraire, c’est la méthode la plus rapide. Mais vous devez avoir la même clé, tous les deux.' },
  { q: 'Autre méthode : tu as deux clés. Une publique, que tu donnes à tout le monde. Une privée, que tu gardes. Avec laquelle l’hôpital ferme-t-il un message pour toi ?', a: [['Ta clé publique', 'elle ne fait que fermer'], ['Ta clé privée', 'c’est la plus sûre']], ok: 0, yes: 'Tout le monde peut fermer, mais toi seul peux ouvrir, avec ta clé privée.', no: 'Ta clé privée ne quitte jamais ta machine. L’hôpital ne l’a donc pas.' },
  { q: 'Cette deuxième méthode est beaucoup plus lente. Comment envoyer mille dossiers ?', a: [['Fermer chacun', 'avec ta clé publique'], ['Envoyer une clé secrète', 'puis utiliser la méthode rapide']], ok: 1, yes: 'On se sert de la méthode lente une seule fois, pour se donner une clé secrète. C’est ce que fait le cadenas de ton navigateur.', no: 'Ça marcherait, mais très lentement. On peut faire mieux en mélangeant les deux méthodes.' },
];
export const PREUVEQ = [
  { q: 'Le programme du coffre est copié depuis un disque que d’autres peuvent lire. Où mettre la clé des dossiers ?', a: [['Dans le programme', 'elle sera là dès le départ'], ['Nulle part', 'on l’enverra plus tard']], ok: 1, yes: 'Avant d’être dans le coffre, le programme est lisible par tout le monde. Il ne doit contenir aucun secret.', no: 'Avant d’entrer dans le coffre, le programme est sur le disque, en clair. Qui peut le lire ?' },
  { q: 'Une machine t’annonce la bonne mesure. Comment savoir qu’elle ne l’a pas recopiée ?', a: [['La mesure est signée', 'par une clé cachée dans le processeur'], ['La mesure est longue', 'donc difficile à inventer']], ok: 0, yes: 'Cette clé est gravée à la fabrication. Seul un vrai processeur peut signer.', no: 'Pas besoin de l’inventer : il suffit d’avoir vu passer la vraie une fois.' },
  { q: 'La mesure est bonne, et la signature aussi. Que fait l’hôpital ?', a: [['Il envoie la clé', 'chiffrée, jusque dans le coffre'], ['Il envoie les dossiers', 'en clair, c’est sûr maintenant']], ok: 0, yes: 'D’abord la preuve, ensuite les secrets. Jamais l’inverse.', no: 'Le coffre est sûr, mais pas le chemin pour y aller. Le réseau et la VM voient toujours passer les messages.' },
];
// L'atelier de l'oignon : pour chaque question, jusqu'à quelle couche ouvrir ? ok : juste ce qu'il faut ; trop : ça marche, mais on montre trop ; non : impossible.
export const LOCKS = [['RND', 'Tout caché'], ['DET', 'Égalité'], ['OPE', 'Ordre'], ['HOM', 'Addition']];
export const ONION = [
  { q: 'Garder les photos des radios, sans jamais chercher dedans', col: 'Radio', v: ['r1', 'r2', 'r3', 'r4'], ok: 0, r: ['ok', 'trop', 'trop', 'trop'], why: ['La base range sans rien comprendre. C’est la couche la plus sûre.', 'Ça marche. Mais la base verrait si deux radios sont identiques, alors que personne ne le demande.', 'Ça marche, mais la base verrait un ordre dont personne n’a besoin.', 'Ça marche, mais c’est plus lent, pour rien : on n’additionne pas des photos.'] },
  { q: 'Retrouver tous les dossiers de Léa', col: 'Prénom', v: ['Léa', 'Omar', 'Léa', 'Nina'], ok: 1, r: ['non', 'ok', 'trop', 'non'], why: ['Léa est chiffrée de deux façons différentes. La base ne peut pas voir que c’est la même personne.', 'Les deux Léa donnent les mêmes signes. La base les retrouve sans savoir qui c’est. Mais elle voit qu’il y a un doublon.', 'Ça marche, mais la base saurait en plus ranger les prénoms par ordre alphabétique. C’est trop en dire.', 'Cette couche sait seulement additionner.'] },
  { q: 'Trouver les patients de plus de 60 ans', col: 'Âge', v: [34, 71, 52, 66], ok: 2, r: ['non', 'non', 'ok', 'non'], why: ['La base ne voit que du hasard. Elle ne peut rien comparer.', 'Elle sait dire si deux âges sont égaux, mais pas lequel est le plus grand.', 'Les nombres sont faux, mais rangés dans le bon ordre. La base peut donc comparer. Mais elle voit qui est le plus âgé.', 'Cette couche sait additionner, pas comparer.'] },
  { q: 'Calculer le total des doses à préparer', col: 'Doses', v: [2, 3, 1, 4], ok: 3, r: ['non', 'non', 'non', 'ok'], why: ['La base ne peut rien calculer avec du hasard.', 'Savoir que deux nombres sont égaux ne donne pas leur somme.', 'Savoir qui est le plus grand ne donne pas la somme.', 'La base combine les quatre valeurs sans les ouvrir. L’hôpital ouvre le résultat : 10 doses.'] },
];
const RADIO = { r1: 1, r2: 2, r3: 3, r4: 4 }, ord = v => (typeof v === 'number' ? 1000 + v * 37 + (v % 7) * 3 : 2100 + ['Léa', 'Nina', 'Omar'].indexOf(v) * 730);
// Ce que la base voit, selon la couche ouverte.
export const seen10 = (Q, l) => Q.v.map((v, i) => (l === 2 && !RADIO[v] ? String(ord(v)) : l === 1 ? scr(70 + (typeof v === 'number' ? v : [...String(v)].reduce((a, c) => a + c.charCodeAt(0), 0)), 6) : scr(300 + 10 * l + i + Q.ok * 50, 6)));

/* ---------- actions ---------- */
export function start10(s) {
  if (s.c10 || s.ch !== 9) return false; s.ch = 10;
  s.c10 = { base: s.step + 1, ph: 1, nodes: nodes(1), jobs: [], n: 0, at: 1, th: 6, mem: [], got: {}, spy: 0, redo: [], rt: 0, key: 0, ok: 0, amb: 0, stop: 0, blind: 0, leak: 0, lat: 4, cnt: {}, c0: {}, err: null, t2: 0, code: 'ok', last: MES_OK, lastT: -99, duped: 0, dt: 0, set: { in: 'cle', when: 'code' }, rush: null };
  card(s, 'intro10'); return true;
}
function nodes(p) { return p === 1 ? { int: mk(6), vmd: mk(3), dsk: mk(2), site: mk(1) } : p === 2 ? { vmd: mk(3), cpu: mk(1) } : { vmd: mk(3), enc: mk(1), fau: mk(1) }; }
const phase = (s, p) => { const c = s.c10; N.drop(s, () => true); c.ph = p; c.nodes = nodes(p); c.mem = []; };
export function buy10(s, k) {
  const c = s.c10; s.has[k] = 1; c.t2 = 0; c.err = null; c.stop = c.blind = c.ok = c.amb = 0; c.th = 2.5;
  if (k === 'droits') { N.drop(s, j => j.m === 'vol'); c.got.pir = []; }
  if (k === 'chiffre') { N.drop(s, () => true); c.got.pir = []; } if (k === 'sceau') N.drop(s, j => j.mod);
  if (k === 'correctif') { N.drop(s, j => j.m === 'sonde'); c.key = 0; c.got.voi = []; note(s, 'Les correctifs sont installés, et la clé est changée.'); }
  if (k === 'homo') { N.drop(s, () => true); c.got.adm = []; c.th = 4; } if (k === 'oignon') { N.drop(s, () => true); c.nodes.prx = mk(3); c.nodes.cpu = mk(1); c.lat = 4; }
  if (k === 'enclave') { phase(s, 3); c.got.adm = []; c.code = 'ok'; } if (k === 'mesure') { N.drop(s, () => true); c.code = 'ok'; c.got.adm = []; c.last = MES_OK; } if (k === 'attest') { N.drop(s, j => j.m === 'faux'); c.duped = 0; c.got.fau = []; }
  card(s, k + '10'); return true;
}
export const canTune10 = s => !!s.c10 && on(s, 'audit') && !s.c10.rush?.on;
export function setIn(s, k) { if (!canTune10(s) || !INS.includes(k)) return false; s.c10.set.in = k; return true; }
export function setWhen(s, k) { if (!canTune10(s) || !WHENS.includes(k)) return false; s.c10.set.when = k; return true; }
export function startAudit(s) { const c = s.c10; if (!canTune10(s)) return false; quiet(s); c.rush = { on: true, t: 0, i: 0, tries: (c.rush?.tries || 0) + 1, in: c.set.in, when: c.set.when, leak: 0, why: null, end: 0 }; return true; }
const quiet = s => { const c = s.c10; N.drop(s, () => true); c.got = {}; c.code = 'ok'; c.duped = 0; c.last = MES_OK; c.mem = []; };

export const ATTACKS = ['un programme modifié', 'une fausse machine', 'une copie de la mémoire', 'une autre copie de la mémoire', 'une faille du système', 'un autre programme modifié', 'une autre fausse machine'];
/* ---------- le temps qui passe ---------- */
export function tick10(s, dt) {
  const c = s.c10, T = s.t - (s.stepT || 0); c.t2 += dt;
  if ((c.at -= dt) <= 0) { const amb = (on(s, 'impossible') && c.n % 2) || (c.ph === 3 && c.n % 3 === 2); c.at = (c.ph === 2 && s.has.homo && !s.has.oignon ? 3 : 2) * (0.85 + 0.3 * rnd(s)); const j = ask10(s, amb ? { amb: 1 } : {}); if (on(s, 'truque') && (T > 3 || s.has.sceau) && j.n % 2 === 0) j.want = 1; }
  if (c.redo.length && (c.rt -= dt) <= 0) { c.rt = 0.8; ask10(s, { x: c.redo.shift() }); }
  c.spy = on(s, 'ecoute') && (T > 3 || s.has.chiffre) ? 1 : 0;
  for (const j of c.jobs) if (j.m === 'req' && s.t - j.a0 > LATE10 && j.ph === 'q' && c.ph === 2) { count(s, 'lent10'); N.out(s, j, 'Trop long'); }
  N.tick(s, dt);
  for (const j of c.jobs.slice()) if (j.want && j.ph === 'mv' && j.i === 1) { j.want = 0; j.d = 1.3; put(s, 'atk', ['pir', 'int'], { m: 'mod', to: j.id, tx: 'n° 12 → 72', d: 0.5 }); }
  cost(s, 'hot10', HOST10 * dt / 60);
  if (c.rush?.on) audit(s, c.rush, dt); else story(s, T, dt);
}
const photo = s => put(s, 'atk', ['adm', s.c10.ph === 3 ? 'enc' : 'vmd', 'adm'], { m: 'photo', tx: '', d: 0.7 });
const imitate = s => put(s, 'atk', ['fau', 'hop'], { m: 'faux', x: s.c10.n % 8, n: s.c10.n, tx: `Mesure : ${MES_OK}`, d: 1.4 });
const load = s => put(s, 'atk', ['adm', 'enc'], { m: 'charge', tx: 'programme modifié', d: 1.2 });
// La journée d'audit : toutes les attaques, l'une après l'autre.
const PLAN = [[2, s => { if (s.c10.rush.when === 'code') { put(s, 'clr', ['enc', 'adm'], { m: 'cle', tx: 'la clé', d: 1.2 }); } }], [3.4, s => { if (s.c10.rush.when === 'code') { see(s, 'adm', 0, 1, 0); caught(s, 'auditcode'); } }], [8, load], [16, imitate], [25, photo], [33, photo], [40, s => put(s, 'atk', ['adm', 'vmd'], { m: 'faille', tx: 'faille du système', d: 1 })], [48, load], [54, imitate]];
function audit(s, r, dt) {
  const c = s.c10; r.t += dt; while (!r.why && r.i < PLAN.length && r.t >= PLAN[r.i][0]) PLAN[r.i++][1](s);
  if (r.why ? s.t < r.end : r.t < AUDIT_TIME) return;
  r.on = false; r.won = !r.why; if (r.won) { s.money += 1500 * K[10]; s.fin.hop = (s.fin.hop || 0) + 1500 * K[10]; return; } count(s, 'audit10'); delete s.seen[r.why]; quiet(s); card(s, r.why);
}
function story(s, T, dt) {
  const c = s.c10, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), seen = (k, w, n = 1) => had(k) >= n && !!c.err && s.t - c.err.t > w, every = (sec, f) => { if ((c.th -= dt) <= 0) { c.th = sec; f(); } };
  if (on(s, 'ouvert')) { every(s.has.droits ? 2.2 : 3, () => put(s, 'atk', ['pir', 'site', 'dsk', 'site', 'pir'], { m: 'vol', x: (c.n * 3 + 1) % 8, n: c.n, tx: 'donne-moi tout', d: 0.8 })); if (!s.has.droits && seen('vol10', 0.5, 3)) card(s, 'ouvert10'); }
  if (on(s, 'ecoute') && !s.has.chiffre && seen('ecoute10', 0.4, 4)) card(s, 'ecoute10');
  if (on(s, 'truque') && !s.has.sceau && seen('faux10', 0.8, 2)) card(s, 'truque10');
  if (on(s, 'voisine')) { every(1.4, () => put(s, 'atk', ['voi', 'cpu', 'voi'], { m: 'sonde', x: (c.n * 5) % 8, n: c.n, tx: '', d: 0.45 })); if (!s.has.correctif && seen('cle10', 0.4, 3)) card(s, 'voisine10'); }
  if (on(s, 'photo10')) { every(4, () => photo(s)); if (!s.has.homo && seen('photo10', 1, 2)) card(s, 'photo10'); }
  if (on(s, 'lenteur') && !s.has.oignon && seen('lent10', 0.8, 2)) card(s, 'lenteur10');
  if (on(s, 'impossible')) { every(6, () => photo(s)); if (!s.has.enclave && seen('imposs10', 0.8, 3)) card(s, 'impossible10'); }
  if (on(s, 'modifie')) { if (s.has.mesure || !badCode(s)) every(4.5, () => load(s)); if (!s.has.mesure && seen('code10', 0.4, 3)) card(s, 'modifie10'); }
  if (on(s, 'imite')) { every(s.has.attest ? 3.5 : 7, () => imitate(s)); if (c.duped > 0 && (c.dt -= dt) <= 0) { c.dt = 1.2; c.duped--; put(s, 'clr', ['hop', 'fau'], { m: 'faux', x: c.n % 8, n: c.n, tx: clear10(c.n % 8), d: 1.1 }); c.n++; } if (!s.has.attest && seen('imite10', 0.4, 4)) card(s, 'imite10'); }
}
export function enter10(s, id) {
  const c = s.c10; if (!STEPS10.some(x => x.id === id)) return; c.c0 = { ...c.cnt }; c.t2 = 0; c.stop = c.blind = c.ok = c.amb = 0; c.th = 4;
  if (id === 'ecoute') c.got.pir = []; if (id === 'voisine') { phase(s, 2); c.key = 0; c.got = {}; } if (id === 'photo10') { N.drop(s, j => j.m === 'sonde'); c.got.adm = []; }
  if (id === 'impossible') c.got.adm = []; if (id === 'modifie' || id === 'imite') c.got = {};
  if (id === 'audit') { quiet(s); card(s, 'audit10'); } if (id === 'fin10') { quiet(s); card(s, 'fin10'); }
}
