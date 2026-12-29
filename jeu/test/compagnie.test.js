import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/engine.js';
import { PROJETS } from '../src/projets.js';
import { play } from './bot.js';

const BOTS = {}; for (let i = 2; i <= 10; i++) BOTS[i] = (await import(`./bot${i}.js`))[`play${i}`];
const dep = n => JSON.parse(readFileSync(new URL(`../src/depart${n}.json`, import.meta.url)));
const go = (s, sec) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; } return s; };

test('une partie entière : chaque chapitre rapporte bien plus que le précédent', () => {
  let s = play({ seed: 3 }).s, last = E.flows(s)[0];
  for (let i = 2; i <= 10; i++) {
    const r = BOTS[i]({ from: s }); s = r.s; assert.equal(E.STEPS[s.step].id, 'fin' + i); go(s, 60); const now = E.flows(s)[0];
    assert.ok(now > last * 1.6, `chapitre ${i} : ${Math.round(last)} puis ${Math.round(now)}`); assert.ok(r.t < 14 * 60, `chapitre ${i} : ${r.t} s`); assert.ok(E.flows(s)[1] < now, 'les dépenses dépassent les recettes'); last = now;
  }
  assert.ok(last > 5e6);
});
test('les parties toutes prêtes ouvrent leur ligne et se finissent, même avec un joueur lent', () => {
  for (let n = 3; n <= 10; n++) for (const [seed, react] of [[5, 1], [9, 3]]) { const g = dep(n); g.seed = seed; assert.ok(g.money >= E.nextLine(g).price, `chapitre ${n}`); const r = BOTS[n]({ from: g, react }); assert.equal(E.STEPS[r.s.step].id, 'fin' + n, `chapitre ${n}, graine ${seed}`); assert.ok(r.t < 20 * 60, `${r.t}`); }
});
test('chaque projet a une étape, un texte court et une cause', () => {
  for (const [k, p] of Object.entries(PROJETS)) { assert.ok(E.stepIndex(k) > 0, k); assert.ok(p[2] >= 1); assert.ok(p[0].length < 44, p[0]); assert.ok(p[1].split(' ').length < 16, k); assert.ok(p[3].split(/\s+/).length <= 23, k); }
  for (let n = 2; n <= 10; n++) assert.ok(PROJETS[E.STEPS[E.PARTS[n - 1].a].id], `le chapitre ${n} n’ouvre pas de ligne`);
});
test('une étape réussie attend le projet suivant, et rien ne se passe sans argent', () => {
  const s = BOTS[4]({ from: dep(4), until: 'spot' }).s; s.money = 1e9; const I = E.ITEMS4.spot; for (let i = 0; i < 90 * 20 && !s.hold; i++) { E.tick(s, 0.05); s.cards = []; E.buy(s, 'spot'); }
  assert.ok(s.hold && I); const at = s.step, p = E.pending(s); assert.equal(p.id, 'prevoir'); go(s, 20); assert.equal(s.step, at); s.money = p.price - 1; assert.equal(E.launch(s), false); s.money = p.price; assert.ok(E.launch(s)); assert.ok(s.money < 1); assert.equal(E.launch(s), false); E.tick(s, 0.05); assert.equal(E.STEPS[s.step].id, 'prevoir'); assert.equal(s.emp.n.semi, 7);
});
test('un problème pas réglé coûte la moitié de la ligne, le régler la relance et laisse ajouter un véhicule', () => {
  const s = BOTS[5]({ from: dep(5), until: 'bloque' }).s, l = E.line(5); s.money = 1e9; assert.equal(E.lostNow(s), 0); for (let i = 0; i < 1200 && !s.seen.bloque; i++) { E.tick(s, 0.05); s.cards = []; }
  assert.equal(E.lostNow(s), E.count(s, l) * l.v / 2); const a = E.total(s), room = E.room(s, l); s.money = 1e9; assert.ok(E.buy(s, 'quorum')); assert.equal(E.lostNow(s), 0); assert.ok(E.total(s) > a); assert.equal(E.room(s, l), room + 1); assert.ok(s.emp.back.v > 0);
  const n = E.count(s, l); while (E.addOne(s, 'train')); assert.equal(E.count(s, l), n + room + 1); assert.equal(E.addOne(s, 'fusee'), false);
});
test('une ancienne partie, d’avant la compagnie, reçoit sa flotte', () => {
  for (let n = 3; n <= 10; n++) { const s = BOTS[n]({ from: dep(n), until: E.STEPS[E.PARTS[n - 1].a + 3].id }).s; const n0 = { ...s.emp.n }; delete s.emp; delete s.hold; s.money = 50; E.repair(s); assert.deepEqual(s.emp.n, n0); assert.ok(s.money > 1000); go(s, 5); assert.ok(Number.isFinite(s.money)); }
  for (let n = 3; n <= 10; n++) { const s = dep(n); delete s.emp; s.money = 50; E.repair(s); assert.ok(s.money >= E.nextLine(s).price); }
  const s = play({ seed: 2, until: 'cloud' }).s; delete s.emp; E.repair(s); go(s, 5); assert.deepEqual(s.emp.n, {});
});
