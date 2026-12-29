# Taxi Tycoon

Un jeu dans le navigateur pour apprendre le cloud computing : tu gères une société de taxis, et chaque problème qu'elle rencontre te fait découvrir une notion du cours.

## Jouer

Télécharge le projet, puis ouvre `jeu/dist/index.html` d'un double-clic ou `open jeu/dist/index.html` dans le terminal. Il n'y a rien à installer.

La partie est enregistrée dans ton navigateur.

## Modifier le jeu

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

```bash
git clone https://github.com/GuilhermeAAV/CloudComputingGame.git
cd CloudComputingGame/jeu
npm install
npm run dev
```

Ouvre ensuite l'adresse affichée dans le terminal (en général http://localhost:5173).

Pour mettre à jour `jeu/dist/index.html` après tes changements :

```bash
npm run build
```
