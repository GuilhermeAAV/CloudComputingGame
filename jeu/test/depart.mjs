// Fabrique les parties toutes prêtes pour commencer directement à un chapitre : node test/depart.mjs
import { writeFileSync } from 'node:fs';
import * as E from '../src/engine.js';
import { play } from './bot.js';
import { play2 } from './bot2.js';
import { play3 } from './bot3.js';
import { play4 } from './bot4.js';
import { play5 } from './bot5.js';
const round = x => JSON.parse(JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)));
function keep(s, ch, end, money) {
  s.cards = []; s.log = []; s.hist = []; s.money = money; s.t = Math.ceil(s.t / 90) * 90 - 30 + 0.01; delete s.off; if (E.STEPS[s.step].id !== end) throw Error('étape ' + s.step);
  s.stepT = s.t; s.newStep = 0; writeFileSync(new URL(`../src/depart${ch}.json`, import.meta.url), JSON.stringify(round(s)));
}
const a = play({ seed: 7 }).s; keep(structuredClone(a), 2, 'fin', 500); const b = play2({ from: a }).s; keep(structuredClone(b), 3, 'fin2', 800); const c = play3({ from: b }).s; keep(structuredClone(c), 4, 'fin3', 900); const d = play4({ from: c }).s; keep(structuredClone(d), 5, 'fin4', 1000); keep(play5({ from: d }).s, 6, 'fin5', 1000);
