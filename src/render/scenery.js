// A clean, modern Indian apartment society, very early in the morning.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, mix, rng } from './geo.js';
import { ROAD, KERB, frame, at } from './track.js';
import { TILE } from './look.js';

const LEAF = '#7f8c62', LEAF2 = '#6d7c58', LEAFLOW = '#4d5b45', BARK = '#7b6857';

/* ---------- buildings ---------- */
// Towers as cut paper: one flat colour each, every window one dab of paint
const PAPER = [
  { wall: TILE.lavender, deep: '#8c74d6', slab: TILE.white }, { wall: TILE.cream, deep: '#d9a86a', slab: TILE.white },
  { wall: TILE.pink, deep: '#d64e84', slab: TILE.white }, { wall: TILE.coral, deep: '#dd6f4c', slab: TILE.white },
];
export function tower(g, { x, z, ry = 0, w = 20, d = 16, floors = 10, seed = 1, sheet = seed, detail = true, sides = 'ZXx' }) {
  const p = PAPER[sheet % PAPER.length], fh = 4.9, base = 4.6, fl = Math.max(6, Math.round(floors * .9)), H = fl * fh, R = rng(seed), wob = () => (R() - .5) * .22;
  const dab = (q, cx, cy, hw, hh, zz, col) => q.face([[cx - hw + wob(), cy - hh + wob(), zz], [cx + hw + wob(), cy - hh + wob(), zz], [cx + hw + wob(), cy + hh + wob(), zz], [cx - hw + wob(), cy + hh + wob(), zz]], col, [cx, cy, zz - 9]);
  const front = (q, len) => {
    const bays = Math.max(2, Math.round(len / 6)), bw = len / bays;
    for (let b = 0; b < bays; b++) for (let f = 0; f < fl; f++) {
      const cx = -len / 2 + bw * (b + .5), y = base + f * fh, balc = b % 2 === (bays > 3 ? 1 : 0);
      if (balc) {
        dab(q, cx, y + 2.5, bw * .37, 1.75, .05, p.deep);
        q.at(cx, y + .75, .85, t => t.box(bw * .9, 1.5, 1.7, p.slab, { c: .08, skip: 'z' }));
        const k = R();
        if (detail && k < .28) for (let i = 0; i < 3; i++) dab(q, cx + (i - 1) * 1.15, y + 1.1 - R() * .3, .42, .62, 1.76, [TILE.sky, TILE.pink, TILE.royal, TILE.cream, TILE.stripe][Math.floor(R() * 5)]);
        else if (detail && k < .5) q.at(cx + (R() - .5) * bw * .4, y + 1.95, .9, t => t.blob(.62, .6, .5, '#7f8c62', { d: 0, jit: .15, seed: f * 7 + b }));
      } else {
        const hw = Math.min(1.25, bw * .27);
        dab(q, cx, y + 2.55, hw, 1.2, .05, R() < .1 ? '#fbd98a' : TILE.white); dab(q, cx, y + 2.55, .09, 1.15, .08, p.wall);
      }
    }
  };
  g.at(x, 0, z, q => {
    q.at(0, base + H / 2, 0, t => t.box(w, H, d, p.wall, { c: 0, skip: 'y' }));
    q.at(0, base / 2, 0, t => t.box(w - 2.4, base, d - 2.4, TILE.ink, { c: 0 }));
    const cols = Math.round(w / 6);
    for (let i = 0; i <= cols; i++) for (const s of [-1, 1]) q.at(-w / 2 + .7 + (w - 1.4) * i / cols, base / 2, s * (d / 2 - .6), t => t.box(1.2, base, 1.1, p.wall, { c: 0 }));
    if (sides.includes('Z')) q.at(0, 0, d / 2, () => front(q, w));
    if (sides.includes('z')) q.at(0, 0, -d / 2, () => front(q, w), { ry: Math.PI });
    if (sides.includes('X')) q.at(w / 2, 0, 0, () => front(q, d), { ry: Math.PI / 2 });
    if (sides.includes('x')) q.at(-w / 2, 0, 0, () => front(q, d), { ry: -Math.PI / 2 });
    q.at(0, base + H + .5, 0, t => t.box(w + .6, 1.2, d + .6, p.slab, { c: .08 }));
    q.at(w * .2, base + H + 2.4, 0, t => t.box(5, 3.4, 5, p.wall, { c: .05 }));
    for (const k of [-.32, -.14]) q.at(w * k, base + H + 1, d * .1, t => t.lathe([[1.15, 0], [1.2, .7], [1.2, 1.7], [1.0, 2.1], [.4, 2.5]], 9, TILE.ink));
  }, { ry });
}

/* ---------- green, kept dull ---------- */
export function tree(g, x, z, { h = 6, r = 2.4, seed = 1 } = {}) {
  const R = rng(seed);
  g.at(x, 0, z, q => {
    q.tube([[0, 0, 0], [.12, h * .35, 0], [0, h * .62, .1]], [.34, .24, .2], 6, BARK);
    q.at(0, .12, 0, t => t.lathe([[1.05, 0], [1.05, .32], [.9, .36]], 8, '#c9bfae', { colTop: '#6b5a49' }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + R(), k = i ? 1 : 0; q.at(Math.cos(a) * r * .5 * k, h * (.74 + R() * .22) + (k ? 0 : r * .35), Math.sin(a) * r * .5 * k, t => t.blob(r * (.62 + R() * .2), r * (.5 + R() * .15), r * (.62 + R() * .2), i % 2 ? LEAF : '#8a9569', { d: 1, jit: .13, seed: seed * 9 + i, colLow: LEAFLOW })); }
  }, { ry: R() * 6 });
}
export function ashoka(g, x, z, { h = 11, seed = 1 } = {}) {
  const R = rng(seed);
  g.at(x, 0, z, q => {
    q.tube([[0, 0, 0], [0, 1.6, 0]], [.2, .17], 6, BARK, { up: [0, 0, 1] });
    const n = 6; for (let i = 0; i < n; i++) { const t = i / n, y = 1 + t * (h - 1.6), r = 1.05 * (1 - t * .72) + .12; q.at(0, y, 0, u => u.lathe([[r, 0], [r * .92, .35], [r * .32, (h / n) * 1.45]], 7, i % 2 ? LEAF2 : LEAF, { colBottom: LEAFLOW }), { ry: R() * 3, rx: (R() - .5) * .08 }); }
  });
}
export function palm(g, x, z, { h = 9, seed = 1 } = {}) {
  const R = rng(seed);
  g.at(x, 0, z, q => {
    q.tube([[0, 0, 0], [.05, h * .25, 0], [.1, h * .6, .05], [.12, h * .86, .06]], [.36, .3, .24, .2], 7, (i) => i % 2 ? '#a89a86' : '#998b77');
    q.tube([[.12, h * .86, .06], [.12, h, .06]], [.23, .13], 6, LEAF2);
    for (let i = 0; i < 9; i++) q.at(.12, h * .97, .06, t => {
      const L = 3 + R() * .5, pts = [[0, 0], [L * .35, .75], [L * .7, .55], [L, -.45]], ww = [.12, .5, .46, .05];
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) t.face([[pts[k][0], pts[k][1], 0], [pts[k + 1][0], pts[k + 1][1], 0], [pts[k + 1][0], pts[k + 1][1] - ww[k + 1] * .55, s * ww[k + 1]], [pts[k][0], pts[k][1] - ww[k] * .55, s * ww[k]]], s > 0 ? LEAF : '#8c976c', [pts[k][0], -4, 0]);
    }, { ry: i / 9 * 6.283 + R() * .3 });
  });
}
export function pot(g, x, y, z, s = 1, seed = 1) {
  g.at(x, y, z, q => { q.lathe([[.34, 0], [.46, .62], [.54, .64], [.54, .82], [.44, .82]], 8, '#b06c4c', { colTop: '#5a4a3c' });
    const R = rng(seed); for (let i = 0; i < 7; i++) q.at(0, .8, 0, t => t.face([[0, 0, 0], [.24, .75, .16], [0, 1.45 + R() * .3, .55], [-.24, .75, .16]], [LEAFLOW, LEAF, '#8f9b6e', LEAF], [0, .6, -1]), { ry: i / 7 * 6.28, rx: R() * .25 }); }, { s });
}
export const hedge = (g, x, z, len, ry, seed) => g.at(x, 0, z, q => { const n = Math.round(len / 1.6), R = rng(seed); for (let i = 0; i < n; i++) q.at(0, 0, -len / 2 + (i + .5) * len / n, t => t.box(1.25, 1.15 + R() * .25, len / n * 1.02, i % 2 ? LEAF2 : LEAF, { c: .16, sit: true })); }, { ry });

/* ---------- street things ---------- */
export function car(g, x, z, ry, { col = '#e4e1d9', cover = false } = {}) {
  g.at(x, 0, z, q => {
    const C = cover ? '#a9adb2' : col, G = cover ? C : '#55636c';
    q.at(0, cover ? .1 : .42, 0, t => t.box(2.5, cover ? 1.35 : 1.05, 5.5, C, { c: .22, sit: true, tx: .96, tz: .98 }));
    q.at(0, 1.35, -.25, t => t.box(2.3, 1.1, 3.2, G, { c: .16, sit: true, tx: .8, tz: .68, top: C }));
    if (!cover) {
      for (const s of [-1, 1]) for (const zz of [-1.75, 1.75]) q.at(s * 1.08, .5, zz, t => t.wheel(.5, .36, 10, '#333234', '#b9bcbe'));
      for (const s of [-1, 1]) { q.at(s * .82, .98, 2.72, t => t.box(.5, .24, .1, '#f3eee0', { c: .03 })); q.at(s * .84, 1.05, -2.73, t => t.box(.42, .3, .08, '#9a4238', { c: .02 })); }
      q.at(0, .72, 2.75, t => t.box(1.1, .22, .06, '#f4f1e8', { c: 0 })); q.at(0, .72, -2.75, t => t.box(1.1, .22, .06, '#f4f1e8', { c: 0 }));
    }
  }, { ry });
}
export function lamp(g, x, z, ry) {
  g.at(x, 0, z, q => { q.lathe([[.22, .2], [.2, .7], [.09, .75], [.075, 6.6]], 6, '#54575a'); q.at(0, 6.6, .75, t => t.box(.12, .1, 1.6, '#54575a', { c: .02 })); q.at(0, 6.52, 1.4, t => t.box(.34, .12, .8, '#e9e4d6', { c: .03 })); }, { ry });
}
export function banner(s, logo, mats) {
  const f = frame(s), grp = new THREE.Group(), g = new Geo(), X = ROAD + KERB + .5, H = 7.2;
  for (const k of [-1, 1]) { g.tube([[k * X, .2, 0], [k * X * .995, H * .5, 0], [k * X, H + .7, 0]], [.15, .135, .12], 6, (i) => '#b99b6b'); for (const y of [1.6, 3.2, 4.8, 6.2]) g.at(k * X * .997, y, 0, q => q.lathe([[.165, 0], [.165, .07]], 6, '#8f744b')); }
  const n = 10, top = (u) => H - .28 * Math.sin(u * Math.PI), P = (i, y) => { const u = i / n, z = .12 * Math.sin(u * 9); return [(u - .5) * 2 * (X - .45), top(u) + y, z]; };
  for (let i = 0; i < n; i++) for (const s2 of [-1, 1]) g.face([P(i, 0), P(i + 1, 0), P(i + 1, -2.1), P(i, -2.1)].map(p => [p[0], p[1], p[2] + s2 * .012]), i % 2 ? '#f4f0e6' : '#ebe6da', [0, H, -s2 * 9]);
  for (const k of [-1, 1]) for (const y of [0, -2.1]) g.tube([[k * (X - .45), top(0) + y, 0], [k * X, top(0) + y + (y ? -.15 : .15), 0]], [.03, .03], 4, '#7a6a55', { up: [0, 0, 1] });
  grp.add(g.mesh(mats.world));
  const w = 7.1, geo = new THREE.PlaneGeometry(w, w * 314 / 1527, 20, 1);
  for (let i = 0; i < geo.attributes.position.count; i++) { const x = geo.attributes.position.getX(i), u = x / (2 * (X - .45)) + .5; geo.attributes.position.setZ(i, .12 * Math.sin(u * 9) + .035); geo.attributes.position.setY(i, geo.attributes.position.getY(i) - .28 * Math.sin(u * Math.PI)); }
  const mat = new THREE.MeshBasicMaterial({ map: logo, transparent: true, depthWrite: false });
  // the wordmark is never roughened: its pixels are marked as finished art for the chalk pass
  Object.assign(mat, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  for (const back of [0, 1]) { const m = new THREE.Mesh(geo.clone(), mat); m.position.y = H - 1.05; if (back) { m.rotation.y = Math.PI; for (let i = 0; i < m.geometry.attributes.position.count; i++) { const x = m.geometry.attributes.position.getX(i), u = -x / (2 * (X - .45)) + .5; m.geometry.attributes.position.setZ(i, -.12 * Math.sin(u * 9) + .035); } } grp.add(m); }
  grp.position.copy(f.p); grp.rotation.y = f.yaw;
  return grp;
}
export function startLine(g, s) {
  const f = frame(s), n = 14, w = ROAD * 2 / n;
  g.at(f.p.x, .015, f.p.z, q => { for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const x = -ROAD + i * w, z = r * w; q.face([[x, 0, z], [x + w, 0, z], [x + w, 0, z + w], [x, 0, z + w]], (i + r) % 2 ? '#e8e4da' : '#4a4948', [x, -5, z]); } }, { ry: f.yaw });
}
export function speedBreaker(g, s) {
  const f = frame(s), prof = [[-1.1, 0], [-.6, .2], [0, .28], [.6, .2], [1.1, 0]], n = 9, w = ROAD * 2 / n;
  g.at(f.p.x, .012, f.p.z, q => { for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const x = -ROAD + i * w; q.face([[x, prof[k][1], prof[k][0]], [x + w, prof[k][1], prof[k][0]], [x + w, prof[k + 1][1], prof[k + 1][0]], [x, prof[k + 1][1], prof[k + 1][0]]], i % 2 ? '#e9e4d8' : '#504e4c', [x, -5, 0]); } }, { ry: f.yaw });
}

/* ---------- who lives here ---------- */
export function hooman(g, x, y, z, ry, { top = '#3a3a3d', pants = '#8c8577', hair = '#3a2d26', skin = '#e6bb98', bun = false, seed = 1, arm = 1 } = {}) {
  g.at(x, y, z, q => {
    for (const s of [-1, 1]) { q.tube([[s * .24, 2.05, 0], [s * .25, 1.1, .03], [s * .26, .2, 0]], [.27, .21, .18], 6, pants); q.at(s * .26, 0, .1, t => t.box(.32, .22, .62, '#e9e5dc', { c: .07, sit: true })); }
    q.tube([[0, 1.95, 0], [0, 2.4, 0], [0, 3.15, 0], [0, 3.42, 0]], [[.46, .32], [.47, .32], [.54, .33], [.24, .2]], 8, top);
    q.tube([[0, 3.35, 0], [0, 3.62, 0]], [.15, .15], 6, skin);
    q.at(0, 3.55, 0, t => t.box(.74, .84, .72, skin, { c: .17, sit: true, tx: .96 }));
    q.at(0, 4.12, -.06, t => t.box(.84, .4, .8, hair, { c: .15, sit: true })); q.at(0, 3.72, -.3, t => t.box(.82, .7, .3, hair, { c: .1, sit: true }));
    if (bun) q.at(0, 4.42, -.34, t => t.blob(.26, .24, .26, hair, { d: 1, jit: .05 }));
    for (const s of [-1, 1]) q.at(s * .15, 3.98, .365, t => t.box(.12, .13, .02, '#2f2420', { c: 0 }));
    // one arm down, one arm still holding a leash with nobody on it
    q.tube([[-arm * .54, 3.2, 0], [-arm * .66, 2.6, .02], [-arm * .64, 2.02, .1]], [.17, .14, .11], 6, (i) => i ? skin : top);
    q.tube([[arm * .54, 3.2, 0], [arm * .7, 2.68, .12], [arm * .74, 2.5, .62]], [.17, .14, .11], 6, (i) => i ? skin : top);
    q.at(arm * .74, 2.5, .7, t => t.box(.2, .22, .2, skin, { c: .05 }));
    q.tube([[arm * .74, 2.42, .74], [arm * .78, 1.6, .95], [arm * .84, .7, 1.05], [arm * .95, .08, 1.3], [arm * 1.3, .05, 1.75], [arm * 1.25, .05, 2.2]], [.045, .045, .045, .045, .045, .045], 4, '#a03f35', { up: [1, 0, 0] });
    q.at(arm * 1.25, .06, 2.45, t => t.tube([[0, 0, -.25], [.2, 0, -.12], [.26, 0, .1], [0, 0, .28], [-.26, 0, .1], [-.2, 0, -.12], [0, 0, -.25]], .05, 4, '#a03f35', { up: [0, 1, 0], cap: false }));
  }, { ry });
}
export function cow(g, x, z, ry) {
  // sitting in the road, chewing, not moving for anyone
  const C = '#ece4d5', P = '#8a5f42', S = '#cfc3b0', D = '#4a403a', M = '#d9b3a0', n = 9;
  const patch = (i, j) => ((i === 1 && (j < 3 || j > 7)) || (i === 2 && j > 1 && j < 4) || (i === 4 && (j > 5 || j === 0)) || (i === 5 && j < 2)) ? P : C;
  g.at(x, 0, z, q => q.ao(-.3, 1.5, .72, () => {
    q.tube([[0, .8, -2.35], [0, .98, -2.05], [0, 1.08, -1.4], [0, 1.05, -.6], [0, 1.05, .3], [0, 1.12, 1.0], [0, 1.3, 1.5]], [[.35, .32], [.82, .72], [1.08, .95], [1.12, .98], [1.05, .95], [.86, .86], [.5, .6]], n, patch, { up: [0, 1, 0] });
    q.tube([[0, 1.75, .35], [0, 2.12, .55], [0, 2.32, .78], [0, 2.1, 1.0]], [[.42, .4], [.4, .36], [.26, .24], [.1, .1]], 7, S);            // hump
    q.tube([[0, 1.15, 1.1], [0, 1.65, 1.6], [0, 2.3, 1.95]], [[.62, .72], [.46, .52], [.36, .38]], 8, C);                                    // neck
    q.tube([[0, .62, 1.45], [0, 1.15, 1.92], [0, 1.8, 2.14]], [[.05, .3], [.06, .26], [.05, .12]], 6, S);                                    // the loose bit under it
    for (const k of [-1, 1]) {
      q.tube([[k * .55, .7, 1.0], [k * .8, .34, 1.62], [k * .86, .2, 1.86]], [.34, .27, .2], 6, C); q.tube([[k * .86, .18, 1.86], [k * .74, .16, 1.2]], [.19, .15], 6, C); q.at(k * .72, .16, 1.06, t => t.box(.3, .28, .32, D, { c: .06 }));
      q.at(k * .92, .62, -1.45, t => t.blob(.42, .62, .85, k > 0 ? P : C, { d: 1, jit: .05 })); q.tube([[k * 1.15, .3, -1.5], [k * 1.28, .22, -.8], [k * 1.22, .2, -.35]], [.24, .2, .17], 6, C); q.at(k * 1.2, .18, -.18, t => t.box(.32, .3, .32, D, { c: .07 }));
    }
    q.tube([[.1, 1.0, -2.5], [.5, .55, -2.8], [.95, .14, -2.7], [1.35, .1, -2.4]], [.09, .07, .06, .13], 5, (i) => i > 1 ? D : C);
    q.at(0, 2.62, 2.12, t => {
      t.box(.82, .86, .92, C, { c: .17, tx: 1.06 }); t.at(0, .3, .2, u => u.box(.5, .4, .6, P, { c: .12 }));
      t.at(0, -.22, .72, u => u.box(.62, .56, .86, C, { c: .15, tx: .92 })); t.at(0, -.3, 1.1, u => u.box(.7, .46, .24, M, { c: .1 }));
      for (const k of [-1, 1]) {
        t.at(k * .17, -.24, 1.225, u => u.box(.1, .09, .02, D, { c: 0 })); t.at(k * .425, .06, .3, u => u.box(.04, .15, .13, '#2a211d', { c: 0 }));
        t.at(k * .74, .16, -.12, u => u.box(.74, .34, .12, k > 0 ? P : C, { c: .055 }), { rz: k * -.32, ry: k * .2 });
        t.tube([[k * .26, .4, -.05], [k * .5, .64, -.05], [k * .56, .92, .02], [k * .44, 1.12, .08]], [.12, .1, .07, .02], 6, '#6e6258', { up: [0, 0, 1] });
      }
    }, { ry: .35, rx: .05 });
  }), { ry });
}

/* ---------- things to pick up ---------- */
export function tiffin(mats) {
  const g = new Geo(), n = 12, b = ['#8f979c', '#b4bbbf', '#eef1f1', '#cfd5d7', '#9aa2a7', '#7f878c', '#a6adb2', '#e3e8e8', '#c2c9cc', '#8b9398', '#a9b0b5', '#d5dadc'];
  const S = (i, j) => b[j % n];
  for (let k = 0; k < 3; k++) g.tube([[0, k * .4, 0], [0, k * .4 + .04, 0], [0, k * .4 + .33, 0], [0, k * .4 + .36, 0], [0, k * .4 + .4, 0]], [.5, .54, .54, .575, .575], n, S, { cap: k === 0, colA: '#8f979c' });
  g.tube([[0, 1.2, 0], [0, 1.27, 0], [0, 1.34, 0]], [.575, .54, .2], n, S, { colB: '#dfe4e4' });
  for (const s of [-1, 1]) { g.at(s * .61, .68, 0, q => q.box(.07, 1.42, .2, '#dde1e2', { c: .02 })); g.at(s * .62, 1.1, 0, q => q.box(.1, .3, .26, '#a3aaae', { c: .03 })); }
  g.tube([[-.61, 1.36, 0], [-.4, 1.62, 0], [.4, 1.62, 0], [.61, 1.36, 0]], .065, 6, '#dde1e2', { up: [0, 0, 1] });
  return g.mesh(mats.toy);
}
export function tennisBall(mats, r = .42) {
  const g = new Geo(); g.shade = (p) => .80 + .20 * Math.min(1, Math.max(0, (p.y / r + .75) / 1.1)); g.blob(r, r, r, '#D0E32E', { d: 2, jit: 0 }); g.shade = null;
  // the seam
  const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * Math.PI * 2, k = .44; pts.push([Math.cos(t) + k * Math.cos(3 * t), Math.sin(t) - k * Math.sin(3 * t), 2 * Math.sqrt(k) * Math.sin(2 * t)].map(v => v / (1 + k) * r * .985)); }
  g.tube(pts, r * .055, 4, '#f4f2e6', { up: [.3, 1, .2], cap: false });
  return g.mesh(mats.glow, { receive: false });
}

/* ---------- lettering painted on things ---------- */
export function sign(lines, { w = 4, h = 1.4, ink = TILE.white, paper = TILE.ink, size = 1 } = {}) {
  const k = 128, c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d');
  x.fillStyle = paper; x.fillRect(0, 0, c.width, c.height); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lh = c.height / (lines.length + .25); let f = lh * .82 * size; x.font = `${f}px "Archivo Black"`; const m = Math.max(...lines.map(l => x.measureText(l).width)); if (m > c.width * .88) { f *= c.width * .88 / m; x.font = `${f}px "Archivo Black"`; }
  lines.forEach((l, i) => x.fillText(l, c.width / 2, lh * (i + .67)));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
}

/* ---------- the park ---------- */
export function slide(g, x, z, ry) {
  g.at(x, 0, z, q => {
    for (const a of [-.8, .8]) for (const b of [-.8, .8]) q.at(a, 0, b, t => t.box(.2, 3.4, .2, TILE.royal, { c: .03, sit: true }));
    q.at(0, 3.3, 0, t => t.box(2, .22, 2, TILE.pink, { c: .04 })); for (const a of [-.9, .9]) q.at(a, 3.95, 0, t => t.box(.1, 1.1, 1.9, '#fbd34a', { c: .02 }));
    for (let i = 0; i < 4; i++) { const y0 = 3.3 - i * .82, y1 = y0 - .82, z0 = 1 + i * 1.05, z1 = z0 + 1.05; q.face([[-.75, y0, z0], [.75, y0, z0], [.75, y1, z1], [-.75, y1, z1]], TILE.coral, [0, -9, z0]); for (const a of [-1, 1]) q.face([[a * .75, y0 + .4, z0], [a * .75, y0 - .1, z0], [a * .75, y1 - .1, z1], [a * .75, y1 + .4, z1]], TILE.white); for (const a of [-1, 1]) q.face([[a * .74, y1 + .4, z1], [a * .74, y1 - .1, z1], [a * .74, y0 - .1, z0], [a * .74, y0 + .4, z0]], TILE.white); }
    for (let i = 0; i < 6; i++) q.at(0, .45 + i * .5, -1.25 - (5 - i) * .16, t => t.box(1.5, .1, .16, TILE.royal, { c: .02 }));
    for (const a of [-.72, .72]) q.tube([[a, 0, -2.2], [a, 3.9, -1.05]], .07, 5, TILE.royal, { up: [1, 0, 0] });
  }, { ry });
}
export function swings(g, x, z, ry) {
  g.at(x, 0, z, q => {
    for (const a of [-2.7, 2.7]) for (const b of [-1, 1]) q.tube([[a, 0, b * 1.3], [a * .94, 4, 0]], .12, 6, TILE.coral, { up: [1, 0, 0] });
    q.tube([[-2.65, 4, 0], [2.65, 4, 0]], .13, 6, TILE.royal, { up: [0, 1, 0] });
    for (const a of [-1.2, 1.2]) { const k = a > 0 ? .7 : -.35; for (const b of [-.42, .42]) q.tube([[a + b, 4, 0], [a + b, 1.1, k]], .035, 4, TILE.ink, { up: [1, 0, 0], cap: false }); q.at(a, 1.05, k, t => t.box(1.05, .12, .45, '#fbd34a', { c: .03 }), { rx: k * -.3 }); }
  }, { ry });
}
export function bench(g, x, z, ry, y = 0) { g.at(x, y, z, q => { for (const a of [-1, 1]) q.at(a, 0, 0, t => t.box(.18, .75, .7, TILE.ink, { c: .03, sit: true })); q.at(0, .8, 0, t => t.box(2.6, .14, .8, TILE.lavender, { c: .03 })); q.at(0, 1.35, -.4, t => t.box(2.6, .6, .12, TILE.lavender, { c: .03 }), { rx: -.15 }); }, { ry }); }
export function post(g, x, y, z, h, col = TILE.ink) { g.at(x, y, z, q => q.lathe([[.1, 0], [.08, h]], 6, col)); }
export function tanker(g, x, z, ry) {
  // the water tanker every society waits for
  g.at(x, 0, z, q => {
    q.at(0, 1.0, 0, t => t.box(2.6, .4, 7.4, TILE.ink, { c: .05 }));
    q.tube([[0, 2.45, -3.6], [0, 2.45, -3.45], [0, 2.45, 1.35], [0, 2.45, 1.5]], [[1.1, 1.05], [1.4, 1.3], [1.4, 1.3], [1.1, 1.05]], 10, (i, j) => j > 2 && j < 7 ? TILE.royal : TILE.white, { up: [0, 1, 0] });
    q.at(0, 1.1, 2.8, t => t.box(2.6, 2.5, 2.0, TILE.coral, { c: .2, sit: true })); q.at(0, 2.65, 3.75, t => t.box(2.2, .95, .15, '#3a4a5a', { c: .03 })); for (const s of [-1, 1]) { q.at(s * 1.28, 2.65, 2.9, t => t.box(.1, .85, 1.1, '#3a4a5a', { c: .03 })); q.at(s * .9, 1.55, 3.82, t => t.box(.45, .35, .1, '#fbd98a', { c: .03 })); }
    for (const s of [-1, 1]) for (const zz of [-2.6, -1.3, 2.7]) q.at(s * 1.2, .55, zz, t => t.wheel(.58, .42, 10, TILE.ink, TILE.white));
    q.tube([[1.2, 1.4, -3.5], [1.7, .7, -3.9], [2.3, .1, -3.6], [3.2, .06, -3.0]], .11, 6, TILE.pink, { up: [1, 0, 0] });
  }, { ry });
}
export function scooter(g, x, z, ry, col = TILE.sky, y = .26) {
  g.at(x, y, z, q => {
    for (const zz of [-.75, .8]) q.at(0, .32, zz, t => t.wheel(.32, .18, 9, TILE.ink, TILE.white));
    q.at(0, .55, 0, t => t.box(.45, .16, 1.1, col, { c: .04 })); q.at(0, .85, -.6, t => t.box(.55, .7, 1.0, col, { c: .16 })); q.at(0, 1.28, -.5, t => t.box(.5, .16, 1.15, TILE.ink, { c: .06 }));
    q.at(0, 1.0, .72, t => t.box(.62, 1.05, .16, col, { c: .06 }), { rx: -.18 }); q.at(0, 1.62, .55, t => t.box(.34, .3, .3, col, { c: .08 })); q.at(0, 1.6, .5, t => t.box(1.0, .08, .08, TILE.ink, { c: .02 })); q.at(0, 1.62, .72, t => t.box(.2, .2, .05, '#fbd98a', { c: .02 }));
  }, { ry, rz: .1 });
}
