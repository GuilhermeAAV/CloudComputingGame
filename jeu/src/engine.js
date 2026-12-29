// Moteur du jeu : un état simple (JSON) et des fonctions qui le font avancer.
// Aucun accès à la page ici, pour pouvoir le tester et le sauvegarder facilement.
import { PLACES, card, cost, note, pick, rnd } from './core.js';
import { ITEMS2, STEPS2, buy2, enter2, tick2 } from './ch2.js';
export { card, note, rnd };
import { ITEMS3, STEPS3, buy3, enter3, tick3 } from './ch3.js';
import { ITEMS4, STEPS4, buy4, enter4, tick4 } from './ch4.js';
import { ITEMS5, STEPS5, buy5, enter5, tick5 } from './ch5.js';
import { ITEMS6, STEPS6, buy6, enter6, tick6 } from './ch6.js';
import { ITEMS7, STEPS7, buy7, enter7, tick7 } from './ch7.js';
import { ITEMS8, STEPS8, buy8, enter8, tick8 } from './ch8.js';
import { ITEMS9, STEPS9, buy9, enter9, tick9 } from './ch9.js';
import { ITEMS10, STEPS10, buy10, enter10, tick10 } from './ch10.js';
import { K, fresh, grown, lostNow, nice, tickEmp, trouble, wire } from './empire.js';
export * from './empire.js';
export * from './ch2.js';
export * from './ch3.js';
export * from './ch4.js';
export * from './ch5.js';
export * from './ch6.js';
export * from './ch7.js';
export * from './ch8.js';
export * from './ch9.js';
export * from './ch10.js';

export const SVC = {
  courses: { n: 'Courses', w: 0.8 },
  pay: { n: 'Paiements', w: 0.5 },
  sms: { n: 'SMS', w: 0.35 },
};
export const TYPES = {
  gen: { n: 'Usage général', cpu: 1, ram: 4, rent: 45, d: 'Un peu de tout. Le bon choix si tu hésites.' },
  cpu: { n: 'Calcul', cpu: 2, ram: 3, rent: 80, d: 'Deux fois plus de processeur. Pour une machine qui sature.' },
  mem: { n: 'Mémoire', cpu: 1, ram: 8, rent: 70, d: 'Pour mettre beaucoup de programmes dans la même VM.' },
  io: { n: 'Entrées-sorties', cpu: 1, ram: 4, rent: 65, d: 'Des disques rapides. Aucun de tes programmes n’en a besoin.' },
};
export const GENS = {
  1: { n: 'Réécriture binaire', ov: 0.35, price: 0 },
  2: { n: 'Paravirtualisation', ov: 0.12, price: 300 },
  3: { n: 'Assistée par le matériel', ov: 0.05, price: 700 },
};
export const ORCH = {
  compose: { n: 'Docker Compose', price: 150 },
  swarm: { n: 'Docker Swarm', price: 900 },
  k8s: { n: 'Kubernetes', price: 1600 },
};
export const MAX_TAXIS = 12, MAX_ENGINE = 5, MAX_VMS = 8, OS_RAM = 1, MATCH_TIME = 75;
export const FIRST = 8; // clients à la main avant le premier serveur : assez pour sentir qu’on ne suit plus, pas plus
const TRAVEL = 1.15, QMAX = 8, LEAK_TIME = 11;

const ITEMS1 = {
  taxi: { n: 'Taxi', from: 1, price: s => Math.round(90 * 1.25 ** (s.taxis.length - 1) / 5) * 5, max: s => s.taxis.length >= MAX_TAXIS },
  engine: { n: 'Moteur', from: 2, price: s => Math.round(80 * 1.8 ** s.engine / 5) * 5, max: s => s.engine >= MAX_ENGINE },
  server: { n: 'Serveur', from: 3, price: () => 150, max: s => s.has.server },
  pay: { n: 'Paiement par carte', from: 4, price: () => 100, max: s => s.has.pay, place: 'machine' },
  hv: { n: 'Hyperviseur', from: 6, price: () => 250, max: s => s.has.hv, place: 'machine' },
  cloud: { n: 'Compte cloud', from: 8, price: () => 300, max: s => s.has.cloud },
  vm: { n: 'Louer une VM', from: 9, price: () => 0, max: s => s.machines.length >= MAX_VMS, place: 'vm' },
  image: { n: 'Image de VM', from: 10, price: () => 250, max: s => s.has.image, place: 'machine' },
  sms: { n: 'SMS aux clients', from: 11, price: () => 400, max: s => s.has.sms, place: 'vm' },
  docker: { n: 'Conteneurs', from: 12, price: () => 700, max: s => s.has.docker, place: 'machine' },
  limits: { n: 'Limites (cgroups)', from: 14, price: () => 200, max: s => s.has.limits, place: 'machine' },
  orch: { n: 'Orchestrateur', from: 16, price: () => 900, max: s => s.orch === 'swarm' || s.orch === 'k8s' },
};

const payMachine = s => s.machines.find(m => m.svcs.some(v => v.k === 'pay'));
// Chaque étape : un objectif, une demande (clients par seconde) et la condition pour passer à la suite.
const STEPS1 = [
  { id: 'premiere', rate: 0.1, done: s => s.paid >= 1 },
  { id: 'taxi2', rate: 0.17, done: s => s.taxis.length >= 2 },
  { id: 'vingt', rate: 0.28, done: s => s.paid >= FIRST },
  { id: 'serveur', rate: 0.32, done: s => s.has.server },
  { id: 'carte', rate: 0.34, done: s => s.has.pay },
  { id: 'panne', rate: 0.36, done: s => s.seen.crash1 && s.machines.every(m => m.up) },
  { id: 'hyperviseur', rate: 0.38, done: s => s.has.hv },
  { id: 'generation', rate: 0.44, done: s => s.gen > 1 },
  { id: 'cloud', rate: 0.64, done: s => s.has.cloud },
  { id: 'louer', rate: 0.66, done: s => s.machines.some(m => !m.own && m.up && m.svcs.some(v => v.k === 'courses')) },
  { id: 'image', rate: 0.68, done: s => s.has.image },
  { id: 'sms', rate: 0.7, done: s => s.has.sms && s.machines.some(m => m.up && m.svcs.some(v => v.k === 'sms')) },
  { id: 'conteneurs', rate: 0.74, done: s => s.has.docker },
  { id: 'ranger', rate: 0.78, done: s => (payMachine(s)?.svcs.length || 0) >= 2 && s.seen.crash3 },
  { id: 'limites', rate: 0.82, done: s => s.has.limits },
  { id: 'dockerfile', rate: 0.86, done: s => s.has.fixed },
  { id: 'orchestrer', rate: 0.92, done: s => s.orch === 'swarm' || s.orch === 'k8s' },
  { id: 'match', rate: 0.95, done: s => s.match?.won },
  { id: 'fin', rate: 0.95, done: s => s.ch === 2 },
];
export const STEPS = [...STEPS1, ...[...STEPS2, ...STEPS3, ...STEPS4, ...STEPS5, ...STEPS6, ...STEPS7, ...STEPS8, ...STEPS9, ...STEPS10].map(x => ({ rate: 0.95, ...x }))];
export const stepIndex = id => STEPS.findIndex(x => x.id === id);
const later = (I, ch) => Object.fromEntries(Object.entries(I).map(([k, x]) => [k, { ...x, ch, price: K[ch] === 1 ? x.price : s => nice(x.price(s) * K[ch]), from: stepIndex(x.at) }]));
export const ITEMS = { ...ITEMS1, ...later(ITEMS2, 2), ...later(ITEMS3, 3), ...later(ITEMS4, 4), ...later(ITEMS5, 5), ...later(ITEMS6, 6), ...later(ITEMS7, 7), ...later(ITEMS8, 8), ...later(ITEMS9, 9), ...later(ITEMS10, 10) };
// Les chapitres : première et dernière étape.
export const PARTS = [{ n: 1, a: 0, z: STEPS1.length - 1 }, { n: 2, a: STEPS1.length, z: stepIndex('fin2') }, { n: 3, a: stepIndex('fin2') + 1, z: stepIndex('fin3') }, { n: 4, a: stepIndex('fin3') + 1, z: stepIndex('fin4') }, { n: 5, a: stepIndex('fin4') + 1, z: stepIndex('fin5') }, { n: 6, a: stepIndex('fin5') + 1, z: stepIndex('fin6') }, { n: 7, a: stepIndex('fin6') + 1, z: stepIndex('fin7') }, { n: 8, a: stepIndex('fin7') + 1, z: stepIndex('fin8') }, { n: 9, a: stepIndex('fin8') + 1, z: stepIndex('fin9') }, { n: 10, a: stepIndex('fin9') + 1, z: stepIndex('fin10') }];
export const part = i => PARTS.find(p => i <= p.z);
wire(STEPS, ITEMS, part);

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const s = {
    v: 1, seed, t: 0, money: 60, rep: 3.5, paid: 0, lost: 0, step: 0, nid: 1, next: 0.5,
    taxis: [], engine: 0, req: [], tasks: [], recent: [], pops: [], machines: [], rr: {},
    has: {}, gen: 0, orch: null, want: { courses: 2, pay: 1, sms: 1 },
    leak: { t: 1e9, m: null, p: 0 }, fail: null, match: null, seen: {}, cards: ['bienvenue'], log: [],
    fin: { in: 0, srv: 0, sto: 0, net: 0, elec: 0 }, hist: [], sched: 0, emp: fresh(), hold: 0,
  };
  addTaxi(s);
  return s;
}
const addTaxi = s => s.taxis.push({ id: s.nid++, ride: null });
// Une journée dure 90 secondes ; la partie commence à 8 h.
export const day = s => 1 + Math.floor((s.t + 30) / 90);
// Recettes et dépenses par minute, d'après les 30 dernières secondes.
const add = (s, ...k) => k.reduce((a, x) => a + (s.fin[x] || 0), 0) * 2;
export const flows = s => [add(s, 'in', 'liv', 'com', 'app', 'rsv', 'equ', 'rap', 'dir', 'loc', 'hop', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10'), add(s, 'srv', 'sto', 'net', 'elec', 'paas', 'fn', 'rem', 'base', 'vms', 'watt', 'ctr', 'zkp', 'cal', 'spk', 'hot9', 'rmb', 'hot10', 'vol')];

/* ---------- lecture de l'état ---------- */
export const machine = (s, id) => s.machines.find(m => m.id === id);
export const alive = (s, k) => s.machines.filter(m => m.up && m.svcs.some(v => v.k === k && v.up));
export const hosts = (s, k) => s.machines.filter(m => m.svcs.some(v => v.k === k));
export const ramUsed = m => OS_RAM + m.svcs.length;
export const power = (s, m) => m.cpu * (1 - (m.own && s.has.hv ? GENS[s.gen].ov : 0));
export const saturated = m => m.up && m.qe > 2.5;
export const freeTaxis = s => s.taxis.filter(t => !t.ride).length;
export const waiting = s => s.req.filter(r => r.st === 'wait');
export const demand = s => STEPS[s.step].rate * (0.55 + 0.1 * s.rep) * (s.has.sms && alive(s, 'sms').length ? 1.05 : 1) * (s.match?.on ? 1.45 : 1);
export const opened = (s, k) => s.step >= ITEMS[k].from && !(ITEMS[k].wait && !s.seen[ITEMS[k].wait]);
export const canBuy = (s, k) => opened(s, k) && !ITEMS[k].max(s) && s.money >= ITEMS[k].price(s);
export const rideTime = s => 11.5 * 0.88 ** s.engine;
export const canHost = (s, m, k) => m.up && !m.svcs.some(v => v.k === k) && ramUsed(m) + 1 <= m.ram && (s.has.docker || !m.svcs.length || (m.own && !s.has.hv));
export const canDrop = (s, m, k) => hosts(s, k).length > 1;
export const canReturn = (s, m) => !m.own && m.svcs.every(v => hosts(s, v.k).length > 1);

/* ---------- actions du joueur ---------- */
export function send(s, id) {
  const r = s.req.find(r => r.id === id && r.st === 'wait'), t = s.taxis.find(t => !t.ride);
  if (!r || !t) return false;
  ride(s, t, r); return true;
}
function ride(s, t, r) { const d = rideTime(s) * r.len; r.st = 'ride'; t.ride = { r: r.id, to: r.b, left: d, d }; }
const svc = (k, boot = 0) => ({ k, up: boot <= 0, boot });
function addMachine(s, o) {
  const m = { id: s.nid++, own: false, type: 'gen', cpu: 1, ram: 4, up: true, boot: 0, svcs: [], q: [], load: 0, qe: 0, ...o };
  s.vmN = (s.vmN || 0) + (m.srv ? 0 : 1); m.n = m.srv ? 'Serveur' : 'VM ' + s.vmN; s.machines.push(m); return m;
}
export const vmBoot = s => (s.has.image ? 8 : 25);

export function buy(s, k, arg = {}) {
  if (!canBuy(s, k)) return false;
  const lost = lostNow(s); if (!buy1(s, k, arg)) return false;
  if (s.emp && lost && !trouble(s)) s.emp.back = { c: s.cards.at(-1) || null, v: Math.round(lost) }; return true; // le problème est réglé : la ligne repart
}
function buy1(s, k, arg) {
  const p = ITEMS[k].price(s), m = arg.m && machine(s, arg.m);
  if (ITEMS[k].ch === 2) { if (!buy2(s, k)) return false; }
  else if (ITEMS[k].ch === 3) { if (!buy3(s, k)) return false; }
  else if (ITEMS[k].ch === 4) { if (!buy4(s, k)) return false; }
  else if (ITEMS[k].ch === 5) { if (!buy5(s, k)) return false; }
  else if (ITEMS[k].ch === 6) { if (!buy6(s, k)) return false; }
  else if (ITEMS[k].ch === 7) { if (!buy7(s, k)) return false; }
  else if (ITEMS[k].ch === 8) { if (!buy8(s, k)) return false; }
  else if (ITEMS[k].ch === 9) { if (!buy9(s, k)) return false; }
  else if (ITEMS[k].ch === 10) { if (!buy10(s, k)) return false; }
  else if (k === 'taxi') addTaxi(s);
  else if (k === 'engine') s.engine++;
  else if (k === 'server') { s.has.server = 1; addMachine(s, { srv: true, own: true, ram: 8, svcs: [svc('courses')] }); card(s, 'serveur'); }
  else if (k === 'pay') { const h = m || s.machines[0]; if (!h?.up) return false; s.has.pay = 1; h.svcs.push(svc('pay')); s.leak.t = 22; card(s, 'carte'); }
  else if (k === 'hv') {
    const h = s.machines[0]; if (!h?.up) return false;
    s.has.hv = 1; s.gen = 1; s.tasks.forEach(t => { if (t.m === h.id && t.k === 'courses') back(s, t); }); s.tasks = s.tasks.filter(t => t.m !== h.id);
    s.machines = [];
    for (const x of ['courses', 'pay']) addMachine(s, { own: true, cpu: 0.5, ram: 4, svcs: [svc(x)] });
    s.leak = { t: 35, m: null, p: 0 }; card(s, 'hyperviseur');
  }
  else if (k === 'cloud') { s.has.cloud = 1; card(s, 'cloud'); }
  else if (k === 'vm') { const T = TYPES[arg.type || 'gen'], b = vmBoot(s); addMachine(s, { type: arg.type || 'gen', cpu: T.cpu, ram: T.ram, up: false, boot: b, d: b, svcs: [svc(arg.svc || 'courses')] }); card(s, 'vmlouee'); }
  else if (k === 'image') { s.has.image = 1; card(s, 'image'); }
  else if (k === 'sms') { const b = vmBoot(s); s.has.sms = 1; addMachine(s, { up: false, boot: b, d: b, svcs: [svc('sms')] }); card(s, 'sms'); }
  else if (k === 'docker') { s.has.docker = 1; card(s, 'conteneurs'); }
  else if (k === 'limits') { s.has.limits = 1; card(s, 'limites'); }
  else return false;
  s.money -= p; note(s, k === 'vm' ? `${s.machines.at(-1).n} louée, elle démarre.` : `${ITEMS[k].n} : ${k === 'taxi' || k === 'scooter' ? 'acheté' : k === 'engine' ? 'amélioré' : 'installé'}.`);
  return true;
}
export function setGen(s, g) { if (!s.has.hv || g <= s.gen || s.money < GENS[g].price) return false; s.money -= GENS[g].price; s.gen = g; note(s, `Hyperviseur : ${GENS[g].n.toLowerCase()}.`); card(s, 'gen' + g); return true; }
export function setOrch(s, o) {
  if (s.step < ITEMS.orch.from || s.orch === o || s.money < ORCH[o].price || s.orch === 'k8s') return false;
  s.money -= ORCH[o].price; s.orch = o; note(s, `${ORCH[o].n} : installé.`);
  if (o !== 'compose') for (const k in SVC) s.want[k] = Math.max(1, hosts(s, k).length);
  card(s, o === 'compose' ? 'compose' : 'orchestrateur'); return true;
}
export const manages = s => s.orch === 'swarm' || s.orch === 'k8s';
export function setWant(s, k, n) { if (!manages(s) || n < 1 || n > 6) return false; s.want[k] = n; return true; }
export function addSvc(s, id, k) { const m = machine(s, id); if (!m || !s.has[k === 'courses' ? 'server' : k] || !canHost(s, m, k)) return false; m.svcs.push(svc(k, s.has.docker ? 2 : 6)); if (manages(s)) s.want[k] = Math.max(s.want[k], hosts(s, k).length); return true; }
export function dropSvc(s, id, k) { const m = machine(s, id); if (!m || !canDrop(s, m, k)) return false; remove(s, m, k); if (manages(s)) s.want[k] = Math.max(1, hosts(s, k).length); return true; }
function remove(s, m, k) { flush(s, m, k); m.svcs = m.svcs.filter(v => v.k !== k); if (k === 'pay' && s.leak.m === m.id) calmLeak(s); }
export function giveBack(s, id) { const m = machine(s, id); if (!m || !canReturn(s, m)) return false; m.svcs.slice().forEach(v => remove(s, m, v.k)); s.machines = s.machines.filter(x => x !== m); note(s, `${m.n} rendue.`); return true; }
export function restart(s, id) {
  const m = machine(s, id); if (!m || m.boot > 0) return false;
  if (!m.up) { m.boot = m.d = m.srv ? 7 : 5; return true; }
  let ok = false; for (const v of m.svcs) if (!v.up && v.boot <= 0) { v.boot = 2; ok = true; }
  return ok;
}
// Relancer avant la panne : une petite coupure choisie, et la mémoire est rendue.
export function reboot(s, id) {
  const m = machine(s, id); if (!m?.up || s.leak.m !== id) return false;
  if (s.has.docker) { const v = m.svcs.find(v => v.k === 'pay'); flush(s, m, 'pay'); v.up = false; v.boot = 2; if (m.svcs.length > 1 && !s.seen.crash3) { s.seen.crash3 = 1; card(s, 'evite3'); } }
  else { crash(s, m); m.boot = m.d = m.srv ? 7 : 5; if (!s.has.hv && !s.seen.crash1) { s.seen.crash1 = 1; card(s, 'evite1'); } }
  calmLeak(s); return true;
}
export function restartAll(s) { return s.machines.map(m => restart(s, m.id)).some(Boolean); }
// L'atelier : l'ordre des lignes du Dockerfile décide de ce qui doit être refait à chaque version.
export function checkDockerfile(o) {
  const i = k => o.indexOf(k);
  if (i('FROM') !== 0) return { ok: false, why: 'Il faut d’abord un point de départ. FROM passe en premier, et tout le reste se pose dessus.' };
  if (i('CMD') !== o.length - 1) return { ok: false, why: 'CMD dit quoi lancer quand tout est prêt. Mets-le à la fin.' };
  if (i('RUN') > i('ADD')) return { ok: false, slow: true, why: 'Ton programme change à chaque version, et tout ce qui vient après lui est refait. Ici, Python serait réinstallé à chaque fois (40 s). Installe-le avant.' };
  return { ok: true, why: 'Python est installé une fois pour toutes. Quand ton programme change, seule sa ligne est refaite (2 s).' };
}
export function shipImage(s, order) { if (s.step < stepIndex('dockerfile') || s.has.fixed || !checkDockerfile(order).ok) return false; s.has.fixed = 1; calmLeak(s); s.leak.t = 1e9; s.fail = { t: 18 }; note(s, 'Nouvelle version des paiements, sans la fuite.'); card(s, 'image2'); return true; }
export function startMatch(s) { if (STEPS[s.step].id !== 'match' || s.match?.on) return false; s.match = { on: true, t: 0, n: 0, lost: 0, tries: (s.match?.tries || 0) + 1 }; return true; }

/* ---------- le temps qui passe ---------- */
const calmLeak = s => { s.leak = { t: 75, m: null, p: 0 }; };
const back = (s, t) => { const r = s.req.find(r => r.id === t.r); if (r && r.st === 'sys') r.st = 'wait'; };
function flush(s, m, k) { for (const t of s.tasks) if (t.m === m.id && t.ph !== 'out' && t.ph !== 'drop' && (!k || t.k === k)) { if (t.k === 'courses') back(s, t); t.dead = 1; } m.q = m.q.filter(id => !s.tasks.find(t => t.id === id)?.dead); s.tasks = s.tasks.filter(t => !t.dead); }
function route(s, r, k) {
  const a = alive(s, k); if (!a.length) return false;
  const m = a[(s.rr[k] = ((s.rr[k] || 0) + 1)) % a.length];
  s.tasks.push({ id: s.nid++, k, r: r.id, m: m.id, ph: 'in', p: 0, w: SVC[k].w }); return true;
}
function spawn(s) {
  const a = pick(s, PLACES); let b = pick(s, PLACES); while (b === a) b = pick(s, PLACES);
  const len = 0.78 + rnd(s) * 0.44, r = { id: s.nid++, a, b, len, pay: Math.round(12 * len + rnd(s) * 3 - 1), left: 24, max: 24, st: 'wait', card: false };
  if (s.match?.on) { r.match = 1; s.match.n++; }
  s.req.push(r);
  if (route(s, r, 'courses')) r.st = 'sys';
  if (s.has.pay) route(s, r, 'pay');
  if (s.has.sms) { if (route(s, r, 'sms')) cost(s, 'net', 0.15); }
}
function lose(s, r) { r.st = 'gone'; s.lost++; s.rep = Math.max(1, s.rep - 0.07); if (r.match && s.match) s.match.lost++; }
function crash(s, m) { flush(s, m); m.up = false; m.boot = 0; m.load = 0; m.qe = 0; }

export function tick(s, dt) {
  if (Math.floor((s.t + dt) / 10) > Math.floor(s.t / 10)) { s.hist ??= []; s.hist.push(flows(s).map(Math.round)); if (s.hist.length > 60) s.hist.shift(); }
  s.t += dt; const decay = Math.exp(-dt / 30); for (const k in s.fin) s.fin[k] *= decay;
  // arrivées
  s.next -= dt; if (s.next <= 0) { spawn(s); s.next += (0.6 + 0.8 * rnd(s)) / demand(s); }
  // patience
  for (const r of s.req) if (r.st !== 'ride') {
    r.left -= dt;
    if (r.left <= 0) { const t = s.tasks.find(t => t.r === r.id && t.k === 'courses' && t.ph !== 'out'); if (t) { if (t.ph === 'q') { const m = machine(s, t.m); if (m) m.q = m.q.filter(i => i !== t.id); } t.ph = 'drop'; t.p = 0; } lose(s, r); }
    else if (r.st === 'wait' && s.has.server && route(s, r, 'courses')) r.st = 'sys';
  }
  // machines
  for (const m of s.machines) {
    if (m.boot > 0) { m.boot -= dt; if (m.boot <= 0) { m.boot = 0; m.up = true; m.svcs.forEach(v => { v.up = true; v.boot = 0; }); if (s.leak.m === m.id) calmLeak(s); note(s, `${m.n} est prête.`.replace('Serveur est prête', 'Le serveur est prêt')); } }
    if (m.up) for (const v of m.svcs) if (v.boot > 0 && (v.boot -= dt) <= 0) { v.boot = 0; v.up = true; if (v.k === 'pay' && s.leak.m === m.id) calmLeak(s); }
    let b = m.up ? power(s, m) * dt : 0; const full = b || 1;
    while (b > 1e-9 && m.q.length) { const t = s.tasks.find(t => t.id === m.q[0]); if (!t) { m.q.shift(); continue; } const u = Math.min(b, t.w); t.w -= u; b -= u; if (t.w <= 1e-9) { m.q.shift(); t.ph = 'out'; t.p = 0; } }
    const e = 1 - Math.exp(-dt / 7); m.load += ((m.up ? 1 - b / full : 0) - m.load) * e; m.qe += (m.q.length - m.qe) * (1 - Math.exp(-dt / 5));
    if (m.own) cost(s, 'elec', (12 / (s.has.hv ? 2 : 1)) * dt / 60); else cost(s, 'srv', TYPES[m.type].rent * dt / 60);
  }
  if (s.has.image) cost(s, 'sto', 3 * dt / 60);
  // trajets des ronds
  for (const t of s.tasks) {
    if (t.ph === 'in') { t.p += dt / TRAVEL; if (t.p >= 1) {
      const m = machine(s, t.m), ok = m?.up && m.svcs.some(v => v.k === t.k && v.up);
      if (!ok) { back(s, t); t.dead = 1; } else if (m.q.length >= QMAX) { t.ph = 'drop'; t.p = 0; if (t.k === 'courses') { const r = s.req.find(r => r.id === t.r); if (r?.st === 'sys') lose(s, r); } } else { t.ph = 'q'; m.q.push(t.id); }
    } }
    else if (t.ph === 'out') { t.p += dt / TRAVEL; if (t.p >= 1) { t.dead = 1; const r = s.req.find(r => r.id === t.r); if (t.k === 'courses') { if (r?.st === 'sys') r.st = 'taxi'; } else if (t.k === 'pay') { if (r) r.card = true; } else s.rep = Math.min(5, s.rep + 0.004); } }
    else if (t.ph === 'drop') { t.p += dt; if (t.p > 1) t.dead = 1; }
  }
  s.tasks = s.tasks.filter(t => !t.dead);
  // taxis
  for (const t of s.taxis) {
    if (t.ride) { t.ride.left -= dt; if (t.ride.left <= 0) { const r = s.req.find(r => r.id === t.ride.r); t.ride = null; if (r) { const g = Math.round(r.pay * (r.card ? 1.25 : 1)); r.st = 'gone'; s.money += g; s.fin.in += g; s.paid++; s.rep = Math.min(5, s.rep + 0.03); s.recent.unshift({ id: r.id, a: r.a, b: r.b, g, card: r.card }); s.recent.length = Math.min(4, s.recent.length); s.pops.push({ taxi: t.id, g, t: s.t }); } } }
    if (!t.ride) { const r = s.req.find(r => r.st === 'taxi'); if (r) ride(s, t, r); }
  }
  s.req = s.req.filter(r => r.st !== 'gone'); s.pops = s.pops.filter(p => s.t - p.t < 1.4);
  tickEmp(s, dt); if (s.c2) tick2(s, dt); if (s.c3) tick3(s, dt); if (s.c4) tick4(s, dt); if (s.c5) tick5(s, dt); if (s.c6) tick6(s, dt); if (s.c7) tick7(s, dt); if (s.c8) tick8(s, dt); if (s.c9) tick9(s, dt); if (s.c10) tick10(s, dt);
  leakTick(s, dt); failTick(s, dt); if (manages(s)) schedule(s, dt); matchTick(s, dt);
  if (s.has.hv && s.gen === 1 && s.machines.some(saturated)) card(s, 'lent');
  if (s.has.hv && s.gen > 1 && !s.has.cloud && STEPS[s.step].id === 'cloud' && s.machines.some(saturated)) card(s, 'plein');
  // Une étape réussie le reste, même si on attend le prochain projet pour passer à la suite.
  while (s.hold || STEPS[s.step].done(s)) { if (!grown(s)) { s.hold = 1; break; } s.hold = 0; s.step++; s.stepT = s.t; const id = STEPS[s.step].id; if (id === 'match') card(s, 'match'); if (id === 'fin') card(s, 'fin'); if (id === 'serveur') card(s, 'debordement'); if (id === 'conteneurs') card(s, 'gaspillage'); if (s.c2) enter2(s, id); if (s.c3) enter3(s, id); if (s.c4) enter4(s, id); if (s.c5) enter5(s, id); if (s.c6) enter6(s, id); if (s.c7) enter7(s, id); if (s.c8) enter8(s, id); if (s.c9) enter9(s, id); if (s.c10) enter10(s, id); s.newStep = 1; }
}
// La fuite de mémoire des paiements : le même bug revient, et chaque technologie le contient mieux.
function leakTick(s, dt) {
  const L = s.leak; if (!s.has.pay || s.has.fixed) return;
  if (!L.m) {
    L.t -= dt; if (L.t > 0) return;
    const m = alive(s, 'pay')[0]; if (!m || (s.has.docker && s.step >= stepIndex('ranger') && !s.seen.crash3 && m.svcs.length < 2)) { L.t = 4; return; }
    L.m = m.id; L.p = 0; return;
  }
  const m = machine(s, L.m); if (!m || !m.up) return; const v = m.svcs.find(v => v.k === 'pay'); if (!v || !v.up) return;
  L.p = Math.min(1, L.p + dt / LEAK_TIME);
  if (L.p >= 1) {
    if (s.has.limits) { flush(s, m, 'pay'); v.up = false; L.p = 0; note(s, 'Conteneur Paiements arrêté : limite de mémoire atteinte.'); card(s, 'crash4'); if (manages(s)) v.boot = 1.5; }
    else { crash(s, m); L.p = 0; note(s, `${m.n} s’est arrêtée : plus de mémoire.`.replace('Serveur s’est arrêtée', 'Le serveur s’est arrêté')); card(s, !s.has.hv ? 'crash1' : m.svcs.length > 1 ? 'crash3' : 'crash2'); }
  }
}
// Une machine louée tombe en panne pour de bon : c'est ce qui rend l'orchestrateur utile.
function failTick(s, dt) {
  if (!s.fail || (s.fail.t -= dt) > 0) return; s.fail = null;
  const c = s.machines.filter(m => !m.own && m.up).sort((a, b) => b.svcs.length - a.svcs.length)[0]; if (!c) return;
  crash(s, c); s.machines = s.machines.filter(m => m !== c); note(s, `${c.n} a disparu : panne de son serveur physique.`); s.failed = { n: c.n, k: c.svcs.map(v => v.k) }; card(s, 'hote');
}
function schedule(s, dt) {
  if ((s.sched -= dt) > 0) return; s.sched = 1;
  for (const m of s.machines) if (m.up) for (const v of m.svcs) if (!v.up && v.boot <= 0) v.boot = 1.5;
  for (const k in SVC) {
    if (k !== 'courses' && !s.has[k]) continue; const h = hosts(s, k).filter(m => m.up || m.boot > 0);
    if (h.length < s.want[k]) { const m = s.machines.filter(m => canHost(s, m, k)).sort((a, b) => a.load / a.cpu - b.load / b.cpu || b.ram - ramUsed(b) - a.ram + ramUsed(a))[0]; if (m) m.svcs.push(svc(k, 2)); }
    else if (h.length > s.want[k]) remove(s, h.sort((a, b) => b.load - a.load)[0], k);
  }
}
function matchTick(s, dt) {
  const M = s.match; if (!M?.on) return; M.t += dt; if (M.t < MATCH_TIME) return;
  M.on = false; M.rate = M.lost / Math.max(1, M.n); M.won = M.rate <= 0.1; if (!M.won) { delete s.seen.matchperdu; card(s, 'matchperdu'); }
}
