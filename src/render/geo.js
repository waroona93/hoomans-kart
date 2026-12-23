// A tiny modelling kit. Everything in the world is built from these few chunky
// shapes, painted per corner (no texture files), and merged into one mesh.
import * as THREE from '../../vendor/three/three.module.js';
import { LOOK } from './look.js';

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpN = new THREE.Vector3(), tmpC = new THREE.Vector3();
const cache = new Map();
const paint = (hex) => LOOK.paint?.[hex] ?? hex;
export function lin(hex) {
  hex = paint(hex);
  let c = cache.get(hex);
  if (!c) { c = new THREE.Color(hex); cache.set(hex, c); }
  return c;
}
export function mix(a, b, t) {
  const x = new THREE.Color(paint(a)), y = new THREE.Color(paint(b));
  return '#' + x.lerp(y, t).getHexString();
}
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Geo {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.uv = []; this.stack = [new THREE.Matrix4()]; this.shade = null; this.tag = 0; this.tags = null; }
  get m() { return this.stack[this.stack.length - 1]; }

  // run fn with everything it builds moved / turned / scaled
  at(x, y, z, fn, { rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s * sx, s * sy, s * sz));
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.m, m));
    fn(this);
    this.stack.pop();
    return this;
  }
  // everything fn builds is remembered as piece n, so it can come off later
  piece(n, fn) { const old = this.tag; this.tag = n; fn(this); this.tag = old; return this; }
  // darken towards the ground: cheap contact shade, painted into the corners
  ao(y0, y1, min, fn) {
    min += (1 - min) * LOOK.lift;
    const old = this.shade;
    this.shade = (p) => (old ? old(p) : 1) * (min + (1 - min) * Math.min(1, Math.max(0, (p.y - y0) / (y1 - y0))));
    fn(this); this.shade = old; return this;
  }

  // flat triangle in final space; colours are hex strings (one, or one per corner)
  _tri(a, b, c, ca, cb, cc) {
    tmpA.subVectors(b, a); tmpB.subVectors(c, a); tmpN.crossVectors(tmpA, tmpB);
    const l = tmpN.length(); if (l < 1e-9) return; tmpN.divideScalar(l); if (this.tags) this.tags.push(this.tag);
    const ax = Math.abs(tmpN.x), ay = Math.abs(tmpN.y), az = Math.abs(tmpN.z);
    const pts = [a, b, c], cs = [ca, cb ?? ca, cc ?? ca];
    for (let i = 0; i < 3; i++) {
      const p = pts[i], k = this.shade ? this.shade(p) : 1, q = lin(cs[i]);
      this.pos.push(p.x, p.y, p.z); this.nor.push(tmpN.x, tmpN.y, tmpN.z); this.col.push(q.r * k, q.g * k, q.b * k);
      if (ay >= ax && ay >= az) this.uv.push(p.x * 0.11, p.z * 0.11); else if (ax >= az) this.uv.push(p.z * 0.11, p.y * 0.11); else this.uv.push(p.x * 0.11, p.y * 0.11);
    }
  }
  // a flat convex face, always turned away from `from` (local space)
  face(pts, col, from) {
    const m = this.m, w = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(m));
    const cols = Array.isArray(col) ? col : null;
    let flip = false;
    if (from) {
      const o = new THREE.Vector3(from[0], from[1], from[2]).applyMatrix4(m);
      // Newell normal: safe when some corners meet
      const n = new THREE.Vector3(); const c = new THREE.Vector3();
      for (let i = 0; i < w.length; i++) { const p = w[i], q = w[(i + 1) % w.length]; n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y); c.add(p); }
      c.divideScalar(w.length);
      flip = n.dot(tmpC.subVectors(c, o)) < 0;
    }
    for (let i = 1; i < w.length - 1; i++) {
      const [a, b, c] = flip ? [0, i + 1, i] : [0, i, i + 1];
      this._tri(w[a], w[b], w[c], cols ? cols[a] : col, cols ? cols[b] : col, cols ? cols[c] : col);
    }
    return this;
  }

  // box with cut corners, centred on x/z, sitting on y = 0 when `sit`
  box(w, h, d, col, { c = 0.05, tx = 1, tz = 1, sit = false, top, bottom, skip = '' } = {}) {
    const W = w / 2, H = h / 2, D = d / 2, y0 = sit ? H : 0; c = Math.min(c, W * .9, H * .9, D * .9);
    const from = [0, y0, 0];
    const P = (sx, sy, sz, ax) => {
      const kx = sy > 0 ? tx : 1, kz = sy > 0 ? tz : 1;
      return [sx * (ax === 0 ? W : W - c) * kx, y0 + sy * (ax === 1 ? H : H - c), sz * (ax === 2 ? D : D - c) * kz];
    };
    const S = [-1, 1];
    for (const s of S) {
      if (!skip.includes(s < 0 ? 'x' : 'X')) this.face([P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)], col, from);
      if (!skip.includes(s < 0 ? 'y' : 'Y')) this.face([P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)], (s > 0 ? top : bottom) ?? col, from);
      if (!skip.includes(s < 0 ? 'z' : 'Z')) this.face([P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)], col, from);
    }
    if (c > 0.001) for (const a of S) for (const b of S) {
      this.face([P(a, b, -1, 0), P(a, b, 1, 0), P(a, b, 1, 1), P(a, b, -1, 1)], (b > 0 ? top : null) ?? col, from);
      this.face([P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2)], col, from);
      this.face([P(-1, a, b, 1), P(1, a, b, 1), P(1, a, b, 2), P(-1, a, b, 2)], (a > 0 ? top : null) ?? col, from);
      for (const e of S) this.face([P(a, b, e, 0), P(a, b, e, 1), P(a, b, e, 2)], (b > 0 ? top : null) ?? col, from);
    }
    return this;
  }

  // stack of rings along a path. r = number or [rx, ry]. col = hex or (ring, side) => hex
  tube(path, r, n, col, { up = [0, 0, 1], cap = true, twist = 0, colA, colB } = {}) {
    const P = path.map(p => new THREE.Vector3(...p)), rings = [], U0 = new THREE.Vector3(...up);
    const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
    for (let i = 0; i < P.length; i++) {
      T.subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize();
      X.crossVectors(U0, T); if (X.lengthSq() < 1e-6) X.set(1, 0, 0); X.normalize(); Y.crossVectors(T, X).normalize();
      const q = Array.isArray(r) ? r[i] : r, rx = Array.isArray(q) ? q[0] : q, ry = Array.isArray(q) ? q[1] : q, ring = [];
      for (let j = 0; j < n; j++) { const a = twist + (j + .5) / n * Math.PI * 2; ring.push([P[i].x + X.x * Math.sin(a) * rx + Y.x * Math.cos(a) * ry, P[i].y + X.y * Math.sin(a) * rx + Y.y * Math.cos(a) * ry, P[i].z + X.z * Math.sin(a) * rx + Y.z * Math.cos(a) * ry]); }
      rings.push(ring);
    }
    const C = typeof col === 'function' ? col : () => col;
    for (let i = 0; i < rings.length - 1; i++) {
      const f = P[i].clone().add(P[i + 1]).multiplyScalar(.5).toArray();
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.face([rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]], C(i, j), f); }
    }
    if (cap) { this.face(rings[0], colA ?? C(0, 0), P[1].toArray()); this.face(rings[rings.length - 1], colB ?? C(rings.length - 2, 0), P[P.length - 2].toArray()); }
    return this;
  }
  // profile [[r, y], ...] spun round the y axis
  lathe(prof, n, col, { cap = true, colTop, colBottom } = {}) {
    return this.tube(prof.map(p => [0, p[1], 0]), prof.map(p => p[0]), n, col, { cap, colA: colBottom, colB: colTop, fixed: true });
  }
  // wheel lying along x
  wheel(r, w, n, tyre, hub, { hubR = .55 } = {}) {
    const c = Math.min(w * .22, r * .22);
    return this.at(0, 0, 0, g => {
      g.tube([[0, -w / 2, 0], [0, -w / 2 + c, 0], [0, w / 2 - c, 0], [0, w / 2, 0]], [r - c, r, r, r - c], n, tyre);
      for (const s of [-1, 1]) g.tube([[0, s * w * .3, 0], [0, s * (w / 2 + .025), 0]], [r * hubR, r * hubR * .82], 6, hub);
    }, { rz: Math.PI / 2 });
  }
  // lumpy ball
  blob(rx, ry, rz, col, { d = 1, jit = .12, seed = 1, flat = 0, colLow } = {}) {
    const g = new THREE.IcosahedronGeometry(1, d), a = g.attributes.position, R = rng(seed), memo = new Map();
    const pts = [];
    for (let i = 0; i < a.count; i++) {
      const key = [a.getX(i), a.getY(i), a.getZ(i)].map(v => v.toFixed(3)).join();
      if (!memo.has(key)) memo.set(key, 1 + (R() - .5) * 2 * jit);
      const k = memo.get(key); let y = a.getY(i) * k; if (flat && y < -flat) y = -flat;
      pts.push([a.getX(i) * k * rx, y * ry, a.getZ(i) * k * rz]);
    }
    for (let i = 0; i < pts.length; i += 3) {
      const cs = colLow ? [0, 1, 2].map(j => mix(colLow, col, Math.min(1, Math.max(0, (pts[i + j][1] / ry + 1) / 1.7)))) : col;
      this.face([pts[i], pts[i + 1], pts[i + 2]], cs, [0, 0, 0]);
    }
    g.dispose(); return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(this.build(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
}
