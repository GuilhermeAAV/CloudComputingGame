// Recettes et dépenses par minute : deux lignes, une seule échelle, le détail au survol.
import { html, nothing, svg } from 'lit-html';
import * as E from './engine.js';
import { eur } from './format.js';

export const SERIES = [['Recettes', '#16a68c'], ['Dépenses', '#ee6b3f']];
const nice = v => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.6, 2, 3, 4, 5, 6, 8, 10].map(k => k * p).find(x => x >= v); };
const ago = s => (s < 5 ? 'Maintenant' : `Il y a ${s >= 60 ? `${Math.floor(s / 60)} min` : ''}${s >= 60 && s % 60 ? ' ' : ''}${s % 60 ? `${s % 60} s` : ''}`);
const key = v => SERIES.map(([n, c], i) => html`<span><i style="background:${c}"></i>${n}<b>${eur(v[i])}</b></span>`);

export function chart(g, ui, change, big) {
  const h = [...(g.hist || []), E.flows(g).map(Math.round)], n = h.length;
  if (n < 4) return html`<p class="empty">Les courbes arrivent après quelques courses.</p>`;
  const top = nice(Math.max(20, ...h.flat())), X = i => i / (n - 1) * 100, Y = v => 100 - v / top * 100, line = k => h.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(2)} ${Y(r[k]).toFixed(2)}`).join('');
  const i = ui.hx == null ? null : Math.round(ui.hx * (n - 1)), r = i == null ? null : h[i];
  const move = change(e => { const b = e.currentTarget.getBoundingClientRect(); ui.hx = Math.max(0, Math.min(1, (e.clientX - b.x) / b.width)); });
  return html`<div class="ch ${big ? 'xl' : ''}"><div class="lg">${key(h[n - 1])}<small>par minute</small></div>
    <div class="pl" @pointermove=${move} @pointerleave=${change(() => (ui.hx = null))}>
      ${[1, 0.5, 0].map(f => html`<em style="top:${100 - f * 100}%"><b>${eur(top * f)}</b></em>`)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Recettes ${eur(h[n - 1][0])} et dépenses ${eur(h[n - 1][1])} par minute">
        <path class="ar" d="${line(0)}L100 100L0 100Z" fill=${SERIES[0][1]}></path>${SERIES.map((s, k) => svg`<path class="ln" d=${line(k)} stroke=${s[1]}></path>`)}</svg>
      ${SERIES.map((s, k) => html`<u style="left:${X(i ?? n - 1)}%;top:${Y((r || h[n - 1])[k])}%;background:${s[1]}"></u>`)}
      ${r ? html`<s style="left:${X(i)}%"></s><div class="tip" style="left:${X(i)}%;transform:translateX(${X(i) > 55 ? 'calc(-100% - 12px)' : '12px'})"><b>${ago((n - 1 - i) * 10)}</b>${key(r)}</div>` : nothing}</div>
    <div class="xa"><span>${n > 12 ? `Il y a ${Math.round((n - 1) / 6)} min` : ago((n - 1) * 10)}</span><span>Maintenant</span></div></div>`;
}
export const figures = g => { const h = [...(g.hist || [])].reverse().filter((_, i) => i % 3 === 0).slice(0, 12); return h.length < 2 ? nothing : html`<details><summary>Voir les chiffres</summary><div class="tbl"><table><thead><tr><th>Quand</th><th>Recettes par min</th><th>Dépenses par min</th><th>Reste</th></tr></thead><tbody>${h.map((r, i) => html`<tr><th scope="row">${i ? ago(i * 30) : 'Maintenant'}</th><td>${eur(r[0])}</td><td>${eur(r[1])}</td><td>${r[0] < r[1] ? '−' : ''}${eur(Math.abs(r[0] - r[1]))}</td></tr>`)}</tbody></table></div></details>`; };
