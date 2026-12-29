// Fabrique les parties toutes prêtes pour commencer directement à un chapitre : node test/depart.mjs
import { writeFileSync } from 'node:fs';
import * as E from '../src/engine.js';
import { play } from './bot.js';
import { play2 } from './bot2.js';
import { play3 } from './bot3.js';
import { play4 } from './bot4.js';
import { play5 } from './bot5.js';
import { play6 } from './bot6.js';
import { play7 } from './bot7.js';
import { play8 } from './bot8.js';
import { play9 } from './bot9.js';
const round = x => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)));
function keep(s, ch, end) {
  const p = E.nextLine(s), money = p.price + E.nice(E.flows(s)[0] * 0.4); s.hold = 0;
  s.cards = []; s.log = []; s.hist = []; s.money = money; s.t = Math.ceil(s.t / 90) * 90 - 30 + 0.01; delete s.off; if (E.STEPS[s.step].id !== end) throw Error('étape ' + s.step);
  s.stepT = s.t; s.newStep = 0; writeFileSync(new URL(`../src/depart${ch}.json`, import.meta.url), JSON.stringify(round(s)));
}
const a = play({ seed: 7 }).s; keep(structuredClone(a), 2, 'fin'); const b = play2({ from: a }).s; keep(structuredClone(b), 3, 'fin2'); const c = play3({ from: b }).s; keep(structuredClone(c), 4, 'fin3'); const d = play4({ from: c }).s; keep(structuredClone(d), 5, 'fin4'); const e = play5({ from: d }).s; keep(structuredClone(e), 6, 'fin5'); const f = play6({ from: e }).s; keep(structuredClone(f), 7, 'fin6'); const h = play7({ from: f }).s; keep(structuredClone(h), 8, 'fin7'); const i = play8({ from: h }).s; keep(structuredClone(i), 9, 'fin8'); keep(play9({ from: i }).s, 10, 'fin9');
