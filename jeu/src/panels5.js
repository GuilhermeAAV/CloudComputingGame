// Les fiches des copies, et les ateliers « points » et « majorité ».
import { html, nothing } from 'lit-html';
import * as E from './engine.js';
import { rows5 } from './flow5.js';
import { eur } from './format.js';
import { say, trace } from './histo.js';
import { rich } from './mots.js';
import { head, lesson, stats } from './panels.js';

const ms = x => (x ? `${Math.round(x * 10) * 10} ms` : '–'), REG = ['du village', 'de la plage', 'de la montagne'];
const client = i => (g, a) => { const at = E.near(g, i), own = at === E.SITES[i]; return html`${head(`Clients ${REG[i]}`, a)}${stats([E.SITE[at], 'leur centre'], [Math.round(E.served5(g) * 100) + ' %', 'de demandes réussies'])}${lesson(own ? 'Au plus près' : g.c5.nodes.r1 ? 'Envoyés ailleurs' : 'Ils viennent de loin', own ? 'Ils parlent au centre de leur région : le trajet est court.' : g.c5.nodes.r1 ? 'Leur centre est éteint. Ils sont servis par un autre, un peu plus loin.' : 'Il n’y a qu’un centre, au village. Chaque demande traverse le pays.')}`; };
function centre(k, g, a) {
  const c = g.c5, n = c.nodes[k], has = g.has, alone = c.cut?.k === k, L = rows5(g, k), K = E.kinds5(g), old = n.res.id < E.newest(g);
  const why = n.down > 0 ? ['Éteint', 'Il ne reçoit plus rien. Quand le courant reviendra, les autres centres lui enverront ce qu’il a manqué.']
    : alone ? ['Une partition', 'Ce centre marche, mais il ne peut plus parler aux autres. Il ne sait pas ce qu’ils acceptent de leur côté.']
    : n.pan.alt ? ['Deux paniers', 'Chacun contient des plats que l’autre n’a pas. Aucun des deux ne peut remplacer l’autre.']
    : K.includes('avi') && n.avi.w ? ['Une réponse patiente', 'La question à laquelle elle répond n’est pas encore arrivée ici.']
    : old ? ['En retard', 'Un autre centre a une réservation plus récente. Elle est en route.']
    : k === 'r0' && has.prim && K.includes('car') ? ['La copie primaire', 'Pour la carte, c’est le seul centre qui écrit. Il envoie ensuite ses changements aux deux autres.']
    : !c.nodes.r1 ? ['Le seul centre', 'S’il tombe, personne d’autre n’a tes données.'] : ['Une copie complète', 'Il répond à sa région, et tient les autres centres au courant.'];
  return html`${head(`Centre ${REG[+k[1]]}`, a)}<div class="whr">${L.map(([x, y, s]) => html`<div class=${s === 'bad' ? 'bad' : ''}><b>${x}</b><span>${y}</span></div>`)}${K.includes('pan') && has.vect ? html`<div><b>Compteurs</b><span>${n.pan.v.map((v, i) => `${E.SITE['r' + i]} ${v}`).join(', ')}</span></div>` : nothing}</div>${lesson(...why)}`;
}
const WHAT = { res: 'Réservations', pan: 'Paniers' }, HINT = { un: 'Très rapide, et marche même isolé. Mais deux centres peuvent dire deux choses différentes.', maj: 'Toujours juste. Un centre isolé refuse de répondre.', tous: 'Toujours juste, mais un seul centre absent bloque les écritures.' };
function pro(g, a) {
  const c = g.c5, has = g.has, K = E.kinds5(g), can = E.canMode(g), on = c.rush?.on, one = !c.nodes.r1;
  const t = [['Réservations', one ? 'Une seule copie' : { un: 'Une copie suffit', maj: 'Deux copies sur trois', tous: 'Écrire dans les trois' }[c.mode.res]]];
  if (has.prim || K.includes('car')) t.push(['Carte des trains', has.prim ? 'Copie primaire' : 'Deux copies sur trois']); if (has.causal || K.includes('avi')) t.push(['Avis', has.causal ? 'Ordre des causes' : 'Aucun ordre']);
  if (has.dispo || K.includes('pan')) t.push(['Paniers', { un: has.crdt ? 'Une copie, puis fusion' : 'Une copie suffit', maj: 'Deux copies sur trois', tous: 'Écrire dans les trois' }[c.mode.pan]]); if (has.tx || K.includes('vir')) t.push(['Virements', has.tx ? 'Transaction' : 'Deux gestes séparés']);
  return html`${head('Règlement', a)}${can || on ? ['res', 'pan'].map(k => html`<h3>${WHAT[k]} : attendre…</h3><div class="seg">${Object.entries(E.MODES).map(([m, x]) => html`<button class=${c.mode[k] === m ? 'on' : ''} aria-pressed=${c.mode[k] === m} ?disabled=${on} @click=${() => a.setMode(k, m)}>${{ un: 'Une copie', maj: 'Deux', tous: 'Trois' }[m]}</button>`)}</div><p class="fine2">${HINT[c.mode[k]]}</p>`) : html`${stats([ms(c.lat.w), 'pour réserver'], [ms(c.lat.r), 'pour lire'])}<div class="whr">${t.map(([x, y]) => html`<div><b>${x}</b><span>${y}</span></div>`)}</div>${lesson('À quoi ça sert', one ? 'Avec une seule copie, il n’y a rien à régler : elle a toujours raison. Jusqu’à ce qu’elle tombe.' : 'Le règlement dit combien de centres doivent répondre avant de dire « c’est bon ». Plus on en attend, plus c’est sûr, et plus c’est lent.')}`}
    <p class="fine2">Chaque centre coûte ${eur(40)} par minute.</p>`;
}
export function panel5(g, ui, a) {
  const k = ui.panel?.startsWith('w-') && ui.panel.slice(2); if (!k || !g.c5) return nothing;
  const b = k === 'pro' ? pro(g, a) : k[0] === 'c' ? client(+k[1])(g, a) : g.c5.nodes[k] ? centre(k, g, a) : null; return b ? html`<section class="card panel" aria-label="Détail">${b}</section>` : nothing;
}

/* ---------- atelier : placer les points ---------- */
export function points(w, done, close, change) {
  const L = E.LIN, H = L[w.i]; if (!H) return html`<h1>Tu connais la méthode</h1><p>${rich('Un point dans chaque rectangle, et un ordre qui explique toutes les lectures. Si c’est toujours possible, le système est linéarisable. C’est la question classique de l’examen.')}</p><p>Pour tenir cette promesse, le plus simple est de prévenir tout le monde avant de répondre.</p><div class="btns"><button class="buy" @click=${done}>Écrire dans les trois centres</button></div>`;
  const pts = (w.a[w.i] ??= []), all = H.o.every((_, i) => pts[i] != null), r = w.res;
  const pick = (i, x) => change(() => { pts[i] = x; if (!r?.ok) w.res = null; })();
  const test = change(() => { const b = E.checkPoints(H, pts); w.res = b < 0 ? { ok: true, why: H.yes } : { bad: b, why: `Avec cet ordre, le ${H.n[H.o[b].l].toLowerCase()} ${say(H.o[b])}, alors que la valeur du moment est « ${b < 0 ? '' : before(H, pts, b)} ». Déplace un point, ou dis que c’est impossible.` }; });
  const never = change(() => { w.res = H.ok ? { why: 'Si, c’est possible. Regarde quelles demandes se chevauchent : leur ordre est à toi.' } : { ok: true, why: H.yes }; });
  return html`<div class="count">Atelier : une promesse claire, ${w.i + 1} sur ${L.length}</div>${w.i ? nothing : html`<p>${rich('Chaque rectangle est une demande, du début à la fin. En vrai, elle agit à un instant précis, quelque part dans son rectangle. Clique pour y poser un point. Le but : que chaque lecture rende la dernière valeur écrite.')}</p>`}<h1>${H.q.replace(' ?', '\u00a0?')}</h1><p>Au départ, le taxi 7 est pour ${H.v0}.</p>
    ${trace(H, { pts, bad: r?.bad, pick: r?.ok ? null : pick })}
    ${r ? html`<div class="lesson ${r.ok ? 'good' : 'warn'}"><b>${r.ok ? 'C’est ça' : 'Pas encore'}</b><p>${rich(r.why)}</p></div>` : nothing}
    <div class="btns">${r?.ok ? html`<button class="buy" @click=${change(() => { w.i++; w.res = null; })}>${w.i + 1 < L.length ? 'Suivant' : 'Terminer'}</button>` : html`<button class="buy" ?disabled=${!all} @click=${test}>Vérifier mes points</button><button class="buy alt" @click=${never}>C’est impossible</button>`}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
const before = (H, pts, b) => { let v = H.v0; for (const i of H.o.map((_, i) => i).sort((x, y) => pts[x] - pts[y])) { if (i === b) return v; if (H.o[i].w) v = H.o[i].w; } return v; };

/* ---------- atelier : combien de copies ? ---------- */
export function voix(w, done, close, change) {
  const r = (w.r ??= { w: 3, r: 1 }), x = w.res, N = ['Village', 'Plage', 'Montagne'], both = i => i < r.w && i >= 3 - r.r;
  const row = (k, t) => html`<h3>${t}</h3><div class="seg">${E.COPIES.map(v => html`<button class=${r[k] === v ? 'on' : ''} aria-pressed=${r[k] === v} @click=${change(() => { r[k] = v; w.res = null; })}>${v} ${v > 1 ? 'centres' : 'centre'}</button>`)}</div>`;
  const line = (t, f) => html`<div class="vo"><b>${t}</b>${N.map((n, i) => html`<span class="${f(i) ? 'on' : ''} ${f(i) && both(i) ? 'both' : ''}">${n}</span>`)}</div>`;
  return html`<div class="count">Atelier : la majorité</div><h1>Combien de centres attendre ?</h1><p>Voici le pire des cas : la lecture tombe le plus possible sur des centres qui n’ont pas reçu l’écriture.</p>
    ${row('w', 'Pour écrire, attendre')}${row('r', 'Pour lire, interroger')}<div class="vos">${line('Écriture', i => i < r.w)}${line('Lecture', i => i >= 3 - r.r)}</div>
    ${x ? html`<div class="lesson ${x.ok ? 'good' : 'warn'}"><b>${x.ok ? 'Le bon équilibre' : 'Pas encore'}</b><p>${rich(x.why)}</p></div>` : nothing}
    <div class="btns">${x?.ok ? html`<button class="buy" @click=${done}>Installer le vote</button>` : html`<button class="buy" ?disabled=${!!x} @click=${change(() => (w.res = E.checkQuorum(r)))}>Essayer</button>`}<button class="buy alt" @click=${close}>Plus tard</button></div>`;
}
