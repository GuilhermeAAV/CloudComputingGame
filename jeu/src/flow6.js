// Le schéma de l'équipe : les clients, les chefs, les ouvriers, et le tableau que tout le monde lit.
import { html, nothing } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const vid = k => 'v-' + k, TINT = { dem: ['Demandes', '#2fc4a2'], sig: ['« Je suis là »', '#8fa0ba'], lis: ['Questions', '#62b0ff'], ave: ['Le tableau prévient', '#f9c12f'], ver: ['Verrou', '#b79bff'], cpt: ['Comptes', '#f48fb1'], cfg: ['Prix', '#ffa45c'], not: ['Demandes notées', '#a9e2ff'], cre: ['Écrire son nom', '#e9eef7'] };
const secs = n => `${Math.ceil(n.down)} s`, crew = g => ['w0', 'w1', 'w2', 'w3', 'eq'].filter(k => g.c6.nodes[k]), who = l => l.map(w => (w[0] === 'w' ? +w[1] + 1 : 'nuit')).join(', ');
const locks = g => ['comptes', 'troupeau'].includes(E.STEPS[g.step].id);
// Les notes épinglées sur le tableau : [nom, contenu, état]
export function notes6(g) {
  const c = g.c6, b = c.b, L = b.lock, l = [['chef', b.chef ? E.WHO[b.chef] : 'personne', b.chef ? (E.up6(g, b.chef) ? '' : 'bad') : 'old']], num = n => String(n).padStart(2, '0');
  if (g.has.membres) l.push(['ouvriers', who(b.ouv) || 'aucun', '']);
  if (g.has.verrou) { const q = L.h ? [L.h, ...L.q] : L.q; l.push(['verrou', !q.length ? 'libre' : g.has.filev ? q.slice(0, 3).map(x => num(x.n)).join(', ') + (q.length > 3 ? '…' : '') : L.h ? E.nameOf(L.h.w) : 'libre', '']); }
  if (E.at6(g, 'prix6')) { l.push(['prix', c.cfg.p.join(', '), E.priceOk(g) ? '' : g.has.pret ? 'old' : 'bad']); if (g.has.pret) l.push(['prêt', b.ready ? 'oui' : 'effacée', b.ready ? '' : 'old']); } return l;
}
function places(g) {
  const n = g.c6.nodes, p = { cli: [0, 0.55], ca: [1, n.cb ? 0 : 0.55] }; if (n.cb) p.cb = [1, 1.15]; crew(g).forEach((k, i) => (p[k] = [3, i * 0.92]));
  if (n.zk) { const t = Math.max(0.5, (notes6(g).length * 21 - 2) / 58); p.zk = [2, 3.9 - t, t]; } if (E.at6(g, 'comptes')) p.cpt = [4, 1.2]; return p;
}
function wires(g) {
  const c = g.c6, n = c.nodes, l = [], known = E.known6(g), W = crew(g).filter(k => k !== 'eq'); for (const k of E.CHEFS) if (n[k]) { l.push(['cli', k, c.me[k] ? 0 : 1]); for (const w of W) if (c.me[k] || c.jobs.some(j => j.r[0] === k && j.r[1] === w)) l.push([k, w, known.includes(w) ? 0 : 1]); if (n.zk) l.push([k, 'zk']); }
  if (n.cb && !n.zk) l.push(['ca', 'cb', c.cut ? 'cut' : 0]); if (n.zk && (g.has.membres || E.STEPS[g.step].id === 'sonder')) for (const w of crew(g)) l.push(['zk', w]); if (E.at6(g, 'comptes')) for (const w of crew(g)) l.push([w, 'cpt']); return l;
}
function body(k, g) {
  const c = g.c6, b = c.b, n = c.nodes[k], L = E.leaders(g), wait = Object.keys(c.want).filter(w => b.lock.h?.w !== w);
  if (k === 'cli') { const a = c.att.length; return [`ext ${a > 3 ? 'bad' : ''}`, html`<b>${icon('dem')}Clients</b><small>${a > 1 ? `${a} attendent` : 'demandent un taxi'}</small>`]; }
  if (k === 'cpt') { const x = c.bill; return [x.length > 1 || x.some(x => x.bad) ? 'bad' : '', html`<b>${icon('book')}Comptes</b><small>${x.length > 1 || x.some(x => x.bad) ? 'Mélangés !' : x.length ? `${E.nameOf(x[0].w)} écrit` : 'Personne n’écrit'}</small>`]; }
  if (k === 'zk') { const up = E.boardUp(g), few = b.dn.length; return [`ct ${up ? '' : 'bad'}`, html`<b>${icon('board')}Tableau${few > 1 || !up ? html`<span class="sv" title="Ses serveurs">${b.dn.map((x, i) => html`<i class="${x > 0 ? 'ko' : ''} ${i === b.lead && !(b.el > 0) && x <= 0 ? 'ld' : ''}"></i>`)}</span>` : nothing}</b>${up ? html`${!g.has.watch && E.STEPS[g.step].id === 'sonder' ? html`<div class="br"><i style="width:${Math.round(Math.max(n.load, Math.min(1, n.q.length / 12)) * 100)}%;${n.load > 0.85 || n.q.length > 10 ? 'background:var(--red)' : ''}"></i></div>` : nothing}${notes6(g).map(([a, v, s]) => html`<div class="rw ${s}"><span>${a}</span><em>${v}</em></div>`)}` : html`<p class="dn">${b.el > 0 ? 'Il choisit un nouveau leader' : few > 1 ? 'Plus de majorité' : 'En panne'}</p>`}`]; }
  if (n.down > 0) return ['bad', html`<b>${icon('plug')}${E.WHO[k]}</b><small>En panne, ${secs(n)}</small>`];
  if (k[0] === 'c') { const me = L.includes(k); return [L.length > 1 && me ? 'bad' : me ? 'boss' : '', html`<b>${icon('crown')}${E.WHO[k]}</b><small>${c.slow?.k === k ? 'Répond lentement' : me ? (L.length > 1 ? 'Se croit seul chef' : 'Dirige l’équipe') : c.nodes.zk && !E.boardUp(g) ? 'Attend le tableau' : 'En réserve'}</small>`]; }
  const w = k === 'eq' ? wait.filter(x => x[0] === 'e').length : 0, holds = c.bill.some(x => (x.w[0] === 'e' ? 'eq' : x.w) === k);
  return ['', html`<b>${icon('server')}${E.WHO[k]}</b><small>${holds ? 'Écrit les comptes' : k === 'eq' ? (w ? `${w} attendent` : '6 ouvriers') : locks(g) && wait.includes(k) ? 'Attend le verrou' : c.wr.includes(k) ? 'Attend les prix' : n.q.length ? 'Cherche un taxi' : 'Libre'}</small>`];
}
export const { board: board6, frame: frame6 } = carte({
  cls: 'p6', pre: 'v-', st: g => g.c6, places, wires, body, bh: 50, vg: [7, 26], left: j => (j.r[1] === 'zk' && j.r[0][0] === 'w') || j.r[0] === 'cli', outer: new Set(), thin: new Set(), widths: { zk: 226 }, size: () => [158, 0, 54], tint: k => TINT[k][1], hot: n => n.load > 0.9 && n.q.length > 8,
  groups: () => [], kinds: g => { const id = E.STEPS[g.step].id, h = g.has; return ['dem', ...(g.c6.nodes.cb ? ['sig'] : []), ...(g.c6.nodes.zk ? ['cre'] : []), ...(g.c6.nodes.zk && !h.watch ? ['lis'] : []), ...(h.watch ? ['ave'] : []), ...(h.verrou && locks(g) ? ['ver'] : []), ...(E.at6(g, 'comptes') && id !== 'fin6' ? ['cpt'] : []), ...(E.at6(g, 'prix6') ? ['cfg'] : []), ...(g.c6.rush?.on ? ['not'] : [])].map(k => TINT[k]); },
});
// Ce qui cloche dans l'équipe.
export function problems6(g) {
  const c = g.c6, out = []; if (!c) return out; const L = E.leaders(g), now = (k, s = 5) => c.err?.k === k && g.t - c.err.t < s;
  if (c.nodes.zk && !E.boardUp(g)) out.push({ t: c.b.el > 0 ? 'Le tableau choisit un nouveau leader' : 'Le tableau est en panne', s: c.b.el > 0 ? 'Nouveau leader' : 'Tableau en panne', k: 'v-zk' });
  else if (c.b.dn.some(x => x > 0)) out.push({ t: 'Un serveur du tableau est en panne', s: 'Un serveur en panne', k: 'v-zk' });
  if (L.length > 1) out.push({ t: 'Deux chefs dirigent en même temps', s: 'Deux chefs !', k: 'v-cb' }); if (!L.length) out.push({ t: 'Plus personne ne dirige l’équipe', s: 'Pas de chef', k: vid(c.b.chef || 'ca') });
  for (const k of ['ca', 'cb', 'w0', 'w1', 'w2', 'w3']) if (c.nodes[k]?.down > 0) out.push({ t: `${E.WHO[k]} est en panne`, k: vid(k) });
  if (now('perdu')) out.push({ t: 'Des demandes partent chez un absent', s: 'Demandes perdues', k: 'v-w1' }); if (now('plein')) out.push({ t: 'Le tableau ne suit plus', k: 'v-zk' }); if (now('melange')) out.push({ t: 'Les comptes sont mélangés', s: 'Comptes mélangés', k: 'v-cpt' }); if (now('vain', 3)) out.push({ t: 'Des ouvriers sont réveillés pour rien', s: 'Réveillés pour rien', k: 'v-zk' }); if (now('prix')) out.push({ t: 'Un prix a été lu au milieu du changement', s: 'Mauvais prix', k: 'v-zk' }); return out;
}
export const status6 = g => { const p = problems6(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s || p.t : 'L’équipe tourne'}</div>`; };
export const chief = g => { const L = E.leaders(g); return L.length > 1 ? 'Deux !' : L.length ? E.WHO[L[0]] : 'Aucun'; };

/* ---------- qui est chef, et quand ---------- */
export const title6 = g => (locks(g) ? 'Qui est chef, et qui écrit' : 'Qui est chef, et quand');
export const legend6 = g => html`<div class="wl">${[['Dirige', '#1f9e80'], ...(locks(g) ? [['Écrit les comptes', '#4b8ada']] : []), ['Problème', '#d0504a']].map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export function live6(g, bare) {
  const c = g.c6, W = bare ? 38 : 26, X = t => Math.max(0, Math.min(100, (1 - (g.t - t) / W) * 100)), N = ['Chef A', 'Chef B', locks(g) ? 'Comptes' : 'Personne'];
  return html`<div class="wv"><div class="hs live">${N.map((n, i) => html`<div class="hl"><b>${n}</b><div class="ht">${c.hs.filter(h => h.l === i && (i < 2 || (h.code === 'Personne') !== locks(g)) && (h.b == null || h.b > g.t - W)).map(h => { const a = X(h.a), b = h.b == null ? 100 : X(h.b), t = i < 2 ? (h.bad ? 'Deux chefs' : 'Dirige') : h.code === 'Personne' ? 'Pas de chef' : h.code; return html`<div class="hb1 ${h.bad ? 'bad' : i === 2 ? 'lir' : 'ecr'} ${h.b == null ? 'run' : ''}" style="left:${a}%;width:${Math.max(0.6, b - a)}%"><span class="cd">${t}</span></div>`; })}</div></div>`)}</div>${bare ? nothing : legend6(g)}</div>`;
}
