// Le schéma de la livraison : des programmes, et un rond par message.
import { html, nothing } from 'lit-html';
import { carte, dots, load } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const TINT = { cmd: ['Commandes', '#2fc4a2'], photo: ['Photos', '#a182f5'], fact: ['Factures', '#f9c12f'], suivi: ['Suivi du repas', '#62b0ff'], msg: ['Messages', '#e9eef7'], rep: ['Réponse au client', '#8fe3cd'] };
const OUTER = { cli: ['Clients', 'dem'], chn: ['Pizzerias', 'api'], rest: ['Restaurants', 'resto'], scoot: ['Scooters', 'scooter'] };
const xid = k => 'x-' + k;

function places(g) {
  const h = g.has, p = { cli: [0, h.micro ? 0.5 : h.api ? 0 : 0.5], scoot: [9, 0.5] };
  if (h.api) p.chn = [0, h.micro ? 1.5 : 1]; if (E.photos(g)) p.rest = [0, h.micro ? 2.8 : 2.1];
  if (!h.micro) { if (h.site) p.site = [2, 0.5]; if (h.fn) p.fn = [2, 2.1]; if (h.worker) { p.file = [3, 1.6]; p.fact = [4, 1.6]; } return p; }
  Object.assign(p, { cmd: [2, 0.9], paie: [2, 1.9], livr: [4, 0], msg: [4, 1], fact: [4, 2], fn: [2, 2.9] }); if (h.gw) p.gw = [1, 0.9]; if (h.bus) p.bus = [3, 1, 1]; else p.file = [3, 2]; return p;
}
function wires(g) {
  const h = g.has, l = [], src = ['cli', ...(h.api ? ['chn'] : [])];
  if (!h.micro) { if (!h.site) return [['cli', 'scoot', 1]]; for (const x of src) l.push([x, 'site']); l.push(['site', 'scoot'], ['rest', h.fn ? 'fn' : 'site']); if (h.worker) l.push(['site', 'file'], ['file', 'fact']); return l; }
  for (const x of src) l.push([x, h.gw ? 'gw' : 'cmd']); if (h.gw) l.push(['gw', 'cmd'], ['gw', 'livr', 0, 1]); else l.push(['cli', 'livr', 0, 1]);
  l.push(['cmd', 'paie'], ['livr', 'scoot'], ['rest', 'fn']); if (h.bus) l.push(['cmd', 'bus'], ['bus', 'livr'], ['bus', 'msg'], ['bus', 'fact']); else l.push(['cmd', 'livr'], ['cmd', 'msg'], ['cmd', 'file'], ['file', 'fact']); return l;
}
function body(k, g) {
  const n = g.c2.nodes[k], X = E.NODES[k];
  if (OUTER[k]) { const [t, ic] = OUTER[k], s = { cli: g.has.site ? 'Site et appli' : 'Au téléphone', chn: 'Par l’API', rest: 'Leurs photos', scoot: `${g.c2.riders.length - E.freeRiders(g)} sur ${g.c2.riders.length} en route` }[k]; return [k === 'scoot' && E.readyOrders(g) > 3 ? 'bad' : 'ext', html`<b>${icon(ic)}${t}</b><small>${s}</small>`]; }
  if (k === 'fn') return ['', html`<b>${X.n}<em>fonction</em></b><small>${n.q.length ? `${n.q.length} en marche` : 'Elle dort'}</small>`];
  if (X.hold) { const l = E.held(g, k), t = k === 'bus' ? ['livr', 'msg', 'fact'] : ['fact']; return [k, html`<b>${X.n}</b>${t.map(x => dots(l.filter(j => j.r[j.i + 1] === x), j => TINT[j.k][1]))}`]; }
  if (X.pass) return ['', html`<b>${X.n}</b><small>Porte unique</small>`];
  const down = n.down > 0, boot = down && n.boot;
  return [down && !boot ? 'bad' : boot ? 'boot' : E.busy2(n) ? 'bad' : '', html`${down ? html`<b>${X.n}</b><small>${boot ? `Redémarre, ${Math.ceil(n.down)} s` : 'En panne'}</small>` : load(X.n, n)}${g.has.mesh && E.INNER.includes(k) ? html`<s class="px" title="Proxy"></s>` : nothing}`];
}
export const { board: board2, frame: frame2 } = carte({
  cls: 'p2', pre: 'x-', st: g => g.c2, places, wires, body, outer: new Set(Object.keys(OUTER)), thin: new Set(['gw', 'bus', 'file']), size: g => (g.has.micro ? [138, 102, 32] : [146, 110, 42]), tint: k => TINT[k][1], hot: n => E.busy2(n), frame: () => ['paas', 'paas', 'Plateforme', 'PaaS'],
  kinds: g => ['cmd', ...(E.photos(g) ? ['photo'] : []), ...(g.has.worker ? ['fact'] : []), ...(g.has.micro ? ['suivi'] : []), ...(g.has.bus ? ['msg'] : [])].map(k => TINT[k]),
});
// Ce qui cloche dans la livraison. « k » : le bloc à ouvrir.
export function problems2(g) {
  const c = g.c2, out = []; if (!c || !g.has.site) return out; const now = k => c.err?.k === k && g.t - c.err.t < 6;
  for (const k in c.nodes) { const n = c.nodes[k]; if (n.down > 0) out.push({ t: n.boot ? (k === 'site' ? 'Le site redémarre' : `Le service ${E.NODES[k].n} redémarre`) : 'Le service Messages est en panne', k: xid(k) }); }
  if (now('401')) out.push({ t: 'Des clients sont refusés : erreur 401', k: 'x-site' }); if (now('404')) out.push({ t: 'L’appli ne trouve plus « Livreurs » : erreur 404', k: 'x-cli' });
  if (now('net')) out.push({ t: 'Un appel entre deux services s’est perdu', k: 'x-cmd' }); if (now('rep')) out.push({ t: 'Une réponse n’est pas arrivée au client', k: 'x-cli' });
  for (const k in c.nodes) if (E.busy2(c.nodes[k])) out.push({ t: k === 'site' ? 'Le site sature' : `Le service ${E.NODES[k].n} sature`, k: xid(k) });
  const f = g.has.worker ? c.jobs.filter(j => j.ph === 'hold' && j.r.at(-1) === 'fact').length : 0; if (f > 25) out.push({ t: `${f} factures attendent`, k: 'x-fact' });
  if (E.readyOrders(g) > 3) out.push({ t: 'Plus assez de scooters libres', k: 'x-scoot' }); return out;
}
export const status2 = g => { const p = problems2(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.t : g.has.site ? 'Toutes les commandes passent' : 'Tu envoies les scooters à la main'}</div>`; };
