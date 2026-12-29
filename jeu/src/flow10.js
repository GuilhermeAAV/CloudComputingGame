// Les trois schémas du chapitre 10 : le réseau et le disque, puis l'intérieur de la machine, puis le coffre du processeur.
import { html, nothing } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const CLR = '#f9c12f', CHF = '#2fc4a2', ATK = '#ff7f8f';
const TINT = { clr: CLR, chf: CHF, atk: ATK, mod: '#ef5a50' };
const id = g => E.STEPS[g.step].id, num = (x, d = 1) => x.toFixed(d).replace('.', ','), sec = (x, d = 1) => `${num(x, d)}\u00a0s`;
const spyIn = g => E.at10(g, 'photo10') && g.c10.ph > 1, nextTo = g => g.c10.ph === 2 && !E.at10(g, 'photo10'), twin = g => g.c10.ph === 3 && E.at10(g, 'imite') && id(g) !== 'fin10';
function places(g) {
  const p = g.c10.ph; if (p === 1) return { hop: [0, 0.35], int: [1, 0.35], pir: [1, 2.1, 0.95], vmd: [2, 0, 0.95], site: [2, 2.3], dsk: [3, 0, 0.95] };
  if (p === 2) return { hop: [0, 0.35], ...(g.has.oignon ? { prx: [1, 0.35] } : {}), vmd: [2, 0, 0.95], ...(spyIn(g) ? { adm: [2, 2.25, 0.95] } : {}), cpu: [3, 0.35], ...(nextTo(g) ? { voi: [3, 2.1, 0.95] } : {}) };
  return { hop: [0, 0.35], vmd: [1, 0, 0.95], ...(twin(g) ? { fau: [1, 2.25, 0.95] } : {}), enc: [2, 0, 0.95], ...(id(g) !== 'fin10' ? { adm: [2, 2.25, 0.95] } : {}), cpu: [3, 0.35] };
}
function wires(g) {
  const p = g.c10.ph, h = g.has; if (p === 1) return [['hop', 'int'], ['int', 'vmd'], ['vmd', 'dsk'], ['pir', 'site'], ['site', 'dsk', h.droits ? 1 : 0], ...(E.at10(g, 'ecoute') ? [['int', 'pir', 1]] : [])];
  if (p === 2) return [...(h.oignon ? [['hop', 'prx'], ['prx', 'vmd']] : [['hop', 'vmd']]), ['vmd', 'cpu'], ...(spyIn(g) ? [['vmd', 'adm', 1]] : []), ...(nextTo(g) ? [['cpu', 'voi', 1]] : [])];
  return [['hop', 'vmd'], ['vmd', 'enc'], ['enc', 'cpu', 1], ['enc', 'adm', 1], ...(twin(g) ? [['hop', 'fau', 1]] : []), ...(E.at10(g, 'audit') ? [['vmd', 'adm', 1]] : [])];
}
// Une ligne lisible (jaune, ou rouge chez un voleur), ou une suite de signes.
const line = (t, k) => html`<i class="ln10 ${k}">${t}</i>`;
const loot = (g, who, none) => { const L = g.c10.got[who] || []; return L.length ? L.map(l => line(l.t, l.ok ? 'chf' : 'bad')) : line(none, 'no'); };
const memory = (g, open) => { const L = g.c10.mem; return L.length ? L.map(m => line(open ? E.clear10(m.x) : E.scr(m.n + 500, 8), open ? 'clr' : 'chf')) : line('Rien pour l’instant', 'no'); };
export const inner = g => (E.audit10(g) || (E.at10(g, 'audit') && id(g) !== 'fin10' ? g.c10.set : { in: 'prog' })).in; // ce qu'on a mis dans le coffre
export const openVM = g => (g.c10.ph === 3 ? inner(g) === 'cle' : !g.has.homo); // la VM a-t-elle les dossiers ouverts dans sa mémoire ?
function body(k, g) {
  const c = g.c10, h = g.has, n = c.nodes[k], stolen = who => (c.got[who] || []).some(l => !l.ok && g.t - l.at < 6);
  if (k === 'hop') return ['ext ct', html`<b>${icon('plus10')}Hôpital</b><small class="rs">${c.tot ? `Réponse en ${sec(c.lat, 0)}` : 'Ton client'}</small>`];
  if (k === 'int') return ['ext ct', html`<b>${icon('cloud')}Internet</b><small>${h.chiffre ? 'Ne voit que des signes' : 'Tout passe par ici'}</small>`];
  if (k === 'pir') return [`ct ${stolen('pir') ? 'bad' : ''}`, html`<b>${icon('spy10')}Pirate</b><small>Ce qu’il a lu :</small>${loot(g, 'pir', 'Rien')}`];
  if (k === 'site') return [`ct ${h.droits ? '' : 'warm'}`, html`<b>${icon('api')}Site public</b><small>${h.droits ? 'Lit les heures de visite' : 'A le droit de tout lire'}</small>`];
  if (k === 'dsk') return ['ct', html`<b>${icon('db')}Disque</b><small>${h.chiffre ? 'Dossiers chiffrés :' : 'Dossiers lisibles :'}</small>${[0, 1, 2].map(i => line(h.chiffre ? E.scr(900 + i, 9) : E.clear10(i), h.chiffre ? 'chf' : 'clr'))}`];
  if (k === 'vmd') return ['ct', html`<b>${icon('vm')}VM de l’hôpital</b><small>${c.ph === 3 && !openVM(g) ? 'Transmet sans lire :' : 'En mémoire :'}</small>${memory(g, openVM(g))}`];
  if (k === 'voi') return [`ct ${stolen('voi') ? 'bad' : ''}`, html`<b>${icon('spy10')}VM voisine</b><small>Clé : ${Array.from({ length: E.KEYLEN }, (_, i) => (i < c.key ? E.digit10(i) : '•')).join(' ')}</small>${loot(g, 'voi', h.correctif ? 'N’entend plus rien' : 'Elle écoute…')}`];
  if (k === 'cpu') { const q = n?.q.length || 0; return [q > 2 ? 'bad' : '', html`<b>${icon('server')}Processeur</b><small>${c.ph === 3 ? (h.attest ? 'Mesure et signe' : h.mesure ? 'Mesure le programme' : 'Garde le coffre') : q > 1 ? `${q} calculs en attente` : q && h.homo && !h.oignon ? 'Un très long calcul' : 'Calcule'}</small>`]; }
  if (k === 'adm') return [`ct ${stolen('adm') ? 'bad' : ''}`, html`<b>${icon('spy10')}${c.rush?.on || id(g) === 'audit' ? 'L’équipe d’audit' : 'Un employé'}</b><small>${c.ph === 3 && !g.has.mesure && E.badCode(g) ? 'Ce qu’il reçoit :' : 'Ses copies de la mémoire :'}</small>${loot(g, 'adm', 'Aucune')}`];
  if (k === 'prx') return ['ext ct', html`<b>${icon('lock')}Traducteur</b><small>Garde les clés</small>`];
  if (k === 'fau') return [`ct ${stolen('fau') ? 'bad' : ''}`, html`<b>${icon('spy10')}Fausse machine</b><small>${h.attest ? 'Ne peut pas signer' : `Dit : « mesure ${E.MES_OK} »`}</small>${loot(g, 'fau', 'N’a rien reçu')}`];
  const w = inner(g), bad = E.badCode(g);
  return [`ct enc10 ${bad ? 'bad' : ''}`, html`<b>${icon('lock')}${w === 'tout' ? 'Coffre : toute la VM' : 'Coffre'}</b><small class="rs">${h.mesure ? `Mesure : ${E.MES_OK}` : bad ? 'Programme remplacé !' : 'Dossiers ouverts ici :'}</small>${w === 'cle' ? line('La clé', 'clr') : memory(g, true)}`];
}
const group = (k, cls, ...head) => ({ k, cls, head });
export const { board: board10, frame: frame10 } = carte({
  cls: 'p10', pre: 'q-', st: g => g.c10, places, wires, body, bh: 60, vg: [6, 26], outer: new Set(), thin: new Set(), widths: { hop: 134, int: 172, prx: 142, vmd: 186, enc: 186, dsk: 172, cpu: 172 }, size: () => [170, 0, 74], tint: k => TINT[k], hot: () => false, left: j => j.m === 'fuite',
  groups: g => { const p = g.c10.ph; return [group(p === 1 ? ['vmd', 'dsk', 'site'] : p === 2 ? ['vmd', 'cpu', ...(nextTo(g) ? ['voi'] : [])] : ['vmd', 'enc', 'cpu'], 'rent', 'vmd', 'server', 'Chez toi', ''), ...(p === 2 && g.has.oignon ? [group(['hop', 'prx'], 'dark', 'hop', 'plus10', 'Chez l’hôpital', '')] : [])]; },
  mid: j => { const a = j.r[j.i], b = j.r[j.i + 1], up = ['adm', 'pir', 'voi', 'fau']; return (a === 'enc' && b === 'adm') || (b !== 'site' && a !== 'site' && (up.includes(a) || up.includes(b))) ? 0 : j.m === 'req' && !j.ask ? 23 : -12; }, // ligne verticale : à côté du rond
  tag: j => (j.ph === 'mv' ? j.tx || '' : ''),
  kinds: g => [['Lisible', CLR], ...(g.has.chiffre ? [['Chiffré', CHF]] : []), ...(id(g) !== 'fin10' ? [['Attaque', ATK]] : [])],
});
// Ce qui cloche.
export function problems10(g) {
  const c = g.c10, out = []; if (!c) return out; const now = (k, s = 5) => c.err?.k === k && g.t - c.err.t < s, P = (t, s, k) => out.push({ t, s, k: 'q-' + k });
  if (now('vol10')) P('Un pirate lit les dossiers par ton site', 'Dossiers volés', 'pir'); if (now('ecoute10')) P('Un pirate lit les dossiers sur le réseau', 'Dossiers volés', 'pir'); if (now('faux10', 6)) P('Une ambulance est partie à la mauvaise adresse', 'Message modifié', 'vmd');
  if (c.ph === 2 && c.key > 0) P(c.key < E.KEYLEN ? 'La VM voisine devine ta clé' : 'La VM voisine lit les dossiers', 'Clé devinée', 'voi'); if (now('photo10')) P('Un employé lit la mémoire de la VM', 'Dossiers volés', 'adm');
  if (now('lent10', 6)) P('L’hôpital n’attend plus ses réponses', 'Trop lent', 'cpu'); if (now('imposs10', 6)) P('La base refuse des demandes d’ambulance', 'Demandes refusées', 'vmd');
  if (E.badCode(g)) P('Le programme du coffre envoie des dossiers dehors', 'Programme remplacé', 'enc'); if (now('imite10')) P('Une fausse machine reçoit des dossiers', 'Dossiers volés', 'fau');
  return out;
}
export const status10 = g => { const p = problems10(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s : g.c10.rush?.on ? 'Audit en cours' : 'Rien ne fuit'}</div>`; };

/* ---------- qui peut lire les dossiers ---------- */
export const title10 = 'Qui peut lire les dossiers ?';
export const live10 = g => html`<div class="w10">${E.watchers(g).map(([n, k, t]) => html`<div class=${k}>${k === 'na' ? nothing : icon(k === 'ok' ? 'check' : 'warn')}<div><b>${n}</b><small>${t}</small></div></div>`)}</div>`;
