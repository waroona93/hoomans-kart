// The visitor parking, as numbers. (0, 0) is the middle, where the cow sits. Shared by the rules
// and the drawing, so what you see is what you hit.
export const HALF = 31, CORNER = 12;                                      // the wall: a square with round corners
export const PILLARS = [[12.5, 12.5], [-12.5, 12.5], [-12.5, -12.5], [12.5, -12.5]], PILLAR = .8;
export const CAR = { w: 1.32, l: 2.75, top: 1.45, m: 8 };                 // half width, half length, height of the roof, how many karts it weighs
// the first two stand right after the ramps: fast enough and you clear them
export const CARS = [{ x: 16.5, z: 7.6, h: 1.62 }, { x: -16.5, z: -7.6, h: -1.5 }, { x: 25, z: -11, h: .06 }, { x: -25, z: 11, h: 3.2 }, { x: 4.5, z: 25.6, h: 1.5 }, { x: -4.5, z: -25.6, h: -1.64 }];
export const RAMPS = [{ x: 16.5, z: 0, h: 0 }, { x: -16.5, z: 0, h: Math.PI }];
export const RAMP = { w: 2.3, l: 3.1, top: 1.35 };
export const PUDDLES = [{ x: -7.5, z: -14.5, r: 3.9 }, { x: 7.5, z: 14.5, r: 3.9 }];   // somebody has been washing a car
export const COW = 1.55;
export const SPOTS = [[7.6, 0], [0, 7.6], [-7.6, 0], [0, -7.6], [21.5, 21.5], [-21.5, 21.5], [-21.5, -21.5], [21.5, -21.5], [12.5, 26], [-12.5, -26], [16.5, 15.5], [-16.5, -15.5]];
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
  ['chair', -5.5, 13.5, .4], ['chair', -7.1, 14.2, .1], ['chair', -8.8, 14, -.3], ['chair', -7.8, 16.4, 2.9], ['chair', 5.8, -13, 3.4], ['chair', 7.5, -13.8, 3.1], ['chair', 9.1, -13.4, 2.7],
  ['parcel', -21, -14.2, .2], ['parcel', -22.2, -13.4, .7], ['parcel', -21.5, -15.6, 1.2], ['parcel', 20.6, 14.6, .3], ['parcel', 21.8, 13.8, 1],
  ['plant', 29.2, 3, 0], ['plant', 29.2, 6.4, 0], ['plant', -29.2, -3, 0], ['plant', -29.2, -6.4, 0], ['plant', -3, 29.2, 0], ['plant', 3, -29.2, 0],
  ['board', 11.2, -5.6, 1.9], ['board', -11.2, 5.6, -1.2], ['board', 0, 18.5, 0],
  ['tyre', 27, -18, 0], ['tyre', 26, -19.6, 0], ['tyre', -27, 18, 0], ['tyre', -26, 19.6, 0],
  ['bucket', -4.4, -16.8, 0], ['bucket', 4.4, 16.8, 0], ['bucket', 11, 11.2, 0],
];
// nobody is allowed outside the white line, and the white line moves
export const RING = { from: 60, to: 98, big: 41, small: 17, last: 110, end: 130, dot: 3.4 };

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
