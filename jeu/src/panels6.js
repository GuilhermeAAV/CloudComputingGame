// Les fiches de l'équipe, et l'atelier de la note « prêt ».
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { notes6 } from './flow6.js';
import { eur } from './format.js';
import { icon } from './icons.js';
import { rich } from './mots.js';
import { head, lesson, stats } from './panels.js';

const T = {
  cli: (g, a) => html`${head('Clients', a)}${stats([Math.round(E.served6(g) * 100) + ' %', 'de demandes réussies'], [g.c6.att.length, g.c6.att.length > 1 ? 'attendent' : 'attend'])}${lesson('Ils parlent au chef', 'Chaque demande va au chef de l’équipe. Sans chef, elle attend neuf secondes, puis le client abandonne.')}`,
  cpt: (g, a) => html`${head('Comptes', a)}${stats([g.c6.cnt.melange || 0, 'fois mélangés'])}${lesson(g.has.verrou ? 'Un seul à la fois' : 'Un seul fichier pour tous', g.has.verrou ? 'Il faut tenir le verrou pour écrire ici. Le tableau dit à qui c’est le tour.' : 'Tous les ouvriers y écrivent quand ils veulent. Rien ne les empêche d’être deux.')}`,
  eq: (g, a) => html`${head('Équipe de nuit', a)}${stats([6, 'ouvriers'], [Object.keys(g.c6.want).filter(x => x[0] === 'e').length, 'veulent écrire'])}${lesson('Six machines de plus', 'Elles ne cherchent pas de cargos. Elles mettent les comptes à jour, chacune à son tour.')}`,
  zk: (g, a) => {
    const c = g.c6, b = c.b, n = b.dn.length, tune = E.canTune(g), on = c.rush?.on;
    const srv = { 1: 'La moindre panne arrête le tableau.', 3: 'Survit à une panne. Écrit vite.', 5: 'Survit à deux pannes. Écrit un peu moins vite.', 9: 'Survit à quatre pannes, mais chaque écriture attend cinq serveurs.' }[n], pat = { 1: 'Une machine un peu lente perd tout de suite sa note.', 4: 'Laisse passer un petit retard, mais pas une vraie panne.', 20: 'On est sûr qu’elle est en panne. Mais sa place reste bloquée longtemps.' }[c.pat];
    if (tune || on) return html`${head('Tableau', a)}<h3>Nombre de serveurs</h3><div class="seg">${E.SRV.map(x => html`<button class=${n === x ? 'on' : ''} aria-pressed=${n === x} ?disabled=${on} @click=${() => a.setSrv(x)}>${x}</button>`)}</div><p class="fine2">${srv}</p><h3>Effacer une note après…</h3><div class="seg">${E.PATIENCE.map(x => html`<button class=${c.pat === x ? 'on' : ''} aria-pressed=${c.pat === x} ?disabled=${on} @click=${() => a.setPat(x)}>${x} s</button>`)}</div><p class="fine2">${pat}</p><p class="fine2">Chaque serveur coûte ${eur(15)} par minute.</p>`;
    const up = E.boardUp(g), t = !up ? [b.el > 0 ? 'Le leader est tombé' : 'Il ne répond plus', b.el > 0 ? 'Les serveurs qui restent en choisissent un autre. C’est l’affaire d’une seconde.' : 'Sans tableau, un chef ne peut pas savoir s’il est le seul. Par prudence, il s’arrête.'] : n > 1 ? ['Plusieurs copies', 'Le carré jaune est son leader. Une écriture passe par lui, et attend la majorité.'] : !g.has.ephem ? ['Un tableau d’affichage', 'La première machine qui crée la note « chef » devient chef. Mais personne n’efface les notes des machines en panne.'] : !g.has.watch ? ['Des notes éphémères', 'Une machine qui se tait plus de quatre secondes perd ses notes.'] : ['Il prévient', 'Les machines posent des sonnettes sur les notes qui les intéressent. Le reste du temps, il est tranquille.'];
    return html`${head('Tableau', a)}${stats([E.alive6(g) + ' / ' + n, n > 1 ? 'serveurs en marche' : 'serveur en marche'], ...(n > 1 ? [[E.majority(n), 'pour décider']] : []))}<div class="whr">${notes6(g).map(([x, y, s]) => html`<div class=${s === 'bad' ? 'bad' : ''}><b>/${x}</b><span>${y}</span></div>`)}</div>${lesson(...t)}`;
  },
};
const chef = (k, g, a) => { const c = g.c6, n = c.nodes[k], me = c.me[k], two = E.leaders(g).length > 1; return html`${head(E.WHO[k], a)}${lesson(...(n.down > 0 ? ['En panne', c.b.chef === k ? 'Son nom est encore sur le tableau. Tant qu’il y est, personne ne peut prendre sa place.' : 'Il reviendra dans quelques secondes, et restera en réserve.'] : two ? ['Il se croit seul', 'Il n’entend plus l’autre chef, et pense qu’il est en panne. Il a tort.'] : me ? ['C’est le chef', g.has.membres ? 'Il lit la liste des présents sur le tableau, et donne chaque demande à l’un d’eux.' : 'Il donne les demandes aux trois ouvriers, chacun son tour, sans savoir s’ils répondent.'] : c.nodes.zk ? ['En réserve', 'Il surveille la note « chef ». Si elle disparaît, il essaie d’écrire son nom.'] : ['En réserve', 'Il écoute l’autre chef. S’il n’entend plus rien, il prend sa place.']))}<p class="fine2">Un chef coûte ${eur(20)} par minute.</p>`; };
const worker = (k, g, a) => { const c = g.c6, n = c.nodes[k], here = E.known6(g).includes(k); return html`${head(E.WHO[k], a)}${stats([n.q.length, n.q.length > 1 ? 'demandes chez lui' : 'demande chez lui'])}${lesson(...(n.down > 0 ? ['En panne', here ? 'Le chef le croit encore là, et continue de lui donner du travail.' : 'Sa note s’est effacée. Le chef ne lui donne plus rien.'] : c.wr.includes(k) ? ['Il attend les prix', 'La note « prêt » n’est pas là. Il sera prévenu quand elle reviendra.'] : c.want[k] && g.has.verrou ? ['Il veut écrire', c.b.lock.h?.w === k ? 'Il tient le verrou des comptes. Les autres attendent.' : 'Quelqu’un d’autre tient le verrou des comptes. Il attend son tour.'] : ['Un ouvrier', 'Il reçoit une demande du chef, cherche le meilleur taxi, et répond au client.']))}`; };
export function panel6(g, ui, a) {
  const k = ui.panel?.startsWith('v-') && ui.panel.slice(2); if (!k || !g.c6 || (!['cli', 'cpt'].includes(k) && !g.c6.nodes[k])) return nothing;
  return html`<section class="card panel" aria-label="Détail">${T[k] ? T[k](g, a) : k[0] === 'c' ? chef(k, g, a) : worker(k, g, a)}</section>`;
}

/* ---------- atelier : l'ordre des trois gestes ---------- */
export function drapeau(w, done, close, change) {
  const o = (w.o ??= ['PRIX', 'PRET', 'SUPPR']), b = w.res, mv = (i, d) => change(() => { [o[i], o[i + d]] = [o[i + d], o[i]]; w.res = null; });
  return html`<div class="count">Atelier du drapeau</div><h1>Dans quel ordre ?</h1><p>${rich('Un ouvrier a le droit de lire les prix seulement si la note « prêt » est sur le tableau. Range les trois gestes du chef, du premier au dernier.')}</p>
    <ol class="lay">${o.map((k, i) => html`<li><div><b>${E.READY[k]}</b></div><button aria-label="Monter : ${E.READY[k]}" ?disabled=${!i || b?.ok} @click=${mv(i, -1)}>${icon('up')}</button><button aria-label="Descendre : ${E.READY[k]}" ?disabled=${i === o.length - 1 || b?.ok} @click=${mv(i, 1)}>${icon('down')}</button></li>`)}</ol>
    ${b ? html`<div class="lesson ${b.ok ? 'good' : 'warn'}"><b>${b.ok ? 'C’est ça' : 'Pas encore'}</b><p>${rich(b.why)}</p></div>` : nothing}
    <div class="btns">${b?.ok ? html`<button class="buy" @click=${done}>Installer la note « prêt »</button>` : html`<button class="buy" @click=${change(() => (w.res = E.checkReady(o)))}>Essayer cet ordre</button>`}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
