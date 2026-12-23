// The computer drivers. They look down the road, pick a lane, drift the real bends
// and use what they are holding. Same rules, same kart as you.
import { MAIN, PARK, LENGTH, ROAD, PARK_IN, PARK_OUT, PUDDLES, LIM, LAWNS, GATE, JUMP, AUTOS, sample, wrap, height } from './track.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const f = {}, LANES = [-3.9, -2, 0, 2, 3.9];
const bend = (P, s, len) => { let n = 0; for (let i = 0; i < 6; i++) { sample(P, s + len * i / 5, f); n += f.k; } return n / 6; };

export function think(r, k, dt) {
  const m = k.mind, inp = k.in, P = k.path ? PARK : MAIN, sk = m.skill; m.t -= dt;
  if (m.t <= 0) { m.t = .22 + r.rand() * .2; plan(r, k); }
  // aim at a point down the road
  const look = 4.5 + k.v * .42; let ax, az;
  if (m.park && !k.path) { const e = wrap(k.s - PARK_IN); sample(PARK, clamp(e + look, 2, PARK.len), f); ax = f.x; az = f.z; if (k.s > PARK_IN + 40 && k.s < PARK_OUT) m.park = 0; }
  else if (k.path && k.s + look > PARK.len) { sample(MAIN, PARK_OUT + k.s + look - PARK.len, f); ax = f.x; az = f.z; }
  else { sample(P, k.s + look, f); m.lane = (m.lane ?? k.off) + clamp(m.off - (m.lane ?? k.off), -7 * dt, 7 * dt); ax = f.x + f.tz * m.lane; az = f.z - f.tx * m.lane; }
  const wob = Math.sin(r.t * .9 + m.wob) * (1 - sk) * .05, err = turnTo(k.drift ? k.d : k.h, Math.atan2(ax - k.x, az - k.z)) + wob;
  inp.steer = clamp(err * 3.1, -1, 1);

  // drift the bends that are worth it
  const now = bend(P, k.s + 2, 12 + k.v * .3), need = now * k.v;
  if (!k.drift) inp.drift = Math.abs(need) > .60 + (1 - sk) * .16 && k.v > 14 && err * need > -.02 && !m.park && !k.zoom && !(k.id === 'dachshund' && k.active > 0) && !k.path;
  if (k.drift) {
    const rate = need * k.drift + err * k.drift * 2.6; inp.tight = clamp((rate - .80) / 1.42, 0, 1); inp.steer = k.drift;
    inp.drift = rate > .16 && !(k.held > 1.86 + (1 - sk) * .6 && Math.abs(need) < .85) && k.held < 3.4;
  }
  uses(r, k, dt);
}

function plan(r, k) {
  const m = k.mind; if (k.path) { let best = 1e9; for (const o of [-5, -2.5, 0, 2.5]) { let c = Math.abs(o) * .3; if (k.s < 40 && k.s > 6 && o > -2 && !(k.id === 'indie' && k.active)) c += 6; for (const b of r.boxes) if (b.path && b.back <= 0 && !k.item && b.s > k.s) c -= Math.max(0, 2 - Math.abs(b.off - o)); for (const l of r.loose) if (l.path && (l.kind === 'poop' || (l.kind === 'soap' && l.by !== k.i)) && l.s > k.s && Math.abs(l.off - o) < 1.8) c += 9; if (c < best) { best = c; m.off = o; } } return; }
  const free = k.id === 'indie' && k.active > .8, look = 34;
  // through the park? only with something to push through the grass
  const toPark = wrap(PARK_IN - k.s);
  if (toPark > 0 && toPark < 13 && !m.asked) { m.asked = true; m.park = free || ((k.boost > 1 || k.item === 'biscuit' || k.zoom > 1) && r.rand() < .35 + .5 * m.skill) ? 1 : 0; }
  if (toPark > 40 || toPark < -40) m.asked = false;
  const curve = bend(MAIN, k.s + 6, 22), inside = clamp(curve * 150, -3.4, 3.4); let best = 1e9;
  const i14 = Math.round((k.s + 14) / MAIN.step) % MAIN.n, tail = lead(r, k), lanes = free ? [...LANES, LIM.L[i14] - 2.2, 2.2 - LIM.R[i14]] : tail && k.tow < 1 ? [...LANES, clamp(tail.off, -3.9, 3.9)] : LANES, gate = wrap(GATE.s - k.s), then = r.t + gate / Math.max(8, k.v), wood = wrap(JUMP.s - k.s), at = m.grudge ? r.after(k) : 99, near = at > -9 && at < 15 ? r.karts[r.you] : null;
  for (const o of lanes) {
    let c = Math.abs(o - (free && Math.abs(curve) > .008 ? 9 * Math.sign(curve) : inside)) * .55 + Math.abs(o - k.off) * .16;
    if (gate > 0 && gate < 46) { if (Math.abs(o) < 1.2) c += 2; else if (r.shut(Math.sign(o), then) && k.zoom <= 0) c += 6 + 5 * m.skill; }                // which half will be open by then?
    if (wood > 0 && wood < 40) c += Math.abs(o - JUMP.off) < 1.3 ? -3.6 * m.skill * (k.item ? 1.3 : .8) : 0; else if (wood > -JUMP.sand.along - 3 && wood <= 0 && !k.air && Math.abs(o - JUMP.off) < JUMP.sand.r + .8) c += 5;
    for (const p of PUDDLES) { const d = wrap(p.s - k.s); if (!free && d > 1 && d < look && Math.abs(p.off - o) < p.r + .9) c += 5; }
    const cow = r.cow, dc = wrap(cow.s - k.s); if (dc > -1 && dc < look + 10 && Math.abs(cow.off - o) < 3.1) c += 12;
    for (const a of AUTOS) { const d = wrap(a.s - k.s); if (d > -1 && d < look && Math.abs(a.off - o) < 2.5) c += 12; }
    if (tail) c += Math.abs(tail.off - o) < 1.2 ? (k.tow < 1 ? -2.6 * m.skill : 5) : 0;                    // tuck in behind, and when it is time, come out
    if (m.grudge && near && Math.abs(near.off - o) < 1.3) c -= 2.6;                                       // wherever you are going, so is it
    for (const l of r.loose) if (!l.path) { const d = wrap(l.s - k.s); if (d > 1 && d < look && Math.abs(l.off - o) < 1.7) c += l.kind === 'soap' && l.by === k.i ? 0 : l.kind === 'poop' || l.kind === 'soap' ? (k.id === 'labrador' && k.active > 0 ? -1 : 5 + 5 * m.skill) : k.item ? 0 : -3; }
    for (const b of r.boxes) if (!b.path && b.back <= 0) { const d = wrap(b.s - k.s); if (d > 2 && d < look + 6) c -= Math.max(0, 1 - Math.abs(b.off - o) / 1.6) * (k.item ? 1.2 : 4.6); }
    for (const q of r.karts) if (q !== k && !q.path) { const d = wrap(q.s - k.s); if (d > 0 && d < 9 && q.v < k.v + 1 && Math.abs(q.off - o) < 1.9) c += 2.4; }
    if (c < best) { best = c; m.off = o; }
  }
  m.off += (r.rand() - .5) * (1.3 - m.skill) * 1.2;
}

// whoever is close enough in front to hide behind
function lead(r, k) { let o = null, best = 13; for (const q of r.karts) if (q !== k && !q.path && !q.leap && q.v > 12) { const d = wrap(q.s - k.s); if (d > 2.6 && d < best && Math.abs(q.off - k.off) < 4.5) { best = d; o = q; } } return o; }

function uses(r, k, dt) {
  const m = k.mind, inp = k.in; if (r.t < 1 || k.done) return; const gapAhead = near(r, k, 1), gapBehind = near(r, k, -1);
  if (k.item) {
    m.hold += dt; let go = false; const it = k.item;
    if (m.hold > m.want * .5) {
      if (it === 'biscuit') go = k.path === 1 || (!m.park && Math.abs(bend(MAIN, k.s, 40)) < .022 && wrap(PARK_IN - k.s) > 90 | wrap(PARK_IN - k.s) < 0) || m.hold > 9;
      else if (it === 'ball') go = (gapAhead < 26 && gapAhead > 3 && Math.abs(k.k) < .03) || m.hold > 11;
      else if (it === 'poop') go = (gapBehind < 14) || m.hold > 8;
      else if (it === 'cone') go = !k.cone; else go = true;
      // the one with the grudge has been saving these for you
      if (m.grudge && m.hold < 14 && (it === 'ball' || it === 'poop')) { const d = r.after(k); go = it === 'ball' ? d > 4 && d < 30 && Math.abs(k.k) < .03 : d < -2 && d > -13; }
    }
    if (go) { inp.use = true; m.hold = 0; m.want = .8 + r.rand() * 2.4; }
  } else m.hold = 0;
  if (k.power >= 1 && !k.active) {
    m.full = (m.full || 0) + dt; let go = m.full > 13; const s = k.s, K = r.karts;
    if (m.full > .3 + (1 - m.skill)) switch (k.id) {
      case 'indie': go ||= !k.path && ((s > PARK_IN - 34 && s < PARK_IN - 4) || (m.full > 5 && LAWNS.some(([a, b]) => s > a - 4 && s < b - 22))); break;
      case 'labrador': { let n = 0; for (const b of r.boxes) if (b.back <= 0 && !b.path && wrap(b.s - s) > 0 && wrap(b.s - s) < 32) n++; go ||= n > 2; break; }
      case 'husky': go ||= k.place >= 4 || (k.place > 1 && m.full > 6); break;
      case 'dachshund': go ||= !k.path && k.place < 8 && gapBehind < 11 && !(s > PARK_IN - 26 && s < PARK_IN + 38); break;
      case 'ginger': go ||= Math.abs(bend(MAIN, s, 34)) < .012 && Math.abs(bend(MAIN, s + 34, 30)) < .02; break;
      case 'black': go ||= !k.path && k.place < 6 && gapBehind < 30 && k.place > 0; break;
      case 'persian': go ||= r.balls.some(b => b.by !== k.i && wrap(k.s - b.s) > 0 && wrap(k.s - b.s) < 24) || (k.place === 1 && r.vacs.length > 0) || r.lines.some(l => !l.hit.has(k.i) && wrap(l.s - s) > 0 && wrap(l.s - s) < 26) || r.loose.some(l => (l.kind === 'poop' || l.kind === 'soap') && !l.path && wrap(l.s - s) > 0 && wrap(l.s - s) < 12 && Math.abs(l.off - k.off) < 1.8) || m.full > 8; break;
      case 'tuxedo': { let n = 0; for (const o of K) if (o !== k && (o.item || o.cone)) n += o.prog > k.prog ? 1 : .4; go ||= n >= 3; break; }
      case 'golden': go ||= k.place > 1 && (r.ahead(k, 60).length > 1 || (gapAhead < 40 && m.full > 4)); break;
      case 'shepherd': go ||= k.place > 1 && gapAhead < 70 && (k.place > 2 || m.full > 3); break;
      case 'rottweiler': go ||= gapAhead < 11 || gapBehind < 5; break;
      case 'cocker': go ||= gapAhead > 2 && gapAhead < 14; break;
      case 'poodle': go ||= k.place < 8 && gapBehind < 24; break;
      case 'dane': go ||= gapAhead > 6 && gapAhead < 30 && (k.path === 1 || height(s) > -.4); break;
    }
    if (go) { inp.fire = true; m.full = 0; }
  }
}
function near(r, k, dir) { let best = 999; for (const o of r.karts) if (o !== k && !o.done) { const d = (o.prog - k.prog) * dir; if (d > 0 && d < best) best = d; } return best; }

// Someone who has never held the game before: sees the road late, steers in lurches, never drifts.
export function clumsy(r, k, dt, { late = .32, drifts = false } = {}) {
  const m = k.mind, inp = k.in; sample(k.path ? PARK : MAIN, k.s + 6 + k.v * .34, f); m.seen.push(turnTo(k.h, Math.atan2(f.x - k.x, f.z - k.z))); if (m.seen.length > late * 60) m.seen.shift();
  const e = m.seen[0]; m.st = m.st || 0; const want = Math.abs(e) < .07 ? 0 : clamp(e * 3.4, -1, 1); m.st += clamp(want - m.st, -5 * dt, 5 * dt); inp.steer = m.st; inp.drift = false;
  if (drifts) { const b = bend(MAIN, k.s + 3, 18) * k.v; if (!k.drift) inp.drift = Math.abs(b) > .72 && k.v > 14 && !k.path && e * b > 0; else { const rate = b * k.drift + e * k.drift * 2.2; inp.tight = clamp((rate - .8) / 1.42, 0, 1); inp.drift = rate > .2; inp.steer = k.drift; } }
  if (k.item) { m.hold += dt; if (m.hold > m.want + .6) { inp.use = true; m.hold = 0; m.want = .5 + r.rand() * 3; } }
  if (k.power >= 1) { m.full = (m.full || 0) + dt; if (m.full > 2.5) { inp.fire = true; m.full = 0; } }
}
