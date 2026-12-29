// Petits schémas « qui est posé sur quoi ». Du haut (ce que tu utilises) vers le bas (la machine).
import { html, nothing } from 'lit-html';
const a = t => ['app', t], o = t => ['os', t], h = t => ['hyp', t], w = t => ['hw', t], z = t => ['off', t], row = (...x) => ({ row: x }), box = (t, ...x) => ({ box: t, in: x }), ar = t => ({ ar: t });

export const SCH = {
  serveur: { c: [{ r: [row(a('Courses'), a('Paiements')), o('Système d’exploitation : Linux'), w('Matériel : ton serveur')] }], n: 'Les deux programmes sont posés sur le même système. S’il s’arrête, ils s’arrêtent tous les deux.' },
  modes: { c: [{ r: [a('Programme : mode non privilégié'), ar('ordre interdit : trap'), o('Noyau : mode privilégié'), w('Matériel')] }], n: 'Le programme n’a pas le droit de toucher au matériel. Il passe toujours par le noyau.' },
  vm: { c: [{ r: [row(box('VM 1', a('Courses'), o('Système invité')), box('VM 2', a('Paiements'), o('Système invité'))), h('Hyperviseur'), w('Matériel : ton serveur')] }], n: 'Chaque VM a son propre système, appelé système invité. L’hyperviseur les sépare et partage le matériel.' },
  gens: { c: [
    { t: '1. Réécriture binaire', r: [o('Système invité normal'), ar('chaque ordre est relu'), h('Hyperviseur : il traduit'), w('Processeur')], p: 'Lent, mais rien à modifier' },
    { t: '2. Paravirtualisation', r: [o('Système invité modifié'), ar('il demande : hypercall'), h('Hyperviseur : il répond'), w('Processeur')], p: 'Rapide, mais système spécial' },
    { t: '3. Par le matériel', r: [o('Système invité normal'), ar('presque tout passe'), h('Hyperviseur : si besoin'), w('Processeur : il surveille')], p: 'Rapide, et rien à modifier' }] },
  iaas: { c: [{ t: 'Ton travail', r: [a('Tes programmes'), o('Le système de chaque VM')] }, { t: 'Le travail du fournisseur', r: [h('Hyperviseur'), w('Serveurs, disques, réseau')] }], n: 'En IaaS, la limite passe juste sous le système : tout ce qui est dans la VM est à toi.' },
  imagevm: { c: [{ r: [a('Image : système et programme déjà installés'), ar('copiée à chaque démarrage'), row(o('VM 3'), o('VM 4'), o('VM 5'))] }] },
  ct: { c: [
    { t: 'Avec des VM', r: [row(box('VM', a('Paiements'), o('Système')), box('VM', a('SMS'), o('Système'))), h('Hyperviseur'), w('Matériel')], p: 'Un système par programme' },
    { t: 'Avec des conteneurs', r: [row(box('Conteneur', a('Paiements')), box('Conteneur', a('SMS'))), o('Un seul système, un seul noyau'), w('Matériel, ou une VM')], p: 'Un système pour tout le monde' }] },
  ns: { c: [{ t: 'Ce que voit Paiements', r: [a('Paiements'), z('rien d’autre')] }, { t: 'Ce que voit SMS', r: [a('SMS'), z('rien d’autre')] }, { t: 'Ce que voit le noyau', r: [a('Paiements'), a('SMS')] }] },
  cg: { c: [{ t: 'Sans limite', m: [['Paiements', 78, 'bad'], ['SMS', 22, 'app']], p: 'Les paiements prennent tout, la VM s’arrête' }, { t: 'Avec une limite', m: [['Paiements', 34, 'app'], ['SMS', 26, 'app'], ['Libre', 40, 'off']], p: 'Au pire, seuls les paiements s’arrêtent' }], n: 'La barre représente la mémoire de la VM.' },
  img: { c: [{ r: [z('Couche où le conteneur écrit, ajoutée au lancement'), a('ADD : ton code, refait en 2 s'), o('RUN : Python installé, gardé'), w('FROM : Ubuntu, gardé')] }], n: 'Ton code change à chaque version. En le mettant au-dessus, tout ce qui est dessous reste en place.' },
  swarm: { c: [{ r: [h('Manager : « il me faut 3 copies de Courses »'), ar('il répartit'), row(box('Machine 1', a('Courses'), a('SMS')), box('Machine 2', a('Courses'), a('Paiements')), box('Machine 3', a('Courses')))] }], n: 'Si la machine 3 tombe, le manager redémarre sa copie sur la 1 ou la 2.' },
  // chapitre 2
  paas: { c: [
    { t: 'Chez toi', r: [a('Programme'), a('Système'), a('Machine virtuelle'), a('Serveur')] },
    { t: 'IaaS : tu loues une VM', r: [a('Programme'), a('Système'), w('Machine virtuelle'), w('Serveur')] },
    { t: 'PaaS : tu loues une plateforme', r: [a('Programme'), w('Système'), w('Machine virtuelle'), w('Serveur')] }], n: 'En vert, ce qui est à ta charge. En gris, ce que fait le fournisseur.' },
  lambda: { c: [{ r: [z('Une photo arrive'), ar('la plateforme lance une copie'), a('Fonction : réduire la photo'), ar('elle rend le résultat et s’arrête'), z('Photo réduite')] }] },
  worker: { c: [
    { t: 'Avant', r: [z('Client : il attend'), ar('commande'), ['bad', 'Site : fabrique la facture, puis répond']], p: 'Le client attend tout le travail' },
    { t: 'Avec un worker', r: [z('Client : réponse tout de suite'), ar('commande'), a('Site : répond et note la facture'), ar('file d’attente'), o('Worker : fabrique la facture')], p: 'Le travail long se fait après' }] },
  soa: { c: [{ r: [h('Annuaire (UDDI)'), ar('le client y trouve le service'), row(z('Client'), a('Service, décrit en WSDL')), ar('ils se parlent en SOAP'), w('HTTP')] }] },
  rest: { c: [{ t: 'Le verbe : que faire ?', r: [a('POST'), a('GET'), a('PATCH'), a('DELETE')] }, { t: 'L’adresse : avec quoi ?', r: [o('/livraisons'), o('/livraisons/12'), o('/livraisons/12'), o('/livraisons/12')] }, { t: 'Le sens', r: [z('Créer'), z('Lire'), z('Modifier'), z('Supprimer')] }] },
  richardson: { c: [{ t: 'Niveau 0', r: [z('Une seule adresse, POST pour tout')] }, { t: 'Niveau 1', r: [w('Une adresse par chose')] }, { t: 'Niveau 2', r: [a('+ les bons verbes')] }, { t: 'Niveau 3', r: [a('+ des liens dans la réponse')] }] },
  jeton: { c: [
    { t: 'Le site retient ses clients', r: [z('Client connu de la copie 1'), ar('arrive sur la copie 2'), ['bad', 'Copie 2 : « qui es-tu ? »']], p: 'Il faut toujours revenir à la même copie' },
    { t: 'Le client a un jeton', r: [z('Client avec son jeton'), ar('arrive n’importe où'), row(a('Copie 1'), a('Copie 2'))], p: 'Toutes les copies se valent' }] },
  idem: { c: [
    { t: 'Sans numéro', r: [z('« Livre-moi »'), z('« Livre-moi »'), ar('le site voit deux commandes'), ['bad', 'Deux scooters']] },
    { t: 'Avec un numéro', r: [z('« Demande A7 : livre-moi »'), z('« Demande A7 : livre-moi »'), ar('le site a déjà vu A7'), a('Un seul scooter')] }] },
  monolithe: { c: [{ r: [box('Un seul programme : ton site', row(a('Commandes'), a('Paiement')), row(a('Livreurs'), a('Messages'))), ar('une seule base'), w('Toutes les données')] }], n: 'Pour changer un seul carré, il faut redémarrer tout le cadre.' },
  micro: { c: [
    { t: 'Avant : un monolithe', r: [box('Site', row(a('Commandes'), a('Paiement')), row(a('Livreurs'), a('Messages'))), w('Une seule base de données')] },
    { t: 'Après : des microservices', r: [row(box('Service', a('Commandes'), w('Données')), box('Service', a('Paiement'), w('Données'))), row(box('Service', a('Livreurs'), w('Données')), box('Service', a('Messages'), w('Données')))] }] },
  cube: { c: [
    { t: 'X : copier', r: [row(a('Paiement'), a('Paiement'))], p: 'La même chose, plusieurs fois' },
    { t: 'Y : découper', r: [row(a('Paiement'), o('Factures'))], p: 'Un programme par métier' },
    { t: 'Z : partager', r: [row(w('Clients A à M'), w('Clients N à Z'))], p: 'Un morceau des données chacun' }] },
  gateway: { c: [
    { t: 'Appel direct', r: [z('Appli du client'), ar('elle connaît chaque adresse'), row(a('Commandes'), a('Livreurs'), a('Paiement'))], p: 'Un service déménage, l’appli casse' },
    { t: 'Avec une gateway', r: [z('Appli du client'), ar('une seule adresse'), h('API Gateway'), ar('elle connaît les autres'), row(a('Commandes'), a('Livreurs'), a('Paiement'))], p: 'L’appli ne voit pas les changements' }] },
  sync: { c: [
    { t: 'Synchrone', r: [a('Commandes'), ar('appelle, puis attend'), ['bad', 'Messages : en panne'], z('Tout est bloqué')] },
    { t: 'Asynchrone', r: [a('Commandes'), ar('annonce, puis continue'), h('Canal'), ar('plus tard'), a('Messages')] }] },
  bus: { c: [{ r: [a('Commandes'), ar('publie « commande payée »'), h('Canal'), ar('une copie pour chaque abonné'), row(a('Livreurs'), a('Messages'), a('Factures'))] }], n: '« Commandes » ne sait pas qui écoute. Si un abonné est en panne, ses événements l’attendent.' },
  mesh: { c: [{ r: [row(box('Ensemble', a('Commandes'), h('Proxy')), box('Ensemble', a('Paiement'), h('Proxy'))), ar('seuls les proxys se parlent, et ils réessaient'), w('Control plane : règle les proxys et rassemble leurs mesures')] }] },
  // chapitre 3
  bloc: { c: [
    { t: 'Disque temporaire', r: [a('Commandes, dans une VM'), box('Serveur physique', ['bad', 'Disque : effacé à l’arrêt'])] },
    { t: 'Disque persistant', r: [a('Commandes, dans une VM'), ar('par le réseau'), box('Service de stockage', a('Disque : toujours là'))] }] },
  acid: { c: [
    { t: 'Sans transaction', r: [a('1. Retirer 20 € au client'), z('Panne'), ['bad', '2. Jamais fait : l’argent a disparu']] },
    { t: 'Avec une transaction', r: [a('1. Retirer 20 € au client'), z('Panne'), o('Annulé : comme si rien n’avait commencé')] }] },
  repl: { c: [{ r: [row(z('Écritures'), z('Lectures')), row(h('Primaire'), row(a('Secondaire'), a('Secondaire'))), ar('le primaire recopie chaque écriture vers les secondaires')] }] },
  shard: { c: [{ r: [z('Commande 101'), ar('hachage de 101'), h('Proxy : « c’est pour le morceau 2 »'), row(w('Morceau 1'), a('Morceau 2'), w('Morceau 3'))] }], n: 'Les morceaux 1 et 3 ne sont pas dérangés.' },
  hash: { c: [
    { t: 'Quatre serveurs', r: [row(w('S1 : 0 à 24'), w('S2 : 25 à 49'), w('S3 : 50 à 74'), w('S4 : 75 à 99'))] },
    { t: 'Un de plus', r: [row(w('S1 : 0 à 24'), o('S2 : 25 à 41'), a('S5 : 42 à 57'), o('S3 : 58 à 74'), w('S4 : 75 à 99'))] }], v: 1, n: 'S5 prend des numéros à ses voisins, S2 et S3. S1 et S4 ne bougent pas.' },
  objet: { c: [
    { t: 'Avant', r: [z('Client'), a('Service'), ['bad', 'Base SQL : elle lit la photo']], p: 'La photo traverse tout' },
    { t: 'Avec un stockage objet', r: [z('Client, avec l’adresse de la photo'), ar('téléchargement direct'), a('Stockage objet')], p: 'Ni le service ni la base ne travaillent' }] },
  familles: { c: [{ r: [row(box('Base SQL', a('Commandes')), box('Clé/valeur', a('Positions')), box('Objets', a('Photos')), box('Documents', a('Menus')))] }] },
  dropbox: { c: [
    { t: 'La liste, dans la base SQL', r: [o('Vidéo : 1, 2, 7, 4')], p: 'Petite, et toujours exacte' },
    { t: 'Les morceaux, dans le stockage objet', r: [row(w('1'), w('2'), z('3'), w('4'), a('7'))], p: 'Gros, et jamais modifiés' }], n: 'Le morceau 7 remplace le 3. Les autres n’ont pas été renvoyés.' },
  agregat: { c: [{ r: [row(box('Service Commandes', a('Commande 101'), z('client : n° 7')), box('Service Clients', a('Client 7'), z('nom, adresse'))), ar('entre les deux : un numéro et des événements, jamais un accès direct')] }] },
  double: { c: [{ r: [a('1. Écrire la commande dans la base'), ['bad', 'Panne ici : la commande existe, personne ne le sait'], z('2. Prévenir les autres services')] }] },
  es: { c: [
    { t: 'Garder le résultat', r: [w('Commande 101 : livrée')], p: 'On ne sait pas comment on en est arrivé là' },
    { t: 'Garder l’histoire', r: [a('101 : créée'), a('101 : payée'), a('101 : livrée')], p: 'On relit, et on retrouve tout' }] },
  cqrs: { c: [
    { t: 'Modifier', r: [z('Client : « je commande »'), a('Commandes'), ar('événement')], p: 'Prévient la vue à chaque changement' },
    { t: 'Lire', r: [z('Client : « mes commandes »'), o('Vue client : page déjà prête')], p: 'Une seule lecture' }] },
  // chapitre 4
  charge: { c: [
    { t: 'Toujours 5 VM', r: [a('Midi : 5 utiles'), ['bad', 'Nuit : 4 payées pour rien']] },
    { t: 'Toujours 1 VM', r: [['bad', 'Midi : des clients refusés'], a('Nuit : 1 utile')] },
    { t: 'Autant que nécessaire', r: [a('Midi : 5 VM'), a('Nuit : 1 VM')] }] },
  vertical: { c: [
    { t: 'Vertical : plus gros', r: [box('Serveur', a('VM, deux fois plus grosse'))], p: 'Immédiat, mais limité par le serveur' },
    { t: 'Horizontal : plus nombreux', r: [row(a('VM'), a('VM'), a('VM'))], p: 'Va très loin, mais il faut démarrer' }] },
  balloon: { c: [
    { t: 'Avant', m: [['VM 1', 2, 'app'], ['VM 2', 4, 'os']] },
    { t: 'Le ballon gonfle dans la VM 2', m: [['VM 1', 2, 'app'], ['VM 2', 2, 'os'], ['Ballon', 2, 'hyp']] },
    { t: 'L’hyperviseur donne sa place à la VM 1', m: [['VM 1', 4, 'app'], ['VM 2', 2, 'os']] }], v: 1, n: 'Chaque barre est la mémoire du serveur. Aucune VM n’a redémarré.' },
  boucle: { c: [{ r: [a('Tes VM'), ar('observer : occupées à combien ?'), o('Déclencheur : faut-il agir ?'), ar('oui'), h('Décision : combien de VM ?'), ar('agir : ajouter ou retirer'), a('Tes VM')] }] },
  asg: { c: [{ t: 'Pour les clients', r: [z('Clients'), o('Répartiteur'), row(a('VM'), a('VM'), z('+ VM'))] }, { t: 'Pour décider', r: [w('CloudWatch : mesure'), ar('alarme'), h('Règle : seuils et cooldown'), ar('ajoute ou retire'), z('+ VM')] }] },
  cycle: { c: [{ r: [o('La règle veut retirer la VM'), h('En attente : plus de nouveaux clients'), ar('elle finit ses demandes'), z('Éteinte')] }] },
  proactif: { c: [
    { t: 'Réactif', r: [z('Midi : la foule arrive'), ['bad', 'Alarme, les VM démarrent'], a('VM prêtes, un peu tard')] },
    { t: 'Proactif', r: [h('11 h : midi approche'), o('Les VM démarrent'), a('Midi : VM prêtes')] }] },
  conso: { c: [
    { t: 'Avant', r: [row(box('Serveur 1', a('VM')), box('Serveur 2', a('VM')), box('Serveur 3', a('VM')))], p: 'Trois serveurs allumés' },
    { t: 'Après', r: [row(box('Serveur 1', a('VM'), a('VM')), box('Serveur 2', a('VM')), box('Serveur 3', z('Éteint')))], p: 'Deux serveurs allumés' }] },
  proportion: { c: [
    { t: 'Vitesse fixe', r: [w('Aucun travail : 110 W'), w('À fond : 205 W')] },
    { t: 'Vitesse à la demande', r: [a('Aucun travail : 55 W'), a('À fond : 140 W')] }], n: 'Les watts de tes serveurs, dans le jeu.' },
  vert: { c: [
    { t: 'Déplacer les watts', r: [a('Éoliennes'), ar('longues lignes électriques'), w('Serveurs en ville')] },
    { t: 'Déplacer les bits', r: [a('Éoliennes et serveurs'), ar('une fibre'), z('Clients en ville')] }] },
  // chapitre 5
  georep: { c: [
    { t: 'Un seul centre', r: [row(z('Village'), z('Plage'), z('Montagne')), ar('tous vers le même'), ['bad', 'Centre du village : en panne']] },
    { t: 'Trois centres', r: [row(z('Village'), z('Plage'), z('Montagne')), ar('chacun vers le plus proche'), row(['bad', 'Copie'], a('Copie'), a('Copie'))] }] },
  tous: { c: [
    { t: 'Répondre tout de suite', r: [o('Plage : écrit « Léa »'), a('« C’est bon »'), ['bad', 'Montagne : encore « Sam »']], p: 'Rapide, mais une copie se trompe' },
    { t: 'Attendre tout le monde', r: [o('Plage : écrit « Léa »'), row(o('Village : Léa'), o('Montagne : Léa')), a('« C’est bon »')], p: 'Plus lent, mais toujours juste' }] },
  quorum: { c: [
    { t: 'Écrire « Léa »', r: [row(a('Village'), a('Plage'), z('Montagne'))], p: 'Deux centres ont la nouvelle valeur' },
    { t: 'Lire', r: [row(z('Village'), a('Plage'), w('Montagne'))], p: 'La plage est dans les deux groupes : elle connaît la réponse' }] },
  horo: { c: [
    { t: 'Le dernier arrivé gagne', r: [row(box('Village', z('Léa'), o('Sam')), box('Plage', z('Sam'), a('Léa')))], p: 'Sam d’un côté, Léa de l’autre' },
    { t: 'Le plus récent gagne', r: [row(box('Village', z('Léa, 12 h 01'), o('Sam, 12 h 02')), box('Plage', o('Sam, 12 h 02'), z('Léa, 12 h 01')))], p: 'Sam des deux côtés' }] },
  prim: { c: [{ r: [h('Village : primaire, carte 41'), ar('envoie ses changements, dans l’ordre'), row(a('Plage : carte 40'), a('Montagne : carte 39'))] }], n: 'Les copies ont du retard, mais ne reviennent jamais en arrière.' },
  causal: { c: [
    { t: 'Sans ordre', r: [['bad', '« Oui, tout à fait ! »'], z('« Il prend les chiens ? »')] },
    { t: 'Causal', r: [a('« Il prend les chiens ? »'), a('« Oui, tout à fait ! »')] }], n: 'Ce qui s’affiche à la montagne, de haut en bas.' },
  cap: { c: [
    { t: 'CP : refuser', r: [row(a('Majorité : répond'), ['bad', 'Isolé : refuse'])], p: 'Toujours juste. Réservations, argent.' },
    { t: 'AP : répondre', r: [row(a('Majorité : répond'), a('Isolé : répond'))], p: 'Toujours ouvert. Paniers, carte.' }] },
  anneau: { c: [{ r: [row(w('Serveur 1'), a('Serveur 2'), o('Serveur 3'), o('Serveur 4')), ar('puis on revient au serveur 1 : c’est un anneau')] }], n: 'Une clé tombe sur le serveur 2. Ses copies vont sur les deux suivants, 3 et 4.' },
  vecteurs: { c: [
    { t: 'Remplacer', r: [z('Village 2, Plage 0'), a('Village 3, Plage 1')], p: 'Le second a tout vu : il gagne' },
    { t: 'Conflit', r: [['bad', 'Village 3, Plage 1'], ['bad', 'Village 2, Plage 2']], p: 'Chacun a vu quelque chose que l’autre ignore' }] },
  crdt: { c: [{ r: [row(box('Panier de la plage', a('Pizza'), a('Salade')), box('Panier de la montagne', a('Pizza'), o('Soupe'))), ar('on garde tout'), row(a('Pizza'), a('Salade'), o('Soupe'))] }] },
  transaction5: { c: [
    { t: 'Deux gestes séparés', r: [z('Léa 100, Sam 20'), ['bad', 'Léa 80, Sam 20 : il manque 20 €'], a('Léa 80, Sam 40')] },
    { t: 'Une transaction', r: [z('Léa 100, Sam 20'), ar('tout d’un coup, ou rien'), a('Léa 80, Sam 40')] }] },
  coord: { c: [
    { t: 'Un seul maître', r: [a('Maître'), ar('donne le travail'), row(o('Worker'), o('Worker'))], p: 'Simple, mais s’il tombe, tout s’arrête' },
    { t: 'Un maître et un remplaçant', r: [row(a('Maître'), z('Remplaçant')), ar('se surveillent'), row(o('Worker'), o('Worker'))], p: 'Deux maîtres si le câble est coupé' },
    { t: 'Un service de coordination', r: [w('Service commun'), ar('dit qui est maître'), row(a('Maître'), z('Remplaçant')), row(o('Worker'), o('Worker'))], p: 'Tout le monde lit la même information' }] },
  znodes: { c: [{ r: [w('/ : la racine'), row(a('/chef : « Chef A »'), box('/ouvriers', o('ouvrier-1'), o('ouvrier-2'), o('ouvrier-3')), box('/verrou', h('verrou-04'), h('verrou-05')))] }], n: 'Les notes sont rangées comme des dossiers. Une note peut en contenir d’autres.' },
  ephemere: { c: [
    { t: 'Il répond', r: [o('Chef A : « je suis là »'), a('/chef : « Chef A »')], p: 'La note reste' },
    { t: 'Il se tait', r: [['bad', 'Chef A : …'], z('/chef : effacée')], p: 'Après quatre secondes' },
    { t: 'La place est libre', r: [o('Chef B : « c’est moi »'), a('/chef : « Chef B »')], p: 'Le premier qui écrit gagne' }] },
  election: { c: [{ r: [row(o('Chef A : crée /chef'), o('Chef B : crée /chef')), ar('le tableau les traite l’un après l’autre'), row(a('Chef A : accepté'), ['bad', 'Chef B : la note existe déjà'])] }], n: 'Le Chef B surveille la note, et réessaiera quand elle disparaîtra.' },
  groupe: { c: [
    { t: 'Trois ouvriers', r: [box('/ouvriers', a('ouvrier-1'), a('ouvrier-2'), a('ouvrier-3'))] },
    { t: 'L’ouvrier 2 tombe', r: [box('/ouvriers', a('ouvrier-1'), z('effacée'), a('ouvrier-3'))] },
    { t: 'Un nouveau arrive', r: [box('/ouvriers', a('ouvrier-1'), a('ouvrier-3'), o('ouvrier-4'))] }], n: 'La liste des notes, c’est la liste des présents.' },
  watch6: { c: [
    { t: 'Demander sans arrêt', r: [z('Du neuf ? Non.'), z('Du neuf ? Non.'), z('Du neuf ? Non.'), a('Du neuf ? Oui !')], p: 'Beaucoup de questions pour rien' },
    { t: 'Surveiller', r: [o('Lire et poser une sonnette'), ar('rien, tant que rien ne change'), a('« Ça a changé »'), o('Relire et reposer la sonnette')], p: 'Un message, au bon moment' }] },
  ensemble6: { c: [
    { t: 'Écrire', r: [w('Machine'), a('Leader'), ar('attend une majorité'), row(o('Follower : d’accord'), z('Follower'))], p: 'Deux accords sur trois suffisent' },
    { t: 'Lire', r: [w('Machine'), ar('un seul serveur répond'), row(z('Leader'), a('Follower'), z('Follower'))], p: 'Rapide, mais parfois en retard' }] },
  filev6: { c: [
    { t: 'Un seul verrou', r: [a('/verrou est libéré'), ar('tout le monde est réveillé'), row(o('Un gagne'), ['bad', 'Pour rien'], ['bad', 'Pour rien'])] },
    { t: 'Des numéros', r: [a('verrou-04 a fini'), ar('réveille le suivant'), row(o('verrou-05'), z('verrou-06'), z('verrou-07'))], p: 'Chacun surveille le numéro devant lui' }] },
  pret6: { c: [
    { t: '1. Effacer « prêt »', r: [z('prêt : effacée'), o('Prix : 3, 3, 3')], p: 'Plus personne ne lit' },
    { t: '2. Changer les prix', r: [z('prêt : effacée'), row(a('4'), a('4'), o('3'))], p: 'À moitié changés, mais personne ne les voit' },
    { t: '3. Recréer « prêt »', r: [a('prêt'), a('Prix : 4, 4, 4')], p: 'Tout le monde peut lire' }] },
  surplace: { c: [
    { t: 'Tout rassembler', r: [w('Tout le fichier'), ar('voyage par le réseau'), ['bad', 'Une machine : mémoire pleine']] },
    { t: 'Lire sur place', r: [row(box('Lecteur 1', w('Morceau 1')), box('Lecteur 2', w('Morceau 2')), box('Lecteur 3', w('Morceau 3')))], p: 'Chacun lit son propre disque' }] },
  mapreduce: { c: [
    { t: '1. Couper', r: [w('Morceau 1'), w('Morceau 2')], p: 'partition' },
    { t: '2. Lire', r: [row(a('Gare, 1'), o('Port, 1')), row(a('Gare, 1'), a('Gare, 1'))], p: 'map' },
    { t: '3. Regrouper', r: [a('Gare : 1, 1, 1'), o('Port : 1')], p: 'shuffle' },
    { t: '4. Additionner', r: [a('Gare, 3'), o('Port, 1')], p: 'reduce' }], n: 'Tout ce qui parle de la Gare se retrouve au même endroit.' },
  combiner: { c: [
    { t: 'Sans résumé', r: [o('Lecteur 1'), row(a('Gare, 1'), a('Gare, 1'), a('Gare, 1'), a('Gare, 1')), ar('quatre envois')] },
    { t: 'Avec résumé', r: [o('Lecteur 1'), a('Gare, 4'), ar('un seul envoi')] }], n: 'Le total final est le même.' },
  moyennes: { c: [
    { t: 'Moyenne des moyennes', r: [row(z('Jour : 4 min'), z('Nuit : 14 min')), ar('(4 + 14) / 2'), ['bad', '9 min']] },
    { t: 'Avec le nombre', r: [row(a('8 clients × 4 min'), a('1 client × 14 min')), ar('(32 + 14) / 9'), a('5,1 min')] }], n: 'Huit clients de jour pèsent plus qu’un client de nuit.' },
  execution7: { c: [{ r: [h('Maître : donne les morceaux et surveille'), row(box('Lecteurs (map)', a('Lit son morceau'), w('Écrit sur son disque')), box('Compteurs (reduce)', a('Vont chercher leurs quartiers'), w('Écrivent le rapport')))] }], n: 'Les données ne passent jamais par le maître. Il ne fait que distribuer le travail.' },
  stragglers: { c: [
    { t: 'Sans copie', m: [['Lent', 100, 'bad']], p: 'Tout le monde attend la fin' },
    { t: 'Avec une copie', m: [['Lent : arrêté', 62, 'off'], ['Copie', 38, 'app']], p: 'La copie part plus tard, mais finit avant' }], n: 'La barre représente le temps passé sur le dernier morceau.' },
  topk: { c: [
    { t: 'Trois premières', r: [row(box('Lecteur 1', a('Lilas'), a('Moulin'), a('Bassin'), z('Forge')), box('Lecteur 2', a('Lilas'), a('Moulin'), a('École'), z('Forge')))], p: 'Forge n’est envoyée par personne' },
    { t: 'Une de plus', r: [row(box('Lecteur 1', a('Lilas'), a('Moulin'), a('Bassin'), o('Forge')), box('Lecteur 2', a('Lilas'), a('Moulin'), a('École'), o('Forge')))], p: 'Forge est comptée, et arrive troisième' }] },
  kmeans: { c: [{ r: [w('Relire tout le fichier'), ar('map'), a('Relier chaque client à la station la plus proche'), ar('reduce'), o('Mettre chaque station au milieu de ses clients'), ar('une station a bougé ? on recommence')] }] },
  // chapitre 8
  rdd: { c: [
    { t: 'MapReduce', r: [w('Disque'), ar('lire'), a('Tour 1'), ar('écrire, relire'), w('Disque'), ar('lire'), a('Tour 2')], p: 'Le disque à chaque tour' },
    { t: 'Spark', r: [w('Disque'), ar('lire une fois'), o('Mémoire : 4 parts'), row(a('Tour 1'), a('Tour 2'), a('Tour 3'))], p: 'Ensuite, tout est en mémoire' }] },
  paresse: { c: [
    { t: 'Noter : transformations', r: [z('Garde la nuit'), z('Garde le Port'), z('Garde les longues attentes')], p: 'Rien n’est calculé' },
    { t: 'Demander : une action', r: [a('Compte'), ar('Spark lit toute la recette'), o('Un seul passage : nuit + Port + attente + compter')], p: 'Là, il se met au travail' }] },
  lignage: { c: [{ r: [row(box('Part 1', w('Courses'), ar('nuit'), a('Résultat')), box('Part 2', w('Courses'), ar('nuit'), a('Résultat')), box('Part 3', w('Courses'), ar('nuit, refait'), ['bad', 'Perdu']))] }], n: 'Pour retrouver la part 3, on repart de ses courses sur le disque et on refait la même étape.' },
  pagerank8: { c: [
    { t: '1. Partager', r: [a('Marché : 1 point'), ar('deux flèches'), row(o('Gare : + 0,5'), o('Port : + 0,5'))] },
    { t: '2. Additionner', r: [o('La Gare reçoit 1 + 0,5 + 0,5 = 2'), ar('0,15 + 0,85 × 2'), a('Gare : 1,85')] },
    { t: '3. Recommencer', r: [a('Avec les nouveaux points'), ar('ça bouge encore ?'), z('Sinon, on s’arrête')] }] },
  microlots: { c: [{ r: [w('Les clients arrivent sans arrêt'), ar('un lot toutes les 3 secondes'), row(z('Lot 1'), a('Lot 2'), a('Lot 3'), a('Lot 4')), ar('fenêtre : les 3 derniers lots'), o('Ce que montre l’écran')] }], n: 'Au lot suivant, la fenêtre avance : le lot 2 sort, le lot 5 entre.' },
  flink: { c: [
    { t: 'Micro-batch', r: [row(z('client'), z('client'), z('client')), ar('on attend la fin du lot'), a('Un petit calcul')], p: 'Environ une seconde' },
    { t: 'Un par un', r: [z('client'), ar('tout de suite'), a('Compter')], p: 'Encore moins' }] },
  pression8: { c: [{ r: [row(w('Journal : garde la suite'), o('Lecture : s’arrête'), ['bad', 'Compteur : plein'])], }], n: 'Les clients vont de gauche à droite. Le signal « attends » remonte de droite à gauche.' },
  execution8: { c: [
    { t: 'Ce que tu écris', r: [w('Lire'), ar(''), o('Trier par quartier'), ar(''), a('Compter')] },
    { t: 'Ce qui tourne', r: [row(w('Lire 1'), w('Lire 2')), ar('chaque quartier va toujours au même'), row(a('Compter 1'), a('Compter 2'), a('Compter 3'), a('Compter 4'))] }], n: 'Le Job Manager place ces tâches sur les machines.' },
  instantanes: { c: [
    { t: '1. Un repère arrive', r: [row(['hyp', 'Lecture 1 : repère'], w('Lecture 2 : client')), ar(''), o('Compteur : fait patienter la lecture 1')], p: 'Alignement' },
    { t: '2. Les deux sont là', r: [row(['hyp', 'Lecture 1 : repère'], ['hyp', 'Lecture 2 : repère']), ar(''), a('Compteur : photo du total')], p: 'Puis tout repart' }], n: 'Après une panne : on remet la photo, et on relit le journal après le repère.' },
  rocks: { c: [{ r: [a('Petite liste en mémoire'), ar('pleine : triée, puis écrite d’un coup'), row(o('Tiroir 3, le plus récent'), o('Tiroir 2'), o('Tiroir 1')), ar('réunis de temps en temps'), w('Un grand tiroir')] }], n: 'On cherche de haut en bas : la première valeur trouvée est la plus récente.' },
  ballon9: { c: [
    { t: 'Avant', m: [['Système', 4, 'os'], ['Programmes', 4, 'app'], ['Vide', 4, 'off']], p: '12 Go pris' },
    { t: 'Avec le ballon', m: [['Système', 4, 'os'], ['Programmes', 4, 'app']], p: '8 Go pris, 4 Go rendus' }], n: 'Le ballon se gonfle dans la partie vide, et l’hyperviseur la donne à une autre VM.' },
  puma: { c: [
    { t: 'Sans', r: [a('VM'), ar('lent'), w('Disque')] },
    { t: 'Avec Puma', r: [a('VM'), ar('rapide'), h('Mémoire libre d’une autre machine')], p: 'Le disque ne sert que la première fois' }] },
  tps: { c: [{ r: [row(o('Page de la VM 1'), o('Page de la VM 2')), ar('même hash, puis même contenu'), h('Une seule page en mémoire')] }], n: 'Le hash évite de comparer toutes les pages entre elles. La vérification évite de se tromper.' },
  tables9: { c: [{ r: [row(box('VM 1', a('Son adresse')), box('VM 2', a('Son adresse'))), ar('table de l’hyperviseur'), h('La vraie page, partagée')] }], n: 'Chaque VM croit avoir sa page à elle.' },
  cow9: { c: [
    { t: 'Tout le monde lit', r: [row(a('VM 1'), a('VM 2'), a('VM 3')), ar(''), h('Page commune')] },
    { t: 'La VM 3 écrit', r: [row(a('VM 1'), a('VM 2'), a('VM 3')), ar(''), row(h('Page commune'), o('Copie de la VM 3'))], p: 'Les deux autres ne voient rien' }] },
  ext3: { c: [{ r: [row(box('Image de Namur', a('blocs 1, 2, 3')), box('Image de Liège', a('blocs 1, 2, 4'))), ar(''), row(h('Bloc 1 : utilisé 2 fois'), h('Bloc 2 : utilisé 2 fois'), w('Bloc 3'), w('Bloc 4'))] }], n: 'Six blocs dans les fichiers, quatre seulement sur le disque.' },
  livedfs: { c: [
    { t: '« Jamais vu »', r: [a('Bloc'), ar(''), h('Filtre, en mémoire'), ar(''), w('On l’écrit')], p: 'Aucune lecture du disque' },
    { t: '« Peut-être »', r: [a('Bloc'), ar(''), h('Filtre, en mémoire'), ar(''), o('Liste, sur le disque'), ar(''), w('On partage, ou on écrit')], p: 'Une lecture, pour être sûr' }] },
  migre9: { c: [{ r: [row(box('Machine 1', z('VM arrêtée')), box('Machine 2', a('VM qui redémarre'))), ar('toute la mémoire passe par le réseau')] }], n: 'La VM emporte son système, ses programmes et ses connexions.' },
  precopie9: { c: [
    { t: 'Arrêt puis copie', m: [['VM coupée', 10, 'bad']], p: 'Simple, mais long' },
    { t: 'Pré-copie', m: [['Tour 1', 6, 'hw'], ['2', 2, 'hw'], ['3', 1, 'hw'], ['', 1, 'bad']], p: 'Coupée seulement à la fin' },
    { t: 'À la demande', m: [['', 1, 'bad'], ['La VM tourne au ralenti', 9, 'off']], p: 'Coupée au début, puis lente' }], n: 'En rouge, la VM ne répond plus. Le temps passe de gauche à droite.' },
  frein9: { c: [
    { t: 'Sans frein', m: [['Tour 1', 4, 'hw'], ['Tour 2', 4, 'hw'], ['Tour 3', 4, 'hw'], ['…', 2, 'hw']], p: 'Chaque tour est aussi long' },
    { t: 'Avec frein', m: [['Tour 1', 4, 'hw'], ['2', 1.4, 'hw'], ['', 0.7, 'bad'], ['Fini', 8, 'off']], p: 'Les tours raccourcissent' }] },
  confiance10: { c: [
    { t: 'Ce que croit le fournisseur', r: [['bad', 'Le programme du client'], ['bad', 'Son système'], a('Hyperviseur, matériel, équipe')], p: 'Il se protège du client' },
    { t: 'Ce que doit croire le client', r: [a('Son programme'), o('Son système'), o('Hyperviseur, matériel, équipe')], p: 'Il n’a pas le choix' },
    { t: 'Ce qu’il voudrait croire', r: [a('Son programme'), a('Le processeur'), ['bad', 'Et rien d’autre']], p: 'C’est le but d’une enclave' }], n: 'Vert : on fait confiance. Jaune : on y est obligé. Rouge : on ne fait pas confiance.' },
  menaces10: { c: [{ r: [row(a('VM 1'), a('VM 2'), a('VM 3')), ar('canal auxiliaire entre VM, évasion vers le bas'), h('Hyperviseur'), ar('l’administrateur peut tout y faire'), w('Processeur, RAM, disques, réseau'), ar('vol, écoute des câbles')] }], n: 'Chaque étage a ses attaques.' },
  iam10: { c: [
    { t: 'Avant', r: [a('Site public'), ar('tout lire'), row(z('Heures de visite'), ['bad', 'Dossiers'])] },
    { t: 'Après', r: [a('Site public'), ar('heures de visite seulement'), row(z('Heures de visite'), h('Dossiers : refusé'))] }] },
  crypto10: { c: [
    { t: 'Une clé secrète (AES)', r: [a('Texte'), ar('fermé avec la clé secrète'), w('x7#k2'), ar('ouvert avec la même clé'), a('Texte')], p: 'Rapide' },
    { t: 'Deux clés (RSA)', r: [a('Texte'), ar('fermé avec la clé publique de Bob'), w('q9%m4'), ar('ouvert avec la clé privée de Bob'), a('Texte')], p: 'Lent, mais rien à partager en secret' }] },
  etats10: { c: [{ t: 'Au repos', r: [a('Disque : chiffré')], p: 'AES, BitLocker' }, { t: 'En transit', r: [a('Réseau : chiffré')], p: 'TLS, IPsec, VPN' }, { t: 'En cours d’utilisation', r: [['bad', 'Mémoire : en clair']], p: 'Le problème de ce chapitre' }], n: 'Le chiffrement classique protège avant et après le calcul, jamais pendant.' },
  mac10: { c: [
    { t: 'MAC', r: [row(a('Message'), o('Code')), ar('même clé secrète des deux côtés'), h('Même code : intact')], p: 'Entre deux personnes' },
    { t: 'Signature', r: [row(a('Message'), o('Signature')), ar('faite avec la clé privée d’Alice'), h('Vérifiée avec sa clé publique')], p: 'Tout le monde peut vérifier' }] },
  canaux10: { c: [{ r: [row(box('VM de l’hôpital', a('Utilise sa clé')), box('VM voisine', ['bad', 'Mesure des temps'])), ar('même cœur, même mémoire rapide'), w('Cache du processeur : garde des traces')] }], n: 'La voisine ne lit pas la clé. Elle la déduit des traces.' },
  interne10: { c: [{ r: [row(box('VM 1', a('Dossiers ouverts')), box('VM 2', a('Dossiers ouverts'))), h('Hyperviseur'), ar('copie de la mémoire'), ['bad', 'Administrateur']] }], n: 'Celui qui contrôle l’hyperviseur voit la mémoire de toutes les VM.' },
  homo10: { c: [{ t: 'Chez l’hôpital', r: [a('2 et 3'), ar('chiffrer'), w('x7# et q4%')] }, { t: 'Dans le cloud', r: [w('x7# et q4%'), ar('additionner sans ouvrir'), w('m9&')] }, { t: 'Chez l’hôpital', r: [w('m9&'), ar('déchiffrer'), a('5')] }], n: 'Le cloud a fait le calcul, sans jamais voir ni 2, ni 3, ni 5.' },
  cryptdb10: { c: [{ r: [row(box('Chez l’hôpital', a('Programme'), ar('question normale'), o('Traducteur, avec les clés')), box('Chez toi', w('Base SQL ordinaire'), z('Que des signes')))] }], n: 'Entre les deux, seules des questions et des réponses chiffrées circulent.' },
  oignon10: { c: [
    { t: 'Oignon Égalité', r: [box('RND : rien', box('DET : égalité', box('JOIN : jointure', a('Léa'))))] },
    { t: 'Oignon Ordre', r: [box('RND : rien', box('OPE : ordre, tri', box('OPE-JOIN', a('34 ans'))))] },
    { t: 'À part', r: [box('SEARCH : mots', a('Léa')), box('HOM : sommes', a('34'))] }], n: 'On enlève les couches de l’extérieur vers l’intérieur, jamais plus que nécessaire.' },
  sgx10: { c: [
    { t: 'Sans enclave', r: [o('Programme'), o('Système de la VM'), o('Hyperviseur'), o('Processeur')], p: 'Quatre choses à croire' },
    { t: 'Avec une enclave', r: [a('Programme du coffre'), ['bad', 'Système de la VM'], ['bad', 'Hyperviseur'], a('Processeur')], p: 'Plus que deux' }], n: 'Ce qui est en rouge peut être piégé : il ne verra que de la mémoire chiffrée.' },
  requete10: { c: [
    { t: 'Dehors', r: [w('Requête chiffrée'), ar('ECall'), z('…'), ar('retour'), w('Réponse chiffrée')] },
    { t: 'Dans l’enclave', r: [a('1. Copier la requête'), a('2. Vérifier le MAC'), a('3. Déchiffrer'), o('4. Traiter en clair'), a('5. Chiffrer, ajouter un MAC')] }] },
  mesure10: { c: [
    { t: 'Le bon programme', r: [a('Programme'), ar('empreinte de chaque page'), w('4c1e'), h('Mesure attendue')] },
    { t: 'Le programme modifié', r: [['bad', 'Programme changé'], ar('empreinte de chaque page'), w('90b7'), z('Refusé')] }] },
  local10: { c: [{ r: [row(a('Enclave A : veut prouver'), a('Enclave B : veut vérifier')), ar('A demande un rapport, B demande la clé'), w('Processeur : seul à avoir la clé')] }], n: 'Le rapport contient la mesure de A, protégée par un MAC. Seul ce processeur a pu le faire.' },
  attest10: { c: [{ r: [w('Processeur : mesure le programme'), ar('signe avec sa clé gravée'), row(o('Mesure 4c1e'), o('Signature')), ar(''), h('L’hôpital vérifie les deux'), ar('seulement maintenant'), a('Il envoie la clé des dossiers')] }], n: 'Le bon ordre : la mesure, la preuve, puis les secrets.' },
  tee10: { c: [
    { t: 'Intel SGX', r: [a('Une enclave'), ['bad', 'Système'], ['bad', 'Hyperviseur']], p: 'Très peu de code à croire' },
    { t: 'AMD SEV-SNP, Intel TDX', r: [a('Toute la VM, avec son système'), ['bad', 'Hyperviseur']], p: 'Rien à modifier' },
    { t: 'Arm TrustZone', r: [a('Un « monde sécurisé »'), ['bad', 'Le système normal']], p: 'Téléphones, objets' }], n: 'Vert : dans la zone de confiance. Rouge : dehors.' },
};
const node = x => (Array.isArray(x) ? html`<div class="sc k-${x[0]}">${x[1]}</div>` : x.row ? html`<div class="sr">${x.row.map(node)}</div>` : x.box ? html`<div class="sb"><small>${x.box}</small>${x.in.map(node)}</div>` : html`<div class="sa">${x.ar}</div>`);
export const schema = (k, on) => { const s = SCH[k]; return s ? html`<figure class="sch">
  <div class="sg ${s.v ? 'v' : ''}">${s.c.map((c, i) => html`<div class="sco ${on === i + 1 ? 'on' : ''}">${c.t ? html`<b>${c.t}</b>` : nothing}${c.m ? html`<div class="smem">${c.m.map(([t, q, k]) => html`<div class="sc k-${k}" style="flex:${q} 1 0">${t}</div>`)}</div>` : c.r.map(node)}${c.p ? html`<p>${c.p}</p>` : nothing}</div>`)}</div>${s.n ? html`<figcaption>${s.n}</figcaption>` : nothing}</figure>` : nothing; };
