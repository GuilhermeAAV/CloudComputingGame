// Le schéma de l'appli : huit places de VM, et la courbe qui compare la demande et les machines.
import { html, nothing, svg } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const nb = k => +k.slice(1), OUT = ['vil', 'lb', 'cw', 'as'];
function places(g) {
  const own = g.c4.own, auto = g.has.auto, p = { vil: [0, auto ? 1.4 : 3, 0.45], lb: [1, auto ? 1.4 : 3, 0.45] };
  if (auto) Object.assign(p, { cw: [1, 4, 0.45], as: [1, 6.2 + (own ? 0.8 : 0), 0.45] });
  for (const k of E.slots) p[k] = [2, nb(k) + (own ? (nb(k) >> 1) * 0.4 : 0)]; if (own) for (const i of E.RACKS) p['h' + i] = [3, 2 * i + i * 0.4, 1]; return p;
}
const wires = g => [['vil', 'lb'], ...E.slots.map(k => ['lb', k, !g.c4.nodes[k]]), ...(g.has.auto ? [['lb', 'cw', 1], ['cw', 'as', 1], ['as', 'v7', 1]] : [])];
function body(k, g) {
  const c = g.c4, T = (i, t, d) => html`<b>${icon(i)}${t}</b><small>${d}</small>`;
  if (k === 'vil') return ['ext', T('dem', 'Clients', `${Math.round(E.demand4(g) * 60)} par min`)]; if (k === 'lb') return ['', T('rep', 'Répartiteur', 'Vers la VM la plus libre')];
  if (k === 'cw') return [c.hi > 0 ? 'bad' : '', T('chart', 'Mesures', `En moyenne : ${Math.round(E.load4(g) * 100)} %`)];
  if (k === 'as') return ['', T('gear', 'Règle', g.has.pred ? `Prévoit ${E.want(g)} VM` : c.cool > 0 ? `En pause, ${Math.ceil(c.cool)} s` : `Ajoute à ${c.rule.up} %`)];
  if (k[0] === 'h') { const i = nb(k), up = E.rackOn(g, i); return [up ? 'rk' : 'rk off', html`<b>Serveur ${i + 1}</b><strong>${E.watts(g, i)} W</strong><small>${up ? (E.inRack(g, i).length ? 'Allumé' : 'Allumé, vide') : 'Éteint'}</small>`]; }
  const n = c.nodes[k]; if (!n) return ['row1 gst', html`<span>${E.canAdd(g) ? '+ VM' : 'Libre'}</span>`];
  const name = html`<b>VM ${n.no}</b>`, tag = n.spot ? html`<i class="tg">spot</i>` : nothing;
  if (!n.up) return ['row1 boot', html`${name}<em>Démarre, ${Math.max(1, Math.ceil(n.b))} s</em>`]; if (n.out) return ['row1 out', html`${name}${tag}<em>Finit et s’en va</em>`]; if (n.mig > 0) return ['row1 boot', html`${name}<em>Déménage</em>`];
  return [`row1 ${E.busy4(n) ? 'bad' : ''}`, html`${name}${tag}${n.n > 1 ? html`<i class="tg x2">×2</i>` : nothing}<div class="br"><i style="width:${Math.round((n.ld || 0) * 100)}%"></i></div><em>${Math.round((n.ld || 0) * 100)} %</em>`];
}
export const { board: board4, frame: frame4 } = carte({
  cls: 'p4', pre: 'z-', st: g => g.c4, places, wires, body, bh: 34, vg: [6, 24], left: true, outer: new Set(OUT), thin: new Set(), tint: () => '#2fc4a2', hot: n => E.busy4(n), size: g => (g.c4.own ? [176, 0, 44] : [190, 0, 70]), widths: { h0: 104, h1: 104, h2: 104, h3: 104 },
  groups: g => (g.c4.own ? E.RACKS.map(i => ({ k: [`v${2 * i}`, `v${2 * i + 1}`, `h${i}`], cls: E.rackOn(g, i) ? 'rent' : 'dark' })) : [{ k: E.slots, cls: 'rent', head: ['cloud', 'cloud', 'Cloud', 'VM louées'] }]),
  kinds: g => [['Demandes', '#2fc4a2'], ...(g.has.auto ? [['Pointillés : la règle mesure et décide', 'none']] : [])],
  tap: (k, g, a) => { if (k[0] !== 'v' || k === 'vil' || g.c4.nodes[k]) return false; if (E.canAdd(g)) a.addVM(); return true; },
});
// Ce qui cloche dans l'appli.
export function problems4(g) {
  const c = g.c4, out = []; if (!c) return out; const now = (k, s = 5) => c.err?.k === k && g.t - c.err.t < s;
  if (now('plein')) out.push({ t: 'Clients refusés : pas assez de VM', k: 'z-lb' }); if (now('coupe')) out.push({ t: 'Des demandes ont été coupées avec leur VM', k: 'z-lb' });
  if (now('spot', 6)) out.push({ t: 'Le fournisseur reprend une VM', k: 'z-cloud' }); const n = E.up4(g).length;
  if (!g.has.auto && n > 2 && E.load4(g) < 0.3) out.push({ t: 'Tes VM dorment, et tu les paies', k: 'z-cloud' });
  if (c.own && !g.has.conso) out.push({ t: 'Quatre serveurs allumés, presque vides', k: 'z-h0' }); return out;
}
export const status4 = g => { const p = problems4(g)[0]; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.t.replace(' :', '\u00a0:') : 'Tous les clients sont servis'}</div>`; };

/* ---------- la courbe ---------- */
export const WAVE = [['Demande', '#f9c12f'], ['Ce que tes VM peuvent traiter', '#3f74b8'], ['Pas assez de VM', '#ef5a50']];
const area = (l, X, Y) => l.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${Y(v).toFixed(2)}`).join('') + `L${X(l.length - 1).toFixed(2)} 100L${X(0).toFixed(2)} 100Z`;
const line = (l, X, Y) => l.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${Y(v).toFixed(2)}`).join('');
const step = (l, X, Y) => l.map((v, i) => (i ? `L${X(i).toFixed(2)} ${Y(l[i - 1]).toFixed(2)}L${X(i).toFixed(2)} ${Y(v).toFixed(2)}` : `M${X(0).toFixed(2)} ${Y(v).toFixed(2)}`)).join('');
// Le rouge est posé dessous : il n'apparaît que là où la demande dépasse les machines.
export function curves(dem, cap, next = [], total = dem.length + next.length) {
  const top = Math.max(8, ...dem, ...cap, ...next) * 1.06, X = i => i / Math.max(1, total - 1) * 100, Y = v => 100 - v / top * 100, x1 = X(dem.length - 1).toFixed(2), x0 = X(0).toFixed(2);
  return html`<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Demande et capacité des VM">
    <path d=${area(dem, X, Y)} fill=${WAVE[2][1]}></path><path d="${step(cap, X, Y)}L${x1} 100L${x0} 100Z" fill="#22385a"></path><path class="ln" d=${step(cap, X, Y)} stroke=${WAVE[1][1]}></path><path class="ln" d=${line(dem, X, Y)} stroke=${WAVE[0][1]}></path>
    ${next.length ? svg`<path class="ln dash" d=${line([dem.at(-1), ...next], i => X(dem.length - 1 + i), Y)} stroke=${WAVE[0][1]}></path>` : nothing}</svg>`;
}
export const legend = html`<div class="wl">${WAVE.map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export function wave(g, ui, change, bare) {
  const c = g.c4, h = c.hs, m = 90, now = g.t; if (h.length < 3) return html`<div class="wv"><p class="empty">La courbe commence.</p></div>`;
  const next = g.has.pred ? E.forecast(g, 12) : [], total = m + 12, off = m - h.length, pad = 100 * off / (total - 1), at = i => E.hour(now - (h.length - 1 - i)), P = i => (off + i) / (total - 1) * 100;
  const ticks = []; for (let i = -off; i < h.length + 12; i++) { const a = at(i), b = at(i - 1); for (const t of [0, 6, 12, 18]) if ((b < t && a >= t) || (t === 0 && b > a)) ticks.push([P(i), t]); }
  const i = ui.wx == null ? null : Math.max(0, Math.min(h.length - 1, Math.round(ui.wx * (total - 1) - off))), r = i == null ? null : h[i], pm = v => Math.round(v * 60);
  const move = change(e => { const b = e.currentTarget.getBoundingClientRect(); ui.wx = Math.max(0, Math.min(1, (e.clientX - b.x) / b.width)); });
  return html`<div class="wv"><div class="wp" @pointermove=${move} @pointerleave=${change(() => (ui.wx = null))}>
      <div class="wi" style="left:${pad}%">${curves(h.map(x => x[0]), h.map(x => x[1]), next, h.length + 12)}</div>${ticks.map(([x, t]) => html`<em style="left:${x}%"></em>`)}
      ${r ? html`<s style="left:${P(i)}%"></s><div class="tip" style="left:${P(i)}%;transform:translateX(${P(i) > 55 ? 'calc(-100% - 10px)' : '10px'})"><b>${Math.floor(at(i))} h</b><span>Demande <b>${pm(r[0])} par min</b></span><span>Tes VM <b>${pm(r[1])} par min</b></span>${r[2] ? html`<span>Perdues <b>${r[2]}</b></span>` : nothing}</div>` : nothing}</div>
    <div class="wt">${ticks.filter(([x]) => x < 97).map(([x, t]) => html`<span style="left:${x}%">${t} h</span>`)}</div>${bare ? nothing : legend}</div>`;
}
