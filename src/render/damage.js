// How a kart comes apart. Every triangle knows which piece it belongs to (see racers.js), so each
// time a kart gets worse, one piece leaves and what is left is bent further out of shape.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo } from './geo.js';
import { BODY, RACERS } from './racers.js';

// where it gets bent: from which stage, then a point on its box, how wide, how deep
const BENDS = [[1, .95, .55, .95, 1.0, .24], [1, -.7, .75, -1, .85, .2], [2, -1, .45, .55, 1.05, .34], [2, .8, .9, -.85, 1, .3], [3, 1, .75, -.05, 1.15, .42], [3, -.35, .95, 1, 1.15, .38], [3, -.95, .3, -.6, 1.05, .36]];
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) - .5; };

function box(pos, tags, want) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let t = 0; t < tags.length; t++) if (want(tags[t])) for (let i = 0; i < 9; i++) { const v = pos[t * 9 + i], a = i % 3; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; }
  return b;
}
// copy the triangles that are still there, moved by `bend`
function carve(src, tags, keep, bend) {
  const P = src.attributes.position.array, N = src.attributes.normal.array, C = src.attributes.color.array, pos = [], nor = [], col = [], a = [0, 0, 0], q = [];
  for (let t = 0; t < tags.length; t++) {
    if (!keep(tags[t])) continue; const o = t * 9; q.length = 0;
    for (let i = 0; i < 9; i += 3) { a[0] = P[o + i]; a[1] = P[o + i + 1]; a[2] = P[o + i + 2]; if (bend && tags[t] !== BODY) bend(a); q.push(a[0], a[1], a[2]); }
    if (bend && tags[t] !== BODY) { const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], vx = q[6] - q[0], vy = q[7] - q[1], vz = q[8] - q[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; for (let i = 0; i < 3; i++) nor.push(nx / l, ny / l, nz / l); }
    else for (let i = 0; i < 9; i++) nor.push(N[o + i]);
    for (let i = 0; i < 9; i++) { pos.push(q[i]); col.push(C[o + i]); }
  }
  const g = new THREE.BufferGeometry(); for (const [n, v] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, 3)); g.computeBoundingSphere(); return g;
}
function bender(b, stage, much = 1) {
  const mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2, hx = (b[3] - b[0]) / 2, hz = (b[5] - b[2]) / 2, H = b[4] - b[1];
  const D = BENDS.filter(d => d[0] <= stage).map(([, x, y, z, r, k]) => { const l = Math.hypot(x, z); return [mx + x * hx, b[1] + y * H, mz + z * hz, r, k * much, x / l, z / l]; }), noise = .022 * stage * much, sag = stage > 2 ? .055 * much : 0;
  return (p) => {
    const x = p[0], y = p[1], z = p[2];
    for (const [cx, cy, cz, r, k, nx, nz] of D) { const d = ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r); if (d < 1) { const w = (1 - d) * (1 - d) * k; p[0] -= nx * w; p[2] -= nz * w; p[1] -= w * .4; } }
    const h = Math.max(0, y - b[1]) / H; p[0] += hash(x, y, z) * noise * 2 * h + sag * h * 1.6; p[1] += hash(y, z, x) * noise * h - sag * (x - mx); p[2] += hash(z, x, y) * noise * 2 * h;
  };
}

export function makeDamage(mats) {
  const shells = new Map(), bits = new Map(), heaps = new Map(), sitters = new Map(), paints = new Map(), strap = new Map();
  const size = (r) => r.userData.box ??= box(r.userData.fresh.attributes.position.array, r.userData.tags, (n) => n !== BODY);
  const ready = (r) => { r.userData.fresh ??= r.userData.shell.geometry; return r; };
  return {
    // what the kart looks like by now. 0 = as bought
    shell(r, stage) {
      const u = ready(r).userData; if (!stage) return u.fresh; const key = u.id + (u.wheels.length ? 's' : '') + stage;
      if (!shells.has(key)) shells.set(key, carve(u.fresh, u.tags, (n) => n === BODY || n === 0 || n > stage, bender(size(r), stage)));
      return shells.get(key);
    },
    // the piece that has just come off
    bit(r, n) {
      const u = ready(r).userData, key = u.id + n;
      if (!bits.has(key)) {
        const b = box(u.fresh.attributes.position.array, u.tags, (t) => t === n), big = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]), s = big > 1.75 ? 1.75 / big : big < 1 ? 1 / big : 1, c = [0, 1, 2].map(i => (b[i] + b[i + 3]) / 2);
        const g = carve(u.fresh, u.tags, (t) => t === n, (p) => { for (let i = 0; i < 3; i++) p[i] = (p[i] - c[i]) * s; }); g.userData.rest = (b[4] - b[1]) / 2 * s; bits.set(key, g);
      }
      return bits.get(key);
    },
    // and what stays behind once it has had enough
    heap(r) {
      const u = ready(r).userData, key = u.id;
      if (!heaps.has(key)) {
        const b = size(r), bend = bender(b, 3, 1.7), g = carve(u.fresh, u.tags, (n) => n === 0 || n === 3 && u.id !== 'ginger' && u.id !== 'dachshund', (p) => { bend(p); p[1] *= .84; }), a = g.attributes.position.array; let low = 1e9;
        for (let i = 1; i < a.length; i += 3) low = Math.min(low, a[i]); g.translate(0, .03 - low, 0); g.computeBoundingSphere(); heaps.set(key, g);
      }
      return heaps.get(key);
    },
    // the pet, on its own two haunches
    sitter(r) {
      const u = r.userData; if (!sitters.has(u.id)) { const g = new Geo(), d = u.def; g.at(0, -d.rest, 0, () => (d.sit || d.body)(g)); sitters.set(u.id, g.build()); } return sitters.get(u.id);
    },
    // its colours, for everything small that flies off it
    paint(r) {
      const u = ready(r).userData;
      if (!paints.has(u.id)) { const C = u.fresh.attributes.color.array, own = []; for (let t = 0; t < u.tags.length; t++) if (u.tags[t] !== BODY) own.push(t); paints.set(u.id, Array.from({ length: 14 }, (_, i) => { const o = own[Math.floor((i + .5) / 14 * own.length)] * 9; return [C[o], C[o + 1], C[o + 2]]; })); }
      return paints.get(u.id);
    },
    // brown tape: the only repair anyone here believes in
    tape(r) {
      const u = ready(r).userData, b = size(r);
      if (!strap.has(u.id)) {
        // two hurried turns around whatever is widest, above the wheels
        const g = new Geo(), P = u.fresh.attributes.position.array, y = { dachshund: .44, ginger: .86, husky: 1.05, labrador: .92, black: .84, persian: .86, tuxedo: .84, golden: .86, shepherd: .8, rottweiler: 1.02, cocker: .56, poodle: 1.0, dane: 1.0 }[u.id] || .94, pts = [], C = '#b07b40', D = '#8d5c2a';
        for (let t = 0; t < u.tags.length; t++) if (u.tags[t] !== BODY && u.tags[t] !== 4) for (let i = 0; i < 9; i += 3) { const o = t * 9 + i; if (Math.abs(P[o + 1] - y) < .2 && !(u.id === 'dachshund' && P[o + 2] < 0) && !(u.id === 'cocker' && P[o + 2] < -1.12)) pts.push([P[o], P[o + 2]]); }
        if (!pts.length) for (const x of [-1, 1]) for (const z of [-1, 1]) pts.push([x * (b[3] - .1), z > 0 ? b[5] - .1 : b[2] + .1]);
        pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 1e-6) h.pop(); h.push(p); } h.pop(); return h; };
        const hull = [...half(pts), ...half([...pts].reverse())], cx = hull.reduce((q, p) => q + p[0], 0) / hull.length, cz = hull.reduce((q, p) => q + p[1], 0) / hull.length, hw = b[3] - b[0], out = (p) => { const l = Math.hypot(p[0] - cx, p[1] - cz) || 1; return [p[0] + (p[0] - cx) / l * .05, p[1] + (p[1] - cz) / l * .05]; };
        for (const [tilt, up, col] of [[.3, 0, C], [-.26, .03, D]]) for (let i = 0; i < hull.length; i++) { const p = out(hull[i]), q = out(hull[(i + 1) % hull.length]), Y = (v) => y + up + tilt * v[0] / hw * 1.2, k = u.id === 'dachshund' ? .07 : .11; g.face([[p[0], Y(p) - k, p[1]], [q[0], Y(q) - k, q[1]], [q[0], Y(q) + k, q[1]], [p[0], Y(p) + k, p[1]]], col, [cx, y, cz]); }
        strap.set(u.id, g.build());
      }
      return strap.get(u.id);
    },
    half(r) { const b = size(ready(r)); return [(b[3] - b[0]) / 2, (b[5] - b[2]) / 2, b[4], (b[2] + b[5]) / 2]; },
  };
}

// a parked car gives way where it was hit. `fresh` = how it was before you came
export function dentCar(mesh, lx, ly, lz, deep, roof) {
  const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, a = p.array;
  if (roof) for (let i = 0; i < a.length; i += 3) { if (a[i + 1] > 1.35) a[i + 1] = 1.32 + (a[i + 1] - 1.32) * (.34 + .3 * Math.abs(hash(a[i], 1, a[i + 2]))); }
  else { const r = 1.25, l = Math.hypot(lx / 1.3, lz / 2.75) || 1, nx = lx / 1.3 / l, nz = lz / 2.75 / l; for (let i = 0; i < a.length; i += 3) { const d = ((a[i] - lx) ** 2 + (a[i + 1] - ly) ** 2 * .5 + (a[i + 2] - lz) ** 2) / (r * r); if (d >= 1) continue; const w = (1 - d) * deep; a[i] -= nx * w; a[i + 2] -= nz * w; a[i + 1] -= w * .15; } }
  for (let t = 0; t < a.length; t += 9) { const ux = a[t + 3] - a[t], uy = a[t + 4] - a[t + 1], uz = a[t + 5] - a[t + 2], vx = a[t + 6] - a[t], vy = a[t + 7] - a[t + 1], vz = a[t + 8] - a[t + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, k = 1 / (Math.hypot(nx, ny, nz) || 1); for (let i = 0; i < 9; i += 3) { n.array[t + i] = nx * k; n.array[t + i + 1] = ny * k; n.array[t + i + 2] = nz * k; } }
  p.needsUpdate = n.needsUpdate = true;
}
