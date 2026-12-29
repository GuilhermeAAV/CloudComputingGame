// Joueur automatique du chapitre 8.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play7 } from './bot7.js';
export function play8({ seed = 1, react = 1, max = 3600, until = 'fin8', from, P = 4, it = 10 } = {}) {
  const s = from ? structuredClone(from) : play7({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 8); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c8;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'ok', c.ok, 'refusés', c.bad, JSON.stringify(c.cnt)]); last = s.step; }
    if (id === until || (think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 8) E.buy(s, k);
    if (id === 'festival' && !c.rush?.on) { if (c.rush && !(P === 4 && it === 10)) break; if (c.set.P !== P) E.setCounters(s, P); E.setEvery(s, it); if (s.t - s.stepT > 6) E.startFest(s); }
  }
  return { s, log, t: s.t - t0 };
}
