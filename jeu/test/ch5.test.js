import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { play5 } from './bot5.js';

const fin4 = auto(JSON.parse(readFileSync(new URL('../src/depart5.json', import.meta.url))));
const go = (s, sec) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play5({ from: fin4, until: id }).s); })();
const free = s => { s.c5.t2 = -1e6; return s; }; // rester à cette étape
const storm = (res, pan, seed) => { const s = at('tempete'); s.seed += seed; assert.ok(E.setMode(s, 'res', res) && E.setMode(s, 'pan', pan)); go(s, 6); assert.ok(E.startStorm(s)); go(s, E.STORM_TIME + 1); return s.c5.rush; };

test('le chapitre 5 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6]]) { const from = structuredClone(fin4); from.seed += seed; const r = play5({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin5', `graine ${seed}`); assert.ok(r.t < 1200, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('chaque étape a un objectif, chaque achat a une carte de problème puis de solution', () => {
  for (const s of E.STEPS5) assert.ok(GOALS[s.id], s.id);
  for (const k in E.ITEMS5) { assert.ok(CARDS[E.ITEMS5[k].wait], k); assert.ok(CARDS[k + '5'], k + '5'); }
  const ids = new Set(NOTES.map(n => n.id)); for (const x of STORY) if (x.k?.some(k => k.endsWith('5'))) assert.ok(ids.has(x.n), x.n);
});
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { noir: 'noir', perime: 'vieux', bloque: 'bloque', desaccord: 'vieux', tropsur: 'lent', repondre: 'avis', fibre: 'refus', conflit: 'plat', virement: 'vir' };
  for (const k in E.ITEMS5) for (const seed of [0, 50, 100]) { const I = E.ITEMS5[k], s = at(I.at); s.seed += seed; s.money = 1e9; const c0 = { ...s.c5.cnt }; assert.ok(!E.buy(s, k), `${k} trop tôt`); let i = 0; for (; i < 60 * 20 && !s.seen[I.wait]; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.seen[I.wait], I.wait); if (real[I.wait]) assert.ok((s.c5.cnt[real[I.wait]] || 0) > (c0[real[I.wait]] || 0), `${I.wait} : rien ne s’est passé à l’écran`); assert.ok(E.buy(s, k), k); }
});
test('une copie : lectures périmées ; écrire partout : aucune', () => {
  const old = m => { const s = free(at('perime')); s.c5.mode.res = m; go(s, 6); const a = s.c5.cnt.vieux || 0; go(s, 120); return (s.c5.cnt.vieux || 0) - a; };
  assert.ok(old('un') > 3); assert.equal(old('tous'), 0); assert.equal(old('maj'), 0);
});
test('dès l’achat de « écrire partout », plus aucune lecture périmée', () => {
  for (const seed of [0, 40, 80, 120, 160]) { const s = at('perime'); s.seed += seed; s.money = 1e9; for (let i = 0; i < 1200 && !s.seen.perime; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(E.buy(s, 'tous')); const a = s.c5.cnt.vieux; go(s, 10); assert.ok(s.c5.cnt.vieux - a <= 1, `${s.c5.cnt.vieux - a}`); }
});
test('un centre éteint : écrire partout bloque, la majorité continue', () => {
  const bad = m => { const s = free(at('bloque')); s.c5.mode.res = m; go(s, 3); s.c5.nodes.r2.down = 60; s.c5.ev = 1e9; const n = k => (s.c5.cnt[k] || 0); go(s, 4); const a = n('bloque') + n('refus'), o = s.c5.ok; go(s, 40); return [n('bloque') + n('refus') - a, s.c5.ok - o]; };
  const t = bad('tous'), q = bad('maj'); assert.ok(t[0] > 3, `${t}`); assert.equal(q[0], 0); assert.ok(q[1] > 10);
});
test('avec des horloges, les trois copies finissent d’accord', () => {
  const split = h => { const s = free(at('ordre')); s.has.horo = h; let n = 0; for (let i = 0; i < 40; i++) { go(s, 1); const l = E.sites(s).map(k => s.c5.nodes[k].res.id); if (new Set(l).size > 1 && !s.c5.jobs.some(j => j.k === 'cop')) n++; } return n; };
  assert.ok(split(0) > 3); assert.equal(split(1), 0);
});
test('la carte lue sur une seule copie est bien plus rapide', () => {
  const lat = h => { const s = free(at('loin')); s.has.prim = h; go(s, 40); return s.c5.lat.c; }; assert.ok(lat(1) < lat(0) * 0.6, `${lat(0)} → ${lat(1)}`);
});
test('ordre des causes : jamais une réponse sans sa question', () => {
  const n = h => { const s = free(at('avis')); s.has.causal = h; const a = s.c5.cnt.avis || 0; go(s, 60); return (s.c5.cnt.avis || 0) - a; }; assert.ok(n(0) > 2); assert.equal(n(1), 0);
});
test('la fusion ne perd aucun plat, le dernier arrivé en perd', () => {
  const run = has => { const s = free(at('conflit')); Object.assign(s.has, { vect: 0, crdt: 0 }, has); s.c5.gone = 0; for (let i = 0; i < 8; i++) { s.c5.cut = { k: 'r2', t: 7 }; go(s, 14); } return s; };
  assert.ok(run({}).c5.gone > 0); const v = run({ vect: 1 }); assert.ok(!v.c5.gone); assert.ok(v.c5.cnt.conf > 0); const m = run({ vect: 1, crdt: 1 }); assert.ok(!m.c5.gone); assert.ok(E.sites(m).every(k => !m.c5.nodes[k].pan.alt));
});
test('transaction : le total vaut toujours 120 €', () => {
  const s = free(at('virement')); let bad = 0; const look = n => { bad = 0; for (let i = 0; i < n * 20; i++) { E.tick(s, 0.05); s.cards = []; const [a, b] = E.bank(s); if (a + b !== 120) bad++; assert.ok(a >= 0 && b >= 0); } return bad; };
  assert.ok(look(30) > 0); s.has.tx = 1; assert.equal(look(60), 0);
});

/* Les ateliers, vérifiés en essayant tous les ordres possibles. */
const perms = n => (n ? perms(n - 1).flatMap(p => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)])) : [[]]);
const works = (h, p) => { let v = h.v0; for (const i of p) { const o = h.o[i]; if (o.w) v = o.w; else if (o.r !== v) return false; } return true; };
const lin = h => perms(h.o.length).some(p => works(h, p) && p.every((i, x) => p.every((j, y) => !(x < y && h.o[j].b < h.o[i].a))));
const seq = h => perms(h.o.length).some(p => works(h, p) && p.every((i, x) => p.every((j, y) => !(x < y && h.o[i].l === h.o[j].l && h.o[j].b < h.o[i].a))));
test('ateliers : les réponses sont justes', () => {
  for (const h of E.LIN) assert.equal(lin(h), h.ok, h.q);
  for (const Q of E.SEQ) assert.equal(lin(Q.fig) ? 0 : seq(Q.fig) ? 1 : 2, Q.ok, Q.q);
  for (const Q of E.VEC) { const [a, b] = Q.vec, ge = (x, y) => x.every((v, i) => v >= y[i]); assert.equal(ge(a, b) ? 0 : ge(b, a) ? 1 : 2, Q.ok, Q.q); }
  for (const Q of [...E.SEQ, ...E.CAP, ...E.VEC]) assert.ok(Q.a[Q.ok] && Q.yes && Q.no);
  assert.equal(E.checkPoints(E.LIN[0], [4, 3, 8]), -1); assert.equal(E.checkPoints(E.LIN[0], [2, 4, 8]), 1); assert.equal(E.checkPoints(E.LIN[1], [2, 6]), 1);
  for (const w of E.COPIES) for (const r of E.COPIES) { const x = E.checkQuorum({ w, r }); assert.equal(x.ok, w === 2 && r === 2, `${w}/${r}`); assert.ok(x.why.length > 20); }
});
test('la tempête : gagnée avec majorité et paniers ouverts, perdue avec les réglages opposés', () => {
  for (const seed of [0, 77, 154, 231]) { const a = storm('maj', 'un', seed), b = storm('tous', 'tous', seed), c = storm('un', 'un', seed); assert.ok(a.won && !a.err, JSON.stringify(a)); assert.ok(!b.won && b.rate > E.LOSS_MAX); assert.ok(!c.won && c.err > E.ERR_MAX); }
});
test('après une tempête perdue, on peut recommencer', () => {
  const s = at('tempete'); E.setMode(s, 'res', 'tous'); E.setMode(s, 'pan', 'tous'); go(s, 2); E.startStorm(s); assert.ok(!E.setMode(s, 'res', 'maj'), 'pas de réglage pendant la tempête'); go(s, E.STORM_TIME + 1); assert.ok(!s.c5.rush.won); assert.ok(E.setMode(s, 'res', 'maj') && E.setMode(s, 'pan', 'un')); go(s, 8); assert.ok(E.startStorm(s)); go(s, E.STORM_TIME + 1); assert.ok(s.c5.rush.won); assert.equal(E.STEPS[s.step].id, 'fin5');
});
test('une partie rechargée continue à l’identique', () => {
  for (const id of ['perime', 'conflit', 'fin5']) { const a = at(id), b = JSON.parse(JSON.stringify(a)); go(a, 40); go(b, 40); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))); }
});
test('la partie ne gonfle pas avec le temps', () => {
  const s = at('fin5'); go(s, 60); const a = JSON.stringify(s).length; go(s, 600); assert.ok(JSON.stringify(s).length < a * 1.3); assert.ok(s.c5.jobs.length < 80); assert.ok(s.c5.ops.length < 30); assert.ok(s.c5.hs.length < 90);
});
