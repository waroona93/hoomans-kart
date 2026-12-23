// How the computer drives in the parking: pick somebody (or something) every half second, aim
// a little ahead of it, and steer round whatever is in the way.
import { clear, boxed, RAMPS, RAMP } from './arena.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const HUNT = 5;                                             // somebody is always coming for you
const LOOK = [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.55, -1.55, 2.1, -2.1];
const rel = (k, o) => { const dx = o.x - k.x, dz = o.z - k.z; return { d: Math.hypot(dx, dz), a: turnTo(k.h, Math.atan2(dx, dz)) }; };

const side = (x, z, s, c) => RAMPS.some(p => boxed(p, RAMP.w, RAMP.l, x, z) < 1.1 && s * p.s + c * p.c < .8);   // a ramp is only a ramp from one end

function pick(w, k) {
  const m = k.mind, weak = k.hp < 32, out = Math.hypot(k.x, k.z); let best = -1e9; m.kind = 'mid'; m.to = -1;
  const offer = (s, kind, to) => { if (s > best) { best = s; m.kind = kind; m.to = to; } };
  const sore = w.karts.some(q => q.mind.grudge && !q.out);                                      // somebody here has not forgiven you. the rest leave them to it
  offer(out > w.ring - 1 ? 60 : out > w.ring - 4 ? 24 : -20, 'mid', -1);
  for (const o of w.karts) {
    if (o === k || o.out || w.calm(o)) continue; const { d, a } = rel(k, o); let crowd = 0; for (const q of w.karts) if (q !== k && q !== o && !q.out && q.mind.kind === 'kart' && q.mind.to === o.i) crowd++;
    if (o.i === w.you && crowd >= (w.t < 45 && w.left > 3 ? 1 : 2)) continue;                 // one at a time, please
    const seen = -Math.cos(turnTo(o.h, Math.atan2(o.x - k.x, o.z - k.z)));                      // 1 = it is looking straight at us
    offer(26 - d * .4 - Math.abs(a) * 6 + (100 - o.hp) * .09 - seen * 4 - crowd * 5 + (o.stop > 0 || o.spin > 0 ? 9 : 0) + (o.i === k.by && k.byT > 0 ? 4 : 0) + (o.i === w.you && !crowd && w.t > 4 ? HUNT * (sore && !m.grudge ? .2 : 1) : 0) + (o.i === w.you && m.grudge && w.t > 2 ? 9 : 0) + w.rand() * 6 - (weak ? 14 : 0) + (k.can > 0 || k.zoom > 0 ? 12 : 0) - (d < 7 && Math.abs(a) > .5 ? 7 : 0) - (m.away > 0 && d < 9 ? 22 : 0), 'kart', o.i);
  }
  if (!k.item) w.boxes.forEach((b, i) => { if (b.back > 0) return; const { d, a } = rel(k, b); offer(19 - d * .52 - Math.abs(a) * 5 + (weak ? 12 : 0) + w.rand() * 5, 'box', i); });
  if (k.hp < 96) for (const o of w.loose) { if (o.kind === 'poop' || o.kind === 'soap') continue; const { d, a } = rel(k, o); offer(15 - d * .6 - Math.abs(a) * 5 + (100 - k.hp) * .1, 'bit', o.id); }
}

export function plot(w, k, dt) {
  const m = k.mind, inp = k.in; m.t -= dt; m.clock = (m.clock || 0) + dt;
  const T = () => m.kind === 'kart' ? w.karts[m.to] : m.kind === 'box' ? w.boxes[m.to] : m.kind === 'bit' ? w.loose.find(o => o.id === m.to) : null;
  let g = T(); if (m.t <= 0 || (m.kind === 'kart' && (g.out || w.calm(g))) || (m.kind === 'box' && g.back > 0) || (m.kind === 'bit' && !g)) { pick(w, k); m.t = .3 + w.rand() * .35; m.off = (w.rand() - .5) * (1.15 - m.skill) * .5; g = T(); }
  let x = 0, z = 0, d = 0; if (g) { d = Math.hypot(g.x - k.x, g.z - k.z); const lead = g.vx === undefined ? 0 : clamp(d / 19, 0, .75) * (.5 + .5 * m.skill); x = g.x + (g.vx || 0) * lead; z = g.z + (g.vz || 0) * lead; } else { const a = m.wob + m.clock * .5; x = Math.sin(a) * 6; z = Math.cos(a) * 6; }
  let want = Math.atan2(x - k.x, z - k.z) + (g ? m.off : 0);
  const want0 = want;
  // things in the way
  if (!(k.id === 'indie' && k.active > 0)) for (const o of LOOK) {
    const h = want + o, s = Math.sin(h), c = Math.cos(h), far = Math.min(8, d || 8); let ok = true;
    for (let q = 2.4; q <= far; q += 1.7) if (!clear(k.x + s * q, k.z + c * q, 1.3, w.t + .6, w.cars) || side(k.x + s * q, k.z + c * q, s, c)) { ok = false; break; }
    if (ok) { for (const p of w.loose) if (p.kind === 'poop' || (p.kind === 'soap' && p.by !== k.i)) { const dx = p.x - k.x, dz = p.z - k.z, f = dx * s + dz * c; if (f > 0 && f < 8 && Math.abs(dx * c - dz * s) < 1.7) { ok = false; break; } } }
    if (ok) { want = h; break; }
  }
  let e = turnTo(k.h, want);
  // leaning on somebody instead of hitting them: peel off, get some road, come back
  let near = null, nd = 3.6; for (const o of w.karts) { if (o === k || o.out > 3) continue; const r = rel(k, o); if (r.d < nd && Math.abs(r.a) < 1.25) { nd = r.d; near = r; } }
  if (near && k.v < 6.5 && !k.air) m.press = (m.press || 0) + dt; else m.press = Math.max(0, (m.press || 0) - dt);
  if (m.press > .16) { m.press = 0; m.flee = .45 + w.rand() * .35; m.side = near.a > 0 ? -1 : 1; m.away = 1.1; }
  if (w.t > 1 && k.v < 2.2 && !k.stop && !k.spin && !k.daze) m.stuck += dt; else m.stuck = Math.max(0, m.stuck - dt * 2);
  if (m.stuck > .5) { m.flee = .7; m.side = w.rand() < .5 ? 1 : -1; m.stuck = 0; }
  if (m.away > 0) m.away -= dt; if (m.flee > 0) { m.flee -= dt; e = m.side * 1.5; }
  const st = clamp(e * 2.6, -1, 1); inp.steer = st; inp.drift = Math.abs(e) > (k.drift ? .35 : 1.25) && Math.abs(st) > .3; inp.tight = clamp(Math.abs(e) - .6, 0, 1);

  if (k.item) {
    m.hold += dt; const it = k.item, o = m.kind === 'kart' ? g : null, on = o ? Math.abs(turnTo(k.h, Math.atan2(o.x - k.x, o.z - k.z))) : 9, late = m.hold > m.want + 7;
    let yes = false; if (m.hold > m.want * .6) yes = it === 'ball' ? on < .28 && d < 22 : it === 'biscuit' ? on < .22 && d > 5 && d < 20 : it === 'can' ? on < .5 && d < 16 : it === 'tape' ? k.hp < 72 : it === 'cone' ? !k.cone : it === 'poop' ? w.karts.some(q => { if (q === k || q.out) return false; const r = rel(k, q); return Math.abs(r.a) > 2.4 && r.d < 9; }) : true;
    if (yes || (late && !(it === 'tape' && k.hp > 90))) { inp.use = true; m.hold = 0; m.want = .5 + w.rand() * 1.6; }
  } else {
    // a clear run at somebody's side: rear up and go. only one of them at a time does it to you
    m.hold = 0; const o = m.kind === 'kart' ? g : null, yours = o && o.i === w.you;
    if (o && !k.rest && !k.wind && !k.air && k.v > 4 && d > 4.2 && d < 12 && want === want0 && Math.abs(turnTo(k.h, Math.atan2(x - k.x, z - k.z))) < .17 + .1 * m.skill && !(yours && w.t < w.nextGo)) { m.itch = (m.itch || 0) + dt; if (m.itch > .32 - .24 * m.skill) { m.itch = 0; inp.use = true; if (yours) w.nextGo = w.t + 3.4 - 1.5 * w.level; } } else m.itch = 0;
  }
  if (k.power >= 1 && !k.active) {
    const near = (r) => w.karts.filter(o => o !== k && !o.out && Math.hypot(o.x - k.x, o.z - k.z) < r).length; let go = false;
    switch (k.id) {
      case 'indie': go = m.kind === 'kart' && d < 16; break; case 'labrador': go = k.hp < 78 || w.loose.length > 6; break; case 'husky': go = near(12) >= Math.min(2, w.left - 1); break;
      case 'dachshund': go = near(7) >= 1; break; case 'ginger': go = m.kind === 'kart' && d > 5 && d < 20 && Math.abs(e) < .3; break; case 'black': go = near(9) >= 1; break;
      case 'persian': go = k.hp < 85 && near(9) >= 1; break; case 'golden': go = m.kind === 'kart' && d < 24 && Math.abs(e) < .5; break; case 'shepherd': go = near(14) >= Math.min(2, w.left - 1); break;
      case 'rottweiler': go = near(9) >= 1; break; case 'cocker': go = m.kind === 'kart' && d < 11 && Math.abs(e) < .4; break; case 'poodle': go = near(9) >= 1; break; case 'dane': go = near(20) >= 1; break; default: go = w.karts.filter(o => o !== k && !o.out && (o.item || o.cone || o.can > 0)).length >= Math.min(3, w.left - 1);
    }
    m.full = (m.full || 0) + dt; if (go || m.full > 9) { inp.fire = true; m.full = 0; }
  }
}

// people, for testing: they see the nearest kart late, and only the good ones whip round
export function learner(w, k, dt, { late = .32, drifts = false } = {}) {
  const m = k.mind, inp = k.in; let g = null, best = 1e9;
  for (const o of w.karts) { if (o === k || o.out) continue; const r = rel(k, o), s = r.d + Math.abs(r.a) * (drifts ? 8 : 5) - (o === m.g ? 3 : 0) + (r.d < 4 && k.v < 6 ? 14 : 0); if (s < best) { best = s; g = o; } } m.g = g;
  if (!k.item) for (const b of w.boxes) { if (b.back > 0) continue; const r = rel(k, b), s = r.d + Math.abs(r.a) * 8 + (drifts ? 4 : 9); if (s < best) { best = s; g = b; } }
  m.seen = m.seen || []; m.seen.push(g ? turnTo(k.h, Math.atan2(g.x - k.x, g.z - k.z)) : 0); if (m.seen.length > late * 60) m.seen.shift(); const e = m.seen[0];
  m.st = m.st || 0; m.st += clamp((Math.abs(e) < .07 ? 0 : clamp(e * 2.2, -1, 1)) - m.st, -5 * dt, 5 * dt); inp.steer = m.st; inp.drift = drifts && Math.abs(e) > (k.drift ? .4 : 1.2); inp.tight = clamp(Math.abs(e) - .7, 0, 1);
  if (k.item) { m.hold += dt; if (m.hold > m.want + .6) { inp.use = true; m.hold = 0; m.want = .4 + w.rand() * 2; } }
  else if (k.lock >= 0 && !k.rest && !k.dash) { m.itch = (m.itch || 0) + dt; if (m.itch > late + .12) { inp.use = true; m.itch = 0; } }                      // the ring is on somebody: tap
  else if (g && g.hp !== undefined && !k.rest) { const d = rel(k, g); if (d.d > 3.5 && d.d < 10 && Math.abs(e) < .22) { m.itch = (m.itch || 0) + dt; if (m.itch > (drifts ? .16 : .5)) { inp.use = true; m.itch = 0; } } else m.itch = 0; }
  if (k.power >= 1) { m.full = (m.full || 0) + dt; if (m.full > 2) { inp.fire = true; m.full = 0; } }
}
