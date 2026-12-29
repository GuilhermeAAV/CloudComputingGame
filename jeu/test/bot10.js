// Joueur automatique du chapitre 10.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play9 } from './bot9.js';
export function play10({ seed = 1, react = 1, max = 3600, until = 'fin10', from, where = 'prog', when = 'preuve' } = {}) {
  const s = from ? structuredClone(from) : play9({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 10); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c10;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'volés', c.leak, JSON.stringify(c.cnt)]); last = s.step; }
    if (id === until || (think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 10) E.buy(s, k);
    if (id === 'audit' && !c.rush?.on) { if (c.rush && !(where === 'prog' && when === 'preuve')) break; E.setIn(s, where); E.setWhen(s, when); if (s.t - s.stepT > 6) E.startAudit(s); }
  }
  return { s, log, t: s.t - t0 };
}
