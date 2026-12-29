// Chapitre 4 : l'élasticité et l'énergie. La demande suit les heures de la journée, les VM doivent suivre la demande.
// Tout l'état tient dans s.c4 (JSON). Huit places pour des VM (v0 à v7) ; plus tard, deux places par serveur.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net, ready } from './net.js';

export const MAX_VM = 8, FINAL_TIME = 90, VM_CAP = 1.1, SLO = 5, WATTS = 272;
const DAY = 90, BOOT = 6, WORK = 1 / VM_CAP, GAIN = 1.5 * K[4], RENT = 45 * K[4], SPOT = 15 * K[4], QV = 4;
export const STEPS4 = [
  { id: 'vague', done: s => s.seen.pic && s.c4 && up4(s).length >= 5 },
  { id: 'nuit', done: s => s.seen.nuit && vms(s).length <= 2 },
  { id: 'grossir', done: s => s.has.hot && vms(s).some(k => s.c4.nodes[k].n > 1) && s.c4.t2 > 5 },
  { id: 'regle', done: s => s.has.auto },
  { id: 'crochets', done: s => s.has.hooks && s.c4.t2 > 6 },
  { id: 'spot', done: s => s.has.spot && s.c4.taken >= 2 },
  { id: 'prevoir', done: s => s.has.pred && s.c4.t2 > 20 },
  { id: 'foule', done: s => s.has.combo && s.c4.t2 > 22 },
  { id: 'consolider', done: s => s.has.conso && s.c4.t2 > 8 },
  { id: 'ralentir', done: s => s.has.dvfs && s.c4.t2 > 6 },
  { id: 'puces', done: s => s.has.arm && s.c4.t2 > 6 },
  { id: 'soleil', done: s => s.has.vert },
  { id: 'finale', done: s => s.c4.rush?.won },
  { id: 'fin4', done: s => s.ch === 5 },
];
export const ITEMS4 = {
  hot: { n: 'Grossir à chaud', at: 'grossir', wait: 'pub', price: () => 500, max: s => s.has.hot },
  auto: { n: 'Auto Scaling', at: 'regle', wait: 'main', price: () => 900, max: s => s.has.auto },
  hooks: { n: 'Crochets de cycle de vie', at: 'crochets', wait: 'coupees', price: () => 700, max: s => s.has.hooks },
  spot: { n: 'Instances spot', at: 'spot', wait: 'facture', price: () => 500, max: s => s.has.spot },
  pred: { n: 'Prévision', at: 'prevoir', wait: 'retard', price: () => 1000, max: s => s.has.pred },
  combo: { n: 'Grossir en attendant', at: 'foule', wait: 'foule', price: () => 900, max: s => s.has.combo },
  conso: { n: 'Consolidation', at: 'consolider', wait: 'vides', price: () => 1000, max: s => s.has.conso },
  dvfs: { n: 'Vitesse à la demande', at: 'ralentir', wait: 'ralenti', price: () => 800, max: s => s.has.dvfs },
  arm: { n: 'Les bons processeurs', at: 'puces', wait: 'puces', price: () => 1000, max: s => s.has.arm },
  vert: { n: 'Salle au vert', at: 'soleil', wait: 'charbon', price: () => 1200, max: s => s.has.vert },
};
/* ---------- lecture de l'état ---------- */
const idx = id => STEPS4.findIndex(x => x.id === id), on = (s, id) => s.step - s.c4.base === idx(id);
export const at4 = (s, id) => s.step - s.c4.base >= idx(id);
export const hour = t => ((t + 30) % DAY) / DAY * 24;
const bump = (h, m, w) => Math.exp(-((h - m) ** 2) / (2 * w * w));
// La vague d'une journée ordinaire, en demandes par seconde.
export const wave = h => 0.8 + 3.5 * bump(h, 12.5, 1.6) + 5 * bump(h, 19.6, 2) + 0.8 * bump(h, 16, 2.5);
// Ce qu'on peut prévoir : l'heure, et rien d'autre.
const usual = (s, t) => (on(s, 'crochets') ? 0.8 + 2.7 * (1 + Math.sin(t / 3)) /* une journée en dents de scie */ : wave(hour(t)) * (s.c4.rush?.on ? 1.1 : 1));
export const forecast = (s, n) => Array.from({ length: n }, (_, i) => usual(s, s.t + i + 1));
export const demand4 = s => usual(s, s.t) + s.c4.ev.reduce((a, e) => a + (s.t >= e.a && s.t < e.b ? e.x * Math.min(1, (s.t - e.a) / 1.5, (e.b - s.t) / 2) : 0), 0);
export const slots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'v' + i);
export const vms = s => slots.filter(k => s.c4.nodes[k]);
const live = n => ready(n) && n.up > 0 && !n.out;
export const up4 = s => vms(s).filter(k => live(s.c4.nodes[k]));
export const cap4 = s => up4(s).reduce((a, k) => a + s.c4.nodes[k].up, 0) * VM_CAP;
export const load4 = s => { const u = up4(s); return u.length ? u.reduce((a, k) => a + s.c4.nodes[k].load, 0) / u.length : 0; };
export const served = s => { const { wo, wl } = s.c4; return wo + wl < 1 ? 1 : wo / (wo + wl); };
export const busy4 = n => ready(n) && n.up > 0 && n.qe > 1.9 * n.up;
export const priceVM = (s, k) => { const n = s.c4.nodes[k]; return s.c4.own ? 0 : (n.spot ? SPOT : RENT) * n.n; };
export const canAdd = s => !!s.c4 && !s.has.auto && vms(s).length < MAX_VM;
export const canRemove = s => !!s.c4 && !s.has.auto && vms(s).filter(k => !s.c4.nodes[k].out).length > 1;
export const canGrow4 = (s, k) => !!s.has.hot && !s.has.auto && live(s.c4.nodes[k]) && s.c4.nodes[k].n < 2;
// Les serveurs de la salle : deux places de VM chacun.
export const RACKS = [0, 1, 2, 3], inRack = (s, i) => [slots[2 * i], slots[2 * i + 1]].filter(k => s.c4.nodes[k]);
export const rackOn = (s, i) => !s.has.conso || inRack(s, i).length > 0;
export function watts(s, i) { // un serveur allumé consomme déjà beaucoup sans rien faire
  if (!rackOn(s, i)) return 4; const use = inRack(s, i).reduce((a, k) => a + (s.c4.nodes[k].ld || 0) * s.c4.nodes[k].up, 0) / 2, d = s.has.dvfs;
  return Math.round(((d ? 55 : 110) + (d ? 85 : 95) * use) * (s.has.arm ? 0.7 : 1));
}
export const power4 = s => (s.c4.own ? RACKS.reduce((a, i) => a + watts(s, i), 0) : 0);

/* ---------- le réseau ---------- */
const N = net({
  st: s => s.c4, hop: 0.8, qmax: () => 99, work: () => WORK,
  lost(s, j, code) { const c = s.c4; c.lost++; c.sl++; c.wl++; c.ds++; s.rep = Math.max(1, s.rep - 0.008); if (j.rush && c.rush) c.rush.lost++; const k = code === 'Coupée' ? 'coupe' : 'plein'; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; },
  arrive(s, j, k) {
    const c = s.c4; if (k !== 'lb') { const n = c.nodes[k]; if (!(n && ready(n) && n.up > 0)) { /* une VM qui s'en va finit aussi celles déjà en route */ N.out(s, j, 'Coupée'); return true; } return false; }
    const soon = {}; for (const x of c.jobs) if (x.ph === 'mv' && x.i === 1) soon[x.r[2]] = (soon[x.r[2]] || 0) + 1; // celles qui sont déjà en route
    const fill = k => (c.nodes[k].q.length + (soon[k] || 0)) / c.nodes[k].up, v = up4(s).sort((a, b) => fill(a) - fill(b))[0];
    if (!v || fill(v) >= QV) { N.out(s, j, 'Refusée'); return true; } j.r[2] = v; N.move(j); return true;
  },
  served(s) { const c = s.c4; c.ok++; c.wo++; s.money += GAIN; s.fin.app = (s.fin.app || 0) + GAIN; return false; },
});

/* ---------- les VM ---------- */
function slot(s) { // où mettre la prochaine VM
  const free = slots.filter(k => !s.c4.nodes[k]); if (!s.c4.own) return free[0];
  const near = k => inRack(s, slots.indexOf(k) >> 1).length; return free.sort((a, b) => (s.has.conso ? near(b) - near(a) : near(a) - near(b)) || slots.indexOf(a) - slots.indexOf(b))[0];
}
function put(s, b = BOOT) { const k = slot(s); if (!k) return null; const c = s.c4; c.nodes[k] = mk(1, { up: b ? 0 : 1, b, no: ++c.no, spot: s.has.spot && !c.own && vms(s).length >= 2 ? 1 : 0 }); return k; }
export function addVM(s) { if (!canAdd(s)) return false; return !!put(s); }
export function removeVM(s, k) { if (!canRemove(s)) return false; const n = s.c4.nodes; k ??= vms(s).reverse().find(k => !n[k].up) || vms(s).at(-1); if (!n[k] || n[k].out) return false; leave(s, k); return true; }
export function growVM(s, k) { if (!canGrow4(s, k)) return false; const n = s.c4.nodes[k]; n.n = n.up = 2; s.c4.t2 = 0; note(s, `VM ${n.no} : deux fois plus grosse, sans redémarrer.`); return true; }
// Une VM s'en va. Sans crochet, elle coupe les demandes qu'elle avait en main.
function leave(s, k) {
  const c = s.c4, n = c.nodes[k]; if (s.has.hooks) { n.out = 1; return; }
  for (const j of c.jobs) if (j.r[2] === k && ((j.i === 1 && j.ph === 'mv') || j.ph === 'q')) N.out(s, j, 'Coupée'); delete c.nodes[k];
}
// Migration : la VM change de serveur sans s'arrêter.
function migrate(s, a, b) { const c = s.c4; c.nodes[b] = c.nodes[a]; c.nodes[b].mig = 1.6; delete c.nodes[a]; for (const j of c.jobs) if (j.r[2] === a) j.r[2] = b; }

/* ---------- la règle d'Auto Scaling, et son atelier ---------- */
export const RULE = { up: [60, 80, 98], down: [15, 40, 75], cool: [0, 4, 14] };
// Une journée d'essai : la même vague, la même règle, sans hasard. Rend les deux courbes et le bilan.
export function tryRule(r) {
  const dt = 0.25, dem = [], cap = []; let n = 2, q = 0, load = 0.4, lost = 0, all = 0, sum = 0, flips = 0, last = 0, hi = 0, lo = 0, cool = 0; const boot = [];
  for (let t = -DAY; t < DAY; t += dt) { // un jour pour se lancer, un jour pour mesurer
    if (t === 0) lost = all = sum = flips = 0;
    const d = wave(hour(t + 420)); for (let i = boot.length; i--;) if ((boot[i] -= dt) <= 0) { boot.splice(i, 1); n++; }
    const c = n * VM_CAP, use = Math.min(1, (d + q / dt) / c); q = Math.max(0, q + (d - c) * dt); const over = Math.max(0, q - 3 * n); q -= over; lost += over; all += d * dt; sum += n + boot.length; load += (use - load) * (1 - Math.exp(-dt / 5));
    hi = load * 100 >= r.up ? hi + dt : 0; lo = load * 100 <= r.down ? lo + dt : 0; cool -= dt; const m = n + boot.length;
    if (cool <= 0 && hi >= 1 && m < MAX_VM) { for (let i = Math.min(MAX_VM - m, Math.ceil(m * 0.3)); i--;) boot.push(BOOT); cool = r.cool; hi = 0; if (last < 0) flips++; last = 1; }
    else if (cool <= 0 && lo >= 1 && m > 2 && !boot.length) { n = Math.max(2, n - 2); cool = r.cool; lo = 0; if (last > 0) flips++; last = -1; }
    if (t >= 0 && Math.round(t / dt) % 4 === 0) { dem.push(d); cap.push(n * VM_CAP); }
  }
  return { dem, cap, lost: lost / all * 100, vms: sum * dt / DAY, flips };
}
export function checkRule(r) {
  const x = tryRule(r), why = r.down >= r.up - 15 ? 'Les deux seuils se touchent presque. La règle ajoute une VM, la retire aussitôt, puis recommence. Écarte-les.'
    : r.up === 98 ? 'À 98 %, tes VM sont déjà débordées. Le temps que les nouvelles démarrent, des clients sont partis. Ajoute plus tôt.'
    : r.down === 15 ? 'Tes VM descendent rarement sous 15 %. La règle n’en rend presque aucune, et tu paies la nuit pour rien.'
    : r.cool === 0 ? 'Sans pause, la règle ajoute encore des VM alors que les premières sont en train de démarrer. Elle va trop loin.'
    : r.cool === 14 ? 'La pause est si longue que la règle ne peut plus suivre la vague.'
    : null;
  return { ...x, ok: !why, why: why || (r.up === 60 ? 'La règle suit la vague. Elle ajoute tôt : tu perds moins de clients, mais tu paies un peu plus de VM.' : 'La règle suit la vague : elle ajoute avant que ça déborde, attend de voir l’effet, et rend les VM le soir.') };
}
export function setRule(s, r) { if (!s.c4 || !checkRule(r).ok) return false; s.c4.rule = { ...r }; return true; }
export const RESERVE = [0, 3, 6]; // des VM gardées en avance, en plus de ce que dit la prévision
export const canReserve = s => !!s.c4 && at4(s, 'finale');
export const setReserve = (s, n) => { if (!RESERVE.includes(n) || !canReserve(s) || s.c4.rush?.on) return false; s.c4.res = n; return true; };
export const want = s => { let m = 0; for (let t = 0; t <= BOOT + 3; t += 1.5) m = Math.max(m, usual(s, s.t + t)); return Math.min(MAX_VM, Math.max(2, Math.ceil(m / VM_CAP / 0.95) + s.c4.res)); };
function scale(s, dt) {
  const c = s.c4, r = c.rule, l = load4(s) * 100, n = vms(s).filter(k => !c.nodes[k].out), boot = n.filter(k => !c.nodes[k].up).length, w = s.has.pred ? want(s) : 2;
  c.hi = l >= r.up ? c.hi + dt : 0; c.lo = l <= r.down ? c.lo + dt : 0; c.cool -= dt; const add = x => { for (let i = 0; i < x; i++) put(s); };
  if (n.length < w) { add(w - n.length); c.cool = r.cool; return; }
  if (c.cool > 0) return;
  if (c.hi >= 1 && n.length < MAX_VM) { const x = Math.min(MAX_VM - n.length, Math.ceil(n.length * 0.3)); add(x); c.cool = r.cool; c.hi = 0; note(s, `Alarme : ${Math.round(l)} % occupé. ${x > 1 ? `${x} VM démarrent` : 'Une VM démarre'}.`); }
  else if ((s.has.pred ? n.length > w && l < r.up - 15 : c.lo >= 1) && n.length > 2 && !boot) { const own = c.own && s.has.conso; const k = n.slice().sort((a, b) => (own ? inRack(s, slots.indexOf(a) >> 1).length - inRack(s, slots.indexOf(b) >> 1).length : (c.nodes[a].spot || 0) - (c.nodes[b].spot || 0)) || (s.has.hooks ? slots.indexOf(b) - slots.indexOf(a) : c.nodes[a].no - c.nodes[b].no) /* sans crochet, la plus ancienne part, même occupée */); for (const v of k.slice(0, s.has.pred ? 1 : Math.min(2, n.length - 2))) leave(s, v); c.cool = s.has.pred ? 2 : r.cool; c.lo = 0; }
}

/* ---------- les ateliers à questions ---------- */
const CHIP = [['Un GPU', 'des milliers de petits cœurs'], ['Un CPU', 'quelques cœurs puissants']];
export const CHIPS = [
  { q: 'Reconnaître un plat sur une photo : le même petit calcul, répété sur chaque pixel', a: CHIP, ok: 0, yes: 'Un calcul simple, répété des millions de fois : le GPU le fait en parallèle, pour bien moins d’énergie.', no: 'Le CPU ferait les pixels presque un par un. Ici, le calcul est simple, mais répété des millions de fois.' },
  { q: 'Traiter une commande : lire l’adresse, vérifier le paiement, écrire dans la base', a: CHIP, ok: 1, yes: 'Beaucoup d’étapes différentes et d’échanges avec le réseau : c’est le travail du CPU.', no: 'Le GPU est fait pour répéter un calcul simple. Ici, chaque étape est différente, et il faut parler au réseau.' },
  { q: 'Tes petites fonctions, comme « Photos ». Quel CPU consommera le moins ?', a: [['Un CPU x86', 'celui de la plupart des PC'], ['Un CPU ARM', 'celui des téléphones']], ok: 1, yes: 'Une étude de 2024 a comparé 22 fonctions serverless : le serveur ARM est plus économe pour presque toutes.', no: 'Pense à ton téléphone, qui tient la journée sur sa batterie. Les processeurs ARM sont conçus pour consommer peu.' },
];
export const GREEN = [
  { q: 'Où installer ta salle de serveurs ?', a: ['À côté d’une centrale au gaz', 'Dans un village avec du soleil, du vent et la fibre', 'Au centre-ville, sur le réseau électrique'], ok: 1, yes: 'Envoyer des données par la fibre est plus facile que transporter de l’électricité. On déplace les bits, pas les watts.', no: 'Tes clients ne voient pas où sont les serveurs. Choisis l’endroit où l’électricité est propre.' },
  { q: 'Et le nucléaire ?', a: ['Renouvelable, et peu de CO₂', 'Peu de CO₂, mais pas renouvelable', 'Beaucoup de CO₂'], ok: 1, yes: 'Ce sont deux questions différentes. Le nucléaire émet peu de CO₂, mais son combustible s’épuise.', no: 'Pose-toi deux questions : est-ce que ça émet du CO₂ ? Et est-ce que le combustible s’épuise ?' },
  { q: 'Tes serveurs chauffent. Que faire de cette chaleur ?', a: ['La souffler dehors avec une climatisation', 'Chauffer l’eau d’un immeuble', 'Éteindre les serveurs quand il fait chaud'], ok: 1, yes: 'La chaleur sert deux fois, et tu ne paies plus la climatisation. Une entreprise allemande, Cloud & Heat, fait ça.', no: 'Cette chaleur a de la valeur. Quelqu’un paie peut-être pour en avoir.' },
];

/* ---------- actions ---------- */
export function start4(s) {
  if (s.c4 || s.ch !== 3) return false; s.ch = 4; s.t += (DAY + 34 - (s.t + 30) % DAY) % DAY; // on reprend un matin, à 9 h
  s.c4 = { base: s.step + 1, nodes: { lb: mk() }, jobs: [], nx: 0.5, no: 0, lost: 0, ok: 0, sl: 0, wo: 0, wl: 0, ds: 0, ev: [], hs: [], cnt: {}, err: null, rule: null, res: 1, hi: 0, lo: 0, cool: 0, t2: 0, taken: 0, own: 0, rush: null };
  put(s, 0); put(s, 0); card(s, 'pays'); return true;
}
export function buy4(s, k) {
  const c = s.c4; s.has[k] = 1; c.t2 = 0; c.sl = 0;
  if (k === 'auto') { c.rule ??= { up: 80, down: 40, cool: 4 }; for (const v of vms(s)) { const n = c.nodes[v]; n.n = 1; n.up = Math.min(1, n.up); } }
  if (k === 'spot') vms(s).slice(2).forEach(v => { c.nodes[v].spot = 1; });
  if (k === 'combo') c.ev.push({ a: s.t + 6, b: s.t + 17, x: 6 });
  card(s, k + '4'); return true;
}
export function startFinal(s) { const c = s.c4; if (!c || !on(s, 'finale') || c.rush?.on) return false; c.rush = { on: true, t: 0, n: 0, lost: 0, en: 0, tries: (c.rush?.tries || 0) + 1 }; const h = (((14 - hour(s.t)) * DAY / 24) % DAY + DAY) % DAY, a = s.t + Math.max(4, Math.min(74, h)); c.ev = [{ a, b: a + 13, x: 15.5 }]; /* un but, vers 14 h */ return true; }

/* ---------- le temps qui passe ---------- */
export function tick4(s, dt) {
  const c = s.c4, T = s.t - (s.stepT || 0), d = demand4(s), r = c.rush;
  if ((c.nx -= dt * d) <= 0) { c.nx += 0.7 + 0.6 * rnd(s); const x = r?.on ? { rush: 1 } : {}; if (r?.on) r.n++; N.put(s, 'dem', ['vil', 'lb', ''], x); }
  N.tick(s, dt); for (const k of vms(s)) { const n = c.nodes[k]; n.ld = (n.ld || 0) + (Math.min(1, n.q.length / Math.max(1, n.up)) - (n.ld || 0)) * (1 - Math.exp(-dt / 1.6)); if (n.mig > 0) n.mig -= dt; if (n.out && !c.jobs.some(j => j.r[2] === k && j.ph !== 'drop')) delete c.nodes[k]; }
  const e = Math.exp(-dt / 25); c.wo *= e; c.wl *= e; c.ev = c.ev.filter(x => x.b > s.t); c.t2 += dt;
  if (s.has.auto) scale(s, dt);
  if (s.has.combo) for (const k of up4(s)) { const n = c.nodes[k]; if (n.n < 2 && n.q.length >= 3) { n.n = n.up = 2; n.bo = 7; } else if (n.bo > 0 && (n.bo -= dt) <= 0) { if (n.q.length > 1) n.bo = 2; else { n.n = n.up = 1; n.bo = 0; } } }
  if (s.has.conso && (c.mt = (c.mt || 0) - dt) <= 0) { c.mt = 1.8; const one = RACKS.filter(i => inRack(s, i).length === 1 && !c.nodes[inRack(s, i)[0]].out); if (one.length > 1) { const a = inRack(s, one.at(-1))[0], b = [slots[2 * one[0]], slots[2 * one[0] + 1]].find(k => !c.nodes[k]); if (c.nodes[a].up) migrate(s, a, b); } }
  for (const k of vms(s)) if (!c.own) cost(s, 'vms', priceVM(s, k) * dt / 60);
  if (c.own) { const w = power4(s); cost(s, 'watt', w * 0.2 * K[4] * dt / 60); if (r?.on) r.en += w * dt; }
  if ((c.st = (c.st || 0) - dt) <= 0) { c.st += 1; c.hs.push([+d.toFixed(2), +cap4(s).toFixed(2), c.ds]); c.ds = 0; if (c.hs.length > 90) c.hs.shift(); }
  story(s, T);
  if (r?.on && (r.t += dt) >= FINAL_TIME) { r.on = false; r.rate = r.lost / Math.max(1, r.n) * 100; r.w = Math.round(r.en / FINAL_TIME); r.won = r.rate <= SLO && r.w <= WATTS; if (!r.won) { const k = r.rate > SLO ? 'finaleperdue' : 'finalechere'; delete s.seen[k]; card(s, k); } }
}
function story(s, T) {
  const c = s.c4, h = hour(s.t), late = c.sl >= 4;
  if (on(s, 'vague') && (late || T > 40)) card(s, 'pic');
  if (on(s, 'nuit') && ((h > 0.5 && h < 7) || T > 95) && vms(s).length > 2) card(s, 'nuit');
  if (on(s, 'grossir')) { if (!c.pub && T > 5) { c.pub = 1; c.ev.push({ a: s.t, b: s.t + 14, x: cap4(s) + 3 }); note(s, 'Ta publicité passe à la télévision.'); } if (c.pub && !s.has.hot && (late || T > 25)) card(s, 'pub'); if (s.has.hot && c.t2 > 4 && c.t2 < 4.1) c.ev.push({ a: s.t, b: s.t + 12, x: 3 }); }
  if (on(s, 'regle') && (T > 26 || (late && T > 8))) card(s, 'main');
  if (on(s, 'crochets') && ((c.cnt.coupe || 0) - (c.c0 || 0) >= 3 || T > 120)) card(s, 'coupees');
  if (on(s, 'spot')) { if (T > 7) card(s, 'facture'); if (s.has.spot && c.t2 > 7) { const k = vms(s).filter(k => c.nodes[k].spot && c.nodes[k].up && !c.nodes[k].out)[0]; if (k) { c.t2 = 0; c.taken++; note(s, `Le fournisseur reprend la VM ${c.nodes[k].no}.`); c.err = { k: 'spot', t: s.t }; leave(s, k); if (vms(s).filter(k => !c.nodes[k].out).length < 3) put(s); } else if (vms(s).length < 4) put(s); } }
  if (on(s, 'prevoir') && !s.has.pred && (late || T > 95)) card(s, 'retard');
  if (on(s, 'foule')) { if (!c.crowd && T > 6) { c.crowd = 1; c.sl = 0; c.ev.push({ a: s.t, b: s.t + 12, x: 7 }); note(s, 'Un grand site parle de toi.'); } if (c.crowd && (c.sl >= 5 || T > 22)) card(s, 'foule'); }
  if (on(s, 'consolider') && T > 14) card(s, 'vides');
  if (on(s, 'ralentir') && T > 9) card(s, 'ralenti');
  if (on(s, 'puces') && T > 9) card(s, 'puces');
  if (on(s, 'soleil') && T > 8) card(s, 'charbon');
}
export function enter4(s, id) {
  const c = s.c4; c.sl = 0; c.c0 = c.cnt.coupe || 0;
  if (id === 'consolider') { // la salle à toi : les VM se répartissent sur les quatre serveurs
    const l = vms(s).map(k => c.nodes[k]); N.drop(s, j => j.i > 0); for (const k of slots) delete c.nodes[k]; c.own = 1; l.forEach((n, i) => { n.spot = 0; n.q = []; n.out = 0; c.nodes[slots[i < 4 ? 2 * i : 2 * (i - 4) + 1]] = n; }); card(s, 'salle');
  }
  if (id === 'finale') { c.res = 0; card(s, 'finale'); } if (id === 'fin4') { c.res = 1; card(s, 'fin4'); }
}
