// La compagnie : les lignes de véhicules, ce qu'elles rapportent, et les projets qui la font grandir.
// La boucle du jeu : un projet agrandit la flotte, le système craque à cause de lui, une idée du cours le répare, et la compagnie peut grandir encore.
import { note } from './core.js';
import { PROJETS } from './projets.js';

// L'échelle de l'argent, chapitre après chapitre : prix, recettes et dépenses.
export const K = { 1: 1, 2: 1, 3: 1, 4: 3, 5: 8, 6: 25, 7: 60, 8: 150, 9: 400, 10: 1200 };
// v : ce que rapporte un véhicule par minute.
export const LINES = [
  { k: 'resto', ch: 2, n: 'Restaurant', s: 'Restaurants', v: 70, rank: 'Livreur de la ville', map: 'ville' },
  { k: 'fourgon', ch: 3, n: 'Camionnette', s: 'Camionnettes', f: 1, v: 400, rank: 'Transporteur régional', map: 'pays' },
  { k: 'semi', ch: 4, n: 'Camion', s: 'Camions', v: 900, rank: 'Transporteur national', map: 'pays' },
  { k: 'train', ch: 5, n: 'Train', s: 'Trains', v: 2200, rank: 'Compagnie de trains', map: 'pays' },
  { k: 'cargo', ch: 6, n: 'Cargo', s: 'Cargos', v: 5500, rank: 'Compagnie maritime', map: 'monde' },
  { k: 'metro', ch: 7, n: 'Métro', s: 'Métros', v: 14000, rank: 'Géant du transport', map: 'ville' },
  { k: 'helico', ch: 8, n: 'Hélicoptère', s: 'Hélicoptères', v: 40000, rank: 'Taxis volants', map: 'ville' },
  { k: 'avion', ch: 9, n: 'Avion', s: 'Avions', v: 120000, rank: 'Compagnie aérienne', map: 'monde' },
  { k: 'fusee', ch: 10, n: 'Fusée', s: 'Fusées', f: 1, v: 400000, rank: 'Compagnie spatiale', map: 'espace' },
];
// Ouvrir une nouvelle ligne est un gros investissement : tant de minutes de ses recettes.
const OPEN = { 2: 1.5, 3: 3, 4: 6, 5: 8, 6: 8, 7: 8, 8: 8, 9: 8, 10: 7 };
export const SLOW = 0.5; // ce que garde la ligne du chapitre tant qu'un problème n'est pas réglé
// Un prix rond : deux chiffres, puis des zéros.
export const nice = x => { if (x < 100) return Math.round(x / 5) * 5; const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };

let STEPS, ITEMS, part;
export const wire = (a, b, c) => { STEPS = a; ITEMS = b; part = c; };
export const fresh = () => ({ n: {}, x: {}, done: {} }); // véhicules, dont ceux achetés en plus, et projets lancés
export const line = ch => LINES.find(l => l.ch === ch);
export const lines = s => LINES.filter(l => s.emp?.n[l.k]);
export const count = (s, l) => s.emp?.n[l.k] || 0;
export const rank = s => lines(s).at(-1)?.rank || 'Taxis de quartier';
export const place = s => lines(s).at(-1)?.map || 'ville';

/* ---------- projets ---------- */
const chOf = i => part(i).n;
export function project(s, i = s.step + 1) {
  const x = STEPS[i], p = x && PROJETS[x.id]; if (!p) return null;
  const ch = chOf(i), l = line(ch), rk = STEPS.slice(part(i).a, i).filter(x => PROJETS[x.id]).length;
  return { id: x.id, ch, l, n: p[0], d: p[1], add: p[2], why: p[3], gain: p[2] * l.v, price: nice(p[2] * l.v * (rk ? 1.8 + 0.12 * rk : OPEN[ch])), open: !rk };
}
export const problemCard = (s, id) => !!s.emp && Object.values(ITEMS).some(I => I.at === STEPS[s.step].id && I.wait === id);
export const cause = s => PROJETS[STEPS[s.step].id]?.[3] || null;
// Le projet à lancer maintenant : l'étape en cours est réussie, et la suivante attend que tu grandisses.
export const pending = s => { if (!s.emp || !s.hold) return null; const p = project(s); return p && !s.emp.done[p.id] ? p : null; };
export const nextLine = s => { const p = s.emp && STEPS[s.step].id.startsWith('fin') ? project(s) : null; return p && !s.emp.done[p.id] ? p : null; };
function grant(s, p) { s.emp.done[p.id] = 1; s.emp.n[p.l.k] = count(s, p.l) + p.add; }
export function launch(s, free) {
  const p = pending(s) || nextLine(s); if (!p || (!free && s.money < p.price)) return false;
  if (!free) s.money -= p.price; grant(s, p); note(s, `Projet lancé : ${p.n.charAt(0).toLowerCase() + p.n.slice(1)}.`); return true;
}
// Peut-on passer à l'étape suivante ? Non tant que son projet n'est pas lancé.
export function grown(s) {
  if (!s.emp) return true; const p = project(s); if (!p || s.emp.done[p.id]) return true;
  if (s.emp.auto) { grant(s, p); return true; } return false;
}

/* ---------- argent ---------- */
// Un problème vu mais pas encore réglé : la ligne du chapitre tourne au ralenti.
export function trouble(s) { const id = STEPS[s.step].id; if (s.hold) return null; for (const k in ITEMS) { const I = ITEMS[k]; if (I.at === id && I.wait && s.seen[I.wait] && !I.max(s)) return k; } return null; }
export const income = (s, l) => count(s, l) * l.v * (s.ch === l.ch && trouble(s) ? SLOW : 1);
export const lostNow = s => { const l = line(s.ch); return l && trouble(s) ? count(s, l) * l.v * (1 - SLOW) : 0; };
export const total = s => lines(s).reduce((a, l) => a + income(s, l), 0);
// Chaque idée du cours installée permet de gérer un véhicule de plus.
export const room = (s, l) => { const end = STEPS[s.step].id === 'fin10'; return (end ? 20 : 0) + Object.values(ITEMS).filter(I => I.ch === l.ch && I.at && I.n !== 'Scooter' && I.max(s)).length; };
export const extra = (s, l) => s.emp?.x[l.k] || 0;
export const priceOf = (s, l) => nice(3 * l.v * 1.15 ** extra(s, l));
export const canAddOne = (s, l) => !!count(s, l) && extra(s, l) < room(s, l) && s.money >= priceOf(s, l);
export function addOne(s, k) { const l = LINES.find(x => x.k === k); if (!l || !canAddOne(s, l)) return false; s.money -= priceOf(s, l); s.emp.x[k] = extra(s, l) + 1; s.emp.n[k]++; note(s, `${l.n} : un${l.f ? 'e' : ''} de plus.`); return true; }

export function tickEmp(s, dt) {
  if (!s.emp) return; const bad = trouble(s);
  for (const l of LINES) { const n = s.emp.n[l.k]; if (!n) continue; const g = n * l.v * (bad && s.ch === l.ch ? SLOW : 1) * dt / 60; s.money += g; s.fin['l' + l.ch] = (s.fin['l' + l.ch] || 0) + g; }
}
// Une partie d'avant la compagnie : on lui donne la flotte qu'elle aurait dû avoir.
export function repair(s) {
  if (s.emp || !s.taxis) return s; s.emp = fresh();
  for (let i = 0; i <= s.step; i++) { const p = project(s, i); if (p) grant(s, p); }
  if (s.ch > 2) s.money = Math.max(s.money, nice(line(s.ch).v * 5)); s.hold = 0; const p = nextLine(s); if (p) s.money = Math.max(s.money, p.price); return s;
}
