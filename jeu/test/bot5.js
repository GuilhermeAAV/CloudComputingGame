// Joueur automatique du chapitre 5.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play4 } from './bot4.js';
export function play5({ seed = 1, react = 1, max = 3600, until = 'fin5', from, res = 'maj', pan = 'un' } = {}) {
  const s = from ? structuredClone(from) : play4({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 5); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c5;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'ok', c.ok, 'perdu', c.lost, JSON.stringify(c.cnt)]); last = s.step; }
    if ((think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 5) E.buy(s, k);
    if (id === 'tempete' && !c.rush?.on) { if (c.rush && !(res === 'maj' && pan === 'un')) break; E.setMode(s, 'res', res); E.setMode(s, 'pan', pan); if (s.t - s.stepT > 6) E.startStorm(s); }
  }
  return { s, log, t: s.t - t0 };
}
