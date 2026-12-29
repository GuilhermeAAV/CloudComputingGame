// Joueur automatique du chapitre 6.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play5 } from './bot5.js';
export function play6({ seed = 1, react = 1, max = 3600, until = 'fin6', from, srv = 5, pat = 4 } = {}) {
  const s = from ? structuredClone(from) : play5({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 6); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c6;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'ok', c.ok, 'perdu', c.lost, JSON.stringify(c.cnt)]); last = s.step; }
    if (id === until || (think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 6) E.buy(s, k);
    if (id === 'pannes' && !c.rush?.on) { if (c.rush && !(srv === 5 && pat === 4)) break; E.setSrv(s, srv); E.setPat(s, pat); if (s.t - s.stepT > 6) E.startNight(s); }
  }
  return { s, log, t: s.t - t0 };
}
