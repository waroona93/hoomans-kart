// The road, kerbs, pavement and the basement ramp, all drawn from the same numbers the race uses.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, mix, rng } from './geo.js';
import { MAIN, PARK, LENGTH, ROAD, KERB, WALK, LIM, TUNNEL, PUDDLES, POND, PARK_HALF, height, sample } from '../sim/track.js';
import { TILE } from './look.js';

export { ROAD, KERB, WALK, LENGTH };
const EDGE = ROAD + KERB, HALL = 13.2, C = TILE;
export function frame(s, P = MAIN) { const f = sample(P, s, {}); return { p: new THREE.Vector3(f.x, P === MAIN ? height(((s % LENGTH) + LENGTH) % LENGTH) : 0, f.z), t: new THREE.Vector3(f.tx, 0, f.tz), l: new THREE.Vector3(f.tz, 0, -f.tx), yaw: Math.atan2(f.tx, f.tz) }; }
export const at = (s, off, y = 0, P = MAIN) => { const f = frame(s, P); return f.p.clone().addScaledVector(f.l, off).setY(y); };
const IN = (s) => s > TUNNEL.in && s < TUNNEL.out, CUT = (s) => s >= TUNNEL.a && s <= TUNNEL.b;

export const SECTORS = 10;
export function buildRoad(mats) {
  const group = new THREE.Group(), N = Math.round(LENGTH / 2 / SECTORS) * SECTORS, step = LENGTH / N, F = Array.from({ length: N }, (_, i) => frame(i * step));
  const P = (i, o, y) => { const f = F[(i + N) % N]; return [f.p.x + f.l.x * o, f.p.y + y, f.p.z + f.l.z * o]; };
  const tar = mats.noiseTexture(128, 11, 233, 255, false); tar.repeat.set(.9, .9);
  const tarMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tar });
  const W = '#e6e1d6', K = '#4a4846';
  for (let sec = 0; sec < SECTORS; sec++) {
    const road = new Geo(), g = new Geo();
    for (let i = sec * N / SECTORS; i < (sec + 1) * N / SECTORS; i++) {
      const s = (i + .5) * step, dark = IN(s) ? .84 : 1, below = [F[i].p.x, F[i].p.y - 60, F[i].p.z];
      road.shade = g.shade = dark < 1 ? () => dark : null;
      for (const [a, b] of [[-ROAD, -ROAD / 2], [-ROAD / 2, 0], [0, ROAD / 2], [ROAD / 2, ROAD]]) {
        const e = (o) => Math.abs(o) > ROAD - .1 ? '#767574' : '#818181';
        road.face([P(i, a, 0), P(i, b, 0), P(i + 1, b, 0), P(i + 1, a, 0)], [e(a), e(b), e(b), e(a)], below);
      }
      if (i % 4 === 0) g.face([P(i, -.09, .012), P(i, .09, .012), P(i + 1, .09, .012), P(i + 1, -.09, .012)], '#cbc8c0', below);
      for (const q of [-1, 1]) {
        const a = q * ROAD, b = q * EDGE, c = q * (EDGE + WALK), h = .26, col = i % 2 ? W : K, idx = Math.min(MAIN.n - 1, Math.round(s / MAIN.step)), lawn = (q > 0 ? LIM.L : LIM.R)[idx] > 8.4, inn = P(i, q * (ROAD + 6), .1);
        const kh = lawn ? .1 : h;
        g.face([P(i, a, 0), P(i + 1, a, 0), P(i + 1, a + q * .06, kh), P(i, a + q * .06, kh)], mix(col, '#000000', .06), inn);
        g.face([P(i, a + q * .06, kh), P(i + 1, a + q * .06, kh), P(i + 1, b, kh), P(i, b, kh)], col, below);
        if (lawn) { g.face([P(i, b, kh), P(i + 1, b, kh), P(i + 1, b, -.1), P(i, b, -.1)], mix(col, '#000000', .1), P(i, 0, 0)); continue; }
        if (CUT(s)) {
          if (IN(s)) { g.face([P(i, b, h), P(i + 1, b, h), P(i + 1, q * HALL, h), P(i, q * HALL, h)], (i >> 1) % 2 ? '#8f929b' : '#989ba4', below); continue; }
          // the ramp: a wall each side, up to a parapet at street level
          const up = (j) => .75 - F[(j + N) % N].p.y, wall = (i >> 1) % 2 ? C.cream : '#ead3a6';
          g.face([P(i, b, h), P(i + 1, b, h), P(i + 1, b, up(i + 1)), P(i, b, up(i))], [wall, wall, wall, wall], P(i, q * 30, 1));
          g.face([P(i, b, up(i)), P(i + 1, b, up(i + 1)), P(i + 1, b + q * .4, up(i + 1)), P(i, b + q * .4, up(i))], C.white, below);
          g.face([P(i, b + q * .4, up(i)), P(i + 1, b + q * .4, up(i + 1)), P(i + 1, b + q * .4, up(i + 1) - 1), P(i, b + q * .4, up(i) - 1)], wall, P(i, 0, 1));
          continue;
        }
        for (let k = 0; k < 2; k++) { const o0 = b + (c - b) * k / 2, o1 = b + (c - b) * (k + 1) / 2; g.face([P(i, o0, h), P(i + 1, o0, h), P(i + 1, o1, h), P(i, o1, h)], (i + k) % 2 ? '#c3b8a6' : '#b9ae9c', below); }
        g.face([P(i, c, h), P(i + 1, c, h), P(i + 1, c + q * .22, h + .12), P(i, c + q * .22, h + .12)], '#cfc6b6', below);
        g.face([P(i, c + q * .22, h + .12), P(i + 1, c + q * .22, h + .12), P(i + 1, c + q * .22, -.1), P(i, c + q * .22, -.1)], '#a89f90', P(i, a, 0));
      }
    }
    const m = road.mesh(tarMat, { cast: false }), n = g.mesh(mats.world, { cast: false }); m.matrixAutoUpdate = n.matrixAutoUpdate = false; group.add(m, n);
  }
  return group;
}

// wet things: one dab of sky each
export function buildWater(mats) {
  const g = new Geo(), dab = (c, r, y, col, seed, sq = 1) => { const R = rng(seed), n = 14, pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, k = r * (.86 + R() * .24); return [c.p.x + c.t.x * Math.cos(a) * k + c.l.x * Math.sin(a) * k * sq, y, c.p.z + c.t.z * Math.cos(a) * k + c.l.z * Math.sin(a) * k * sq]; }); g.face(pts, col, [c.p.x, y - 9, c.p.z]); };
  PUDDLES.forEach((p, i) => { const f = frame(p.s); f.p.addScaledVector(f.l, p.off); dab(f, p.r + .15, .014, '#5f93b5', 3 + i, .9); dab(f, p.r - .25, .02, C.sky, 5 + i, .9); f.p.addScaledVector(f.t, .7).addScaledVector(f.l, .4); dab(f, .5, .026, '#d3ecfb', 8 + i, .3); });
  { const f = frame(POND.s, PARK); f.p.addScaledVector(f.l, POND.off); dab(f, POND.r + .7, -.028, C.cream, 21); dab(f, POND.r, -.02, C.sky, 22); f.p.addScaledVector(f.t, 1.6).addScaledVector(f.l, -1); dab(f, 1.1, -.012, '#d3ecfb', 23, .25); }
  return g.mesh(mats.world, { cast: false });
}

// flat paper-green ground, with the basement ramp cut out of it
export function buildGround(mats) {
  const g = new Geo(), B = [-130, -190, 240, 220], V = (x, z) => new THREE.Vector2(x, z), hole = [];
  const side = (q) => { const o = []; const n = 34; for (let i = 0; i <= n; i++) { const s = TUNNEL.a + (TUNNEL.b - TUNNEL.a) * i / n, w = IN(s) ? HALL : EDGE + .3, p = at(s, q * w); o.push(V(p.x, p.z)); } return o; };
  hole.push(...side(1), ...side(-1).reverse());
  const outer = [V(B[0], B[1]), V(B[2], B[1]), V(B[2], B[3]), V(B[0], B[3])], all = [...outer, ...hole];
  for (const t of THREE.ShapeUtils.triangulateShape(outer, [hole])) g.face(t.map(i => [all[i].x, -.06, all[i].y]), '#8b9170', [all[t[0]].x, -9, all[t[0]].y]);
  // brush marks
  const R = rng(3); for (let i = 0; i < 260; i++) {
    const x = B[0] + 40 + R() * 290, z = B[1] + 50 + R() * 310, a = R() * 3.14, w = 3 + R() * 7, h = 1 + R() * 2.4; let far = true; for (let s = TUNNEL.a; s < TUNNEL.b; s += 4) { const p = at(s, 0); if (Math.hypot(p.x - x, p.z - z) < HALL + w + 1) far = false; } if (!far) continue;
    const n = 8, pts = Array.from({ length: n }, (_, k) => { const q = k / n * 6.283, u = Math.cos(q) * w * (.8 + R() * .3), v = Math.sin(q) * h * (.8 + R() * .3); return [x + u * Math.cos(a) - v * Math.sin(a), -.05, z + u * Math.sin(a) + v * Math.cos(a)]; });
    g.face(pts, R() < .5 ? '#a09b7c' : mix('#8b9170', '#a09b7c', .5), [x, -9, z]);
  }
  // the way through the park, worn down by everybody taking it
  const n = 40; for (let i = 0; i < n; i++) { const a = PARK.len * (.05 + .9 * i / n), b = PARK.len * (.05 + .9 * (i + 1) / n), w = (s) => 1.5 + .5 * Math.sin(s * .7), p = [at(a, w(a) - 1.2, -.04, PARK), at(b, w(b) - 1.2, -.04, PARK), at(b, -w(b + 3) - 1.2, -.04, PARK), at(a, -w(a + 3) - 1.2, -.04, PARK)].map(v => v.toArray()); g.face(p, mix('#a09b7c', C.cream, .38), [p[0][0], -9, p[0][2]]); }
  return g.mesh(mats.world, { cast: false });
}

// the basement: columns, parked cars, a roof, and a sign saying what it is
export function buildBasement(mats, car) {
  const g = new Geo(), n = 16, step = (TUNNEL.out - TUNNEL.in) / n, roof = TUNNEL.roof, P = (i, o, y) => at(TUNNEL.in + i * step, o, y).toArray();
  g.shade = () => .84;
  for (let i = 0; i < n; i++) {
    const mid = P(i + .5, 0, -2);
    g.face([P(i, -HALL, roof), P(i + 1, -HALL, roof), P(i + 1, HALL, roof), P(i, HALL, roof)], i % 2 ? '#b8bcc8' : '#aeb2bf', P(i, 0, roof + 9));
    for (const q of [-1, 1]) { g.face([P(i, q * HALL, -4.5), P(i + 1, q * HALL, -4.5), P(i + 1, q * HALL, roof), P(i, q * HALL, roof)], C.coral, [P(i, q * 40, 0)[0], 0, P(i, q * 40, 0)[2]]); g.face([P(i, q * (HALL - .02), -3.2), P(i + 1, q * (HALL - .02), -3.2), P(i + 1, q * (HALL - .02), -2.7), P(i, q * (HALL - .02), -2.7)], C.white, [P(i, q * 40, 0)[0], 0, P(i, q * 40, 0)[2]]); }
  }
  for (let i = 0; i <= 4; i++) for (const q of [-1, 1]) { const s = TUNNEL.in + 1.2 + i * (TUNNEL.out - TUNNEL.in - 2.4) / 4, p = at(s, q * (EDGE + .75)), y0 = height(s); g.at(p.x, 0, p.z, t => { t.at(0, (y0 + roof) / 2, 0, u => u.box(1.0, roof - y0, 1.0, C.white, { c: .06 })); t.at(0, y0 + 1.1, 0, u => u.box(1.06, .7, 1.06, C.ink, { c: .06 })); }, { ry: frame(s).yaw }); }
  g.shade = null;
  const cols = [C.lavender, C.sky, C.white, C.pink, C.cream, C.royal];
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const s = TUNNEL.in + 6 + i * (TUNNEL.out - TUNNEL.in - 12) / 3.4, p = at(s, q * 9.9); g.shade = () => .8; g.at(0, height(s) + .1, 0, t => car(t, p.x, p.z, frame(s).yaw + q * Math.PI / 2, { col: cols[(i * 2 + (q > 0 ? 1 : 0)) % 6], cover: (i + (q > 0 ? 1 : 0)) % 3 === 0 })); g.shade = null; }
  // roof lights
  for (let i = 0; i < 5; i++) { const s = TUNNEL.in + 3 + i * (TUNNEL.out - TUNNEL.in - 6) / 4, p = at(s, 0); g.at(p.x, roof - .1, p.z, t => t.box(5, .14, .5, '#fff9e2', { c: 0 }), { ry: frame(s).yaw }); }
  // both mouths: a thick beam over the road
  for (const [s, q] of [[TUNNEL.in, -1], [TUNNEL.out, 1]]) { const f = frame(s), p = at(s, 0); g.at(p.x, 0, p.z, t => { t.at(0, roof + .85, q * .3, u => u.box(HALL * 2 + 1, 1.9, 1.1, C.ink, { c: .08 })); for (const k of [-1, 1]) t.at(k * (EDGE + 4.1), -1.2, q * .3, u => u.box(7.6, 6.4, 1.0, C.white, { c: .05 })); for (let i = 0; i < 9; i++) t.at((i - 4) * 1.2, roof - .02, q * .87, u => u.box(1.2, .34, .06, i % 2 ? C.ink : '#fbd34a', { c: 0 })); }, { ry: f.yaw }); }
  // slab the tower above stands on
  { const s = (TUNNEL.in + TUNNEL.out) / 2, f = frame(s), p = at(s, 0); g.at(p.x, roof + .9, p.z, t => t.box(HALL * 2, 1.7, TUNNEL.out - TUNNEL.in, C.white, { c: .08 }), { ry: f.yaw }); }
  return g;
}
export { HALL };
