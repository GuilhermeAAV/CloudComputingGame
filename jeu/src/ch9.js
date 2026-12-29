// Chapitre 9 : tu deviens le fournisseur. Faire tenir plus de VM dans la même mémoire, garder leurs images sans rien écrire deux fois, puis les déplacer sans les couper.
// Tout l'état tient dans s.c9 (JSON). La place prise est vraiment calculée à partir du contenu de chaque carré de mémoire, et de chaque bloc du disque.
import { K } from './empire.js';
import { card, cost, note, rnd } from './core.js';
import { mk, net } from './net.js';

export const ROOM9 = 48, SYS = 4, OWN = 4, FREE = 4, DISK9 = 60, BLOCKS = 12, LATE9 = 9, SLOW9 = 4, CUTMAX = 1.3, HEAT_TIME = 85, LOSTMAX = 5, TURNS = [1, 3, 30], NETS = [20, 60, 100], NIGHT9 = 6;
export const TOWNS = ['Namur', 'Liège', 'Mons', 'Bruges', 'Gand', 'Dinant', 'Spa', 'Arlon', 'Huy', 'Wavre', 'Tournai', 'Ypres', 'Ostende', 'Anvers'];
const HEATW = 3.6; // carrés changés par seconde, quand tout le monde travaille
const RENT9 = 26 * K[9], HOST9 = 45 * K[9], BACK = 2 * K[9], FIX = 6, HOP9 = 0.25, WAKE = 0.1;
export const STEPS9 = [
  { id: 'rempli', done: s => s.has.ballon && s.c9.vms.length >= 11 && s.c9.t2 > 6 },
  { id: 'lointain', done: s => s.has.voisin && s.c9.near >= 8 },
  { id: 'pareil', done: s => s.has.partage && s.c9.vms.length >= 14 && merged(s) },
  { id: 'ecrase', done: s => s.has.cow && s.c9.wrote >= 3 && s.t - s.c9.wt > 3 },
  { id: 'images9', done: s => s.has.blocs && s.c9.okim >= 1 && s.c9.t2 > 4 },
  { id: 'inconnu', done: s => s.has.filtre && s.c9.okim >= 2 },
  { id: 'travaux', done: s => s.has.migre && s.c9.fixed >= 1 },
  { id: 'coupure9', done: s => s.has.precopie && s.c9.moved >= 3 && !s.c9.mg },
  { id: 'acharne', done: s => s.has.frein && s.c9.moved >= 1 && !s.c9.mg },
  { id: 'canicule', done: s => s.c9.rush?.won },
  { id: 'fin9', done: s => s.ch === 10 },
];
export const ITEMS9 = {
  ballon: { n: 'Un ballon par VM', at: 'rempli', wait: 'rempli9', price: () => 700, max: s => s.has.ballon },
  voisin: { n: 'Emprunter au voisin', at: 'lointain', wait: 'lointain9', price: () => 700, max: s => s.has.voisin },
  partage: { n: 'Une copie pour tous', at: 'pareil', wait: 'pareil9', price: () => 900, max: s => s.has.partage },
  cow: { n: 'Copier avant d’écrire', at: 'ecrase', wait: 'ecrase9', price: () => 700, max: s => s.has.cow },
  blocs: { n: 'Des blocs uniques', at: 'images9', wait: 'images9', price: () => 800, max: s => s.has.blocs },
  filtre: { n: 'Un filtre en mémoire', at: 'inconnu', wait: 'inconnu9', price: () => 700, max: s => s.has.filtre },
  migre: { n: 'Déménager une VM', at: 'travaux', wait: 'travaux9', price: () => 900, max: s => s.has.migre },
  precopie: { n: 'Copier sans couper', at: 'coupure9', wait: 'coupure9', price: () => 900, max: s => s.has.precopie },
  frein: { n: 'Freiner celle qui écrit trop', at: 'acharne', wait: 'acharne9', price: () => 600, max: s => s.has.frein },
};

/* ---------- lecture de l'état ---------- */
const idx = id => STEPS9.findIndex(x => x.id === id), on = (s, id) => s.step - s.c9.base === idx(id);
export const at9 = (s, id) => s.step - s.c9.base >= idx(id);
export const part9 = s => s.c9.ph; // 1 : la mémoire ; 2 : les images ; 3 : les déménagements
export const onHost = (s, h) => s.c9.vms.filter(v => v.h === h);
const cells = (s, h) => onHost(s, h).flatMap(v => v.p.map(p => [v, p]));
export const reserved = s => (s.has.ballon ? 0 : FREE);
// La place prise sur une machine : un carré commun n'est compté qu'une fois.
export function used9(s, h) {
  const seen = new Set(); let n = onHost(s, h).length * reserved(s); for (const [, p] of cells(s, h)) { if (p.s) { if (seen.has(p.c)) continue; seen.add(p.c); } n++; }
  const m = s.c9.mg; return n + (h === 1 && s.c9.ph === 1 ? s.c9.lend : 0) + (m?.b === h ? SYS + OWN : 0);
}
export const raw9 = (s, h) => onHost(s, h).length * (SYS + OWN + reserved(s)); // la place qu'il faudrait sans rien partager
export const free9 = (s, h) => ROOM9 - used9(s, h);
// Le premier propriétaire d'un carré commun le garde vraiment ; les autres ne font que le montrer du doigt.
export function ghosts(s, h) { const seen = new Set(), out = new Set(); for (const [, p] of cells(s, h)) if (p.s) { if (seen.has(p.c)) out.add(p); seen.add(p.c); } return out; }
export const merged = s => [0, 1].every(h => { const n = {}; for (const [, p] of cells(s, h)) (n[p.c] ??= []).push(p); return Object.values(n).every(l => l.length < 2 || l.every(p => p.s)); });
export const cut9 = (s, v) => v.down || s.c9.stopped[v.h] > 0;
export const full9 = s => s.c9.disk.filter(Boolean).length;
export const raw10 = s => s.c9.ims.length * BLOCKS;
export const pageTime = s => 0.3 * 60 / (s.c9.rush?.on ? s.c9.rush.net : 60);
export const turns9 = s => (s.c9.rush?.on ? s.c9.rush.turns : 99);
export const rogue = v => v.w > 5;

/* ---------- les messages ---------- */
const crowded = s => s.c9.rush?.on && s.c9.rush.net === 100 && s.c9.mg; // la copie prend tout le réseau : les clients passent au compte-gouttes
const N = net({ st: s => s.c9, hop: (s, j) => (j.m === 'pag' ? HOP9 : (j.d || 0.6) * (j.m === 'req' && crowded(s) ? 5 : 1)), qmax: () => 500, work: (s, j, k) => ({ dis: 1.6, emp: 0.7, ver: 0.06 }[k] ?? 0.05), arrive, served });
const put = (s, k, r, x) => N.put(s, k, r, x), count = (s, k) => { const c = s.c9; c.cnt[k] = (c.cnt[k] || 0) + 1; c.err = { k, t: s.t }; };
const vm = (s, id) => s.c9.vms.find(v => v.id === id);
function arrive(s, j, k) {
  const c = s.c9;
  if (j.m === 'new') { const h = room(s); c.come = 0; if (h < 0) { count(s, 'complet'); N.out(s, j, 'Complet'); return true; } N.end(j); if (h === 1 && c.lend) { c.lend = 0; note(s, 'La Machine 2 reprend la mémoire qu’elle prêtait.'); } born(s, h); return true; }
  if (j.m === 'pag') { N.end(j); return true; }
  if (j.m === 'blo') return block(s, j, k);
  if (k === 'cli') { N.end(j); const d = s.t - j.a0; c.lat += (d - c.lat) * 0.15; if (d > SLOW9) { count(s, 'lent9'); if (c.rush?.on) c.rush.lost++; } else if (j.nb) c.near++; return true; }
  if (j.i === 1) { const v = vm(s, j.v); if (!v || cut9(s, v)) { c.miss++; if (c.rush?.on) c.rush.miss++; s.money = Math.max(0, s.money - BACK); s.fin.rmb = (s.fin.rmb || 0) + BACK; N.out(s, j, 'Coupé'); return true; } if (v.bad > 0) { count(s, 'abime'); N.out(s, j, 'Erreur'); return true; } }
  return false;
}
function served(s, j, k) {
  const c = s.c9; if (k === 'dis' && s.has.voisin) c.lend = Math.min(8, c.lend + 2, Math.max(0, free9(s, 1) + c.lend)); // ce qui vient du disque est aussi gardé chez le voisin
  if (j.m === 'blo') return sorted(s, j, k);
  return false;
}

/* ---------- première partie : la mémoire ---------- */
const page = c => ({ c, s: 0 });
function fresh(s, name, i) { const os = i % 4 === 2 ? 'W' : 'L'; return { id: s.nid++, n: name, os, h: 0, w: 1, wa: 0, wi: 0, bad: 0, down: 0, p: [...Array.from({ length: SYS }, (_, x) => page(os + (x + 1))), ...Array.from({ length: OWN }, (_, x) => page(name + x))] }; }
const need = s => SYS + OWN + reserved(s);
function room(s) { for (const h of [0, 1]) if (free9(s, h) + (h ? s.c9.lend : 0) >= need(s) && onHost(s, h).length < 8) return h; return -1; }
function born(s, h) { const c = s.c9, i = c.vms.length, v = fresh(s, TOWNS[i], i); v.h = h; v.t0 = s.t; c.vms.push(v); note(s, `${v.n} loue une VM sur la Machine ${h + 1}.`); }
const wish = s => (on(s, 'rempli') ? 11 : at9(s, 'pareil') ? 14 : 11); // combien de villes veulent une VM en ce moment
function market(s, dt) { const c = s.c9; if (c.vms.length >= wish(s) || c.come || (c.nt -= dt) > 0) return; c.nt = 2.6; c.come = 1; const h = room(s); put(s, 'new', ['cli', 'm' + (h < 0 ? 0 : h)], { m: 'new', n: TOWNS[c.vms.length], d: 0.9 }); }
function traffic(s, dt) {
  const c = s.c9; c.ft -= dt; while (c.ft <= 0) {
    c.ft += c.rush?.on ? 0.45 : (0.6 + 0.8 * rnd(s)) / 2.2; if (!c.vms.length) return; const v = c.rush?.on ? c.vms[c.turn = ((c.turn || 0) + 1) % c.vms.length] : c.vms[(rnd(s) * c.vms.length) | 0], m = 'm' + v.h, old = on(s, 'lointain') && v.h === 0 && rnd(s) < 0.75, nb = old && s.has.voisin && c.lend >= 8;
    put(s, old ? 'old' : 'req', old ? ['cli', m, nb ? 'm1' : 'dis', m, 'cli'] : ['cli', m, 'cli'], { m: 'req', v: v.id, a0: s.t, nb: nb ? 1 : 0 });
  }
}
// Le balayage : on regarde la mémoire carré par carré. Même contenu qu'un autre ? On n'en garde qu'un.
function scan(s, dt) {
  const c = s.c9; for (const h of [0, 1]) {
    const L = cells(s, h).map(x => x[1]); if (!L.length) continue; const a = Math.floor(c.sc[h]); c.sc[h] += dt * 16; for (let i = a; i < Math.floor(c.sc[h]); i++) { const p = L[i % L.length], twin = L.filter(q => q !== p && q.c === p.c); if (twin.length) { if (!p.s) c.won += 1; p.s = 1; if (!twin.some(q => q.s)) twin[0].s = 1; } else p.s = 0; }
    if (c.sc[h] >= L.length) { c.sc[h] = 0; c.pass++; }
  }
}
// Une VM met son système à jour : elle écrit dans un carré que ses voisines utilisent aussi.
function update(s) {
  const c = s.c9, L = onHost(s, 0).filter(v => v.os === 'L'), v = L[c.wrote % L.length], p = v.p[1]; c.wrote++; c.wt = s.t; c.wv = v.id;
  if (s.has.cow) { p.c = 'L2b'; p.s = 0; p.wt = s.t; note(s, `${v.n} change un carré commun : elle reçoit sa propre copie.`); return; }
  for (const x of L) if (x !== v && x.p[1].s && x.p[1].c === p.c) { x.bad = 9; x.p[1].x = 1; } p.wt = s.t; count(s, 'ecrase'); note(s, `${v.n} change un carré commun : ses voisines tombent en erreur.`);
}

/* ---------- deuxième partie : les images sur le disque ---------- */
const seq = (k, a, b) => Array.from({ length: b - a + 1 }, (_, i) => k + (a + i));
export const IMAGES9 = [
  ['Namur', seq('A', 1, 12)], ['Liège', [...seq('A', 1, 10), 'l1', 'l2']], ['Mons', [...seq('A', 1, 9), 'm1', 'm2', 'm3']], ['Bruges', [...seq('A', 1, 10), 'b1', 'b2']], ['Gand', [...seq('A', 1, 3), ...seq('B', 1, 9)]], ['Dinant', [...seq('A', 1, 3), ...seq('B', 1, 7), 'd1', 'd2']],
  ['Spa', ['A1', 'A2', ...seq('C', 1, 10)]], ['Arlon', ['A1', 'A2', ...seq('D', 1, 10)]], ['Huy', ['A1', 'A2', ...seq('E', 1, 10)]],
];
export const kind9 = b => (b[0] === 'A' ? 'bA' : b[0] === 'B' ? 'bB' : b[0] >= 'a' ? 'bx' : 'bN'); // la famille d'un bloc, pour sa couleur
const holds = (s, b) => s.c9.disk.some(x => x && x.c === b);
function write(s, b) { const d = s.c9.disk, x = s.has.blocs && d.find(y => y && y.c === b); if (x) { x.n++; return 'deja'; } const i = d.findIndex(y => !y); if (i < 0) return 'plein'; d[i] = { c: b, n: 1, t: s.t }; return 'neuf'; }
function forget(s, L) { const d = s.c9.disk; for (const b of L) { const i = d.findLastIndex(y => y && y.c === b); if (i >= 0 && --d[i].n <= 0) d[i] = null; } } // plus personne ne s'en sert : le bloc est libéré
function store(s, i) { const [n, L] = IMAGES9[i], st = L.map(b => write(s, b)); s.c9.ims.push({ n, L, st, d: 0 }); }
function begin(s, i) { const [n, L] = IMAGES9[i]; s.c9.cur = { i, n, L, st: L.map(() => ''), k: 0, w: 0.4, t: 0 }; }
function shelve(s, dt) { // une image à la fois, bloc par bloc
  const c = s.c9, I = c.cur; if (!I) { if (c.q9 != null && (c.iw -= dt) <= 0) { begin(s, c.q9); } return; }
  I.t += dt; if (I.k < BLOCKS && (I.w -= dt) <= 0) { I.w = 0.3; put(s, kind9(I.L[I.k]), s.has.blocs ? ['img', 'ver', 'emp', 'ver', 'dsk'] : ['img', 'dsk'], { m: 'blo', b: I.L[I.k], x: I.k, d: 0.5 }); I.st[I.k] = 'va'; I.k++; }
  if (on(s, 'inconnu') && I.t > LATE9) { giveUp(s, 'tard9'); return; }
  if (I.st.every(x => x === 'neuf' || x === 'deja')) { c.ims.push({ n: I.n, L: I.L, st: I.st, d: I.t }); c.lanes.unshift({ n: I.n, st: I.st, d: I.t }); c.lanes.length = Math.min(4, c.lanes.length); c.cur = null; c.okim++; c.iw = 1.2; c.q9 = c.q9 + 1 < IMAGES9.length && at9(s, 'inconnu') ? c.q9 + 1 : null; note(s, `L’image de ${I.n} est rangée.`); }
}
function giveUp(s, why) { const c = s.c9, I = c.cur; count(s, why); forget(s, I.L.filter((_, x) => I.st[x] === 'neuf' || I.st[x] === 'deja')); c.lanes.unshift({ n: I.n, st: I.st.map(x => (x === 'va' ? '' : x)), d: I.t, ko: why }); c.lanes.length = Math.min(4, c.lanes.length); N.drop(s, j => j.m === 'blo'); c.cur = null; c.iw = 4; }
function block(s, j, k) { // un bloc arrive quelque part
  const c = s.c9; if (k !== 'dsk') return false; const r = write(s, j.b), I = c.cur; if (r === 'plein') { N.out(s, j, 'Plein'); if (I) { if (++c.nop >= 3) { c.nop = 0; giveUp(s, 'plein10'); } } return true; } N.end(j); if (I) I.st[j.x] = r; return true;
}
export const maybe = (s, b) => holds(s, b) || b === 'C5' || b === 'D3'; // le filtre se trompe parfois : il dit « peut-être » pour un bloc jamais vu
function sorted(s, j, k) {
  if (k === 'emp') return false; if (j.i === 1) { if (s.has.filtre && !maybe(s, j.b)) { j.r = ['img', 'ver', 'dsk']; s.c9.skip++; } else s.c9.look++; return false; }
  if (j.i === 3 && holds(s, j.b)) { write(s, j.b); if (s.c9.cur) s.c9.cur.st[j.x] = 'deja'; N.out(s, j, 'Déjà là', 1); return true; } return false;
}

/* ---------- troisième partie : les déménagements ---------- */
// Une VM part de la machine a vers la machine b. todo : les carrés encore à envoyer dans ce tour. d : le carré a changé depuis son envoi.
export function move9(s, v, b) {
  const c = s.c9; if (c.mg || v.h === b || free9(s, b) < SYS + OWN || c.stopped[b] > 0) return false; for (const p of v.p) p.d = 0;
  c.mg = { v: v.id, n: v.n, a: v.h, b, r: 1, todo: v.p.map((_, i) => v.p.length - 1 - i) /* ses propres carrés d'abord */, w: 0.2, t: 0, cut: 0, st: s.has.precopie ? 'copie' : 'stop', bars: [], b0: 0, f: 0 }; if (!s.has.precopie) v.down = 1; note(s, `${v.n} déménage vers la Machine ${b + 1}.`); return true;
}
function scribble(s, v, dt) { // la VM travaille : elle change ses propres carrés, toujours les mêmes
  const M = s.c9.mg; if (cut9(s, v)) return; v.wa += dt * (M?.v === v.id && s.has.frein && rogue(v) && M.f >= 1 ? 0 : v.w); while (v.wa >= 1) { v.wa--; const hot = rogue(v) ? 6 : v.w > 2 ? 4 : 3, p = v.p[v.p.length - 1 - (v.wi++ % hot)]; p.wt = s.t; if (M?.v === v.id && !p.d) { p.d = 1; M.f++; } }
}
function moving(s, dt) {
  const c = s.c9, M = c.mg; if (!M) return; const v = vm(s, M.v); M.t += dt; if (v.down) M.cut += dt; const bar = k => { M.bars.push({ k, a: M.b0, b: M.t }); M.b0 = M.t; };
  if (M.st === 'fin') { if ((M.w -= dt) > 0) return; bar('stop'); v.down = 0; v.h = M.b; for (const p of v.p) { p.d = 0; p.s = 0; } c.moved++; c.last = M.cut; c.lanes.unshift({ n: M.n, bars: M.bars, t: M.t, cut: M.cut, r: M.r }); c.lanes.length = Math.min(4, c.lanes.length); if (M.cut > 2) count(s, 'coupe9'); if (c.rush?.on) c.rush.max = Math.max(c.rush.max, M.cut); c.mg = null; c.mw = 0.5; return; }
  if (M.todo.length) { if ((M.w -= dt) <= 0) { const i = M.todo.shift(); v.p[i].d = 0; v.p[i].g = s.t; put(s, i < SYS ? v.os : 'own', ['m' + M.a, 'm' + M.b], { m: 'pag', x: i }); M.w = pageTime(s); } return; }
  if (c.jobs.some(j => j.m === 'pag' && j.ph === 'mv')) return;
  if (M.st === 'stop') { M.st = 'fin'; M.w = WAKE; return; }
  const D = v.p.map((p, i) => (p.d ? i : -1)).filter(i => i >= 0); bar('t' + M.r); M.f = 0; M.w = 0; M.todo = D; // fin d'un tour : que reste-t-il ?
  if (D.length <= 1 || M.r >= turns9(s)) { M.st = 'stop'; v.down = 1; if (!D.length) { M.st = 'fin'; M.w = WAKE; } } else M.r++;
}
// Les travaux sur une machine : on la vide, on l'éteint, on la répare.
function works(s, dt) {
  const c = s.c9; for (const h of [0, 1]) if (c.stopped[h] > 0 && (c.stopped[h] -= dt) <= 0) { c.stopped[h] = 0; c.fixed++; note(s, `La Machine ${h + 1} est réparée.`); if (c.fix?.h === h) c.fix = null; }
  const F = c.fix; if (!F || F.h == null || c.stopped[F.h] > 0 || c.mg || (c.mw -= dt) > 0) return; const L = onHost(s, F.h); if (!L.length) { c.stopped[F.h] = FIX; note(s, `La Machine ${F.h + 1} est vide. On l’éteint pour la réparer.`); return; } move9(s, L[0], 1 - F.h);
}
function night(s, hot) { // six VM, trois par machine, tout est rangé
  const c = s.c9; N.drop(s, () => true); c.vms = c.vms.slice(0, NIGHT9); c.vms.forEach((v, i) => { const os = i % 3 === 2 ? 'W' : 'L'; Object.assign(v, { h: i < 3 ? 0 : 1, os, w: hot ? HEATW : 1, wa: 0, wi: 0, bad: 0, down: 0, p: [...Array.from({ length: SYS }, (_, x) => ({ c: os + (x + 1), s: 1 })), ...Array.from({ length: OWN }, (_, x) => page(v.n + x))] }); });
  c.mg = null; c.fix = null; c.stopped = [0, 0]; c.mw = 0; c.lend = 0; c.lanes = []; c.moved = 0; c.fixed = 0;
}

/* ---------- ateliers ---------- */
export const PAGEQ = [
  { q: 'Il y a des millions de carrés en mémoire. Comment trouver ceux qui sont pareils ?', a: [['Les comparer', 'chacun avec tous les autres'], ['Calculer un numéro', 'à partir de leur contenu']], ok: 1, yes: 'Deux carrés pareils donnent le même numéro. Il suffit de chercher ce numéro dans une table. Ce calcul s’appelle un hash.', no: 'Avec un million de carrés, ça ferait environ 500 milliards de comparaisons.' },
  { q: 'Deux carrés ont le même numéro. Que faire avant de les réunir ?', a: [['Rien', 'même numéro, même contenu'], ['Les comparer', 'pour de vrai']], ok: 1, yes: 'De temps en temps, deux contenus différents donnent le même numéro. On compare donc, mais seulement ces deux-là.', no: 'Le numéro est tout petit, le contenu est grand. Deux contenus différents peuvent tomber sur le même numéro.' },
  { q: 'Ils sont vraiment pareils. Que faire ?', a: [['Garder un seul', 'et y envoyer les deux VM'], ['En effacer un', 'et prévenir sa VM']], ok: 0, yes: 'L’hyperviseur change sa table d’adresses. Chaque VM croit toujours avoir son propre carré.', no: 'La VM a encore besoin de ce carré. Et elle ne doit rien remarquer du tout.' },
];
export const FILQ = [
  { q: 'Un disque de 1 To contient environ 270 millions de blocs. Chaque empreinte pèse 16 octets. Peut-on toutes les garder en mémoire ?', a: [['Oui', 'une empreinte, c’est petit'], ['C’est trop cher', 'plus de 4 Go par disque']], ok: 1, yes: 'On garde donc la liste complète sur le disque, et seulement un petit résumé en mémoire : le filtre.', no: 'Calcule : 270 millions fois 16 octets.' },
  { q: 'Le filtre ne garde que le début de chaque empreinte. Il répond : « jamais vu ». Que faire du bloc ?', a: [['L’écrire', 'sans vérifier'], ['Vérifier', 'dans la liste du disque']], ok: 0, yes: 'Si même le début est inconnu, le bloc est forcément nouveau. On évite une lecture du disque.', no: 'Aucune empreinte connue ne commence comme ça. Le bloc peut-il quand même être sur le disque ?' },
  { q: 'Pour un autre bloc, le filtre répond : « peut-être déjà vu ». Que faire ?', a: [['Ne pas l’écrire', 'on l’a déjà'], ['Vérifier', 'dans la liste du disque']], ok: 1, yes: 'Deux empreintes différentes peuvent commencer pareil. On lit donc l’empreinte entière avant de décider.', no: 'Si le filtre se trompe, ce bloc serait perdu pour toujours.' },
];
// L'atelier de la copie par tours : 800 Mo à copier, 50 Mo par seconde, et la VM qui continue d'écrire.
export const COPY9 = { all: 800, net: 50, dirty: t => (t > 10 ? 120 : t > 1.5 ? 30 : t > 0.4 ? 12 : 8) };

/* ---------- actions ---------- */
export function start9(s) {
  if (s.c9 || s.ch !== 8) return false; s.ch = 9;
  s.c9 = { base: s.step + 1, ph: 1, nodes: { m0: mk(4), m1: mk(4), dis: mk(1) }, jobs: [], vms: [], lend: 0, near: 0, come: 0, nt: 6, ft: 1, sc: [0, 0], pass: 0, won: 0, wrote: 0, wt: -99, wv: 0, lat: 1, miss: 0, cnt: {}, c0: {}, err: null, t2: 0,
    disk: Array(DISK9).fill(null), ims: [], cur: null, q9: null, iw: 1, nop: 0, okim: 0, skip: 0, look: 0, lanes: [], mg: null, fix: null, stopped: [0, 0], mw: 0, moved: 0, fixed: 0, last: null, set: { turns: 1, net: 20 }, rush: null };
  for (let i = 0; i < 6; i++) { const v = fresh(s, TOWNS[i], i); v.h = i < 3 ? 0 : 1; s.c9.vms.push(v); } card(s, 'intro9'); return true;
}
export function buy9(s, k) {
  const c = s.c9; s.has[k] = 1; c.t2 = 0;
  if (k === 'ballon') c.nt = 3; if (k === 'voisin') { N.drop(s, j => j.k === 'old'); c.near = 0; } if (k === 'partage') { c.sc = [0, 0]; c.nt = 5; }
  if (k === 'cow') { for (const v of c.vms) { v.bad = 0; for (const p of v.p) p.x = 0; } c.wrote = 0; c.wt = s.t; }
  if (k === 'blocs') { const n = c.ims.map(I => IMAGES9.findIndex(x => x[0] === I.n)); c.disk = Array(DISK9).fill(null); c.ims = []; for (const i of n) store(s, i); c.okim = 0; c.lanes = []; c.iw = 2.5; }
  if (k === 'filtre') { c.okim = 0; c.iw = 1; c.skip = c.look = 0; } if (k === 'migre') { night(s); c.fix = { h: 0 }; c.mw = 2; }
  if (k === 'precopie') { finish(s); c.moved = 0; c.lanes = []; c.mw = 2; } if (k === 'frein') c.moved = 0;
  card(s, k + '9'); return true;
}
function finish(s) { const c = s.c9, M = c.mg; if (!M) return; const v = vm(s, M.v); v.down = 0; c.mg = null; N.drop(s, j => j.m === 'pag'); } // un déménagement interrompu : la VM reste où elle était
export const canTune9 = s => !!s.c9 && on(s, 'canicule') && !s.c9.rush?.on;
export function setTurns(s, n) { if (!canTune9(s) || !TURNS.includes(n)) return false; s.c9.set.turns = n; return true; }
export function setNet(s, n) { if (!canTune9(s) || !NETS.includes(n)) return false; s.c9.set.net = n; return true; }
export function startHeat(s) { const c = s.c9; if (!canTune9(s)) return false; night(s, 1); c.ft = 0; c.turn = 0; c.fix = { h: 0 }; c.mw = 1; c.rush = { on: true, t: 0, tries: (c.rush?.tries || 0) + 1, turns: c.set.turns, net: c.set.net, max: 0, lost: 0, miss: 0 }; return true; }

/* ---------- le temps qui passe ---------- */
export function tick9(s, dt) {
  const c = s.c9, T = s.t - (s.stepT || 0), r = c.rush?.on ? c.rush : null; c.t2 += dt;
  if (c.ph !== 2) traffic(s, dt); if (c.ph === 1) market(s, dt); if (c.ph === 2) shelve(s, dt); else if (s.has.partage) scan(s, dt);
  for (const v of c.vms) if (v.bad > 0 && (v.bad -= dt) <= 0) { v.bad = 0; for (const p of v.p) p.x = 0; }
  if (c.ph === 3) { for (const v of c.vms) scribble(s, v, dt); moving(s, dt); works(s, dt); }
  N.tick(s, dt); const pay = c.vms.filter(v => !cut9(s, v)).length * RENT9 * dt / 60; s.money += pay; s.fin.loc = (s.fin.loc || 0) + pay; cost(s, 'hot9', 2 * HOST9 * dt / 60);
  if (r) heat(s, r, dt); else story(s, T, dt);
}
function heat(s, r, dt) {
  const c = s.c9; r.t += dt; if (!c.fix && c.fixed === 1) c.fix = { h: 1 };
  const cut = Math.max(r.max, c.mg?.cut || 0) > CUTMAX, slow = c.mg?.t > 20 || r.t > HEAT_TIME, lost = r.lost > LOSTMAX; if (!cut && !slow && !lost && c.fixed < 2) return;
  r.on = false; r.won = !cut && !slow && !lost; r.max = Math.max(r.max, c.mg?.cut || 0); if (r.won) { s.money += 800 * K[9]; s.fin.loc += 800 * K[9]; return; }
  count(s, 'chaud'); const k = lost ? 'chaudplein' : cut ? (r.net === 20 ? 'chaudlent' : 'chaudcoupe') : r.turns === 30 ? 'chaudlong' : 'chaudlent'; r.why = k; night(s, 1); delete s.seen[k]; card(s, k);
}
function story(s, T, dt) {
  const c = s.c9, had = k => (c.cnt[k] || 0) - (c.c0[k] || 0), seen = (k, w, n = 1) => had(k) >= n && s.t - c.err.t > w;
  if (on(s, 'rempli') && !s.has.ballon && seen('complet', 1, 2)) card(s, 'rempli9');
  if (on(s, 'lointain') && !s.has.voisin && seen('lent9', 0.6, 3)) card(s, 'lointain9');
  if (on(s, 'pareil') && !s.has.partage && seen('complet', 1, 2)) card(s, 'pareil9');
  if (on(s, 'ecrase')) { if (T > 5 && s.t - c.wt > (s.has.cow ? 5 : 12)) { if (s.has.cow || !had('ecrase')) update(s); } if (!s.has.cow && seen('abime', 0, 3)) card(s, 'ecrase9'); }
  if (on(s, 'images9')) { if (!s.has.blocs && seen('plein10', 1)) card(s, 'images9'); }
  if (on(s, 'inconnu') && !s.has.filtre && seen('tard9', 1)) card(s, 'inconnu9');
  if (on(s, 'travaux')) { if (!s.has.migre) { if (T > 7 && !c.brk) { c.brk = 1; c.stopped[0] = 14; c.miss = 0; note(s, 'La Machine 1 s’arrête pour les travaux.'); } if (c.brk && c.miss >= 4) card(s, 'travaux9'); } }
  if (on(s, 'coupure9')) { if (!c.fix && !c.mg && T > 2 && (c.fixed < 1 || s.has.precopie)) c.fix = { h: onHost(s, 0).length > onHost(s, 1).length ? 0 : 1 }; /* la plus chargée : même un joueur lent voit d'autres déménagements */ if (!s.has.precopie && seen('coupe9', 0.6, 2)) card(s, 'coupure9'); }
  if (on(s, 'acharne')) { const v = c.vms[2]; if (!c.mg && T > 3 && (s.has.frein ? c.moved < 1 : true)) move9(s, v, 1 - v.h); if (!s.has.frein && c.mg?.r >= 7) card(s, 'acharne9'); }
}
export function enter9(s, id) {
  const c = s.c9; if (!STEPS9.some(x => x.id === id)) return; c.c0 = { ...c.cnt }; c.t2 = 0;
  if (id === 'pareil') c.nt = 2; if (id === 'ecrase') { c.wrote = 0; c.wt = -99; }
  if (id === 'images9') { N.drop(s, () => true); c.ph = 2; for (const v of c.vms) v.bad = 0; c.nodes = { ver: mk(2), emp: mk(1) }; for (let i = 0; i < 5; i++) store(s, i); c.q9 = 5; c.iw = 4; c.nop = 0; c.okim = 0; c.lanes = []; }
  if (id === 'inconnu') { c.q9 = 6; c.iw = 2; c.okim = 0; }
  if (id === 'travaux') { c.ph = 3; c.cur = null; c.q9 = null; c.nodes = { m0: mk(4), m1: mk(4) }; night(s); }
  if (id === 'coupure9') { c.moved = 0; c.fixed = 0; c.lanes = []; } if (id === 'acharne') { night(s); c.vms[2].w = 9; }
  if (id === 'canicule') { night(s, 1); card(s, 'canicule9'); } if (id === 'fin9') { c.fix = null; for (const v of c.vms) v.w = 1; card(s, 'fin9'); }
}
