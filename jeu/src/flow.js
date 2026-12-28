// Le schéma du système : des blocs, des lignes, et un rond par demande.
import { html, svg, nothing } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const EW = 156, EH = 74, GAP = 12, RED = '#ef5a50';
export const COLOR = { courses: '#2fc4a2', pay: '#f9c12f', sms: '#a182f5' }, END = { courses: 'taxis', pay: 'caisse', sms: 'tel' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const drag = { on: false };
let N = {}, W = 0, H = 0, links = [], groups = [];
const mid = m => 'm' + m.id;

function layout(g, ui, bw, bh, mini) {
  N = {}; groups = []; links = [];
  const ghostVm = ui.armed === 'vm' || ui.armed === 'sms', own = g.machines.filter(m => m.own), rent = g.machines.filter(m => !m.own);
  const total = g.machines.length + (ghostVm ? 1 : 0), small = total > 3 && (mini ? 'row' : 'sm'), mw = small === 'row' ? 246 : small ? 268 : 244, mh = small === 'row' ? 42 : small ? 72 : 104, head = 42; // peu de place : des blocs plus compacts
  const framed = g.has.hv, px = framed ? 16 : 0, gw = mw + 2 * px;
  const G = []; if (own.length) G.push({ k: 'own', ids: own.map(mid) }); if (rent.length || ghostVm) G.push({ k: 'rent', ids: [...rent.map(mid), ...(ghostVm ? ['ghost'] : [])] });
  const hOf = G.map(x => x.ids.length * (mh + GAP) - GAP + (framed ? head + 16 : 0)), ends = ['taxis', ...(g.has.pay ? ['caisse'] : []), ...(g.has.sms ? ['tel'] : [])];
  H = Math.max(hOf.reduce((a, h) => a + h + 20, -20), ends.length * (EH + 34) - 34, 240);
  const rep = total > 1 && g.machines.length > 1, fit = Math.min(1.1, bh / H); W = Math.max(EW * (rep ? 3 : 2) + gw + (rep ? 3 : 2) * 46, Math.min(1320, bw / fit));
  const x0 = EW + (rep ? EW : 0), gap = (W - x0 - gw - EW) / (rep ? 3 : 2), mx = rep ? 2 * EW + 2 * gap : EW + gap;
  N.dem = { x: 0, y: H / 2 - EH / 2, w: EW, h: EH }; if (rep) N.rep = { x: EW + gap, y: H / 2 - EH / 2, w: EW, h: EH };
  let y = (H - hOf.reduce((a, h) => a + h + 20, -20)) / 2;
  G.forEach((x, i) => { let yy = y + (framed ? head : 0); for (const id of x.ids) { N[id] = { x: mx + px, y: yy, w: mw, h: mh, small }; yy += mh + GAP; } y += hOf[i] + 20; });
  ends.forEach((k, i) => (N[k] = { x: W - EW, y: H / 2 - (ends.length * (EH + 34) - 34) / 2 + i * (EH + 34), w: EW, h: EH }));
  g.off ??= {}; for (const k in N) { const o = g.off[k]; if (o) { N[k].x += o[0]; N[k].y += o[1]; } }
  if (framed) for (const x of G) { const r = x.ids.map(i => N[i]), l = Math.min(...r.map(n => n.x)) - px, t = Math.min(...r.map(n => n.y)) - head; groups.push({ k: x.k, x: l, y: t, w: Math.max(...r.map(n => n.x + n.w)) + px - l, h: Math.max(...r.map(n => n.y + n.h)) + 16 - t }); }
  const src = rep ? 'rep' : 'dem'; if (rep) links.push(['dem', 'rep']);
  for (const m of g.machines) { links.push([src, mid(m)]); for (const v of m.svcs) links.push([mid(m), END[v.k], !v.up || !m.up]); } if (ghostVm) links.push([src, 'ghost', 1]);
}
const curve = (a, b) => { const p = N[a], q = N[b], x = p.x + p.w, y = p.y + p.h / 2, u = q.x, v = q.y + q.h / 2, c = Math.max(36, Math.abs(u - x) * 0.5); return `M${x} ${y}C${x + c} ${y} ${u - c} ${v} ${u} ${v}`; };
const box = n => `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px`;

function chips(g, m, act) {
  return html`<div class="sv ${g.has.docker ? 'ct' : ''}">${m.svcs.map(v => {
    const leak = v.k === 'pay' && g.leak.m === m.id && v.up && m.up ? g.leak.p : 0, off = m.up && !v.up;
    return off ? html`<button class="dead" title="Relancer" @pointerdown=${e => e.stopPropagation()} @click=${e => { e.stopPropagation(); act.restart(m.id); }}>${v.boot > 0 ? 'Démarre…' : E.SVC[v.k].n + ' ↻'}</button>`
      : html`<span class=${leak ? 'leak' : ''} style=${leak ? `--p:${Math.round(leak * 100)}%` : ''}><i style="background:${COLOR[v.k]}"></i>${E.SVC[v.k].n}</span>`; })}</div>`;
}
function machineNode(g, m, ui, act) {
  const id = mid(m), n = N[id], l = Math.round(m.load * 100), bad = E.saturated(m), down = !m.up && !(m.boot > 0), boot = m.boot > 0;
  const leak = m.up && g.leak.m === m.id && g.leak.p > 0.12 && !g.has.limits;
  const status = down ? 'Arrêtée' : boot ? `${Math.ceil(m.boot)} s` : `${l} %`, w = boot ? 100 * (1 - m.boot / (m.d || 25)) : down ? 0 : l;
  if (n.small === 'row') return node(id, `row1 ${bad || down || leak ? 'bad' : ''} ${boot ? 'boot' : ''}`, nothing, html`<b>${m.n}</b><div class="br"><i style="width:${w}%"></i></div><em>${status}</em><span class="ds">${m.svcs.map(v => html`<i title=${E.SVC[v.k].n} style="background:${v.up || !m.up ? COLOR[v.k] : RED}"></i>`)}</span>`, ui, act, g);
  return node(id, `${n.small ? 'sm' : ''} ${bad || down || leak ? 'bad' : ''} ${boot ? 'boot' : ''}`, n.small ? nothing : icon(m.srv ? 'server' : 'vm'), html`
    <div class="mn"><div class="hd"><b>${m.n}</b><em>${m.srv && down ? 'Arrêté' : status}</em></div><div class="br"><i style="width:${w}%"></i></div></div>
    ${down ? html`<button class="again" @pointerdown=${e => e.stopPropagation()} @click=${e => { e.stopPropagation(); act.restart(m.id); }}>Redémarrer</button>` : boot ? html`<small>Démarre…</small>` : chips(g, m, act)}`, ui, act, g);
}
function node(k, cls, ic, body, ui, act, g) {
  return html`<div class="nd ${cls} ${ui.sel === k ? 'sel' : ''}" tabindex="0" role="button" style=${box(N[k])}
    @keydown=${e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act.select(k); } }}
    @pointerdown=${e => startDrag(e, k, g, act)}>${ic === nothing ? nothing : html`<div class="i">${ic}</div>`}<div class="bd">${body}</div></div>`;
}
function startDrag(e, k, g, act) {
  if (e.button) return; if (act.mini) { addEventListener('pointerup', () => act.select(k), { once: true }); return; } const s = scale, x = e.clientX, y = e.clientY, o = g.off[k] || [0, 0]; let mv = false;
  const move = m => { const a = (m.clientX - x) / s, b = (m.clientY - y) / s; if (!mv && Math.hypot(a, b) < 5) return; mv = drag.on = true; g.off[k] = [o[0] + a, o[1] + b]; act.dirty(); };
  const up = c => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); drag.on = false; if (!mv && c.type === 'pointerup') act.select(k); };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
const TARGET = { pay: (g, m) => m.up, hv: (g, m) => m.up && m.srv, image: (g, m) => m.up && !m.own, docker: (g, m) => m.up, limits: (g, m) => m.up };
const ASK = { pay: 'Sur quelle machine installer les paiements ?', hv: 'Où installer l’hyperviseur ?', vm: 'Choisis ta VM, puis place-la', image: 'De quelle VM veux-tu faire une image ?', sms: 'Où démarrer la VM des SMS ?', docker: 'Sur quelle machine installer Docker ? Les autres suivront.', limits: 'Où poser les limites ? Elles vaudront partout.' };

// Tout ce qui cloche en ce moment, du plus grave au moins grave. « k » : le bloc à ouvrir.
export function problems(g) {
  const out = []; if (!g.has.server) return out;
  for (const m of g.machines) if (!m.up && !(m.boot > 0)) out.push({ t: `${m.srv ? 'Le serveur' : m.n} ne répond plus`, k: mid(m) });
  for (const k in E.SVC) if ((k === 'courses' || g.has[k]) && !E.hosts(g, k).length) out.push({ t: `Le programme ${E.SVC[k].n} n’a plus de machine`, k: 'dem' });
  for (const m of g.machines) if (m.up) for (const v of m.svcs) if (!v.up && !(v.boot > 0)) out.push({ t: `Conteneur ${E.SVC[v.k].n} arrêté`, k: mid(m) });
  const leak = g.leak.m && g.leak.p > 0.12 && !g.has.limits && E.machine(g, g.leak.m); if (leak?.up) out.push({ t: `Les paiements remplissent la mémoire : ${Math.round(g.leak.p * 100)} %`, k: mid(leak) });
  for (const m of g.machines) if (E.saturated(m)) out.push({ t: `${m.srv ? 'Le serveur' : m.n} sature`, k: mid(m) });
  if (g.req.filter(r => r.st === 'taxi').length > 3) out.push({ t: 'Plus assez de taxis libres', k: 'taxis' });
  return out;
}
export function status(g, ui, act) {
  if (ui.armed) { const none = TARGET[ui.armed] && !g.machines.some(m => TARGET[ui.armed](g, m)); return html`<div class="state ask">${none ? 'Il faut d’abord une machine en marche.' : ASK[ui.armed]}<button @click=${() => act.arm(null)}>Annuler</button></div>`; }
  const p = problems(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.t : 'Tout passe'}</div>`;
}
let scale = 1;
// mini : la version du tableau de bord. On regarde, et un clic ouvre la page Système.
export function board(g, ui, act, mini) {
  const [cw, ch] = ui.box, bw = Math.max(cw - 48, 560), bh = ch - 36; if (mini) act = { ...act, select: act.open, mini };
  layout(g, ui, bw, bh, mini); const s = scale = Math.max(0.3, Math.min(1.1, bw / W, bh / H)), x = Math.max(14, (cw - W * s) / 2), y = (ch - H * s) / 2;
  const busy = g.taxis.length - E.freeTaxis(g), wait = g.req.filter(r => r.st === 'taxi').length;
  return html`<div class="board">
  <div class="plan" style="transform:translate(${x}px,${y}px) scale(${s})">
    ${groups.map(b => html`<div class="grp ${b.k}" style=${box(b)}>${b.k === 'own' ? html`<button class="${g.gen === 1 ? 'warn' : ''}" @click=${() => act.select('hv')}>${icon('hv')}Hyperviseur<small>${E.GENS[g.gen].n}</small></button>` : html`<button @click=${() => act.select('cloud')}>${icon('cloud')}Cloud<small>VM louées</small></button>`}</div>`)}
    <svg class="w" width="1" height="1">${repeat(links, l => l[0] + l[1], l => svg`<path data-l="${l[0]}>${l[1]}" d=${curve(l[0], l[1])} class=${l[2] ? 'off' : ''}></path>`)}<g class="dots"></g></svg>
    ${node('dem', '', icon('dem'), html`<b>Demandes</b><small>${Math.round(E.demand(g) * 60)} par min</small>`, ui, act, g)}
    ${N.rep ? node('rep', '', icon('rep'), html`<b>Répartiteur</b><small>Tour à tour</small>`, ui, act, g) : nothing}
    ${repeat(g.machines, m => m.id, m => machineNode(g, m, ui, act))}
    ${N.ghost ? html`<button class="gh" style=${box(N.ghost)} @click=${() => act.place()}>+ Placer ici</button>` : nothing}
    ${TARGET[ui.armed] ? g.machines.filter(m => TARGET[ui.armed](g, m)).map(m => html`<button class="gh over" style=${box(N[mid(m)])} @click=${() => act.place(m.id)}>+ Placer ici</button>`) : nothing}
    ${node('taxis', wait > 3 ? 'bad' : '', icon('taxi'), html`<b>Taxis</b><small>${busy} en route</small>`, ui, act, g)}
    ${N.caisse ? node('caisse', '', icon('pay'), html`<b>Caisse</b><small>${E.alive(g, 'pay').length ? 'Carte, +25 %' : 'Espèces'}</small>`, ui, act, g) : nothing}
    ${N.tel ? node('tel', '', icon('sms'), html`<b>Téléphones</b><small>${E.alive(g, 'sms').length ? 'SMS envoyés' : 'Aucun SMS'}</small>`, ui, act, g) : nothing}
  </div></div>`;
}

/* ---------- les ronds ---------- */
const L = new Map(), NS = 'http://www.w3.org/2000/svg';
export function frameFlow(g) {
  const root = document.querySelector('.plan .dots'); if (!root) return;
  const paths = {}; for (const e of document.querySelectorAll('.plan path[data-l]')) { const d = e.getAttribute('d'); let c = L.get(e); if (!c || c.d !== d) L.set(e, (c = { d, e, len: e.getTotalLength() })); paths[e.dataset.l] = c; }
  const via = (r, d) => { for (const p of r) { if (!p) return null; if (d <= p.len || p === r.at(-1)) return p.e.getPointAtLength(Math.max(0, d)); d -= p.len; } };
  const rank = {}; for (const m of g.machines) m.q.forEach((id, i) => (rank[id] = i));
  const out = [];
  for (const t of g.tasks) {
    const m = E.machine(g, t.m); if (!m) continue; const k = 'm' + m.id, inn = paths['dem>rep'] ? [paths['dem>rep'], paths['rep>' + k]] : [paths['dem>' + k]], len = inn.reduce((a, p) => a + (p?.len || 0), 0), hot = E.saturated(m);
    if (t.ph === 'out') { const p = paths[k + '>' + END[t.k]]; if (p) { const q = p.e.getPointAtLength(t.p * p.len); out.push([q.x, q.y, COLOR[t.k], 1]); } continue; }
    const stop = len - 8 - 15 * (t.ph === 'q' ? rank[t.id] ?? 0 : m.q.length), d = t.ph === 'in' ? Math.min(t.p * len, Math.max(0, stop)) : t.ph === 'q' ? stop : len - 8 - 15 * m.q.length, q = via(inn, d); if (!q) continue;
    if (t.ph === 'drop') out.push([q.x - t.p * 14, q.y + t.p * t.p * 70, RED, Math.max(0, 1 - t.p)]); else out.push([q.x, q.y, t.ph === 'q' && hot ? RED : COLOR[t.k], 1]);
  }
  while (root.childElementCount < out.length) root.append(document.createElementNS(NS, 'circle')); while (root.childElementCount > out.length) root.lastChild.remove();
  out.forEach((o, i) => { const c = root.children[i]; c.setAttribute('cx', o[0]); c.setAttribute('cy', o[1]); c.setAttribute('r', 6.5); c.setAttribute('fill', o[2]); c.setAttribute('opacity', o[3]); });
}
