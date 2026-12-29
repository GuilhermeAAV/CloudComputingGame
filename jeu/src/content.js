// Tous les textes : objectifs, moments d'explication, fil de l'histoire et carnet. Source : ta synthèse, chapitre 1.
// Règle : le lecteur ne connaît rien au cloud. Une fenêtre = un problème (pb), une solution (so), ce que ça change (ga).
// Les mots du lexique sont reconnus tout seuls ; [mot|clé] force un lien. Le détail va dans le carnet, pas dans les fenêtres.

import { CARDS4, GOALS4, NOTES4, SHOP4, STORY4 } from './content4.js';
import { CARDS5, GOALS5, NOTES5, SHOP5, STORY5 } from './content5.js';
import { CARDS6, GOALS6, NOTES6, SHOP6, STORY6 } from './content6.js';
import { CARDS7, GOALS7, NOTES7, SHOP7, STORY7 } from './content7.js';
import { CARDS8, GOALS8, NOTES8, SHOP8, STORY8 } from './content8.js';
import { CARDS9, GOALS9, NOTES9, SHOP9, STORY9 } from './content9.js';
import { CARDS10, GOALS10, NOTES10, SHOP10, STORY10 } from './content10.js';
import { CARDS3, GOALS3, NOTES3, SHOP3, STORY3 } from './content3.js';
import { CARDS2, GOALS2, NOTES2, SHOP2, STORY2 } from './content2.js';

const GOALS1 = {
  premiere: { t: 'Envoie ta première course', d: 'Un client attend. Clique sur « Envoyer ».' },
  taxi2: { t: 'Achète un deuxième taxi', d: 'Continue les courses pour gagner de quoi le payer.' },
  vingt: { t: 'Transporte 8 clients', d: 'Ceux qui attendent trop longtemps s’en vont.', n: s => [s.paid, 8] },
  serveur: { t: 'Achète un serveur', d: 'Cet ordinateur enverra les taxis à ta place.' },
  carte: { t: 'Accepte la carte bancaire', d: 'Installe le programme « Paiements » sur ton serveur : +25 % par course.' },
  panne: { t: 'Garde ton serveur en marche', d: 'Surveille-le. S’il s’arrête, redémarre-le.' },
  hyperviseur: { t: 'Sépare tes deux programmes', d: 'Pour qu’un bug n’arrête plus tout, coupe ton serveur en deux avec un hyperviseur.' },
  generation: { t: 'Rends l’hyperviseur plus rapide', d: 'Il occupe un tiers du processeur. Clique sur « Hyperviseur » dans le schéma et choisis une version plus rapide.' },
  cloud: { t: 'Trouve de la place ailleurs', d: 'Ton serveur est presque plein. Ouvre un compte cloud pour louer des machines.' },
  louer: { t: 'Loue une VM pour les courses', d: 'Elle partagera le travail avec ton serveur. Choisis un type de machine, puis place-la.' },
  image: { t: 'Crée une image de VM', d: 'Tes prochaines VM démarreront avec tout déjà installé.' },
  sms: { t: 'Préviens les clients par SMS', d: 'Le programme « SMS » aura sa propre VM.' },
  conteneurs: { t: 'Passe aux conteneurs', d: 'Une VM entière pour les SMS, c’est trop. Des conteneurs peuvent partager la même.' },
  ranger: { t: 'Mets deux programmes dans la même VM', d: 'Clique sur la VM des paiements, ajoute-lui un conteneur, puis surveille-la.' },
  limites: { t: 'Limite la mémoire', d: 'Fixe un maximum à chaque conteneur, pour qu’aucun ne prenne tout.' },
  dockerfile: { t: 'Livre la correction du bug', d: 'Le programme « Paiements » est réparé. Emballe la nouvelle version dans une image Docker.' },
  orchestrer: { t: 'Installe un orchestrateur', d: 'Quand une machine tombe, il replace tes conteneurs tout seul.' },
  match: { t: 'Soir de match', d: 'Pas plus d’un client perdu sur dix.' },
  fin: { t: 'Chapitre 1 terminé', d: 'Tes taxis roulent tout seuls. Prochaine étape : livrer aussi des repas.' },
};

// « p » : simple récit. « pb / so / ga » : problème, solution, ce que ça change. « s » : schéma. « c » : pages du carnet ouvertes.
const CARDS1 = {
  bienvenue: { t: 'Un taxi, et c’est tout', i: 'taxi', p: ['Tu ouvres ta compagnie de taxis. Des clients appellent, tu leur envoies ton taxi, ils paient à l’arrivée.', 'Au début, tu fais tout à la main. Quand tu n’y arriveras plus, tu ajouteras des machines. Chaque nouveauté sera expliquée au moment où tu en as besoin.', 'Si un mot est souligné en pointillés, clique dessus pour savoir ce qu’il veut dire. Le jeu se met en pause pendant que tu lis.'], b: 'Commencer' },
  debordement: { t: 'Tu ne suis plus', i: 'server', bad: 1, pb: 'Les clients appellent plus vite que tu ne cliques. Ceux qui attendent trop s’en vont, et ta note baisse.', so: 'Achète un serveur. C’est un ordinateur qui reste allumé jour et nuit pour répondre à des demandes. Un programme installé dessus, « Courses », choisira les taxis à ta place.' },
  serveur: { t: 'Ton premier serveur', i: 'server', c: ['serveur'], so: 'Ton serveur est un ordinateur, avec Linux comme système d’exploitation. Le programme « Courses » tourne dessus.', ga: 'Les courses partent toutes seules. Dans le schéma, chaque rond est un client qui demande un taxi. Si le serveur s’arrête, tu pourras toujours les envoyer à la main.', go: 'systeme' },
  carte: { t: 'Un deuxième programme', i: 'pay', s: 'serveur', so: 'Le programme « Paiements » encaisse les cartes bancaires. Tu l’as installé sur ton serveur, à côté de « Courses ».', ga: 'Tu gagnes 25 % de plus par course. Mais les deux programmes partagent maintenant la même mémoire et le même [système|os].' },
  crash1: { t: 'Tout s’est arrêté', i: 'server', bad: 1, pb: 'Le programme « Paiements » a un bug : il prend de la mémoire et ne la rend jamais. Quand il n’en est plus resté, le serveur entier s’est arrêté, et « Courses » avec.', so: 'Redémarre le serveur. Ensuite, il faudra séparer les deux programmes, pour que l’un ne puisse plus arrêter l’autre.', go: 'systeme' },
  evite1: { t: 'Panne évitée de justesse', i: 'server', pb: 'Le programme « Paiements » a un bug : il prend de la mémoire et ne la rend jamais. Sans toi, il aurait arrêté le serveur entier, et « Courses » avec.', so: 'Tu ne peux pas surveiller ça jour et nuit. Il faut séparer les deux programmes, pour que l’un ne puisse plus arrêter l’autre.' },
  hyperviseur: { t: 'Deux ordinateurs dans un seul', i: 'hv', c: ['vm', 'hyperviseur'], s: 'vm', pb: 'Un bug dans « Paiements » pouvait arrêter « Courses », parce que les deux partageaient le même [système|os].', so: 'Un hyperviseur. Ce logiciel découpe ton serveur en plusieurs faux ordinateurs, appelés machines virtuelles, ou VM. Chaque VM a son propre système.', ga: '« Courses » est dans une VM, « Paiements » dans une autre. Si l’une s’arrête, l’autre continue.' },
  lent: { t: 'L’hyperviseur ralentit tout', i: 'hv', bad: 1, c: ['generations'], pb: 'L’hyperviseur empêche tes VM de se gêner. Le tien s’y prend de la façon la plus lente : il relit les ordres de chaque VM et remplace les [ordres dangereux|priv]. Un tiers du processeur part là-dedans.', so: 'Il existe deux façons plus rapides. Clique sur « Hyperviseur » dans le schéma pour les comparer.' },
  gen2: { t: 'Paravirtualisation', i: 'hv', s: 'gens', on: 2, c: ['generations'], pb: 'Ton premier hyperviseur devait relire tous les ordres de tes VM.', so: 'On a remplacé le [système|os] installé dans chaque VM par une version qui sait qu’elle est dans une VM. Pour toucher au matériel, elle demande directement à l’hyperviseur.', ga: 'L’hyperviseur ne prend plus que 12 % du processeur. En échange, il faut cette version spéciale du système dans chaque VM.' },
  gen3: { t: 'Le processeur s’en occupe', i: 'hv', s: 'gens', on: 3, c: ['generations'], pb: 'Ton premier hyperviseur devait relire tous les ordres de tes VM.', so: 'Les processeurs récents sont faits pour les VM. Le tien repère lui-même les [ordres dangereux|priv] et prévient l’hyperviseur.', ga: 'L’hyperviseur ne prend plus que 5 % du processeur, et tes VM gardent un [système|os] normal.' },
  crash2: { t: 'Cette fois, les courses continuent', i: 'vm', p: ['Le bug de « Paiements » est revenu, mais seule sa VM s’est arrêtée. Avant, tout le serveur serait tombé : c’est ce qu’on appelle l’isolation.', 'Redémarre la VM des paiements pour accepter de nouveau les cartes.'], go: 'systeme' },
  plein: { t: 'Ton serveur est plein', i: 'server', bad: 1, pb: 'Tes deux VM se partagent un seul vrai processeur, et il travaille déjà au maximum.', so: 'Au lieu d’acheter un deuxième serveur, tu peux louer des machines à une entreprise qui en a des milliers. C’est ça, le cloud.' },
  cloud: { t: 'Louer au lieu d’acheter', i: 'cloud', c: ['iaas', 'securite'], s: 'iaas', so: 'Tu loues des VM à un fournisseur. Il s’occupe des vrais serveurs. Cette formule s’appelle Infrastructure-as-a-Service, ou IaaS.', ga: 'Tu paies à la minute et tu rends une VM quand tu n’en as plus besoin. Ce qui est dans la VM reste ton travail : le [système|os] et tes programmes.' },
  vmlouee: { t: 'Ta première VM louée', i: 'vm', c: ['instances'], so: 'Le fournisseur a trouvé de la place sur un de ses serveurs et y démarre ta VM. Elle fait tourner une copie de ton programme.', ga: 'Quand plusieurs machines ont le même programme, un répartiteur envoie chaque demande à l’une d’elles, tour à tour. Le travail est partagé.' },
  image: { t: 'Une VM toute prête à copier', i: 'image', c: ['imagevm'], pb: 'Chaque VM que tu loues démarre vide. Il faut 25 secondes pour y installer le [système|os] et ton programme.', so: 'Tu as copié le disque d’une VM déjà installée. Cette copie s’appelle une image de VM.', ga: 'Toutes les VM que tu loueras à partir de maintenant démarreront avec cette copie. Elles seront prêtes en 8 secondes.' },
  sms: { t: 'Un programme pour les SMS', i: 'sms', so: 'Le programme « SMS » prévient les clients quand leur taxi arrive. Il a sa propre VM, séparée des autres.', ga: 'Ta note monte plus vite. Mais ce programme ne fait presque rien, et il occupe quand même une VM entière.' },
  gaspillage: { t: 'Trop de place pour si peu', i: 'vm', bad: 1, pb: 'Dans chaque VM tourne un Linux complet, qui prend 1 Go de mémoire avant même que ton programme démarre. Pour un petit programme comme « SMS », c’est du gaspillage.', so: 'Les conteneurs séparent aussi les programmes, mais ils partagent un seul Linux.' },
  conteneurs: { t: 'Conteneurs', i: 'docker', c: ['conteneur', 'namespaces'], s: 'ct', pb: 'Une VM par programme, c’était un [système|os] entier à chaque fois.', so: 'Un conteneur enferme un programme avec ses fichiers. Le programme croit être seul, mais tous les conteneurs d’une VM partagent le même Linux.', ga: 'Tu peux mettre plusieurs programmes dans une seule VM, et un conteneur démarre en 2 secondes.', go: 'systeme' },
  crash3: { t: 'Le voisin a pris toute la mémoire', i: 'docker', bad: 1, pb: 'Les conteneurs d’une même VM ne se voient pas, mais ils puisent dans la même mémoire. Le bug de « Paiements » a tout pris, et la VM entière s’est arrêtée.', so: 'Redémarre la VM. Ensuite, il faudra fixer un maximum de mémoire à chaque conteneur.', go: 'systeme' },
  evite3: { t: 'Panne évitée de justesse', i: 'docker', pb: 'Les conteneurs d’une même VM ne se voient pas, mais ils puisent dans la même mémoire. Le bug de « Paiements » allait tout prendre et arrêter la VM entière.', so: 'Il faut fixer un maximum de mémoire à chaque conteneur.' },
  limites: { t: 'À chacun sa part', i: 'limits', c: ['cgroups'], s: 'cg', pb: 'Un seul conteneur pouvait prendre toute la mémoire de la VM.', so: 'Linux sait fixer un maximum à chaque conteneur. Cette fonction s’appelle cgroups.', ga: 'Si « Paiements » dépasse son maximum, son conteneur s’arrête, et lui seul.' },
  crash4: { t: 'Un seul conteneur touché', i: 'docker', p: ['Le bug est encore revenu. « Paiements » a atteint son maximum de mémoire et son conteneur s’est arrêté. Les autres programmes n’ont rien senti.', 'Clique sur « Paiements », en rouge dans le schéma, pour relancer ce conteneur.'], go: 'systeme' },
  image2: { t: 'Le bug est corrigé', i: 'image', c: ['dockerimage', 'dockercli'], so: 'Tu as construit une image Docker : un paquet avec ton programme et tout ce qu’il lui faut pour tourner. Le conteneur « Paiements » démarre maintenant à partir de ce paquet.', ga: 'Le même paquet marche partout, sur ton ordinateur comme dans le cloud. Et « Paiements » ne prend plus toute la mémoire.' },
  hote: { t: 'Une de tes VM a disparu', i: 'cloud', bad: 1, pb: 'Chez le fournisseur, le vrai serveur qui portait cette VM est tombé en panne. La VM et ses conteneurs ont disparu.', so: 'Tu peux remettre ces conteneurs à la main sur une autre VM. Mais un orchestrateur peut le faire à ta place, tout de suite et à toute heure.', go: 'systeme' },
  compose: { t: 'Un bouton pour tout relancer', i: 'orch', c: ['orchestration'], so: 'Docker Compose lit un fichier qui décrit tes conteneurs, et les démarre tous d’un coup.', ga: 'C’est pratique, mais il ne gère qu’une seule machine. Tu en as plusieurs : il te faut un outil qui sache choisir entre elles.' },
  orchestrateur: { t: 'Tes conteneurs se gèrent seuls', i: 'orch', c: ['orchestration'], s: 'swarm', pb: 'Quand une machine tombait, tu devais replacer ses conteneurs toi-même.', so: 'Un orchestrateur. Tu lui dis combien de copies tu veux de chaque programme, et il choisit les machines.', ga: 'Si une copie disparaît, il en démarre une autre ailleurs. Clique sur « Orchestrateur », au-dessus du schéma, pour changer le nombre de copies.', go: 'systeme' },
  match: { t: 'Soir de match', i: 'taxi', p: ['Le stade est plein. À la sortie, tout le monde voudra un taxi en même temps.', 'Prépare-toi : plus de taxis, plus de machines, plus de copies de tes programmes. Puis lance la soirée. Tu réussis si tu perds moins d’un client sur dix.'] },
  matchperdu: { t: 'Trop de clients perdus', i: 'taxi', bad: 1, p: ['Regarde où ça a bloqué : une machine en rouge dans le schéma, ou plus aucun taxi libre dans ta flotte.', 'Renforce ce point et recommence quand tu veux.'] },
  fin: { t: 'Chapitre 1 terminé', i: 'orch', p: ['Tu es parti d’un taxi envoyé à la main. Maintenant, tes programmes tournent sur plusieurs machines et se relancent tout seuls.', 'Dans ton carnet, « Le fil de l’histoire » résume le chemin : à chaque étape, un problème et sa solution. C’est le meilleur résumé avant de te tester.', 'Quand tu es prêt, le chapitre 2 commence depuis l’encadré « Objectif ».'], b: 'Super' },
};

// Le fil conducteur : chaque concept répond à un problème. « k » : les fenêtres qui l'ont fait apparaître.
const STORY1 = [
  { pb: 'Trop de clients pour tout faire à la main', so: 'Un serveur', n: 'serveur', k: ['serveur'] },
  { pb: 'Un bug dans un programme arrête aussi les autres', so: 'Des machines virtuelles', n: 'vm', k: ['hyperviseur'] },
  { pb: 'L’hyperviseur ralentit tes machines virtuelles', so: 'Une génération plus rapide', n: 'generations', k: ['gen2', 'gen3'] },
  { pb: 'Ton serveur est plein', so: 'Le cloud', n: 'iaas', k: ['cloud'] },
  { pb: 'Chaque nouvelle VM est longue à préparer', so: 'Une image de VM', n: 'imagevm', k: ['image'] },
  { pb: 'Un système entier pour un tout petit programme', so: 'Des conteneurs', n: 'conteneur', k: ['conteneurs'] },
  { pb: 'Un conteneur prend toute la mémoire des autres', so: 'Des limites, avec cgroups', n: 'cgroups', k: ['limites'] },
  { pb: 'Livrer une nouvelle version sans tout réinstaller', so: 'Une image Docker', n: 'dockerimage', k: ['image2'] },
  { pb: 'Une machine tombe et il faut tout replacer', so: 'Un orchestrateur', n: 'orchestration', k: ['orchestrateur'] },
];

// Le carnet. « br » : en une phrase. « lived » : ce qui s'est passé dans le jeu. « p » et « s » : comment ça marche.
// « l », « tb », « code », « p2 » : ce qu'il faut retenir pour le cours. « q » : une question et sa réponse.
const NOTES1 = [
  { id: 'serveur', t: 'Matériel, système, programme', i: 'server', step: 'serveur', br: 'Un serveur, c’est trois étages : une machine, un système d’exploitation, et des programmes par-dessus.', lived: 'Ton serveur a remplacé tes clics. Puis un bug dans « Paiements » a tout arrêté, même « Courses ».', s: 'serveur',
    p: ['Le système d’exploitation partage déjà la machine entre les programmes. Chacun a l’impression d’avoir sa mémoire, ses fichiers et son accès au réseau. C’est une première forme de virtualisation.', 'Mais il n’y a qu’un seul système. S’il s’arrête, tous les programmes s’arrêtent avec lui.'],
    l: [['Virtualiser', 'montrer aux programmes des ressources qui ont l’air réelles, mais qui sont séparées du vrai matériel']],
    q: ['Que virtualise déjà un système classique pour ses programmes ?', 'La mémoire (mémoire virtuelle), le stockage (système de fichiers) et le réseau.'] },
  { id: 'vm', t: 'Machine virtuelle', i: 'vm', step: 'hyperviseur', br: 'Une machine virtuelle est un faux ordinateur à l’intérieur d’un vrai.', lived: 'Tu as mis « Courses » et « Paiements » dans deux VM. Le même bug n’a plus arrêté que les paiements.', s: 'vm',
    p: ['Imagine un immeuble. Le serveur est le bâtiment, et chaque VM est un appartement fermé à clé. Un dégât dans l’un ne touche pas les autres.', 'Chaque VM a son propre système d’exploitation : le système invité. Le vrai serveur, lui, s’appelle l’hôte.'],
    l: [['Ce que tu y gagnes', 'isolation, machines créées à la demande, déplacement d’un serveur à un autre (migration), paiement à l’usage'], ['Ce que le fournisseur y gagne', 'des gros serveurs mieux remplis, et des VM qu’il peut déplacer ou regrouper'], ['Le prix à payer', 'un système par VM à garder en mémoire et à mettre à jour, et une perte de vitesse']],
    q: ['Pourquoi ne pas simplement acheter un deuxième serveur ?', 'Il serait presque vide. Les VM séparent les programmes tout en remplissant mieux un seul serveur.'] },
  { id: 'hyperviseur', t: 'Hyperviseur', i: 'hv', step: 'hyperviseur', br: 'L’hyperviseur est le logiciel qui crée les VM et les empêche de se gêner.', lived: 'L’hyperviseur a coupé ton serveur en deux VM.', s: 'modes',
    p: ['Un programme est une suite d’ordres donnés au processeur. Certains sont dangereux, car ils touchent à toute la machine. On les appelle instructions privilégiées. Sans VM, seul le noyau a le droit de les utiliser.', 'Si un programme essaie quand même, le processeur l’arrête et prévient le noyau. Cette alarme s’appelle un trap.', 'Avec des VM, on ajoute un étage. Le noyau d’une VM n’a pas le droit de toucher au vrai matériel, sinon il gênerait les autres VM. Ses ordres dangereux arrivent donc à l’hyperviseur, qui décide.'],
    l: [['Instructions ordinaires', 'exécutées normalement, à pleine vitesse'], ['Instructions privilégiées', 'elles déclenchent un trap vers le système invité ou vers l’hyperviseur'], ['VMM', 'Virtual Machine Monitor, l’autre nom de l’hyperviseur']],
    q: ['Que se passe-t-il quand une VM exécute une instruction ordinaire ?', 'Rien de spécial : elle s’exécute normalement. Seules les instructions privilégiées provoquent un trap.'] },
  { id: 'generations', t: 'Trois générations d’hyperviseurs', i: 'hv', step: 'generation', br: 'Il y a trois façons de gérer les ordres dangereux d’une VM : les traduire, les demander poliment, ou laisser le processeur s’en charger.', lived: 'Ton premier hyperviseur prenait un tiers du processeur. Tu peux en choisir un plus rapide.', s: 'gens',
    p: ['1. L’hyperviseur relit les ordres de la VM et remplace ceux qui sont dangereux. La VM ne se doute de rien, mais c’est lent.', '2. On modifie le système invité pour qu’il demande lui-même de l’aide à l’hyperviseur. Cette demande s’appelle un hypercall. C’est rapide, mais il faut un système spécial.', '3. Le processeur a une fonction prévue pour les VM. Il repère les ordres dangereux et prévient l’hyperviseur. Le système invité reste normal.'],
    tb: [['', 'Pour', 'Contre'], ['1. Réécriture binaire', 'Bonne isolation, portabilité totale', 'Très lent : les instructions privilégiées sont émulées par un logiciel'], ['2. Paravirtualisation', 'Rapide, les VM peuvent collaborer', 'Il faut un système modifié par son éditeur'], ['3. Assistée par le matériel', 'Système non modifié', 'Trop de traps sans pilotes adaptés']],
    p2: ['Dans la vraie vie, on mélange la 3 et la 2 : le processeur gère les VM, et des pilotes paravirtualisés (comme virtio) accélèrent le disque et le réseau. Les fonctions des processeurs s’appellent Intel VT et AMD-V.'],
    q: ['Quelle génération demande un système invité modifié ?', 'La paravirtualisation : le système sait qu’il est dans une VM et envoie des hypercalls à l’hyperviseur.'] },
  { id: 'iaas', t: 'Le cloud et l’IaaS', i: 'cloud', step: 'cloud', br: 'L’IaaS, c’est louer des machines virtuelles au lieu d’acheter des serveurs.', lived: 'Ton serveur était plein. Tu as loué des VM au lieu d’en acheter un autre.', s: 'iaas',
    p: ['Tu loues des VM, des disques et du réseau. Le fournisseur s’occupe des vrais serveurs. Ce qui se trouve dans la VM, c’est toi : installer le système, le mettre à jour, lancer tes programmes.', 'Le fournisseur a des milliers de serveurs. Un logiciel, la plateforme de gestion, trouve lequel a de la place pour ta VM. Sans elle, chaque client devrait chercher lui-même.'],
    l: [['Rôle de la plateforme', 'choisir le serveur, surveiller, facturer'], ['« L’OS du cloud »', 'elle fait tourner des VM comme un système d’exploitation fait tourner des processus'], ['Exemples', 'OpenStack et OpenNebula (open source), Nutanix (commercial)']],
    q: ['En IaaS, qui met à jour le système de la VM ?', 'Toi. Le fournisseur gère le matériel et la virtualisation, pas ce qui se trouve dans la VM.'] },
  { id: 'instances', t: 'Types de VM et facture', i: 'vm', step: 'louer', br: 'On choisit une VM selon ce qu’elle va faire, et on paie trois choses : la machine, le stockage et le réseau.', lived: 'Tu as choisi un type de machine, et de l’argent part maintenant chaque minute.',
    p: ['Un programme qui calcule beaucoup a besoin de processeur. Un programme qui garde beaucoup de données sous la main a besoin de mémoire. Le fournisseur propose donc plusieurs modèles de VM, appelés types d’instance.'],
    l: [['Types', 'usage général, calcul, entrées-sorties, mémoire'], ['Le serveur', 'payé à l’heure ou à la minute'], ['Le stockage', 'payé par Go et par mois'], ['Le réseau', 'trafic entrant presque toujours gratuit ; trafic sortant payant, et moins cher au Go quand on en utilise beaucoup']],
    q: ['Quels sont les trois postes d’une facture IaaS ?', 'Le serveur, le stockage et le réseau (surtout le trafic sortant).'] },
  { id: 'imagevm', t: 'Image de VM', i: 'image', step: 'image', br: 'Une image de VM est la copie d’une machine déjà installée, prête à être démarrée autant de fois qu’on veut.', lived: 'Avant, chaque VM louée mettait 25 secondes à s’installer. Depuis ton image, 8 secondes suffisent.', s: 'imagevm',
    p: ['Installer une VM prend du temps : le système d’abord, ton programme ensuite. On le fait une seule fois, on copie le disque, et chaque nouvelle VM démarre à partir de cette copie.'],
    l: [['Contenu', 'des images de disque, plus des métadonnées'], ['Disques modifiables', '.VHD, .VDI, .QCOW2'], ['Disque en lecture seule', '.iso'], ['Formats d’échange', 'OVF/OVA ; Amazon utilise AMI'], ['Suspendre une VM', 'possible avec la plupart des hyperviseurs, mais on peut rarement la reprendre sur un autre hyperviseur']],
    q: ['De quoi est faite une image de VM ?', 'D’images de disque et de métadonnées.'] },
  { id: 'securite', t: 'Sécurité des VM', i: 'limits', step: 'cloud', br: 'Les VM sont bien séparées, mais pas parfaitement : elles partagent quand même un vrai serveur.', lived: 'Dans le cloud, tes VM tournent sur le même serveur que celles d’inconnus.',
    p: ['Deux attaques sont à connaître. Dans la première, le pirate se place sous ton système. Dans la seconde, il loue la VM d’à côté.'],
    l: [['Rootkit d’hyperviseur', 'un logiciel malveillant s’installe sous le système d’exploitation. Il a plus de pouvoir que le noyau, donc il est presque impossible à détecter.'], ['Attaque par colocation', 'une VM observe sa voisine sur le même serveur, grâce à une faille de l’hyperviseur ou à des traces laissées dans le cache du processeur.']],
    q: ['Pourquoi un rootkit d’hyperviseur est-il si difficile à repérer ?', 'Il est plus privilégié que le noyau : le système qu’il surveille ne peut pas le voir.'] },
  { id: 'conteneur', t: 'Conteneur', i: 'docker', step: 'conteneurs', br: 'Un conteneur sépare les programmes comme une VM, mais sans système d’exploitation en plus.', lived: 'Tu as mis plusieurs programmes dans la même VM, sans ajouter de système.', s: 'ct',
    p: ['Reprends l’immeuble. Une VM est un appartement complet, avec sa cuisine. Un conteneur est une chambre fermée dans une colocation : chacun est chez soi, mais tout le monde partage la même cuisine. Cette cuisine, c’est le noyau de Linux.', 'Il n’y a pas de système à démarrer, donc un conteneur est léger et rapide. En contrepartie, la séparation est moins solide.'],
    tb: [['', 'Machine virtuelle', 'Conteneur'], ['Ce qui sépare', 'Un faux matériel (émulation)', 'Les appels système'], ['Surcoût', 'Un système complet par VM', 'Très faible'], ['Systèmes possibles', 'N’importe lequel', 'Celui du noyau hôte'], ['Isolation', 'Forte', 'Plus faible : noyau et cache L3 partagés']],
    p2: ['On combine souvent les deux : la VM sépare le fournisseur du client, et le conteneur sépare le système du programme.'],
    q: ['Pourquoi l’isolation d’un conteneur est-elle plus faible ?', 'Tous les conteneurs partagent le même noyau (et le cache L3). Il y a plus d’endroits par où attaquer.'] },
  { id: 'namespaces', t: 'namespaces : ne pas se voir', i: 'docker', step: 'conteneurs', br: 'Les namespaces cachent à un conteneur tout ce qui n’est pas à lui.', lived: '« SMS » et « Paiements » tournaient dans la même VM sans savoir que l’autre existait.', s: 'ns',
    p: ['C’est une fonction du noyau Linux. Chaque conteneur ne voit que ses propres programmes, ses fichiers et son réseau. Il croit avoir la machine pour lui.', 'Mais se cacher ne suffit pas : deux conteneurs qui ne se voient pas utilisent quand même la même mémoire.'],
    l: [['Ce qui est caché', 'les processus, les fichiers, le réseau et la mémoire partagée des autres']],
    q: ['namespaces ou cgroups : lequel cache les processus des autres ?', 'Les namespaces. Les cgroups, eux, limitent les ressources.'] },
  { id: 'cgroups', t: 'cgroups : ne pas tout prendre', i: 'limits', step: 'limites', br: 'Les cgroups fixent un maximum à chaque conteneur : mémoire, disque, réseau.', lived: 'Sans limite, « Paiements » a fait tomber toute la VM. Avec une limite, seul son conteneur s’est arrêté.', s: 'cg',
    p: ['C’est une autre fonction du noyau Linux. Si un conteneur dépasse son maximum de mémoire, il est arrêté avant de gêner les autres.'],
    l: [['namespaces', 'ils isolent : ne pas voir les autres'], ['cgroups', 'ils limitent : ne pas tout prendre'], ['Un conteneur', 'c’est surtout ces deux fonctions réunies']],
    q: ['Un conteneur prend toute la mémoire de la machine. Qu’est-ce qui manque ?', 'Une limite de mémoire, posée avec les cgroups.'] },
  { id: 'dockerimage', t: 'Image Docker et Dockerfile', i: 'image', step: 'dockerfile', br: 'Une image Docker est un paquet prêt à lancer. Le Dockerfile est sa recette.', lived: 'Tu as mis les lignes de la recette dans le bon ordre, pour livrer vite la correction du bug.', s: 'img',
    p: ['L’image contient ton programme et tout ce qu’il lui faut : outils, bibliothèques, code. Elle marche donc pareil partout.', 'Chaque ligne de la recette ajoute une couche. Quand une couche change, Docker refait celle-là et toutes celles d’après. On met donc à la fin ce qui change souvent, c’est-à-dire ton code.', 'Pour partager une image, on la dépose dans un registre, comme Docker Hub.'],
    l: [['FROM', 'l’image de départ'], ['RUN', 'exécute une commande et crée une couche'], ['ADD', 'copie des fichiers dans l’image'], ['EXPOSE', 'annonce un port, sans l’ouvrir'], ['CMD', 'la commande de départ, qu’on peut remplacer au lancement'], ['ENTRYPOINT', 'la commande de départ, que les arguments de docker run ne remplacent pas'], ['VOLUME', 'un dossier en dehors des couches, que des conteneurs peuvent partager']],
    p2: ['Les couches de l’image sont en lecture seule, superposées par un union mount. Au lancement, Docker ajoute par-dessus une couche où le conteneur peut écrire.'],
    q: ['EXPOSE 80 suffit-il pour joindre le conteneur depuis l’hôte ?', 'Non. EXPOSE annonce le port. Il faut le relier avec docker run -p, par exemple -p 8080:80.'] },
  { id: 'dockercli', t: 'Commandes Docker', i: 'docker', step: 'dockerfile', br: 'Construire l’image, puis lancer un conteneur : presque tout tient dans ces deux gestes.', lived: 'Quand tu as cliqué sur « docker build » puis « Livrer », le jeu a fait ce que font ces commandes.', p: ['docker build suit la recette et fabrique l’image. docker run démarre un conteneur à partir de l’image.'],
    code: [['docker build', 'construit une image à partir d’un Dockerfile'], ['docker run -d …', 'crée et démarre un conteneur en arrière-plan'], ['docker run -p 8080:80', 'relie le port 8080 de l’hôte au port 80 du conteneur'], ['docker ps -a', 'liste les conteneurs, même arrêtés'], ['docker logs', 'affiche ce qu’un conteneur a écrit'], ['docker stop / kill', 'arrête un conteneur'], ['docker images / pull', 'liste les images de ta machine, en télécharge une']],
    q: ['docker run fait deux choses. Lesquelles ?', 'Il crée le conteneur (create), puis le démarre (start).'] },
  { id: 'orchestration', t: 'Orchestrateur', i: 'orch', step: 'orchestrer', br: 'Un orchestrateur gère tes conteneurs sur plusieurs machines : tu dis ce que tu veux, il s’arrange pour que ce soit vrai.', lived: 'Une de tes VM a disparu. Depuis, l’orchestrateur redémarre ailleurs les conteneurs perdus.', s: 'swarm',
    p: ['Tu ne dis plus « mets ce conteneur sur cette machine ». Tu dis « je veux trois copies de Courses ». L’orchestrateur choisit les machines et vérifie en permanence qu’il y en a bien trois.'],
    l: [['Docker Compose', 'une seule machine. Un fichier YAML décrit les conteneurs, docker-compose up les démarre.'], ['Docker Swarm', 'plusieurs machines vues comme une seule. Un manager répartit le travail entre des [workers|manager].'], ['Kubernetes', 'la très grande échelle. Standard de l’industrie, né chez Google après Borg et Omega, difficile à maîtriser.'], ['Consul', 'la découverte de services : chaque conteneur s’inscrit, les autres le retrouvent par son nom.'], ['Service répliqué', 'un nombre de copies choisi, réparties entre les machines'], ['Service global', 'une copie sur chaque machine']],
    p2: ['Ces outils vont avec une façon de travailler, DevOps : réunir ceux qui veulent livrer vite et ceux qui veulent que ça reste stable, et tout écrire sous forme de code.'],
    q: ['Compose ou Swarm pour trois machines ?', 'Swarm (ou Kubernetes). Compose ne gère qu’une seule machine.'] },
];

export const DOCKER = {
  FROM: 'FROM ubuntu:latest',
  RUN: 'RUN apt-get update && apt-get install -y python3',
  ADD: 'ADD paiements.py /app/',
  CMD: 'CMD python3 /app/paiements.py',
};
export const DOCKER_HINT = { FROM: 'le point de départ : un Linux Ubuntu tout prêt', RUN: 'installe Python, dont ton programme a besoin (40 s)', ADD: 'ajoute ton programme, qui change à chaque version', CMD: 'dit quoi lancer au démarrage du conteneur' };
export const CHAPTERS = ['Virtualisation', 'Microservices', 'Stockage', 'Élasticité', 'Cohérence', 'Coordination', 'MapReduce', 'Spark et Flink', 'IaaS avancé', 'Sécurité'];
const SHOP1 = [
  { k: 'taxi', d: 'Une course de plus en même temps.' },
  { k: 'engine', d: 'Tous tes taxis roulent plus vite.' },
  { k: 'server', d: 'Un ordinateur toujours allumé. Il envoie les taxis à ta place.' },
  { k: 'pay', d: 'Tes clients paient par carte et laissent 25 % de plus.' },
  { k: 'hv', d: 'Coupe ton serveur en plusieurs faux ordinateurs, pour séparer tes programmes.' },
  { k: 'cloud', d: 'Loue des machines à la minute au lieu d’acheter des serveurs.' },
  { k: 'image', d: 'La copie d’une VM déjà installée. Tes prochaines VM démarrent trois fois plus vite.' },
  { k: 'sms', d: 'Un message quand le taxi arrive. Ta note monte plus vite.' },
  { k: 'docker', d: 'Plusieurs programmes bien séparés dans la même VM.' },
  { k: 'limits', d: 'Un maximum de mémoire pour chaque conteneur.' },
  { k: 'orch', d: 'Il relance et replace tes conteneurs quand une machine tombe.' },
];

// Tous les chapitres réunis. « ch » : le chapitre, ou celui où l'achat arrivera.
const tag = (l, ch) => l.map(x => ({ ch, ...x }));
export const GOALS = { ...GOALS1, ...GOALS2, ...GOALS3, ...GOALS4, ...GOALS5, ...GOALS6, ...GOALS7, ...GOALS8, ...GOALS9, ...GOALS10 }, CARDS = { ...CARDS1, ...CARDS2, ...CARDS3, ...CARDS4, ...CARDS5, ...CARDS6, ...CARDS7, ...CARDS8, ...CARDS9, ...CARDS10 };
export const STORY = [...tag(STORY1, 1), ...tag(STORY2, 2), ...tag(STORY3, 3), ...tag(STORY4, 4), ...tag(STORY5, 5), ...tag(STORY6, 6), ...tag(STORY7, 7), ...tag(STORY8, 8), ...tag(STORY9, 9), ...tag(STORY10, 10)], NOTES = [...tag(NOTES1, 1), ...tag(NOTES2, 2), ...tag(NOTES3, 3), ...tag(NOTES4, 4), ...tag(NOTES5, 5), ...tag(NOTES6, 6), ...tag(NOTES7, 7), ...tag(NOTES8, 8), ...tag(NOTES9, 9), ...tag(NOTES10, 10)];
export const SHOP = [...tag(SHOP1, 1), ...tag(SHOP2, 2), ...tag(SHOP3, 3), ...tag(SHOP4, 4), ...tag(SHOP5, 5), ...tag(SHOP6, 6), ...tag(SHOP7, 7), ...tag(SHOP8, 8), ...tag(SHOP9, 9), ...tag(SHOP10, 10)];
export const LATER = []; // les achats annoncés pour un chapitre à venir
// Un « ? » ou un « » » ne doit jamais commencer une ligne : on colle la ponctuation au mot d’avant.
const glue = o => { if (!o || typeof o !== 'object' || '_$litType$' in o) return; for (const k of Object.keys(o)) if (typeof o[k] === 'string') o[k] = o[k].replace(/ (?=[?!:;»](?:[\s.,)…]|$))/g, '\u00a0').replace(/« /g, '«\u00a0'); else glue(o[k]); };
[GOALS, CARDS, STORY, NOTES, SHOP].forEach(glue);
