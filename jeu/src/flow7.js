// Le schéma du grand calcul : le fichier, les lecteurs, l'échange, les compteurs, le rapport. Un rond a la couleur de son quartier : on voit les ronds se trier.
import { html, nothing, svg } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const COL = ['#f9c12f', '#3d8bff', '#e9eef7', '#2fc4a2'], S3 = ['#f9c12f', '#3d8bff', '#2fc4a2'], GREY = '#8fa0ba', RUE = '#b79bff';
const TINT = { q0: COL[0], q1: COL[1], q2: COL[2], q3: COL[3], s0: S3[0], s1: S3[1], s2: S3[2], rue: RUE, ord: GREY, sig: '#5f718e', lig: '#a9b6ca' };
const id = g => E.STEPS[g.step].id, num = x => String(x).replace('.', ','), mil = n => `${n}\u00a0000`, mio = n => `${n}\u00a0millions`, ask = g => g.c7.job?.q || g.c7.rap?.q || E.question(g);
const city = g => ['km', 'dis'].includes(ask(g)) || (id(g) === 'stations' && g.c7.rap?.q !== 'top');
// Le plan de la ville : chaque client a la couleur de la station la plus proche.
export function plan(C, a, { h = 80, pts = E.PTS } = {}) { return html`<svg class="ville" viewBox="0 0 100 64" style="height:${h}px" role="img" aria-label="Plan de la ville avec trois stations">${pts.map((p, i) => svg`<circle cx=${p[0]} cy=${p[1]} r="1.9" fill=${a ? S3[a[i]] : '#8fa0ba'}></circle>`)}${C.map((c, k) => svg`<g style="transform:translate(${c[0]}px,${c[1]}px)"><path d="M0 0C-2.500-4-4.500-5.500-4.500-8.500A4.500 4.500 0 014.500-8.500C4.500-5.500 2.500-4 0 0Z" fill=${S3[k]} stroke="#0f1728" stroke-width="1.200"></path><circle cx="0" cy="-8.500" r="1.500" fill="#0f1728"></circle></g>`)}</svg>`; }
export const LEFT = { nb: 'Clients par quartier', moy: 'Attente par quartier', top: 'Trois premières rues', dis: 'Marche jusqu’à la station', km: 'Marche jusqu’à la station', fin: 'Dix ans de courses' };
// Les lignes du rapport : [couleur, nom, valeur, état]
export function lines7(g) {
  const r = g.c7.rap; if (!r) return []; const sum = o => E.MAPS.map(m => o?.[m] ?? '…').join(' · ');
  if (r.q === 'par') return E.KEYS.map((n, k) => [COL[k], n, sum(r.v[k]), 'bad']);
  if (r.q === 'nb') return r.v.map((v, k) => [COL[k], E.KEYS[k], mio(v), '']);
  if (r.q === 'moy') return r.v.map((v, k) => [COL[k], E.KEYS[k], `${num(v)}\u00a0min`, !r.ok && Math.abs(v - E.truth(g, k).a) > 0.05 ? 'bad' : '']);
  if (r.q === 'top') return r.v.map(([n, v], i) => [RUE, `${i + 1}. ${n}`, mil(v), !r.ok && n !== E.TRUETOP[i][0] ? 'bad' : '']); return [];
}
function places(g) {
  const n = g.c7.nodes; if (!g.has.couper) return { fic: [0, 1], m0: [1, 1], rap: [2, 1] };
  const p = { fic: [0, 1.25, 0.22], rap: [4, 0.7, 1.36] }; E.readers(g).forEach((k, i) => (p[k] = [1, i * 0.92])); if (n.ech) { p.ech = [2, n.mai ? 1.5 : 1.22, 0.32]; p.r0 = [3, 0.75]; p.r1 = [3, 2]; } if (n.mai) p.mai = [2, 0]; return p;
}
function wires(g) {
  const n = g.c7.nodes, l = [], R = E.readers(g); if (!g.has.couper) return [['fic', 'm0'], ['m0', 'rap', 1]]; for (const m of R) { l.push(['fic', m, n.mai ? 1 : 0]); if (n.mai) l.push([m, 'mai', 1]); l.push([m, n.ech ? 'ech' : 'rap']); } if (n.ech) for (const r of E.REDS) l.push(['ech', r], [r, 'rap']); return l;
}
const keysOf = (g, k) => { const i = +k[1], q = ask(g); return q === 'top' ? (i ? 'Rien à faire' : 'Toutes les rues') : city(g) ? (i ? 'Station bleue' : 'Jaune et verte') : i ? 'Port et Plage' : 'Gare et Marché'; };
const lit = R => `Lit le morceau ${R.i + 1}`;
function body(k, g) {
  const c = g.c7, J = c.job, n = c.nodes[k], big = c.rush?.on;
  if (k === 'fic') { const T = J?.tk || []; return ['ext ct', html`<b>${icon('db')}Fichier</b><small>${big ? 'Dix ans de courses' : E.at7(g, 'bouchon') ? 'Un an de courses' : 'Six mois de courses'}</small>${!g.has.couper ? nothing : html`<span class="mcx">${T.length > 24 ? html`<span class="br"><i style="width:${T.filter(t => t.st === 2).length / T.length * 100}%"></i></span>` : (T.length ? T : Array.from({ length: E.pieces(g) }, () => ({ st: 0 }))).map(t => html`<i class="s${t.st}"></i>`)}</span>`}`]; }
  if (k === 'rap') {
    const r = c.rap, L = lines7(g), bad = r && !r.ok && !r.go, t = !g.has.couper ? 'Pas encore prêt' : big ? `Dans ${Math.ceil(E.REPORT_TIME - c.rush.t)} s` : !r ? 'En préparation' : r.q === 'gd' ? 'Livré à temps' : r.q === 'non' ? r.why : r.q === 'par' ? 'Quatre réponses !' : r.q === 'top' && bad ? 'Il manque Forge' : r.q === 'moy' && bad ? `Gare : vrai, ${num(Math.round(E.truth(g, 0).a * 10) / 10)}\u00a0min` : ['dis', 'km'].includes(r.q) ? `${r.v}\u00a0m à pied` : 'Accepté';
    return [`ct ${bad ? 'bad' : r?.ok ? 'okk' : ''}`, html`<b>${icon('file')}Rapport</b><small class="rs">${t}</small>${city(g) && !big ? plan(c.km.c, E.round7(c.km.c).a) : L.map(([col, a, v, s]) => html`<div class="rw ${s}"><span><i class="ky" style="background:${col}"></i>${a}</span><em>${v}</em></div>`)}`];
  }
  if (n.down > 0) return ['bad', html`<b>${icon('plug')}${E.WHO7[k]}</b><small>En panne, ${Math.ceil(n.down)} s</small>`];
  if (k === 'mai') return ['boss', html`<b>${icon('clip')}Maître</b><small>${J ? (J.end ? 'Attend le rapport' : (E.left7(g) ? `${E.left7(g)} ${E.left7(g) > 1 ? 'morceaux' : 'morceau'} à finir` : 'Tout est lu')) : 'Attend un calcul'}</small>`];
  if (k === 'ech') { const w = c.jobs.filter(j => j.m === 'pai' && j.r[j.i] === 'ech' && j.ph === 'q').length; return [`ct ${w > 14 && !big ? 'bad' : ''}`, html`<b>${icon('mix')}Échange</b><small>${city(g) ? 'Trie par station' : ask(g) === 'top' ? 'Réunit les rues' : 'Trie par quartier'}</small><small class=${w > 14 && !big ? 'rd' : ''}>${w ? `${w} en attente` : 'Libre'}</small>`]; }
  if (k[0] === 'r') return ['', html`<b>${icon('sum')}${E.WHO7[k]}</b><small>${keysOf(g, k)}</small>`];
  if (!g.has.couper) return [c.mem > 0.8 ? 'bad' : '', html`<b>${icon('server')}Ton ordinateur</b><div class="br"><i style="width:${Math.round(c.mem * 100)}%"></i></div><small>${Math.round(c.mem * 12)}\u00a0% du fichier lu</small>`];
  const R = c.run[k], slow = c.slow?.k === k && R; return [slow ? 'bad' : '', html`<b>${icon('book')}${E.WHO7[k]}</b>${R ? html`<div class="br thin"><i class=${R.dup ? 'dup' : ''} style="width:${Math.round(R.p * 100)}%"></i></div>` : nothing}<small>${R ? (slow ? `Très lent, morceau ${R.i + 1}` : R.dup ? `Copie du morceau ${R.i + 1}` : lit(R)) : J && !c.nodes.mai && J.tk.length ? 'A fini, attend' : 'Libre'}</small>`];
}
export const { board: board7, frame: frame7 } = carte({
  cls: 'p7', pre: 'u-', st: g => g.c7, places, wires, body, bh: 60, vg: [6, 26], outer: new Set(), thin: new Set(), widths: { ech: 158, mai: 158, rap: 192, fic: 158 }, air: { 1: 46 }, size: () => [156, 0, 34], tint: k => TINT[k], hot: () => false, left: j => j.r[j.i + 1] === 'rap', groups: () => [],
  tag: j => (j.m !== 'pai' || j.i !== 0 ? '' : j.ru != null ? E.RUES[j.ru] : j.a != null ? `${num(Math.round(j.a * 10) / 10)} min` : j.v != null && j.q[0] !== 's' ? `${j.n} × ${num(Math.round(j.v / j.n * 10) / 10)} min` : j.n > 1 ? `× ${j.n}` : ''),
  kinds: g => { const q = ask(g), h = g.has; if (!h.couper) return [['Lignes du fichier', TINT.lig]]; return [...(city(g) ? ['jaune', 'bleue', 'verte'].map((n, k) => [`Station ${n}`, S3[k]]) : q === 'top' ? [['Une rue et ses clients', RUE]] : E.KEYS.map((n, k) => [n, COL[k]])), ...(h.grouper && !h.resumer ? [['1 rond = 1 million de clients', 'none']] : []), [h.maitre ? 'Ordres du maître' : 'Morceau à lire', GREY], ...(h.maitre ? [['« Je suis là »', TINT.sig]] : [])]; },
});
// Ce qui cloche dans le calcul.
export function problems7(g) {
  const c = g.c7, out = []; if (!c) return out; const now = (k, s = 6) => c.err?.k === k && g.t - c.err.t < s, w = c.nodes.ech?.q.length || 0;
  if (!g.has.couper && !E.up7(g, 'm0')) out.push({ t: 'Ton ordinateur n’a plus de mémoire', s: 'Mémoire pleine', k: 'u-m0' });
  for (const k of E.MAPS) if (g.has.couper && c.nodes[k]?.down > 0) out.push({ t: `${E.WHO7[k]} est en panne`, k: 'u-' + k });
  if (c.slow && c.run[c.slow.k]) out.push({ t: `${E.WHO7[c.slow.k]} est très lent`, k: 'u-' + c.slow.k });
  if (w > 14 && !c.rush?.on) out.push({ t: 'L’échange est encombré', k: 'u-ech' });
  if (now('quatre')) out.push({ t: 'Le rapport donne quatre réponses', s: 'Quatre réponses', k: 'u-rap' }); if (now('tard')) out.push({ t: 'La mairie a refusé : rapport en retard', s: 'Rapport en retard', k: 'u-rap' }); if (now('faux')) out.push({ t: 'La mairie a refusé : rapport faux', s: 'Rapport faux', k: 'u-rap' }); if (now('loin')) out.push({ t: 'Les stations sont trop loin des clients', s: 'Stations trop loin', k: 'u-rap' }); if (now('bloque')) out.push({ t: 'Un morceau n’a jamais été lu', s: 'Il manque un morceau', k: 'u-fic' }); return out;
}
export const status7 = g => { const p = problems7(g)[0], c = g.c7, J = c.job; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s || p.t : !J ? 'Prochain calcul bientôt' : c.rush?.on ? 'Le grand rapport' : c.km.n && J.q === 'km' && !c.km.stable ? `Tour ${c.km.n + 1}` : 'Calcul en cours'}</div>`; };

/* ---------- qui lit quoi, et quand ---------- */
export const title7 = 'Qui lit quel morceau';
export const legend7 = g => html`<div class="wl">${[['Lit', '#4b8ada'], ...(g.has.secours ? [['Copie de secours', '#d9a21b']] : []), ...(g.has.grouper ? [['Additionne', '#1f9e80']] : []), ['Panne', '#d0504a']].map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export function live7(g, wide) {
  const c = g.c7, W = 26, X = t => Math.max(0, Math.min(100, (1 - (g.t - t) / W) * 100)), N = g.has.couper ? [...E.MAPS.map(m => E.WHO7[m]), ...(g.has.grouper ? ['Compteurs'] : [])] : ['Ordinateur'];
  return html`<div class="wv"><div class="hs live">${N.map((n, i) => html`<div class="hl"><b>${n}</b><div class="ht">${c.hs.filter(h => h.l === i && (h.b == null || h.b > g.t - W)).map(h => { const a = X(h.a), b = h.b == null ? 100 : X(h.b); return html`<div class="hb1 ${h.bad ? 'bad' : i === 4 ? 'ecr' : h.dup ? 'dbl' : 'lir'} ${h.b == null ? 'run' : ''}" style="left:${a}%;width:${Math.max(0.6, b - a)}%"><span class=${h.code.length > 3 ? 'cd' : ''}>${h.code}</span></div>`; })}</div></div>`)}</div>${wide ? nothing : legend7(g)}</div>`;
}
