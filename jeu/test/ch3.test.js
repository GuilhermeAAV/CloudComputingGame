import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auto } from './bot.js';
import * as E from '../src/engine.js';
import { play3 } from './bot3.js';

const START = auto(JSON.parse(readFileSync(new URL('../src/depart3.json', import.meta.url))));
const at = (until, seed = 1) => { const { s } = play3({ until, seed, from: { ...START, seed } }); s.cards = []; assert.equal(E.STEPS[s.step].id, until); return s; };
const run = (s, secs, f) => { for (let i = 0; i < secs * 20; i++) { E.tick(s, 0.05); f?.(); } };
const rich = s => { s.money = 1e9; return s; };

test('le chapitre 3 se termine, avec des joueurs rapides ou lents', () => {
  for (const [seed, react] of [[1, 1], [2, 1.6], [3, 2.5], [4, 1.2], [5, 4]]) { const { s, t } = play3({ seed, react, from: { ...START, seed } }); assert.equal(E.STEPS[s.step].id, 'fin3', `graine ${seed}`); assert.ok(t > 4 * 60 && t < 40 * 60, `durée ${t / 60}`); assert.ok(s.money >= 0); }
});
test('la partie toute prête est valide', () => { assert.equal(START.v, 1); assert.equal(E.STEPS[START.step].id, 'fin2'); assert.ok(START.c2 && !START.c3); });
test('sans achat, chaque problème finit par se montrer, et l’achat attend ce moment', () => {
  for (const [step, c] of [['disque', 'perte'], ['base', 'separe'], ['lectures', 'lectures'], ['ecritures', 'ecritures'], ['positions', 'positions'], ['objets', 'images'], ['familles', 'recherche'], ['fichiers', 'fichiers'], ['double', 'double'], ['cqrs', 'croise']]) {
    const s = rich(step === 'disque' ? (() => { const x = structuredClone(START); E.start3(x); return x; })() : at(step)); run(s, 0.1); assert.ok(!s.seen[c], c); const k = Object.keys(E.ITEMS).find(k => E.ITEMS[k].wait === c && E.ITEMS[k].ch === 3); assert.equal(E.canBuy(s, k), false, k); run(s, 45); assert.ok(s.seen[c], c); assert.ok(E.canBuy(s, k), k);
  }
});
test('un arrêt efface le disque temporaire, pas le disque persistant', () => {
  const s = rich(structuredClone(START)); E.start3(s); run(s, 21); assert.ok(s.c3.dis > 3); run(s, 3); assert.equal(s.c3.crash, 1); assert.equal(s.c3.rows, 0); run(s, 12); assert.ok(E.buy(s, 'ebs')); let low = 1e9; run(s, 15, () => { if (s.c3.crash === 2) low = Math.min(low, s.c3.rows); }); assert.equal(s.c3.crash, 2); assert.ok(low > 0 && low < 1e9, `gardées ${low}`);
});
test('avec une base partagée, plus aucune commande introuvable', () => { const s = rich(at('base')); run(s, 40); assert.ok(s.c3.cnt.absent > 2); assert.ok(E.buy(s, 'sql')); const n = s.c3.cnt.absent; run(s, 60); assert.equal(s.c3.cnt.absent, n); });
test('les secondaires soulagent les lectures, mais pas les écritures', () => {
  const s = at('ecritures'); while (E.grow(s, 'sec', 1)); run(s, 40); assert.ok(s.c3.nodes.sql.load > 0.9 && s.c3.nodes.sec.load < 0.7, `${s.c3.nodes.sql.load} ${s.c3.nodes.sec.load}`); assert.ok(E.buy(rich(s), 'shard')); run(s, 40); assert.ok(s.c3.nodes.sql.load < 0.95, `${s.c3.nodes.sql.load}`);
});
test('changer le nombre de morceaux déménage presque tout, ajouter un serveur clé/valeur non', () => {
  const s = at('quatrieme'); assert.ok(E.grow(s, 'sql', 1)); assert.equal(s.c3.part, 75); assert.equal(E.grow(s, 'sql', 1), false); run(s, 11); assert.equal(s.c3.mv, 0); assert.equal(E.STEPS[s.step].id, 'positions');
  const u = at('objets'); assert.ok(E.grow(u, 'kv', 1)); assert.equal(u.c3.mv, 0); assert.equal(E.grow(u, 'obj', 1), false);
});
test('une recherche interroge tous les morceaux, sauf avec une base de documents', () => {
  const s = rich(at('familles')); let all = 0; run(s, 30, () => { all = Math.max(all, new Set(s.c3.jobs.filter(j => j.k === 'che' && j.ph === 'q' && j.fan).map(j => j.ln)).size); }); assert.equal(all, s.c3.nodes.sql.n);
  E.buy(s, 'doc'); run(s, 20, () => assert.ok(!s.c3.jobs.some(j => j.ph !== 'drop' && j.k === 'che' && j.r.includes('sql'))));
});
test('les fichiers en morceaux envoient dix fois moins', () => { const s = rich(at('fichiers')); const a = s.c3.sent || 0; run(s, 35); const b = s.c3.sent; assert.ok(b - a >= 40); E.buy(s, 'chunks'); run(s, 35); assert.ok(s.c3.sent - b <= 6); });
test('avec le journal, plus aucune annonce oubliée, et « Livreurs » le relit après sa panne', () => {
  const s = rich(at('double')); run(s, 40); assert.ok(s.c3.cnt.oubli > 2); E.buy(s, 'es'); const n = s.c3.cnt.oubli; let down = 0, replay = 0; run(s, 40, () => { down ||= s.c3.nodes.livr.down > 0; replay ||= s.c3.jobs.some(j => j.k === 'rejeu'); }); assert.ok(down && replay); assert.equal(s.c3.cnt.oubli, n); assert.equal(E.STEPS[s.step].id, 'cqrs');
});
test('la page « Mes commandes » : trois lectures avant la vue, aucune après', () => {
  const s = rich(at('cqrs')); run(s, 5); assert.equal(s.c3.jobs.find(j => j.k === 'his').r.filter(x => x === 'sql').length, 3); run(s, 40); assert.ok(E.buy(s, 'cqrs')); run(s, 5); assert.ok(s.c3.jobs.filter(j => j.k === 'his' && j.ph !== 'drop').every(j => !j.r.includes('sql')));
});
test('ateliers : une seule bonne réponse, et chaque erreur est expliquée', () => { for (const Q of [...E.HASH, ...E.FAMILIES]) { assert.ok(Q.a[Q.ok] && Q.yes && Q.no, Q.q); if (Q.bar) assert.equal(Q.bar.reduce((a, b) => a + b[1], 0), 100); } assert.equal(new Set(E.FAMILIES.map(x => x.ok)).size, 6); });
test('la promo se perd sans préparation, se gagne avec, et se recommence', () => {
  const s = at('promo'), u = structuredClone(s); assert.ok(E.startPromo(s)); run(s, 77); assert.equal(s.c3.rush.won, false); assert.ok(s.seen.promoperdue); assert.ok(E.startPromo(s));
  E.grow(u, 'doc', 1); E.grow(u, 'sql', 1); run(u, 15); E.startPromo(u); run(u, 77); assert.equal(E.STEPS[u.step].id, 'fin3');
});
test('une partie du chapitre 3 reprend à l’identique', () => { for (const k of ['base', 'familles', 'cqrs']) { const a = at(k), b = JSON.parse(JSON.stringify(a)); run(a, 40); run(b, 40); assert.equal(JSON.stringify(a), JSON.stringify(b), k); } });
test('longue partie : rien ne s’accumule sans fin, même si la base sature', () => { const s = at('objets'); run(s, 600); assert.ok(s.c3.jobs.length < 250, `${s.c3.jobs.length} tâches`); const e = play3({ from: START }).s; run(e, 600); assert.ok(e.c3.jobs.length < 150, `${e.c3.jobs.length}`); assert.ok(Number.isFinite(e.money) && e.money >= 0); });
