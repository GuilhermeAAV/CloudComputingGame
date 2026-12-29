// La compagnie à l'écran : la carte où roulent les véhicules, les lignes à agrandir, et les projets.
import { html, nothing } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import * as E from './engine.js';
import { eur } from './format.js';
import { icon } from './icons.js';

const MAPS = [['ville', 'Ville'], ['pays', 'Pays'], ['monde', 'Monde'], ['espace', 'Espace']];
// Les trajets, en % de la carte : départ, arrivée, courbure.
const ROADS = {
  taxi: ['ville', [[25, 56, 41, 31, 0], [41, 31, 65, 51, 0], [26, 57, 42, 76, 0], [51, 70, 66, 52, 0]]],
  scooter: ['ville', [[33, 43, 50, 62, 0], [56, 40, 47, 50, 0], [36, 52, 30, 60, 0]]],
  metro: ['ville', [[39, 91, 85, 37, 0], [28, 16, 62, 60, 0]]],
  helico: ['ville', [[22, 26, 68, 34, -14], [72, 74, 45, 24, 12], [30, 74, 74, 48, -16]]],
  fourgon: ['pays', [[31, 31, 45, 57, 4], [45, 57, 53, 81, 0], [31, 68, 45, 57, -3]]],
  semi: ['pays', [[31, 29, 60, 35, -12], [60, 36, 73, 65, 6], [33, 72, 70, 72, 3]]],
  train: ['pays', [[50, 91, 87, 52, 0], [22, 56, 57, 34, -5], [73, 66, 75, 32, 0]]],
  cargo: ['monde', [[32, 47, 46, 42, 7], [40, 62, 50, 84, 5], [70, 78, 83, 56, -8], [8, 52, 18, 72, 3]]],
  avion: ['monde', [[27, 41, 51, 36, -12], [51, 36, 82, 46, -12], [40, 66, 53, 68, -8], [82, 76, 66, 50, -8]]],
  fusee: ['espace', [[50, 86, 27, 46, -8], [58, 86, 76, 40, 10], [30, 44, 72, 34, -10]]],
};
const at = ([x, y, X, Y, c], p) => { const mx = (x + X) / 2, my = (y + Y) / 2 + c * 1.6, q = 1 - p; return [q * q * x + 2 * q * p * mx + p * p * X, q * q * y + 2 * q * p * my + p * p * Y]; };
function moving(g, k, i, img, slow) {
  const R = ROADS[k][1], r = R[i % R.length], T = { taxi: 9, scooter: 7, metro: 12, helico: 11, cargo: 26, avion: 14, fusee: 12 }[k] || 14, ph = ((g.t / (T * (slow ? 3 : 1)) + i * 0.37) % 2 + 2) % 2, back = ph > 1, p = back ? 2 - ph : ph;
  const [x, y] = at(r, p), [u, v] = at(r, Math.min(1, p + 0.02)), left = (u < x) !== back; let tr = left ? 'scaleX(-1)' : '';
  if (k === 'fusee') { const a = Math.atan2((v - y) * 0.43, u - x) * 180 / Math.PI + (back ? 180 : 0); tr = `rotate(${(a + 60).toFixed(0)}deg)`; }
  return html`<img class="mv ${k}" src=${img(k)} alt="" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;transform:translate(-50%,-60%) ${tr}">`;
}
const min = v => `${eur(v)}/min`, plural = (l, n) => (n > 1 ? l.s : l.n).toLowerCase();
export const slowText = (g, l) => `Tes ${E.count(g, l)} ${plural(l, 9)} tournent au ralenti`;

export function company(g, ui, change, img, buyOne) {
  const L = E.lines(g), open = MAPS.filter(([k]) => k === 'ville' || L.some(l => l.map === k)), cur = open.some(([k]) => k === ui.map) ? ui.map : E.place(g), bad = E.trouble(g);
  const on = [...(cur === 'ville' ? [['taxi', Math.min(4, g.taxis.length)], ...(g.c2 ? [['scooter', 3]] : [])] : []), ...L.filter(l => ROADS[l.k]?.[0] === cur).map(l => [l.k, Math.min(l.k === 'metro' ? 3 : 6, E.count(g, l)), bad && l.ch === g.ch])];
  return html`<section class="card world"><header>${icon('taxi')}<h2>${E.rank(g)}</h2>${open.length > 1 ? html`<div class="tabs" role="group" aria-label="Choisir la carte">${open.map(([k, n]) => html`<button class=${cur === k ? 'on' : ''} aria-pressed=${cur === k} @click=${change(() => (ui.map = k))}>${n}</button>`)}</div>` : nothing}<small>${min(E.total(g))}</small></header>
    <div class="map"><img class="bg" src=${img('carte-' + cur)} alt="">${on.flatMap(([k, n, slow]) => Array.from({ length: n }, (_, i) => moving(g, k, i, img, slow)))}</div></section>
    ${L.length ? html`<div class="lines">${[...L].reverse().map(l => row(g, l, img, buyOne, bad && l.ch === g.ch))}</div>` : nothing}`;
}
function row(g, l, img, buyOne, slow) {
  const n = E.count(g, l), left = E.room(g, l) - E.extra(g, l);
  return html`<section class="card ln ${slow ? 'slow' : ''}"><img src=${img(l.k)} alt=""><div><h2>${n} ${plural(l, n)}</h2><b>${min(E.income(g, l))}</b><small>${slow ? 'Au ralenti : règle le problème' : `${eur(l.v)} chacun${l.f ? 'e' : ''}`}</small></div>
    ${left > 0 ? html`<button class="btn sm" ?disabled=${!E.canAddOne(g, l)} aria-label="Ajouter : ${l.n}, ${eur(E.priceOf(g, l))}" @click=${() => buyOne(l.k)}>+1 pour ${eur(E.priceOf(g, l))}</button>` : html`<small class="cap">${l.ch === g.ch ? 'Ton système n’en gère pas plus pour l’instant' : 'Au complet'}</small>`}</section>`;
}
// Dans « À acheter » : un véhicule de plus sur les lignes les plus récentes.
export const more = (g, img, buyOne) => E.lines(g).reverse().filter(l => E.extra(g, l) < E.room(g, l)).slice(0, 2).map(l => html`<div class="of"><img src=${img(l.k)} alt=""><span>${l.n} de plus<small>+${min(l.v)}</small></span><button class="btn sm" aria-label="Ajouter : ${l.n}, ${eur(E.priceOf(g, l))}" ?disabled=${!E.canAddOne(g, l)} @click=${() => buyOne(l.k)}>${eur(E.priceOf(g, l))}</button></div>`);
// Dans l'en-tête : la compagnie en un coup d'œil.
export const strip = (g, img) => { const L = E.lines(g).slice(-5); return !L.length ? nothing : html`<a class="co" href="#flotte" title="Ta compagnie"><b>${E.rank(g)}</b><div>${repeat([['taxi', g.taxis.length], ...L.map(l => [l.k, E.count(g, l)])].slice(-5), ([k, n]) => k + n, ([k, n]) => html`<span><img src=${img(k)} alt=""><i>${n}</i></span>`)}</div></a>`; };
// Le projet à lancer, dans l'objectif.
export const plan = (g, p, img) => { const f = g.money / p.price; return html`<div class="proj"><img src=${img(p.l.k)} alt=""><div><b>+${p.add} ${plural(p.l, p.add)}</b><span>+${min(p.gain)}</span></div></div>${f < 1 ? html`<div class="cnt2"><div class="bar"><i style="width:${f * 100}%"></i></div><span>${eur(p.price - g.money)} à gagner</span></div>` : nothing}`; };
