// Les fiches de la livraison, et ses deux ateliers.
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { eur } from './format.js';
import { icon } from './icons.js';
import { reader, rich } from './mots.js';
import { act, head, lesson, stats } from './panels.js';
import { schema } from './schemas.js';

const pct = n => Math.round(n.load * 100) + ' %';
const ROLE = {
  site: g => ['Ce qu’il fait', E.invoices(g) && !g.has.worker ? 'Il reçoit la commande, encaisse, choisit un scooter, fabrique la facture, puis répond au client.' : 'Il reçoit la commande, encaisse et choisit un scooter. Tout se passe dans le même programme.'],
  cmd: g => ['Ce qu’il fait', g.has.bus ? 'Il attend la réponse de « Paiement », puis annonce « commande payée » dans le canal. Le reste ne le regarde plus.' : 'Il appelle « Paiement », puis « Messages », puis « Livreurs », et attend la réponse à chaque fois.'],
  paie: () => ['Ce qu’il fait', 'Il vérifie la carte du client et répond à « Commandes » : acceptée ou refusée.'],
  livr: () => ['Ce qu’il fait', 'Il choisit le scooter et dit au client où en est son repas.'],
  msg: () => ['Ce qu’il fait', 'Il prévient le restaurant qu’une commande est arrivée.'],
  fact: () => ['Un worker', 'Il prend une facture à faire, la fabrique, puis prend la suivante. Personne n’attend après lui.'],
};
function service(k, g, a) {
  const n = g.c2.nodes[k], X = E.NODES[k], down = n.down > 0, bad = E.busy2(n), can = E.canCopy(g, k), [t, d] = ROLE[k](g);
  return html`${head(X.n + (down ? (n.boot ? ' redémarre' : ' est en panne') : bad ? ' sature' : ''), a)}
    ${stats([down ? '0 %' : pct(n), 'occupé'], [n.q.length, n.q.length > 1 ? 'demandes ici' : 'demande ici'], [eur(E.price2(g, k)), 'par min'])}
    ${down ? lesson(n.boot ? 'Nouvelle version' : 'En panne', n.boot ? (k === 'site' ? 'Tout le programme redémarre. En attendant, plus personne ne peut commander.' : 'Seul ce service redémarre. Les autres continuent.') : g.has.bus ? 'Ses événements l’attendent dans le canal. Il va redémarrer.' : '« Commandes » attend sa réponse avant de continuer. Tant qu’il est en panne, aucun scooter ne part.')
      : bad ? lesson('Pourquoi ça sature', !can ? 'Il reçoit plus de travail qu’il ne peut en faire. Il faut lui en retirer.' : k === 'site' && !g.has.jeton && n.n > 1 ? 'Il lui faut plus de copies, mais elles ne connaissent pas les mêmes clients.' : 'Il reçoit plus de demandes qu’il ne peut en traiter. Ajoute une copie.') : lesson(t, d)}
    ${can ? html`<h3>Copies</h3><div class="row"><span>${n.up < n.n ? 'Une copie démarre' : 'En marche'}<small>${eur(X.price)} par min chacune</small></span><span class="cnt"><button aria-label="Une copie de moins" ?disabled=${n.n <= 1} @click=${() => a.copies(k, -1)}>−</button><b>${n.n}</b><button aria-label="Une copie de plus" ?disabled=${n.n >= E.MAX_COPIES} @click=${() => a.copies(k, 1)}>+</button></span></div>` : nothing}
    ${E.canUpdate(g, k) && !down ? act(true, 'Mettre à jour', k === 'site' ? 'Tout le site redémarre' : 'Ce service redémarre, lui seul', '', () => a.update(k)) : nothing}`;
}
const T = {
  cli: (g, a) => html`${head('Clients', a)}${stats([Math.round(E.demand2(g) * 60), 'commandes par min'], [g.c2.lost, 'perdues'])}${lesson('Les ronds verts', 'Chaque rond vert est une commande. Après 30 secondes sans scooter, le client annule.')}${g.has.micro ? lesson('Les ronds bleus', g.has.gw ? 'L’appli demande où en est le repas. Elle passe par la gateway, qui connaît l’adresse de « Livreurs ».' : 'L’appli demande où en est le repas. Elle appelle directement le service « Livreurs », dont elle connaît l’adresse par cœur.') : nothing}`,
  chn: (g, a) => html`${head('Chaîne de pizzerias', a)}${lesson('Un programme qui commande', 'Personne ne clique ici. Le logiciel de la chaîne envoie ses demandes à ton API : POST /livraisons.')}<a class="act" href="#carnet/rest"><span>Revoir REST<small>Dans ton carnet</small></span></a>`,
  rest: (g, a) => html`${head('Restaurants', a)}${lesson('Les ronds violets', g.has.fn ? 'Chaque photo reçue réveille ta fonction, qui la réduit.' : 'Chaque photo reçue doit être réduite par ton site. C’est bien plus long que de traiter une commande.')}`,
  scoot: (g, a) => html`${head('Scooters', a)}${stats([E.freeRiders(g), 'libres'], [g.c2.done, 'repas livrés'])}${lesson('Le reste ne sert à rien sans eux', 'Si tous les scooters sont pris, ajouter des copies de tes programmes ne changera rien.')}<a class="act main" href="#flotte"><span>Voir ta flotte</span></a>`,
  fn: (g, a) => { const n = g.c2.nodes.fn; return html`${head('Fonction « Photos »', a)}${stats([n.q.length, 'en marche'], [eur((g.fin.fn || 0) * 2), 'par min'])}${lesson('Elle dort jusqu’à la prochaine photo', 'La plateforme lance une copie par photo, puis l’arrête. Tu paies 0,40 € par appel, et rien quand elle dort.')}`; },
  file: (g, a) => html`${head('File d’attente', a)}${stats([E.held(g, 'file').length, 'factures à faire'])}${lesson('Rien ne se perd', 'Les factures attendent ici que « Factures » soit libre. Si la file s’allonge trop, donne-lui une copie de plus.')}`,
  gw: (g, a) => html`${head('API Gateway', a)}${lesson('La seule adresse que l’appli connaît', 'Elle regarde ce que demande le client et passe la demande au bon service. Si un service déménage, elle seule doit le savoir.')}${schema('gateway')}`,
  bus: (g, a) => html`${head('Canal d’événements', a)}${stats(...['livr', 'msg', 'fact'].map(k => [E.held(g, 'bus', k).length, 'pour ' + E.NODES[k].n]))}${lesson('Une annonce, trois copies', 'Chaque « commande payée » est copiée pour chaque abonné. Si l’un d’eux est occupé ou en panne, sa copie l’attend ici.')}`,
  paas: (g, a) => html`${head('Plateforme', a)}${stats([eur((g.fin.paas || 0) * 2), 'par min'])}${lesson('Qui fait quoi', 'Tu donnes tes programmes. La plateforme s’occupe du [système|os], des mises à jour et des machines.')}${schema('paas')}<a class="act" href="#finances"><span>Voir les finances</span></a>`,
};
export function panel2(g, ui, a) {
  const k = ui.panel?.startsWith('x-') && ui.panel.slice(2); if (!k || !g.c2 || !(T[k] || (ROLE[k] && g.c2.nodes[k])) || (['fn', 'file', 'gw', 'bus'].includes(k) && !g.c2.nodes[k])) return nothing;
  return html`<section class="card panel" aria-label="Détail">${T[k] ? T[k](g, a) : service(k, g, a)}</section>`;
}

/* ---------- atelier REST ---------- */
export function rest(w, done, close, change) {
  const Q = E.REST[w.i], r = w.res, end = w.i >= E.REST.length;
  if (end) return html`<h1>Ton API est prête</h1><p>Cinq demandes, et tu n’as eu besoin que de deux adresses : <code>/livraisons</code> et <code>/livraisons/12</code>. Tout le reste est dans le verbe.</p><div class="btns"><button class="buy" @click=${done}>Ouvrir l’API</button></div>`;
  return html`<div class="count">Atelier API, demande ${w.i + 1} sur ${E.REST.length}</div><h1>${Q.q}</h1>
    ${w.i ? nothing : html`<p>${rich('Une demande REST tient en deux morceaux : un verbe, qui dit quoi faire, et une adresse, qui dit avec quoi.')}</p>`}
    <h3>Le verbe</h3><div class="seg verbs">${E.VERBS.map(v => html`<button class=${w.v === v ? 'on' : ''} aria-pressed=${w.v === v} ?disabled=${r?.ok} @click=${change(() => { w.v = v; w.res = null; })}>${v}<small>${{ GET: 'lire', POST: 'créer', PUT: 'remplacer', PATCH: 'modifier', DELETE: 'supprimer' }[v]}</small></button>`)}</div>
    <h3>L’adresse</h3><div class="seg addr">${Q.a.map((x, i) => html`<button class=${w.u === i ? 'on' : ''} aria-pressed=${w.u === i} ?disabled=${r?.ok} @click=${change(() => { w.u = i; w.res = null; })}><code>${x}</code></button>`)}</div>
    ${r ? html`<div class="lesson ${r.ok ? 'good' : 'warn'}"><b>${r.code}</b><p>${rich(r.why)}</p></div>` : nothing}
    <div class="btns">${r?.ok ? html`<button class="buy" @click=${change(() => { w.i++; w.v = w.u = w.res = null; })}>${w.i + 1 < E.REST.length ? 'Demande suivante' : 'Terminer'}</button>` : html`<button class="buy" ?disabled=${!w.v || w.u == null} @click=${change(() => (w.res = E.checkRest(w.i, w.v, w.u)))}>Envoyer la demande</button><button class="buy alt" @click=${close}>Plus tard</button>`}</div>`;
}
/* ---------- atelier des événements ---------- */
export function asks(w, done, close, change) {
  const R = reader(), ok = E.checkAsks(w.a);
  return html`<h1>Attendre, ou annoncer ?</h1><p>${R('Le client vient de commander. Pour chaque service, « Commandes » doit-elle attendre la réponse avant de dire au client « c’est noté » ?')}</p>
    <div class="asks">${E.ASKS.map(x => { const v = w.a[x.k]; return html`<div class="opt ${v === x.sync ? 'yes' : ''}"><div><span><b>${x.n}</b><small>${x.q}</small></span><span class="seg">${[[true, 'Attendre'], [false, 'Annoncer']].map(([s, n]) => html`<button class=${v === s ? 'on' : ''} aria-pressed=${v === s} @click=${change(() => (w.a[x.k] = s))}>${n}</button>`)}</span></div>${v == null ? nothing : html`<p class=${v === x.sync ? 'good' : 'no'}>${v === x.sync ? icon('check') : nothing}<span>${v === x.sync ? x.ok : x.no}</span></p>`}</div>`; })}</div>
    <div class="btns"><button class="buy" ?disabled=${!ok} @click=${done}>Installer le canal</button><button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
