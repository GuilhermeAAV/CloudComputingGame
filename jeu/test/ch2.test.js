import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { play2 } from './bot2.js';

const START = auto(JSON.parse(readFileSync(new URL('../src/depart2.json', import.meta.url))));
const at = (until, seed = 1) => { const { s } = play2({ until, seed, from: { ...START, seed } }); s.cards = []; return s; };
const run = (s, secs, f) => { for (let i = 0; i < secs * 20; i++) { E.tick(s, 0.05); f?.(); } };

test('le chapitre 2 se termine, avec des joueurs rapides ou lents', () => {
  for (const [seed, react] of [[1, 1], [2, 1.6], [3, 2.5], [4, 1.2], [5, 2.5]]) { const { s, t } = play2({ seed, react, from: { ...START, seed } }); assert.equal(E.STEPS[s.step].id, 'fin2', `graine ${seed}`); assert.ok(t > 9 * 60 && t < 40 * 60, `durée ${t / 60}`); assert.ok(s.money >= 0); }
});
test('la partie toute prête est valide', () => { assert.equal(START.v, 1); assert.equal(E.STEPS[START.step].id, 'fin'); assert.ok(START.machines.every(m => m.up)); });
test('sans achat, chaque problème finit par se montrer', () => {
  for (const [step, c] of [['photos', 'photos'], ['factures', 'factures'], ['jeton', 'session'], ['doublons', 'doublons'], ['gateway', 'adresses'], ['evenements', 'chaine'], ['mesh', 'coupures']]) { const s = at(step); assert.ok(!s.seen[c], c); const k = Object.keys(E.ITEMS).find(k => E.ITEMS[k].wait === c); s.money = 1e9; assert.equal(E.canBuy(s, k), false, k); run(s, 45); assert.ok(s.seen[c], c); assert.ok(E.canBuy(s, k), k); }
});
test('deux copies sans jeton : des refus 401 ; avec le jeton : plus aucun', () => { const s = at('jeton'); run(s, 40); assert.ok(s.c2.cnt['401'] > 2); s.money = 1e9; assert.ok(E.buy(s, 'jeton')); const n = s.c2.cnt['401']; run(s, 60); assert.equal(s.c2.cnt['401'], n); });
test('avec un numéro de demande, plus aucun repas livré deux fois', () => { const s = at('doublons'); run(s, 60); assert.ok(s.c2.dup > 0); s.money = 1e9; E.buy(s, 'idem'); s.c2.orders = s.c2.orders.filter(o => !o.dup); s.c2.riders.forEach(r => { r.ride = null; }); const n = s.c2.dup; run(s, 60); assert.equal(s.c2.dup, n); });
test('le monolithe s’arrête en entier, un microservice s’arrête seul', () => {
  const s = at('version'); assert.ok(E.update(s, 'site')); assert.ok(!E.ready(s.c2.nodes.site)); const w = () => s.c2.jobs.filter(j => j.r.includes('site') && j.k === 'cmd').length; run(s, 2); assert.equal(w(), 0);
  const u = at('livrer2'); assert.ok(E.update(u, 'fact')); const d = u.c2.done; run(u, 4); assert.ok(!E.ready(u.c2.nodes.fact)); run(u, 14); assert.ok(u.c2.done > d);
});
test('« Messages » en panne : tout bloque, sauf avec le canal, et rien n’est perdu', () => {
  const s = at('evenements'); run(s, 30); assert.ok(s.c2.nodes.msg.down > 0); const d = s.c2.done; run(s, 25); assert.ok(s.c2.done - d < 4, `livrés ${s.c2.done - d}`);
  s.money = 1e9; assert.ok(E.buy(s, 'bus')); s.c2.nodes.msg.down = 1e9; run(s, 12); const e = s.c2.done, h = E.held(s, 'bus', 'msg').length; run(s, 25); assert.ok(s.c2.done - e > 8, `livrés ${s.c2.done - e}`); assert.ok(E.held(s, 'bus', 'msg').length > h); s.c2.nodes.msg.down = 0.1; run(s, 30); assert.ok(E.held(s, 'bus', 'msg').length < 4);
});
test('le service mesh réessaie : plus d’appel perdu', () => { const s = at('mesh'); run(s, 40); assert.ok(s.c2.cnt.net > 0); s.money = 1e9; E.buy(s, 'mesh'); const n = s.c2.cnt.net; run(s, 60); assert.equal(s.c2.cnt.net, n); assert.ok(s.c2.retry > 0); });
test('atelier REST : une seule bonne réponse par demande, et chaque erreur est expliquée', () => {
  E.REST.forEach((Q, i) => { let ok = 0; for (const v of E.VERBS) Q.a.forEach((_, u) => { const r = E.checkRest(i, v, u); assert.ok(r.why && r.code, `${v} ${u}`); if (r.ok) ok++; }); assert.equal(ok, 1); });
  assert.equal(E.checkAsks({ paie: true, livr: false, msg: false, fact: false }), true); assert.equal(E.checkAsks({ paie: true, livr: false, msg: true, fact: false }), false);
});
test('le samedi soir peut être perdu, puis recommencé', () => { const s = at('samedi'); s.c2.riders = s.c2.riders.slice(0, 2); assert.ok(E.startRush(s)); run(s, 80); assert.equal(s.c2.rush.won, false); assert.ok(s.seen.samediperdu); assert.ok(E.startRush(s)); });
test('une partie du chapitre 2 reprend à l’identique', () => { for (const k of ['jeton', 'mesh']) { const a = at(k), b = JSON.parse(JSON.stringify(a)); run(a, 40); run(b, 40); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))); } });
test('longue partie : rien ne s’accumule sans fin', () => { const s = at('samedi'); s.money = 1e6; for (let i = 0; i < 12; i++) E.buy(s, 'scooter'); E.copies(s, 'fact', 1); E.copies(s, 'paie', 1); run(s, 900); assert.ok(s.c2.jobs.length < 150, `${s.c2.jobs.length} tâches`); assert.ok(s.c2.orders.length < 60); });
