// Un historique dessiné : une ligne par client, un rectangle par demande. Le même dessin sert en direct et dans les ateliers.
import { html, nothing } from 'lit-html';
export const say = o => (o.w ? `écrit ${o.w}` : `lit ${o.r}`);
// h : { n: noms des lignes, o: [{ l, a, b, w | r }] } sur une durée de 10. « pts » : la place des points ; « pick » reçoit (numéro, place).
export function trace(h, { pts, bad, pick } = {}) {
  const at = (o, e) => { const b = e.currentTarget.getBoundingClientRect(); return o.a + Math.max(0.04, Math.min(0.96, (e.clientX - b.x) / b.width)) * (o.b - o.a); };
  const box = (o, i) => { const st = `left:${o.a * 10}%;width:${(o.b - o.a) * 10}%`, cls = `hb1 ${o.w ? 'ecr' : 'lir'} ${bad === i ? 'bad' : ''}`; return pick ? html`<button class=${cls} style=${st} aria-label="${h.n[o.l]} ${say(o)}. Place le point." @click=${e => pick(i, e.detail ? at(o, e) : (o.a + o.b) / 2)} @keydown=${e => { const d = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (!d) return; e.preventDefault(); pick(i, Math.max(o.a + 0.05, Math.min(o.b - 0.05, (pts?.[i] ?? (o.a + o.b) / 2) + d))); }}>${say(o)}</button>` : html`<div class=${cls} style=${st}>${say(o)}</div>`; };
  return html`<div class="hs">${h.n.map((n, l) => html`<div class="hl"><b>${n}</b><div class="ht">${h.o.map((o, i) => (o.l === l ? html`${box(o, i)}${pts?.[i] != null ? html`<i class="pt1" style="left:${pts[i] * 10}%"></i>` : nothing}` : nothing))}</div></div>`)}<div class="hx"><span>temps</span></div></div>`;
}
