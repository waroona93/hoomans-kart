// The race itself. Fixed steps, no graphics, no clock of its own: call step() sixty
// times a second, or as fast as you like. Same seed, same inputs, same race.
import { MAIN, PARK, LENGTH, ROAD, KERB, PARK_IN, PARK_OUT, PARK_HALF, BREAKERS, SHEETS, ROWS, COWS, AUTOS, AUTO, GATE, JUMP, GRIP, sample, project, wrap, height, limits, ground, lapProgress, pole, ply } from './track.js';
import { PETS, on } from './pets.js';
import { think } from './driver.js';

export const DT = 1 / 60, TOP = 20.9, LAPS = 3, EDGE = ROAD + KERB, SIZE = 1.1;
const TURN = 1.52, GRAV = 24;
export const HIT = 1.0;
export const DRIFT = [.5, 1.1, 1.85], BURST = [.5, .95, 1.5];           // seconds held -> seconds of boost
// TOW: how close behind somebody you have to be, how long until the air has you, what it is worth, and the throw at the end. CLOSE: a near miss, in metres
export const TOW = { near: 2.2, far: 13, wide: 1.55, fill: 1.3, top: .05, sling: .85 }, CLOSE = .95;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turnTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const f0 = {}, f1 = {};

// what a tiffin holds depends on where you are: the vacuum is for the back only
const BAG = [
  { biscuit: 24, poop: 44, cone: 32 }, { biscuit: 30, ball: 26, poop: 24, cone: 20 }, { biscuit: 34, ball: 32, poop: 16, cone: 18 }, { biscuit: 38, ball: 36, poop: 10, cone: 16 },
  { biscuit: 44, ball: 36, poop: 6, cone: 14 }, { biscuit: 46, ball: 32, cone: 10, vacuum: 12 }, { biscuit: 50, ball: 26, cone: 6, vacuum: 18 }, { biscuit: 52, ball: 22, cone: 4, vacuum: 22 },
];

const SLOTS = [55, 37, 20, 6, -8, -19, -31], CATCH = .035;             // metres ahead of you each rival is content with

export class Race {
  // grid: pet ids from the front row back. you: index in the grid, or -1. level: how fast the others are with you in it,
  // wits: how much they have learned (0 to 1), grudge: the pet that is only here for you
  constructor({ grid, you = -1, seed = 1, laps = LAPS, level = .936, wits = 0, grudge = '', countdown = 3.2 }) {
    let a = seed >>> 0; this.rand = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Object.assign(this, { you, laps, level, t: -countdown, events: [], over: false, balls: [], loose: [], vacs: [], lines: [], uid: 1, gate: { up: [0, 0], by: -1 } });
    this.karts = grid.map((id, i) => this.newKart(id, i));
    { const o = this.karts.filter(k => k.i !== you); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } o.forEach((k, i) => { k.slot = Math.min(6, i); k.mind.skill = Math.min(1, k.mind.skill + wits * .3); k.mind.grudge = k.id === grudge; }); }
    this.boxes = [];
    for (const s of ROWS) for (const o of [-3.7, -1.25, 1.25, 3.7]) this.addBox(0, s, o);
    for (const o of [-3, 0]) this.addBox(1, 50, o);                          // waiting in the park
    this.addBox(0, SHEETS.s + SHEETS.gap * SHEETS.n + 1, SHEETS.side * 2.6);  // and one behind the washing
    for (const o of [1.6, 4]) this.addBox(0, JUMP.s + 9, o);                  // past the road works: two for going round,
    this.addBox(0, JUMP.s + JUMP.l + 6.5, JUMP.off, 2.6);                     // and one in the air for not
    this.cow = { n: -1 }; this.moveCow();
    this.rank();
  }
  addBox(path, s, off, up = 0) { sample(path ? PARK : MAIN, s, f0); this.boxes.push({ path, s, off, x: f0.x + f0.tz * off, z: f0.z - f0.tx * off, y: (path ? 0 : height(s)) + up, up, back: 0 }); }
  newKart(id, i) {
    const s = LENGTH - 5.5 - i * 3.5, off = i % 2 ? -2.3 : 2.3; sample(MAIN, s, f0);
    const h = Math.atan2(f0.tx, f0.tz), p = PETS[id];
    return { i, id, pet: p, x: f0.x + f0.tz * off, z: f0.z - f0.tx * off, y: 0, vy: 0, air: false, h, d: h, v: 0, steer: 0, path: 0, s, off, k: 0, gy: 0, prog: s - LENGTH, lap: 0, place: i + 1, ground: 0,
      drift: 0, held: 0, tight: 0, boost: 0, zoom: 0, item: null, cone: false, power: 0, active: 0, spin: 0, stop: 0, safe: 0, swerve: 0, done: 0, aid: 1, tow: 0, tail: -1, graze: new Float32Array(AUTOS.length + 1).fill(9), help: i === this.you ? 1 : 0, bump: 0, hitBy: null,
      in: { steer: 0, drift: false, tight: 0, use: false, fire: false }, mind: { skill: .5 + this.rand() * .5, off: 0, t: 0, hold: 0, want: 1 + this.rand() * 2, wob: this.rand() * 6, park: 0, seen: [] } };
  }
  say(type, k, more) { this.events.push({ type, k: k ? k.i : -1, ...more }); }
  moveCow() {
    // somewhere different every lap, and never on top of anybody
    for (let tries = 0; tries < 12; tries++) {
      const n = Math.floor(this.rand() * COWS.length); if (n === this.cow.n) continue; const [s, off] = COWS[n];
      if (this.cow.n >= 0 && this.karts.some(k => Math.abs(wrap(k.s - s)) < 30)) continue;
      sample(MAIN, s, f0); Object.assign(this.cow, { n, s, off, x: f0.x + f0.tz * off, z: f0.z - f0.tx * off, h: Math.atan2(f0.tx, f0.tz) + (this.rand() < .5 ? .7 : -.7) + (this.rand() < .5 ? Math.PI : 0) }); return;
    }
  }

  step() {
    const dt = DT; this.t += dt; const go = this.t >= 0;
    if (go && this.t < dt) this.say('go');
    for (const k of this.karts) {
      if (k.i !== this.you || k.done || k.auto) think(this, k, dt);
      if (go) { this.act(k); this.drive(k, dt); }
    }
    if (!go) return;
    this.crowd(); this.close(); this.slip(dt); this.things(dt); this.rank();
    if (!this.over && this.karts.every(k => k.done)) this.over = true;
  }

  /* ---------- driving ---------- */
  drive(k, dt) {
    const p = k.pet, inp = k.in, dog = k.id;
    for (const t of ['boost', 'zoom', 'spin', 'stop', 'safe', 'swerve', 'bump', 'blown']) if (k[t] > 0) k[t] = Math.max(0, k[t] - dt);
    if (k.active > 0) { k.active = Math.max(0, k.active - dt); if (!k.active) this.say('fade', k); }
    if (k.leap) { this.fly(k, dt); return; }
    const out = k.spin > 0 || k.stop > 0, wild = k.zoom > 0, knows = dog === 'indie' && k.active > 0, long = dog === 'dachshund' && k.active > 0;

    let steer = clamp(inp.steer, -1, 1);
    if (k.swerve > 0) steer = clamp(steer * .4 + Math.sin(k.swerve * 10 + k.i) * .85, -1, 1);
    if (wild) steer = clamp(steer * .75 + Math.sin(this.t * 6.1 + k.i) * .30, -1, 1);
    k.steer += (steer - k.steer) * Math.min(1, dt * 12);

    // slide further and it drifts, ease off and it goes
    if (!k.drift && inp.drift && !out && !k.air && k.v > 11 && !long && Math.abs(inp.steer) > .3) { k.drift = Math.sign(inp.steer); k.held = 0; this.say('drift', k); }
    if (k.drift && (!inp.drift || out || k.v < 8 || (inp.steer * k.drift < -.3))) {
      let n = 0; while (n < 3 && k.held >= DRIFT[n]) n++;
      if (n && !out) { this.kick(k, BURST[n - 1]); this.say('burst', k, { n }); }
      k.drift = 0; k.held = 0;
    }

    // top speed
    let hold = GRIP[k.ground]; if (knows) hold = 1.03; else if (k.boost > 0 || wild) hold = Math.max(hold, k.ground ? .95 : 1);
    if (k.air) hold = 1;
    let top = TOP * p.speed * hold * k.aid * (1 + TOW.top * k.tow);
    if (wild) top *= 1.5; else if (k.boost > 0) top *= 1.31;
    if (k.swerve > 0) top *= .84; if (on(k, 'rottweiler')) top *= 1.07; else if (on(k, 'cocker')) top *= 1.03;
    top *= 1 - (k.drift ? .035 : .075 * k.steer * k.steer);
    if (k.done) top *= .62;
    if (k.stop > 0) k.v *= Math.exp(-dt * 9);
    else if (k.spin > 0) k.v += (TOP * .27 - k.v) * (1 - Math.exp(-dt * 4.2));
    else if (k.v < top) k.v = Math.min(top, k.v + ((top - k.v) * (k.boost > 0 || wild ? 4.4 : 1.35 * p.pickup) + 2.2) * dt);
    else k.v += (top - k.v) * (1 - Math.exp(-dt * (k.ground > 1 && !k.air ? 3.4 : 1.5)));

    // which way it points, and which way it actually goes
    let yaw, bite;
    if (out) { yaw = 0; bite = 2; }
    else if (k.drift) {
      k.tight += (clamp(inp.tight, 0, 1) - k.tight) * Math.min(1, dt * 9);
      yaw = k.drift * (.80 + 1.42 * k.tight) * (.94 + .06 * p.grip); bite = 4.6;
      if (!k.air) { k.held += dt * (.8 + .4 * k.tight) * (k.ground > 1 && !knows ? .5 : 1); this.charge(k, dt * .078); }
    } else { yaw = k.steer * TURN * p.grip * Math.min(1, k.v / 8) * (wild ? .92 : 1); bite = wild ? 4.2 : 11 * p.grip; }
    if (k.air) { yaw *= .55; bite *= .25; }
    // a light hand on the wheel for the person playing: it leans towards the road when you are not steering hard
    if (k.help && !out && !wild && !k.drift) {
      sample(k.path ? PARK : MAIN, k.s + 5 + k.v * .22, f0); const over = k.path ? 0 : clamp(Math.abs(k.off) - 3, 0, 4) * Math.sign(k.off), mouth = !k.path && k.off > 2 && Math.abs(wrap(PARK_IN + 8 - k.s)) < 22;
      if (!mouth) yaw += clamp(turnTo(k.h, Math.atan2(f0.tx, f0.tz) - over * .11), -.7, .7) * 1.9 * k.help * (1 - .55 * Math.abs(k.steer));
    }
    // nobody drives the wrong way: past a right angle, it turns itself round
    if (k.i === this.you && !out && !k.drift) { sample(k.path ? PARK : MAIN, k.s, f0); const a = turnTo(k.h, Math.atan2(f0.tx, f0.tz)); if (Math.abs(a) > 1.25) yaw = Math.sign(a) * 3.2; }
    k.h += yaw * dt; k.d += turnTo(k.d, k.h) * (1 - Math.exp(-dt * bite));
    if (!k.drift && !out) k.h += turnTo(k.h, k.d) * Math.min(1, dt * 2);
    const step = k.v * dt; k.x += Math.sin(k.d) * step; k.z += Math.cos(k.d) * step;

    this.place(k, long, dt);

    // up and down
    const wood = k.path ? 0 : ply(k.s, k.off), gy = (k.path ? 0 : height(k.s)) + wood; k.gy = gy;
    if (!k.air && k.wood > .9 && !wood && k.v > 7) { k.air = true; k.vy = k.v * .26 + 1.6; k.trick = 1; this.say('ramp', k); } k.wood = wood;
    if (k.air) { k.vy -= GRAV * dt; k.y += k.vy * dt; if (k.y <= gy) { k.y = gy; k.air = false; k.vy = 0; this.say('land', k); if (k.trick && !out) { this.kick(k, .8); this.charge(k, .06); this.say('burst', k, { n: 1 }); } k.trick = 0; } }
    else k.y = gy;
  }
  kick(k, secs) { k.boost = Math.min(2.4, Math.max(k.boost, secs) + Math.min(k.boost, secs) * .3); }
  charge(k, n) { if (k.active > 0 || k.done) return; const was = k.power; k.power = Math.min(1, k.power + n * k.pet.charge); if (was < 1 && k.power >= 1) this.say('ready', k); }

  // find the kart on the lap, keep it inside, count progress
  place(k, long, dt) {
    const was = lapProgress(k.path, k.s), s0 = k.s, p0 = k.path;
    if (k.path === 0) {
      const m = project(MAIN, k.x, k.z, k.s); k.s = m.s; k.off = m.off;
      if (k.off > EDGE + .3 && ((k.s > PARK_IN - 4 && k.s < PARK_IN + 30) || (k.s > PARK_OUT - 32 && k.s < PARK_OUT + 6))) {
        const q = project(PARK, k.x, k.z, k.s < (PARK_IN + PARK_OUT) / 2 ? (k.s - PARK_IN) * .8 : PARK.len - (PARK_OUT - k.s) * .8, 24);
        if (q.s > 3 && q.s < PARK.len - 3 && Math.abs(q.off) < PARK_HALF - .3) { k.path = 1; k.s = q.s; k.off = q.off; }
      }
    } else {
      const q = project(PARK, k.x, k.z, k.s), qs = q.s, qo = q.off; k.s = qs; k.off = qo;
      const start = qs < 24, end = qs > PARK.len - 26;
      if (start || end) {
        const m = project(MAIN, k.x, k.z, start ? PARK_IN + qs * 1.1 : PARK_OUT - (PARK.len - qs) * 1.05, 16);
        if (Math.abs(m.off) < EDGE - .1) { k.path = 0; k.s = m.s; k.off = m.off; }
        else if (Math.abs(qo) > PARK_HALF && m.off > 0 && m.off < limits(m.s)[0]) { k.path = 0; k.s = m.s; k.off = m.off; }
      }
    }
    const P = k.path ? PARK : MAIN; sample(P, k.s, f0); k.k = f0.k;
    const [L, R] = k.path ? [PARK_HALF, PARK_HALF] : limits(k.s);
    if (long && !k.path) { const pull = -k.off * Math.min(1, dt * 2.5); k.off += pull; k.x += f0.tz * pull; k.z -= f0.tx * pull; }
    if (k.off > L || k.off < -R) {
      const o = k.off > L ? L : -R, line = Math.atan2(f0.tx, f0.tz), a = turnTo(line, k.d), into = Math.sin(a) * (o > 0 ? 1 : -1);
      k.x += f0.tz * (o - k.off); k.z -= f0.tx * (o - k.off); k.off = o;
      if (into > 0) {
        if (into > .18 && !k.bump) { this.say('wall', k, { hard: into }); k.bump = .35; }
        k.v *= 1 - Math.min(.42, into * .55) * Math.min(1, dt * 9); k.d = line + a * Math.exp(-dt * 16); k.h += turnTo(k.h, k.d) * (1 - Math.exp(-dt * 7));
      }
    }
    k.ground = k.air ? 0 : ground(k.path, k.s, k.off);
    // speed breakers throw you
    if (!k.path && !p0 && !k.air && k.v > 12) for (const b of BREAKERS) { const a = wrap(b - s0), c = wrap(b - k.s); if (a > 0 && a < 4 && c <= 0) { k.air = true; k.vy = 4.4 + k.v * .10; this.say('jump', k); } }
    if (!k.path && !p0) { const a = wrap(GATE.s - s0), c = wrap(GATE.s - k.s); if (a > 0 && a < 4 && c <= 0) this.barrier(k); }
    this.count(k, was);
  }
  // half the road has a pole across it
  shut(side, t = this.t) { return this.gate.up[side > 0 ? 0 : 1] < t && pole(t, side) < .45; }
  barrier(k) {
    if (k.y > 1.7 || this.calm(k)) return; if (Math.abs(k.off) < .25) { this.squeeze(k, 'pole'); return; } const side = Math.sign(k.off); if (!this.shut(side)) { if (this.shut(side, this.t + .34)) this.squeeze(k, 'pole'); return; } const strong = k.boost > 0 || k.zoom > 0 || k.cone || on(k, 'rottweiler') || on(k, 'dachshund');
    this.gate.up[side > 0 ? 0 : 1] = this.t + 2.6; k.v *= strong ? .9 : .5; if (!strong) { k.drift = k.held = 0; k.bump = .5; } this.say('pole', k, { side, strong });
  }
  count(k, was) {
    k.prog += wrap(lapProgress(k.path, k.s) - was); const lap = Math.floor(k.prog / LENGTH);
    if (lap > k.lap && !k.done) {
      k.lap = lap; this.say('lap', k, { lap });
      if (lap >= this.laps) { k.done = this.t; k.item = null; this.say('done', k, { place: this.karts.filter(o => o.done).length }); }
      if (this.you < 0 ? !this.cowLap || lap > this.cowLap : k.i === this.you) { this.cowLap = lap; if (lap < this.laps) this.moveCow(); }
    }
  }

  // a great dane, on its way to sit on somebody
  leap(k) {
    let o = null, best = 34; for (const q of this.karts) { if (q === k || q.done || q.path !== k.path || q.leap) continue; const d = q.prog - k.prog; if (d > 2 && d < best) { best = d; o = q; } }
    if (!o) { this.kick(k, 1.1); k.air = true; k.vy = 8; this.say('jump', k); return; }
    k.leap = { to: o.i, t: 0, T: .62 + best / 62, x: k.x, z: k.z, y: k.y, s: k.s, h: k.h }; k.drift = 0; k.held = 0; k.boost = 0;
  }
  fly(k, dt) {
    const l = k.leap, o = this.karts[l.to]; if (o.path !== k.path) { k.leap = null; k.air = true; k.vy = 0; return; }
    l.t += dt; const u = Math.min(1, l.t / l.T), P = k.path ? PARK : MAIN, was = lapProgress(k.path, k.s), x = l.x + (o.x - l.x) * u, z = l.z + (o.z - l.z) * u, dx = x - k.x, dz = z - k.z, low = !k.path && height(k.s) < -.4;
    if (dx * dx + dz * dz > 1e-6) { const to = Math.atan2(dx, dz); k.d += turnTo(k.d, to) * Math.min(1, dt * 9); k.h += turnTo(k.h, to) * Math.min(1, dt * 9); } k.v = Math.min(30, Math.hypot(dx, dz) / dt); k.x = x; k.z = z; k.air = true; k.vy = Math.cos(u * Math.PI) * 8;
    const m = project(P, x, z, l.s + (k.path ? o.s - l.s : wrap(o.s - l.s)) * u, 30); k.s = m.s; k.off = m.off; sample(P, k.s, f0); k.k = f0.k; k.gy = k.path ? 0 : height(k.s); k.y = l.y + (o.y - l.y) * u + Math.sin(u * Math.PI) * (low ? 1.1 : 2.4 + l.T * 2.6) + u * 1.1; this.count(k, was);
    if (u < 1) return; k.leap = null; k.y = k.gy + 1; k.vy = 5; k.h = k.d = Math.atan2(f0.tx, f0.tz); k.v = Math.max(o.v, 15); this.kick(k, .7);
    if (o.done || this.calm(o)) return; if (o.cone) { o.cone = false; this.say('blocked-hit', o, { by: k.i }); return; } o.stop = 1.25; o.boost = o.zoom = o.drift = o.held = 0; o.safe = 2.2; this.say('sat', o, { by: k.i });
  }

  /* ---------- karts against karts ---------- */
  crowd() {
    const K = this.karts;
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 9 || a.leap || b.leap) continue;
      if (d2 < 7.8 && Math.abs(a.y - b.y) < 1.6) { if (on(a, 'rottweiler')) this.strike(b, a.i, 'tantrum'); if (on(b, 'rottweiler')) this.strike(a, b.i, 'tantrum'); }
      if (d2 > 4 * SIZE * SIZE || d2 < 1e-6 || Math.abs(a.y - b.y) > 1.6) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, over = 2 * SIZE - d, wa = this.calm(a) || on(a, 'rottweiler') ? 50 : a.pet.weight, wb = this.calm(b) || on(b, 'rottweiler') ? 50 : b.pet.weight, q = over / (wa + wb);
      a.x -= nx * q * wb; a.z -= nz * q * wb; b.x += nx * q * wa; b.z += nz * q * wa;
      const va = Math.sin(a.d) * a.v * nx + Math.cos(a.d) * a.v * nz, vb = Math.sin(b.d) * b.v * nx + Math.cos(b.d) * b.v * nz, close = va - vb;
      if (close > 0) {
        const push = (k, s, share) => { const x = Math.sin(k.d) * k.v + nx * s * close * share, z = Math.cos(k.d) * k.v + nz * s * close * share, v = Math.hypot(x, z); if (v > 2) { k.d = k.d + clamp(turnTo(k.d, Math.atan2(x, z)), -.12, .12); k.v = clamp(v, k.v * .86, k.v * 1.08); } };
        push(a, -1, .75 * wb / (wa + wb)); push(b, 1, .75 * wa / (wa + wb));
        if (close > 2.5 && !a.bump && !b.bump) { a.bump = b.bump = .4; this.say('knock', a, { o: b.i }); }
      }
    }
    // nobody gets past a dachshund that has decided to be long
    for (const d of K) if (d.id === 'dachshund' && d.active > 0 && !d.path) for (const k of K) {
      if (k === d || k.path || this.calm(k) || k.done) continue; const gap = d.prog - k.prog; if (((gap % LENGTH) + LENGTH) % LENGTH > 3.2) continue;
      const g = ((gap % LENGTH) + LENGTH) % LENGTH, back = Math.min(.5, 3.2 - g); sample(MAIN, k.s, f0); k.x -= f0.tx * back; k.z -= f0.tz * back; if (k.v > d.v * .96) { k.v = d.v * .96; if (!k.bump) { k.bump = .5; this.say('blocked', k, { o: d.i }); } }
    }
  }
  // the cow, and the autos. they were here first. go past one with nothing to spare and it is worth something
  close() {
    const n = AUTOS.length, R = SIZE - .05;
    for (const k of this.karts) {
      if (k.path || k.leap) { k.graze.fill(9); continue; }
      for (let j = 0; j <= n; j++) {
        const cow = j === n, o = cow ? this.cow : AUTOS[j], ds = wrap(o.s - k.s), g = k.graze; if (ds > 9 || ds < -9) { g[j] = 9; continue; }
        const dx = k.x - o.x, dz = k.z - o.z; let gap, nx, nz;
        if (cow) { const d = Math.hypot(dx, dz) || 1; nx = dx / d; nz = dz / d; gap = d - SIZE - 1.55; }
        else { const a = dx * o.sin + dz * o.cos, b = dx * o.cos - dz * o.sin, ea = a - clamp(a, -AUTO.l, AUTO.l), eb = b - clamp(b, -AUTO.w, AUTO.w), d = Math.hypot(ea, eb); if (d > 1e-4) { nx = (ea * o.sin + eb * o.cos) / d; nz = (ea * o.cos - eb * o.sin) / d; } else { const q = -Math.sign(o.off); nx = o.cos * q; nz = -o.sin * q; } gap = d - R; }
        if (gap < 0 && k.y < (cow ? 9 : 2.6)) {
          g[j] = -1; k.x -= nx * gap; k.z -= nz * gap; const s = Math.sin(k.d), c = Math.cos(k.d), into = -(s * nx + c * nz); if (into <= 0) continue;
          if (!k.bump) { this.say(cow ? 'cow' : 'auto', k, { hard: k.v * into, n: j }); k.bump = .6; k.v *= 1 - .62 * into; }
          if (cow) { const side = Math.sign(nx * c - nz * s) || 1; k.d += side * into * .5; k.h += side * into * .3; continue; }
          // round an auto there is only one way out: on down the road, and off the pavement
          const q = -Math.sign(o.off) * 1.2, w = nz * (o.sin + o.cos * q) - nx * (o.cos - o.sin * q) < 0 ? -1 : 1, turn = clamp(turnTo(k.d, Math.atan2(nz * w + nx * .25, nz * .25 - nx * w)), -.5 * into, .5 * into); k.d += turn; k.h += turn * .6;
        } else if (g[j] > 0 && g[j] !== 8) { g[j] = Math.min(g[j], Math.max(.01, gap)); if (ds < -2.4) { if (g[j] < CLOSE) this.squeeze(k, cow ? 'cow' : 'auto', g[j]); g[j] = 8; } }          // 8: been and gone
      }
    }
  }
  squeeze(k, what, gap = 0) { if (k.v < 14 || k.done || k.spin || k.stop || k.air && k.y - k.gy > 1.4) return; this.kick(k, .5); this.charge(k, .05); this.say('squeeze', k, { what, gap }); }
  // right behind somebody, the air is doing half the work. stay there, then pull out, and it throws you past
  slip(dt) {
    for (const k of this.karts) {
      const able = k.v > 13 && !k.done && !k.spin && !k.stop && !k.leap; let o = null, gap = TOW.far;
      if (able) for (const q of this.karts) { if (q === k || q.path !== k.path || q.leap || q.v < 9 || Math.abs(q.off - k.off) > TOW.wide) continue; const d = k.path ? q.s - k.s : wrap(q.s - k.s); if (d > TOW.near && d < gap) { gap = d; o = q; } }
      if (o) { const was = k.tow; k.tail = o.i; k.tow = Math.min(1, k.tow + dt / TOW.fill * (1.3 - .7 * gap / TOW.far)); if (was < 1 && k.tow >= 1) this.say('tow', k, { o: o.i }); }
      else if (able && k.tow >= 1) { k.tow = 0; this.kick(k, TOW.sling); this.say('sling', k, { o: k.tail }); }
      else k.tow = able ? Math.max(0, k.tow - dt * 1.5) : 0;
    }
  }
  calm(k) { return k.id === 'persian' && k.active > 0; }

  /* ---------- items and powers ---------- */
  draw(k) { const b = BAG[k.place - 1]; let n = 0; for (const i in b) if (i !== 'vacuum' || !this.vacs.length) n += b[i]; let r = this.rand() * n; for (const i in b) { if (i === 'vacuum' && this.vacs.length) continue; r -= b[i]; if (r < 0) return i; } return 'biscuit'; }
  act(k) {
    const inp = k.in;
    if (inp.fire) { inp.fire = false; if (k.power >= 1 && !k.active && !k.spin && !k.stop && !k.done && !k.leap) this.unleash(k); }
    if (inp.use) {
      inp.use = false; const it = k.item; if (!it || k.spin || k.stop || k.done || k.leap) return; k.item = null; this.say('use', k, { item: it });
      const fx = Math.sin(k.h), fz = Math.cos(k.h);
      if (it === 'biscuit') this.kick(k, 1.15);
      else if (it === 'cone') k.cone = true;
      else if (it === 'poop') this.leave(k, 'poop', -2.4);
      else if (it === 'ball') this.serve(k, 0, k.mind.grudge && this.after(k) > 0 ? this.you : -1);
      else if (it === 'vacuum') this.vacs.push({ id: this.uid++, path: 0, s: lapProgress(k.path, k.s), off: k.path ? 0 : k.off, by: k.i, life: 16, x: k.x, z: k.z, h: k.h, y: 0 });
    }
  }
  after(k) { const y = this.karts[this.you]; return !y || y.done || y.path !== k.path ? -999 : y.prog - k.prog; }                      // how far in front of it you are
  serve(k, turn = 0, at = -1) { const h = k.d + turn; this.balls.push({ id: this.uid++, x: k.x + Math.sin(h) * 2, z: k.z + Math.cos(h) * 2, y: k.y + 1, vy: 3.5, dir: h, v: Math.max(k.v, 12) + 17, path: k.path, s: k.s, off: k.off, by: k.i, at, life: 4.2 }); }
  ahead(k, reach) { return this.karts.filter(o => o !== k && !o.done && o.prog > k.prog && o.prog - k.prog < reach).sort((a, b) => a.prog - b.prog); }
  leave(k, kind, along, side = 0) {
    const P = k.path ? PARK : MAIN, s = k.path ? clamp(k.s + along, 0, PARK.len) : (k.s + along + LENGTH) % LENGTH, off = clamp(k.off + side, -ROAD + .6, ROAD - .6); sample(P, s, f0);
    this.loose.push({ id: this.uid++, kind, path: k.path, s, off, x: f0.x + f0.tz * off, z: f0.z - f0.tx * off, y: k.path ? 0 : height(s), age: 0, by: k.i });
  }
  unleash(k) {
    k.power = 0; k.active = k.pet.secs; this.say('power', k); const K = this.karts;
    if (k.id === 'ginger') k.zoom = k.pet.secs;
    else if (k.id === 'husky') { for (const o of K) if (o !== k && o.prog > k.prog && !o.done && !this.calm(o)) { o.swerve = 2; if (o.drift) { o.drift = 0; o.held = 0; } } }
    else if (k.id === 'black') this.lines.push({ id: this.uid++, path: k.path, s: k.s, prog: k.prog % LENGTH, by: k.i, life: 14, hit: new Set([k.i]) });
    else if (k.id === 'tuxedo') { for (const o of K) if (o !== k && !o.done && !this.calm(o)) {
      if (o.item) { this.leave(o, o.item, o.prog > k.prog ? -3.5 : 2.5, (this.rand() - .5) * 3); this.say('oops', o, { item: o.item }); o.item = null; }
      if (o.cone) { o.cone = false; this.leave(o, 'cone', -3.5, (this.rand() - .5) * 3); }
    } }
    else if (k.id === 'golden') { const to = this.ahead(k, 75); [0, .17, -.17].forEach((a, i) => this.serve(k, a, to.length ? to[i % to.length].i : -1)); }
    else if (k.id === 'shepherd') for (const o of this.ahead(k, 95).slice(0, 2)) { if (this.calm(o) || o.leap) continue; if (o.cone) { o.cone = false; this.say('blocked-hit', o, { by: k.i }); continue; } o.stop = 1.3; o.safe = 2.4; o.boost = o.zoom = o.drift = o.held = 0; this.say('signed', o, { by: k.i }); }
    else if (k.id === 'poodle') k.drip = 0;
    else if (k.id === 'dane') this.leap(k);
  }
  // returns true if it really cost them
  strike(k, by, how) {
    if (k.done || k.spin > 0 || k.safe > 0 || k.leap || this.calm(k)) return false;
    if (k.id === 'dachshund' && k.active > 0) return false;
    if (k.cone) { k.cone = false; k.safe = 1; this.say('blocked-hit', k, { by }); return false; }
    k.spin = HIT; k.safe = HIT + 1.6; k.boost = 0; k.zoom = 0; k.drift = 0; k.held = 0; k.hitBy = by; this.say('hit', k, { by, how }); return true;
  }

  things(dt) {
    const K = this.karts;
    // tiffins
    for (const b of this.boxes) { if (b.back > 0) { b.back -= dt; continue; } for (const k of K) { if (k.done || k.path !== b.path) continue; const dx = k.x - b.x, dz = k.z - b.z; if (dx * dx + dz * dz < 2.9 && Math.abs(k.y - b.y) < 2.2) { b.back = 4; this.open(k, b); break; } } }
    // things lying on the road
    for (let i = this.loose.length - 1; i >= 0; i--) {
      const o = this.loose[i]; o.age += dt; let gone = o.age > (o.kind === 'poop' ? 40 : o.kind === 'soap' ? 9 : 14);
      if (!gone) for (const k of K) { const mess = o.kind === 'poop' || o.kind === 'soap'; if (k.path !== o.path || k.done || (k.i === o.by && (o.age < .7 || o.kind === 'soap'))) continue; const dx = k.x - o.x, dz = k.z - o.z; if (dx * dx + dz * dz > (mess ? 1.7 : 2.6) || k.y - o.y > 1) continue;
        if (mess && !(k.id === 'labrador' && k.active > 0)) { if (this.calm(k)) continue; this.strike(k, o.by, o.kind); } else if (k.id === 'labrador' && k.active > 0) this.eat(k); else if (!k.item) { k.item = o.kind; this.say('pick', k, { item: o.kind }); } else continue;
        gone = true; break; }
      if (gone) this.loose.splice(i, 1);
    }
    // the bath is running over, and the fan is on five
    for (const k of K) {
      if (k.done || !(k.active > 0)) continue;
      if (k.id === 'poodle' && (k.drip -= dt) <= 0) { k.drip = .26; this.leave(k, 'soap', -2.8, (this.rand() - .5) * 4.2); }
      if (k.id === 'cocker') for (const o of K) {
        if (o === k || o.done || o.path !== k.path || o.leap || this.calm(o)) continue; const ds = k.path ? o.s - k.s : wrap(o.s - k.s), dw = o.off - k.off; if (ds < .8 || ds > 19 || Math.abs(dw) > 1.7 + ds * .17) continue;
        const side = Math.abs(dw) > .3 ? Math.sign(dw) : o.i % 2 ? 1 : -1, push = side * 10.5 * (1 - ds / 28) * dt; sample(k.path ? PARK : MAIN, o.s, f0); o.x += f0.tz * push; o.z -= f0.tx * push; o.swerve = Math.max(o.swerve, .35); if (!(o.blown > 0)) this.say('blown', o, { by: k.i }); o.blown = 1.4;
      }
    }
    // everything on the road comes to lunch
    for (const k of K) if (k.id === 'labrador' && k.active > 0 && !k.done) {
      for (const b of this.boxes) if (b.back <= 0 && b.path === k.path && this.nearby(k, b, 25, 7)) { b.back = 4; this.eat(k, b); if (!k.item) { k.item = this.draw(k); this.say('pick', k, { item: k.item }); } }
      for (let i = this.loose.length - 1; i >= 0; i--) if (this.loose[i].path === k.path && this.nearby(k, this.loose[i], 25, 7)) { this.eat(k, this.loose[i]); this.loose.splice(i, 1); }
      for (let i = this.balls.length - 1; i >= 0; i--) if (Math.hypot(this.balls[i].x - k.x, this.balls[i].z - k.z) < 14) { this.eat(k, this.balls[i]); this.balls.splice(i, 1); }
    }
    // tennis balls: down the road, bouncing, a little bit clever
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]; b.life -= dt; const P = b.path ? PARK : MAIN, m = project(P, b.x, b.z, b.s); b.s = m.s; b.off = m.off; sample(P, b.s + 7, f1);
      let want = Math.atan2(f1.tx, f1.tz) - clamp(b.off, -4, 4) * .035, best = 22;
      for (const k of K) { if (k.i === b.by || k.done || k.path !== b.path || (b.at >= 0 && k.i !== b.at && b.life > 2)) continue; const ds = b.path ? k.s - b.s : wrap(k.s - b.s); if (ds > 0 && ds < best && Math.abs(k.off - b.off) < 1.5 + ds * .28) { best = ds; want = Math.atan2(k.x - b.x, k.z - b.z); } }
      b.dir += clamp(turnTo(b.dir, want), -2.6 * dt, 2.6 * dt); b.x += Math.sin(b.dir) * b.v * dt; b.z += Math.cos(b.dir) * b.v * dt;
      const gy = b.path ? 0 : height(b.s); b.vy -= 26 * dt; b.y += b.vy * dt; if (b.y < gy + .42) { b.y = gy + .42; b.vy = 7; this.say('bounce', null, { x: b.x, z: b.z }); }
      let dead = b.life <= 0;
      if (Math.abs(b.off) > (b.path ? PARK_HALF : b.off > 0 ? limits(b.s)[0] : limits(b.s)[1]) + 1) { sample(P, b.s, f0); const line = Math.atan2(f0.tx, f0.tz); b.dir = line - turnTo(line, b.dir) * .6; b.x += f0.tz * -Math.sign(b.off) * .8; b.z -= f0.tx * -Math.sign(b.off) * .8; }
      if (!dead) for (const k of K) { if ((k.i === b.by && b.life > 3.4) || k.done || k.path !== b.path) continue; if (Math.hypot(k.x - b.x, k.z - b.z) < 1.65 && Math.abs(k.y - gy) < 2.4) { this.strike(k, b.by, 'ball'); dead = true; break; } }
      if (dead) this.balls.splice(i, 1);
    }
    // the vacuum cleaner only wants whoever is winning
    for (let i = this.vacs.length - 1; i >= 0; i--) {
      const v = this.vacs[i]; v.life -= dt; const lead = K.reduce((a, b) => (b.done ? a : !a || b.prog > a.prog ? b : a), null); let dead = v.life <= 0 || !lead;
      if (!dead) {
        const goal = lapProgress(lead.path, lead.s), gap = wrap(goal - v.s); v.s = (v.s + 37 * dt) % LENGTH; v.off += clamp((Math.abs(gap) < 14 && !lead.path ? lead.off : 0) - v.off, -6 * dt, 6 * dt);
        sample(MAIN, v.s, f0); v.x = f0.x + f0.tz * v.off; v.z = f0.z - f0.tx * v.off; v.h = Math.atan2(f0.tx, f0.tz); v.y = height(v.s); v.target = lead.i;
        if (Math.abs(wrap(goal - v.s)) < 1.4) { this.strike(lead, v.by, 'vacuum'); dead = true; }
      }
      if (dead) { this.say('vacuum-off', null, { x: v.x, z: v.z }); this.vacs.splice(i, 1); }
    }
    // a black cat crossed here
    for (let i = this.lines.length - 1; i >= 0; i--) {
      const l = this.lines[i]; l.life -= dt; if (l.life <= 0) { this.lines.splice(i, 1); continue; }
      for (const k of K) { if (l.hit.has(k.i) || k.done || k.path !== l.path) continue; const ds = l.path ? l.s - k.s : wrap(l.s - k.s); if (ds > -2 && ds < .6 + k.v * dt) { l.hit.add(k.i); if (this.calm(k)) continue; if (k.cone) { k.cone = false; this.say('blocked-hit', k, { by: l.by }); continue; } k.stop = 1; k.boost = 0; k.zoom = 0; k.drift = 0; this.say('crossed', k, { by: l.by }); } }
    }
  }
  nearby(k, o, ahead, behind) { const ds = k.path ? o.s - k.s : wrap(o.s - k.s); return ds < ahead && ds > -behind; }
  eat(k, o) { this.kick(k, .42); this.say('eat', k, o ? { x: o.x, z: o.z } : {}); }
  open(k, b) {
    this.charge(k, .15); this.say('box', k, { x: b.x, z: b.z });
    if (k.id === 'labrador' && k.active > 0) this.eat(k, b);
    if (!k.item) { k.item = this.draw(k); this.say('pick', k, { item: k.item }); }
  }

  rank() {
    const o = this.karts.slice().sort((a, b) => a.done || b.done ? (a.done || 1e9) - (b.done || 1e9) : b.prog - a.prog); o.forEach((k, i) => { k.place = i + 1; }); this.order = o;
    const you = this.karts[this.you], mid = (o[(o.length - 1) >> 1].prog + o[o.length >> 1].prog) / 2;
    for (const k of o) {
      if (k === you) { k.aid = 1; continue; }
      const own = .985 + .02 * k.mind.skill;
      // computers only: whoever is far behind finds a little more, whoever is far ahead a little less
      if (!you) { k.aid = own * (1 - clamp((k.prog - mid) / 100, -1, 1) * .035); continue; }
      // with a person in the race, each rival has a lead it will not stretch, and only so much catching up in it
      const gap = k.prog - you.prog, slot = SLOTS[k.slot];
      if (k.mind.grudge) { k.aid = this.level * own * (gap > 5 ? 1 - clamp((gap - 5) / 22, 0, 1) * .21 : gap < -5 ? 1 + clamp((-gap - 5) / 40, 0, 1) * .075 : 1); continue; }        // never far from you, for its own reasons
      k.aid = this.level * own * (gap > slot ? 1 - clamp((gap - slot) / 26, 0, 1) * .21 : gap < -8 ? 1 + clamp((-gap - 8) / 60, 0, 1) * CATCH : 1);
    }
  }
}
