// Le schéma des copies : trois centres en triangle, leurs clients, et ce que chaque centre croit savoir.
import { html, nothing } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const wid = k => 'w-' + k, REG = ['du village', 'de la plage', 'de la montagne'];
const TINT = { ecr: ['Réserver', '#2fc4a2'], lir: ['Lire', '#62b0ff'], car: ['Carte des trains', '#a9e2ff'], avi: ['Avis', '#b79bff'], pan: ['Paniers', '#f9c12f'], vir: ['Virements', '#f48fb1'], cop: ['Entre centres', '#e9eef7'] };
const plats = n => `${n} ${n > 1 ? 'plats' : 'plat'}`;
// Ce qu'un centre affiche : [nom, valeur, état]
export function rows5(g, k) {
  const c = g.c5, n = c.nodes[k], K = E.kinds5(g), l = [['Place 7', E.name5(n.res.id), n.res.id < E.newest(g) ? 'old' : '']];
  if (K.includes('car')) l.push(['Carte', `n° ${n.car}`, '']);
  if (K.includes('avi')) l.push(['Avis', n.avi.w ? 'réponse en attente' : n.avi.a && !n.avi.q ? 'réponse seule !' : n.avi.a ? 'question, réponse' : n.avi.q ? 'question' : 'aucun', n.avi.a && !n.avi.q ? 'bad' : n.avi.w ? 'old' : '']);
  if (K.includes('pan')) l.push(['Panier', n.pan.alt ? `${n.pan.v.reduce((a, b) => a + b)} ou ${plats(n.pan.alt.reduce((a, b) => a + b))}` : plats(E.dishes(n.pan)), n.pan.alt ? 'bad' : '']);
  if (K.includes('vir')) { const [a, b] = E.bank(g); l.push(['Léa et Sam', `${a} € + ${b} €`, a + b !== 120 ? 'bad' : '']); } return l;
}
function places(g) { const t = 1.45, p = { c0: [0, 0.55, 0.3], c2: [0, 4.3, 0.3], r0: [1, 0, t], c1: [3, 2.4, 0.3] }; if (g.c5.nodes.r1) Object.assign(p, { r1: [2, 1.88, t], r2: [1, 3.75, t] }); return p; }
function wires(g) {
  const c = g.c5, l = [], add = (i, r) => { const w = i === 1 ? [r, 'c1'] : ['c' + i, r]; if (!l.some(x => x[0] === w[0] && x[1] === w[1])) l.push(w); };
  for (const i of [0, 1, 2]) add(i, E.near(g, i)); for (const j of c.jobs) { const a = j.r.find(x => x[0] === 'c'), b = j.r.find(x => x[0] === 'r'); if (a && b) add(+a[1], b); }
  if (c.nodes.r1) for (const [a, b] of [['r0', 'r1'], ['r2', 'r1'], ['r0', 'r2']]) l.push([a, b, E.cutOff(g, a, b) ? 'cut' : 0]); return l;
}
function body(k, g) {
  if (k[0] === 'c') return ['ext', html`<b>${icon('dem')}Clients</b><small>${REG[+k[1]]}</small>`];
  const c = g.c5, n = c.nodes[k], alone = c.cut?.k === k, first = k === 'r0' && g.has.prim && E.kinds5(g).includes('car'), L = rows5(g, k);
  if (n.down > 0) return ['ct bad', html`<b>${icon('plug')}${E.SITE[k]}</b><p class="dn">Plus de courant, ${Math.ceil(n.down)} s</p>`];
  return [`ct ${L.some(x => x[2] === 'bad') ? 'bad' : ''}`, html`<b>${icon('db')}${E.SITE[k]}${alone ? html`<i class="tg iso">isolé</i>` : first ? html`<i class="tg x2">primaire</i>` : nothing}</b>${L.map(([a, b, s]) => html`<div class="rw ${s}"><span>${a}</span><em>${b}</em></div>`)}`];
}
export const promise = g => { const c = g.c5, m = c.nodes.r1 ? c.mode.res : null, N = { un: 1, maj: 2, tous: 3 }; if (m && E.kinds5(g).includes('pan') && c.mode.pan !== m) return `réservations ${N[m]} sur 3, paniers ${N[c.mode.pan]} sur 3`; return !m ? 'une seule copie' : { un: 'répondre tout de suite', maj: 'attendre 2 copies sur 3', tous: 'attendre les 3 copies' }[m]; };
export const { board: board5, frame: frame5 } = carte({
  cls: 'p5', pre: 'w-', st: g => g.c5, places, wires, body, bh: 34, vg: [6, 26], left: j => (j.r.includes('c1') ? true : false), outer: new Set(), thin: new Set(), widths: { r0: 212, r1: 212 }, size: () => [142, 0, 66], tint: k => TINT[k][1], hot: () => false,
  groups: g => [{ k: E.sites(g), cls: 'rent', head: ['pro', 'gear', 'Règlement', promise(g)] }],
  kinds: g => { const K = E.kinds5(g); return ['ecr', 'lir', ...K.filter(k => k !== 'res'), ...(g.c5.nodes.r1 ? ['cop'] : [])].map(k => TINT[k]); },
});
// Ce qui cloche entre les copies.
export function problems5(g) {
  const c = g.c5, out = []; if (!c) return out; const now = (k, s = 5) => c.err?.k === k && g.t - c.err.t < s, down = E.sites(g).find(k => E.isDown(g, k));
  if (down) out.push({ t: `Plus de courant : ${E.SITE[down]}`, k: wid(down) }); if (c.cut) out.push({ t: `Fibre coupée : ${{ r0: 'le village est isolé', r1: 'la plage est isolée', r2: 'la montagne est isolée' }[c.cut.k]}`, s: `Fibre coupée : ${E.SITE[c.cut.k]}`, k: wid(c.cut.k) });
  if (now('vieux')) out.push({ t: 'Le contrôleur a lu un ancien nom', s: 'Ancien nom lu', k: 'w-pro' }); if (now('bloque')) out.push({ t: 'Une réservation attend un centre absent', s: 'Réservation bloquée', k: 'w-pro' }); if (now('refus')) out.push({ t: 'Des demandes sont refusées', s: 'Demandes refusées', k: 'w-pro' });
  if (now('lent')) out.push({ t: 'La carte met trop de temps à s’ouvrir', s: 'Carte trop lente', k: 'w-pro' }); if (now('avis', 6)) out.push({ t: 'Une réponse est arrivée avant sa question', s: 'Réponse sans question', k: 'w-r2' });
  if (now('plat', 6)) out.push({ t: 'Un panier en a écrasé un autre', s: 'Panier écrasé', k: 'w-pro' }); else if (E.sites(g).some(k => c.nodes[k].pan.alt)) out.push({ t: 'Deux paniers en conflit', k: 'w-pro' }); if (now('vir')) out.push({ t: 'Un virement a été vu à moitié fait', s: 'Virement coupé en deux', k: 'w-pro' }); return out;
}
export const status5 = g => { const p = problems5(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s || p.t : g.c5.nodes.r1 ? 'Les copies suivent' : 'Tout le monde est servi'}</div>`; };

/* ---------- les demandes en direct ---------- */

export const legend5 = html`<div class="wl">${[['Réserver', '#1f9e80'], ['Lire', '#4b8ada'], ['Mauvaise réponse', '#d0504a']].map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export function live5(g, bare) {
  const c = g.c5, WIN = bare ? 16 : 11, X = t => Math.max(0, Math.min(100, (1 - (g.t - t) / WIN) * 100));
  return html`<div class="wv"><div class="hs live">${[0, 1, 2].map(i => html`<div class="hl"><b>${E.SITE['r' + i]}</b><div class="ht">${c.hs.filter(h => h.i === i && (h.b == null || h.b > g.t - WIN)).map(h => { const a = X(h.a), b = h.b == null ? 100 : X(h.b); return html`<div class="hb1 ${h.bad ? 'bad' : h.w ? 'ecr' : 'lir'} ${h.b == null ? 'run' : ''}" style="left:${a}%;width:${Math.max(0.6, b - a)}%"><span class=${h.code ? 'cd' : ''}>${h.code || (h.v ? E.name5(h.v) : '')}</span></div>`; })}</div></div>`)}</div>${bare ? nothing : legend5}</div>`;
}
