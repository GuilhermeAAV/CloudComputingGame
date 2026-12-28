// Les mots cliquables : on repère dans un texte les mots du lexique, et un clic ouvre leur définition.
import { html, nothing } from 'lit-html';
import { LEX, split } from './lexique.js';

let show = () => {};
export const onWord = fn => (show = fn);
const tap = (k, e) => { e.preventDefault(); e.stopPropagation(); const b = e.currentTarget.getBoundingClientRect(); show({ k, x: b.x, y: b.bottom, top: b.top }); };
const word = ([t, k]) => html`<span class="w" role="button" tabindex="0" @click=${e => tap(k, e)} @keydown=${e => { if (e.key === 'Enter' || e.key === ' ') tap(k, e); }}>${t}</span>`;
// Un lecteur par bloc : chaque mot n'est souligné que la première fois, pour ne pas noyer le texte.
export function reader(...known) { const seen = new Set(known); return t => split(t).map(x => { if (typeof x === 'string') return x; if (seen.has(x[1])) return x[0]; seen.add(x[1]); return word(x); }); }
export const rich = t => reader()(t);

export function bubble(w, close) {
  if (!w) return nothing; const x = LEX[w.k], R = reader(w.k), W = Math.min(360, innerWidth - 24), left = Math.max(12, Math.min(innerWidth - W - 12, w.x - 20)), up = w.y > innerHeight * 0.6;
  return html`<div class="shade" @click=${close}></div><div class="bub" role="dialog" aria-label="Définition" style="width:${W}px;left:${left}px;${up ? `bottom:${innerHeight - w.top + 8}px` : `top:${w.y + 8}px`}">
    <button class="back" aria-label="Fermer" @click=${close}>×</button><b>${x.t}</b><p>${R(x.d)}</p>${x.e ? html`<p class="ex"><strong>Chez toi</strong> ${R(x.e)}</p>` : nothing}</div>`;
}
export const glossary = () => Object.entries(LEX).sort((a, b) => a[1].t.localeCompare(b[1].t, 'fr')).map(([k, x]) => html`<div><dt>${x.t}</dt><dd>${reader(k)(x.d)}</dd></div>`);
