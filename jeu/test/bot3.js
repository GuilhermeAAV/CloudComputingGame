// Joueur automatique du chapitre 3.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play2 } from './bot2.js';
export function play3({ seed = 1, react = 1, max = 5400, until = 'fin3', from } = {}) {
  const s = from ? structuredClone(from) : play2({ seed }).s, log = [], t0 = s.t; let think = 0, last = -1; s.cards = []; open(s, 3);
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, N = s.c3.nodes;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), s.c3.rows, s.c3.lost, N.sql ? N.sql.n + ':' + N.sql.load.toFixed(2) : '']); last = s.step; }
    if ((think += 0.05) < 2.5 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 3) E.buy(s, k);
    if (id === 'lectures' && N.sec) E.grow(s, 'sec', 1); if (id === 'quatrieme' && N.sql.n < 4) E.grow(s, 'sql', 1);
    if (id === 'promo' && !s.c3.rush?.on) { if (s.c3.big < 1) { E.enlarge(s); continue; } if (N.doc.n < 2) E.grow(s, 'doc', 1); if (s.t - s.stepT > 15) E.startPromo(s); }
  }
  return { s, log, t: s.t - t0 };
}
