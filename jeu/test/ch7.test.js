import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { play7 } from './bot7.js';

const fin6 = auto(JSON.parse(readFileSync(new URL('../src/depart7.json', import.meta.url))));
const go = (s, sec, f) => { for (let i = 0; i < sec * 20; i++) { E.tick(s, 0.05); s.cards = []; f?.(s); } return s; };
const at = (() => { const M = {}; return id => structuredClone(M[id] ??= play7({ from: fin6, until: id }).s); })();
const n = (s, k) => s.c7.cnt[k] || 0;
const own = (id, ...k) => { const s = at(id); for (const x of k) { s.money = 1e9; s.seen[E.ITEMS7[x].wait] = 1; assert.ok(E.buy(s, x), x); } s.cards = []; return s; };
const report = (s, max = 60) => { const t = s.c7.rap?.t; for (let i = 0; i < max * 20; i++) { E.tick(s, 0.05); s.cards = []; if (s.c7.rap && s.c7.rap.t !== t) return s.c7.rap; } assert.fail('pas de rapport'); };

test('le chapitre 7 se finit, quel que soit le hasard ou la vitesse du joueur', () => {
  for (const [seed, react] of [[0, 1], [101, 1], [202, 3], [303, 6]]) { const from = structuredClone(fin6); from.seed += seed; const r = play7({ from, react }); assert.equal(E.STEPS[r.s.step].id, 'fin7', `graine ${seed}`); assert.ok(r.t < 1000, `${r.t} s`); assert.ok(r.s.money > 0); }
});
test('chaque étape a un objectif, chaque achat a une carte de problème puis de solution', () => {
  for (const s of E.STEPS7) assert.ok(GOALS[s.id], s.id);
  for (const k in E.ITEMS7) { assert.ok(CARDS[E.ITEMS7[k].wait], k); assert.ok(CARDS[k + '7'], k + '7'); }
  const ids = new Set(NOTES.map(x => x.id)); for (const x of STORY) assert.ok(ids.has(x.n), x.n); assert.equal(ids.size, NOTES.length, 'deux pages du même nom');
});
test('fenêtres courtes : 95 mots au plus', () => { for (const k of [...Object.keys(E.ITEMS7).flatMap(k => [k + '7', E.ITEMS7[k].wait]), 'mairie7', 'grandrapport', 'rapgros', 'rappetit', 'raplent', 'rapdouble', 'fin7']) { const c = CARDS[k], w = [c.pb, c.so, c.ga, ...(c.p || [])].filter(Boolean).join(' ').split(/\s+/).length; assert.ok(w <= 95, `${k} : ${w} mots`); } });
test('sans rien acheter, le problème de chaque étape apparaît vraiment, et l’achat attend de l’avoir vu', () => {
  const real = { tropgros: 'plein', quatrerep: 'quatre', bouchon7: 'tard', fausse7: 'faux', manque7: null, escargot7: 'tard', oubli7: 'faux', loin7: 'loin' };
  for (const k in E.ITEMS7) for (const seed of [0, 60, 120]) { const I = E.ITEMS7[k], s = at(I.at); s.seed += seed; s.money = 1e9; const a = n(s, real[I.wait]); assert.ok(!E.buy(s, k), `${k} trop tôt`); let i = 0; for (; i < 50 * 20 && !s.seen[I.wait]; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.seen[I.wait], I.wait); if (real[I.wait]) assert.ok(n(s, real[I.wait]) > a, `${I.wait} : rien ne s’est passé à l’écran`); else assert.ok(E.left7(s) === 1 && !E.up7(s, 'm2')); assert.ok(E.buy(s, k), k); }
});
test('le total par quartier est exact, avec ou sans résumé, et le résumé envoie bien moins', () => {
  const T = E.KEYS.map((_, k) => E.truth(at('bouchon'), k).n); assert.equal(T.reduce((a, b) => a + b), 80);
  const run = c => { const s = at('bouchon'); if (c) { s.has.resumer = 1; } else s.has.resumer = 0; const sent = new Set(); let r; for (let i = 0; i < 60 * 20; i++) { E.tick(s, 0.05); s.cards = []; for (const j of s.c7.jobs) if (j.m === 'pai') sent.add(j.id); if (!c && s.c7.job) s.c7.job.t = 0; if (s.c7.rap) { r = s.c7.rap; break; } } assert.deepEqual(r.v, T); assert.ok(r.ok); return sent.size; };
  const a = run(0), b = run(1); assert.equal(a, 80); assert.ok(b <= 16, `${b} envois`);
});
test('moyenne : fausse sans le nombre, juste avec, et le texte dit les bons chiffres', () => {
  const a = report(at('moyenne')); assert.equal(a.ok, 0); assert.equal(a.v[0], 9); const s = own('moyenne', 'compter'), b = report(s); assert.equal(b.ok, 1); assert.equal(b.v[0], 5.2); E.KEYS.forEach((_, k) => assert.ok(Math.abs(b.v[k] - E.truth(s, k).a) < 0.051));
  assert.match(CARDS.fausse7.pb, /9 minutes.*5,2/s);
});
test('panne : sans maître le calcul reste bloqué ; avec, le morceau est relu et le rapport est juste', () => {
  const run = m => { const s = m ? own('panne7', 'maitre') : at('panne7'); s.c7.hit = -1; for (let i = 0; i < 400 && !(s.c7.run.m2?.p > 0.4); i++) { E.tick(s, 0.05); s.cards = []; } s.c7.hit = s.c7.job.no; s.c7.nodes.m2.down = 60; delete s.c7.run.m2; const k = s.c7.job.no; let r; for (let i = 0; i < 25 * 20 && !(r?.no === k); i++) { E.tick(s, 0.05); s.cards = []; r = s.c7.rap; } return r?.no === k && r.ok; };
  assert.ok(!run(0)); assert.ok(run(1));
});
test('le maître : même avec des pannes au hasard, aucun morceau n’est perdu ni compté deux fois', () => {
  for (const seed of [1, 2, 3, 4]) { const s = at('lent7'); s.has.secours = 1; s.seed += seed * 97; let c = 0, k = 0; for (let i = 0; i < 200 * 20; i++) { E.tick(s, 0.05); s.cards = []; s.step = E.stepIndex('lent7'); if (i % 90 === 0) { const m = E.MAPS[(i / 90 + seed) % 4]; if (E.up7(s, m)) { s.c7.nodes[m].down = 5; delete s.c7.run[m]; } } if (s.c7.rap?.t !== k && s.c7.rap?.q === 'moy') { k = s.c7.rap.t; c++; assert.ok(s.c7.rap.ok, JSON.stringify(s.c7.rap)); } } assert.ok(c > 6, `${c} rapports`); }
});
test('retardataire : la copie de secours raccourcit le calcul, et ne sert pas quand tout va bien', () => {
  const run = b => { const s = at('lent7'); s.has.secours = b; s.c7.slow = { k: 'm1', v: 0.05 }; s.c7.job = null; let t = 0; while (!s.c7.job) { E.tick(s, 0.05); s.cards = []; } const k = s.c7.job.no; while (s.c7.rap?.no !== k && t < 70) { E.tick(s, 0.05); s.cards = []; s.c7.wl = 0; if (s.c7.job) s.c7.job.t = Math.min(s.c7.job.t, 5); t += 0.05; } return t; };
  const a = run(0), b = run(1); assert.ok(a > 40 && b < 18, `${a} ${b}`); const s = at('top3'); s.c7.slow = null; const d = s.c7.dups; go(s, 40); assert.equal(s.c7.dups, d);
});
test('top 3 : Forge oubliée sans marge, retrouvée avec', () => {
  const names = r => r.v.map(x => x[0]); assert.deepEqual(names(report(at('top3'))), ['Lilas', 'Moulin', 'Bassin']); assert.deepEqual(names(report(own('top3', 'marge'))), ['Lilas', 'Moulin', 'Forge']); assert.deepEqual(E.TRUETOP[2], ['Forge', 40]);
});
test('k-means : le calcul partagé donne exactement le même résultat que la méthode à la main', () => {
  let c = E.START, k = 0; for (;; k++) { const r = E.round7(c); if (E.same(r.c, c)) break; c = r.c; } assert.equal(k + 1, 5); assert.equal(Math.round(E.round7(E.START).far / 10) * 10, 640); assert.equal(Math.round(E.round7(c).far / 10) * 10, 140);
  const s = own('stations', 'kmeans'); for (let i = 0; i < 150 * 20 && !s.c7.km.stable; i++) { E.tick(s, 0.05); s.cards = []; } assert.ok(s.c7.km.stable); assert.equal(s.c7.km.n, 5); s.c7.km.c.forEach((p, i) => p.forEach((x, j) => assert.ok(Math.abs(x - c[i][j]) < 1e-6))); assert.equal(s.c7.rap.v, 140);
});
test('ateliers : les réponses sont justes', () => {
  for (const Q of [...E.MRQ, ...E.AVGQ, ...E.TOPQ]) { assert.ok(Q.a[Q.ok]); assert.ok(Q.yes && Q.no); } assert.equal((10 + 4 * 5) / 5, 6); assert.equal(E.AVGQ[0].a[E.AVGQ[0].ok], '6 min');
  const sum = c => { const T = {}; for (const [, l] of E.TOPQ[0].two) l.slice(0, c).forEach(x => { const [r, v] = x.split(' '); T[r] = (T[r] || 0) + +v; }); return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); };
  assert.deepEqual(sum(3), ['Lilas', 'Moulin', 'Bassin']); assert.deepEqual(sum(4), ['Lilas', 'Moulin', 'Forge']);
});
test('le grand rapport : un seul bon réglage, et chaque erreur a sa raison', () => {
  for (const seed of [0, 77]) for (const size of E.SIZES) for (const sp of E.SPARES) { const s = at('rapport'); s.seed += seed; assert.ok(E.setSize(s, size) && E.setSpare(s, sp)); go(s, 3); assert.ok(E.startReport(s)); assert.ok(!E.setSize(s, 4)); let k = null; for (let i = 0; i < 82 * 20 && s.c7.rush.on; i++) { E.tick(s, 0.05); k = s.cards.find(x => x.startsWith('rap')) || k; s.cards = []; } const good = size === 20 && sp === 'fin', t = `${size}, ${sp} : ${JSON.stringify(s.c7.rush)}`; assert.equal(s.c7.rush.won, good, t); if (good) assert.ok(s.c7.rush.t < 76, t); assert.equal(k, good ? null : size === 4 ? 'rapgros' : size === 200 ? 'rappetit' : sp === 'non' ? 'raplent' : 'rapdouble', t); }
});
test('après un rapport raté, on peut recommencer', () => {
  const s = at('rapport'); E.startReport(s); go(s, 82); assert.ok(!s.c7.rush.won); assert.ok(E.setSize(s, 20) && E.setSpare(s, 'fin')); go(s, 3); assert.ok(E.startReport(s)); go(s, 82); assert.equal(E.STEPS[s.step].id, 'fin7');
});
test('une partie rechargée continue à l’identique, et ne gonfle pas avec le temps', () => {
  for (const id of ['bouchon', 'lent7', 'fin7']) { const a = at(id), b = JSON.parse(JSON.stringify(a)); go(a, 30); go(b, 30); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b))); }
  const s = at('fin7'); go(s, 60); const a = JSON.stringify(s).length; go(s, 500); assert.ok(JSON.stringify(s).length < a * 1.3); assert.ok(s.c7.jobs.length < 60 && s.c7.hs.length < 150);
});
