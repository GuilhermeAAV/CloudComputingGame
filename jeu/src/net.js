// Un petit réseau de blocs : des tâches suivent un chemin, attendent, sont traitées, puis repartent.
// Partagé par les chapitres à partir du troisième. « D » dit ce qui est propre au chapitre :
//   st(s) l'état ; hop la durée d'un trajet (un nombre, ou une fonction de la tâche) ; qmax(k, n) la place dans la file ; speed(s, k) la vitesse d'un bloc
//   work(s, j, k) le travail ; arrive(s, j, k, d'où) et served(s, j, k) rendent vrai s'ils ont tout géré ; lost(s, j, code)
export const mk = (n = 1, x = {}) => ({ n, up: n, b: 0, q: [], load: 0, qe: 0, down: 0, ...x });
export const ready = n => !!n && !(n.down > 0);
export function net(D) {
  const node = (s, k) => D.st(s).nodes[k];
  const end = j => { j.dead = 1; j.ph = 'end'; };
  const put = (s, k, r, x = {}) => { const j = { id: s.nid++, k, r, i: 0, ph: 'mv', p: 0, w: 0, ...x }; D.st(s).jobs.push(j); return j; };
  const move = j => { j.ph = 'mv'; j.p = 0; };
  const out = (s, j, code, good) => { j.ph = 'drop'; j.t = 0; j.code = code; j.good = good; if (!good) D.lost?.(s, j, code); };
  const drop = (s, f) => { const c = D.st(s); for (const j of c.jobs) if (j.ph !== 'drop' && f(j)) end(j); clean(s); };
  const clean = s => { const c = D.st(s); c.jobs = c.jobs.filter(j => !j.dead); for (const n of Object.values(c.nodes)) n.q = n.q.filter(id => c.jobs.some(j => j.id === id && j.ph === 'q')); };
  function enter(s, j) {
    const from = j.r[j.i], k = j.r[++j.i], n = node(s, k); j.last = j.i === j.r.length - 1;
    if (D.arrive?.(s, j, k, from)) return; if (!n) return end(j);
    if (n.q.length >= D.qmax(k, n)) return out(s, j, 'Plein');
    j.ph = 'q'; j.w = D.work(s, j, k); if (n.lanes) j.ln = j.ln ?? j.id % n.n; n.q.push(j.id);
  }
  function serve(s, k, n, dt, jobs) {
    if (n.down > 0 && (n.down -= dt) <= 0) { n.down = 0; n.up = n.n; D.back?.(s, k); }
    if (n.up < n.n && ready(n) && (n.b -= dt) <= 0) { n.up++; n.b = 1.5; }
    let act = []; if (ready(n)) { if (n.lanes) { const seen = new Set(); for (const id of n.q) { const j = jobs.get(id); if (!j) continue; j.ln %= n.n; if (!seen.has(j.ln)) { seen.add(j.ln); act.push(id); } } } else act = n.q.slice(0, n.up); }
    const e = 1 - Math.exp(-dt / 5), v = D.speed?.(s, k) ?? 1; if (n.lanes) { n.ll = Array.from({ length: n.n }, (_, i) => { const a = n.ll?.[i] ?? 0; return a + ((act.some(id => jobs.get(id)?.ln === i) ? 1 : 0) - a) * e * 0.8; }); }
    n.load += (Math.min(1, act.length / Math.max(1, n.lanes ? n.n : n.up)) - n.load) * e * 0.8; n.qe += (n.q.length - n.qe) * e;
    const fin = new Set(); for (const id of act) { const j = jobs.get(id); if (!j) { fin.add(id); continue; } if ((j.w -= dt * v) <= 0) { fin.add(id); if (!D.served?.(s, j, k)) { if (j.last) end(j); else move(j); } } }
    if (fin.size) n.q = n.q.filter(id => !fin.has(id));
  }
  function tick(s, dt) {
    const c = D.st(s), jobs = new Map(c.jobs.map(j => [j.id, j]));
    for (const j of c.jobs.slice()) { if (j.ph === 'mv') { if ((j.p += dt / (D.hop.call ? D.hop(s, j) : D.hop)) >= 1) enter(s, j); } else if (j.ph === 'wait') { if ((j.t -= dt) <= 0) move(j); } else if (j.ph === 'drop' && (j.t += dt) > 1.3) j.dead = 1; }
    for (const j of c.jobs) jobs.set(j.id, j); for (const k in c.nodes) serve(s, k, c.nodes[k], dt, jobs); clean(s);
  }
  return { put, end, out, drop, move, tick };
}
