// Les fiches des données, et l'atelier à questions.
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { kept, where } from './flow3.js';
import { eur } from './format.js';
import { icon } from './icons.js';
import { trace } from './histo.js';
import { rich } from './mots.js';
import { act, head, lesson, stats } from './panels.js';

const pct = n => Math.round(n.load * 100) + ' %', at = E.at3;
const store = (g, k) => [[pct(g.c3.nodes[k]), 'occupé'], [g.c3.nodes[k].q.length, g.c3.nodes[k].q.length > 1 ? 'demandes ici' : 'demande ici'], [eur(E.price3(g, k)), 'par min']];
// Ajouter ou retirer une machine.
function more(g, k, a, name, note) {
  const n = g.c3.nodes[k], X = E.STORES[k], min = k === 'sql' ? 3 : 1, busy = k === 'sql' && g.c3.mv > 0; if (!E.canGrow(g, k)) return nothing;
  return html`<h3>${name}</h3><div class="row"><span>${busy ? 'Déménagement en cours' : n.up < n.n ? 'Une copie démarre' : 'En marche'}<small>${eur(X.price * (k === 'sql' ? 1 + 0.6 * g.c3.big : 1))} par min chacun${k === 'doc' ? 'e' : ''}</small></span><span class="cnt"><button aria-label="Un de moins" ?disabled=${n.n <= min || busy} @click=${() => a.grow(k, -1)}>−</button><b>${n.n}</b><button aria-label="Un de plus" ?disabled=${n.n >= X.max || busy} @click=${() => a.grow(k, 1)}>+</button></span></div>${note ? html`<p class="fine2">${note}</p>` : nothing}`;
}
const disk = k => (g, a) => html`${head(E.STORES[k].n, a)}${stats([kept(g, k).split(' ')[0], 'commandes gardées'])}${g.has.ebs ? lesson('Il survit à la VM', at(g, 'base') ? 'Il garde bien ses données. Mais il est branché à une seule VM : l’autre copie de « Commandes » ne peut pas le lire.' : 'Ce disque est dans un service de stockage. Quand la VM s’arrête, il garde tout.') : lesson('Un disque temporaire', 'Il se trouve dans le serveur physique qui porte la VM. Si la VM s’arrête, il est effacé.')}`;
const cmd = (k = 'cmd') => (g, a) => {
  const n = g.c3.nodes[k], h = g.has; return html`${head(n.down > 0 ? '« Commandes » est en panne' : '« Commandes »', a)}${stats(...store(g, k))}
  ${n.down > 0 ? lesson('La VM redémarre', h.ebs ? 'Elle va se rebrancher à son disque persistant et retrouver ses commandes.' : 'Son disque est effacé en même temps.')
    : at(g, 'double') && !h.es ? lesson('Deux choses à la suite', 'Il écrit la commande dans la base, puis il l’annonce dans le canal. S’il s’arrête entre les deux, personne n’est prévenu.')
    : h.sql ? lesson('Il ne garde rien lui-même', 'Toutes les données sont dans la base. Ses trois copies sont donc identiques, et une panne ne fait rien perdre.') : lesson('Ce qu’il fait', 'Il reçoit les commandes des clients et les écrit sur le disque de sa VM.')}`;
};
const T = {
  vil: (g, a) => html`${head('Clients des cinq villes', a)}${stats([g.c3.rows, 'commandes gardées'], [g.c3.lost, 'demandes perdues'])}${lesson('Chaque rond est une demande', 'Tu touches 2 € pour chaque commande enregistrée. Une demande perdue fait baisser ta note.')}`,
  gps: (g, a) => html`${head('Scooters des villes', a)}${lesson('Les ronds violets', g.has.kv ? 'Chaque position va directement dans la base clé/valeur, qui remplace l’ancienne.' : 'Chaque position est écrite dans la base SQL, au milieu des commandes.')}`,
  res: (g, a) => html`${head('Restaurants', a)}${stats([g.c3.sent || 0, 'morceaux envoyés'])}${lesson('Les ronds roses', g.has.chunks ? 'Une correction n’envoie plus qu’un morceau, et une petite mise à jour de la liste dans la base SQL.' : 'À chaque correction, même minuscule, la vidéo entière repart : dix ronds à la fois.')}`,
  cmd: cmd(), cmd2: cmd('cmd2'), dis: disk('dis'), dis2: disk('dis2'),
  sql: (g, a) => {
    const c = g.c3, n = c.nodes.sql, h = g.has, p = E.bigger(g), bad = E.busy3(n);
    const why = c.mv > 0 ? ['Déménagement en cours', `${c.part} % des commandes changent de morceau, parce que le calcul dépend du nombre de morceaux. La base est trois fois plus lente en attendant.`]
      : at(g, 'cqrs') && !h.cqrs ? ['Trois lectures pour une page', 'Chaque page « Mes commandes » vient ici trois fois : pour les commandes, les paiements et les livreurs.']
      : at(g, 'familles') && !h.doc ? ['Pourquoi ça sature', 'Une recherche dans les menus interroge tous les morceaux à la fois. En ajouter n’y change rien.']
      : at(g, 'objets') && !h.obj ? ['Pourquoi ça sature', 'Elle lit chaque photo affichée par les clients. C’est long, et ça bloque les commandes.']
      : at(g, 'positions') && !h.kv ? ['Pourquoi ça sature', 'Elle écrit chaque position de scooter avec le même soin qu’un paiement.']
      : h.es ? ['Un journal', 'Elle ne garde plus l’état des commandes, mais tout ce qui leur est arrivé. Les autres services lisent ce journal.']
      : h.shard ? [bad ? 'Pourquoi ça sature' : 'Une barre par morceau', bad ? 'Les commandes à écrire dépassent ce que ces morceaux peuvent prendre.' : 'Chaque morceau garde une partie des commandes. Le numéro de la commande dit où elle se trouve.']
      : h.repl ? ['Le primaire', at(g, 'ecritures') ? 'Toutes les écritures passent par lui. Ajouter des secondaires ne le soulage pas.' : 'Il reçoit toutes les écritures, puis les recopie vers les secondaires.']
      : [bad ? 'Pourquoi ça sature' : 'Un seul endroit', bad ? 'Elle répond seule aux lectures et aux écritures de tout le monde.' : 'Toutes les copies de « Commandes » lisent et écrivent ici.'];
    return html`${head('Base SQL', a)}${stats(...store(g, 'sql'))}${lesson(...why)}${more(g, 'sql', a, 'Morceaux', 'Changer ce nombre ralentit la base pendant dix secondes.')}${p ? act(g.money >= p, 'Une machine plus grosse', 'Plus rapide, mais plus chère à la minute', eur(p), a.enlarge) : g.c3.big ? html`<p class="fine2">C’est déjà la plus grosse machine du fournisseur.</p>` : nothing}`;
  },
  sec: (g, a) => html`${head('Secondaires', a)}${stats(...store(g, 'sec'))}${lesson(E.busy3(g.c3.nodes.sec) ? 'Pourquoi ça sature' : 'Des copies pour lire', E.busy3(g.c3.nodes.sec) ? 'Trop de lectures pour ce nombre de copies. Ajoute un secondaire.' : 'Ils contiennent les mêmes données que le primaire et répondent aux lectures à sa place.')}${more(g, 'sec', a, 'Secondaires')}`,
  kv: (g, a) => html`${head('Base clé/valeur', a)}${stats(...store(g, 'kv'))}${lesson('Un seul serveur par demande', 'Le numéro du scooter dit quel serveur a sa position. Tu peux ajouter un serveur à tout moment : seuls ses voisins lui donnent des données.')}${more(g, 'kv', a, 'Serveurs')}`,
  obj: (g, a) => html`${head('Stockage objet', a)}${stats([eur(E.price3(g, 'obj') + (g.fin.sto || 0) * 2), 'par min'])}${lesson('Une adresse par fichier', 'Le client télécharge les photos ici, sans passer par « Commandes ». Le fournisseur s’occupe de la capacité : ce bloc ne sature pas.')}`,
  doc: (g, a) => html`${head('Base de documents', a)}${stats(...store(g, 'doc'))}${lesson('Elle cherche dans les menus', 'Chaque menu est une fiche. Grâce à son index, la base trouve « sans gluten, moins de 12 € » sans tout relire.')}${more(g, 'doc', a, 'Copies')}`,
  bus: (g, a) => html`${head('Canal d’événements', a)}${lesson('Le même qu’au chapitre 2', g.has.es ? 'Il lit le journal de la base et transmet chaque événement aux services abonnés. Rien ne peut être oublié.' : '« Commandes » y annonce chaque commande, juste après l’avoir écrite dans la base.')}`,
  livr: (g, a) => html`${head('« Livreurs »', a)}${g.c3.nodes.livr.down > 0 ? lesson('Il a tout oublié', 'Il va redémarrer, puis relire le journal depuis le début.') : g.c3.replay === 1 ? lesson('Il relit le journal', 'Il rejoue les événements dans l’ordre, et retrouve où en était chaque commande.') : lesson('Ce qu’il fait', 'Quand une commande est annoncée, il lui trouve un livreur. Si elle n’est pas annoncée, il ne sait pas qu’elle existe.')}`,
  vue: (g, a) => html`${head('Vue client', a)}${stats(...store(g, 'vue'))}${lesson('Une page préparée à l’avance', 'À chaque événement, ce service met à jour la page « Mes commandes » du client. Quand on la lui demande, elle est déjà prête.')}`,
  base: (g, a) => html`${head('Tes données', a)}${stats([eur((g.fin.com || 0) * 2), 'de commissions par min'], [eur((g.fin.base || 0) * 2), 'de coût par min'])}${table(g)}<a class="act" href="#finances"><span>Voir les finances</span></a>`,
};
export const table = g => html`<div class="whr">${where(g).map(([a, b, bad]) => html`<div class=${bad ? 'bad' : ''}><b>${a}</b><span>${b}</span></div>`)}</div>`;
export function panel3(g, ui, a) {
  const k = ui.panel?.startsWith('y-') && ui.panel.slice(2); if (!k || !g.c3 || !T[k] || (!['vil', 'gps', 'res', 'base'].includes(k) && !g.c3.nodes[k])) return nothing;
  return html`<section class="card panel" aria-label="Détail">${T[k](g, a)}</section>`;
}

/* ---------- atelier : une suite de questions à choix ---------- */
const QCM = {
  kv: { n: 'Atelier clé/valeur', L: E.HASH, intro: 'Chaque position est rangée sous un numéro de 0 à 99, calculé à partir du numéro du scooter. Quatre serveurs se partagent ces numéros.', t: 'Ta base clé/valeur est prête', p: 'Une demande ne concerne qu’un serveur. Et quand on en ajoute un, seuls ses voisins bougent. C’est pour ça que cette base grandit si bien.', b: 'Installer la base' },
  arm: { n: 'Atelier des processeurs', L: E.CHIPS, intro: 'Pour chaque tâche, choisis le processeur qui fera le travail avec le moins d’électricité.', t: 'Chacun sa spécialité', p: 'Le GPU pour les calculs simples et répétés, le CPU pour le reste, et des CPU ARM quand ton programme le permet.', b: 'Installer les processeurs' },
  vert: { n: 'Atelier énergie', L: E.GREEN, intro: 'Tu vas déménager ta salle de serveurs. À toi de choisir.', t: 'Ta salle a trouvé sa place', p: 'Du soleil, du vent, une fibre, et des maisons à chauffer.', b: 'Déménager la salle' },
  prim: { n: 'Atelier de l’ordre', L: E.SEQ, intro: 'Trois historiques. Linéarisable : un point dans chaque rectangle suffit à tout expliquer. Séquentiel : tout le monde voit le même ordre, mais parfois en retard.', t: 'La carte peut être en retard', p: 'Un léger retard ne gêne personne, tant que la carte ne revient jamais en arrière. La cohérence séquentielle suffit.', b: 'Installer la copie primaire' },
  dispo: { n: 'Atelier de la coupure', L: E.CAP, intro: 'Un centre est coupé des autres. Pour chaque donnée, que doit-il faire en attendant ?', t: 'À chaque donnée sa règle', p: 'Refuser, c’est choisir la cohérence : on appelle ça un système CP. Répondre quand même, c’est choisir la disponibilité : un système AP. Tu peux avoir les deux dans la même appli.', b: 'Ouvrir les paniers' },
  vect: { n: 'Atelier des vecteurs', L: E.VEC, intro: 'Chaque panier porte trois compteurs : combien d’ajouts il a vus de chaque centre.', t: 'Tu sais lire un vecteur', p: 'Partout plus grand ou égal : il remplace l’autre. Sinon, il y a conflit, et il faudra les réunir.', b: 'Installer les compteurs' },
  watch: { n: 'Atelier de la sonnette', L: E.WATCHQ, intro: 'Tu poses une sonnette sur une note du tableau : « préviens-moi si elle change ».', t: 'Tu sais poser une sonnette', p: 'Elle dit que ça a changé, elle ne sonne qu’une fois, et on la repose en relisant.', b: 'Installer les sonnettes' },
  ensemble: { n: 'Atelier de la majorité', L: E.ENSQ, intro: 'Comme pour tes copies au chapitre 5, le tableau continue tant que plus de la moitié de ses serveurs marchent.', t: 'Trois serveurs pour commencer', p: 'Pour survivre à f pannes, il faut 2f + 1 serveurs. Trois suffisent pour une panne.', b: 'Installer trois serveurs' },
  filev: { n: 'Atelier de la file', L: E.FILEQ, intro: 'Chaque ouvrier a créé une note avec un numéro qui augmente. Le plus petit numéro a le droit d’écrire.', t: 'La file est prête', p: 'Un numéro chacun, et on surveille seulement celui de devant.', b: 'Installer la file' },
  grouper: { n: 'Atelier map et reduce', L: E.MRQ, intro: 'Les lecteurs lisent des lignes et envoient des messages. Les compteurs reçoivent ces messages. À toi de décider ce qu’ils se disent.', t: 'Tu as écrit map et reduce', p: 'map : pour chaque ligne, envoyer « quartier, 1 ». reduce : pour chaque quartier, additionner. Tout ce qui porte la même étiquette va au même compteur.', b: 'Installer les compteurs' },
  compter: { n: 'Atelier de la moyenne', L: E.AVGQ, intro: 'Deux lecteurs ont vu des clients de la Gare. L’un la nuit, l’autre le jour.', t: 'Un résumé qui ne perd rien', p: 'La moyenne ne suffit pas, il faut aussi le nombre. Pour une somme, un minimum ou un maximum, le résultat seul suffit.', b: 'Envoyer aussi le nombre' },
  marge: { n: 'Atelier du classement', L: E.TOPQ, intro: 'Voici ce que deux lecteurs ont compté, en milliers de clients.', t: 'Une marge pour ne rien oublier', p: 'Chaque lecteur envoie un peu plus que demandé, et le compteur fait le vrai classement.', b: 'Envoyer quatre rues' },
  lots: { n: 'Atelier de la fenêtre', L: E.WINQ, intro: 'L’écran doit dire où les clients attendent maintenant. Encore faut-il compter la bonne chose.', t: 'Une fenêtre qui avance', p: 'Un petit calcul toutes les quelques secondes, sur les derniers clients seulement.', b: 'Installer les petits lots' },
  marques: { n: 'Atelier du repère', L: E.MARKQ, intro: 'Le flot de clients ne s’arrête jamais. Pourtant, il faut sauvegarder les totaux, et savoir où reprendre.', t: 'Tu sais où poser le repère', p: 'Une photo de tous les totaux au même repère, et un journal pour relire la suite. Chaque client est compté une seule fois.', b: 'Installer les repères' },
  tiroirs: { n: 'Atelier des tiroirs', L: E.LSMQ, intro: 'Il y a trop de points pour la mémoire. Ils vont sur un disque rapide, un SSD.', t: 'Des petits tiroirs triés', p: 'On écrit vite, on range plus tard, et on n’envoie que ce qui est nouveau.', b: 'Installer les tiroirs' },
  partage: { n: 'Atelier des carrés pareils', L: E.PAGEQ, intro: 'Tes VM utilisent souvent le même système. Une bonne partie de leur mémoire a donc exactement le même contenu.', t: 'Tu sais trouver les doublons', p: 'Calculer un numéro, vérifier pour de vrai, puis garder un seul carré. Les VM ne voient aucune différence.', b: 'Lancer la recherche' },
  droits: { n: 'Atelier des droits', L: E.DROITQ, intro: 'Trois programmes tournent sur ta machine. Pour chacun, décide ce qu’il a le droit de faire.', t: 'Chacun a juste ce qu’il lui faut', p: 'Quand un programme est piégé, le pirate n’obtient que les droits de ce programme. Moins il en a, moins c’est grave.', b: 'Installer ces droits' },
  chiffre: { n: 'Atelier des clés', L: E.CLEQ, intro: 'Chiffrer, c’est fermer un message avec une clé. Encore faut-il choisir la bonne méthode.', t: 'Le bon mélange', p: 'Deux clés pour faire connaissance, puis une seule clé secrète pour aller vite.', b: 'Installer le chiffrement' },
  attest: { n: 'Atelier de la preuve', L: E.PREUVEQ, intro: 'L’hôpital veut confier sa clé au coffre. Dans quel ordre faire les choses ?', t: 'D’abord la preuve, ensuite la clé', p: 'Le processeur mesure le programme, puis signe cette mesure. L’hôpital vérifie les deux, et envoie sa clé seulement après.', b: 'Installer l’attestation' },
  filtre: { n: 'Atelier du filtre', L: E.FILQ, intro: 'Chaque bloc a une empreinte, un numéro calculé à partir de son contenu. La liste de toutes les empreintes est sur le disque, et la lire prend du temps.', t: 'Un filtre qui évite des lectures', p: '« Jamais vu » : c’est sûr, on écrit. « Peut-être » : on vérifie. Le filtre peut se tromper, mais jamais dans le mauvais sens.', b: 'Installer le filtre' },
  doc: { n: 'Atelier des familles', L: E.FAMILIES, intro: 'Il existe plusieurs familles de bases. Pour chaque donnée, choisis celle qui lui va le mieux.', t: 'À chaque donnée sa famille', p: 'Tu n’installes maintenant que la base de documents, pour les menus. Les autres familles t’attendent dans ton carnet.', b: 'Installer la base de documents' },
};
export function qcm(w, done, close, change) {
  const Z = QCM[w.k], L = Z.L, Q = L[w.i]; if (!Q) return html`<h1>${Z.t}</h1><p>${rich(Z.p)}</p><div class="btns"><button class="buy" @click=${done}>${Z.b}</button></div>`;
  const ok = w.v === Q.ok;
  return html`<div class="count">${Z.n}, question ${w.i + 1} sur ${L.length}</div>${w.i ? nothing : html`<p>${rich(Z.intro)}</p>`}<h1>${Q.q.replace(/ ([?:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')}</h1>
    ${Q.bar ? html`<div class="hb">${Q.bar.map(([n, s, r, x]) => html`<div class=${x ? 'new' : ''} style="flex-grow:${s}"><b>${n}</b><small>${r}</small></div>`)}</div>` : nothing}
    ${Q.fig ? trace(Q.fig) : nothing}${Q.vec ? html`<div class="vos">${Q.vec.map((v, i) => html`<div class="vo"><b>Panier ${'AB'[i]}</b>${v.map((x, j) => html`<span>${E.SITE['r' + j]} <strong>${x}</strong></span>`)}</div>`)}</div>` : nothing}
    ${Q.file ? html`<div class="fq">${Q.file.map(([n, t, x], i) => html`<div class=${x ? 'bad' : i ? '' : 'on'}><b>${n}</b><small>${t}</small></div>`)}</div>` : nothing}
    ${Q.two ? html`<div class="two7">${Q.two.map(([n, l]) => html`<div><b>${n}</b>${l.map((x, i) => html`<span class=${Q.cut && i >= Q.cut ? 'no' : ''}>${x}</span>`)}</div>`)}</div>` : nothing}
    <div class="seg pick ${Q.tall ? 'tall' : ''} ${Q.a.length > 4 ? 'two' : ''}">${Q.a.map((x, i) => html`<button class="${w.v === i ? 'on' : ''} ${w.v === i && ok ? 'yes' : ''}" aria-pressed=${w.v === i} ?disabled=${ok} @click=${change(() => (w.v = i))}>${Array.isArray(x) ? html`${x[0]}<small>${x[1]}</small>` : x}</button>`)}</div>
    ${w.v == null ? nothing : html`<div class="lesson ${ok ? 'good' : 'warn'}"><b>${ok ? 'C’est ça' : 'Pas tout à fait'}</b><p>${rich(ok ? Q.yes : Q.no)}</p></div>`}
    <div class="btns">${ok ? html`<button class="buy" @click=${change(() => { w.i++; w.v = null; })}>${w.i + 1 < L.length ? 'Question suivante' : 'Terminer'}</button>` : nothing}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
