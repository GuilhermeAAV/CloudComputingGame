// Au-delà du million, on lit mieux « 1,25 M€ » que tous les zéros.
export const eur = n => n >= 999500 ? `${(n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2).replace('.', ',')}\u00a0M€` : String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0€';

export const clock = t => { const m = Math.floor(((t + 30) % 90) / 90 * 24 * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60 / 10) * 10).padStart(2, '0')}`; };
