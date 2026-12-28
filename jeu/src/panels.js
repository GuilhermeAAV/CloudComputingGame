// Le panneau de droite : la fiche de ce qu'on a sélectionné dans le schéma.
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { clock, eur } from './format.js';
import { reader, rich } from './mots.js';
import { schema } from './schemas.js';

export const stats = (...a) => html`<div class="big">${a.map(([v, t]) => html`<div><b>${v}</b>${t}</div>`)}</div>`;
export const lesson = (t, p) => html`<div class="lesson"><b>${t}</b><p>${rich(p)}</p></div>`;
export const act = (o, t, d, price, fn, main) => html`<button class="act ${main ? 'main' : ''}" ?disabled=${!o} @click=${fn}><span>${t}<small>${d}</small></span>${price ? html`<em>${price}</em>` : nothing}</button>`;
export const head = (t, a) => html`<div class="ph"><h2>${t}</h2><button class="back" aria-label="Fermer" title="Fermer" @click=${() => a.select(null)}>×</button></div>`;

function machine(g, m, a) {
  const sat = E.saturated(m), down = !m.up && !(m.boot > 0), leak = g.leak.m === m.id ? g.leak.p : 0, used = E.ramUsed(m), ram = m.up ? Math.min(m.ram, used + leak * (m.ram - used)) : 0;
  const cost = m.own ? 12 / (g.has.hv ? 2 : 1) : E.TYPES[m.type].rent, multi = m.svcs.length > 1, dead = m.up && m.svcs.find(v => !v.up);
  const why = down ? lesson('Pourquoi ça s’est arrêté', multi ? 'Le bug de « Paiements » a pris toute la mémoire. Tous les programmes de cette machine se sont arrêtés avec lui.' : 'Le bug de « Paiements » a pris toute la mémoire. Comme il était seul ici, tes autres programmes continuent.')
    : m.boot > 0 ? lesson('Pourquoi attendre', m.own ? 'La machine redémarre son [système|os], puis relance ton programme.' : g.has.image ? 'Le fournisseur copie ton image de VM, puis démarre le [système|os]. Sans image, ce serait trois fois plus long.' : 'Cette VM démarre vide. Il faut y installer le [système|os], puis ton programme.')
    : leak > 0.12 ? lesson('La mémoire se remplit', g.has.limits ? 'Le programme « Paiements » prend de la mémoire et ne la rend pas. Son maximum arrêtera son conteneur, et lui seul.' : 'Le programme « Paiements » prend de la mémoire et ne la rend pas. Relance-le avant que la machine ne s’arrête.')
    : sat ? lesson('Pourquoi ça sature', m.own && g.gen === 1 ? 'Ton hyperviseur occupe 35 % du processeur pour surveiller les VM. Il ne reste pas assez pour ton programme.' : m.own ? 'Cette VM reçoit plus de demandes que sa part de processeur ne peut en traiter. Loue une VM pour partager le travail.' : multi ? 'Les programmes de cette VM se disputent le processeur. Déplace-en un, ou ajoute une machine.' : 'Cette VM reçoit plus de demandes qu’elle ne peut en traiter. Ajoute une machine avec le même programme.')
    : dead ? lesson('Un conteneur est arrêté', 'Relance-le ici, ou d’un clic sur son nom dans le schéma. Les autres programmes continuent.')
    : m.srv ? lesson('Ce qu’il y a dedans', multi ? 'Un seul [système|os], et deux programmes par-dessus. Si le système s’arrête, les deux s’arrêtent.' : 'Un [système d’exploitation|os], Linux, et ton programme par-dessus. Il reste beaucoup de place.')
    : g.has.docker ? lesson('Ce qu’il y a dedans', 'Un seul Linux, qui prend 1 Go de mémoire. Chaque conteneur ajouté prend 1 Go de plus.')
    : lesson('Ce qu’il y a dedans', 'Un [système d’exploitation|os], qui prend 1 Go de mémoire, et un seul programme, qui prend 1 Go aussi.');
  const free = Object.keys(E.SVC).filter(k => (k === 'courses' || g.has[k]) && E.canHost(g, m, k));
  return html`${head((m.srv && (down || m.boot > 0 || sat) ? 'Le serveur' : m.n) + (down ? ' est arrêté' + (m.srv ? '' : 'e') : m.boot > 0 ? ' démarre' : sat ? ' sature' : ''), a)}
    ${stats([m.up ? Math.round(m.load * 100) + ' %' : '0 %', 'processeur'], [`${ram.toFixed(1).replace('.', ',').replace(',0', '')}/${m.ram} Go`, 'mémoire'], [cost + ' €', m.own ? 'par min, électricité' : 'par min, location'])}${why}
    ${down || dead ? act(true, 'Redémarrer', down ? 'Quelques secondes' : 'Seulement ce conteneur', '', () => a.restart(m.id), 1) : nothing}
    ${leak > 0.12 && m.up && !g.has.docker ? act(true, 'Relancer maintenant', 'Une courte coupure, choisie par toi', '', () => a.reboot(m.id)) : nothing}
    ${g.has.docker && m.up ? html`<h3>Conteneurs</h3>${m.svcs.map(v => html`<div class="row"><span>${E.SVC[v.k].n}<small>${v.up ? 'En marche' : v.boot > 0 ? 'Démarre' : 'Arrêté'}</small></span>${E.canDrop(g, m, v.k) ? html`<button @click=${() => a.dropSvc(m.id, v.k)}>Retirer</button>` : html`<small>Seule copie</small>`}</div>`)}
      ${free.map(k => act(true, `Ajouter ${E.SVC[k].n}`, 'Prêt en 2 secondes, 1 Go', '', () => a.addSvc(m.id, k)))}
      ${!free.length && used >= m.ram ? html`<p>Plus de place : la mémoire est pleine.</p>` : nothing}` : nothing}
    ${E.canReturn(g, m) ? act(true, 'Rendre cette VM', 'Tu arrêtes de la payer tout de suite', '', () => a.giveBack(m.id)) : nothing}
    ${g.log.length ? html`<div class="log">${g.log.slice(0, 3).map(l => html`<div><b>${clock(l[0])}</b>${l[1]}</div>`)}</div>` : nothing}`;
}
const gens = {
  1: 'Il relit les ordres de chaque VM et remplace les [ordres dangereux|priv]. Rien à modifier dans les VM, mais c’est lent.',
  2: 'On installe dans chaque VM un [système|invite] spécial, qui demande lui-même de l’aide à l’hyperviseur. C’est rapide, mais il faut ce système spécial.',
  3: 'Le processeur repère lui-même les ordres dangereux et prévient l’hyperviseur. C’est rapide, et tes VM gardent un système normal.',
};
const orchs = {
  compose: 'Démarre tous tes conteneurs d’un coup, mais sur une seule machine.',
  swarm: 'Gère tes conteneurs sur plusieurs machines. Simple, et suffisant pour ta compagnie.',
  k8s: 'Fait la même chose à très grande échelle. Plus puissant, mais plus difficile à apprendre. C’est le plus utilisé en entreprise.',
};
// Une option à comparer : son nom, un bouton (prix ou état), et une explication.
const opt = (on, t, btn, ok, fn, d) => html`<div class="opt ${on ? 'on' : ''}"><div><b>${rich(t)}</b>${btn ? html`<button class="btn sm" ?disabled=${!ok} aria-label="${t} : ${btn}" @click=${fn}>${btn}</button>` : nothing}</div><p>${d}</p></div>`;
const T = {
  hv: (g, ui, a) => html`${head('Hyperviseur', a)}${stats([Math.round(E.GENS[g.gen].ov * 100) + ' %', 'du processeur perdu'], [g.machines.filter(m => m.own).length, 'VM sur ton serveur'])}
    ${lesson('Ce qu’il fait', 'Il partage ton serveur entre tes VM et les empêche de se gêner. Quand une VM donne un ordre dangereux pour les autres, il s’en occupe à sa place.')}
    <h3>Trois façons de faire</h3><p>Plus il perd de processeur à surveiller, moins il en reste pour tes programmes.</p>
    ${(R => [1, 2, 3].map(i => opt(g.gen === i, E.GENS[i].n, g.gen === i ? 'Installée' : i < g.gen ? '' : eur(E.GENS[i].price), i > g.gen && g.money >= E.GENS[i].price, () => a.setGen(i), html`${R(gens[i])} <strong>Perte : ${Math.round(E.GENS[i].ov * 100)} %.</strong>`)))(reader())}
    ${g.seen.lent || g.seen.gen2 || g.seen.gen3 ? html`<a class="act" href="#carnet/generations"><span>Voir les trois en schéma<small>Dans ton carnet</small></span></a>` : nothing}`,
  orch: (g, ui, a) => html`${head('Orchestrateur', a)}
    ${E.manages(g) ? html`${lesson('Tu décides combien, il décide où', 'Il compte les copies qui tournent. S’il en manque une, il la démarre sur la machine la moins occupée.')}<h3>Copies de chaque programme</h3>
      ${Object.keys(E.SVC).map(k => { const n = E.hosts(g, k).filter(m => m.up).length; return html`<div class="row"><span>${E.SVC[k].n}<small>${n < g.want[k] ? `${n} en marche, pas assez de place pour le reste` : `${n} en marche`}</small></span><span class="cnt"><button aria-label="Une copie de moins" ?disabled=${g.want[k] <= 1} @click=${() => a.want(k, -1)}>−</button><b>${g.want[k]}</b><button aria-label="Une copie de plus" ?disabled=${g.want[k] >= 6} @click=${() => a.want(k, 1)}>+</button></span></div>`; })}`
      : html`<p>${rich('Un orchestrateur démarre et replace tes conteneurs à ta place. Compare ces trois outils, puis choisis.')}</p>`}
    ${g.orch === 'compose' ? act(true, 'docker-compose up', 'Relance tout ce qui est arrêté', '', () => a.restartAll(), 1) : nothing}
    <h3>${E.manages(g) ? 'Ton outil' : 'Trois outils'}</h3>${Object.keys(E.ORCH).filter(k => !E.manages(g) || k === g.orch).map(k => opt(g.orch === k, E.ORCH[k].n, g.orch === k ? 'Installé' : eur(E.ORCH[k].price), g.orch !== k && g.money >= E.ORCH[k].price, () => a.setOrch(k), rich(orchs[k])))}`,
  conf: (g, ui, a) => html`${head('Louer une VM', a)}<p>${rich('Tu loues une VM chez un fournisseur de cloud. Tu paies chaque minute, jusqu’à ce que tu la rendes.')}</p><h3>Type de machine</h3>
    ${Object.entries(E.TYPES).map(([k, t]) => opt(ui.conf.type === k, t.n, ui.conf.type === k ? 'Choisie' : `${t.rent} €/min`, ui.conf.type !== k, () => a.conf({ type: k }), html`${rich(t.d)} <strong>${t.cpu} processeur${t.cpu > 1 ? 's' : ''}, ${t.ram} Go, ${t.rent} €/min.</strong>`))}
    <h3>Programme à installer</h3><div class="seg">${Object.keys(E.SVC).filter(k => k === 'courses' || g.has[k]).map(k => html`<button class=${ui.conf.svc === k ? 'on' : ''} aria-pressed=${ui.conf.svc === k} @click=${() => a.conf({ svc: k })}>${E.SVC[k].n}</button>`)}</div>
    <button class="buy" @click=${() => a.place()}>Placer cette VM</button><p>Prête en ${E.vmBoot(g)} secondes.</p>`,
  cloud: (g, ui, a) => { const r = g.machines.filter(m => !m.own); return html`${head('Cloud', a)}${stats([r.length, r.length > 1 ? 'VM louées' : 'VM louée'], [eur(r.reduce((s, m) => s + E.TYPES[m.type].rent, 0)), 'par minute'])}${lesson('Qui fait quoi', 'Le fournisseur s’occupe des vrais serveurs. Ce qui est dans tes VM, le [système|os] et les programmes, c’est toi.')}${schema('iaas')}<a class="act" href="#finances"><span>Voir la facture<small>Serveurs, stockage, réseau</small></span></a>`; },
  dem: (g, ui, a) => html`${head('Demandes', a)}${stats([Math.round(E.demand(g) * 60), 'par minute'], [g.lost, 'clients partis'])}${lesson('Les ronds', `Chaque rond est un client.${g.has.pay ? ' Les ronds verts demandent un taxi, les jaunes paient par carte' + (g.has.sms ? ', les violets sont des SMS.' : '.') : ''} Après 24 secondes sans taxi, il s’en va.`)}`,
  rep: (g, ui, a) => html`${head('Répartiteur', a)}${stats([E.alive(g, 'courses').length, 'machines pour les courses'])}${lesson('Tour à tour', 'Plusieurs machines ont le même programme. Il leur donne les demandes chacune à son tour, sans regarder si elles sont déjà occupées.')}`,
  taxis: (g, ui, a) => html`${head('Taxis', a)}${stats([E.freeTaxis(g), 'libres'], [Math.round(E.rideTime(g)) + ' s', 'par course'])}${lesson('Le reste ne sert à rien sans eux', 'Si tous tes taxis sont pris, ajouter des machines ne changera rien. Achète un taxi ou un meilleur moteur.')}<a class="act main" href="#flotte"><span>Voir ta flotte</span></a>`,
  caisse: (g, ui, a) => html`${head('Caisse', a)}${stats([E.alive(g, 'pay').length ? '+25 %' : '0 %', 'grâce à la carte'])}${lesson('Si les paiements tombent', 'Les courses continuent, mais les clients paient en espèces et tu perds le supplément.')}<a class="act" href="#finances"><span>Voir les finances</span></a>`,
  tel: (g, ui, a) => html`${head('Téléphones', a)}${stats([g.rep.toFixed(1).replace('.', ','), 'note des clients'])}${lesson('Des clients prévenus', 'Chaque SMS fait monter ta note, et une bonne note amène plus de demandes. Chaque SMS envoyé coûte un peu de trafic sortant.')}`,
};
export function panel(g, ui, a) {
  if (!ui.panel) return nothing; const m = /^m\d/.test(ui.panel) && E.machine(g, +ui.panel.slice(1)); if (!m && !T[ui.panel]) return nothing;
  return html`<section class="card panel" aria-label="Détail">${m ? machine(g, m, a) : T[ui.panel](g, ui, a)}</section>`;
}
