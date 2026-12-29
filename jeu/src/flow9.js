// Les trois schémas du chapitre 9 : la mémoire des deux machines, les images sur le disque, puis les déménagements.
import { html, nothing } from 'lit-html';
import { carte } from './carte.js';
import * as E from './engine.js';
import { icon } from './icons.js';

const LIN = '#3d8bff', WIN = '#2fc4a2', OWN = '#f9c12f', REQ = '#9db4d6', OLD = '#ff9d5c', LEND = '#c79bff';
const TINT = { new: '#45c986', req: REQ, old: OLD, L: LIN, W: WIN, own: OWN, bA: LIN, bB: WIN, bx: OWN, bN: LEND };
const id = g => E.STEPS[g.step].id, num = (x, d = 1) => x.toFixed(d).replace('.', ','), sec = (x, d = 1) => `${num(x, d)}\u00a0s`;
export const cpu9 = (g, h) => (g.c9.stopped[h] > 0 ? 0 : 1 + E.onHost(g, h).length);
function places(g) {
  const p = g.c9.ph; if (p === 2) return g.has.blocs ? { img: [0, 0.75, 1.1], ver: [1, 0.55, 0.3], emp: [1, 2.35, 0.2], dsk: [2, 0.25, 2.1] } : { img: [0, 0.75, 1.1], dsk: [1, 0.25, 2.1] };
  return p === 1 ? { m0: [0, 0, 3.3], cli: [1, 1.15, 0.25], dis: [1, 2.75, 0.2], m1: [2, 0, 3.3] } : { m0: [0, 0, 2.7], cli: [1, 1.7, 0.25], m1: [2, 0, 2.7] };
}
function wires(g) {
  const p = g.c9.ph; if (p === 2) return g.has.blocs ? [['img', 'ver'], ['ver', 'emp', 1], ['ver', 'dsk']] : [['img', 'dsk']];
  return [['m0', 'cli'], ['cli', 'm1'], ...(p === 3 || g.has.voisin ? [['m0', 'm1', p === 1 ? 1 : 0]] : []), ...(p === 1 ? [['m0', 'dis', 1]] : [])];
}
const sys = o => (o === 'W' ? WIN : LIN);
// Un carré de mémoire. Plein : il prend de la place. Contour : la VM utilise le carré commun d'une autre.
function cell(g, v, p, i, ghost, look) {
  const col = i < E.SYS ? sys(v.os) : OWN, hot = g.t - (p.wt ?? -9) < 0.9, k = [p.x ? 'ko' : ghost ? 'dup9' : '', p.d ? 'dt' : '', hot ? 'wr' : '', look ? 'lk' : ''].join(' ');
  return html`<i class=${k} style="--c:${col}"></i>`;
}
function tile(g, v, G, look) {
  const c = g.c9, M = c.mg?.v === v.id ? c.mg : null, cut = E.cut9(g, v), n = v.p.length;
  return html`<div class="v9 ${cut ? 'cut' : v.bad > 0 ? 'bad' : M ? 'mv' : ''}"><small title=${cut ? 'Coupée' : v.bad > 0 ? 'En erreur' : v.n}>${cut || v.bad > 0 ? '✕ ' : ''}${v.n}</small><div class="q9">${v.p.map((p, i) => cell(g, v, p, i, G.has(p), look === p))}${E.reserved(g) ? Array.from({ length: E.FREE }, () => html`<i class="vd"></i>`) : nothing}</div></div>`;
}
function host(k, g) {
  const c = g.c9, h = +k[1], off = c.stopped[h] > 0, L = E.onHost(g, h), u = E.used9(g, h), G = E.ghosts(g, h), all = L.flatMap(v => v.p), look = g.has.partage && all.length ? all[Math.floor(c.sc[h]) % all.length] : null, M = c.mg?.b === h ? c.mg : null, V = M && c.vms.find(v => v.id === M.v);
  const inn = V ? html`<div class="v9 in"><small>${V.n} arrive</small><div class="q9">${V.p.map((p, i) => html`<i class=${M.todo.includes(i) || p.d ? 'vd' : ''} style="--c:${i < E.SYS ? sys(V.os) : OWN}"></i>`)}</div></div>` : nothing;
  const lend = h === 1 && c.ph === 1 && c.lend ? html`<div class="v9 ln"><small>Prêté</small><div class="q9">${Array.from({ length: c.lend }, () => html`<i style="--c:${LEND}"></i>`)}</div></div>` : nothing;
  return [`ct h9 ${off ? 'bad' : ''}`, html`<b>${icon(off ? 'plug' : 'server')}Machine ${h + 1}<em>${off ? '' : `${Math.min(u, E.ROOM9)} / ${E.ROOM9}\u00a0Go`}</em></b><div class="br ${u > 44 ? 'hot' : ''}"><i style="width:${off ? 0 : Math.min(100, Math.round(u / E.ROOM9 * 100))}%"></i></div><small class="cp9">${off ? `Éteinte, en réparation : ${Math.ceil(c.stopped[h])}\u00a0s` : `Processeur : ${cpu9(g, h)}\u00a0%`}</small><div class="vs9">${L.map(v => tile(g, v, G, look))}${inn}${lend}</div>`];
}
const BC = b => TINT[E.kind9(b)];
function body(k, g) {
  const c = g.c9, n = c.nodes[k]; if (k === 'm0' || k === 'm1') return host(k, g);
  if (k === 'cli') return ['ext ct', html`<b>${icon('dem')}Clients</b><small>${c.ph === 1 && c.come ? 'Une ville veut une VM' : c.rush?.on ? 'En pleine canicule' : 'de tes locataires'}</small><small class="rs">${c.vms.length} VM louées</small>`];
  if (k === 'dis') return [n.q.length > 3 ? 'bad' : '', html`<b>${icon('db')}Disque</b><small>${n.q.length > 1 ? `${n.q.length} en attente` : n.q.length ? 'Cherche…' : 'Lent, au repos'}</small>`];
  if (k === 'img') { const I = c.cur; return ['ct', html`<b>${icon('image')}${I ? `Image de ${I.n}` : 'Images'}</b><small class="rs">${I ? (E.at9(g, 'inconnu') ? `${sec(I.t)} sur ${E.LATE9}` : 'En route') : 'Rien à ranger'}</small>${I ? html`<div class="q9 im">${I.L.map((b, i) => html`<i class=${I.st[i] ? 'vd' : ''} style="--c:${BC(b)}"></i>`)}</div>` : nothing}`]; }
  if (k === 'ver') return ['ct', html`<b>${icon('check')}Tri</b><small>Déjà sur le disque ?</small>${g.has.filtre ? html`<small class="rs">Filtre : ${c.skip} jamais vus</small>` : html`<small class="rs">${n.q.length ? 'Compare' : 'Attend un bloc'}</small>`}`];
  if (k === 'emp') return [n.q.length > 3 ? 'warm' : '', html`<b>${icon('book')}Empreintes</b><small>${n.q.length > 1 ? `${n.q.length} en attente` : 'Liste sur le disque'}</small>`];
  const f = E.full9(g); return [`ct ${f >= E.DISK9 ? 'bad' : ''}`, html`<b>${icon('db')}Disque<em>${f} / ${E.DISK9} blocs</em></b><div class="q9 dk">${c.disk.map(x => (x ? html`<i class=${g.t - (x.t ?? -9) < 0.8 ? 'wr' : ''} style="--c:${BC(x.c)}">${x.n > 1 ? x.n : ''}</i>` : html`<i class="vd"></i>`))}</div><small class="cp9">${c.ims.length} images rangées${g.has.blocs ? ', un chiffre : partagé' : ''}</small>`];
}
export const { board: board9, frame: frame9 } = carte({
  cls: 'p9', pre: 'r-', st: g => g.c9, places, wires, body, bh: 60, vg: [6, 26], outer: new Set(), thin: new Set(), widths: { m0: 232, m1: 232, cli: 164, dis: 164, img: 176, ver: 172, emp: 172, dsk: 316 }, size: () => [164, 0, 60], tint: k => TINT[k], hot: () => false, groups: () => [], left: j => j.m === 'new' && j.r[1] === 'm0',
  tag: j => (j.m === 'new' ? j.n : ''),
  kinds: g => { const p = g.c9.ph; return p === 2 ? [['Système Linux 1', LIN], ['Système Linux 2', WIN], ['Autre système', LEND], ['Propre à cette VM', OWN]] : [['Système Linux', LIN], ['Système Windows', WIN], ['Ses programmes à elle', OWN], ...(p === 1 && id(g) === 'lointain' ? [['Vieille facture', OLD]] : []), ...(p === 3 && g.has.precopie ? [['Changé depuis la copie', '#ff5d52']] : [])]; },
});
// Ce qui cloche.
export function problems9(g) {
  const c = g.c9, out = []; if (!c) return out; const now = (k, s = 5) => c.err?.k === k && g.t - c.err.t < s;
  if (now('complet')) out.push({ t: 'Une ville est repartie : plus de place en mémoire', s: 'Mémoire pleine', k: 'r-m0' }); if (now('lent9')) out.push({ t: 'Des clients attendent une vieille facture', s: 'Réponses lentes', k: 'r-dis' });
  if (c.vms.some(v => v.bad > 0)) out.push({ t: 'Des VM ont un système abîmé', s: 'VM en erreur', k: 'r-m0' }); if (now('plein10', 6)) out.push({ t: 'Plus de place pour une nouvelle image', s: 'Disque plein', k: 'r-dsk' }); if (now('tard9', 6)) out.push({ t: 'Un locataire a trop attendu sa VM', s: 'Trop lent', k: 'r-emp' });
  if (c.ph === 3) { const n = c.vms.filter(v => E.cut9(g, v)).length; if (n > 1 || c.mg?.cut > 1.2) out.push({ t: n > 1 ? `${n} VM sont coupées` : `${c.mg.n} est coupée depuis ${sec(c.mg.cut)}`, s: 'Clients coupés', k: 'r-m0' }); if (c.mg?.r >= 6 && !c.rush?.on) out.push({ t: `Le déménagement de ${c.mg.n} n’en finit pas`, s: 'Copie sans fin', k: 'r-m0' }); }
  return out;
}
export const status9 = g => { const p = problems9(g)[0], c = g.c9; return html`<div class="state ${p ? 'bad' : ''}">${p ? p.s : c.ph === 2 ? (c.cur ? 'Range une image' : 'Disque prêt') : c.mg ? `${c.mg.n} déménage` : c.rush?.on ? 'La canicule' : 'Tout tourne'}</div>`; };

/* ---------- les graphiques ---------- */
export const title9 = g => (g.c9.ph === 1 ? 'Où va la mémoire' : g.c9.ph === 2 ? 'Ce qu’on écrit vraiment' : 'Les déménagements, tour par tour');
const LEG = { 1: g => [['Systèmes', LIN], ['Programmes', OWN], ...(E.reserved(g) ? [['Réservé, mais vide', '#50617e']] : []), ...(g.has.voisin && !g.has.partage ? [['Prêté', LEND]] : [])], 2: g => [['Écrit', '#4b8ada'], ...(g.has.blocs ? [['Déjà là', '#1f9e80']] : [])], 3: () => [['Copie, la VM tourne', '#4b8ada'], ['VM coupée', '#d0504a']] };
export const legend9 = g => html`<div class="wl">${LEG[g.c9.ph](g).map(([n, c]) => html`<span><i style="background:${c}"></i>${n}</span>`)}</div>`;
export const live9 = (g, wide) => html`<div class="wv">${g.c9.ph === 1 ? mem(g) : g.c9.ph === 2 ? pics(g) : trips(g)}${wide ? nothing : legend9(g)}</div>`;
const line = (n, x, r) => html`<div class="hl l9"><b>${n}</b><div class="ht">${x}</div><span>${r}</span></div>`;
function mem(g) {
  return html`<div class="hs s9">${[0, 1].map(h => {
    const L = E.onHost(g, h), G = E.ghosts(g, h), n = f => L.reduce((t, v) => t + v.p.filter((p, i) => f(i) && !G.has(p)).length, 0), parts = [[n(i => i < E.SYS), LIN], [n(i => i >= E.SYS), OWN], [L.length * E.reserved(g), '#50617e'], [h ? g.c9.lend : 0, LEND]]; let x = 0;
    return line(`Machine ${h + 1}`, parts.map(([v, c]) => { const a = x; x += v; return v ? html`<div class="hb1" style="left:${a / E.ROOM9 * 100}%;width:${v / E.ROOM9 * 100}%;background:${c}"></div>` : nothing; }), html`${E.ROOM9 - x > 0 ? `${E.ROOM9 - x} Go libres` : 'Pleine'}`);
  })}</div>${g.has.partage ? html`<p class="n9">Sans partage, il faudrait ${E.raw9(g, 0) + E.raw9(g, 1)} Go. Tu en utilises ${E.used9(g, 0) + E.used9(g, 1) - g.c9.lend}.</p>` : html`<p class="n9">Les processeurs, eux, travaillent à moins de 10 %.</p>`}`;
}
function pics(g) {
  const c = g.c9, L = c.lanes; return html`<div class="hs s9">${L.length ? L.slice(0, 3).map(l => line(l.n, l.st.map((x, i) => (x ? html`<div class="hb1" style="left:${i / 12 * 100}%;width:${100 / 12 - 0.6}%;background:${x === 'deja' ? '#1f9e80' : '#4b8ada'}"></div>` : nothing)), l.ko ? (l.ko === 'plein10' ? 'Refusée' : 'Trop tard') : sec(l.d))) : html`<p class="n9">La prochaine image s’affichera ici, bloc par bloc.</p>`}</div>${g.has.blocs ? html`<p class="n9">${E.raw10(g)} blocs rangés, ${E.full9(g)} seulement sur le disque.</p>` : nothing}`;
}
function trips(g) {
  const c = g.c9, M = c.mg, now = M ? [{ n: M.n, bars: [...M.bars, { k: M.st === 'copie' ? 't' + M.r : 'stop', a: M.b0, b: M.t }], t: M.t, cut: M.cut, run: 1 }] : [], L = [...now, ...c.lanes].slice(0, 3), W = Math.max(6, ...L.map(l => l.t));
  return html`<div class="hs s9">${L.length ? L.map(l => line(l.n, l.bars.filter(b => b.b > b.a).map(b => html`<div class="hb1 ${b.k === 'stop' ? 'bad' : 'cp'}" style="left:${b.a / W * 100}%;width:${Math.max(0.8, (b.b - b.a) / W * 100 - 0.4)}%"><span>${b.k !== 'stop' && (b.b - b.a) / W > 0.09 ? b.k.slice(1) : ''}</span></div>`), l.cut > 0 ? html`<em class=${l.cut > E.CUTMAX ? 'no' : ''}>${sec(l.cut)}</em>` : 'En cours')) : html`<p class="n9">Aucun déménagement pour le moment.</p>`}</div>${L.length ? html`<p class="n9">À droite : le temps pendant lequel la VM a été coupée.</p>` : nothing}`;
}
