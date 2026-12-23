// WRECK: eight karts in the visitor parking, last one still in one piece wins. The pets are
// never hurt, only the things they took over. Same idea as race.js: fixed steps, no graphics.
//
// Every kart has two directions. h is where the driver wants to point, H is where the kart is
// actually pointing. The tyres pull H back to h, and a good hit makes them lose that argument.
import { PILLARS, PILLAR, CARS, CAR, RAMPS, RAMP, COW, SPOTS, STUFF, LITTER, RING, ring, wall, boxed, floor, wet, clear } from './arena.js';
import { STILL, weigh, corner, touch, pole, bounce, part } from './body.js';
import { PETS, on } from './pets.js';
import { plot } from './wreck-driver.js';
import { DT, DRIFT, BURST } from './race.js';

export { DT };
export const TOP = 17.6, R = 1.1, FULL = 100, STAGES = [75, 50, 25];      // health left when the next bit falls off
export const LONG = 4.7, LINE = 5.6, SHOUT = 19, PULL = 24, DESK = 17, GUST = 14;      // DESK: how far a register reaches. GUST: how far a fan does
const TURN = 2.35, GRAV = 24, GRIP = 34, SOFT = 3.4, HURT = .08, EASE = .36;           // SOFT: slower than this and it is only a nudge
export const REST = 1.6, REACH = 17; const DASH = .6, WIND = .42, BACK = 8.5;                                  // a lunge: how long it lasts, how long a rival rears up before it, how long until the next one
// hits in a row. the third counts double, the fourth three times, the fifth and on four. what that adds up to is only yours once
// secs go by without a new one. get properly hit before that and it is gone
export const CHAIN = { from: 3, most: 4, secs: 3.8, hit: 1.6, hurt: 7 };
const YOURS = 1.35, PER = 420, WHOLE = 15000;                             // your hits count for a little more. rupees for a point of damage, and for finishing it
const BODY = { indie: [1.1, 1.1], labrador: [1.2, 1.2], husky: [1.15, .97], dachshund: [.66, 1.95], ginger: [1, 1], black: [1.25, 1.22], persian: [1.14, 1.05], tuxedo: [1.02, 1.28], golden: [1.1, 1.22], shepherd: [1.05, 1.02], rottweiler: [1.08, 1.34], cocker: [1.05, 1.2], poodle: [1.12, 1.42], dane: [1.0, 1.24] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hit = {}, q0 = {}, q1 = {};
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const BAG = { biscuit: 22, ball: 25, poop: 11, cone: 13, can: 17, tape: 12 }, WORN = { biscuit: 17, ball: 20, poop: 8, cone: 18, can: 12, tape: 30, vacuum: 9 };
const k0 = (k, nx, nz) => k.v < 7 && !k.out && Math.sin(k.h) * nx + Math.cos(k.h) * nz > .35;                 // leaning on something in that direction

export class Wreck {
  constructor({ grid, you = -1, seed = 1, level = .7, grudge = '', countdown = 3.2 }) {
    let a = seed >>> 0; this.rand = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Object.assign(this, { kind: 'wreck', you, level, t: -countdown, events: [], over: false, left: grid.length, balls: [], loose: [], vacs: [], lines: [], uid: 1, ring: RING.big, cow: { x: 0, z: 0, h: .7, moo: 0 } });
    this.nextGo = 0; this.karts = grid.map((id, i) => this.newKart(id, i, grid.length)); for (const k of this.karts) k.mind.grudge = k.i !== you && k.id === grudge;
    this.boxes = SPOTS.map(([x, z]) => ({ x, z, y: floor(x, z), back: 0, path: 0 }));
    this.cars = CARS.map(({ x, z, h }) => { const c = { x, z, y: 0, H: h, s: Math.sin(h), c: Math.cos(h), vx: 0, vz: 0, w: 0, bw: CAR.w, bl: CAR.l, loud: 0, rock: 0, dents: 0 }; weigh(c, CAR.m); return c; });
    this.stuff = LITTER.map(([kind, x, z, h], i) => ({ i, kind, x, z, y: 0, h, vx: 0, vz: 0, vy: 0, r: STUFF[kind].r, tip: 0, tw: 0, dir: h, w: 0, busy: 0, down: false, by: -1 }));
  }
  newKart(id, i, n) {
    const a = (i + .5) / n * Math.PI * 2, x = Math.sin(a) * 24, z = Math.cos(a) * 24, h = a + Math.PI, [bw, bl] = BODY[id];
    const k = { i, id, pet: PETS[id], heavy: 1 + (PETS[id].weight - 1) * .5, bw, bl, x, z, y: 0, vx: 0, vz: 0, vy: 0, air: false, h, H: h, w: 0, d: h, v: 0, slip: 0, steer: 0, path: 0, ground: 0, gy: 0, s: Math.sin(h), c: Math.cos(h),
      lx: 0, lz: 0, lvx: 0, lvz: 0, ox: 0, oz: 0, flip: 0, flipT: 1, turns: 0, fx: 0, fz: 1,                                // how it leans, and a somersault if it is in one
      hp: FULL, stage: 0, taped: 0, wrecks: 0, dealt: 0, bill: 0, tally: {}, chain: 0, chainT: 0, pot: 0, run: 0, last: -1, lastT: -9, out: 0, place: 0, by: -1, byT: 0, thrown: 0, daze: 0, mercy: 0, swing: 0, recent: [], rub: [], beyond: 0,
      drift: 0, held: 0, tight: 0, boost: 0, zoom: 0, item: null, cone: false, can: 0, power: 0, active: 0, spin: 0, stop: 0, safe: 0, bump: 0, dash: 0, rest: 0, wind: 0, yours: 0, done: 0, help: i === this.you ? 1 : 0, lock: -1, leap: null, drip: 0, blown: 0, jam: 0, free: 0, px: 0, pz: 0,
      in: { steer: 0, drift: false, tight: 0, back: 0, use: false, fire: false }, mind: { t: this.rand() * .4, kind: '', to: -1, off: 0, hold: 0, want: .6 + this.rand() * 1.4, stuck: 0, flee: 0, skill: .5 + this.rand() * .5, wob: this.rand() * 6 } };
    weigh(k, k.heavy); k.im0 = k.im; k.ii0 = k.ii; return k;
  }
  say(type, k, more) { this.events.push({ type, k: k ? k.i : -1, ...more }); }

  step() {
    const dt = DT, was = this.t; this.t += dt; const go = this.t >= 0;
    if (go && was < 0) this.say('go');
    if (was < RING.from && this.t >= RING.from) this.say('ring');
    this.ring = ring(this.t);
    for (const k of this.karts) {
      if (k.out) { k.out += dt; if (k.out < 6) this.slide(k, dt); continue; }
      if (this.over) Object.assign(k.in, { steer: 0, drift: false, tight: 0, back: 0, use: false, fire: false });   // it has won. it rolls to a stop and sits there
      else if (k.i !== this.you || k.auto) plot(this, k, dt);
      if (go) { if (!this.over) this.act(k); if (k.leap) this.fly(k, dt); else this.drive(k, dt); }
    }
    if (!go) return;
    for (const k of this.karts) { const f = k.out || this.calm(k) ? 1 / 30 : 1; k.im = k.im0 * f; k.ii = k.ii0 * f; }
    this.crash(dt); this.parked(dt); for (const k of this.karts) if (!k.out || k.out < 6) this.fence(k, dt);
    this.things(dt); this.litter(dt); if (this.over) return; this.line(dt);
    if (this.left <= 1) { this.over = true; const w = this.karts.find(k => !k.out); if (w) { w.place = 1; w.done = this.t; w.active = w.zoom = w.swing = w.boost = w.dash = 0; this.bank(w); this.say('last', w); } }
  }

  /* ---------- driving ---------- */
  drive(k, dt) {
    const p = k.pet, inp = k.in;
    if (k.i !== this.you && k.dash > 0 && k.dash <= dt && k.aim >= 0 && !k.struck && !this.karts[k.aim].out && Math.hypot(this.karts[k.aim].x - k.x, this.karts[k.aim].z - k.z) < 7) this.say('missed', k, { at: k.aim });
    for (const t of ['boost', 'zoom', 'spin', 'stop', 'safe', 'bump', 'daze', 'mercy', 'thrown', 'byT', 'can', 'dash', 'rest', 'yours', 'blown']) if (k[t] > 0) k[t] = Math.max(0, k[t] - dt);
    if (k.chainT > 0 && (k.chainT -= dt) <= 0) this.bank(k);
    for (let i = 0; i < 8; i++) { if (k.recent[i] > 0) k.recent[i] -= dt; if (k.rub[i] > 0) k.rub[i] -= dt; }
    if (k.active > 0) { k.active = Math.max(0, k.active - dt); if (!k.active) { k.swing = 0; this.say('fade', k); } }
    this.charge(k, dt * .013); if (k.wind > 0) { if (k.spin || k.stop || k.air || k.daze > .3) k.wind = 0; else if ((k.wind -= dt) <= 0) { k.wind = 0; this.go(k); } }
    if (k.help) { const o = this.aim(k); k.lock = o ? o.i : -1; k.bl = BODY[k.id][1] + (k.dash > 0 && !k.struck ? .4 : 0); }        // and its nose is a little longer than it looks
    // wedged between a ramp and a parked car, or nose to nose with somebody: after a moment it backs out by itself, nose towards the open
    if (k.free > 0) k.free -= dt; else if (k.v < 2.2 && this.t > 1 && !this.over && !k.spin && !k.stop && !k.air && !k.wind && k.daze <= 0 && !(inp.back > .3)) { if ((k.jam += dt) > .8) { k.jam = 0; k.free = .85; } } else k.jam = 0;
    const out = k.spin > 0 || k.stop > 0, wild = k.zoom > 0, back = (inp.back > .3 || k.free > 0) && !out && !wild && !k.dash, cross = on(k, 'rottweiler'), sharp = k.id === 'indie' && k.active > 0, long = k.id === 'dachshund' && k.active > 0, dash = k.dash > 0, slick = !k.air && !sharp && !dash && wet(k.x, k.z); k.ground = slick ? 1 : 0;
    const hold = k.air ? 0 : k.spin > 0 ? .07 : k.daze > 0 ? clamp(1 - k.daze / .6, .1, 1) : 1;                  // how much say the tyres have
    let steer = clamp(inp.steer, -1, 1); if (wild) steer = clamp(steer * .8 + Math.sin(this.t * 6.1 + k.i) * .3, -1, 1);
    k.steer += (steer - k.steer) * Math.min(1, dt * 13);

    if (!k.drift && inp.drift && !out && !dash && !k.air && k.daze < .2 && k.v > 5 && !long && !back && Math.abs(inp.steer) > .3) { k.drift = Math.sign(inp.steer); k.held = 0; this.say('drift', k); }
    if (k.drift && (!inp.drift || out || inp.steer * k.drift < -.3)) {
      let n = 0; while (n < 3 && k.held >= DRIFT[n]) n++;
      if (n && !out) { this.kick(k, BURST[n - 1] * .8); this.say('burst', k, { n }); }
      k.drift = 0; k.held = 0;
    }
    // where the driver points it
    let yaw = 0;
    if (!out) {
      if (k.drift) { k.tight += (clamp(inp.tight, 0, 1) - k.tight) * Math.min(1, dt * 9); yaw = k.drift * (2.5 + 1.3 * k.tight); if (!k.air) { k.held += dt * (.8 + .4 * k.tight); this.charge(k, dt * .045); } }
      else yaw = k.steer * TURN * p.grip * (sharp ? 1.7 : wild ? .6 : dash ? .4 : cross ? 1.2 : 1) * Math.min(1, .5 + k.v / 12);
      if (back && k.free > 0) { const q = Math.hypot(k.x, k.z) || 1; yaw = clamp(turnTo(k.h, Math.atan2(k.px - .7 * k.x / q, k.pz - .7 * k.z / q)) * 5, -3.2, 3.2); }
      yaw *= .4 + .6 * Math.max(hold, k.air ? .5 : 0); if (k.help && !k.drift && !wild && !back) yaw += dash ? this.home(k) : Math.abs(k.steer) < .5 ? this.lend(k) * hold : 0;
    }
    k.h += yaw * dt;
    // and where it ends up pointing
    if (long) { k.w = 6.2 * (inp.steer < -.3 ? -1 : 1); k.swing += k.w * dt; }
    else k.w += clamp(turnTo(k.H, k.h) * 95 + (yaw - k.w) * 18, -62, 62) * hold * (slick && !k.drift ? .55 : 1) * dt;
    if (k.spin > 0 || k.air) k.w *= Math.exp(-dt * .8); k.H += k.w * dt;

    // tyres: they roll forwards, they resist going sideways, and past a point they let go
    const s = Math.sin(long ? k.h : k.H), c = Math.cos(long ? k.h : k.H); let f = k.vx * s + k.vz * c, l = k.vx * c - k.vz * s;
    const top = this.over ? 0 : TOP * p.speed * (wild ? 1.5 : dash ? (k.help && k.aim >= 0 ? 1.95 : 1.55) : k.wind > 0 ? .55 : k.boost > 0 ? 1.38 : 1) * (k.drift ? .92 : 1 - .05 * k.steer * k.steer) * (sharp ? 1.06 : cross ? 1.12 : 1) * (long ? .8 : 1);
    if (!k.air) {
      if (back) { f = f > .5 ? f - Math.min(f, (30 + f) * dt * hold) : Math.max(-BACK, f - 20 * dt * hold); const most = GRIP * (slick ? .3 : 1) * dt; l -= clamp(l * Math.min(1, dt * 11), -most, most); } else if (k.stop > 0) { const q = Math.exp(-dt * 8); f *= q; l *= q; }
      else {
        const pull = out ? 0 : hold;
        if (f < top) f += Math.min(top - f, ((top - f) * (dash && k.help ? 6 : k.boost > 0 || wild || dash ? 3.5 : 1.55 * p.pickup) + 3) * (f < 0 ? 2.4 : 1) * pull * dt); else f += (top - f) * (1 - Math.exp(-dt * (k.wind > 0 ? 5 : 1.8)));
        f *= Math.exp(-dt * (1 - pull) * .8);
        const mu = GRIP * (k.drift ? (k.help ? .62 : .42) : wild ? .55 : sharp ? 1.7 : dash ? 1.4 : 1) * (slick ? .3 : 1) * (out ? .3 : .3 + .7 * hold), most = mu * dt; l -= clamp(l * Math.min(1, dt * 11), -most, most);
      }
    }
    k.slip = k.air ? 0 : l; k.vx = s * f + c * l; k.vz = c * f - s * l; k.x += k.vx * dt; k.z += k.vz * dt;
    this.settle(k, dt); k.v = Math.hypot(k.vx, k.vz); if (k.v > 1) k.d = Math.atan2(k.vx, k.vz);
  }
  // up, down, and how the body rocks on its wheels: the top of it always arrives a little late
  settle(k, dt) {
    const gy = floor(k.x, k.z), ax = k.vx - k.ox, az = k.vz - k.oz; k.gy = gy; k.ox = k.vx; k.oz = k.vz;
    if (k.air) { k.vy -= GRAV * dt; k.y += k.vy * dt; if (k.y <= gy) { const hard = -k.vy; k.y = gy; k.air = false; k.vy = 0; if (hard > 2) this.say('land', k, { hard }); } }
    else if (gy < k.y - .35) { this.pop(k, clamp(Math.hypot(k.vx, k.vz) * .42, 2.5, 8.5)); this.say('jump', k); } else k.y = gy;
    const ks = k.air ? 40 : 150, kd = k.air ? 3 : 8.5;
    k.lvx += (-k.lx * ks - k.lvx * kd) * dt - ax * .42; k.lvz += (-k.lz * ks - k.lvz * kd) * dt - az * .42; k.lx = clamp(k.lx + k.lvx * dt, -.5, .5); k.lz = clamp(k.lz + k.lvz * dt, -.5, .5);
    if (k.flip < k.turns) { k.flip = Math.min(k.turns, k.flip + dt / k.flipT * k.turns); if (k.flip >= k.turns) k.flip = k.turns = 0; }
    k.s = Math.sin(k.H); k.c = Math.cos(k.H);
  }
  slide(k, dt) { const v = Math.hypot(k.vx, k.vz), q = v > .01 ? Math.max(0, v - 13 * dt * (k.air ? 0 : 1)) / v : 0; k.vx *= q; k.vz *= q; k.w *= Math.exp(-dt * (k.air ? .5 : 3.5)); k.H += k.w * dt; k.x += k.vx * dt; k.z += k.vz * dt; this.settle(k, dt); k.v = v; }
  // off the ground, and right round if it was hit hard enough: the somersault is timed to end on the wheels
  pop(k, vy, turns = 0, nx = 0, nz = 0) { if (k.i === this.you && turns < 1 && !this.over && k.hp > 0 && k.thrown > 0) vy *= .5; if (turns && !k.turns) vy = Math.max(vy, turns > 1 ? 9.4 : 7.8); if (vy < 1.4) return; k.vy = Math.max(k.vy, vy); if (!k.air) { k.air = true; k.y += .02; } if (turns && !k.turns) { k.flip = 0; k.turns = turns; k.flipT = (k.vy + Math.sqrt(k.vy * k.vy + 2 * GRAV * Math.max(0, k.y - k.gy))) / GRAV; k.fx = nx; k.fz = nz; } }
  // for the person playing: if somebody is nearly dead ahead, lean towards them
  lend(k) {
    let best = .62, turn = 0; for (const o of this.karts) { if (o === k || o.out || this.calm(o)) continue; const dx = o.x + o.vx * .25 - k.x, dz = o.z + o.vz * .25 - k.z, d = Math.hypot(dx, dz); if (d > 26 || d < 1.5) continue; const a = turnTo(k.h, Math.atan2(dx, dz)); if (Math.abs(a) < best) { best = Math.abs(a); turn = a; } }
    return clamp(turn * 3.4, -1.15, 1.15) * (1 - Math.abs(k.steer));
  }
  // who a lunge would go for right now. the ring on the ground is under this one
  aim(k) { let best = 1.1, who = null; for (const o of this.karts) { if (o === k || o.out || o.leap) continue; const dx = o.x + o.vx * .2 - k.x, dz = o.z + o.vz * .2 - k.z, d = Math.hypot(dx, dz); if (d > REACH) continue; const a = Math.abs(turnTo(k.h, Math.atan2(dx, dz))), s = a + d * .016 - (o.i === k.lock ? .12 : 0); if (a < .85 && s < best) { best = s; who = o; } } return who; }
  // and once it has gone, it does not let go
  home(k) { const o = k.aim >= 0 ? this.karts[k.aim] : null; if (!o || o.out || k.struck) return 0; const dx = o.x + o.vx * .12 - k.x, dz = o.z + o.vz * .12 - k.z, a = turnTo(k.h, Math.atan2(dx, dz)); return Math.abs(a) < 1.3 ? clamp(a * 9, -3.2, 3.2) : 0; }
  kick(k, secs) { k.boost = Math.min(2, Math.max(k.boost, secs) + Math.min(k.boost, secs) * .3); }
  charge(k, n) { if (k.active > 0 || k.out) return; const was = k.power; k.power = Math.min(1, k.power + n * k.pet.charge); if (was < 1 && k.power >= 1) this.say('ready', k); }

  // everything that does not move: the wall, pillars, ramps from the wrong side, the cow
  fence(k, dt) {
    const sharp = k.id === 'indie' && k.active > 0, pin = { ...STILL };
    const meet = (what, e) => {                                                                                        // hit: n points out of the wall, at the kart
      k.x += hit.nx * hit.d; k.z += hit.nz * hit.d; const nx = hit.nx, nz = hit.nz, hard = -(k.vx * nx + k.vz * nz); pin.x = hit.x; pin.z = hit.z;
      const drag = Math.abs(k.vx * -nz + k.vz * nx); bounce(pin, k, hit, hard > 2 ? e : 0, sharp ? 0 : .12, 1, .6);
      if (k.out) return; k.px += (nx - k.px) * .3; k.pz += (nz - k.pz) * .3; this.knock(k, what, hard, hit.x, hit.z, nx, nz); if (drag > 8 && hard < 4 && what === 'wall') this.say('scrape', k, { x: hit.x, z: hit.z, v: drag });
      const s = Math.sin(k.h), c = Math.cos(k.h), into = -(s * nx + c * nz);                                            // nobody gets stuck with its nose in a wall
      if (into > .05) { const side = Math.sign(s * nz - c * nx) || 1, want = Math.atan2(nx * .4 + nz * side, nz * .4 - nx * side); k.h += clamp(turnTo(k.h, want), -5.4 * dt, 5.4 * dt); }
    };
    let n = 0, x = 0, z = 0, deep = 0, nx = 0, nz = 0; for (let i = 0; i < 4; i++) { corner(k, i, q0); const d = wall(q0.x, q0.z, q1); if (d < 0) { n++; x += q0.x; z += q0.z; if (-d > deep) { deep = -d; nx = q1.nx; nz = q1.nz; } } }
    if (n) { Object.assign(hit, { nx, nz, d: deep, x: x / n, z: z / n }); meet('wall', sharp ? .95 : .4); }
    if (k.y < 2) for (const p of PILLARS) if (Math.abs(k.x - p[0]) < 4 && Math.abs(k.z - p[1]) < 4 && pole(k, p[0], p[1], PILLAR, hit)) { hit.nx *= -1; hit.nz *= -1; meet('pillar', sharp ? .95 : .4); }
    if (k.y < 1.7 && k.x * k.x + k.z * k.z < 20 && pole(k, 0, 0, COW, hit)) { hit.nx *= -1; hit.nz *= -1; meet('cow', .7); }
    if (!k.air) for (const p of RAMPS) { if (Math.abs(k.x - p.x) > 5.5 || Math.abs(k.z - p.z) > 6) continue; deep = 0; for (let i = 0; i < 4; i++) { corner(k, i, q0); const d = boxed(p, RAMP.w, RAMP.l, q0.x, q0.z, q1); if (d < 0 && floor(q0.x, q0.z) > k.y + .6 && -d > deep) { deep = -d; Object.assign(hit, { nx: q1.nx, nz: q1.nz, d: Math.min(deep, .5), x: q0.x, z: q0.z }); } } if (deep) meet('ramp', .3); }
  }
  // something solid stopped you. it only costs you if somebody threw you at it
  knock(k, what, hard, x, z, nx, nz) {
    if (hard > 3.5 && k.bump <= 0) { k.bump = .3; this.say(what === 'cow' ? 'cow' : 'wall', k, { hard, what, x, z, nx, nz }); if (what === 'cow') this.cow.moo = 1; else if (k.id === 'indie' && k.active > 0) this.kick(k, .5); }
    if (hard > 5.5 && k.thrown > 0 && what !== 'cow' && !(k.id === 'indie' && k.active > 0)) { k.thrown = 0; const n = Math.min(20, (hard - 4) * 1.5); if (this.wear(k, n, k.by)) this.say('slam', k, { by: k.by, n, x, z, nx, nz, what }); }
  }
  // parked cars weigh a lot, but not enough
  parked(dt) {
    for (const c of this.cars) {
      if (c.loud > 0) c.loud -= dt; const v = Math.hypot(c.vx, c.vz); c.rock *= Math.exp(-dt * 2.5);
      for (const k of this.karts) {
        if (k.out > 6 || Math.abs(k.x - c.x) > 6 || Math.abs(k.z - c.z) > 6) continue;
        if (k.y > .95) { if (k.vy < 0 && k.y < CAR.top && !k.out && boxed(c, c.bw, c.bl, k.x, k.z) < .3) { k.y = CAR.top; k.vy = 5.5; c.rock = 1; this.dent(c, k, 9, k.x, k.z, true); } continue; }
        if (!touch(k, c, hit)) continue; part(k, c, hit); const hard = (k.vx - c.vx) * hit.nx + (k.vz - c.vz) * hit.nz, { x, z, nx, nz } = hit; bounce(k, c, hit, hard > 2 ? .3 : 0, .2, .7, 1);
        if (k.out) continue; k.px += (-nx - k.px) * .3; k.pz += (-nz - k.pz) * .3; this.knock(k, 'car', hard, x, z, -nx, -nz); if (hard > 5) { c.rock = Math.min(1, hard / 14); this.dent(c, k, hard, x, z); }
        const s = Math.sin(k.h), q = Math.cos(k.h), into = s * nx + q * nz; if (into > .05) { const side = Math.sign(-s * nz + q * nx) || 1, want = Math.atan2(-nx * .4 - nz * side, -nz * .4 + nx * side); k.h += clamp(turnTo(k.h, want), -5 * dt, 5 * dt); }
      }
      if (v > .01 || Math.abs(c.w) > .01) {
        const q = Math.max(0, v - 13 * dt) / (v || 1); c.vx *= q; c.vz *= q; c.w = Math.sign(c.w) * Math.max(0, Math.abs(c.w) - 7 * dt); c.x += c.vx * dt; c.z += c.vz * dt; c.H += c.w * dt; c.s = Math.sin(c.H); c.c = Math.cos(c.H); c.moved = true;
        for (let i = 0; i < 4; i++) { corner(c, i, q0); const d = wall(q0.x, q0.z, q1); if (d < .15) { c.x += q1.nx * (.15 - d); c.z += q1.nz * (.15 - d); } } for (const p of PILLARS) if (pole(c, p[0], p[1], PILLAR, hit)) { c.x -= hit.nx * hit.d; c.z -= hit.nz * hit.d; }
      }
    }
  }
  dent(c, k, hard, x, z, roof) { if (c.loud > 5 || c.dents > 2) return; c.loud = 6; c.dents++; const o = k.thrown > 0 && k.by >= 0 ? this.karts[k.by] : k, cost = Math.round((1800 + hard * 320) / 100) * 100; o.bill += cost; o.tally.car = (o.tally.car || 0) + 1; this.say('alarm', o, { n: this.cars.indexOf(c), cost, x, z, roof }); }
  // outside the white line it costs you, all the time you are there
  // outside the line it hurts, but until the very end the last knock has to come from somebody
  line(dt) { for (const k of this.karts) { if (k.out) continue; const far = Math.hypot(k.x, k.z) - this.ring; if (far > 0 && !k.air) { if (!k.beyond) this.say('beyond', k); k.beyond += dt; const n = this.t < RING.last ? Math.min(6 * dt, k.hp - 2) : 9 * dt; if (k.beyond > .5 && n > 0) this.wear(k, n, k.byT > 0 ? k.by : -1, true); } else k.beyond = far > 0 ? k.beyond : 0; } }

  /* ---------- hitting each other ---------- */
  calm(k) { return k.id === 'persian' && k.active > 0; }
  // takes health off, works out the bill, drops a bit of the kart when it is due. true if it cost them
  wear(k, n, by, quiet) {
    if (k.out || this.over || n <= 0) return false; const o = by >= 0 && by !== k.i ? this.karts[by] : null;
    if (k.i === this.you) n *= this.level * (.6 + .4 * clamp(this.t / 35, 0, 1)); else if (by >= 0 && by === this.you) { n *= YOURS; if (n > 3) k.yours = 4; }
    n = Math.min(n * EASE * (k.pet.arena.soft || 1), k.hp); k.hp -= n;
    if (o) { k.by = by; k.byT = 6; o.dealt += n; o.bill += n * PER; this.charge(o, n * .0075); if (!quiet && n >= CHAIN.hit) this.link(o, k, n); if (n >= CHAIN.hurt && !quiet) this.spill(k, by); } if (!quiet) this.charge(k, n * .005);
    this.look(k); if (k.hp <= .01) this.finish(k); return n;
  }
  // one more in a row
  link(o, k, n) {
    const more = !(o.last === k.i && this.t - o.lastT < .7); o.last = k.i; o.lastT = this.t; if (o.out) return;                         // the same knock, still landing
    if (more) { o.chain = o.chainT > 0 ? o.chain + 1 : 1; o.run = Math.max(o.run, o.chain); } o.chainT = CHAIN.secs; const m = this.times(o); o.pot += n * PER * (m - 1); if (more) this.say('link', o, { n: o.chain, m, o: k.i });
  }
  times(k) { return k.chainT > 0 ? clamp(k.chain - CHAIN.from + 2, 1, CHAIN.most) : 1; }
  bank(k) { if (k.pot > 0) { k.bill += k.pot; this.say('bank', k, { n: k.pot, run: k.chain }); } k.chain = k.chainT = k.pot = 0; }
  spill(k, by) { if (k.pot > 0) this.say('spill', k, { n: k.pot, by }); k.chain = k.chainT = k.pot = 0; }
  mend(k, n) { if (k.out) return; k.hp = Math.min(FULL, k.hp + n); this.look(k); this.say('mend', k, { n }); }
  look(k) { let s = 0; while (s < 3 && k.hp < STAGES[s]) s++; if (s > k.stage) { for (let q = k.stage + 1; q <= s; q++) this.drop(k, 'part', { pet: k.id, piece: q }); this.say('stage', k, { n: s }); } k.stage = s; }
  finish(k) {
    k.hp = 0; k.out = DT; k.place = this.left--; k.stage = 4; k.wreckedAt = this.t; const by = k.yours > 0 && !this.karts[this.you].out ? this.you : k.byT > 0 ? k.by : -1;      // softened up by you a moment ago: yours, whoever touched it last
    if (by >= 0) { const o = this.karts[by]; o.wrecks++; o.bill += WHOLE; o.pot += WHOLE * (this.times(o) - 1); } this.spill(k, by);
    if (k.item && k.item !== 'tape') this.drop(k, k.item); Object.assign(k, { item: null, cone: false, can: 0, active: 0, zoom: 0, boost: 0, drift: 0, stop: 0, spin: 0, daze: 0 });
    for (let q = 0; q < 2; q++) this.drop(k, 'part', { pet: k.id, piece: 1 + q }); this.pop(k, 7, 1, k.vx / (k.v || 1), k.vz / (k.v || 1));
    this.say('wreck', k, { by, x: k.x, z: k.z });
  }
  drop(k, kind, more) {
    for (let n = 0; n < 6; n++) { const a = this.rand() * 6.283, d = 2.8 + this.rand() * 3, x = k.x + Math.sin(a) * d, z = k.z + Math.cos(a) * d; if (!clear(x, z, .7, this.t, this.cars) && n < 5) continue;
      this.loose.push({ id: this.uid++, kind, path: 0, x, z, y: floor(x, z), fx: k.x, fz: k.z, age: 0, by: kind === 'part' ? k.i : -1, ...more }); break; }
    if (this.loose.length > 26) { const i = this.loose.findIndex(o => o.kind === 'part'); this.loose.splice(Math.max(0, i), 1); }
  }
  // knocked off its line: dazed, credited to whoever did it, and a wall in the way will hurt
  reel(k, by, daze) { if (k.i === this.you) daze *= .45; if (k.mercy > 0) daze *= .3; k.daze = Math.max(k.daze, daze); if (daze > .2) k.mercy = k.i === this.you ? 2 : .8; k.thrown = 1.2; k.by = by; k.byT = 6; k.drift = 0; k.held = 0; }
  shove(k, nx, nz, hard, turn = 0) { k.vx += nx * hard * k.im; k.vz += nz * hard * k.im; k.w += turn; }
  // things that hit without being a kart. true if it really cost them
  strike(k, by, how) {
    if (k.out || k.safe > 0 || k.spin > 0 || k.leap) return false;
    if (this.calm(k)) { this.say('reflect', k, { by }); return false; }
    if (k.cone) { k.cone = false; k.safe = .8; this.say('blocked-hit', k, { by }); return false; }
    k.spin = k.i === this.you ? .5 : .75; k.safe = k.i === this.you ? 2.2 : 1.5; k.boost = 0; k.zoom = 0; k.drift = 0; k.held = 0; k.w = (this.rand() < .5 ? -1 : 1) * 15; this.say('hit', k, { by, how }); if (how !== 'poop') this.pop(k, 3.2); this.wear(k, { ball: 16, poop: 8, vacuum: 24, oops: 18, soap: 13 }[how] || 8, by); return true;
  }
  crash(dt) {
    const K = this.karts;
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j]; if (a.out > 3 || b.out > 3 || a.leap || b.leap) continue; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 25) continue;
      if (d2 < 11 && !a.out && !b.out && Math.abs(a.y - b.y) < 1.6) { if (on(a, 'rottweiler')) this.fling(a, b, dx, dz); if (on(b, 'rottweiler')) this.fling(b, a, -dx, -dz); }
      if (Math.abs(a.y - b.y) > 1.15) { if (d2 > 5) continue; const up = a.y > b.y ? a : b, dn = up === a ? b : a; if (up.vy < 0 && up.y - dn.y < 1.7 && !dn.out && !up.out && !up.turns) { up.vy = 6.5; up.y = dn.y + 1.7; this.say('squash', dn, { by: up.i }); this.land(up, dn); } continue; }
      if (!touch(a, b, hit)) continue; part(a, b, hit);
      const { nx, nz, x, z } = hit, va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz, c = va - vb, ca = Math.max(0, va), cb = Math.max(0, -vb), all = ca + cb + .01, live = !a.out && !b.out;
      const na = this.nose(a, nx, nz), nb = this.nose(b, -nx, -nz), pa = live && c > 6 ? this.plough(a, ca / all, na) : 0, pb = live && c > 6 ? this.plough(b, cb / all, nb) : 0, ia = a.im, ib = b.im;
      a.im *= 1 - pa + pb * .3; b.im *= 1 - pb + pa * .3; bounce(a, b, hit, c > 7 ? .62 : c > 2 ? .35 : 0, .22, .8, .8); a.im = ia; b.im = ib;
      if (k0(a, nx, nz)) a.h += this.slip(a, nx, nz, dt); if (k0(b, -nx, -nz)) b.h += this.slip(b, -nx, -nz, dt);
      // rubber: karts that end up leaning on each other get pushed off again
      if (live && c < SOFT && (a.rub[b.i] = (a.rub[b.i] || 0) + dt * 2) > .36) { a.rub[b.i] = 0; const m = 9 / (a.im + b.im); a.vx -= nx * m * a.im; a.vz -= nz * m * a.im; b.vx += nx * m * b.im; b.vz += nz * m * b.im; const s = this.rand() < .5 ? 1 : -1; a.w += s * 2; b.w += s * 2; if (!a.bump) { a.bump = b.bump = .3; this.say('knock', a, { o: b.i, x, z, hard: 4.5 }); } }
      if (c < SOFT) continue; if (!live) { if (c > 4) this.say('knock', a.out ? b : a, { o: a.out ? a.i : b.i, x, z, hard: c }); continue; }
      if (c < 6 && !a.bump) { a.bump = b.bump = .3; this.say('knock', a, { o: b.i, x, z, hard: c }); }
      this.hurt(a, b, c, this.ram(a) * (ca / all) * na, nx, nz, x, z); this.hurt(b, a, c, this.ram(b) * (cb / all) * nb, -nx, -nz, x, z);
    }
    // a dachshund going round like a bat
    for (const d of K) if (d.id === 'dachshund' && d.active > 0 && !d.out) for (const k of K) {
      if (k === d || k.out || k.y > 1.4) continue; const ux = Math.sin(d.H), uz = Math.cos(d.H), dx = k.x - d.x, dz = k.z - d.z, u = clamp(dx * ux + dz * uz, -LONG, LONG), px = dx - ux * u, pz = dz - uz * u;
      if (Math.hypot(px, pz) > R + .8 || Math.abs(u) < .9 || (d.recent[k.i] || 0) > 0) continue; d.recent[k.i] = .7; const s = Math.sign(u) * Math.sign(d.w);
      if (this.calm(k)) continue; if (k.cone) { k.cone = false; this.say('blocked-hit', k, { by: d.i }); continue; }
      this.say('bat', k, { by: d.i, x: k.x, z: k.z }); this.reel(k, d.i, .6); this.shove(k, uz * s, -ux * s, 15, s * 5); this.pop(k, 7, 1, uz * s, -ux * s); this.wear(k, 20, d.i);
    }
  }
  // a rottweiler in a pram, having a tantrum
  fling(r, o, dx, dz) {
    if ((r.recent[o.i] || 0) > 0 || this.calm(o)) return; r.recent[o.i] = o.recent[r.i] = .9; if (o.cone) { o.cone = false; this.say('blocked-hit', o, { by: r.i }); return; }
    const d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; this.reel(o, r.i, .6); this.shove(o, nx, nz, 16, (this.rand() - .5) * 12); this.pop(o, 7, 1, nx, nz); const n = this.wear(o, 19, r.i); this.say('flung', o, { by: r.i, n, x: o.x, z: o.z, nx, nz });
  }
  // a great dane, on its way to sit on somebody
  leap(k) {
    let o = null, best = 1e9; for (const q of this.karts) { if (q === k || q.out || q.leap) continue; const dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz), s = d + Math.abs(turnTo(k.h, Math.atan2(dx, dz))) * 5; if (d < 26 && s < best) { best = s; o = q; } }
    if (!o) { this.kick(k, 1); this.pop(k, 8); return; } const d = Math.hypot(o.x - k.x, o.z - k.z); k.leap = { to: o.i, t: 0, T: .55 + d / 46, x: k.x, z: k.z, y: k.y }; k.drift = k.held = k.boost = k.dash = k.wind = 0;
  }
  fly(k, dt) {
    const l = k.leap, o = this.karts[l.to]; l.t += dt; k.active = Math.max(k.active, .05); const u = Math.min(1, l.t / l.T); if (!o.out) { l.ox = o.x; l.oz = o.z; l.oy = o.y; } const x = l.x + (l.ox - l.x) * u, z = l.z + (l.oz - l.z) * u, dx = x - k.x, dz = z - k.z;
    if (dx * dx + dz * dz > 1e-6) { k.h += turnTo(k.h, Math.atan2(dx, dz)) * Math.min(1, dt * 10); k.H = k.h; k.w = 0; } k.x = x; k.z = z; k.y = l.y + (l.oy - l.y) * u + Math.sin(u * Math.PI) * (2.6 + l.T * 2.6) + u * 1.3; k.air = true; k.vy = Math.cos(u * Math.PI) * 9; k.vx = dx / dt * .5; k.vz = dz / dt * .5; k.v = Math.hypot(k.vx, k.vz); k.d = k.h; k.s = Math.sin(k.H); k.c = Math.cos(k.H); k.ox = k.vx; k.oz = k.vz;
    if (u < 1) return; k.leap = null; k.vx = o.vx * .6; k.vz = o.vz * .6; k.vy = 6.5; if (o.out) return; this.say('squash', o, { by: k.i }); k.recent[o.i] = 0; this.land(k, o); if (!o.out && !this.calm(o)) { o.stop = Math.max(o.stop, o.i === this.you ? .4 : .7); o.vx *= .3; o.vz *= .3; }
  }
  // pushing against somebody turns you off them, so nobody sits there leaning
  slip(k, nx, nz, dt) { const s = Math.sin(k.h), c = Math.cos(k.h), side = Math.sign(s * nz - c * nx) || 1; return side * 2.6 * dt; }
  land(up, dn) { if ((up.recent[dn.i] || 0) > 0 || this.calm(dn)) return; up.recent[dn.i] = 1; if (dn.cone) { dn.cone = false; this.say('blocked-hit', dn, { by: up.i }); return; } const n = this.wear(dn, 25, up.i); this.say('ram', dn, { by: up.i, n, x: dn.x, z: dn.z, nx: 0, nz: 1, top: true }); this.reel(dn, up.i, .5); }
  // whoever came in nose first keeps going: the other one is the one that gets moved
  plough(k, share, nose) { return clamp((share - .6) / .4, 0, 1) * clamp((nose - .6) / .4, 0, 1) * (k.dash > 0 || k.zoom > 0 || k.can > 0 ? .68 : .42); }
  nose(k, nx, nz) { return .4 + .6 * clamp(k.s * nx + k.c * nz, 0, 1); }
  ram(k) { return (k.id === 'indie' && k.active > 0 ? 1.9 : k.zoom > 0 ? 2.1 : k.dash > 0 ? 1.45 : 1) * (k.can > 0 ? 2 : 1) * (k.pet.arena.ram || 1); }
  // a runs into b. force is everything about a that makes it count for more or less
  hurt(a, b, c, force, nx, nz, x, z) {
    if (force < .12 || (a.recent[b.i] || 0) > 0) return; a.recent[b.i] = .8; a.struck = true;
    const face = -(b.s * nx + b.c * nz), open = face > .3 ? 1.2 - (face - .3) * .95 : face < -.5 ? 1.08 : 1.22;
    let n = Math.pow(c - SOFT, 2) * HURT * force * open * (b.stop > 0 ? 1.4 : 1) * (b.zoom > 0 ? .5 : 1) * (b.mercy > 0 ? .6 : 1); if (n < 2.4) return;
    if (a.can > 0) { a.can = 0; this.say('splash', a, { x, z }); }
    if (this.calm(b)) { this.say('reflect', b, { by: a.i, x, z }); this.reel(a, b.i, .5); this.shove(a, -nx, -nz, 6, (this.rand() - .5) * 14); this.pop(a, 4); this.wear(a, n * .8, b.i); return; }
    if (b.cone) { b.cone = false; b.recent[a.i] = .55; this.say('blocked-hit', b, { by: a.i, x, z }); return; }
    n = Math.min(n, 48); const over = n > 40 ? 2 : n > (a.dash > 0 ? 17 : 24) ? 1 : 0;
    this.reel(b, a.i, clamp(n * .024, .12, .8)); this.shove(b, nx, nz, Math.min(8, n * .2)); this.pop(b, Math.min(9.4, (n - 7) * .29 + (over ? 1 : 0)), over, nx, nz);
    const cost = this.wear(b, n, a.i); this.say('ram', b, { by: a.i, n: cost, x, z, nx, nz, over });
  }

  /* ---------- items and powers ---------- */
  draw(k) { const B = k.hp < 45 ? WORN : BAG; let n = 0; for (const i in B) if (i !== 'vacuum' || !this.vacs.length) n += B[i]; let r = this.rand() * n; for (const i in B) { if (i === 'vacuum' && this.vacs.length) continue; r -= B[i]; if (r < 0) return i; } return 'biscuit'; }
  // nothing in its hands, so it throws itself. rivals rear up first, so you can see it coming and not be there
  lunge(k) { if (k.rest > 0 || k.dash > 0 || k.wind > 0 || k.air || k.spin || k.stop || k.out || k.daze > .3 || (k.id === 'dachshund' && k.active > 0)) return; if (k.i === this.you && !k.auto) this.go(k); else { k.wind = WIND; this.say('wind', k); } }
  go(k) {
    k.dash = DASH; k.struck = false; k.rest = k.i === this.you ? REST : 3 + this.rand() * 2.4; k.drift = 0; k.held = 0;
    // a thumb is not a rifle: yours bends towards whoever it was meant for
    if (k.i === this.you) { const o = this.aim(k); k.aim = o ? o.i : -1; if (o) { const d = Math.hypot(o.x - k.x, o.z - k.z), t = d / 25, a = clamp(turnTo(k.h, Math.atan2(o.x + (o.vx - k.vx * .15) * t - k.x, o.z + (o.vz - k.vz * .15) * t - k.z)), -.75, .75), u = Math.sin(a), v = Math.cos(a), vx = k.vx; k.h += a; k.H += a * .85; k.vx = vx * v + k.vz * u; k.vz = k.vz * v - vx * u; } }
    else k.aim = k.mind.kind === 'kart' ? k.mind.to : -1;
    k.vx += Math.sin(k.h) * 7; k.vz += Math.cos(k.h) * 7; this.say('dash', k);
  }
  act(k) {
    const inp = k.in; if (k.leap) { inp.use = inp.fire = false; return; }
    if (inp.fire) { inp.fire = false; if (k.power >= 1 && !k.active && !k.spin && !k.stop) this.unleash(k); }
    if (!inp.use) return; inp.use = false; const it = k.item; if (!it) { this.lunge(k); return; } if (k.spin || k.stop) return;
    k.item = null; this.say('use', k, { item: it }); const fx = Math.sin(k.h), fz = Math.cos(k.h);
    if (it === 'biscuit') this.kick(k, 1.2); else if (it === 'cone') k.cone = true; else if (it === 'can') k.can = 9; else if (it === 'tape') { k.taped = 1; this.mend(k, 30); }
    else if (it === 'poop') this.loose.push({ id: this.uid++, kind: 'poop', path: 0, x: k.x - fx * 2.4, z: k.z - fz * 2.4, y: floor(k.x - fx * 2.4, k.z - fz * 2.4), age: 0, by: k.i });
    else if (it === 'ball') this.serve(k);
    else if (it === 'vacuum') this.vacs.push({ id: this.uid++, path: 0, by: k.i, life: 9, x: k.x, z: k.z, h: k.h, y: 0 });
  }
  serve(k, turn = 0, at = -1) { const h = k.h + turn; this.balls.push({ id: this.uid++, x: k.x + Math.sin(h) * 1.9, z: k.z + Math.cos(h) * 1.9, y: k.y + 1, vy: 3, dir: h, v: 31, path: 0, by: k.i, at, life: 3.2 }); }
  unleash(k) {
    k.power = 0; k.active = k.pet.arena.secs; this.say('power', k); const K = this.karts.filter(o => o !== k && !o.out);
    if (k.id === 'ginger') k.zoom = k.active;
    else if (k.id === 'husky') { for (const o of K) { const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz) || 1; if (d > SHOUT || this.calm(o)) continue; if (o.cone) { o.cone = false; this.say('blocked-hit', o, { by: k.i }); continue; } this.reel(o, k.i, .8); this.shove(o, dx / d, dz / d, 21 - d * .6, (this.rand() - .5) * 16); this.pop(o, 7.5 - d * .28, d < 10 ? 1 : 0, dx / d, dz / d); this.wear(o, 14, k.i); this.say('shoved', o, { by: k.i }); } }
    else if (k.id === 'golden') { const to = K.map(o => [Math.abs(turnTo(k.h, Math.atan2(o.x - k.x, o.z - k.z))) * 14 + Math.hypot(o.x - k.x, o.z - k.z), o]).sort((a, b) => a[0] - b[0]).filter(a => a[0] < 46); [0, .26, -.26].forEach((a, i) => this.serve(k, a, to.length ? to[i % to.length][1].i : -1)); }
    else if (k.id === 'shepherd') for (const o of K) { if (Math.hypot(o.x - k.x, o.z - k.z) > DESK || this.calm(o) || o.leap) continue; if (o.cone) { o.cone = false; this.say('blocked-hit', o, { by: k.i }); continue; } o.stop = o.i === this.you ? 1.2 : 2.1; o.boost = o.zoom = o.drift = o.wind = o.dash = 0; o.by = k.i; o.byT = 3; this.say('signed', o, { by: k.i }); }
    else if (k.id === 'poodle') k.drip = 0; else if (k.id === 'dane') this.leap(k);
    else if (k.id === 'black') this.lines.push({ id: this.uid++, path: 0, x: k.x - Math.sin(k.h) * 1.6, z: k.z - Math.cos(k.h) * 1.6, h: k.h, by: k.i, life: 13, hit: new Set([k.i]), side: [] });
    else if (k.id === 'tuxedo') for (const o of K) { if (this.calm(o)) continue; let had = 0;
      if (o.item) { this.drop(o, o.item); this.say('oops', o, { item: o.item }); o.item = null; had = 1; } if (o.cone) { o.cone = false; this.drop(o, 'cone'); had = 1; } if (o.can > 0) { o.can = 0; this.drop(o, 'can'); had = 1; }
      if (had) { o.safe = 0; this.strike(o, k.i, 'oops'); } }
  }
  open(k, b) { this.charge(k, .15); this.say('box', k, { x: b.x, z: b.z }); if (k.id === 'labrador' && k.active > 0) this.eat(k, b); if (!k.item) { k.item = this.draw(k); this.say('pick', k, { item: k.item }); } }
  eat(k, o) { this.mend(k, 2); this.say('eat', k, { x: o.x, z: o.z }); }

  things(dt) {
    const K = this.over ? [] : this.karts.filter(k => !k.out);
    for (const b of this.boxes) {
      if (Math.hypot(b.x, b.z) > this.ring - 1.4) { b.back = 9; continue; } if (b.back > 0) { b.back -= dt; continue; }
      for (const k of K) { const dx = k.x - b.x, dz = k.z - b.z, r2 = dx * dx + dz * dz; if (k.id === 'labrador' && k.active > 0 ? r2 < PULL * PULL : r2 < 3.2 && Math.abs(k.y - b.y) < 2.2) { b.back = 6; this.open(k, b); break; } }
    }
    // the bath is running over, and the fan is on five
    for (const k of K) {
      if (!(k.active > 0)) continue;
      if (k.id === 'poodle' && (k.drip -= dt) <= 0) { k.drip = .2; const s = 2.2 + this.rand() * .8, side = (this.rand() - .5) * 3, x = k.x - k.s * s + k.c * side, z = k.z - k.c * s - k.s * side; if (clear(x, z, .6, this.t, this.cars)) this.loose.push({ id: this.uid++, kind: 'soap', path: 0, x, z, y: floor(x, z), age: 0, by: k.i }); }
      if (k.id === 'cocker') for (const o of K) {
        if (o === k || o.leap || this.calm(o)) continue; const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz) || 1; if (d > GUST || Math.abs(turnTo(k.h, Math.atan2(dx, dz))) > .62) continue;
        const nx = dx / d, nz = dz / d, n = 88 * (1 - d / (GUST + 6)) * dt; o.vx += nx * n; o.vz += nz * n; o.drift = 0; o.thrown = Math.max(o.thrown, .7); o.by = k.i; o.byT = 4; o.daze = Math.max(o.daze, .22);
        if (!(o.blown > 0)) { o.blown = .5; this.pop(o, 4.6); o.w += (this.rand() - .5) * 9; this.wear(o, 8, k.i); this.say('blown', o, { by: k.i }); }
      }
    }
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const o = this.loose[i]; o.age += dt; let gone = o.age > (o.kind === 'poop' ? 40 : o.kind === 'soap' ? 11 : 18) || Math.hypot(o.x, o.z) > this.ring - .6;
      if (!gone && o.age > (o.kind === 'soap' ? .15 : o.by >= 0 ? .8 : .35)) for (const k of K) { if (o.kind === 'soap' && k.i === o.by) continue; const mess = o.kind === 'poop' || o.kind === 'soap';
        const dx = k.x - o.x, dz = k.z - o.z, r2 = dx * dx + dz * dz, lunch = k.id === 'labrador' && k.active > 0; if (lunch ? r2 > PULL * PULL : r2 > (o.kind === 'poop' ? 1.9 : o.kind === 'soap' ? 2.6 : 2.8) || k.y - o.y > 1) continue;
        if (lunch) this.eat(k, o); else if (o.kind === 'part') { if (k.hp >= FULL) continue; this.mend(k, 5); this.say('scrap', k, { x: o.x, z: o.z }); } else if (mess) { if (this.calm(k)) continue; this.strike(k, o.by, o.kind); } else if (!k.item) { k.item = o.kind; this.say('pick', k, { item: o.kind }); } else continue;
        gone = true; break;
      }
      if (gone) this.loose.splice(i, 1);
    }
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.life -= dt; let best = b.at >= 0 ? 40 : 28, want = b.dir, dead = b.life <= 0;
      for (const k of K) { if (k.i === b.by || (b.at >= 0 && b.at !== k.i && !this.karts[b.at].out && b.life > 1.4)) continue; const dx = k.x - b.x, dz = k.z - b.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz); if (d < best && Math.abs(turnTo(b.dir, a)) < (b.at >= 0 ? 1.3 : .8)) { best = d; want = a; } }
      b.dir += clamp(turnTo(b.dir, want), -2.7 * dt, 2.7 * dt); b.x += Math.sin(b.dir) * b.v * dt; b.z += Math.cos(b.dir) * b.v * dt;
      b.vy -= 26 * dt; b.y += b.vy * dt; if (b.y < .42) { b.y = .42; b.vy = 7; this.say('bounce', null, { x: b.x, z: b.z }); }
      const off = (nx, nz) => { const s = Math.sin(b.dir), c = Math.cos(b.dir), v = s * nx + c * nz; if (v < 0) b.dir = Math.atan2(s - 2 * v * nx, c - 2 * v * nz); };
      if (wall(b.x, b.z, q0) < .5) off(q0.nx, q0.nz); for (const p of PILLARS) { const dx = b.x - p[0], dz = b.z - p[1], q = Math.hypot(dx, dz); if (q < PILLAR + .5) off(dx / q, dz / q); } for (const c of this.cars) if (b.y < 1.5 && boxed(c, c.bw, c.bl, b.x, b.z, q0) < .5) off(q0.nx, q0.nz);
      if (!dead) for (const k of K) if (!(k.i === b.by && b.life > 2.3) && Math.hypot(k.x - b.x, k.z - b.z) < 1.65 && Math.abs(k.y - b.y) < 2.4) { if (this.strike(k, b.by, 'ball')) this.shove(k, Math.sin(b.dir), Math.cos(b.dir), 6); dead = true; break; }
      if (dead) this.balls.splice(i, 1);
    }
    // the vacuum cleaner still only wants whoever is winning
    for (let i = this.vacs.length - 1; i >= 0; i--) {
      const v = this.vacs[i]; v.life -= dt; const lead = K.reduce((a, b) => b.i === v.by ? a : !a || b.bill > a.bill ? b : a, null); let dead = v.life <= 0 || !lead;
      if (!dead) { v.target = lead.i; const a = Math.atan2(lead.x - v.x, lead.z - v.z); v.h += clamp(turnTo(v.h, a), -3.4 * dt, 3.4 * dt); v.x += Math.sin(v.h) * 18.5 * dt; v.z += Math.cos(v.h) * 18.5 * dt; if (Math.hypot(lead.x - v.x, lead.z - v.z) < 1.8) { this.strike(lead, v.by, 'vacuum'); dead = true; } }
      if (dead) { this.say('vacuum-off', null, { x: v.x, z: v.z }); this.vacs.splice(i, 1); }
    }
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i]; l.life -= dt; if (l.life <= 0) { this.lines.splice(i, 1); continue; } const s = Math.sin(l.h), c = Math.cos(l.h);
      for (const k of K) { if (l.hit.has(k.i)) continue; const dx = k.x - l.x, dz = k.z - l.z, u = dx * s + dz * c, w = dx * c - dz * s, was = l.side[k.i]; l.side[k.i] = u; if (was === undefined || Math.abs(w) > LINE + .4 || (was > 0) === (u > 0)) continue;
        l.hit.add(k.i); if (this.calm(k)) continue; if (k.cone) { k.cone = false; this.say('blocked-hit', k, { by: l.by }); continue; } k.stop = k.i === this.you ? 1.1 : 1.6; k.boost = 0; k.zoom = 0; k.drift = 0; k.by = l.by; k.byT = 3; this.say('crossed', k, { by: l.by }); }
    }
  }
  // chairs, parcels, plants. they do not slow anybody down, they just go everywhere
  litter(dt) {
    const S = this.stuff, own = (k) => k.thrown > 0 && k.by >= 0 ? this.karts[k.by] : k;
    const over = (p, vx, vz, vy, by) => {
      const v = Math.hypot(vx, vz); p.vx = vx; p.vz = vz; p.vy = Math.max(p.vy, vy); p.busy = 1; p.dir = Math.atan2(vx, vz); p.tw = v * (.55 + this.rand() * .6); p.w = (this.rand() - .5) * v;
      if (!p.down) { p.down = true; p.by = by.i; const cost = STUFF[p.kind].cost; by.bill += cost; by.tally[p.kind] = (by.tally[p.kind] || 0) + 1; this.say('smash', by, { kind: p.kind, n: p.i, cost, x: p.x, z: p.z, v }); } else if (v > 6) this.say('rattle', by, { kind: p.kind, x: p.x, z: p.z, v });
    };
    for (const p of S) {
      for (const k of this.karts) {
        if (k.out > 3 || k.y > p.y + 1.2) continue; const dx = p.x - k.x, dz = p.z - k.z; if (dx * dx + dz * dz > 9) continue; const a = dx * k.s + dz * k.c, b = dx * k.c - dz * k.s, ca = clamp(a, -k.bl, k.bl), cb = clamp(b, -k.bw, k.bw), ea = a - ca, eb = b - cb, d = Math.hypot(ea, eb); if (d > p.r) continue;
        const l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, v = k.vx * nx + k.vz * nz; p.x += nx * (p.r - d); p.z += nz * (p.r - d); if (v > 1.5 && !(p.busy && p.vx * nx + p.vz * nz > v)) over(p, k.vx * .75 + nx * v * .7, k.vz * .75 + nz * v * .7, Math.min(7.5, 1.2 + v * .36 * (.7 + this.rand() * .6)), own(k));
      }
      if (!p.busy) continue;
      p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= GRAV * dt; p.h += p.w * dt; p.tip += p.tw * dt; let v = Math.hypot(p.vx, p.vz); const gy = floor(p.x, p.z);
      if (p.y <= gy) { p.y = gy; if (p.vy < -2.5) { p.vy *= -.38; p.vx *= .72; p.vz *= .72; p.tw *= .7; p.w *= .6; } else { p.vy = 0; const q = Math.max(0, v - 15 * dt) / (v || 1); p.vx *= q; p.vz *= q; p.w *= .92; const rest = Math.round(p.tip / 1.5708) * 1.5708; p.tw = v > 3 ? v * .9 : 0; if (v <= 3) p.tip += (rest - p.tip) * Math.min(1, dt * 12); if (v < .05 && Math.abs(rest - p.tip) < .01) { p.tip = rest; p.busy = 0; } } }
      const wd = wall(p.x, p.z, q0); if (wd < p.r) { p.x += q0.nx * (p.r - wd); p.z += q0.nz * (p.r - wd); const n = p.vx * q0.nx + p.vz * q0.nz; if (n < 0) { p.vx -= 1.5 * n * q0.nx; p.vz -= 1.5 * n * q0.nz; } }
      for (const c of this.cars) if (p.y < 1.3) { const d = boxed(c, c.bw, c.bl, p.x, p.z, q0); if (d < p.r) { p.x += q0.nx * (p.r - d); p.z += q0.nz * (p.r - d); const n = p.vx * q0.nx + p.vz * q0.nz; if (n < 0) { p.vx -= 1.4 * n * q0.nx; p.vz -= 1.4 * n * q0.nz; } } }
      for (const g of PILLARS) { const dx = p.x - g[0], dz = p.z - g[1], d = Math.hypot(dx, dz) || 1; if (d < PILLAR + p.r) { const nx = dx / d, nz = dz / d, n = p.vx * nx + p.vz * nz; p.x = g[0] + nx * (PILLAR + p.r); p.z = g[1] + nz * (PILLAR + p.r); if (n < 0) { p.vx -= 1.5 * n * nx; p.vz -= 1.5 * n * nz; } } }
      v = Math.hypot(p.vx, p.vz); if (v > 3) for (const o of S) { if (o === p || o.busy) continue; const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d < o.r + p.r && d > 0) { over(o, p.vx * .6 + dx / d * v * .4, p.vz * .6 + dz / d * v * .4, 2, this.karts[p.by >= 0 ? p.by : 0]); p.vx *= .5; p.vz *= .5; } }
    }
  }
}
