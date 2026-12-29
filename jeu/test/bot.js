// Joueur automatique : suit les objectifs comme un humain raisonnable, avec un temps de réaction.
import * as E from '../src/engine.js';
export function play({ seed = 1, max = 3600, react = 1, smart = true, until = 'fin' } = {}) {
  const s = E.newGame(seed), log = []; let think = 0, click = 0, last = -1;
  while (s.t < max && s.step < E.stepIndex(until)) {
    E.tick(s, 0.05); s.cards = [];
    if (s.step !== last) { log.push([E.STEPS[s.step].id, Math.round(s.t), Math.round(s.money), s.taxis.length, s.paid, s.lost]); last = s.step; }
    if ((click += 0.05) >= 1.1 * react) { click = 0; const w = E.waiting(s).sort((a, b) => a.left - b.left)[0]; if (w) E.send(s, w.id); }
    if ((think += 0.05) < 2.5 * react) continue; think = 0;
    const id = E.STEPS[s.step].id, m0 = s.machines[0];
    for (const m of s.machines) if (!m.up || m.svcs.some(v => !v.up)) E.restart(s, m.id);
    if (id === 'serveur') E.buy(s, 'server');
    if (id === 'carte') E.buy(s, 'pay', { m: m0.id });
    if (id === 'hyperviseur') E.buy(s, 'hv');
    if (id === 'generation') E.setGen(s, seed % 2 ? 3 : 2);
    if (id === 'cloud') E.buy(s, 'cloud');
    if (id === 'louer' && !s.machines.some(m => !m.own)) E.buy(s, 'vm', { type: 'gen', svc: 'courses' });
    if (id === 'image') E.buy(s, 'image'); if (id === 'sms') E.buy(s, 'sms'); if (id === 'conteneurs') E.buy(s, 'docker');
    if (id === 'ranger') { const p = E.hosts(s, 'pay')[0]; if (p && p.svcs.length < 2) E.addSvc(s, p.id, 'sms'); }
    if (id === 'limites') E.buy(s, 'limits'); if (id === 'dockerfile') E.shipImage(s, ['FROM', 'RUN', 'ADD', 'CMD']);
    if (id === 'orchestrer') E.setOrch(s, 'swarm');
    // un service disparu avec sa machine
    for (const k in E.SVC) if ((k === 'courses' ? s.has.server : s.has[k]) && !E.hosts(s, k).length) { const h = s.machines.find(m => E.canHost(s, m, k)); if (h) E.addSvc(s, h.id, k); else E.buy(s, 'vm', { svc: k }); }
    // de la puissance si ça sature
    const sat = s.machines.find(E.saturated);
    if (smart && sat && s.has.cloud && s.step > E.stepIndex('louer') && s.machines.every(m => m.up) && s.machines.length < 6) { const k = sat.svcs[0].k; if (E.buy(s, 'vm', { type: 'cpu', svc: k }) && s.has.docker) for (const v of sat.svcs) E.addSvc(s, s.machines.at(-1).id, v.k); }
    const need = E.demand(s) * E.rideTime(s) * 1.25, keep = s.step >= 3 && s.step !== E.stepIndex('match') ? 0.75 : 1;
    if (s.taxis.length < need && s.money * keep >= E.ITEMS.taxi.price(s)) E.buy(s, 'taxi');
    else if (s.step >= 3 && s.taxis.length >= 4 && s.money > 4 * E.ITEMS.engine.price(s)) E.buy(s, 'engine');
    if (id === 'match' && !s.match?.on) { if (smart) { if (E.waiting(s).length) continue; for (const k in E.SVC) E.setWant(s, k, k === 'courses' ? 3 : 2); const cpu = s.machines.reduce((a, m) => a + E.power(s, m), 0); if (cpu < 4) E.buy(s, 'vm', { type: 'cpu' }); if (s.taxis.length < 11 || cpu < 4) { E.buy(s, 'taxi'); E.buy(s, 'engine'); if (s.t - s.stepT < 240) continue; } if (s.machines.some(m => !m.up)) continue; } E.startMatch(s); }
  }
  return { s, log };
}

// Ouvrir la ligne d'un chapitre : attendre d'avoir l'argent, payer, commencer.
export function open(s, n) { const t0 = s.t; while (E.nextLine(s) && !s.emp.auto && !E.launch(s)) { E.tick(s, 0.05); s.cards = []; if (s.t - t0 > 400) throw Error('ligne trop chère ' + n); } E['start' + n](s); }
// Pour tester un chapitre seul : les projets se lancent tout seuls, gratuitement.
export const auto = s => { s.emp.auto = 1; return s; };
