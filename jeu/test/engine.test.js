import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import { CARDS, GOALS, NOTES, STORY } from '../src/content.js';
import { LEX, split } from '../src/lexique.js';
import { SCH } from '../src/schemas.js';
import { play } from './bot.js';

const at = (until, seed = 1) => { const { s } = play({ until, seed }); s.cards = []; return s; };
const run = (s, secs) => { for (let i = 0; i < secs * 20; i++) E.tick(s, 0.05); };
const leak = (s, secs = 13) => { s.leak = { t: 0, m: null, p: 0 }; run(s, secs); };

test('le chapitre se termine, avec des joueurs rapides ou lents', () => {
  for (const [seed, react] of [[1, 1], [2, 1], [3, 1.6], [4, 2.5], [5, 2.5], [6, 1.2]]) {
    const { s } = play({ seed, react }); assert.equal(E.STEPS[s.step].id, 'fin', `graine ${seed}`); assert.ok(s.t > 12 * 60 && s.t < 40 * 60, `durée ${s.t / 60}`);
  }
});
test('le premier serveur arrive en 1 min 30 à 3 min, même en cliquant lentement', () => {
  for (const react of [1.5, 3, 5, 8]) for (const seed of [1, 2, 3]) {
    const s = E.newGame(seed); let c = 0; while (!s.has.server && s.t < 600) { E.tick(s, 0.05); if ((c += 0.05) < react) continue; c = 0; const w = E.waiting(s)[0]; if (w) E.send(s, w.id); if (!E.buy(s, 'server') && s.taxis.length < 2) E.buy(s, 'taxi'); }
    assert.ok(s.t > 90 && s.t < 180, `${react} s par clic : ${Math.round(s.t)} s`);
  }
  assert.equal(GOALS.vingt.n({ paid: 0 })[1], E.FIRST);
});
test('l’argent ne passe jamais sous zéro et reste un nombre', () => { const s = at('sms', 3); for (let i = 0; i < 5; i++) E.buy(s, 'vm'); for (let i = 0; i < 4000; i++) { E.tick(s, 0.05); assert.ok(s.money >= 0 && Number.isFinite(s.money)); } });
test('sans rien faire, la partie ne se bloque pas', () => { const s = E.newGame(9); run(s, 400); assert.ok(s.lost > 0); const r = E.waiting(s)[0]; assert.ok(r && E.send(s, r.id)); run(s, 20); assert.equal(s.paid, 1); });
test('un seul système : la fuite arrête aussi les courses', () => { const s = at('panne'); leak(s); assert.equal(E.alive(s, 'courses').length, 0); assert.ok(s.seen.crash1); });
test('système en panne : on peut encore envoyer les taxis à la main', () => { const s = at('panne'); leak(s); run(s, 8); const r = E.waiting(s)[0]; assert.ok(r); s.taxis[0].ride = null; assert.ok(E.send(s, r.id)); });
test('avec des VM : les courses continuent', () => { const s = at('cloud'); leak(s); assert.equal(E.alive(s, 'pay').length, 0); assert.ok(E.alive(s, 'courses').length > 0); assert.ok(s.seen.crash2); });
test('conteneurs sans limite : le voisin tombe aussi ; avec limite : non', () => {
  const s = at('ranger'), p = E.hosts(s, 'pay')[0]; if (!p.up) { E.restart(s, p.id); run(s, 8); } assert.ok(E.addSvc(s, p.id, 'sms')); run(s, 3); leak(s); assert.equal(p.up, false);
  const u = at('dockerfile'), q = E.hosts(u, 'pay')[0]; run(u, 8); E.restart(u, q.id); run(u, 8); leak(u); assert.equal(q.up, true); assert.equal(q.svcs.find(v => v.k === 'pay').up, false); assert.ok(q.svcs.find(v => v.k !== 'pay').up);
});
test('relancer avant la panne compte aussi', () => { const s = at('panne'); s.leak = { t: 0, m: null, p: 0 }; run(s, 5); assert.ok(E.reboot(s, s.leak.m)); run(s, 9); assert.ok(s.step > E.stepIndex('panne')); });
test('sans conteneurs : une seule application par VM', () => { const s = at('image'); assert.equal(E.addSvc(s, s.machines[0].id, 'pay'), false); });
test('on ne peut pas supprimer la dernière copie d’un service', () => { const s = at('ranger'), p = E.hosts(s, 'pay')[0]; assert.equal(E.dropSvc(s, p.id, 'pay'), false); assert.equal(E.canReturn(s, p), false); });
test('l’image raccourcit le démarrage', () => { const s = at('image'); assert.equal(E.vmBoot(s), 25); s.money = 999; E.buy(s, 'image'); assert.equal(E.vmBoot(s), 8); });
test('l’orchestrateur replace les conteneurs d’une machine disparue', () => {
  const s = at('match'); s.want = { courses: 2, pay: 1, sms: 1 }; run(s, 5); const h = E.hosts(s, 'sms')[0]; s.machines = s.machines.filter(m => m !== h); assert.ok(s.machines.length > 1); run(s, 6); assert.ok(E.alive(s, 'sms').length >= 1); assert.ok(E.alive(s, 'pay').length >= 1);
});
test('Dockerfile : FROM d’abord, CMD à la fin, l’installation avant le code', () => {
  const ok = o => E.checkDockerfile(o.split(' ')); assert.equal(ok('RUN FROM ADD CMD').ok, false); assert.equal(ok('FROM CMD RUN ADD').ok, false); assert.ok(ok('FROM ADD RUN CMD').slow); assert.equal(ok('FROM RUN ADD CMD').ok, true);
});
test('le soir de match peut être perdu, puis recommencé', () => { const s = at('match'); s.taxis = s.taxis.slice(0, 2); s.taxis.forEach(t => { t.ride = null; }); E.startMatch(s); run(s, 80); assert.equal(s.match.won, false); assert.equal(s.cards.at(-1), 'matchperdu'); assert.ok(E.startMatch(s)); assert.equal(s.match.tries, 2); });
test('une partie sauvegardée reprend à l’identique', () => { const a = at('conteneurs'), b = JSON.parse(JSON.stringify(a)); run(a, 60); run(b, 60); assert.deepEqual(JSON.parse(JSON.stringify(a)), b); });
test('chaque étape a son objectif, et chaque page du carnet s’ouvre par une carte', () => {
  for (const x of E.STEPS) assert.ok(GOALS[x.id], x.id); const opened = new Set(Object.values(CARDS).flatMap(c => c.c || [])); for (const n of NOTES) { assert.ok(opened.has(n.id), n.id); assert.ok(E.stepIndex(n.step) >= 0, n.step); }
});

test('les textes : liens du lexique valides, schémas présents, fenêtres courtes', () => {
  const all = JSON.stringify([CARDS, GOALS, NOTES, LEX]); for (const m of all.matchAll(/\[([^\]|"]+)\|(\w+)\]/g)) assert.ok(LEX[m[2]], m[0]);
  for (const [k, c] of Object.entries(CARDS)) { const t = [...(c.p || []), c.pb, c.so, c.ga].filter(Boolean).join(' '); assert.ok(t, k); assert.ok(t.split(/\s+/).length <= 95, `${k} : ${t.split(/\s+/).length} mots`); if (c.s) assert.ok(SCH[c.s], k); }
  for (const n of NOTES) { assert.ok(n.br && n.lived && n.p.length, n.id); if (n.s) assert.ok(SCH[n.s], n.id); }
  for (const x of STORY) { assert.ok(NOTES.some(n => n.id === x.n), x.n); for (const k of x.k) assert.ok(CARDS[k], k); }
  assert.deepEqual(split('un hyperviseur'), ['un ', ['hyperviseur', 'hyperviseur']]);
});
