// Les fiches du grand calcul, et l'atelier du plan : placer trois stations à la main.
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { LEFT, lines7, plan } from './flow7.js';
import { eur } from './format.js';
import { rich } from './mots.js';
import { head, lesson, stats } from './panels.js';

const num = x => String(Math.round(x * 10) / 10).replace('.', ',');
const T = {
  fic: (g, a) => html`${head('Le fichier', a)}${stats([E.pieces(g), E.pieces(g) > 1 && g.has.couper ? 'morceaux' : 'seul bloc'])}${lesson(g.has.couper ? 'Chacun lit son morceau' : 'Une ligne par course', g.has.couper ? 'Le fichier est coupé en morceaux, rangés sur les disques des lecteurs. Chaque lecteur lit ce qu’il a chez lui, sans faire voyager tout le fichier.' : 'Quartier, heure, attente, trajet du taxi : 40 millions de courses. Un seul ordinateur ne peut pas tout garder en mémoire.')}`,
  ech: (g, a) => html`${head('Échange', a)}${stats([g.c7.nodes.ech.q.length, 'ronds en attente'])}${lesson('Il trie par quartier', 'Tous les ronds d’une même couleur vont chez le même compteur. C’est l’étape shuffle. Elle passe par le réseau : c’est souvent la plus lente.')}`,
  rap: (g, a) => {
    const c = g.c7, r = c.rap, L = lines7(g), wrong = r?.q === 'moy' && !r.ok;
    return html`${head('Rapport', a)}${stats([c.ok, c.ok > 1 ? 'acceptés' : 'accepté'], [c.bad, c.bad > 1 ? 'refusés' : 'refusé'])}${LEFT[r?.q] ? html`<h3>${LEFT[r.q]}</h3>` : nothing}${L.length ? html`<div class="whr">${L.map(([, n, v, s], k) => html`<div class=${s}><b>${n}</b><span>${v}${wrong && s ? ` au lieu de ${num(E.truth(g, k).a)}` : ''}</span></div>`)}</div>` : nothing}
      ${!r ? lesson('Pas encore de réponse', 'Le rapport part à la mairie quand tous les morceaux ont été lus et additionnés.') : r.q === 'par' ? lesson('Quatre réponses', 'Chaque lecteur n’a vu qu’un quart du fichier. Personne n’a encore réuni les quatre comptes.') : r.q === 'top' && !r.ok ? lesson('Une rue oubliée', `La rue de la Forge a ${E.TRUETOP[2][1]} 000 clients. Elle devrait être troisième.`) : wrong ? lesson('La mairie a vérifié', 'Elle a chronométré les attentes, et ne trouve pas pareil. Pourtant, chaque lecteur a bien calculé sa moyenne.') : ['km', 'dis'].includes(r.q) ? lesson(r.v > E.FAR ? 'Trop loin' : 'Bien placées', `En moyenne, un client marche ${r.v} mètres jusqu’à sa station. La mairie veut moins de ${E.FAR} mètres.`) : r.ok ? lesson('Rapport accepté', 'La mairie paie 4 800 € pour chaque rapport juste et à l’heure.') : lesson('Rapport refusé', 'Il est arrivé trop tard, ou il lui manquait un morceau.')}`;
  },
  mai: (g, a) => {
    const c = g.c7, tune = E.canTune7(g), on = c.rush?.on;
    const size = { 4: 'Si une machine tombe, un énorme morceau est à relire depuis le début.', 20: 'Une panne coûte peu, et on passe peu de temps à démarrer.', 200: 'Une panne ne coûte presque rien. Mais il faut démarrer 200 fois, une seconde à chaque fois.' }[c.size], sp = { non: 'Un seul lecteur très lent fait attendre tout le monde.', fin: 'Quand il ne reste plus rien à donner, les lecteurs libres refont les derniers morceaux.', tout: 'Chaque morceau est lu deux fois, même quand tout va bien.' }[c.spare];
    if (tune || on) return html`${head('Maître', a)}<h3>Nombre de morceaux</h3><div class="seg">${E.SIZES.map(x => html`<button class=${c.size === x ? 'on' : ''} aria-pressed=${c.size === x} ?disabled=${on} @click=${() => a.setSize(x)}>${x}</button>`)}</div><p class="fine2">${size}</p><h3>Copies de secours</h3><div class="seg">${E.SPARES.map(x => html`<button class=${c.spare === x ? 'on' : ''} aria-pressed=${c.spare === x} ?disabled=${on} @click=${() => a.setSpare(x)}>${{ non: 'Jamais', fin: 'À la fin', tout: 'Toujours' }[x]}</button>`)}</div><p class="fine2">${sp}</p>`;
    return html`${head('Maître', a)}${stats([c.again, c.again > 1 ? 'morceaux redonnés' : 'morceau redonné'], ...(g.has.secours ? [[c.saved, c.saved > 1 ? 'copies utiles' : 'copie utile']] : []))}${lesson('Il ne calcule rien', g.has.secours ? 'Il donne les morceaux, repère les machines qui se taisent, et fait refaire les derniers morceaux par ceux qui sont libres.' : 'Il donne les morceaux un par un. Si un lecteur se tait plus de trois secondes, son morceau est donné à un autre.')}`;
  },
};
const reader = (k, g, a) => { const c = g.c7, n = c.nodes[k], R = c.run[k]; if (!g.has.couper) return html`${head('Ton ordinateur', a)}${stats([Math.round(c.mem * 100) + ' %', 'de mémoire utilisée'])}${lesson('Il fait tout, tout seul', 'Il fait venir le fichier par le réseau et le garde en mémoire. Elle déborde bien avant la fin.')}`; return html`${head(E.WHO7[k], a)}${lesson(...(n.down > 0 ? ['En panne', c.nodes.mai ? 'Son travail en cours est perdu. Le maître va donner son morceau à un autre lecteur.' : 'Son morceau n’est pas lu, et personne ne le sait.'] : c.slow?.k === k && R ? ['Très lent', 'Il n’est pas en panne : son disque est fatigué, ou il fait autre chose en même temps. Le rapport attend son morceau.'] : R?.dup ? ['Une copie de secours', 'Il refait un morceau déjà confié à un autre. On garde le premier qui a fini.'] : ['Il lit', g.has.resumer ? 'Il lit son morceau ligne par ligne, additionne ce qu’il a vu, puis envoie un résumé par quartier. C’est l’étape map.' : g.has.grouper ? 'Pour chaque ligne lue, il envoie un rond de la couleur du quartier. C’est l’étape map.' : 'Il lit son morceau, puis envoie ses comptes. Il ne sait rien des autres morceaux.']))}<p class="fine2">Une machine coûte ${eur(12)} par minute.</p>`; };
const counter = (k, g, a) => html`${head(E.WHO7[k], a)}${lesson('Il additionne', E.question(g) === 'top' ? 'Pour classer les rues, il faut toutes les comparer au même endroit. Un seul compteur travaille, l’autre attend.' : 'Il reçoit tous les ronds de ses quartiers, et en fait un seul nombre par quartier. C’est l’étape reduce.')}<p class="fine2">Une machine coûte ${eur(12)} par minute.</p>`;
export function panel7(g, ui, a) {
  const k = ui.panel?.startsWith('u-') && ui.panel.slice(2); if (!k || !g.c7 || (!['fic', 'rap'].includes(k) && !g.c7.nodes[k])) return nothing;
  return html`<section class="card panel" aria-label="Détail">${T[k] ? T[k](g, a) : k[0] === 'm' ? reader(k, g, a) : counter(k, g, a)}</section>`;
}

/* ---------- atelier : le plan de la ville ---------- */
export function stations(w, done, close, change) {
  w.c ??= E.START.map(x => [...x]); w.n ??= 0; const R = E.round7(w.c), linked = w.v === 'lien', end = w.v === 'fin';
  const link = change(() => { w.v = E.same(R.c, w.c) ? 'fin' : 'lien'; w.n++; });
  return html`<div class="count">Atelier du plan${w.n ? `, tour ${w.n}` : ''}</div><h1>Où mettre les trois stations ?</h1><p>${rich(end ? 'Plus aucune station ne bouge : c’est fini. Tu viens de faire un k-means à la main.' : linked ? 'Chaque client a pris la couleur de sa station. Déplace maintenant chaque station au milieu de ses clients.' : w.n ? 'Les stations ont bougé. Certains clients en ont peut-être une plus proche.' : 'Chaque point est un client. Les trois stations sont posées au hasard. Relie d’abord chaque client à la station la plus proche.')}</p>
    ${plan(w.c, w.n ? (linked || end ? R.a : w.a) : null, { h: 230 })}<p class="far">${w.n ? `${Math.round(R.far / 10) * 10} mètres à pied en moyenne` : 'Distance encore inconnue'}</p>
    <div class="btns">${end ? html`<button class="buy" @click=${done}>Lancer sur tout le fichier</button>` : linked ? html`<button class="buy" @click=${change(() => { w.a = R.a; w.c = R.c; w.v = null; })}>Déplacer les stations</button>` : html`<button class="buy" @click=${link}>Relier les clients</button>`}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
