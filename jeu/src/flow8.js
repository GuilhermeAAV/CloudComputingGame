// Les deux schémas du chapitre 8 : quatre machines qui gardent leurs données en mémoire, puis le direct, client par client.
import { html, nothing, svg } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { plan } from './flow7.js';
import { icon } from './icons.js';

const COL = ['#f9c12f', '#3d8bff', '#e9eef7', '#2fc4a2'], S3 = ['#f9c12f', '#3d8bff', '#2fc4a2'], REP = '#c79bff';
const TINT = { q0: COL[0], q1: COL[1], q2: COL[2], q3: COL[3], s0: S3[0], s1: S3[1], s2: S3[2], dsk: '#8fa0ba', res: '#e9eef7', sos: '#ff5d52', rep: REP, img: REP };
const id = g => E.STEPS[g.step].id, num = (x, d = 1) => x.toFixed(d).replace('.', ','), sec = x => `${num(x)}\u00a0s`;
const totals = g => E.at8(g, 'zero'), slowWrite = g => E.heavy(g);
export const DAY = v => E.HOURS[v];
function places(g) {
  if (!E.live(g)) return { dis: [0, 1.2, 0.3], ...Object.fromEntries(E.MACH.map((k, i) => [k, [1, i * 0.95]])), ras: [2, 1.25, 0.2], rap: [3, 0.75, 1.3] };
  const C = E.counters(g), n = C.length, L = g.has.flux ? 2 : 1, mid = 1.35, p = { tel: [0, mid], jou: [1, mid - 0.15, 0.3], ecr: [4, g.has.marques ? 0 : 0.6, 1.5] };
  for (let i = 0; i < L; i++) p['l' + i] = [2, L === 1 ? mid : 0.72 + i * 1.26]; C.forEach((k, i) => (p[k] = [3, n === 1 ? mid : n === 2 ? 0.72 + i * 1.26 : i * 0.9])); if (g.has.marques) p.sto = [4, 2.7]; return p;
}
function wires(g) {
  const l = []; if (!E.live(g)) { for (const m of E.MACH) l.push(['dis', m, 1], [m, 'ras']); l.push(['ras', 'rap']); return l; }
  l.push(['tel', 'jou']); for (const x of g.has.flux ? E.LECT : ['l0']) { l.push(['jou', x]); for (const k of E.counters(g)) l.push([x, k]); } for (const k of E.counters(g)) { l.push([k, 'ecr']); if (g.has.marques) l.push([k, 'sto', 1]); } return l;
}
const rows = l => l.map(([col, n, v, bad]) => html`<div class="rw ${bad ? 'bad' : ''}"><span><i class="ky" style="background:${col}"></i>${n}</span><em>${v}</em></div>`);
const memBar = (g, k) => { const c = g.c8; let v = c.lst[k] || 0; c.own.forEach((o, i) => { if (o === k) v += 0.4 * c.mem[i]; }); return Math.min(1, v); };
function answer(g) {
  const c = g.c8, r = c.rap, J = c.job, i = id(g), q = J?.q || r?.q; const bad = r && !r.ok && !J, ok = r?.ok && !J;
  const t = J ? (J.q === 'km' || J.q === 'rang' ? `Tour ${J.r}` : 'En préparation') : !r ? 'En préparation' : r.q === 'non' ? r.why : r.q === 'arr' ? 'Trois à égalité' : `Prêt en ${r.d}\u00a0s`;
  const map = q === 'km' || (!J && r?.q === 'non' && i !== 'etapes'), pts = E.pts8(c.km.v);
  return [`ct ${bad ? 'bad' : ok ? 'okk' : ''}`, html`<b>${icon('file')}Réponse</b><small class="rs">${map ? `${DAY(c.km.v)} · ` : ''}${t}</small>${map ? plan(c.km.c, E.round7(c.km.c, pts).a, { pts }) : q === 'rang' ? rows(E.KEYS.map((n, k) => [COL[k], n, num(J ? c.rk[k] : r.v[k], 2)])) : q === 'arr' && !J && r ? rows(E.KEYS.map((n, k) => [COL[k], n, r.v[k], k])) : q === 'ask' && r?.q === 'ask' && !J ? html`<strong class="big8">${r.v}\u00a0000</strong><small class="wr8">clients de nuit, au Port, après plus de 10 min d’attente</small>` : nothing}`];
}
function body(k, g) {
  const c = g.c8, n = c.nodes[k], J = c.job;
  if (k === 'dis') return ['ext ct', html`<b>${icon('db')}Disques</b><small>Un an de courses</small><small class="rs">${E.MACH.some(m => c.run[m]?.ph === 'lit') ? 'En lecture' : 'Au repos'}</small>`];
  if (k === 'rap') return answer(g);
  if (k === 'ras') return ['ct', html`<b>${icon('mix')}Échange</b><small>${J?.q === 'km' || !J ? 'Trie par station' : 'Trie par quartier'}</small><small>${n.q.length ? `${n.q.length} en attente` : 'Libre'}</small>`];
  if (k === 'tel') return ['ext', html`<b>${icon('dem')}Clients</b><small>${c.rush?.on && E.rate8(g) > 9 ? 'Le festival' : c.pk ? 'Sortie de concert' : 'Appellent un taxi'}</small>`];
  if (k === 'jou') { const w = E.live(g) ? E.unread(g) : 0; return [`ct ${w > 12 && !(E.mode8(g) !== 'flux') ? 'warm' : ''}`, html`<b>${icon('book')}Journal</b><small>Tout, dans l’ordre</small><small>${c.stop > 0 ? 'Attend la reprise' : w ? `${w} à lire` : 'Tout est lu'}</small>`]; }
  if (k === 'sto') return ['', html`<b>${icon('save')}Stockage</b><small>${c.pend && slowWrite(g) && c.jobs.some(j => j.m === 'img') ? `Reçoit la photo ${c.pend.e}` : c.good.e ? `Photo ${c.good.e}, il y a ${Math.round(g.t - c.good.t)}\u00a0s` : 'Pas encore de photo'}</small>`];
  if (k === 'ecr') {
    const S = c.scr, late = c.lag > (c.rush?.on ? 10 : 9), wrong = totals(g) && !g.has.marques && c.hit; const lim = c.rush?.on ? `Retard ${sec(c.lag)} sur ${E.LAGMAX}` : `Retard : ${sec(c.lag)}`;
    const al = S.sos && g.t - S.sos.t < 5; return [`ct ${al ? (S.sos.d > E.SOSMAX ? 'bad' : 'okk') : wrong || late ? 'bad' : ''}`, html`<b>${icon('board')}Écran</b><small class="rs">${al ? `Alarme vue en ${sec(S.sos.d)}` : lim}</small>${rows(E.KEYS.map((q, i) => [COL[i], q, totals(g) ? S.tot[i] : !g.has.lots ? E.MORNING[i] + S.tot[i] : E.recent(g, i), wrong && c.tot[i] < c.vrai[i] - 6]))}<small class="cap8">${totals(g) ? 'depuis le début de la soirée' : g.has.lots ? 'dix dernières secondes' : 'depuis ce matin'}</small>`];
  }
  if (n.down > 0) return ['bad', html`<b>${icon('plug')}${E.WHO8[k]}</b><small>En panne, ${Math.ceil(n.down)}\u00a0s</small>`];
  if (k[0] === 'l') {
    const m = E.mode8(g), slow = g.t - (c.br[k] ?? -9) < 0.7; if (m !== 'flux') return ['', html`<b>${icon(m === 'gros' ? 'server' : 'image')}${m === 'gros' ? 'Grand calcul' : 'Petits lots'}</b><div class="br thin"><i style="width:${Math.round((1 - Math.max(0, c.lt) / (m === 'gros' ? 14 : 3)) * 100)}%"></i></div><small>Prochain dans ${Math.max(1, Math.ceil(c.lt))}\u00a0s</small>`];
    return [slow ? 'warm' : '', html`<b>${icon('book')}${E.WHO8[k]}</b><small>${c.stop > 0 ? 'Revient en arrière' : slow ? 'Freinée' : 'Lit le journal'}</small>`];
  }
  if (k[0] === 'k') { const w = n.q.length, al = c.al[k]; return [w >= 7 && !g.has.vanne ? 'bad' : al ? 'mark' : '', html`<b>${icon('sum')}${E.WHO8[k]}</b><small>${al ? 'Attend l’autre repère' : w > 2 ? `${w} en attente` : E.KEYS.filter((_, q) => E.owner(g, q) === k).join(' et ').replace('Gare et Port et Marché et Plage', 'Les quatre quartiers')}</small>`]; }
  const R = c.run[k], v = memBar(g, k), mine = c.own.filter(o => o === k).length; // une machine
  return [v > 0.97 && c.lst[k] ? 'bad' : '', html`<b>${icon('server')}${E.WHO8[k]}</b><div class="br mem ${v > 0.9 && c.lst[k] ? 'hot' : ''}"><i style="width:${Math.round(v * 100)}%"></i></div><small>${R ? (R.ph === 'lit' ? (R.re ? `Relit la part ${R.i + 1}` : 'Lit le disque') : J?.q === 'ask' ? (g.has.recette ? 'Tout en un passage' : `Étape ${R.op + 1} : ${E.OPS[R.op].toLowerCase()}`) : 'Calcule') : c.lst[k] ? 'Mémoire pleine' : v > 0.35 ? (mine > 1 ? 'Garde deux parts' : `Garde la part ${c.own.indexOf(k) + 1}`) : 'Mémoire vide'}</small>`];
}
export const { board: board8, frame: frame8 } = carte({
  cls: 'p8', pre: 't-', st: g => g.c8, places, wires, body, bh: 60, vg: [6, 26], outer: new Set(), thin: new Set(), widths: { dis: 150, ras: 156, rap: 212, ecr: 196, sto: 196, tel: 128, jou: 146, l0: 146, l1: 146, k0: 158, k1: 158, k2: 158, k3: 158 }, size: () => [156, 0, 34], tint: k => TINT[k], hot: () => false, groups: () => [], left: j => j.m === 'maj',
  tag: j => (j.m === 'pai' ? (j.v != null && j.q !== 'n' && j.k[0] === 'q' ? `+ ${num(j.v, 2)}` : j.q === 'n' ? `${j.n}\u00a0000` : '') : j.m === 'ev' && j.n > 1 && j.i === 1 ? `× ${j.n}` : j.q === 4 && j.m !== 'maj' ? 'Alarme' : j.m === 'img' && j.r[0] === 'k0' ? (j.big ? 'Tous les points' : 'Photo') : ''),
  kinds: g => { const c = g.c8; if (!E.live(g)) { const q = c.job?.q || c.rap?.q; return [['Lu sur le disque', TINT.dsk], ...(q === 'ask' ? [['Clients trouvés', COL[1]]] : ['arr', 'rang'].includes(q) ? E.KEYS.map((n, k) => [`Vers ${n}`, COL[k]]) : ['jaune', 'bleue', 'verte'].map((n, k) => [`Station ${n}`, S3[k]]))]; } return [...E.KEYS.map((n, k) => [n, COL[k]]), ...(id(g) === 'alarme' ? [['Alarme', TINT.sos]] : []), ...(g.has.marques ? [['Repère et photo', REP]] : [])]; },
});
// Ce qui cloche.
export function problems8(g) {
  const c = g.c8, out = []; if (!c) return out; const now = (k, s = 6) => c.err?.k === k && g.t - c.err.t < s;
  for (const k of [...E.MACH, ...E.CPT]) if (c.nodes[k]?.down > 0) out.push({ t: `${E.WHO8[k]} est en panne`, k: 't-' + k });
  if (!E.live(g)) { if (now('tard8')) out.push({ t: 'La réponse est arrivée trop tard', s: 'Trop tard', k: 't-rap' }); if (now('memplein')) out.push({ t: 'Les machines n’ont plus de mémoire', s: 'Mémoire pleine', k: 't-e0' }); if (now('egalite')) out.push({ t: 'Trois quartiers à égalité', s: 'Égalité', k: 't-rap' }); return out; }
  if (now('plein8', 3)) out.push({ t: `${c.gone} ${c.gone > 1 ? 'clients perdus' : 'client perdu'} en route`, s: 'Clients perdus', k: 't-k0' }); if (now('sos')) out.push({ t: 'Une alarme est arrivée trop tard', s: 'Alarme en retard', k: 't-ecr' });
  if (g.has.lots ? c.lag > 9 : c.lag > 11) out.push({ t: `L’écran a ${Math.round(c.lag)} secondes de retard`, s: 'Écran en retard', k: 't-ecr' }); if (E.at8(g, 'zero') && !g.has.marques && c.hit) out.push({ t: 'Le total de l’écran est faux', s: 'Total faux', k: 't-ecr' }); return out;
}
export const status8 = g => { const p = problems8(g)[0], c = g.c8, J = c.job; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s || p.t : E.live(g) ? (c.rush?.on ? 'Le festival' : c.pk ? 'La foule arrive' : 'En direct') : !J ? 'Prochain calcul bientôt' : ['km', 'rang'].includes(J.q) ? `Tour ${J.r}` : 'Calcul en cours'}</div>`; };

/* ---------- les graphiques ---------- */
export const title8 = g => (E.live(g) ? 'Retard de l’écran' : 'Ce que fait chaque machine');
export const legend8 = g => html`<div class="wl">${(E.live(g) ? [] : [['Lit le disque', '#4b8ada'], ['Calcule', '#1f9e80'], ...(g.has.lignage ? [['Relit une part perdue', '#d9a21b']] : []), ['Panne', '#d0504a']]).filter(x => x[0]).map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export const live8 = (g, wide) => (E.live(g) ? late(g, wide) : lanes(g, wide));
function lanes(g, wide) {
  const c = g.c8, W = 26, X = t => Math.max(0, Math.min(100, (1 - (g.t - t) / W) * 100));
  return html`<div class="wv"><div class="hs live">${E.MACH.map((m, l) => html`<div class="hl"><b>${E.WHO8[m]}</b><div class="ht">${c.hs.filter(h => h.l === l && (h.b == null || h.b > g.t - W)).map(h => { const a = X(h.a), b = h.b == null ? 100 : X(h.b); return html`<div class="hb1 ${h.k} ${h.b == null ? 'run' : ''}" style="left:${a}%;width:${Math.max(0.6, b - a)}%"><span class=${h.code.length > 3 ? 'cd' : ''}>${h.code}</span></div>`; })}</div></div>`)}</div>${wide ? nothing : legend8(g)}</div>`;
}
function late(g, wide) {
  const c = g.c8, W = 45, l = c.hl, fest = E.at8(g, 'festival'), top = Math.max(fest ? 20 : 12, Math.ceil(Math.max(...l.map(h => h[1]), 0) / 10) * 10), X = t => (1 - (g.t - t) / W) * 100, Y = v => 100 - Math.min(1, v / top) * 100, pts = l.filter(h => h[0] > g.t - W).map(h => `${X(h[0]).toFixed(2)} ${Y(h[1]).toFixed(2)}`);
  return html`<div class="wv lt8"><div class="ly8"><span>${top}&nbsp;s</span><span>${top / 2}&nbsp;s</span><span>0</span></div><div class="lc8"><div class="lp8"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Retard de l’écran : ${Math.round(c.lag)} secondes">${svg`<path d="M0 50H100" stroke="#33445f" vector-effect="non-scaling-stroke"></path>`}${pts.length > 1 ? svg`<path d="M${pts[0].split(' ')[0]} 100L${pts.join('L')}L${pts.at(-1).split(' ')[0]} 100Z" fill="#4b8ada" fill-opacity=".22"></path><path d="M${pts.join('L')}" fill="none" stroke="#6aa5f0" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>` : nothing}${fest ? svg`<path d="M0 ${Y(E.LAGMAX)}H100" stroke="#ff8b82" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"></path>` : nothing}</svg>${fest ? html`<em style="top:${Y(E.LAGMAX)}%">maximum : ${E.LAGMAX} s</em>` : nothing}</div><div class="wt"><span style="left:0">il y a 45 s</span><span style="left:100%;transform:translateX(-100%)">maintenant</span></div></div></div>`;
}
