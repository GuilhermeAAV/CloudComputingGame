import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, SHOP, STORY } from '../src/content.js';
import { LEX } from '../src/lexique.js';
import { SCH } from '../src/schemas.js';
import { play9 } from './bot9.js';

const fin8 = auto(JSON.parse(readFileSync(new URL('../src/depart9.json', import.meta.url))));
const go = (s, sec, f) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; f?.(s); } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play9({ from: fin8, until: id }).s); })();
const own = (id, ...k) => { const s = at(id); for (const x of k) { s.money = 1e9; s.seen[E.ITEMS9[x].wait] = 1; assert.ok(E.buy(s, x), x); } s.cards = []; return s; };
const waitFor = (s, id, max = 90) => { for (let i = 0; i < max * 20; i++) { E.tick(s, 0.05); if (s.cards.includes(id)) return i / 20; } assert.fail(`${id} n’arrive pas`); };

test('le chapitre 9 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6], [404, 10]]) { const from = structuredClone(fin8); from.seed += seed; const r = play9({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin9', `graine ${seed}`); assert.ok(r.t < 900, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('objectifs, cartes, pages, schémas, images et mots : rien ne manque', () => {
  for (const s of E.STEPS9) assert.ok(GOALS[s.id], s.id);
  const pic = i => readFileSync(new URL(`../src/img/${i}.webp`, import.meta.url)).length > 500;
  for (const k in E.ITEMS9) { assert.ok(CARDS[E.ITEMS9[k].wait], k); assert.ok(CARDS[k + '9'], k + '9'); assert.ok(SHOP.some(x => x.k === k), k); assert.ok(pic(k), k); }
  for (const [k, c] of Object.entries(CARDS)) assert.ok(pic(c.i), k); for (const n of NOTES) assert.ok(pic(n.i), n.id);
  const ids = new Set(NOTES.map(x => x.id)); assert.equal(ids.size, NOTES.length, 'deux pages du même nom'); for (const x of STORY) assert.ok(ids.has(x.n), x.n);
  for (const c of Object.values(CARDS)) { for (const n of c.c || []) assert.ok(ids.has(n), n); if (c.s) assert.ok(SCH[c.s], c.s); } for (const n of NOTES) if (n.s) assert.ok(SCH[n.s], n.s);
  for (const m of JSON.stringify([CARDS, NOTES]).matchAll(/\[[^\]|"]+\|(\w+)\]/g)) assert.ok(LEX[m[1]], m[1]);
  const got = new Set(Object.values(CARDS).flatMap(c => c.c || [])); for (const n of NOTES.filter(n => n.ch === 9)) assert.ok(got.has(n.id), `${n.id} ne s’ouvre jamais`);
});
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { rempli9: 'complet', lointain9: 'lent9', pareil9: 'complet', ecrase9: 'abime', images9: 'plein10', inconnu9: 'tard9', travaux9: null, coupure9: 'coupe9', acharne9: null };
  for (const k in E.ITEMS9) for (const seed of [0, 60, 120]) { const I = E.ITEMS9[k], s = at(I.at); s.seed += seed; s.money = 1e9; const c = real[I.wait], a = s.c9.cnt[c] || 0; assert.ok(!E.buy(s, k), `${k} trop tôt`); waitFor(s, I.wait); if (c) assert.ok((s.c9.cnt[c] || 0) > a, k); assert.ok(E.buy(s, k), k); }
});
test('la mémoire ne déborde jamais, dans toute la partie', () => {
  let n = 0; const s = structuredClone(fin8); E.start9(s); let think = 0;
  while (E.STEPS[s.step].id !== 'canicule' && n++ < 20 * 900) { E.tick(s, 0.05); s.cards = []; for (const h of [0, 1]) assert.ok(E.used9(s, h) <= E.ROOM9, `${E.STEPS[s.step].id} : ${E.used9(s, h)}`); if ((think += 0.05) > 2) { think = 0; for (const k in E.ITEMS9) { s.money = 1e9; E.buy(s, k); } } }
  assert.equal(E.STEPS[s.step].id, 'canicule');
});
test('le ballon rend 4 Go par VM, le partage environ un tiers', () => {
  const a = own('rempli'); go(a, 25); assert.equal(E.used9(a, 0), 48); assert.equal(E.onHost(a, 0).length, 4); const b = own('lointain'); assert.equal(E.onHost(b, 0).length, 6); assert.equal(E.used9(b, 0), 48);
  const s = at('ecrase'); for (const h of [0, 1]) { const L = E.onHost(s, h), os = new Set(L.map(v => v.os)).size; assert.equal(E.used9(s, h), L.length * 4 + os * 4); } const g = 1 - (E.used9(s, 0) + E.used9(s, 1)) / (E.raw9(s, 0) + E.raw9(s, 1)); assert.ok(g > 0.3 && g < 0.42, g);
});
test('Puma : des réponses plus rapides, et la mémoire prêtée est rendue', () => {
  const lat = s => { let m = 0; go(s, 25); go(s, 12, s => (m = Math.max(m, s.c9.lat))); return m; }, hold = s => { s.c9.near = -1e9; return s; }; const a = lat(at('lointain')), b = lat(hold(own('lointain', 'voisin'))); assert.ok(a > 5 && b < 4, `${a} ${b}`);
  const s = own('lointain', 'voisin'); let top = 0; for (let i = 0; i < 60 * 20 && E.STEPS[s.step].id !== 'ecrase' && E.onHost(s, 1).length < 6; i++) { E.tick(s, 0.05); s.cards = []; top = Math.max(top, s.c9.lend); } assert.equal(top, 8); assert.equal(s.c9.lend, 0); assert.equal(E.onHost(s, 1).length, 6);
});
test('écrire dans un carré commun : des voisines abîmées sans copie, aucune avec', () => {
  const a = at('ecrase'); let bad = 0; go(a, 14, s => (bad = Math.max(bad, s.c9.vms.filter(v => v.bad > 0).length))); assert.ok(bad >= 3, bad);
  const s = own('ecrase', 'cow'), u = E.used9(s, 0); let top = u; bad = 0; go(s, 13, s => { bad += s.c9.vms.filter(v => v.bad > 0).length; top = Math.max(top, E.used9(s, 0)); }); assert.equal(bad, 0); assert.ok(top > u);
});
test('le disque : chaque image se relit en entier, et rien n’y est en double', () => {
  const s = own('images9', 'blocs'); go(s, 12, s => { const l = s.c9.disk.filter(Boolean).map(x => x.c); assert.equal(new Set(l).size, l.length); for (const I of s.c9.ims) for (const b of I.L) assert.ok(l.includes(b), b); });
  assert.ok(E.full9(s) < 0.6 * E.raw10(s)); for (const x of s.c9.disk.filter(Boolean)) assert.equal(x.n, s.c9.ims.filter(I => I.L.includes(x.c)).length + (s.c9.cur?.L.some((b, i) => b === x.c && ['neuf', 'deja'].includes(s.c9.cur.st[i])) ? 1 : 0), x.c);
});
test('le filtre : jamais faux quand il dit « jamais vu », et bien moins de lectures', () => {
  const s = own('inconnu', 'filtre'); s.c9.lanes = []; for (const I of E.IMAGES9) for (const b of I[1]) if (!E.maybe(s, b)) assert.ok(!s.c9.disk.some(x => x?.c === b), b); let d = 0; for (let i = 0; i < 30 * 20 && E.STEPS[s.step].id === 'inconnu'; i++) { E.tick(s, 0.05); s.cards = []; d = Math.max(d, s.c9.lanes[0]?.d || 0); } assert.ok(d < E.LATE9); assert.ok(s.c9.skip > s.c9.look, `${s.c9.skip} ${s.c9.look}`);
});
test('déménager : longue coupure avec un arrêt, courte avec des tours', () => {
  const one = s => { s.c9.fix = { h: null }; s.step = E.stepIndex('fin9'); const v = s.c9.vms[0]; assert.ok(E.move9(s, v, 1 - v.h)); const h = 1 - v.h; for (let i = 0; i < 400 && s.c9.mg; i++) { E.tick(s, 0.05); s.cards = []; } assert.equal(v.h, h); assert.ok(!v.down); return s.c9.last; };
  const a = one(at('coupure9')), b = one(at('acharne')); assert.ok(a > 2.5 && b < 1, `${a} ${b}`);
});
test('une VM trop agitée ne finit jamais sans frein', () => {
  const s = at('acharne'); go(s, 50); assert.ok(s.c9.mg?.r > 15); assert.equal(s.c9.moved, 0); s.money = 1e9; assert.ok(E.buy(s, 'frein')); for (let i = 0; i < 400 && s.c9.mg; i++) { E.tick(s, 0.05); s.cards = []; } assert.equal(s.c9.mg, null); assert.ok(s.c9.last < 1);
});
test('ateliers : une bonne réponse, une explication pour chaque cas', () => { for (const Q of [...E.PAGEQ, ...E.FILQ]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); } const C = E.COPY9; let m = C.all; for (let i = 0; i < 6; i++) m = C.dirty(m / C.net); assert.equal(m, 8); assert.ok(m / C.net < 0.2); });
test('la canicule : un seul bon réglage, et chaque erreur a sa raison', () => {
  const why = (t, n) => (n === 100 ? 'chaudplein' : t === 30 ? 'chaudlong' : n === 20 ? 'chaudlent' : 'chaudcoupe');
  for (const seed of [0, 77]) for (const t of E.TURNS) for (const n of E.NETS) { const s = at('canicule'); s.seed += seed; assert.ok(E.setTurns(s, t) && E.setNet(s, n)); go(s, 3); assert.ok(E.startHeat(s)); assert.ok(!E.setNet(s, 60)); let k = null; for (let i = 0; i < 90 * 20 && s.c9.rush.on; i++) { E.tick(s, 0.05); k = s.cards.find(x => x.startsWith('chaud')) || k; s.cards = []; } const good = t === 3 && n === 60, d = `${t}, ${n} : ${JSON.stringify(s.c9.rush)}`; assert.equal(s.c9.rush.won, good, d); assert.equal(k, good ? null : why(t, n), d); if (good) assert.ok(s.c9.rush.max < 1.3 && s.c9.rush.t < 80, d); }
});
