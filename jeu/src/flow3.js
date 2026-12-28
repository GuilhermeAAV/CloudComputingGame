// Le schéma des données : des services, des bases, et un rond par demande.
import { html, nothing } from 'lit-html';
import { carte, load } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const COPY = ['Événements et copies', '#e9eef7'];
const TINT = { ecr: ['Commandes', '#2fc4a2'], lire: ['Menus', '#62b0ff'], gps: ['Positions', '#a182f5'], img: ['Photos', '#f9c12f'], che: ['Recherches', '#f2933b'], his: ['Mes commandes', '#a9e2ff'], fic: ['Vidéos', '#f48fb1'], evt: COPY, cop: COPY, rejeu: COPY, meta: COPY };
const OUTER = { vil: ['Clients', 'villes'], gps: ['Scooters', 'scooter'], res: ['Restaurants', 'resto'] };
const yid = k => 'y-' + k, N = g => g.c3.nodes;

function places(g) {
  const n = N(g), h = g.has, p = {};
  if (!h.sql) return n.cmd2 ? { vil: [0, 0.5], cmd: [1, 0], cmd2: [1, 1], dis: [2, 0], dis2: [2, 1] } : { vil: [0, 0], cmd: [1, 0], dis: [2, 0] };
  if (!h.shard) return n.sec ? { vil: [0, 1], cmd: [1, 1], sql: [2, 0], sec: [3, 1] } : { vil: [0, 0], cmd: [1, 0], sql: [2, 0] };
  const push = n.bus && !h.es; // avant le journal, l'annonce passe au-dessus de la base
  p.vil = [0, n.bus ? 1 : 0.15]; p.cmd = [1, push ? 0.55 : 0.15]; p.sql = [2, push ? 0.42 : 0, 0.32];
  let r = n.bus ? 1.8 : 1.4; for (const k of ['doc', 'obj', 'kv']) if (n[k]) p[k] = [2, r++];
  if (E.at3(g, 'positions')) p.gps = [0, n.kv ? p.kv[1] : 1.4]; if (E.at3(g, 'fichiers')) p.res = [0, p.obj[1]];
  if (n.bus) { p.bus = [3, push ? 0 : 0.15]; p.livr = [4, 0]; } if (n.vue) p.vue = [4, 1]; return p;
}
function wires(g) {
  const n = N(g), h = g.has, l = [['vil', 'cmd']];
  if (!h.sql) { l.push(['cmd', 'dis']); if (n.cmd2) l.push(['vil', 'cmd2'], ['cmd2', 'dis2']); return l; }
  l.push(['cmd', 'sql']); if (n.sec) l.push(['cmd', 'sec'], ['sql', 'sec']);
  if (E.at3(g, 'positions')) l.push(['gps', n.kv ? 'kv' : 'cmd']); if (n.obj) l.push(['vil', 'obj']); if (n.doc) l.push(['vil', 'doc']);
  if (E.at3(g, 'fichiers')) { l.push(['res', 'obj']); if (h.chunks) l.push(['res', 'cmd']); }
  if (n.bus) l.push(h.es ? ['sql', 'bus'] : ['cmd', 'bus', 0, 1], ['bus', 'livr']); if (n.vue) l.push(['bus', 'vue'], ['vil', 'vue']); return l;
}
// Une petite barre par machine : on voit laquelle travaille.
const lanes = n => html`<div class="lns">${(n.ll?.length === n.n ? n.ll : Array(n.n).fill(0)).map(v => html`<div class="br"><i style="width:${Math.round(v * 100)}%"></i></div>`)}</div>`;
const many = (n, t) => html`<div class="hd"><b>${t}</b>${n.n > 1 ? html`<em class="cp">×${n.n}</em>` : nothing}</div>${lanes(n)}`;
export const kept = (g, k) => { const c = g.c3[k] || 0; return `${c} ${c > 1 ? 'commandes' : 'commande'}`; };
function body(k, g) {
  if (OUTER[k]) { const [t, ic] = OUTER[k]; return ['ext', html`<b>${icon(ic)}${t}</b><small>${{ vil: 'De cinq villes', gps: 'Leurs positions', res: 'Leurs vidéos' }[k]}</small>`]; }
  const n = N(g)[k], X = E.STORES[k], bad = E.busy3(n) ? 'bad' : '';
  if (n.down > 0) return ['bad', html`<b>${X.n}</b><small>En panne, ${Math.ceil(n.down)} s</small>`];
  if (k === 'dis' || k === 'dis2') return [g.t - (g.c3.err?.k === 'absent' ? g.c3.err.t : -99) < 2 ? 'bad' : 'stk', html`<b>${icon('db')}${X.n}</b><small>${kept(g, k)}</small>`];
  if (k === 'sql') return [bad || (g.c3.mv > 0 ? 'boot' : ''), html`${many(n, X.n)}<small>${g.c3.mv > 0 ? `Déménagement, ${Math.ceil(g.c3.mv)} s` : g.has.es ? 'Journal' : g.has.shard ? `${n.n} morceaux` : n && g.has.repl ? 'Primaire' : 'Toutes les données'}</small>`];
  if (k === 'kv') return [bad, html`${many(n, X.n)}<small>Clé/valeur</small>`];
  if (k === 'doc') return [bad, load(X.n, n, html`<small>Documents</small>`)];
  if (k === 'obj') return ['stk', html`<b>${icon('db')}${E.at3(g, 'fichiers') ? 'Fichiers' : X.n}</b><small>Stockage objet</small>`];
  if (k === 'bus') return ['', html`<b>${X.n}</b><small>Événements</small>`];
  if (k === 'vue') return [bad, html`<b>${X.n}</b><small>Page déjà prête</small>`];
  if (k === 'livr') return ['', html`<b>${X.n}</b><small>${g.c3.replay === 1 ? 'Relit le journal' : 'À jour'}</small>`];
  return [bad, load(X.n, n)];
}
export const { board: board3, frame: frame3 } = carte({
  cls: 'p3', pre: 'y-', st: g => g.c3, places, wires, body, outer: new Set(Object.keys(OUTER)), thin: new Set(['bus']), tint: k => TINT[k][1], hot: n => E.busy3(n), frame: g => ['base', 'db', 'Tes données', g.has.sql ? 'services et bases' : N(g).cmd2 ? 'deux VM, deux disques' : 'une VM et son disque'],
  size: g => (g.has.shard ? [146, 104, 34] : [170, 110, 60]),
  kinds: g => { const a = id => E.at3(g, id); return ['ecr', ...(a('base') ? ['lire'] : []), ...(a('positions') ? ['gps'] : []), ...(a('objets') ? ['img'] : []), ...(a('familles') ? ['che'] : []), ...(a('fichiers') ? ['fic'] : []), ...(a('cqrs') ? ['his'] : []), ...(g.has.repl && !g.has.shard ? ['cop'] : a('double') ? ['evt'] : [])].map(k => (k === 'cop' ? ['Copies', COPY[1]] : k === 'evt' ? ['Événements', COPY[1]] : k === 'lire' && !a('lectures') ? ['Suivi', TINT.lire[1]] : TINT[k])); },
});
// Ce qui cloche dans les données. « k » : le bloc à ouvrir.
export function problems3(g) {
  const c = g.c3, out = []; if (!c) return out; const n = c.nodes, now = k => c.err?.k === k && g.t - c.err.t < 6;
  if (n.cmd.down > 0) out.push({ t: 'La VM de « Commandes » s’est arrêtée', k: 'y-cmd' }); if (n.livr?.down > 0) out.push({ t: '« Livreurs » est en panne', k: 'y-livr' });
  if (now('absent')) out.push({ t: 'Des clients ne retrouvent pas leur commande', k: 'y-dis2' }); if (now('oubli')) out.push({ t: 'Une commande payée n’a pas été annoncée', k: 'y-cmd' });
  if (c.mv > 0) out.push({ t: 'La base déménage : elle est très lente', k: 'y-sql' });
  for (const k in n) if (k !== 'livr' && E.busy3(n[k])) out.push({ t: { sql: 'La base SQL sature', sec: 'Les secondaires saturent' }[k] || `« ${E.STORES[k].n} » sature`, k: yid(k) });
  if (!g.has.chunks && c.jobs.filter(j => j.k === 'fic').length > 2) out.push({ t: 'Un restaurant renvoie toute sa vidéo', k: 'y-res' }); return out;
}
export const status3 = g => { const p = problems3(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.t : 'Toutes les demandes passent'}</div>`; };
// Où chaque donnée est rangée aujourd'hui, et si c'est le bon endroit. [donnée, endroit, ça coince]
export function where(g) {
  const h = g.has, a = id => E.at3(g, id), k = g.c3.nodes.sql?.n, base = h.sql ? 'Base SQL' : h.ebs ? 'Disque persistant' : 'Disque de la VM', bad = (id, x) => a(id) && !h[x], l = [];
  l.push(['Commandes', h.es ? 'Journal, base SQL' : h.shard ? `Base SQL, ${k} morceaux` : base, !h.ebs && g.c3.crash > 0]);
  if (h.sql) l.push(['Menus', h.doc ? 'Base de documents' : h.repl && !h.shard ? 'Secondaires' : base, bad('familles', 'doc')]);
  if (a('positions')) l.push(['Positions', h.kv ? 'Base clé/valeur' : base, !h.kv]); if (a('objets')) l.push(['Photos', h.obj ? 'Stockage objet' : base, !h.obj]);
  if (a('fichiers')) l.push(['Vidéos', h.chunks ? 'Objets, en morceaux' : 'Stockage objet, en entier', !h.chunks]); if (a('cqrs')) l.push(['Page client', h.cqrs ? 'Vue toute prête' : 'Trois lectures', !h.cqrs]); return l;
}
