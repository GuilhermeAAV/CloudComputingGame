import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { play6 } from './bot6.js';

const fin5 = auto(JSON.parse(readFileSync(new URL('../src/depart6.json', import.meta.url))));
const go = (s, sec, f) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; f?.(s); } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play6({ from: fin5, until: id }).s); })();
const free = s => { s.c6.t2 = -1e6; s.c6.ev = 1e9; return s; }; // rester à cette étape, sans panne automatique
const n = (s, k) => s.c6.cnt[k] || 0;
const night = (srv, pat, seed) => { const s = at('pannes'); s.seed += seed; assert.ok(E.setSrv(s, srv) && E.setPat(s, pat)); go(s, 5); assert.ok(E.startNight(s)); go(s, E.NIGHT_TIME + 1); return s.c6.rush; };

test('le chapitre 6 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6]]) { const from = structuredClone(fin5); from.seed += seed; const r = play6({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin6', `graine ${seed}`); assert.ok(r.t < 1200, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('chaque étape a un objectif, chaque achat a une carte de problème puis de solution', () => {
  for (const s of E.STEPS6) assert.ok(GOALS[s.id], s.id);
  for (const k in E.ITEMS6) { assert.ok(CARDS[E.ITEMS6[k].wait], k); assert.ok(CARDS[k + '6'], k + '6'); }
  const ids = new Set(NOTES.map(x => x.id)); for (const x of STORY) if (x.k?.some(k => k.endsWith('6'))) assert.ok(ids.has(x.n), x.n);
});
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { plusdechef: 'tard', doublon: 'double', fantome: 'tard', absent: 'perdu', sonde: 'plein', tabmort: 'tard', melange: 'melange', troupe: 'vain', moitie: 'prix' };
  for (const k in E.ITEMS6) for (const seed of [0, 50, 100, 150]) { const I = E.ITEMS6[k], s = at(I.at); s.seed += seed; s.money = 1e9; const a = n(s, real[I.wait]); assert.ok(!E.buy(s, k), `${k} trop tôt`); let i = 0; for (; i < 60 * 20 && !s.seen[I.wait]; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.seen[I.wait], I.wait); assert.ok(n(s, real[I.wait]) > a, `${I.wait} : rien ne s’est passé à l’écran`); assert.ok(E.buy(s, k), k); }
});
test('câble coupé : deux chefs sans tableau, jamais deux avec', () => {
  const s = free(at('deuxchefs')); s.c6.cut = 20; let two = 0; go(s, 15, s => { if (E.leaders(s).length > 1) two++; }); assert.ok(two > 100);
  for (const id of ['nomreste', 'absents', 'tabseul', 'troupeau', 'pannes', 'fin6']) { const s = at(id); go(s, 60, s => assert.ok(E.leaders(s).length <= 1, id)); }
});
test('note régulière : la place reste prise ; note éphémère : l’autre chef prend la suite', () => {
  const run = e => { const s = free(at('nomreste')); s.has.ephem = e; go(s, 3); const old = s.c6.b.chef; assert.ok(old); s.c6.nodes[old].down = 30; go(s, 12); return [old, s.c6.b.chef, E.leaders(s).length]; };
  const a = run(0), b = run(1); assert.equal(a[0], a[1]); assert.equal(a[2], 0); assert.notEqual(b[0], b[1]); assert.equal(b[2], 1);
});
test('liste des présents : l’absent disparaît, le chef ne perd plus de demande', () => {
  const run = m => { const s = free(at('absents')); s.has.membres = m; go(s, 6); s.c6.nodes.w1.down = 40; const a = n(s, 'perdu'); go(s, 30); return [n(s, 'perdu') - a, s.c6.b.ouv.includes('w1')]; };
  assert.ok(run(0)[0] >= 4); assert.deepEqual(run(1), [0, false]);
});
test('les surveillances suppriment les questions', () => {
  const load = w => { const s = free(at('sonder')); s.has.watch = w; let q = 0; go(s, 30, s => (q += s.c6.jobs.filter(j => j.m === 'lis').length)); return q; }; assert.ok(load(1) < load(0) * 0.05);
});
test('le tableau : 2f + 1 serveurs survivent à f pannes, pas à f + 1', () => {
  for (const [k, f] of [[1, 0], [3, 1], [5, 2], [9, 4]]) { const s = at('pannes'); E.setSrv(s, k); for (let i = 0; i < f; i++) s.c6.b.dn[k - 1 - i] = 99; assert.ok(E.boardUp(s), `${k} avec ${f}`); s.c6.b.dn[k - 1 - f] = 99; assert.ok(!E.boardUp(s), `${k} avec ${f + 1}`); }
});
test('avec le verrou, les comptes ne sont plus jamais mélangés', () => {
  const run = v => { const s = free(at('comptes')); s.has.verrou = v; const a = n(s, 'melange'); go(s, 60); return n(s, 'melange') - a; }; assert.ok(run(0) > 4); assert.equal(run(1), 0);
});
test('file numérotée : personne n’est réveillé pour rien, l’ordre est respecté, une panne ne bloque pas', () => {
  const a = free(at('troupeau')), v = n(a, 'vain'); go(a, 30); assert.ok(n(a, 'vain') - v > 10);
  const s = at('troupeau'); s.money = 1e9; s.seen.troupe = 1; assert.ok(E.buy(s, 'filev')); free(s); let last = 0, turns = 0; const w = n(s, 'vain');
  const look = s => { const h = s.c6.b.lock.h; if (h && h.n !== last) { assert.ok(h.n > last, `${h.n} après ${last}`); last = h.n; turns++; } assert.ok(s.c6.bill.length <= 1); };
  go(s, 40, look); s.c6.nodes.w0.down = 15; s.c6.nodes.w2.down = 15; go(s, 40, look); assert.equal(n(s, 'vain'), w); assert.ok(turns > 25, `${turns} tours`);
});
test('la note « prêt » : plus aucun prix lu à moitié changé, même après une panne du tableau', () => {
  const run = (p, crash) => { const s = free(at('prix6')); if (p) { s.money = 1e9; s.seen.moitie = 1; assert.ok(E.buy(s, 'pret')); free(s); } const a = n(s, 'prix'), v = s.c6.cfg.v; go(s, 20); if (crash) { s.c6.b.dn = [6, 6, 0]; } go(s, 40); assert.ok(s.c6.cfg.v > v + 2); return n(s, 'prix') - a; };
  assert.ok(run(0) > 3); assert.equal(run(1), 0); assert.equal(run(1, 1), 0);
});
test('ateliers : les réponses sont justes', () => {
  for (const Q of [...E.WATCHQ, ...E.ENSQ, ...E.FILEQ]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); }
  const survive = k => k - E.majority(k); assert.deepEqual([3, 4, 5].map(survive), [1, 1, 2]);
  const P = [['SUPPR', 'PRIX', 'PRET'], ['SUPPR', 'PRET', 'PRIX'], ['PRIX', 'SUPPR', 'PRET'], ['PRIX', 'PRET', 'SUPPR'], ['PRET', 'SUPPR', 'PRIX'], ['PRET', 'PRIX', 'SUPPR']]; P.forEach((o, i) => { const x = E.checkReady(o); assert.equal(x.ok, i === 0, o.join()); assert.ok(x.why.length > 20); });
});
test('la nuit des pannes : un seul bon réglage, et chaque erreur a sa raison', () => {
  for (const seed of [0, 77, 154]) for (const srv of E.SRV) for (const pat of E.PATIENCE) { const r = night(srv, pat, seed), t = `${srv} serveurs, ${pat} s : ${JSON.stringify(r)}`; assert.equal(r.won, srv === 5 && pat === 4, t); if (srv === 5 && pat === 1) assert.ok(r.flap > E.FLAP_MAX && r.rate < 5, t); if (srv === 5 && pat === 20) assert.ok(r.rate > 20, t); }
});
test('après une nuit perdue, on peut recommencer', () => {
  const s = at('pannes'); E.setSrv(s, 3); E.setPat(s, 1); E.startNight(s); assert.ok(!E.setSrv(s, 5), 'pas de réglage pendant la nuit'); go(s, E.NIGHT_TIME + 1); assert.ok(!s.c6.rush.won); assert.ok(E.setSrv(s, 5) && E.setPat(s, 4)); go(s, 3); assert.ok(E.startNight(s)); go(s, E.NIGHT_TIME + 1); assert.ok(s.c6.rush.won); assert.equal(E.STEPS[s.step].id, 'fin6');
});
test('une partie rechargée continue à l’identique', () => {
  for (const id of ['deuxchefs', 'troupeau', 'fin6']) { const a = at(id), b = JSON.parse(JSON.stringify(a)); go(a, 40); go(b, 40); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))); }
});
test('la partie ne gonfle pas avec le temps', () => {
  for (const id of ['troupeau', 'fin6']) { const s = free(at(id)); go(s, 60); const a = JSON.stringify(s).length; go(s, 600); assert.ok(JSON.stringify(s).length < a * 1.3, id); assert.ok(s.c6.jobs.length < 120); assert.ok(s.c6.hs.length < 120); assert.ok(s.c6.att.length < 20); }
});
