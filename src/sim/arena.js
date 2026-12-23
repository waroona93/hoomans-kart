// The visitor parking, as numbers. (0, 0) is the middle, where the cow sits. Shared by the rules
// and the drawing, so what you see is what you hit.
export const HALF = 46, CORNER = 17;                                      // the wall: a square with round corners
export const PILLARS = [[19, 19], [-19, 19], [-19, -19], [19, -19]], PILLAR = .8;
export const CAR = { w: 1.32, l: 2.75, top: 1.45, m: 8 };                 // half width, half length, height of the roof, how many karts it weighs
// the first four stand right after the ramps: fast enough and you clear them
export const CARS = [{ x: 27, z: 7.8, h: 1.62 }, { x: -27, z: -7.8, h: -1.5 }, { x: 39.5, z: -17, h: .06 }, { x: -39.5, z: 17, h: 3.2 }, { x: -7.8, z: 29, h: .05 }, { x: 7.8, z: -29, h: 3.1 }, { x: 18, z: 40, h: 1.5 }, { x: -18, z: -40, h: -1.64 }];
export const RAMPS = [{ x: 27, z: 0, h: 0 }, { x: -27, z: 0, h: Math.PI }, { x: 0, z: 29, h: -Math.PI / 2 }, { x: 0, z: -29, h: Math.PI / 2 }];
export const RAMP = { w: 2.3, l: 3.1, top: 1.35 };
export const PUDDLES = [{ x: -10, z: -15.5, r: 4.4 }, { x: 10, z: 15.5, r: 4.4 }];   // somebody has been washing a car
export const COW = 1.55;
export const SPOTS = [[9.5, 0], [0, 9.5], [-9.5, 0], [0, -9.5], [31, 31], [-31, 31], [-31, -31], [31, -31], [38, 5], [-38, -5], [-5, 39], [5, -39], [27, 16], [-27, -16], [-16, 29], [16, -29]];
// things standing about. r is how fat, w how heavy next to a kart, cost what they come to on the bill
export const STUFF = {
  chair:  { r: .5,  w: .05, cost: 650,  name: 'plastic chair' },
  parcel: { r: .5,  w: .05, cost: 1890, name: "somebody's parcel" },
  plant:  { r: .42, w: .09, cost: 350,  name: 'plant' },
  board:  { r: .45, w: .06, cost: 900,  name: 'no parking board' },
  tyre:   { r: .5,  w: .12, cost: 1500, name: 'spare tyre' },
  bucket: { r: .32, w: .04, cost: 250,  name: 'bucket' },
};
export const LITTER = [
  ['chair', -9, 21.5, .4], ['chair', -10.6, 22.2, .1], ['chair', -12.3, 22, -.3], ['chair', -11.3, 24.4, 2.9], ['chair', 9.3, -21, 3.4], ['chair', 11, -21.8, 3.1], ['chair', 12.6, -21.4, 2.7], ['chair', 33.5, -8, 1.2], ['chair', 34.6, -9.6, .8], ['chair', -33.5, 8, -1.9], ['chair', -34.6, 9.6, -2.3],
  ['parcel', -32.4, -20, .2], ['parcel', -33.6, -19.2, .7], ['parcel', -32.9, -21.4, 1.2], ['parcel', 32.4, 21, .3], ['parcel', 33.6, 20.2, 1], ['parcel', -24, 36, .5], ['parcel', 24, -36, .9],
  ['plant', 44.2, 6, 0], ['plant', 44.2, 10, 0], ['plant', -44.2, -6, 0], ['plant', -44.2, -10, 0], ['plant', -4, 44.2, 0], ['plant', 4, -44.2, 0], ['plant', 8, 44.2, 0], ['plant', -8, -44.2, 0],
  ['board', 17, -8.5, 1.9], ['board', -17, 8.5, -1.2], ['board', 3.5, 22, 0], ['board', -3.5, -22, 3.1],
  ['tyre', 41, -27, 0], ['tyre', 40, -28.6, 0], ['tyre', -41, 27, 0], ['tyre', -40, 28.6, 0],
  ['bucket', -6, -19.8, 0], ['bucket', 6, 19.8, 0], ['bucket', 17.2, 17.4, 0], ['bucket', -17.2, -17.4, 0],
];
// nobody is allowed outside the white line, and the white line moves
export const RING = { from: 58, to: 100, big: 60, small: 21, last: 112, end: 132, dot: 3.6 };

for (const o of RAMPS) { o.s = Math.sin(o.h); o.c = Math.cos(o.h); }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const ring = (t) => t < RING.from ? RING.big : t < RING.last ? RING.big + (RING.small - RING.big) * part(t, RING.from, RING.to) : RING.small + (RING.dot - RING.small) * part(t, RING.last, RING.end);

// how far inside the wall a point is (negative = through it); out gets the way back in
export function wall(x, z, out) {
  const m = HALF - CORNER, ax = Math.abs(x) - m, az = Math.abs(z) - m, sx = Math.sign(x) || 1, sz = Math.sign(z) || 1;
  let nx, nz, d;
  if (ax > 0 && az > 0) { const l = Math.hypot(ax, az); nx = ax / l * sx; nz = az / l * sz; d = CORNER - l; }
  else if (ax > az) { nx = sx; nz = 0; d = CORNER - ax; } else { nx = 0; nz = sz; d = CORNER - az; }
  if (out) { out.nx = -nx; out.nz = -nz; } return d;
}
// the same for an upright box standing at an angle: distance from its side, and the way out of it
export function boxed(o, w, l, x, z, out) {
  const dx = x - o.x, dz = z - o.z, u = dx * o.s + dz * o.c, v = dx * o.c - dz * o.s, au = Math.abs(u) - l, av = Math.abs(v) - w; let nu = 0, nv = 0, d;
  if (au > 0 && av > 0) { d = Math.hypot(au, av); nu = au / d * Math.sign(u); nv = av / d * Math.sign(v); }
  else if (au > av) { d = au; nu = Math.sign(u) || 1; } else { d = av; nv = Math.sign(v) || 1; }
  if (out) { out.nx = nu * o.s + nv * o.c; out.nz = nu * o.c - nv * o.s; } return d;
}
// how high the ground is here: only the ramps are not flat
export function floor(x, z) {
  for (const r of RAMPS) { const dx = x - r.x, dz = z - r.z, u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s; if (Math.abs(v) < RAMP.w && u > -RAMP.l - .4 && u < RAMP.l) return clamp((u + RAMP.l) / (2 * RAMP.l), 0, 1) * RAMP.top; }
  return 0;
}
export const wet = (x, z) => PUDDLES.some(p => (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z) < p.r * p.r);
// is there room for something this fat here
export function clear(x, z, r, t, cars) {
  const c = Math.hypot(x, z); if (wall(x, z) < r || c > ring(t) - r * .4 || c < COW + r) return false;
  for (const p of PILLARS) if (Math.hypot(x - p[0], z - p[1]) < PILLAR + r) return false;
  if (cars) for (const o of cars) if (boxed(o, CAR.w, CAR.l, x, z) < r) return false;
  return true;
}
