// Le dessin d'un schéma : des blocs placés en grille, des lignes, et un rond par message. Un schéma par chapitre.
import { html, svg, nothing } from 'lit-html';
import { repeat } from 'lit-html/directives/repeat.js';
import { icon } from './icons.js';

export const BH = 62, RED = '#ef5a50';
const NS = 'http://www.w3.org/2000/svg';
const box = n => `left:${n.x}px;top:${n.y}px;width:${n.w}px;height:${n.h}px`;
export const dots = (l, col, max = 5) => html`<span class="ds">${l.slice(0, l.length > max ? 3 : max).map(j => html`<i style="background:${col(j)}"></i>`)}${l.length > max ? html`<u>+${l.length - 3}</u>` : nothing}</span>`;
// C : { cls, pre, st(g), places(g) → {bloc: [colonne, ligne, hauteur]}, wires(g) → [[a, b, pointillé, par-dessus]], outer: Set des blocs hors du cadre,
//       size(g) → [large, étroit, écart], thin: Set des blocs étroits, body(k, g, ui) → [classe, contenu], tint(sorte) → couleur, kinds(g) → [[nom, couleur]], frame(g) → [bloc à ouvrir, icône, titre, détail], hot(nœud), tag(message) → petit texte à côté du rond }
export function carte(C) {
  const B = C.bh || BH, [V0, V1] = C.vg || [20, 56]; // hauteur d'un bloc, écart entre deux lignes
  let N = {}, W = 0, H = 0, links = [], groups = [], scale = 1; const L = new Map();
  function layout(g, bw, bh) {
    const [BW, NW, GAP] = C.size(g), p = C.places(g), cols = [...new Set(Object.values(p).map(x => x[0]))].sort((a, b) => a - b), wide = cols.map(c => { const l = Object.keys(p).filter(k => p[k][0] === c); return C.widths?.[l[0]] ?? (l.some(k => !C.thin.has(k)) ? BW : NW); }), air = cols.map((c, i) => (i < cols.length - 1 ? C.air?.[c] || 0 : 0)) /* de la place en plus après une colonne */, sum = [...wide, ...air].reduce((a, b) => a + b, 0);
    const rows = Math.max(...Object.values(p).map(x => x[1] + (x[2] || 0))), s0 = Math.min(1.15, bw / (sum + (cols.length - 1) * GAP)), VG = Math.max(V0, Math.min(V1, rows ? (bh / s0 - 62 - B) /* marges du cadre */ / rows - B : 24)); // de la hauteur libre : on aère
    const top = C.groups && !C.groups(g)[0]?.head ? 14 : 44; H = top + rows * (B + VG) + B + 18;
    const fit = Math.min(1.15, bh / H); W = Math.max(sum + (cols.length - 1) * GAP, Math.min(sum + (cols.length - 1) * 170, bw / fit));
    const gap = (W - sum) / Math.max(1, cols.length - 1), X = cols.map((_, i) => [...wide.slice(0, i), ...air.slice(0, i)].reduce((a, b) => a + b, 0) + i * gap); N = {};
    for (const [k, [c, r, t]] of Object.entries(p)) { const i = cols.indexOf(c); N[k] = { x: X[i], y: top + r * (B + VG), w: wide[i], h: B + (t || 0) * (B + VG) }; }
    const off = (C.st(g).off ??= {}); for (const k in N) { const o = off[k]; if (o) { N[k].x += o[0]; N[k].y += o[1]; } }
    groups = (C.groups?.(g) || [{ k: Object.keys(N).filter(k => !C.outer.has(k)), cls: 'rent', head: C.frame(g) }]).filter(f => f.k.length).map(f => {
      const r = f.k.map(k => N[k]), [m, t, b] = f.head ? [16, 44, 14] : [10, 7, 7], x = Math.min(...r.map(n => n.x)) - m, y = Math.min(...r.map(n => n.y)) - t; return { ...f, x, y, w: Math.max(...r.map(n => n.x + n.w)) + m - x, h: Math.max(...r.map(n => n.y + n.h)) + b - y }; });
    links = C.wires(g).filter(l => N[l[0]] && N[l[1]]);
  }
  // Une ligne : de côté, ou de haut en bas si les blocs sont l'un sous l'autre. « up » : elle passe au-dessus des autres blocs.
  function curve(a, b, up) {
    const p = N[a], q = N[b], tall = p.h > B + 1, x = p.x + p.w, u = q.x, v = q.y + Math.min(q.h, B) / 2;
    if (Math.abs(p.x - q.x) < 50) { const [m, n] = p.y < q.y ? [p, q] : [q, p], d = `M${m.x + m.w / 2} ${m.y + m.h}L${n.x + n.w / 2} ${n.y}`; return m === p ? d : `M${n.x + n.w / 2} ${n.y}L${m.x + m.w / 2} ${m.y + m.h}`; }
    const y = tall ? Math.max(p.y + 16, Math.min(p.y + p.h - 16, v)) : p.y + p.h / 2;
    if (up) { const t = Math.min(v - 4, q.y + B * 0.32); return `M${x} ${y - 14}C${x + 40} ${y - 14} ${x + 14} ${t} ${x + 54} ${t}L${u} ${t}`; }
    const c = Math.max(26, Math.abs(u - x) * 0.5); return `M${x} ${y}C${x + c} ${y} ${u - c} ${v} ${u} ${v}`;
  }
  function startDrag(e, k, g, act) {
    if (e.button) return; const id = C.pre + k; if (act.mini) { addEventListener('pointerup', () => C.tap?.(k, g, act) || act.select(id), { once: true }); return; } const hit = () => C.tap?.(k, g, act) || act.select(id);
    const off = C.st(g).off, s = scale, x = e.clientX, y = e.clientY, o = off[k] || [0, 0]; let mv = false;
    const move = m => { const a = (m.clientX - x) / s, b = (m.clientY - y) / s; if (!mv && Math.hypot(a, b) < 5) return; mv = true; off[k] = [o[0] + a, o[1] + b]; act.dirty(); };
    const up = c => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!mv && c.type === 'pointerup') hit(); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function node(k, g, ui, act) {
    const id = C.pre + k, [cls, body] = C.body(k, g, ui);
    return html`<div class="nd x ${cls} ${ui.sel === id ? 'sel' : ''}" data-k=${k} tabindex="0" role="button" style=${box(N[k])} @keydown=${e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!C.tap?.(k, g, act)) act.select(id); } }} @pointerdown=${e => startDrag(e, k, g, act)}><div class="bd">${body}</div></div>`;
  }
  function board(g, ui, act, mini) {
    const [cw, ch] = ui.box, bw = Math.max(cw - 44, 640), /* téléphone : on fait défiler */ keys = C.kinds(g), kh = 20 * Math.ceil(keys.reduce((a, [n]) => a + n.length * 7.4 + 32, 0) / (cw - 28)) + 6 /* place de la légende */, bh = ch - 18 - kh; if (mini) act = { ...act, select: act.open, mini };
    layout(g, bw, bh); const s = (scale = Math.max(0.3, Math.min(1.15, bw / W, bh / H))), x = Math.max(16, (cw - W * s) / 2), y = Math.max(4, (ch - kh - H * s) / 2);
    return html`<div class="board"><div class="plan ${C.cls}" style="transform:translate(${x}px,${y}px) scale(${s})">
      ${groups.map(f => html`<div class="grp ${f.cls}" style=${box(f)}>${f.head ? html`<button @click=${() => act.select(C.pre + f.head[0])}>${icon(f.head[1])}${f.head[2]}<small>${f.head[3]}</small></button>` : nothing}</div>`)}
      <svg class="w" width="1" height="1">${repeat(links, l => l[0] + l[1], l => svg`<path data-l="${l[0]}>${l[1]}" d=${curve(l[0], l[1], l[3])} class=${l[2] === 'cut' ? 'cut' : l[2] ? 'off' : ''}></path>`)}<g class="dots"></g></svg>
      ${repeat(Object.keys(N), k => k, k => node(k, g, ui, act))}
    </div><div class="keys">${keys.map(([n, c]) => html`<span>${c === 'none' ? nothing : html`<i style="background:${c}"></i>`}${n}</span>`)}</div></div>`;
  }
  // Les ronds, redessinés à chaque image.
  function frame(g) {
    const root = document.querySelector(`.plan.${C.cls} .dots`), c = C.st(g); if (!root || !c) return;
    const P = {}; for (const e of document.querySelectorAll(`.plan.${C.cls} path[data-l]`)) { const d = e.getAttribute('d'); if (!d) continue; let v = L.get(e); if (!v || v.d !== d) L.set(e, (v = { d, e, len: e.getTotalLength() })); P[e.dataset.l] = v; }
    // un point sur la ligne a→b, « q » de 0 à 1 ; la même ligne sert dans les deux sens
    const pt = (a, b, q, back = 0) => { let v = P[a + '>' + b], r = 0; if (!v) { v = P[b + '>' + a]; r = 1; } if (!v) return null; const d = Math.max(0, Math.min(v.len, q * v.len - back)); return v.e.getPointAtLength(r ? v.len - d : d); };
    const rank = {}; for (const n of Object.values(c.nodes)) n.q.forEach((id, i) => (rank[id] = i)); const out = [];
    for (const j of c.jobs) {
      if (j.ph === 'hold' || j.ph === 'end' || j.ph === 'wait') continue; const col = C.tint(j.k), n = c.nodes[j.r[j.i]];
      if (j.ph === 'mv') { const p = pt(j.r[j.i], j.r[j.i + 1], j.p); if (p) out.push([p.x, p.y, j.re && j.p < 0.3 ? RED : col, 1, C.tag?.(j) || '', j, 1]); continue; }
      const p = j.ph === 'drop' && j.p < 1 ? pt(j.r[j.i], j.r[j.i + 1], j.p) : pt(j.r[j.i - 1], j.r[j.i], 1, 7 + 13 * (j.ph === 'q' ? Math.min(9, rank[j.id] ?? 0) : 0)); if (!p) continue;
      if (j.ph === 'q') out.push([p.x, p.y, n && C.hot(n) ? RED : col, 1]); else out.push([p.x - 10 * j.t, p.y + (j.good ? -26 : 46) * j.t * j.t, j.good ? '#45c986' : RED, Math.max(0, 1.3 - j.t), j.code, j]);
    }
    while (root.childElementCount < out.length) { const e = document.createElementNS(NS, 'g'); e.append(document.createElementNS(NS, 'circle'), document.createElementNS(NS, 'text')); e.firstChild.setAttribute('r', 6.5); e.lastChild.setAttribute('y', 5); root.append(e); }
    while (root.childElementCount > out.length) root.lastChild.remove();
    out.forEach((o, i) => { const e = root.children[i]; e.setAttribute('transform', `translate(${o[0]} ${o[1]})`); e.setAttribute('opacity', Math.min(1, o[3])); e.firstChild.setAttribute('fill', o[2]); if (C.tag) e.setAttribute('class', o[6] ? 'tagd' : ''); if (o[4]) { const L = C.left === true || (o[5] && C.left?.(o[5])); e.lastChild.setAttribute('x', L ? -11 : 11); e.lastChild.setAttribute('text-anchor', L ? 'end' : 'start'); const m = o[6] && o[5] && C.mid?.(o[5]); /* étiquette au-dessus ou au-dessous du rond */ e.lastChild.setAttribute('y', m || 5); if (m) { e.lastChild.setAttribute('x', 0); e.lastChild.setAttribute('text-anchor', 'middle'); } } e.lastChild.style.fill = o[5]?.ph === 'drop' && o[5].good ? '#7fe0ad' : ''; if (e.lastChild.textContent !== (o[4] || '')) e.lastChild.textContent = o[4] || ''; });
  }
  return { board, frame };
}
// Le contenu d'un bloc qui travaille : nom, copies, charge.
export const load = (name, n, extra) => html`<div class="hd"><b>${name}</b>${n.n > 1 ? html`<em class="cp">×${n.n}</em>` : nothing}</div><div class="br"><i style="width:${Math.round(n.load * 100)}%"></i></div>${extra || nothing}`;
