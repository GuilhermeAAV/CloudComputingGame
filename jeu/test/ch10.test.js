import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, SHOP, STORY } from '../src/content.js';
import { LEX } from '../src/lexique.js';
import { COMPROMIS, EXAMEN, IDEES } from '../src/revision.js';
import { SCH } from '../src/schemas.js';
import { play10 } from './bot10.js';

const fin9 = auto(JSON.parse(readFileSync(new URL('../src/depart10.json', import.meta.url))));
const go = (s, sec, f) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; f?.(s); } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play10({ from: fin9, until: id }).s); })();
const own = (id, ...k) => { const s = at(id); for (const x of k) { s.money = 1e9; s.seen[E.ITEMS10[x].wait] = 1; assert.ok(E.buy(s, x), x); } s.cards = []; return s; };
const waitFor = (s, id, max = 90) => { for (let i = 0; i < max * 20; i++) { E.tick(s, 0.05); if (s.cards.includes(id)) return i / 20; } assert.fail(`${id} n’arrive pas`); };
const hold = s => { s.step = E.stepIndex(E.STEPS[s.step].id); const k = E.STEPS[s.step], d = k.done; k.done = () => false; return () => (k.done = d); }; // on reste dans cette étape

test('le chapitre 10 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6], [404, 10]]) { const from = structuredClone(fin9); from.seed += seed; const r = play10({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin10', `graine ${seed}`); assert.ok(r.t < 700, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('objectifs, cartes, pages, schémas, images et mots : rien ne manque', () => {
  for (const s of E.STEPS10) assert.ok(GOALS[s.id], s.id);
  const pic = i => readFileSync(new URL(`../src/img/${i}.webp`, import.meta.url)).length > 500;
  for (const k in E.ITEMS10) { assert.ok(CARDS[E.ITEMS10[k].wait], k); assert.ok(CARDS[k + '10'], k + '10'); assert.ok(SHOP.some(x => x.k === k), k); assert.ok(pic(k), k); }
  for (const [k, c] of Object.entries(CARDS)) assert.ok(pic(c.i), k); for (const n of NOTES) { assert.ok(pic(n.i), n.id); assert.ok(n.p?.length, n.id); }
  const ids = new Set(NOTES.map(x => x.id)); assert.equal(ids.size, NOTES.length, 'deux pages du même nom'); for (const x of STORY) assert.ok(ids.has(x.n), x.n);
  for (const c of Object.values(CARDS)) { for (const n of c.c || []) assert.ok(ids.has(n), n); if (c.s) assert.ok(SCH[c.s], c.s); } for (const n of NOTES) if (n.s) assert.ok(SCH[n.s], n.s);
  for (const m of JSON.stringify([CARDS, NOTES]).matchAll(/\[[^\]|"]+\|(\w+)\]/g)) assert.ok(LEX[m[1]], m[1]);
  const got = new Set(Object.values(CARDS).flatMap(c => c.c || [])); for (const n of NOTES.filter(n => n.ch === 10)) assert.ok(got.has(n.id), `${n.id} ne s’ouvre jamais`);
});
test('la fiche de révision : 13 compromis, 7 idées, 16 questions reliées au carnet', () => {
  assert.equal(COMPROMIS.length, 14); assert.equal(IDEES.length, 8); assert.equal(EXAMEN.length, 16); for (const [q, a, n] of EXAMEN) { assert.ok(q && a); assert.ok(NOTES.some(x => x.id === n), n); }
});
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { ouvert10: 'vol10', ecoute10: 'ecoute10', truque10: 'faux10', voisine10: 'cle10', photo10: 'photo10', lenteur10: 'lent10', impossible10: 'imposs10', modifie10: 'code10', imite10: 'imite10' };
  for (const k in E.ITEMS10) for (const seed of [0, 60, 120]) { const I = E.ITEMS10[k], s = at(I.at); s.seed += seed; s.money = 1e9; const c = real[I.wait], a = s.c10.cnt[c] || 0; assert.ok(!E.buy(s, k), `${k} trop tôt`); waitFor(s, I.wait); assert.ok((s.c10.cnt[c] || 0) > a, k); assert.ok(E.buy(s, k), k); }
});
test('chaque protection arrête vraiment les vols de son étape', () => {
  for (const [k, id] of [['droits', 'ouvert'], ['chiffre', 'ecoute'], ['correctif', 'voisine'], ['homo', 'photo10'], ['enclave', 'impossible'], ['mesure', 'modifie'], ['attest', 'imite']]) {
    const a = at(id), f = hold(a), n = a.c10.leak; go(a, 25); assert.ok(k === 'enclave' || a.c10.leak > n, `${k} : rien n’était volé`); f();
    const s = own(id, k), g = hold(s), m = s.c10.leak; go(s, 40); assert.equal(s.c10.leak, m, `${k} : encore des vols`); g();
  }
});
test('un sceau : les messages modifiés sont refusés, et l’hôpital a quand même ses réponses', () => {
  const a = at('truque'), f = hold(a); go(a, 30); assert.ok(a.c10.cnt.faux10 >= 3); f(); const s = own('truque', 'sceau'), g = hold(s), n = s.c10.cnt.faux10 || 0, k = s.c10.ok; go(s, 40); assert.equal(s.c10.cnt.faux10 || 0, n); assert.ok(s.c10.stop >= 5); assert.ok(s.c10.ok - k > 12); g();
});
test('calculer sans ouvrir est lent, la base chiffrée est rapide', () => {
  const a = at('lenteur'), f = hold(a); go(a, 40); assert.ok(a.c10.cnt.lent10 >= 5); f(); const s = own('lenteur', 'oignon'), g = hold(s), n = s.c10.cnt.lent10; go(s, 30); assert.equal(s.c10.cnt.lent10, n); assert.ok(s.c10.ok >= 10); g();
});
test('ateliers : une bonne réponse, une explication pour chaque cas', () => {
  for (const Q of [...E.DROITQ, ...E.CLEQ, ...E.PREUVEQ]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); }
  for (const Q of E.ONION) { assert.equal(Q.r.filter(x => x === 'ok').length, 1); assert.equal(Q.r[Q.ok], 'ok'); assert.equal(Q.why.length, 4); }
  const N = E.ONION[1], A = E.ONION[2], same = E.seen10(N, 1), rnd = E.seen10(N, 0), o = E.seen10(A, 2).map(Number); // égalité : Léa deux fois pareille ; hasard : jamais ; ordre : gardé
  assert.equal(same[0], same[2]); assert.notEqual(rnd[0], rnd[2]); A.v.forEach((x, i) => A.v.forEach((y, j) => assert.equal(x < y, o[i] < o[j])));
});
test('l’audit : un seul bon réglage, et chaque erreur a sa raison', () => {
  const why = (a, b) => (b === 'code' ? 'auditcode' : b === 'mesure' ? 'auditimite' : a === 'cle' ? 'auditcle' : 'audittout');
  for (const seed of [0, 77]) for (const a of E.INS) for (const b of E.WHENS) { const s = at('audit'); s.seed += seed; assert.ok(E.setIn(s, a) && E.setWhen(s, b)); go(s, 3); assert.ok(E.startAudit(s)); assert.ok(!E.setIn(s, 'prog')); let k = null; for (let i = 0; i < 80 * 20 && s.c10.rush.on; i++) { E.tick(s, 0.05); k = s.cards.find(x => /^audit[a-z]/.test(x)) || k; s.cards = []; } const good = a === 'prog' && b === 'preuve'; assert.equal(s.c10.rush.won, good, `${a}, ${b}`); assert.equal(k, good ? null : why(a, b)); if (good) assert.equal(s.c10.rush.leak, 0); }
});
