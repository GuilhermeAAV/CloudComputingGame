// Joueur automatique du chapitre 9.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play8 } from './bot8.js';
export function play9({ seed = 1, react = 1, max = 3600, until = 'fin9', from, turns = 3, net = 60 } = {}) {
  const s = from ? structuredClone(from) : play8({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 9); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c9;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), Math.round(s.money), 'VM', c.vms.length, JSON.stringify(c.cnt)]); last = s.step; }
    if (id === until || (think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 9) E.buy(s, k);
    if (id === 'canicule' && !c.rush?.on) { if (c.rush && !(turns === 3 && net === 60)) break; E.setTurns(s, turns); E.setNet(s, net); if (s.t - s.stepT > 6) E.startHeat(s); }
  }
  return { s, log, t: s.t - t0 };
}
