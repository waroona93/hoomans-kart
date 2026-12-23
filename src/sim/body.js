// Solid things hitting each other. A body is { x, z, vx, vz, H (heading), w (turning speed),
// bw / bl (half width, half length), im / ii (one over weight, one over how hard it is to spin) }.
// Forward is (sin H, cos H), so a point r away from the middle moves at w * (rz, -rx).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const STILL = { x: 0, z: 0, vx: 0, vz: 0, w: 0, im: 0, ii: 0 };
export const weigh = (o, m) => { o.im = 1 / m; o.ii = 3 / (m * (o.bw * o.bw + o.bl * o.bl)); };
const within = (o, x, z, pad) => { const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.s + dz * o.c) < o.bl + pad && Math.abs(dx * o.c - dz * o.s) < o.bw + pad; };
export const corner = (o, i, out) => { const u = i & 1 ? o.bl : -o.bl, v = i & 2 ? o.bw : -o.bw; out.x = o.x + o.s * u + o.c * v; out.z = o.z + o.c * u - o.s * v; return out; };
const q0 = {};

// do two boxes touch? hit gets the way from a to b, how deep, and where
export function touch(a, b, hit) {
  const dx = b.x - a.x, dz = b.z - a.z, far = Math.hypot(a.bw, a.bl) + Math.hypot(b.bw, b.bl); if (dx * dx + dz * dz > far * far) return false;
  let best = 1e9, nx = 0, nz = 0;
  for (let i = 0; i < 4; i++) {
    const o = i < 2 ? a : b, ux = i & 1 ? o.c : o.s, uz = i & 1 ? -o.s : o.c, ra = Math.abs(ux * a.s + uz * a.c) * a.bl + Math.abs(ux * a.c - uz * a.s) * a.bw, rb = Math.abs(ux * b.s + uz * b.c) * b.bl + Math.abs(ux * b.c - uz * b.s) * b.bw;
    const p = dx * ux + dz * uz, over = ra + rb - Math.abs(p); if (over <= 0) return false; if (over < best - .02) { best = over; const s = p < 0 ? -1 : 1; nx = ux * s; nz = uz * s; }
  }
  let n = 0, x = 0, z = 0;
  for (let i = 0; i < 4; i++) { corner(a, i, q0); if (within(b, q0.x, q0.z, .03)) { n++; x += q0.x; z += q0.z; } corner(b, i, q0); if (within(a, q0.x, q0.z, .03)) { n++; x += q0.x; z += q0.z; } }
  hit.nx = nx; hit.nz = nz; hit.d = best; if (n) { hit.x = x / n; hit.z = z / n; } else { hit.x = (a.x + b.x) / 2; hit.z = (a.z + b.z) / 2; } return true;
}
// a box and an upright pole
export function pole(o, x, z, r, hit) {
  const dx = x - o.x, dz = z - o.z, u = dx * o.s + dz * o.c, v = dx * o.c - dz * o.s, cu = clamp(u, -o.bl, o.bl), cv = clamp(v, -o.bw, o.bw), eu = u - cu, ev = v - cv, d = Math.hypot(eu, ev); if (d >= r) return false;
  if (d > 1e-5) { hit.nx = (eu * o.s + ev * o.c) / d; hit.nz = (eu * o.c - ev * o.s) / d; hit.d = r - d; } else { const l = Math.hypot(dx, dz) || 1; hit.nx = dx / l; hit.nz = dz / l; hit.d = r; }
  hit.x = o.x + cu * o.s + cv * o.c; hit.z = o.z + cu * o.c - cv * o.s; return true;
}
// the knock itself: n points from a to b. e is how bouncy, mu how much they drag on each other. returns how hard
export function bounce(a, b, h, e, mu, turnA = 1, turnB = 1) {
  const { nx, nz } = h, ax = h.x - a.x, az = h.z - a.z, bx = h.x - b.x, bz = h.z - b.z, ia = a.ii * turnA, ib = b.ii * turnB;
  let vx = b.vx + b.w * bz - a.vx - a.w * az, vz = b.vz - b.w * bx - a.vz + a.w * ax; const vn = vx * nx + vz * nz; if (vn >= 0) return 0;
  const ta = nx * az - nz * ax, tb = nx * bz - nz * bx, J = -(1 + e) * vn / (a.im + b.im + ta * ta * ia + tb * tb * ib);
  const give = (jx, jz) => { a.vx -= jx * a.im; a.vz -= jz * a.im; a.w -= (jx * az - jz * ax) * ia; b.vx += jx * b.im; b.vz += jz * b.im; b.w += (jx * bz - jz * bx) * ib; };
  give(nx * J, nz * J);
  const tx = -nz, tz = nx; vx = b.vx + b.w * bz - a.vx - a.w * az; vz = b.vz - b.w * bx - a.vz + a.w * ax;
  const qa = tx * az - tz * ax, qb = tx * bz - tz * bx, F = clamp(-(vx * tx + vz * tz) / (a.im + b.im + qa * qa * ia + qb * qb * ib + 1e-9), -mu * J, mu * J); give(tx * F, tz * F);
  h.vn = -vn; h.J = J; return J;
}
// stop them being inside each other
export const part = (a, b, h, much = 1) => { const m = a.im + b.im; if (!m) return; const q = h.d * much / m; a.x -= h.nx * q * a.im; a.z -= h.nz * q * a.im; b.x += h.nx * q * b.im; b.z += h.nz * q * b.im; };
