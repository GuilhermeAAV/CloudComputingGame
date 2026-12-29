// Joueur automatique du chapitre 4.
import * as E from '../src/engine.js';
import { open } from './bot.js';
import { play3 } from './bot3.js';
export function play4({ seed = 1, react = 1, max = 3600, until = 'fin4', from, reserve = 3 } = {}) {
  const s = from ? structuredClone(from) : play3({ seed }).s, log = []; let think = 0, last = -1; s.cards = []; open(s, 4); const t0 = s.t;
  while (s.t - t0 < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = []; const id = E.STEPS[s.step].id, c = s.c4;
    if (s.step !== last) { log.push([id, Math.round(s.t - t0), E.hour(s.t).toFixed(1) + 'h', Math.round(s.money), c.ok, c.lost, E.vms(s).length, E.power4(s)]); last = s.step; }
    if ((think += 0.05) < 2 * react) continue; think = 0; E.launch(s);
    for (const k in E.ITEMS) if (E.ITEMS[k].ch === 4) E.buy(s, k);
    if (id === 'vague' && s.seen.pic) E.addVM(s); if (id === 'nuit' && s.seen.nuit) E.removeVM(s); if (id === 'grossir' && s.has.hot) E.growVM(s, E.vms(s)[0]);
    if (id === 'finale') { E.setReserve(s, reserve); if (!c.rush?.on && s.t - s.stepT > 12 && !(c.rush && reserve !== 3)) E.startFinal(s); if (c.rush && !c.rush.on && reserve !== 3) break; }
  }
  return { s, log, t: s.t - t0 };
}
