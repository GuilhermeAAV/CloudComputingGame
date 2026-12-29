import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import './style.css';
import { html, nothing, render } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import * as E from './engine.js';
import { CARDS, CHAPTERS, DOCKER, DOCKER_HINT, GOALS, LATER, NOTES, SHOP, STORY } from './content.js';
import { chart, figures } from './chart.js';
import { board, frameFlow, problems as problems1, status } from './flow.js';
import { board2, frame2, problems2, status2 } from './flow2.js';
import { clock, eur } from './format.js';
import { icon } from './icons.js';
import { bubble, glossary, onWord, reader, rich } from './mots.js';
import { panel } from './panels.js';
import { asks, panel2, rest } from './panels2.js';
import { board3, frame3, problems3, status3 } from './flow3.js';
import { panel3, qcm, table as places3 } from './panels3.js';
import { legend, board4, frame4, problems4, status4, wave } from './flow4.js';
import { firstRule, panel4, regle } from './panels4.js';
import DEPART2 from './depart2.json';
import DEPART3 from './depart3.json';
import { board5, frame5, legend5, live5, problems5, status5 } from './flow5.js';
import { panel5, points, voix } from './panels5.js';
import { board6, chief, frame6, legend6, live6, problems6, status6, title6 } from './flow6.js';
import { drapeau, panel6 } from './panels6.js';
import DEPART4 from './depart4.json';
import DEPART5 from './depart5.json';
import DEPART6 from './depart6.json';
import { board7, frame7, legend7, live7, problems7, status7, title7 } from './flow7.js';
import { panel7, stations } from './panels7.js';
import DEPART7 from './depart7.json';
import { board8, frame8, legend8, live8, problems8, status8, title8 } from './flow8.js';
import { panel8, points8 } from './panels8.js';
import DEPART8 from './depart8.json';
import { board9, frame9, legend9, live9, problems9, status9, title9 } from './flow9.js';
import { board10, frame10, live10, problems10, status10, title10 } from './flow10.js';
import { oignon10, panel10 } from './panels10.js';
import DEPART10 from './depart10.json';
import { COMPROMIS, EXAMEN, IDEES } from './revision.js';
import { panel9, tours9 } from './panels9.js';
import DEPART9 from './depart9.json';
import { schema } from './schemas.js';
import { company, more, plan, slowText, strip } from './compagnie.js';

const FILES = import.meta.glob('./img/*.webp', { eager: true, import: 'default' }), img = k => FILES[`./img/${k}.webp`];

/* ---------- sauvegarde ---------- */
const KEY = 'compteur.partie', SNAP = 'compteur.etapes';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let stored = true; // faux si le navigateur refuse d'enregistrer (navigation privée, disque plein)
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); if (k === KEY) stored = true; } catch { if (k === KEY) stored = false; } };
let g = read(KEY); if (g?.v !== 1) g = E.newGame(); E.repair(g);
let snaps = read(SNAP) || {}, main = null; // main : la vraie partie, mise de côté pendant qu'on rejoue un moment
const save = () => { if (!main) write(KEY, g); };
// Le fichier de sauvegarde : la partie et les moments à rejouer.
function download() {
  const p = main || g, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ jeu: 'taxi-tycoon', version: 1, date: new Date().toISOString(), partie: p, etapes: snaps }, null, 1)], { type: 'application/json' }));
  a.download = `taxi-tycoon-jour-${E.day(p)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// On fait tourner la partie une seconde avant de l'accepter : un fichier abîmé ne doit pas casser le jeu.
function check(text) {
  try { const f = JSON.parse(text), p = f.partie; if (f.jeu !== 'taxi-tycoon' || p?.v !== 1 || !E.STEPS[p.step] || !p.taxis?.length) return null; E.repair(p); const t = structuredClone(p); for (let i = 0; i < 20; i++) E.tick(t, 0.05); if (!Number.isFinite(t.money + t.t + t.rep)) return null; return { partie: p, etapes: f.etapes && typeof f.etapes === 'object' ? f.etapes : {}, date: f.date }; } catch { return null; }
}

/* ---------- état de l'interface ---------- */
const ui = { page: 'tableau', arg: '', sel: null, panel: null, armed: null, conf: { type: 'gen', svc: 'courses' }, speed: 1, note: null, show: false, quiz: null, order: null, built: null, ask: false, wiz: null, tab: 'don', bk: 0, word: null, save: null, box: [900, 420], hx: null };
let dirty = true; const change = fn => (...a) => { const r = fn(...a); dirty = true; return r; };
const buyOne = change(k => { if (E.addOne(g, k)) save(); });
const step = () => E.STEPS[g.step].id, started = () => g.has.server, notes = () => { const o = new Set(Object.keys(g.seen).flatMap(k => CARDS[k]?.c || [])); return NOTES.filter(n => o.has(n.id)); };
// Ce qui cloche : la livraison d'abord, puis les machines.
const calm = x => !/satur|assez|attendent/.test(x.t), problems = g => [...problems10(g), ...problems9(g).filter(() => !g.c10), ...problems8(g).filter(() => !g.c9), ...problems7(g).filter(() => !g.c8), ...problems6(g).filter(x => !g.c7 || calm(x)), ...problems5(g).filter(x => !g.c6), ...problems4(g).filter(x => !g.c5 || calm(x)), ...problems3(g).filter(x => !g.c4 || !/sature/.test(x.t)), ...problems2(g).filter(x => !g.c3 || calm(x)), ...problems1(g).filter(x => !g.c2 || calm(x))];
const home = () => (g.c10 ? 'hop' : g.c9 ? 'mac' : g.c8 ? 'dir' : g.c7 ? 'cal' : g.c6 ? 'equ' : g.c5 ? 'cop' : g.c4 ? 'app' : g.c3 ? 'don' : g.c2 ? 'liv' : 'taxi'); // le système du chapitre en cours
ui.tab = home();
const fenetre = () => g.cards.length || ui.order || ui.wiz || ui.ask || ui.save, blocked = () => fenetre() || ui.word || ui.page === 'carnet';

const act = {
  dirty: () => (dirty = true),
  select: change(k => { ui.armed = null; ui.sel = ui.panel = ui.sel === k ? null : k; }),
  open: change(k => { ui.tab = { 'x-': 'liv', 'y-': 'don', 'z-': 'app', 'w-': 'cop', 'v-': 'equ', 'u-': 'cal', 't-': 'dir', 'r-': 'mac', 'q-': 'hop' }[k.slice(0, 2)] || 'taxi'; location.hash = 'systeme'; route(); ui.armed = null; ui.sel = ui.panel = k; }),
  arm: change(k => { ui.armed = k; ui.sel = null; ui.panel = k === 'vm' ? 'conf' : null; }),
  conf: change(c => Object.assign(ui.conf, c)),
  place: change(m => { const k = ui.armed; if (!k) return; if (E.buy(g, k, k === 'vm' ? ui.conf : { m })) { ui.armed = ui.panel = null; save(); } }),
  restart: change(id => E.restart(g, id)), reboot: change(id => E.reboot(g, id)), restartAll: change(() => E.restartAll(g)),
  addSvc: change((m, k) => E.addSvc(g, m, k)), dropSvc: change((m, k) => E.dropSvc(g, m, k)), giveBack: change(m => { if (E.giveBack(g, m)) act.select(null); }),
  copies: change((k, d) => E.copies(g, k, d)), update: change(k => E.update(g, k)), grow: change((k, d) => E.grow(g, k, d)), enlarge: change(() => E.enlarge(g)),
  addVM: change(() => E.addVM(g)), removeVM: change(k => E.removeVM(g, k)), growVM: change(k => E.growVM(g, k)), setReserve: change(n => E.setReserve(g, n)), setMode: change((k, m) => E.setMode(g, k, m)), setSrv: change(n => E.setSrv(g, n)), setPat: change(n => E.setPat(g, n)), setSize: change(n => E.setSize(g, n)), setSpare: change(x => E.setSpare(g, x)), setCounters: change(n => E.setCounters(g, n)), setEvery: change(n => E.setEvery(g, n)), setTurns: change(n => E.setTurns(g, n)), setNet: change(n => E.setNet(g, n)), setIn: change(k => E.setIn(g, k)), setWhen: change(k => E.setWhen(g, k)), editRule: change(() => (ui.wiz = { k: 'auto', re: 1, r: { ...g.c4.rule }, res: null })),
  setGen: change(i => E.setGen(g, i)), setOrch: change(o => E.setOrch(g, o)), want: change((k, d) => E.setWant(g, k, g.want[k] + d)),
};
const buy = change(k => {
  if (k === 'atelier') { ui.order = ['CMD', 'ADD', 'FROM', 'RUN']; ui.built = null; return; }
  if (!E.canBuy(g, k) && k !== 'orch') return;
  if (k === 'orch') { act.open('orch'); return; }
  if (k === 'auto') { ui.wiz = { k, r: firstRule(), res: null }; return; }
  if (['api', 'bus', 'kv', 'doc', 'arm', 'vert', 'tous', 'quorum', 'prim', 'dispo', 'vect', 'watch', 'ensemble', 'filev', 'pret', 'grouper', 'compter', 'marge', 'kmeans', 'rang', 'lots', 'marques', 'tiroirs', 'partage', 'filtre', 'precopie', 'droits', 'chiffre', 'oignon', 'attest'].includes(k)) { ui.wiz = { k, i: 0, v: null, u: null, res: null, a: {} }; return; }
  if (E.ITEMS[k].place) { ui.tab = 'taxi'; const again = ui.armed === k; location.hash = 'systeme'; route(); act.arm(again ? null : k); return; }
  if (E.buy(g, k)) save();
});
const PAGES = { tableau: ['Tableau de bord', 'home'], systeme: ['Système', 'rep', 1], flotte: ['Compagnie', 'taxi'], ameliorations: ['Améliorations', 'shop', 1], finances: ['Finances', 'chart'], carnet: ['Carnet', 'book'] };
onWord(change(w => (ui.word = w)));
function route() {
  ui.word = null;
  const [p, a] = location.hash.slice(1).split('/'); let page = PAGES[p] ? p : 'tableau'; if (PAGES[page][2] && !started()) page = 'tableau';
  if (page !== ui.page) { ui.sel = ui.panel = ui.armed = null; ui.show = false; ui.quiz = null; ui.hx = null; ui.bk = 0; } ui.page = page; ui.arg = a || '';
  if (page === 'carnet' && (EXTRA[a] || NOTES.some(n => n.id === a))) { if (ui.note !== a) ui.show = false; ui.note = a; ui.quiz = null; ui.bk = 0; } dirty = true;
}

/* ---------- cadre : en-tête, menu, colonne de droite ---------- */
const card = (ic, title, extra, body, cls = '') => html`<section class="card ${cls}"><header>${ic ? icon(ic) : nothing}<h2>${title}</h2>${extra}</header>${body}</section>`;
const bar = (f, cls = '') => html`<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(1, f)) * 100}%"></i></div>`;
function top() {
  const [i, o] = E.flows(g).map(Math.round), net = i - o, busy = g.taxis.length - E.freeTaxis(g);
  return html`<header class="top"><a class="logo" href="#tableau"><img src=${img('logo')} alt="Taxi Tycoon"></a>${strip(g, img)}<div class="stats">
    <a class="st" href="#finances">${icon('money')}<div><span>Caisse</span><b>${eur(g.money)}</b></div>${g.paid > 2 ? html`<em class=${net < 0 ? 'neg' : ''} title="Par minute">${net < 0 ? '−' : '+'}${eur(Math.abs(net))}/min</em>` : nothing}${g.c3 ? nothing : repeat(g.pops.slice(-1), p => p.taxi + ':' + p.t, p => html`<strong>+${p.g} €</strong>`)}</a>
    <div class="st">${icon('star')}<div><span>Note</span><b>${g.rep.toFixed(1).replace('.', ',')}</b></div></div>
    <a class="st" href=${g.c3 ? '#systeme' : '#flotte'}>${g.c10 ? html`${icon('spy10')}<div><span>Dossiers volés</span><b>${g.c10.leak}</b></div>` : g.c9 ? (g.c9.ph === 1 ? html`${icon('vm')}<div><span>VM louées</span><b>${g.c9.vms.length}</b></div>` : g.c9.ph === 2 ? html`${icon('db')}<div><span>Disque</span><b>${Math.round(E.full9(g) / E.DISK9 * 100)} %</b></div>` : html`${icon('plug')}<div><span>Dernière coupure</span><b>${g.c9.last == null ? 'Aucune' : `${g.c9.last.toFixed(1).replace('.', ',')} s`}</b></div>`) : g.c8 ? (E.live(g) ? html`${icon('board')}<div><span>Retard de l’écran</span><b>${Math.round(g.c8.lag)} s</b></div>` : html`${icon('file')}<div><span>Réponses acceptées</span><b>${g.c8.ok}</b></div>`) : g.c7 ? html`${icon('file')}<div><span>Rapports acceptés</span><b>${g.c7.ok}</b></div>` : g.c6 ? html`${icon('crown')}<div><span>Qui dirige</span><b>${chief(g)}</b></div>` : g.c5 ? html`${icon('db')}<div><span>Copies à jour</span><b>${E.agree(g)} / ${E.sites(g).length}</b></div>` : g.c4 ? (g.c4.own ? html`${icon('plug')}<div><span>Puissance</span><b>${E.power4(g)} W</b></div>` : html`${icon('dem')}<div><span>Clients servis</span><b>${Math.round(E.served(g) * 100)} %</b></div>`) : g.c3 ? html`${icon('db')}<div><span>Commandes gardées</span><b>${g.c3.rows}</b></div>` : g.c2 ? html`${icon('scooter')}<div><span>Scooters en route</span><b>${g.c2.riders.length - E.freeRiders(g)} / ${g.c2.riders.length}</b></div>` : html`${icon('taxi')}<div><span>Taxis en route</span><b>${busy} / ${g.taxis.length}</b></div>`}</a>
    <div class="st">${icon('clock')}<div><span>${!ui.speed || blocked() ? 'En pause' : `Jour ${E.day(g)}`}</span><b>${clock(g.t)}</b></div><div class="spd">${[[0, 'pause', 'Pause'], [1, 'play', 'Vitesse normale'], [2, 'fast', 'Vitesse double']].map(([v, ic, n]) => html`<button class=${ui.speed === v ? 'on' : ''} aria-label=${n} title=${n} aria-pressed=${ui.speed === v} @click=${change(() => (ui.speed = v))}>${icon(ic)}</button>`)}</div></div></div></header>`;
}
function side() {
  const bad = problems(g).length, can = SHOP.filter(i => stateOf(i) === 'ok' && !['taxi', 'engine', 'scooter'].includes(i.k) && (i.k === 'orch' || E.canBuy(g, i.k))).length, P = E.part(g.step), last = P.z - P.a;
  return html`<nav class="side" aria-label="Menu">${Object.entries(PAGES).filter(([, p]) => !p[2] || started()).map(([k, [n, ic]]) => html`<a href="#${k}" title=${n} class=${ui.page === k ? 'on' : ''} aria-current=${ui.page === k ? 'page' : nothing}>${icon(ic)}<span>${n}</span>${k === 'systeme' && bad ? html`<i class="bad" title="Problèmes">${bad}</i>` : k === 'ameliorations' && can ? html`<i title="À ta portée">${can}</i>` : nothing}</a>`)}
    <button class="keep" title="Sauvegarde" @click=${change(() => (ui.save = { v: 'menu' }))}>${icon('save')}<span>Sauvegarde</span></button><button class="keep" title="Recommencer" @click=${change(() => (ui.ask = true))}>${icon('redo')}<span>Recommencer</span></button><div class="chap"><small>Chapitre ${P.n}</small><b>${CHAPTERS[P.n - 1]}</b>${bar((g.step - P.a) / last)}<small>${g.step - P.a} ${g.step - P.a > 1 ? 'étapes' : 'étape'} sur ${last}</small></div></nav>`;
}
// Le bouton de l'objectif, quand il suffit d'un geste.
const DO = {
  fin: ['Commencer le chapitre 2', () => { E.start2(g); ui.tab = 'liv'; location.hash = 'tableau'; }], match: ['Lancer la soirée', () => E.startMatch(g)],
  version: ['Mettre à jour le site', () => E.update(g, 'site')], livrer2: ['Mettre à jour « Factures »', () => E.update(g, 'fact')], samedi: ['Lancer la soirée', () => E.startRush(g)],
  fin2: ['Commencer le chapitre 3', () => { E.start3(g); ui.tab = 'don'; location.hash = 'tableau'; }], quatrieme: ['Ajouter un morceau', () => E.grow(g, 'sql', 1)], promo: ['Lancer la journée', () => E.startPromo(g)],
  fin3: ['Commencer le chapitre 4', () => { E.start4(g); ui.tab = 'app'; location.hash = 'tableau'; }], vague: ['Ajouter une VM', () => E.addVM(g), () => g.seen.pic && E.canAdd(g)], nuit: ['Rendre une VM', () => E.removeVM(g), () => g.seen.nuit && E.canRemove(g)],
  grossir: ['Grossir une VM', () => E.growVM(g, E.vms(g).find(k => E.canGrow4(g, k))), () => E.vms(g).some(k => E.canGrow4(g, k))], finale: ['Lancer la finale', () => E.startFinal(g)],
  fin4: ['Commencer le chapitre 5', () => { E.start5(g); ui.tab = 'cop'; location.hash = 'tableau'; }], tempete: ['Affronter la tempête', () => E.startStorm(g)],
  fin5: ['Commencer le chapitre 6', () => { E.start6(g); ui.tab = 'equ'; location.hash = 'tableau'; }], pannes: ['Affronter la nuit', () => E.startNight(g)],
  fin6: ['Commencer le chapitre 7', () => { E.start7(g); ui.tab = 'cal'; location.hash = 'tableau'; }], rapport: ['Lancer le grand rapport', () => E.startReport(g)],
  fin7: ['Commencer le chapitre 8', () => { E.start8(g); ui.tab = 'dir'; location.hash = 'tableau'; }], festival: ['Ouvrir le festival', () => E.startFest(g)],
  fin8: ['Commencer le chapitre 9', () => { E.start9(g); ui.tab = 'mac'; location.hash = 'tableau'; }], canicule: ['Commencer les travaux', () => E.startHeat(g)],
  fin9: ['Commencer le chapitre 10', () => { E.start10(g); ui.tab = 'hop'; location.hash = 'tableau'; }], audit: ['Commencer l’audit', () => E.startAudit(g)], fin10: ['Ouvrir la fiche de révision', () => { location.hash = 'carnet/revision'; }],
};
// Certains objectifs changent en route : « pre » avant d'avoir vu le problème, « post » après l'achat.
function aim() { const G = GOALS[step()], o = G.post?.(g) || (G.pre && !g.seen[G.pre[0]] && G.pre.slice(1)); return o ? { ...G, t: o[0], d: o[1] } : G; }
function goal() {
  const P = E.pending(g), N = !P && !(main && step().startsWith('fin')) && E.nextLine(g), L = E.line(g.ch);
  if (P || N) {
    const go = change(() => { if (!E.launch(g)) return; if (N) DO[step()][1](); save(); });
    return card('goal', main ? 'Tu rejoues ce moment' : N ? `Chapitre ${N.ch - 1} terminé` : 'Agrandis ta compagnie', nothing, html`<div class="in"><b>${(N || P).n}</b><p>${rich((N || P).d)}</p>${plan(g, N || P, img)}
      <button class="btn" ?disabled=${g.money < (N || P).price} @click=${go}>${N ? `Commencer le chapitre ${N.ch}` : 'Lancer'} pour ${eur((N || P).price)}</button>${main ? html`<button class="btn alt" @click=${change(stopReplay)}>Revenir à ma partie</button>` : nothing}</div>`, 'goal grow');
  }
  const why = E.trouble(g) ? null : E.cause(g), slow = E.lostNow(g), id = step(), G = aim(), n = G.n?.(g), M = id === 'match' ? g.match : id === 'samedi' ? g.c2.rush : id === 'promo' ? g.c3.rush : id === 'finale' ? g.c4.rush : id === 'tempete' ? g.c5.rush : id === 'pannes' ? g.c6.rush : id === 'rapport' ? g.c7.rush : id === 'festival' ? g.c8.rush : id === 'canicule' ? g.c9.rush : id === 'audit' ? g.c10.rush : null, live = M?.on, D = DO[id], what = { match: 'clients', promo: 'demandes', finale: 'demandes', tempete: 'demandes', pannes: 'demandes' }[id] || 'commandes', end = id.startsWith('fin'), idle = (id === 'version' && g.c2.nodes.site.down > 0) || (id === 'livrer2' && g.c2.nodes.fact.down > 0) || (id === 'quatrieme' && g.c3.mv > 0) || (D?.[2] && !D[2]());
  return card('goal', main ? 'Tu rejoues ce moment' : 'Objectif', nothing, html`<div class="in">${why && !live && (GOALS[id].pre ? !g.seen[GOALS[id].pre[0]] : !g.has[id]) ? html`<small class="why">${why}</small>` : nothing}<b>${live ? `Encore ${Math.ceil(({ match: E.MATCH_TIME, promo: E.PROMO_TIME, finale: E.FINAL_TIME, tempete: E.STORM_TIME, pannes: E.NIGHT_TIME, rapport: E.REPORT_TIME, festival: E.FEST_TIME, canicule: E.HEAT_TIME, audit: E.AUDIT_TIME }[id] || E.RUSH_TIME) - M.t)} s` : G.t}</b><p>${live && id === 'audit' ? `${M.i > 2 ? `Attaque ${M.i - 2} sur ${E.ATTACKS.length} : ${E.ATTACKS[M.i - 3]}` : 'L’équipe d’audit se prépare'}. ${M.leak ? 'Des dossiers ont été volés' : 'Aucun dossier volé pour l’instant'}` : live && id === 'canicule' ? `${g.c9.fixed} machine${g.c9.fixed > 1 ? 's' : ''} sur 2 réparée${g.c9.fixed > 1 ? 's' : ''}. Plus longue coupure : ${Math.max(M.max, g.c9.mg?.cut || 0).toFixed(1).replace('.', ',')} s, pour 1,3 au maximum` : live && id === 'festival' ? `Retard de l’écran : ${Math.round(g.c8.lag)} s, pour ${E.LAGMAX} au maximum` : live && id === 'rapport' ? `${g.c7.job ? g.c7.job.P - E.left7(g) : 0} morceaux lus sur ${M.size}` : live ? `${M.lost} ${M.lost > 1 ? 'perdus' : 'perdu'} sur ${M.n} ${what}`.replace(/(perdus?)(?= sur \d+ (commandes|demandes))/, x => x.replace('perdu', 'perdue')) : rich(G.d)}</p>${live && id === 'finale' ? html`<p>${Math.round(M.en / Math.max(1, M.t))} watts en moyenne, pour ${E.WATTS} au maximum</p>` : live && id === 'tempete' ? html`<p>${M.err} ${M.err > 1 ? 'vieilles réponses' : 'vieille réponse'}, pour ${E.ERR_MAX} au maximum</p>` : live && id === 'pannes' ? html`<p>${M.flap} ${M.flap > 1 ? 'changements' : 'changement'} de chef, pour ${E.FLAP_MAX} au maximum</p>` : nothing}
    ${slow ? html`<p class="loss">${slowText(g, L)} : −${eur(slow)}/min</p>` : nothing}
    ${n ? html`<div class="cnt2">${bar(n[0] / n[1])}<span>${n[0]} / ${n[1]}</span></div>` : nothing}
    ${D && !live && !idle && !(main && end) ? html`<button class="btn" @click=${change(D[1])}>${D[0]}</button>` : nothing}
    ${main ? html`<button class="btn alt" @click=${change(stopReplay)}>Revenir à ma partie</button>` : nothing}</div>`, `goal ${end ? 'ok' : ''}`);
}
const alerts = () => { const p = problems(g).slice(0, 4); return card('warn', 'Alertes', nothing, html`<div class="in">${p.length ? p.map(x => html`<button class="al" @click=${() => (x.k === 'taxis' ? (location.hash = 'flotte') : act.open(x.k))}>${icon('warn')}<span>${x.t}</span></button>`) : html`<p class="fine">${icon('check')}Tout fonctionne</p>`}</div>`, p.length ? 'alert' : ''); };

/* ---------- à acheter ---------- */
const L10 = SHOP.filter(i => i.ch === 10).map(i => i.k), L9 = SHOP.filter(i => i.ch === 9).map(i => i.k), L8 = SHOP.filter(i => i.ch === 8).map(i => i.k), L7 = SHOP.filter(i => i.ch === 7).map(i => i.k), L6 = SHOP.filter(i => i.ch === 6).map(i => i.k), L5 = SHOP.filter(i => i.ch === 5).map(i => i.k), L4 = SHOP.filter(i => i.ch === 4).map(i => i.k), L3 = SHOP.filter(i => i.ch === 3).map(i => i.k), L2 = SHOP.filter(i => i.ch === 2 && i.k !== 'scooter').map(i => i.k);
function sysItems() {
  if (g.c10 && (ui.page !== 'systeme' || ui.tab === 'hop')) { const k = L10.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c9 && (ui.page !== 'systeme' || ui.tab === 'mac')) { const k = L9.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c8 && (ui.page !== 'systeme' || ui.tab === 'dir')) { const k = L8.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c7 && (ui.page !== 'systeme' || ui.tab === 'cal')) { const k = L7.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c6 && (ui.page !== 'systeme' || ui.tab === 'equ')) { const k = L6.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c5 && (ui.page !== 'systeme' || ui.tab === 'cop')) { const k = L5.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c4 && (ui.page !== 'systeme' || ui.tab === 'app')) { const k = L4.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c3 && (ui.page !== 'systeme' || ui.tab === 'don')) { const k = L3.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  if (g.c2 && (ui.page !== 'systeme' || ui.tab === 'liv')) { const k = L2.find(k => !E.ITEMS[k].max(g)); return k ? [k] : []; }
  const L = ['pay', 'hv', 'cloud', 'vm', 'image', 'sms', 'docker', 'limits', 'orch'], out = L.filter(k => g.step >= E.ITEMS[k].from && !E.ITEMS[k].max(g)); if (step() === 'dockerfile') out.unshift('atelier');
  if (!out.some(k => k !== 'vm')) { const n = L.find(k => g.step < E.ITEMS[k].from); if (n) out.push(n); } return out;
}
function sale(k) { // ce qu'on affiche pour un achat : image, nom, prix, possible ou non
  if (k === 'atelier') return { pic: 'image', n: 'Atelier Docker', p: 'Ouvrir', ok: true };
  const I = E.ITEMS[k], open = E.opened(g, k), full = I.max(g);
  return { pic: k, n: k === 'engine' && g.engine ? `Moteur niveau ${g.engine + 1}` : I.n, p: full ? 'Maximum' : k === 'vm' ? 'dès 45 €/min' : k === 'orch' ? 'dès 150 €' : eur(I.price(g)), ok: k === 'orch' ? open : E.canBuy(g, k), lock: !open, on: ui.armed === k || (k === 'orch' && ui.sel === 'orch') };
}
const offer = k => { const x = sale(k); return html`<div class="of ${x.lock ? 'lock' : ''} ${x.on ? 'on' : ''}"><img src=${img(x.pic)} alt=""><span>${x.n}</span><button class="btn sm" aria-label="Acheter : ${x.n}, ${x.p}" ?disabled=${!x.ok} @click=${() => buy(k)}>${x.lock ? icon('lock') : nothing}${x.p}</button></div>`; };
const toBuy = () => { const l = g.c3 ? sysItems() : g.c2 ? [...sysItems(), 'scooter', ...(E.ITEMS.taxi.max(g) ? [] : ['taxi']), ...(E.ITEMS.engine.max(g) ? [] : ['engine'])] : started() ? [...sysItems().filter(k => k !== 'vm').slice(0, 2), 'taxi', 'engine'] : ['taxi', 'engine', 'server']; return card('bag', 'À acheter', started() ? html`<a class="more" href="#ameliorations">Tout voir</a>` : nothing, html`<div class="list">${l.map(offer)}${more(g, img, buyOne)}</div>`); };

/* ---------- demandes et taxis ---------- */
const face = r => html`<img class="face" src=${img('c' + r.id % 12)} alt="">`;
function requests(compact) {
  const w = E.waiting(g), free = E.freeTaxis(g), first = g.paid + g.lost === 0;
  const lost = g.lost ? html`<small>${g.lost} ${g.lost > 1 ? 'clients partis' : 'client parti'}</small>` : nothing;
  if (compact && !w.length) return card('bell', 'Dernières courses', nothing, html`<div class="list">${repeat(g.recent, r => r.id, r => html`<div class="rq">${face(r)}<b>${r.a} → ${r.b}</b><em>+${r.g} €</em></div>`)}${g.recent.length ? nothing : html`<p class="empty">La première arrive.</p>`}</div>`, 'req');
  return card('bell', started() ? 'À envoyer à la main' : 'Demandes', lost, html`<div class="list">${repeat(w, r => r.id, r => { const f = r.left / r.max; return html`<div class="rq ${f < 0.3 ? 'hot' : ''}">${face(r)}<div><b>${r.a} → ${r.b}</b>${bar(f, f < 0.3 ? 'r' : f < 0.6 ? 'o' : 'g')}</div><em>${r.pay} €</em><button class="btn ${first ? 'pulse' : ''}" ?disabled=${!free} @click=${change(() => E.send(g, r.id))}>${free ? 'Envoyer' : 'Aucun taxi'}</button></div>`; })}
    ${w.length ? nothing : html`<p class="empty">Le prochain client arrive.</p>`}</div>`, `req ${compact ? '' : 'xl'}`);
}
// Les commandes de repas : à envoyer à la main, ou les dernières livrées.
function orders(compact) {
  const w = E.waiting2(g), free = E.freeRiders(g), c = g.c2, lost = c.lost ? html`<small>${c.lost} ${c.lost > 1 ? 'perdues' : 'perdue'}</small>` : nothing;
  if (compact && !w.length) return card('bell', 'Dernières livraisons', nothing, html`<div class="list">${repeat(c.recent, r => r.id, r => html`<div class="rq">${face(r)}<b>${r.a} → ${r.b}</b><em class=${r.g < 0 ? 'neg' : ''}>${r.g < 0 ? `− ${-r.g}` : `+${r.g}`} €</em></div>`)}${c.recent.length ? nothing : html`<p class="empty">La première arrive.</p>`}</div>`, 'req');
  return card('bell', g.has.site ? 'À envoyer à la main' : 'Commandes de repas', lost, html`<div class="list">${repeat(w, r => r.id, r => { const f = r.left / r.max; return html`<div class="rq ${f < 0.3 ? 'hot' : ''}">${face(r)}<div><b>${r.a} → ${r.b}</b>${bar(f, f < 0.3 ? 'r' : f < 0.6 ? 'o' : 'g')}</div><em>${r.pay} €</em><button class="btn ${c.done ? '' : 'pulse'}" ?disabled=${!free} @click=${change(() => E.send2(g, r.id))}>${free ? 'Envoyer' : 'Aucun scooter'}</button></div>`; })}
    ${w.length ? nothing : html`<p class="empty">La prochaine commande arrive.</p>`}</div>`, `req ${compact ? '' : 'xl'}`);
}
const rider = (t, i) => { const r = t.ride, p = g.pops.find(p => p.taxi === 'r' + t.id); return html`<div class="tx ${r ? 'go' : ''}"><img src=${img('scooter')} alt=""><div><b>Scooter ${i + 1}</b>${bar(r ? 1 - r.left / r.d : 0)}<small>${r ? html`<span>${r.to}, </span>${Math.max(1, Math.ceil(r.left))} s` : 'Libre'}</small></div>${p ? html`<strong>+${p.g} €</strong>` : nothing}</div>`; };
const addScooter = () => { const x = sale('scooter'); return E.ITEMS.scooter.max(g) ? nothing : html`<button class="tx add" ?disabled=${!x.ok} @click=${() => buy('scooter')}>+ Scooter<small>${x.p}</small></button>`; };
const riders = compact => card('scooter', 'Scooters', html`<small>${E.freeRiders(g)} ${E.freeRiders(g) > 1 ? 'libres' : 'libre'} sur ${g.c2.riders.length}</small>`, html`<div class="fl sc2 ${compact ? 'mini' : ''} ${g.c2.riders.length > 12 ? 'dense' : ''}">${repeat(g.c2.riders, t => t.id, rider)}${compact ? nothing : addScooter()}</div>`, compact ? 'cfl' : '');
const taxi = (t, i) => { const r = t.ride, p = g.pops.find(p => p.taxi === t.id); return html`<div class="tx ${r ? 'go' : ''}"><img src=${img('taxi')} alt=""><div><b>Taxi ${i + 1}</b>${bar(r ? 1 - r.left / r.d : 0)}<small>${r ? html`<span>${r.to}, </span>${Math.max(1, Math.ceil(r.left))} s` : 'Libre'}</small></div>${p ? html`<strong>+${p.g} €</strong>` : nothing}</div>`; };
const addTaxi = () => { const x = sale('taxi'); return E.ITEMS.taxi.max(g) ? nothing : html`<button class="tx add" ?disabled=${!x.ok} @click=${() => buy('taxi')}>+ Taxi<small>${x.p}</small></button>`; };
const fleet = compact => card('taxi', g.c2 ? 'Taxis' : 'Flotte', html`<small>${E.freeTaxis(g)} ${E.freeTaxis(g) > 1 ? 'libres' : 'libre'} sur ${g.taxis.length}</small>`, html`<div class="fl ${compact ? 'mini' : ''}">${repeat(g.taxis, t => t.id, taxi)}${compact ? nothing : addTaxi()}</div>`, compact ? 'cfl' : '');

/* ---------- pages ---------- */
const tabs = () => html`<div class="tabs ${g.c9 ? 'many' : ''} ${g.c10 ? 'ten' : ''}" role="group" aria-label="Choisir le système">${[...(g.c10 ? [['hop', 'Hôpital']] : []), ...(g.c9 ? [['mac', 'Machines']] : []), ...(g.c8 ? [['dir', E.live(g) ? 'Direct' : 'Mémoire']] : []), ...(g.c7 ? [['cal', 'Calcul']] : []), ...(g.c6 ? [['equ', 'Équipe']] : []), ...(g.c5 ? [['cop', 'Copies']] : []), ...(g.c4 ? [['app', 'Appli']] : []), ...(g.c3 ? [['don', 'Données']] : []), ['liv', 'Livraison'], ['taxi', 'Taxis']].map(([k, n]) => html`<button class=${ui.tab === k ? 'on' : ''} aria-pressed=${ui.tab === k} @click=${change(() => { ui.tab = k; ui.sel = ui.panel = ui.armed = null; })}>${n}</button>`)}</div>`;
const waves = wide => html`<section class="card wcard"><header>${icon('chart')}<h2>La demande et tes VM</h2>${wide ? legend : nothing}<small>${Math.round(E.served(g) * 100)} % servies</small></header>${wave(g, ui, change, wide)}</section>`;
const lives = wide => html`<section class="card wcard h5"><header>${icon('chart')}<h2>La place 7, demande par demande</h2>${wide ? legend5 : nothing}<small>${Math.round(E.served5(g) * 100)} % réussies</small></header>${live5(g, wide)}</section>`;
const team = wide => html`<section class="card wcard h5"><header>${icon('chart')}<h2>${title6(g)}</h2>${wide ? legend6(g) : nothing}<small>${Math.round(E.served6(g) * 100)} % réussies</small></header>${live6(g, wide)}</section>`;
const calc = wide => html`<section class="card wcard h5 h7"><header>${icon('chart')}<h2>${title7}</h2>${wide ? legend7(g) : nothing}<small>${g.c7.ok + g.c7.bad ? `${Math.round(E.accepted(g) * 100)} % acceptés` : ''}</small></header>${live7(g, wide)}</section>`;
const direct = wide => html`<section class="card wcard h5 h7"><header>${icon('chart')}<h2>${title8(g)}</h2>${wide ? legend8(g) : nothing}<small>${E.live(g) ? `${Math.round(g.c8.lag)} s maintenant` : g.c8.ok + g.c8.bad ? `${Math.round(E.accepted8(g) * 100)} % acceptées` : ''}</small></header>${live8(g, wide)}</section>`;
const hosts9 = wide => html`<section class="card wcard h5 h7 h9w"><header>${icon('chart')}<h2>${title9(g)}</h2>${wide ? legend9(g) : nothing}</header>${live9(g, wide)}</section>`;
const trust = () => html`<section class="card wcard h5 h7 h10w"><header>${icon('lock')}<h2>${title10}</h2></header>${live10(g)}</section>`;
const system = mini => (g.c10 && (mini || ui.tab === 'hop') ? html`<section class="card sys tall"><header>${icon('lock')}<h2>${mini ? 'Les dossiers de l’hôpital' : 'Le système'}</h2>${mini ? nothing : tabs()}${status10(g)}</header>${board10(g, ui, act, mini)}</section>` : g.c9 && (mini || ui.tab === 'mac') ? html`<section class="card sys tall"><header>${icon('server')}<h2>${mini ? (g.c9.ph === 2 ? 'Les images des VM' : 'Tes deux machines') : 'Le système'}</h2>${mini ? nothing : tabs()}${status9(g)}</header>${board9(g, ui, act, mini)}</section>` : g.c8 && (mini || ui.tab === 'dir') ? html`<section class="card sys tall"><header>${icon('rep')}<h2>${mini ? (E.live(g) ? 'Le direct' : 'Le calcul en mémoire') : 'Le système'}</h2>${mini ? nothing : tabs()}${status8(g)}</header>${board8(g, ui, act, mini)}</section>` : g.c7 && (mini || ui.tab === 'cal') ? html`<section class="card sys tall"><header>${icon('rep')}<h2>${mini ? 'Le grand calcul' : 'Le système'}</h2>${mini ? nothing : tabs()}${status7(g)}</header>${board7(g, ui, act, mini)}</section>` : g.c6 && (mini || ui.tab === 'equ') ? html`<section class="card sys tall"><header>${icon('rep')}<h2>${mini ? 'L’équipe' : 'Le système'}</h2>${mini ? nothing : tabs()}${status6(g)}</header>${board6(g, ui, act, mini)}</section>` : g.c5 && (mini || ui.tab === 'cop') ? html`<section class="card sys tall"><header>${icon('rep')}<h2>${mini ? 'Les copies' : 'Le système'}</h2>${mini ? nothing : tabs()}${status5(g)}</header>${board5(g, ui, act, mini)}</section>` : g.c4 && (mini || ui.tab === 'app') ? html`<section class="card sys tall"><header>${icon('rep')}<h2>${mini ? 'L’appli' : 'Le système'}</h2>${mini ? nothing : tabs()}${status4(g)}</header>${board4(g, ui, act, mini)}</section>` : g.c3 && (mini || ui.tab === 'don') ? html`<section class="card sys"><header>${icon('rep')}<h2>${mini ? 'Les données' : 'Le système'}</h2>${mini ? nothing : tabs()}${status3(g)}</header>${board3(g, ui, act, mini)}</section>` : g.c2 && (mini || ui.tab === 'liv') ? html`<section class="card sys"><header>${icon('rep')}<h2>${mini ? 'La livraison' : 'Le système'}</h2>${mini ? nothing : tabs()}${status2(g)}</header>${board2(g, ui, act, mini)}</section>` : system1(mini));
const system1 = mini => html`<section class="card sys"><header>${icon('rep')}<h2>Le système</h2>${g.c2 && !mini ? tabs() : nothing}${status(g, ui, act)}${g.orch ? html`<button class="btn alt sm mgr ${ui.sel === 'orch' ? 'on' : ''}" title="Orchestrateur" aria-label="Orchestrateur" @click=${() => (mini ? act.open : act.select)('orch')}>${icon('orch')}Orchestrateur</button>` : nothing}</header>${board(g, ui, act, mini)}</section>`;
const V = {
  tableau: () => (g.c2 ? (g.has.site ? [html`${system(true)}<div class="trio ${g.c4 ? 'duo' : ''}">${g.c10 ? trust() : g.c9 ? hosts9() : g.c8 ? direct() : g.c7 ? calc() : g.c6 ? team() : g.c5 ? lives() : g.c4 ? waves() : html`${g.c3 ? card('db', 'Où sont tes données', nothing, html`<div class="list">${places3(g)}</div>`, 'req') : orders(true)}${riders(true)}`}${card('chart', 'Finances', nothing, chart(g, ui, change))}</div>`, html`${goal()}${alerts()}${toBuy()}`] : [html`${orders()}${riders()}`, html`${goal()}${toBuy()}`]) : started() ? [html`${system(true)}<div class="trio">${requests(true)}${fleet(true)}${card('chart', 'Finances', nothing, chart(g, ui, change))}</div>`, html`${goal()}${alerts()}${toBuy()}`] : [html`${requests()}${fleet()}`, html`${goal()}${toBuy()}`]),
  systeme: () => { const it = sysItems(), p = ui.panel?.startsWith('x-') ? panel2(g, ui, act) : ui.panel?.startsWith('y-') ? panel3(g, ui, act) : ui.panel?.startsWith('z-') ? panel4(g, ui, act) : ui.panel?.startsWith('w-') ? panel5(g, ui, act) : ui.panel?.startsWith('v-') ? panel6(g, ui, act) : ui.panel?.startsWith('u-') ? panel7(g, ui, act) : ui.panel?.startsWith('t-') ? panel8(g, ui, act) : ui.panel?.startsWith('r-') ? panel9(g, ui, act) : ui.panel?.startsWith('q-') ? panel10(g, ui, act) : panel(g, ui, act); return [html`${system()}${g.c10 && ui.tab === 'hop' ? trust() : g.c9 && ui.tab === 'mac' ? hosts9(true) : g.c8 && ui.tab === 'dir' ? direct(true) : g.c7 && ui.tab === 'cal' ? calc(true) : g.c6 && ui.tab === 'equ' ? team(true) : g.c5 && ui.tab === 'cop' ? lives(true) : g.c4 && ui.tab === 'app' ? waves(true) : nothing}${it.length ? html`<div class="strip">${it.map(offer)}</div>` : nothing}`, html`${goal()}${p === nothing ? html`${alerts()}${card('book', 'Journal', nothing, html`<div class="in log">${g.log.length ? g.log.slice(0, 7).map(l => html`<div><b>${clock(l[0])}</b>${l[1]}</div>`) : html`<p>Rien à signaler.</p>`}</div>`)}` : p}`]; },
  flotte: () => { const x = sale('engine'), s = Math.round(E.rideTime(g)); return [html`${started() ? company(g, ui, change, img, buyOne) : nothing}${g.c2 ? riders(!!g.c4) : nothing}${fleet(!!g.c4)}`, html`${goal()}${g.c4 ? nothing : card('gear', 'Moteurs', nothing, html`<div class="in eng"><img src=${img('engine')} alt=""><b>${s} secondes par course</b><p>${E.ITEMS.engine.max(g) ? 'Tes taxis ne peuvent pas aller plus vite.' : `Au niveau suivant : ${(11.5 * 0.88 ** (g.engine + 1)).toFixed(1).replace('.', ',')} secondes.`}</p>${bar(g.engine / E.MAX_ENGINE)}<button class="btn" ?disabled=${!x.ok} @click=${() => buy('engine')}>${x.lock ? 'Pas encore disponible' : E.ITEMS.engine.max(g) ? 'Maximum' : `Améliorer pour ${x.p}`}</button></div>`)}`]; },
  ameliorations: () => { const l = chaps().reverse(); return [html`${l.map(ch => html`${l.length > 1 ? html`<h2 class="sec">Chapitre ${ch} <small>${CHAPTERS[ch - 1]}</small></h2>` : nothing}<div class="shop">${SHOP.filter(i => i.ch === ch).map(tile)}${ch === l[0] ? LATER.map(tile) : nothing}</div>`)}`, html`${goal()}${alerts()}`]; },
  finances: () => [money(), html`${goal()}${g.c5 ? card('db', 'Tes centres de données', nothing, html`<div class="in"><p>${rich('Tu paies chaque centre à la minute. Trois copies coûtent trois fois plus cher qu’une seule : c’est le prix de la sécurité.')}</p></div>`) : nothing}${g.c4 ? card(g.c4.own ? 'plug' : 'cloud', g.c4.own ? 'L’électricité de ta salle' : 'Les VM de ton appli', nothing, html`<div class="in"><p>${rich(g.c4.own ? 'Plus de location : tu paies les watts. Un serveur éteint ne coûte presque rien.' : 'Une VM coûte le même prix, qu’elle travaille ou qu’elle dorme.')}</p></div>`) : nothing}${g.c3 ? card('db', 'Tes bases de données', nothing, html`<div class="in"><p>${rich('Tu paies chaque machine de tes bases à la minute. Le stockage objet se paie surtout à la place occupée.')}</p></div>`) : nothing}${g.has.site ? card('paas', 'La facture de la plateforme', nothing, html`<div class="in"><p>${rich('Tu paies chaque copie de tes programmes à la minute, et chaque appel de ta fonction serverless. Pas de machine à louer : elle est comprise.')}</p></div>`) : nothing}${g.has.cloud ? card('cloud', g.c2 ? 'Tes VM : trois postes' : 'Une facture en trois postes', nothing, html`<div class="in"><p>${rich('Tu paies au fournisseur tes VM à la minute, la place prise par tes images de VM, et le trafic sortant : ce que tes machines envoient vers internet.')}</p></div>`) : nothing}`],
  carnet: () => [pageNotes()],
};

/* ---------- Améliorations ---------- */
const owned = k => (k === 'orch' ? E.manages(g) : g.has[k]);
const stateOf = i => (!E.ITEMS[i.k] ? 'lock' : owned(i.k) ? 'own' : E.opened(g, i.k) ? 'ok' : 'lock');
function tile(i) {
  const s = stateOf(i), later = !E.ITEMS[i.k], x = later ? { n: i.n } : sale(i.k), note = NOTES.find(n => (n.k || n.i) === i.k && notes().includes(n));
  return html`<section class="card tile t-${s}"><div class="pic"><img src=${img(i.k)} alt=""></div><h2>${x.n}</h2><p>${rich(i.d)}</p>
    ${s === 'own' ? html`<div class="own"><span>${icon('check')}Installé</span>${note ? html`<a href="#carnet/${note.id}">Relire</a>` : nothing}</div>` : s === 'lock' ? html`<div class="soon">${icon('lock')}${later ? `Chapitre ${i.ch}` : 'Plus tard'}</div>` : html`<button class="btn" ?disabled=${!x.ok} @click=${() => buy(i.k)}>${x.p}</button>`}</section>`;
}

/* ---------- Carnet ---------- */
const table = tb => html`<div class="tbl"><table><thead><tr>${tb[0].map(c => html`<th>${c}</th>`)}</tr></thead><tbody>${tb.slice(1).map(r => html`<tr>${r.map((c, i) => (i ? html`<td>${c}</td>` : html`<th scope="row">${c}</th>`))}</tr>`)}</tbody></table></div>`;
const known = x => x.k.some(k => g.seen[k]);
const reached = p => [10, 9, 8, 7, 6, 5, 4, 3, 2].find(n => p['c' + n]) || 1, chaps = () => Array.from({ length: reached(g) }, (_, i) => i + 1);
const fil = ch => { const L = STORY.filter(x => x.ch === ch), done = L.filter(known).length; return html`<h3>Chapitre ${ch} : ${ch > 6 && ch < 10 ? CHAPTERS[ch - 1] : CHAPTERS[ch - 1].toLowerCase()}</h3>
  <ol class="fil">${L.map((x, i) => i < done ? html`<li class="ok"><span>${x.pb}</span><a href="#carnet/${x.n}">${x.so}</a></li>` : i === done && started() ? html`<li><span>${x.pb}</span><em>C’est ce que tu es en train de régler</em></li>` : html`<li class="no"><span>À découvrir en jouant</span></li>`)}</ol>`; };
const story = () => html`<h1>Le fil de l’histoire</h1><p class="lead">À chaque étape, un problème. Chaque concept du cours est la réponse à ce problème.</p>${chaps().reverse().map(fil)}
  ${notes().length ? html`<div class="btns">${chaps().filter(ch => notes().some(n => n.ch === ch)).map(ch => html`<button class="buy" @click=${change(() => startQuiz(ch))}>Me tester sur le chapitre ${ch}</button>`)}</div>` : nothing}`;
const revision = () => html`<h1>Fiche de révision</h1><p class="lead">Le cours entier, en trois morceaux.</p>
  <h3>Les compromis du cours</h3>${table(COMPROMIS)}<h3>Des idées qui reviennent</h3>${table(IDEES)}
  <h3>16 questions d’entraînement</h3><p>Réponds d’abord à voix haute, puis ouvre la question pour comparer.</p><ul class="exam">${EXAMEN.map(([q, a, n]) => html`<li><details><summary>${q}</summary><p>${rich(a)}</p><a href="#carnet/${n}">Relire la page</a></details></li>`)}</ul>
  <div class="btns"><button class="buy" @click=${change(() => startQuiz(0))}>20 questions au hasard, sur tout le cours</button></div>`;
const EXTRA = { revision: ['Fiche de révision', revision], fil: ['Le fil de l’histoire', story], lexique: ['Lexique', () => html`<h1>Lexique</h1><p class="lead">Tous les mots techniques du jeu, en version simple.</p><dl class="lex">${glossary()}</dl>`] };
function pageNotes() {
  const open = notes(), x = (ui.note !== 'revision' || g.c10) && EXTRA[ui.note] || (!open.some(n => n.id === ui.note) && EXTRA.fil), n = open.find(n => n.id === ui.note), q = ui.quiz, on = k => (!q && (x ? (x === EXTRA[ui.note] ? ui.note : 'fil') === k : n?.id === k) ? 'on' : ''), bk = ui.bk || n?.ch || chaps().at(-1);
  return html`<div class="book"><nav class="card" aria-label="Pages du carnet">${Object.entries(EXTRA).filter(([k]) => k !== 'revision' || g.c10).map(([k, [t]]) => html`<a href="#carnet/${k}" class=${on(k)}>${t}</a>`)}
    ${chaps().map(ch => { const l = NOTES.filter(n => n.ch === ch); return html`<button class="ctl" aria-expanded=${bk === ch} @click=${change(() => (ui.bk = bk === ch ? -1 : ch))}><b>Chapitre ${ch}</b><small>${l.filter(n => open.includes(n)).length} sur ${l.length}</small>${icon(bk === ch ? 'up' : 'down')}</button>
      ${bk === ch ? l.map(y => open.includes(y) ? html`<a href="#carnet/${y.id}" class=${on(y.id)}>${y.t}</a>` : html`<span>À découvrir en jouant</span>`) : nothing}`; })}
    ${chaps().length < 10 ? html`<p>${chaps().length < 9 ? `Chapitres ${chaps().length + 1} à 10` : 'Chapitre 10'} : plus loin dans le jeu.</p>` : nothing}</nav>
  <article class="card page">${q ? quiz(q) : x ? x[1]() : note(n, open.filter(y => y.ch === n.ch))}</article></div>`;
}
function note(n, open) {
  const R = reader();
  return html`<img src=${img(n.i)} alt=""><h1>${n.t}</h1><p class="lead">${R(n.br)}</p><h3>Ce que tu as vécu</h3><p>${R(n.lived)}</p><h3>Comment ça marche</h3>${n.p.map(t => html`<p>${R(t)}</p>`)}${schema(n.s)}
    ${n.l || n.tb || n.code || n.p2 ? html`<h3>À retenir pour le cours</h3>` : nothing}${n.l ? html`<dl>${n.l.map(([a, b]) => html`<div><dt>${a}</dt><dd>${R(b)}</dd></div>`)}</dl>` : nothing}${n.code ? html`<dl class="code">${n.code.map(([a, b]) => html`<div><dt>${a}</dt><dd>${R(b)}</dd></div>`)}</dl>` : nothing}${n.tb ? table(n.tb) : nothing}${(n.p2 || []).map(t => html`<p>${R(t)}</p>`)}
    <div class="lesson"><b>${n.q[0]}</b>${ui.show ? html`<p>${rich(n.q[1])}</p>` : html`<button @click=${change(() => (ui.show = true))}>Voir la réponse</button>`}</div>
    <div class="btns"><button class="buy" @click=${change(() => startQuiz(n.ch))}>Me tester sur ${open.length > 1 ? `ces ${open.length} notions` : 'cette notion'}</button>${snaps[n.step] ? html`<button class="buy alt" @click=${change(() => replay(n.step))}>Rejouer ce moment</button>` : nothing}</div>`;
}
function startQuiz(ch) { const l = notes().filter(n => !ch || n.ch === ch).map(n => n.id); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (!ch) l.length = Math.min(20, l.length); ui.quiz = { ch, l, i: 0, show: false, ok: 0, bad: [] }; }
function quiz(q) {
  if (q.i >= q.l.length) return html`<h1>${q.ok} sur ${q.l.length}</h1>${q.bad.length ? html`<h3>À relire</h3><ul>${q.bad.map(id => html`<li><a href="#carnet/${id}" @click=${change(() => (ui.quiz = null))}>${NOTES.find(n => n.id === id).t}</a></li>`)}</ul>` : html`<p>Tu connais tout ce que tu as découvert jusqu’ici.</p>`}<div class="btns"><button class="buy" @click=${change(() => startQuiz(q.ch))}>Recommencer</button><button class="buy alt" @click=${change(() => (ui.quiz = null))}>Revenir au carnet</button></div>`;
  const n = NOTES.find(n => n.id === q.l[q.i]), next = ok => change(() => { ok ? q.ok++ : q.bad.push(n.id); q.i++; q.show = false; });
  return html`<div>Question ${q.i + 1} sur ${q.l.length}</div><h1 class="ask">${n.q[0]}</h1>${q.show ? html`<div class="lesson"><p>${rich(n.q[1])}</p></div><div class="btns"><button class="buy" @click=${next(true)}>Je savais</button><button class="buy alt" @click=${next(false)}>À revoir</button></div>` : html`<div class="btns"><button class="buy" @click=${change(() => (q.show = true))}>Voir la réponse</button></div>`}`;
}

/* ---------- Finances ---------- */
// Les lignes de la compagnie d'abord. Ce qui pèse moins de 1 % est regroupé, pour garder une page lisible.
function money2(all, L) { const T = Math.max(...[...L, ...all].map(r => Math.abs(r[1])), 1) / 100, big = all.filter(r => Math.abs(r[1]) >= T), low = L.length > 2 ? all.filter(r => Math.abs(r[1]) < T) : [], sum = p => low.filter(p).reduce((a, r) => a + r[1], 0), P = sum(r => r[1] > 0), M = sum(r => r[1] < 0); return [...L, ...(L.length > 2 ? big : all), ...(P ? [['Petites recettes', P, 'g']] : []), ...(M ? [['Petites dépenses', M]] : [])]; }
function money() {
  const f = k => (g.fin[k] || 0) * 2, all = [['Courses de taxi', f('in'), 'g'], ...(g.c10 ? [['Réponses à l’hôpital', f('hop'), 'g'], ['Machine de l’hôpital', -f('hot10')], ['Dossiers volés', -f('vol')]] : []), ...(g.c9 ? [['VM louées aux villes', f('loc'), 'g'], ['Tes deux machines', -f('hot9')], ['Clients coupés', -f('rmb')]] : []), ...(g.c8 ? [['Réponses rapides et direct', f('dir'), 'g'], ['Machines du chapitre 8', -f('spk')]] : []), ...(g.c7 ? [['Rapports pour la mairie', f('rap'), 'g'], ['Machines de calcul', -f('cal')]] : []), ...(g.c6 ? [['Demandes de l’équipe', f('equ'), 'g'], ['Chefs et tableau', -f('zkp')]] : []), ...(g.c5 ? [['Réservations, paniers', f('rsv'), 'g'], ['Centres de données', -f('ctr')]] : []), ...(g.c4 ? [['Commandes de l’appli', f('app'), 'g'], ['VM de l’appli', -f('vms')], ['Électricité de la salle', -f('watt')]] : []), ...(g.c3 ? [['Commissions des villes', f('com'), 'g'], ['Bases de données', -f('base')]] : []), ...(g.c2 ? [['Repas livrés', f('liv'), 'g'], ['Plateforme (PaaS)', -f('paas')], ['Appels de la fonction', -f('fn')], ['Remboursements', -f('rem')]] : []), ['Électricité de ton serveur', -f('elec')], ['Location des VM', -f('srv')], [g.c3 ? 'Stockage des fichiers' : 'Stockage des images', -f('sto')], ['Réseau sortant', -f('net')]].filter(r => r[1] || r[2]), rows = money2(all, E.lines(g).reverse().map(l => [`${E.count(g, l)} ${(E.count(g, l) > 1 ? l.s : l.n).toLowerCase()}`, f('l' + l.ch), 'g'])), top = Math.max(1, ...rows.map(r => Math.abs(r[1]))), [a, b] = E.flows(g), sum = a - b;
  return html`${card('chart', 'Recettes et dépenses', nothing, html`${chart(g, ui, change, true)}`, 'fin')}
    ${card('money', html`${sum >= 0 ? 'Tu gagnes' : 'Tu perds'} ${eur(Math.abs(sum))} par minute`, nothing, html`<div class="in"><div class="bars">${rows.map(([n, v, c]) => html`<div><span>${n}</span><div><i class=${c || ''} style="width:${Math.abs(v) / top * 100}%"></i></div><b>${v < 0 && Math.round(v) ? '−' : ''}${eur(Math.abs(Math.round(v)))}</b></div>`)}</div>${figures(g)}</div>`)}`;
}

/* ---------- fenêtres ---------- */
const closeCard = go => change(() => { g.cards.shift(); if (go) location.hash = go; save(); });
const fresh = change(() => { g = E.newGame(); main = null; snaps = {}; write(SNAP, snaps); save(); ui.ask = false; ui.speed = 1; ui.tab = home(); location.hash = 'tableau'; });
// Commencer un chapitre avec l'entreprise toute prête.
const startAt = n => change(() => { main = null; g = structuredClone({ 2: DEPART2, 3: DEPART3, 4: DEPART4, 5: DEPART5, 6: DEPART6, 7: DEPART7, 8: DEPART8, 9: DEPART9, 10: DEPART10 }[n]); g.seed = (Math.random() * 1e9) | 0; snaps = {}; write(SNAP, snaps); E.launch(g); E[`start${n}`](g); save(); ui.save = null; ui.ask = false; ui.speed = 1; ui.tab = home(); location.hash = 'tableau'; });
function restart() {
  const p = main || g, n = reached(p);
  return html`<h1>Recommencer ?</h1><p>Ta partie actuelle sera effacée (jour ${E.day(p)}, ${eur(p.money)}, chapitre ${E.part(p.step).n}). Télécharge-la d’abord si tu veux pouvoir y revenir.</p>${n > 1 ? html`<p>Si tu recommences seulement le chapitre ${n}, tu repars avec une entreprise toute prête, et le carnet des chapitres d’avant reste rempli.</p>` : nothing}
    <div class="btns col">${n > 1 ? html`<button class="buy" @click=${startAt(n)}>Recommencer le chapitre ${n}</button>` : nothing}<button class="buy ${n > 1 ? 'alt' : ''}" @click=${fresh}>Recommencer tout le jeu</button><button class="buy alt" @click=${download}>Télécharger ma partie</button></div><div class="btns end"><span></span><button class="buy alt" @click=${change(() => (ui.ask = false))}>Annuler</button></div>`;
}
function saves() {
  const v = ui.save, close = change(() => (ui.save = null)), p = main || g;
  if (v.v === 'ok') return html`<h1>Charger cette partie ?</h1><p>Jour ${E.day(v.f.partie)}, ${eur(v.f.partie.money)} en caisse, chapitre ${E.part(v.f.partie.step).n}${v.f.date ? `, enregistrée le ${new Date(v.f.date).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' })}` : ''}.</p><p>Elle remplacera ta partie actuelle (jour ${E.day(p)}, ${eur(p.money)}).</p>
    <div class="btns"><button class="buy" @click=${change(() => { main = null; g = v.f.partie; snaps = v.f.etapes; write(SNAP, snaps); save(); ui.save = null; ui.speed = 1; ui.tab = home(); location.hash = 'tableau'; })}>Charger</button><button class="buy alt" @click=${change(() => (ui.save = { v: 'menu' }))}>Annuler</button></div>`;
  if (v.v === 'ch') return html`<h1>Aller au chapitre ${v.n} ?</h1><p>Tu commenceras avec une entreprise déjà prête, comme à la fin du chapitre ${v.n - 1}. Son carnet sera rempli.</p><p>Elle remplacera ta partie actuelle (jour ${E.day(p)}, ${eur(p.money)}). Télécharge-la d’abord si tu veux pouvoir y revenir.</p>
    <div class="btns"><button class="buy" @click=${startAt(v.n)}>Commencer le chapitre ${v.n}</button><button class="buy alt" @click=${download}>Télécharger ma partie</button><button class="buy alt" @click=${change(() => (ui.save = { v: 'menu' }))}>Annuler</button></div>`;
  return html`<h1>Sauvegarde</h1><p>${stored ? 'Ta partie s’enregistre toute seule dans ce navigateur. Quand tu rouvres le jeu, tu reprends où tu en étais.' : 'Ce navigateur refuse d’enregistrer ta partie. Télécharge-la avant de fermer la page.'}</p>
    <p>Pour la garder en sécurité, ou la continuer sur un autre ordinateur, télécharge-la dans un fichier.</p>${v.v === 'bad' ? html`<div class="lesson warn"><b>Ce fichier n’a pas pu être chargé</b><p>Ce n’est pas une sauvegarde de Taxi Tycoon, ou il est abîmé. Ta partie actuelle n’a pas changé.</p></div>` : nothing}
    <div class="btns col"><button class="buy" @click=${download}>Télécharger ma partie</button><label class="buy alt">Charger un fichier<input type="file" accept=".json,application/json" @change=${async e => { const f = e.target.files[0]; if (!f) return; const t = check(await f.text()); e.target.value = ''; ui.save = t ? { v: 'ok', f: t } : { v: 'bad' }; dirty = true; }}></label></div>
    <div class="btns end"><span>${[2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => !p['c' + n]).map(n => html`<button class="lnk" @click=${change(() => (ui.save = { v: 'ch', n }))}>Aller au chapitre ${n}</button>`)}</span><button class="buy alt" @click=${close}>Fermer</button></div>`;
}
function modal() {
  if (ui.save) return dialog(saves());
  if (ui.ask) return dialog(restart());
  if (g.cards.length) { const c = CARDS[g.cards[0]]; if (!c) { g.cards.shift(); return nothing; } const go = c.go && ui.page !== c.go && !(g.c2 && ui.page === 'tableau') ? c.go : null; const R = reader(); return dialog(html`<img src=${img(c.i)} alt=""><h1>${c.t}</h1>${(c.p || []).map(p => html`<p>${R(p)}</p>`)}${[['Ce qui a changé', E.problemCard(g, g.cards[0]) && E.cause(g), 'chg'], ['Le problème', c.pb, 'pb'], [g.cards[0].startsWith('crash') || c.bad ? 'Que faire' : 'La solution', c.so, 'so'], ['Ce que ça change', c.ga, 'ga']].filter(x => x[1]).map(([t, x, k]) => html`<div class="pt ${k}"><b>${t}</b><p>${R(x)}</p></div>`)}${E.problemCard(g, g.cards[0]) && E.lostNow(g) ? html`<p class="loss">${slowText(g, E.line(g.ch))} : −${eur(E.lostNow(g))}/min</p>` : g.emp?.back?.c === g.cards[0] ? html`<p class="gain">Ta compagnie repart à pleine vitesse : +${eur(g.emp.back.v)}/min</p>` : nothing}${schema(c.s, c.on)}<div class="btns"><button class="buy" @click=${closeCard(go)}>${go ? 'Voir le système' : c.b || 'Compris'}</button>${c.c ? html`<a class="buy alt" href="#carnet/${c.c[0]}" @click=${closeCard()}>En savoir plus</a>` : nothing}</div>`, c.bad); }
  if (ui.order) return atelier();
  if (ui.wiz) { const w = ui.wiz, close = change(() => (ui.wiz = null)), done = change(() => { if (w.re) { E.setRule(g, w.r); ui.wiz = null; save(); return; } if (E.buy(g, w.k)) { if (w.k === 'auto') E.setRule(g, w.r); ui.wiz = null; save(); } }); return dialog(html`<div class="wiz">${({ api: rest, bus: asks, auto: regle, tous: points, quorum: voix, pret: drapeau, kmeans: stations, rang: points8, precopie: tours9, oignon: oignon10 }[w.k] || qcm)(w, done, close, change)}</div>`); }
  return nothing;
}
const dialog = (body, bad) => html`<div class="veil"><div class="dlg ${bad ? 'bad' : ''}" role="dialog" aria-modal="true">${body}</div></div>`;
function atelier() {
  const o = ui.order, mv = (i, d) => change(() => { [o[i], o[i + d]] = [o[i + d], o[i]]; ui.built = null; }), b = ui.built;
  return dialog(html`<h1>Atelier Docker</h1><p>${rich('Voici la recette du paquet « Paiements », appelée Dockerfile. Mets les étapes dans le bon ordre, de la première à la dernière.')}</p><p>Quand une étape change, toutes celles d’après sont refaites. Place donc tard ce qui change souvent.</p>
    <ol class="lay">${o.map((k, i) => html`<li><div><code>${DOCKER[k]}</code><small>${DOCKER_HINT[k]}</small></div><button aria-label="Monter la ligne ${k}" ?disabled=${!i || b?.ok} @click=${mv(i, -1)}>${icon('up')}</button><button aria-label="Descendre la ligne ${k}" ?disabled=${i === o.length - 1 || b?.ok} @click=${mv(i, 1)}>${icon('down')}</button></li>`)}</ol>
    ${b ? html`<div class="lesson ${b.ok ? 'good' : ''}"><b>${b.ok ? 'Image prête' : b.slow ? 'Ça marche, mais c’est lent' : 'Ça ne se construit pas'}</b><p>${b.why}</p></div>` : nothing}
    <div class="btns">${b?.ok ? html`<button class="buy" @click=${change(() => { E.shipImage(g, o); ui.order = null; save(); })}>Livrer la nouvelle version</button>` : html`<button class="buy" @click=${change(() => (ui.built = E.checkDockerfile(o)))}>docker build</button><button class="buy alt" @click=${change(() => (ui.order = null))}>Plus tard</button>`}</div>`);
}

/* ---------- rejouer un moment ---------- */
function replay(id) { if (!snaps[id]) return; main ??= g; g = E.repair(structuredClone(snaps[id])); g.cards = []; ui.speed = 1; ui.tab = home(); location.hash = started() && !(g.c2 && !g.has.site) ? 'systeme' : 'tableau'; }
function stopReplay() { if (main) { g = main; main = null; location.hash = 'carnet'; } }

/* ---------- boucle ---------- */
const root = document.querySelector('#ui');
function view() {
  const [m, a] = V[ui.page]();
  render(html`<div class="app">${top()}${side()}<main class="main p-${ui.page} ${a ? '' : 'solo'} ${started() ? 'live' : ''}"><div class="pg">${m}</div>${a ? html`<aside class="aside">${a}</aside>` : nothing}</main></div>${modal()}${bubble(ui.word, change(() => (ui.word = null)))}`, root);
  const b = root.querySelector('.board'); if (b && (Math.abs(b.clientWidth - ui.box[0]) > 1 || Math.abs(b.clientHeight - ui.box[1]) > 1)) { ui.box = [b.clientWidth, b.clientHeight]; dirty = true; }
}
let last = 0, acc = 0, lastView = 0, lastSave = 0, modalOpen = false;
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (ms - last) / 1000 || 0); last = ms;
  if (!blocked() && ui.speed) { acc += dt * ui.speed; while (acc >= 0.05 && !g.cards.length) { E.tick(g, 0.05); acc -= 0.05; } if (g.cards.length) { acc = 0; dirty = true; }
    if (g.newStep) { g.newStep = 0; if (!main) { const c = structuredClone(g); c.cards = []; snaps[step()] = c; write(SNAP, snaps); } save(); dirty = true; } }
  if (dirty || ms - lastView > 110) { dirty = false; lastView = ms; view(); const o = !!document.querySelector('.dlg'); if (o && !modalOpen) document.querySelector(ui.ask ? '.dlg .end .buy' : '.dlg .buy')?.focus({ preventScroll: true }); modalOpen = o; }
  if (ms - lastSave > 5000) { lastSave = ms; save(); }
  frameFlow(g); frame2(g); frame3(g); frame4(g); frame5(g); frame6(g); frame7(g); frame8(g); frame9(g); frame10(g);
}
addEventListener('hashchange', route); addEventListener('resize', () => (dirty = true)); addEventListener('pagehide', save);
addEventListener('keydown', e => { if (e.key === 'Escape' && ui.word) change(() => (ui.word = null))(); else if (e.key === 'Escape' && ui.ask) change(() => (ui.ask = false))(); else if (e.key === 'Escape' && ui.save) change(() => (ui.save = null))(); else if (e.key === 'Escape' && !fenetre()) change(() => (ui.armed = ui.sel = ui.panel = null))(); });
route(); requestAnimationFrame(frame);
if (location.search.includes('test')) window.jeu = { E, ui, get g() { return g; }, set g(v) { g = v; ui.tab = home(); dirty = true; } };
