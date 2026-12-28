// Les outils communs aux chapitres : hasard reproductible, fenêtres, journal, dépenses.
export function rnd(s) { s.seed = (s.seed + 0x6d2b79f5) | 0; let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const pick = (s, a) => a[(rnd(s) * a.length) | 0];
export const card = (s, id) => { if (!s.seen[id]) { s.seen[id] = 1; s.cards.push(id); } };
export const note = (s, x) => { s.log.unshift([s.t, x]); s.log.length = Math.min(s.log.length, 12); };
export const cost = (s, k, x) => { s.fin[k] = (s.fin[k] || 0) + x; s.money = Math.max(0, s.money - x); };
export const PLACES = ['Gare', 'Port', 'Marché', 'Stade', 'École', 'Musée', 'Mairie', 'Plage', 'Parc', 'Théâtre', 'Hôpital', 'Aéroport'];
