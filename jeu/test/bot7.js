// Joueur automatique du chapitre 7.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play6 } from './bot6.js';
export function play7({ seed = 1, react = 1, max = 3600, until = 'fin7', from, size = 20, spare = 'fin' } = {}) {
  const s = from ? structuredClone(from) : play6({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 7); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c7;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'ok', c.ok, 'refusés', c.bad, JSON.stringify(c.cnt)]); last = s.step; }
    if (id === until || (think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 7) E.buy(s, k);
    if (id === 'rapport' && !c.rush?.on) { if (c.rush && !(size === 20 && spare === 'fin')) break; E.setSize(s, size); E.setSpare(s, spare); if (s.t - s.stepT > 6) E.startReport(s); }
  }
  return { s, log, t: s.t - t0 };
}
