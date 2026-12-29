import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { play3 } from './bot3.js';
import { play4 } from './bot4.js';

const DEP = auto(JSON.parse(readFileSync(new URL('../src/depart3.json', import.meta.url)))), fin3 = play3({ from: DEP }).s;
const go = (s, sec) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play4({ from: fin3, until: id }).s); })();
const rush = (res, seed = 0) => { const s = at('finale'); s.seed += seed; E.setReserve(s, res); go(s, 12); assert.ok(E.startFinal(s)); go(s, E.FINAL_TIME + 1); return s.c4.rush; };

test('le chapitre 4 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3]]) { const from = structuredClone(fin3); from.seed += seed; const r = play4({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin4', `graine ${seed}`); assert.ok(r.t < 1500, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('chaque étape a un objectif, chaque achat a une carte de problème puis de solution', () => {
  for (const s of E.STEPS4) assert.ok(GOALS[s.id], s.id);
  for (const k in E.ITEMS4) { assert.ok(CARDS[E.ITEMS4[k].wait], k); assert.ok(CARDS[k + '4'], k + '4'); }
  const ids = new Set(NOTES.map(n => n.id)); for (const x of STORY) if (x.k?.some(k => k.endsWith('4'))) assert.ok(ids.has(x.n), x.n);
});
test('sans rien acheter, le problème de chaque étape finit par apparaître', () => {
  for (const k in E.ITEMS4) { const I = E.ITEMS4[k], s = at(I.at); if (I.at === 'grossir') delete s.seen.pub; delete s.has[k]; let i = 0; for (; i < 130 * 20 && !s.seen[I.wait]; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.seen[I.wait], `${k} : ${I.wait}`); }
});
test('on ne peut pas acheter avant d’avoir vu le problème', () => {
  const s = at('regle'); s.money = 1e9; delete s.seen.main; assert.ok(!E.buy(s, 'auto')); s.seen.main = 1; assert.ok(E.buy(s, 'auto'));
});
test('une VM met du temps à démarrer, mais grossit tout de suite', () => {
  const s = at('grossir'), n = E.vms(s).length; assert.ok(E.addVM(s)); const c0 = E.cap4(s); assert.equal(E.vms(s).length, n + 1); go(s, 3); assert.equal(E.cap4(s), c0); go(s, 4); assert.ok(E.cap4(s) > c0);
  s.has.hot = 1; const c1 = E.cap4(s); assert.ok(E.growVM(s, E.up4(s)[0])); assert.ok(E.cap4(s) > c1);
});
test('avec les crochets, retirer une VM ne coupe plus personne', () => {
  const cut = hooks => { const s = at('crochets'); s.has.hooks = hooks; if (hooks) s.c4.t2 = -1e6; const a = s.c4.cnt.coupe || 0; go(s, 180); return (s.c4.cnt.coupe || 0) - a; };
  assert.ok(cut(0) >= 3); assert.equal(cut(1), 0);
});
test('après les crochets, plus aucune demande coupée jusqu’à la fin du chapitre', () => {
  const a = at('spot').c4.cnt.coupe || 0, b = at('fin4').c4.cnt.coupe || 0; assert.equal(b, a);
});
test('prévoir perd moins de clients que réagir', () => {
  const lost = pred => { const s = at('prevoir'); s.has.pred = pred; s.c4.t2 = -1e6; go(s, 20); const a = s.c4.lost; go(s, 180); return s.c4.lost - a; };
  const r = lost(0), p = lost(1); assert.ok(p < r * 0.6, `réactif ${r}, proactif ${p}`);
});
test('regrouper, ralentir et changer de processeur : chaque étape baisse les watts', () => {
  const mean = has => { const s = at('consolider'); s.seen = { ...s.seen }; Object.assign(s.has, { conso: 0, dvfs: 0, arm: 0 }, has); s.c4.t2 = -1e6; let w = 0, n = 0; go(s, 20); for (let i = 0; i < 90; i++) { go(s, 1); w += E.power4(s); n++; } return w / n; };
  const l = [mean({}), mean({ conso: 1 }), mean({ conso: 1, dvfs: 1 }), mean({ conso: 1, dvfs: 1, arm: 1 })]; for (let i = 1; i < 4; i++) assert.ok(l[i] < l[i - 1] * 0.92, l.map(Math.round).join(' > '));
});
test('atelier de la règle : seules les règles raisonnables passent, et le refus est expliqué', () => {
  for (const up of E.RULE.up) for (const down of E.RULE.down) for (const cool of E.RULE.cool) { const x = E.checkRule({ up, down, cool }); assert.equal(!!x.ok, up < 98 && down === 40 && cool === 4, `${up}/${down}/${cool}`); assert.ok(x.why.length > 20); }
});
test('ateliers : une seule bonne réponse, et une explication dans les deux cas', () => {
  for (const Q of [...E.CHIPS, ...E.GREEN]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); }
});
test('la finale : perdue sans réserve, gagnée avec trois VM, trop de watts avec six', () => {
  for (const seed of [0, 77, 154]) { const a = rush(0, seed), b = rush(3, seed), c = rush(6, seed); assert.ok(!a.won && a.rate > E.SLO, `0 : ${a.rate}`); assert.ok(b.won, `3 : ${b.rate} % ${b.w} W`); assert.ok(!c.won && c.w > E.WATTS, `6 : ${c.w}`); }
});
test('une partie rechargée continue à l’identique', () => {
  const a = at('foule'), b = JSON.parse(JSON.stringify(a)); go(a, 60); go(b, 60); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});
test('la partie ne gonfle pas avec le temps', () => {
  const s = at('fin4'); go(s, 60); const a = JSON.stringify(s).length; go(s, 600); assert.ok(JSON.stringify(s).length < a * 1.3); assert.ok(s.c4.jobs.length < 80); assert.ok(s.c4.hs.length <= 90);
});
