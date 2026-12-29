// Joueur automatique du chapitre 2.
import * as E from '../src/engine.js';
import { open, play } from './bot.js';
export function play2({ seed = 1, react = 1, max = 5400, until = 'fin2', from } = {}) {
  const s = from ? structuredClone(from) : play({ seed }).s, log = [], t0 = s.t; let think = 0, click = 0, last = -1; s.cards = []; open(s, 2);
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), s.c2?.riders.length, s.c2?.done, s.c2?.lost]); last = s.step; }
    if (!s.c2) continue;
    if ((click += 0.05) >= 1.1 * react) { click = 0; const w = E.waiting2(s)[0]; if (w) E.send2(s, w.id); }
    if ((think += 0.05) < 2.5 * react) continue; think = 0; E.launch(s); const N = s.c2.nodes;
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 2 && k !== 'scooter') E.buy(s, k);
    if (id === 'copie') E.copies(s, 'site', 1); if (id === 'version') E.update(s, 'site'); if (id === 'livrer2') E.update(s, 'fact');
    for (const k in N) if (E.busy2(N[k]) && s.step > E.stepIndex('copie')) E.copies(s, k, 1);
    if (id === 'cloner' && N.paie.qe > 2) E.copies(s, 'paie', 1);
    const next = Object.keys(E.ITEMS).find(k => E.ITEMS[k].ch === 2 && k !== 'scooter' && E.opened(s, k) && !E.ITEMS[k].max(s));
    if (s.c2.riders.length < E.demand2(s) * 9.5 && (!next || s.c2.riders.length < E.demand2(s) * 8 || s.money > 2 * E.ITEMS[next].price(s))) E.buy(s, 'scooter');
    if (id === 'samedi' && !s.c2.rush?.on) { if (s.c2.riders.length < 14) { E.buy(s, 'scooter'); continue; } while (N.paie.n < 3) E.copies(s, 'paie', 1); if (s.t - s.stepT > 20) E.startRush(s); }
  }
  return { s, log, t: s.t - t0 };
}
