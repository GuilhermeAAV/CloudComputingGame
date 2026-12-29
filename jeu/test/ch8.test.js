import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { LEX } from '../src/lexique.js';
import { SCH } from '../src/schemas.js';
import { play8 } from './bot8.js';

const fin7 = auto(JSON.parse(readFileSync(new URL('../src/depart8.json', import.meta.url))));
const go = (s, sec, f) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; f?.(s); } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play8({ from: fin7, until: id }).s); })();
const own = (id, ...k) => { const s = at(id); for (const x of k) { s.money = 1e9; s.seen[E.ITEMS8[x].wait] = 1; assert.ok(E.buy(s, x), x); } s.cards = []; return s; };
const answer = (s, max = 60) => { const t = s.c8.rap?.t; for (let i = 0; i < max * 20; i++) { E.tick(s, 0.05); s.cards = []; if (s.c8.rap && s.c8.rap.t !== t) return s.c8.rap; } assert.fail('pas de réponse'); };
const exact = s => assert.deepEqual(E.drift(s), [0, 0, 0, 0]);

test('le chapitre 8 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6]]) { const from = structuredClone(fin7); from.seed += seed; const r = play8({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin8', `graine ${seed}`); assert.ok(r.t < 1000, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('objectifs, cartes, pages, schémas et mots : rien ne manque', () => {
  for (const s of E.STEPS8) assert.ok(GOALS[s.id], s.id);
  for (const k in E.ITEMS8) { assert.ok(CARDS[E.ITEMS8[k].wait], k); assert.ok(CARDS[k + '8'], k + '8'); }
  const ids = new Set(NOTES.map(x => x.id)); assert.equal(ids.size, NOTES.length, 'deux pages du même nom'); for (const x of STORY) assert.ok(ids.has(x.n), x.n);
  for (const c of Object.values(CARDS)) { for (const n of c.c || []) assert.ok(ids.has(n), n); if (c.s) assert.ok(SCH[c.s], c.s); } for (const n of NOTES) if (n.s) assert.ok(SCH[n.s], n.s);
  for (const m of JSON.stringify([CARDS, NOTES]).matchAll(/\[[^\]|"]+\|(\w+)\]/g)) assert.ok(LEX[m[1]], m[1]);
});
test('fenêtres courtes : 95 mots au plus', () => { for (const k of [...Object.keys(E.ITEMS8).flatMap(k => [k + '8', E.ITEMS8[k].wait]), 'intro8', 'festival8', 'festpeu', 'festsouvent', 'festrare', 'fin8']) { const c = CARDS[k], w = [c.pb, c.so, c.ga, ...(c.p || [])].filter(Boolean).join(' ').split(/\s+/).length; assert.ok(w <= 95, `${k} : ${w} mots`); } });
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { relire8: 'tard8', etapes8: 'memplein', efface8: 'refait', egal8: 'egalite', alarme8: 'sos', deborde8: 'plein8', zero8: 'zero', lourd8: 'loin8' };
  for (const k in E.ITEMS8) for (const seed of [0, 60, 120]) { const I = E.ITEMS8[k], s = at(I.at); s.seed += seed; s.money = 1e9; const c = real[I.wait], a = s.c8.cnt[c] || 0; assert.ok(!E.buy(s, k), `${k} trop tôt`); let i = 0; for (; i < 70 * 20 && !s.seen[I.wait]; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.seen[I.wait], I.wait); if (c) assert.ok(s.c8.cnt[c] > a, I.wait); else assert.ok(s.c8.lag > 13); assert.ok(E.buy(s, k), k); }
});
test('mémoire : même réponse que la méthode à la main, et bien plus vite', () => {
  const a = at('relire'); let reads = 0; go(a, 17, s => (reads = Math.max(reads, s.c8.job?.r || 0))); assert.ok(reads >= 3 && !a.c8.rap?.ok);
  const s = own('relire', 'memoire'); answer(s); const r = answer(s); assert.ok(r.ok && r.d < 13, `${r.d} s`); assert.ok(r.v <= E.FAR);
  let c = E.start8pts(s.c8.km.v), n = 0; for (;; n++) { const x = E.round7(c, E.pts8(s.c8.km.v)); if (E.same(x.c, c)) break; c = x.c; } assert.equal(n + 1, 5); s.c8.km.c.forEach((p, i) => p.forEach((x, j) => assert.ok(Math.abs(x - c[i][j]) < 1e-6)));
});
test('recette : la mémoire ne déborde plus, et le compte est juste', () => { const r = answer(own('etapes', 'recette')); assert.ok(r.ok); assert.equal(r.v, E.NIGHT8.reduce((a, b) => a + b)); assert.equal(answer(at('etapes')).why, 'Mémoire pleine'); });
test('lignage : une panne ne fait refaire qu’une part, et la réponse reste la même', () => {
  const s = own('efface', 'lignage'); let lit = new Set(); let r; for (let i = 0; i < 60 * 20 && !(r?.ok && s.c8.redo); i++) { E.tick(s, 0.05); s.cards = []; r = s.c8.rap; if (s.c8.redo) for (const m of E.MACH) if (s.c8.run[m]?.ph === 'lit') lit.add(s.c8.run[m].i); } assert.ok(r.ok && r.v <= E.FAR); assert.deepEqual([...lit], [2]);
});
test('PageRank : les chiffres du cours', () => {
  let r = [1, 1, 1, 1]; r = E.rank8(r); [1.85, 0.575, 0.575, 1].forEach((x, i) => assert.ok(Math.abs(r[i] - x) < 1e-9)); for (let i = 0; i < 40; i++) r = E.rank8(r); [1.44, 0.46, 0.73, 1.37].forEach((x, i) => assert.ok(Math.abs(r[i] - x) < 0.006, r[i]));
  const v = answer(own('egal', 'rang')).v; let e = [1, 1, 1, 1]; for (let i = 0; i < E.ROUNDS; i++) e = E.rank8(e); v.forEach((x, i) => assert.ok(Math.abs(x - e[i]) < 1e-9)); const flat = answer(at('egal')); assert.deepEqual(flat.v, [3, 1, 1, 1]); assert.ok(!flat.ok);
});
test('retard : grand calcul, petits lots, un par un', () => {
  const top = s => { let m = 0; go(s, 8); go(s, 30, s => (m = Math.max(m, s.c8.lag))); return m; }; const hold = (s, id) => { s.step = E.stepIndex(id); s.stepT = 1e9; return s; };
  const a = top(at('direct')), l = own('direct', 'lots'), b = (go(l, 6), top(l)), c = top(hold(own('alarme', 'flux'), 'fin8')); assert.ok(a > 13 && b < 7 && c < 3, `${a} ${b} ${c}`);
});
test('alarme : trop tard avec les lots, à temps un par un', () => { const s = at('alarme'); go(s, 14); assert.ok(s.c8.scr.sos.d > E.SOSMAX); const f = own('alarme', 'flux'); for (let i = 0; i < 400 && !f.c8.scr.sos; i++) { E.tick(f, 0.05); f.cards = []; } assert.ok(f.c8.scr.sos.d < 2); });
test('back-pressure : des clients perdus sans elle, aucun avec', () => { const a = at('deborde'); go(a, 22); assert.ok(a.c8.gone >= 5); const s = own('deborde', 'vanne'); let w = 0; go(s, 30, s => (w = Math.max(w, E.unread(s)))); assert.equal(s.c8.gone, 0); assert.ok(w > 10); });
test('repères : chaque client compté une seule fois, même avec des pannes au hasard et une foule', () => {
  // pannes toutes les 13 s : presque aucune photo n'aboutit, mais le total reste juste et tout se rattrape ; toutes les 26 s : les photos avancent aussi
  for (const gap of [260, 520]) for (const seed of [1, 2, 3, 4]) {
    const s = at('festival'); s.seed += seed * 97; if (seed > 2) E.setCounters(s, 4); s.c8.it = [3, 8, 5, 12][seed - 1]; const e0 = s.c8.good?.e || 0; let hits = 0;
    for (let i = 0; i < 160 * 20; i++) { E.tick(s, 0.05); s.cards = []; if (i % 700 === 350) s.c8.pk = { t: 9 }; if (i % gap === 130 + seed * 7 && s.c8.stop <= 0) { E.fallK(s, E.CPT[(i / gap | 0) % s.c8.P], 2); hits++; } exact(s); }
    const t = `graine ${seed}, une panne toutes les ${gap / 20} s : ${hits} pannes, photos ${e0} à ${s.c8.good.e}`; assert.ok(hits >= 3000 / gap - 1, t); if (gap === 520) assert.ok(s.c8.good.e >= e0 + 4, t);
    for (let i = 0; i < 200 * 20 && E.lag8(s) >= 5; i++) { E.tick(s, 0.05); s.cards = []; exact(s); } assert.ok(E.lag8(s) < 5, `${t}, pas rattrapé`); assert.ok(s.c8.scr.tot.reduce((a, b) => a + b) > 200);
  }
});
test('sans repères, une panne rend le total faux', () => { const s = at('zero'); go(s, 14); assert.ok(E.drift(s).some(x => x > 0)); });
test('tiroirs : après une panne, on relit bien moins', () => {
  const back = k => { const s = k ? own('lourd', 'tiroirs') : at('lourd'); s.c8.rec = 0; for (let i = 0; i < 90 * 20 && !s.c8.rec; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.c8.rec); exact(s); return s.c8.back; }; const a = back(0), b = back(1); assert.ok(a >= 20 && b <= 8, `${a} ${b}`);
});
test('ateliers : une bonne réponse, une explication pour chaque cas', () => { for (const Q of [...E.WINQ, ...E.MARKQ, ...E.LSMQ]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); } });
test('le festival : un seul bon réglage, et chaque erreur a sa raison', () => {
  for (const seed of [0, 77]) for (const P of E.COUNTERS) for (const it of E.EVERY) { const s = at('festival'); s.seed += seed; assert.ok(E.setCounters(s, P) && E.setEvery(s, it)); go(s, 3); assert.ok(E.startFest(s)); assert.ok(!E.setEvery(s, 10)); let k = null; for (let i = 0; i < 82 * 20 && s.c8.rush.on; i++) { E.tick(s, 0.05); k = s.cards.find(x => x.startsWith('fest')) || k; s.cards = []; exact(s); } const good = P === 4 && it === 10, t = `${P}, ${it} : ${JSON.stringify(s.c8.rush)}`; assert.equal(s.c8.rush.won, good, t); if (good) assert.ok(s.c8.rush.max < 12, t); assert.equal(k, good ? null : P < 4 ? 'festpeu' : it === 2 ? 'festsouvent' : 'festrare', t); }
});
test('après un festival raté, on peut recommencer', () => { const s = at('festival'); E.startFest(s); go(s, 82); assert.ok(!s.c8.rush.won); assert.ok(E.setCounters(s, 4) && E.setEvery(s, 10)); go(s, 3); assert.ok(E.startFest(s)); go(s, 82); assert.equal(E.STEPS[s.step].id, 'fin8'); });
test('une partie rechargée continue à l’identique, et ne gonfle pas avec le temps', () => {
  for (const id of ['etapes', 'efface', 'deborde', 'lourd', 'fin8']) { const a = at(id), b = JSON.parse(JSON.stringify(a)); go(a, 30); go(b, 30); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), id); }
  const s = at('fin8'); go(s, 60); const a = JSON.stringify(s).length; go(s, 500); assert.ok(JSON.stringify(s).length < a * 1.3); assert.ok(s.c8.jobs.length < 80 && s.c8.log.l0.length < 60);
});
