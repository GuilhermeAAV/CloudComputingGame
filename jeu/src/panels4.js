// Les fiches de l'appli, et l'atelier de la règle.
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { curves, legend } from './flow4.js';
import { eur } from './format.js';
import { rich } from './mots.js';
import { act, head, lesson, stats } from './panels.js';

const pct = x => Math.round(x * 100) + ' %', isVM = k => /^v\d$/.test(k);
function vm(k, g, a) {
  const c = g.c4, n = c.nodes[k], bad = E.busy4(n), i = Number(k[1]) >> 1;
  return html`${head(`VM ${n.no}${n.n > 1 ? ', deux fois plus grosse' : ''}`, a)}${stats([n.up ? pct(n.ld || 0) : '0 %', 'occupée'], [n.q.length, n.q.length > 1 ? 'demandes ici' : 'demande ici'], c.own ? [i + 1, 'son serveur'] : [eur(E.priceVM(g, k)), 'par min'])}
    ${!n.up ? lesson('Elle démarre', 'Il faut lancer son [système|os], puis ton programme. En attendant, elle ne sert personne, et tu la paies déjà.')
      : n.out ? lesson('Elle finit son travail', 'Le répartiteur ne lui envoie plus personne. Quand ses dernières demandes sont servies, elle s’éteint.')
      : n.spot ? lesson('Une instance spot', 'Trois fois moins chère. Le fournisseur peut la reprendre à tout moment, et la règle en démarrera une autre.')
      : n.n > 1 ? lesson('Elle a grossi à chaud', 'Elle traite deux demandes en même temps. Elle ne peut pas aller plus loin : le serveur qui la porte n’a plus de place.')
      : bad ? lesson('Pourquoi elle sature', 'Les clients arrivent plus vite qu’elle ne les sert. Il faut plus de VM, ou une VM plus grosse.')
      : lesson('Une VM sans état', 'Elle ne garde rien : les données sont dans tes bases. Tu peux donc en ajouter ou en retirer sans rien perdre.')}
    ${E.canGrow4(g, k) ? act(true, 'Grossir', 'Deux fois plus de puissance, tout de suite', `${eur(45)}/min`, () => a.growVM(k), true) : nothing}
    ${E.canRemove(g) && !n.out ? act(true, 'Rendre cette VM', 'Ses demandes en cours seront coupées', '', () => { a.select(null); a.removeVM(k); }) : nothing}`;
}
function hand(g, a) { // ajouter et retirer à la main
  const n = E.vms(g).length; return g.has.auto ? nothing : html`<h3>VM louées</h3><div class="row"><span>${n} sur ${E.MAX_VM}<small>Six secondes pour démarrer</small></span><span class="cnt"><button aria-label="Rendre une VM" ?disabled=${!E.canRemove(g)} @click=${() => a.removeVM()}>−</button><b>${n}</b><button aria-label="Ajouter une VM" ?disabled=${!E.canAdd(g)} @click=${() => a.addVM()}>+</button></span></div>`;
}
const T = {
  vil: (g, a) => html`${head('Clients', a)}${stats([Math.round(E.demand4(g) * 60), 'demandes par min'], [pct(E.served(g)), 'servies'])}${lesson('Chaque rond est une demande', 'Tu gagnes 4,50 € par demande servie. Il y en a beaucoup vers midi et vers 20 h, et presque aucune la nuit.')}`,
  lb: (g, a) => html`${head('Répartiteur', a)}${stats([pct(E.served(g)), 'servies'], [g.c4.lost, 'perdues'])}${lesson('Vers la VM la plus libre', 'Si toutes les VM ont déjà quatre demandes en attente, il refuse la suivante. Le client s’en va.')}${hand(g, a)}`,
  cloud: (g, a) => html`${head('VM louées', a)}${stats([E.vms(g).length, 'VM'], [eur(E.vms(g).reduce((x, k) => x + E.priceVM(g, k), 0)), 'par min'])}${lesson('Payées à la minute', g.has.spot ? 'Les deux premières sont au prix normal, pour être sûr d’en garder. Les autres sont des instances spot.' : 'Une VM coûte 135 € par minute, qu’elle travaille ou qu’elle dorme.')}${hand(g, a)}`,
  cw: (g, a) => html`${head('Mesures', a)}${stats([pct(E.load4(g)), 'occupées en moyenne'], [E.up4(g).length, 'VM prêtes'])}${lesson('L’œil du système', `Ce service mesure tes VM en continu. Au-dessus de ${g.c4.rule.up} %, il déclenche une alarme. Chez Amazon, il s’appelle CloudWatch.`)}`,
  as(g, a) {
    const c = g.c4, r = c.rule, w = c.rush?.on; return html`${head('Règle', a)}${g.has.pred ? stats([E.want(g), 'VM prévues'], [E.vms(g).length, 'VM en ce moment']) : nothing}
      ${E.canReserve(g) ? html`<h3>VM de réserve</h3><div class="seg">${E.RESERVE.map(x => html`<button class=${c.res === x ? 'on' : ''} aria-pressed=${c.res === x} ?disabled=${w} @click=${() => a.setReserve(x)}>${x || 'Aucune'}</button>`)}</div><p class="fine2">${{ 0: 'Le moins de watts possible, mais rien en cas de surprise.', 3: 'Trois VM de plus que prévu, prêtes à servir.', 6: 'Presque toute la salle reste allumée, jour et nuit.' }[c.res] || 'Des VM allumées en plus de ce que dit la prévision.'}</p>` : nothing}
      <div class="whr"><div><b>Ajouter</b><span>à partir de ${r.up} %</span></div><div><b>Retirer</b><span>en dessous de ${r.down} %</span></div><div><b>Pause</b><span>${COOL[r.cool]}</span></div>${g.has.pred ? html`<div><b>Prévision</b><span>deux heures d’avance</span></div>` : nothing}${g.has.combo ? html`<div><b>En cas de foule</b><span>les VM doublent</span></div>` : nothing}</div>
      <button class="act" @click=${a.editRule}><span>Changer les seuils<small>Dans l’atelier</small></span></button>`;
  },
};
const rack = (i, g, a) => html`${head(`Serveur ${i + 1}`, a)}${stats([E.watts(g, i) + ' W', 'en ce moment'], [E.inRack(g, i).length + ' sur 2', 'places prises'])}
  ${!E.rackOn(g, i) ? lesson('Éteint', 'Aucune VM ici, donc aucun besoin de courant. Il se rallumera si la demande remonte.') : g.has.dvfs ? lesson('Il s’adapte', 'Ses processeurs ralentissent quand il y a peu de travail.') : lesson('Le prix de ne rien faire', 'Allumé et vide, il consomme déjà 110 watts. À fond, 205. Un serveur à moitié vide est donc un gâchis.')}
  ${stats([E.power4(g) + ' W', 'toute la salle'], [eur((g.fin.watt || 0) * 2), 'd’électricité par min'])}`;
export function panel4(g, ui, a) {
  const k = ui.panel?.startsWith('z-') && ui.panel.slice(2); if (!k || !g.c4) return nothing; let b = null;
  if (isVM(k)) { if (g.c4.nodes[k]) b = vm(k, g, a); } else if (/^h\d$/.test(k)) { if (g.c4.own) b = rack(Number(k[1]), g, a); } else if ((!['cw', 'as'].includes(k) || g.has.auto) && (k !== 'cloud' || !g.c4.own)) b = T[k]?.(g, a);
  return b ? html`<section class="card panel" aria-label="Détail">${b}</section>` : nothing;
}

/* ---------- atelier de la règle ---------- */
const COOL = { 0: 'aucune', 4: 'le temps de démarrer', 14: 'très longue' };
export const firstRule = () => ({ up: 98, down: 75, cool: 0 });
export function regle(w, done, close, change) {
  const r = w.r, x = w.res, row = (k, t, L, f) => html`<h3>${t}</h3><div class="seg">${L.map(v => html`<button class=${r[k] === v ? 'on' : ''} aria-pressed=${r[k] === v} @click=${change(() => { r[k] = v; w.res = null; })}>${f(v)}</button>`)}</div>`;
  return html`<div class="count">Atelier Auto Scaling</div><h1>Écris ta règle</h1>${x ? nothing : html`<p>${rich('« Occupée à 80 % » veut dire qu’une VM travaille 80 % du temps. Choisis trois réglages, puis essaie-les sur une journée entière.')}</p>`}
    ${row('up', 'Ajouter des VM quand elles sont occupées à plus de…', E.RULE.up, v => v + ' %')}${row('down', 'En retirer deux quand elles sont occupées à moins de…', E.RULE.down, v => v + ' %')}${row('cool', 'Pause après chaque décision', E.RULE.cool, v => ({ 0: 'Aucune', 4: 'Le temps de démarrer', 14: 'Très longue' }[v]))}
    ${x ? html`<div class="try"><div class="wi">${curves(x.dem, x.cap)}</div></div><div class="wt"><span style="left:0">0 h</span><span style="left:25%">6 h</span><span style="left:50%">12 h</span><span style="left:75%">18 h</span></div>${legend}
      <div class="big tri"><div><b>${x.lost.toFixed(1).replace('.', ',')} %</b>de clients perdus</div><div><b>${x.vms.toFixed(1).replace('.', ',')}</b>VM en moyenne</div><div><b>${x.flips}</b>changements d’avis</div></div><div class="lesson ${x.ok ? 'good' : 'warn'}"><b>${x.ok ? 'Bonne règle' : 'Pas encore'}</b><p>${rich(x.why)}</p></div>` : nothing}
    <div class="btns">${x?.ok ? html`<button class="buy" @click=${done}>${w.re ? 'Garder cette règle' : 'Installer la règle'}</button>` : html`<button class="buy" ?disabled=${!!x} @click=${change(() => (w.res = E.checkRule(r)))}>Essayer sur une journée</button>`}<button class="buy alt" @click=${close}>${w.re ? 'Annuler' : 'Plus tard'}</button></div>`;
}
