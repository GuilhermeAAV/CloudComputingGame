// Les fiches du chapitre 8, et l'atelier des points : faire tourner PageRank à la main.
import { html, nothing, svg } from 'lit-html';
import * as E from './engine.js';
import { eur } from './format.js';
import { rich } from './mots.js';
import { head, lesson, stats } from './panels.js';

const num = (x, d = 1) => x.toFixed(d).replace('.', ','), rent = html`<p class="fine2">Une machine coûte ${eur(12)} par minute.</p>`;
const table = l => html`<div class="whr">${l.map(([n, v, bad]) => html`<div class=${bad ? 'bad' : ''}><b>${n}</b><span>${v}</span></div>`)}</div>`;
const T = {
  dis: (g, a) => html`${head('Les disques', a)}${stats([E.MACH.filter(m => g.c8.run[m]?.ph === 'lit').length, 'machines en train de lire'])}${lesson(g.has.memoire ? 'On n’y revient presque plus' : 'Lents, mais ils gardent tout', g.has.memoire ? 'Chaque machine a lu sa part une seule fois. On ne relit le disque que si une machine perd sa mémoire.' : 'À chaque tour, les quatre machines relisent tout. Lire un disque est bien plus lent que lire la mémoire.')}`,
  ras: (g, a) => html`${head('Échange', a)}${stats([g.c8.nodes.ras.q.length, 'ronds en attente'])}${lesson('Comme au chapitre 7', 'Il réunit ce qui va ensemble : tout ce qui parle d’une même station, ou d’un même quartier. Puis il additionne.')}`,
  rap: (g, a) => {
    const c = g.c8, r = c.rap, q = r?.q; return html`${head('Réponse', a)}${stats([c.ok, c.ok > 1 ? 'acceptées' : 'acceptée'], [c.bad, c.bad > 1 ? 'refusées' : 'refusée'])}
    ${q === 'rang' ? html`<h3>Points par quartier</h3>${table(E.KEYS.map((n, k) => [n, num(r.v[k], 2)]))}` : q === 'arr' ? html`<h3>Quartiers d’où l’on y vient</h3>${table(E.KEYS.map((n, k) => [n, r.v[k], k]))}` : nothing}
    ${!r ? lesson('Pas encore de réponse', `La mairie attend au plus ${E.LATE8} secondes.`) : q === 'non' ? lesson(r.why, r.why === 'Trop tard' ? `Il fallait répondre en moins de ${E.LATE8} secondes.` : 'Les listes intermédiaires ont rempli la mémoire, et le calcul s’est arrêté.') : q === 'km' ? lesson('Stations placées', `Les clients marchent ${r.v} mètres en moyenne. Le calcul a pris ${r.d} secondes.`) : q === 'ask' ? lesson('Question réglée', `${r.v} 000 clients ont pris un taxi la nuit, au Port, après plus de dix minutes d’attente.`) : q === 'arr' ? lesson('Impossible de choisir', 'Port, Marché et Plage ont le même nombre d’arrivées. Il faut une meilleure mesure.') : lesson('Un vrai classement', 'La Plage est deuxième : on n’y vient que d’un quartier, mais c’est le plus important.')}`;
  },
  tel: (g, a) => html`${head('Clients', a)}${stats([num(E.rate8(g)), 'par seconde'])}${lesson('Un rond, un client', 'Sa couleur dit de quel quartier il appelle. Ce flot ne s’arrête jamais : il n’y a pas de « fin du fichier ».')}`,
  jou: (g, a) => html`${head('Journal', a)}${stats([E.unread(g), 'clients à lire'])}${lesson('Rien ne s’y perd', g.has.marques ? 'Il garde chaque client dans l’ordre, au moins jusqu’à la photo suivante. Après une panne, on peut donc relire.' : 'Il écrit chaque client sur disque, dans l’ordre. Si la suite est lente, les clients attendent ici.')}<p class="fine2">${rich('Dans la vraie vie, c’est souvent Kafka.')}</p>`,
  ecr: (g, a) => {
    const c = g.c8, tot = E.at8(g, 'zero'), bad = tot && !g.has.marques && c.hit, sum = l => l.reduce((a, b) => a + b, 0); return html`${head('Écran des pilotes', a)}${stats([`${num(c.lag)} s`, 'de retard'], ...(tot ? [[sum(c.scr.tot), 'clients comptés']] : []))}
    ${bad ? lesson('Le total est faux', `Il y a eu ${sum(c.vrai)} clients ce soir. Le compteur en panne a tout oublié, et il est reparti de zéro.`) : lesson('Le retard', tot ? 'C’est le temps depuis lequel attend le plus ancien client qui n’est pas encore compté ici.' : g.has.lots ? 'Il montre les clients des dix dernières secondes. Un client disparaît du compte quand il devient trop ancien.' : 'Il montre le résultat du dernier grand calcul. Entre deux calculs, rien ne bouge.')}`;
  },
  sto: (g, a) => {
    const c = g.c8, set = c.set, tune = E.canTune8(g); return html`${head('Stockage', a)}${stats([c.good.e, c.good.e > 1 ? 'photos complètes' : 'photo complète'], [`${Math.round(g.t - c.good.t)} s`, 'depuis la dernière'])}${lesson('Une photo complète', E.heavy(g) ? 'Chaque photo recopie les points de tous les clients. Elle met si longtemps que la précédente est déjà vieille.' : 'Il faut la photo de chaque compteur, prise au même repère. Après une panne, tout le monde repart de là.')}${tune ? setup(g, a) : nothing}`;
  },
};
// Les deux réglages du festival, dans la fiche de n'importe quel compteur ou du stockage.
function setup(g, a) {
  const c = g.c8, S = c.set, off = c.rush?.on, B = (l, v, f, n) => html`<div class="seg">${l.map(x => html`<button class=${v === x ? 'on' : ''} aria-pressed=${v === x} ?disabled=${off} @click=${() => f(x)}>${n(x)}</button>`)}</div>`;
  return html`<h3>Nombre de compteurs</h3>${B(E.COUNTERS, S.P, a.setCounters, x => x)}<p class="fine2">${{ 1: 'Un seul compteur reçoit les quatre quartiers.', 2: 'Chaque compteur s’occupe de deux quartiers.', 4: 'Un compteur par quartier. Chacun ne garde que ses propres totaux.' }[S.P]}</p>
    <h3>Une photo toutes les</h3>${B(E.EVERY, S.it, a.setEvery, x => `${x} s`)}<p class="fine2">${{ 2: 'Après une panne, presque rien à relire. Mais à chaque photo, les compteurs s’arrêtent un moment.', 10: 'Une courte pause de temps en temps, et dix secondes à relire au pire.', 40: 'Presque aucune pause. Mais après une panne, il peut y avoir 40 secondes à relire.' }[S.it]}</p>`;
}
function machine(k, g, a) {
  const c = g.c8, n = c.nodes[k], R = c.run[k], mine = c.own.map((o, i) => (o === k ? i + 1 : 0)).filter(Boolean);
  return html`${head(E.WHO8[k], a)}${lesson(...(n.down > 0 ? ['En panne', g.has.lignage ? 'Sa mémoire est vide. Une autre machine a repris sa part, et suit la recette pour la refaire.' : 'Sa mémoire est vide. Comme personne ne sait refaire sa part, tout le calcul recommence.'] : R?.re ? ['Elle refait une part perdue', 'Elle relit seulement cette part sur le disque, et refait les étapes de la recette. Les autres parts ne bougent pas.'] : c.job?.q === 'ask' && !g.has.recette ? ['Une liste après l’autre', 'À chaque étape, elle écrit une nouvelle liste en mémoire. Les anciennes listes y sont encore.'] : c.job?.q === 'ask' ? ['Un seul passage', 'Pour chaque course, elle fait les quatre étapes d’un coup. Aucune liste intermédiaire.'] : g.has.memoire ? ['Elle garde sa part en mémoire', 'Elle l’a lue une fois sur le disque. À chaque tour, elle recommence directement à calculer.'] : ['Elle oublie tout', 'À la fin de chaque tour, elle jette ce qu’elle a lu. Au tour suivant, elle relit le disque.']))}${mine.length ? html`<p class="fine2">S’occupe de ${mine.length > 1 ? `la part ${mine.join(' et de la part ')}` : `la part ${mine[0]}`}.</p>` : nothing}${rent}`;
}
function reader(k, g, a) {
  const c = g.c8, m = E.mode8(g), slow = g.t - (c.br[k] ?? -9) < 1; return html`${head(m === 'gros' ? 'Grand calcul' : m === 'lots' ? 'Petits lots' : E.WHO8[k], a)}${lesson(...(m === 'gros' ? ['Tout, d’un coup', 'Il attend, puis il lance un calcul complet sur tout ce qui est arrivé. Entre deux calculs, l’écran vieillit.'] : m === 'lots' ? ['Un petit calcul toutes les 3 secondes', 'Il ramasse les clients arrivés depuis le lot d’avant, et les envoie ensemble. C’est un micro-batch.'] : slow ? ['Freinée', 'Un compteur lui a dit : « je suis plein ». Elle s’arrête, et les clients attendent dans le journal.'] : ['Un client à la fois', 'Dès qu’un client est écrit dans le journal, elle l’envoie au compteur de son quartier.']))}${rent}`;
}
function counter(k, g, a) {
  const c = g.c8, n = c.nodes[k], al = c.al[k], tune = E.canTune8(g) || c.rush?.on;
  return html`${head(E.WHO8[k], a)}${stats([n.q.length, 'clients en attente'])}${lesson(...(n.down > 0 ? ['En panne', g.has.marques ? 'Tous les compteurs remettent leur dernière photo, et les lectures reviennent au même endroit du journal.' : 'Son total était en mémoire. Il est perdu.'] : al ? ['Il aligne les repères', 'Un repère est arrivé d’une lecture, pas encore de l’autre. Il met la première en attente, pour prendre une photo juste.'] : ['Il garde un total', g.has.marques ? 'À chaque repère, il envoie une photo de son total au stockage, puis il continue.' : 'Il ajoute un à chaque client, et prévient l’écran. Son total est seulement dans sa mémoire.']))}${tune ? setup(g, a) : rent}`;
}
export function panel8(g, ui, a) {
  const k = ui.panel?.startsWith('t-') && ui.panel.slice(2), L = g.c8 && E.live(g); if (!k || !g.c8 || !(['dis', 'rap'].includes(k) ? !L : ['tel', 'jou', 'ecr'].includes(k) ? L : k === 'sto' ? L && g.has.marques : g.c8.nodes[k])) return nothing;
  return html`<section class="card panel" aria-label="Détail">${T[k] ? T[k](g, a) : k[0] === 'e' ? machine(k, g, a) : k[0] === 'l' ? reader(k, g, a) : counter(k, g, a)}</section>`;
}

/* ---------- atelier : les points de PageRank ---------- */
const AT = [[80, 44], [80, 176], [240, 176], [240, 44]], COL = ['#f9c12f', '#3d8bff', '#e9eef7', '#2fc4a2'];
export function points8(w, done, close, change) {
  w.r ??= [1, 1, 1, 1]; w.n ??= 0; const sent = w.v === 'env', end = w.v === 'fin', G = E.give8(w.r), got = [0, 0, 0, 0]; if (sent) for (const x of G) got[x.k] += x.v;
  const edge = ({ i, k, v }) => { const [x, y] = AT[i], [u, z] = AT[k], d = Math.hypot(u - x, z - y), a = (u - x) / d, b = (z - y) / d, two = E.LINKS[k].includes(i), o = two ? 9 : 0, X = x + a * 33 - b * o, Y = y + b * 33 + a * o, U = u - a * 37 - b * o, V = z - b * 37 + a * o, mx = X + (U - X) * 0.5, my = Y + (V - Y) * 0.5; return svg`<path d="M${X} ${Y}L${U} ${V}" stroke=${COL[i]} stroke-width="2.500" marker-end="url(#fl8)" opacity=${sent ? 1 : 0.55}></path>${sent ? svg`<g><rect x=${mx - 19} y=${my - 10} width="38" height="20" rx="10" fill="#0f1728" stroke=${COL[i]}></rect><text x=${mx} y=${my + 4.5} font-size="12.500">${num(v, 2)}</text></g>` : nothing}`; };
  const step = change(() => { if (sent) { w.r = E.rank8(w.r); w.n++; w.v = null; } else w.v = 'env'; }), fast = change(() => { for (let i = 0; i < 20; i++) w.r = E.rank8(w.r); w.v = 'fin'; });
  return html`<div class="count">Atelier des points${w.n ? `, tour ${w.n}` : ''}</div><h1>Quel quartier compte le plus ?</h1><p>${rich(end ? 'Les points ne bougent plus. La Gare est première. La Plage est deuxième, grâce à elle. Tu viens de faire tourner PageRank.' : sent ? `Chacun a partagé ses points entre les quartiers où vont ses clients. Le nouveau score : 0,15 pour tout le monde, plus 85 % de ce qu’on reçoit.` : w.n ? 'Les points ont changé. On recommence avec ces nouveaux points : un quartier important donne plus.' : 'Une flèche montre où vont les clients d’un quartier. Au début, chacun a 1 point. Chaque quartier partage ses points entre ses flèches.')}</p>
    <svg class="pr8" viewBox="0 0 320 220" role="img" aria-label="Quatre quartiers reliés par des flèches"><defs><marker id="fl8" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#c5cfdf"></path></marker></defs>${G.map(edge)}${E.KEYS.map((n, i) => svg`<g><circle cx=${AT[i][0]} cy=${AT[i][1]} r="31" fill="#22304a" stroke=${COL[i]} stroke-width="3"></circle><text x=${AT[i][0]} y=${AT[i][1] - 3} font-size="12.500">${n}</text><text class="v" x=${AT[i][0]} y=${AT[i][1] + 14} font-size="15.500">${num(w.r[i], 2)}</text></g>`)}</svg>
    ${sent ? html`<p class="far f8">Gare : 0,15 + 0,85 × ${num(got[0], 2)} = ${num(0.15 + 0.85 * got[0], 2)}</p>` : nothing}
    <div class="btns">${end ? html`<button class="buy" @click=${done}>Lancer sur toute la ville</button>` : html`<button class="buy" @click=${w.n >= 2 && !sent ? fast : step}>${sent ? 'Calculer les nouveaux points' : w.n >= 2 ? 'Continuer jusqu’à ce que ça se calme' : 'Envoyer les points'}</button>`}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
