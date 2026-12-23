// The visitor parking: one closed square, a cow in the middle, other people's cars round the edge.
// Everything stands exactly where sim/arena.js says it does.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, rng } from './geo.js';
import { HALF, CORNER, PILLARS, PILLAR, CARS, RAMPS, RAMP, PUDDLES, LITTER } from '../sim/arena.js';
import { tower, tree, ashoka, palm, hooman, cow, sign, scooter, tanker } from './scenery.js';
import { withFade } from './heads.js';
import { TILE as T } from './look.js';

const TAR = '#818181', WORN = '#d3d0c8', WALL = 1.05, THICK = .6, M = HALF - CORNER;
// whose cars. null has been under a cover since 2019, and the yellow one is a taxi
export const PAINT = [T.white, T.lavender, null, T.pink, T.sky, T.coral, '#fbd34a', T.teal];
export const SEAT = { y: WALL, out: .3 };                                  // where a pet without a kart waits
const UP = [0, -60, 0];

// the parking square, `o` metres outside its wall: [x, z, way out]
export function edge(o, fine = 1) {
  const m = M, r = CORNER + o, p = [];
  for (let q = 0; q < 4; q++) {
    const a0 = q * Math.PI / 2, cx = [1, -1, -1, 1][q] * m, cz = [1, 1, -1, -1][q] * m, n = 13 * fine, s = 29 * fine;
    for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const a = a0 + Math.PI / 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, dx = -Math.sin(a) * 2 * m, dz = Math.cos(a) * 2 * m;
    for (let i = 0; i < s; i++) p.push([x + dx * i / s, z + dz * i / s, Math.cos(a), Math.sin(a)]);
  }
  return p;
}
// words painted on the ground
function paint(text, w, h, { col = WORN, size = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'), R = rng(text.length * 7 + 3);
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = c.height * .92 * size; x.font = `${f}px "Archivo Black"`; const m = x.measureText(text).width; if (m > 990) x.font = `${f * 990 / m}px "Archivo Black"`;
  x.fillText(text, 512, c.height * .54); x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) { x.globalAlpha = .25 + R() * .5; x.beginPath(); x.ellipse(R() * 1024, R() * c.height, 3 + R() * 26, 1 + R() * 5, R() * 3, 0, 7); x.fill(); }                 // tyres have been over it
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, h); geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mesh.renderOrder = 1; return mesh;
}

/* ---------- things that move, so each is its own mesh ---------- */
// one parked car, nose along +z. `roof` = the corners that give way when somebody lands on it
function parked(g, i) {
  const top = PAINT[i], col = i === 6 ? '#33363f' : top, glass = '#59606f';
  g.ao(0, 1.3, .8, () => {
    if (!col) {                                                            // nobody has seen this one without its cover since 2019
      g.at(0, .14, 0, q => q.box(2.6, .95, 5.5, '#a7adba', { c: .2, sit: true, tx: .95, tz: .97 })); g.at(0, 1.0, -.25, q => q.box(2.3, .95, 3.4, '#a7adba', { c: .24, sit: true, tx: .8, tz: .74, top: '#b9bfcc' }));
      for (const z of [-1.8, -.1, 1.6]) g.at(0, .72, z, q => q.box(2.64, .06, .07, T.slate, { c: .01 })); return;
    }
    g.at(0, .4, 0, q => q.box(2.5, .82, 5.5, col, { c: .2, sit: true, tx: .96, tz: .98 }));
    g.at(0, 1.12, -.25, q => q.box(2.3, .92, 3.2, glass, { c: .15, sit: true, tx: .8, tz: .68, top }));
    for (const s of [-1, 1]) for (const z of [-.95, .5]) g.at(s * 1.02, 1.55, z, q => q.box(.09, .8, .13, col, { c: .02 }), { rz: s * .22 });
  });
  if (!col) return;
  for (const s of [-1, 1]) for (const z of [-1.75, 1.75]) g.at(s * 1.08, .46, z, q => q.wheel(.46, .36, 10, T.ink, '#b9bfcc'));
  for (const s of [-1, 1]) { g.at(s * .82, .86, 2.72, q => q.box(.5, .24, .1, T.cream, { c: .03 })); g.at(s * .84, .9, -2.73, q => q.box(.42, .28, .08, '#b4402f', { c: .02 })); }
  for (const z of [2.76, -2.76]) g.at(0, .62, z, q => q.box(1.1, .22, .06, T.white, { c: 0 }));
  g.at(0, .42, 2.7, q => q.box(2.2, .2, .2, '#4b4f60', { c: .04 })); g.at(0, .42, -2.7, q => q.box(2.2, .2, .2, '#4b4f60', { c: .04 }));
}
const LITTERED = {
  // the chair every function, funeral and security cabin has
  chair(g) {
    const C = '#b4402f', D = '#93321f';
    g.at(0, .78, 0, q => q.box(.98, .1, .94, C, { c: .03 }));
    for (const x of [-1, 1]) { for (const z of [-1, 1]) g.tube([[x * .52, 0, z * .5], [x * .42, .78, z * .38]], [.05, .08], 4, D, { up: [0, 0, 1] }); g.at(x * .52, 1.16, -.02, q => q.box(.1, .07, .9, C, { c: .02 })); g.at(x * .52, .97, .36, q => q.box(.08, .36, .09, D, { c: .01 })); }
    for (let i = 0; i < 4; i++) g.at(-.36 + i * .24, 1.32, -.5, q => q.box(.13, 1.0, .06, C, { c: .01 }), { rx: -.14 });
    g.at(0, 1.82, -.58, q => q.box(1.0, .2, .08, C, { c: .03 }), { rx: -.14 });
  },
  parcel(g) { g.at(0, .02, 0, q => q.box(1.02, .84, .86, '#d3a56a', { c: .02, sit: true, top: '#dfb47c' })); g.at(0, .45, 0, q => q.box(.2, .87, .88, T.cream, { c: 0 })); g.at(-.3, .5, .435, q => q.box(.3, .34, .012, T.white, { c: 0 })); g.at(-.3, .56, .443, q => q.box(.2, .04, .008, T.ink, { c: 0 })); g.at(-.3, .47, .443, q => q.box(.14, .04, .008, T.ink, { c: 0 })); },
  plant(g) { g.lathe([[.3, 0], [.4, .56], [.47, .58], [.47, .74], [.38, .74]], 8, T.stripe, { colTop: T.brown }); const R = rng(4); for (let i = 0; i < 8; i++) g.at(0, .72, 0, q => q.face([[0, 0, 0], [.2, .7, .14], [0, 1.35 + R() * .3, .5], [-.2, .7, .14]], ['#2f6a40', '#4c7a4c', '#5a8656', '#4c7a4c'], [0, .6, -1]), { ry: i / 8 * 6.28, rx: R() * .25 }); for (let i = 0; i < 8; i++) g.at(0, .72, 0, q => q.face([[0, 0, 0], [.2, .7, .14], [0, 1.4, .5], [-.2, .7, .14]], '#2f6a40', [0, .6, 3]), { ry: i / 8 * 6.28 + .2, rx: .1 }); },
  board(g) {
    g.at(0, 0, 0, q => q.box(.8, .16, .7, T.slate, { c: .04, sit: true })); g.at(0, .16, 0, q => q.box(.09, 1.0, .09, T.ink, { c: 0, sit: true }));
    g.at(0, 1.55, 0, q => { q.tube([[0, 0, -.04], [0, 0, .04]], .56, 14, T.white, { up: [0, 1, 0] }); for (const s of [-1, 1]) { q.tube([[0, 0, s * .045], [0, 0, s * .055]], .52, 14, '#b4402f', { up: [0, 1, 0] }); q.tube([[0, 0, s * .056], [0, 0, s * .066]], .39, 14, T.royal, { up: [0, 1, 0] }); q.at(0, 0, s * .072, t => t.box(.84, .12, .012, '#b4402f', { c: 0 }), { rz: s * .78 }); } });
  },
  tyre(g) { g.tube([[0, 0, 0], [0, .05, 0], [0, .34, 0], [0, .39, 0]], [.5, .58, .58, .5], 12, T.ink, { cap: false }); g.tube([[0, .39, 0], [0, .3, 0]], [.5, .27], 12, '#3d404c', { cap: false }); g.at(0, .3, 0, q => q.lathe([[.28, 0], [.28, .01]], 10, '#17181c')); },
  bucket(g) { g.tube([[0, 0, 0], [0, .62, 0]], [.24, .34], 10, T.royal, { cap: false }); g.tube([[0, .62, 0], [0, .56, 0]], [.34, .3], 10, '#0641b4', { cap: false }); g.at(0, .52, 0, q => q.lathe([[.3, 0], [.3, .01]], 10, T.sky)); g.tube([[-.34, .6, 0], [-.2, .92, 0], [.2, .92, 0], [.34, .6, 0]], .022, 4, T.slate, { up: [0, 0, 1], cap: false }); },
};
// what is under each thing: so it falls over instead of sinking
export const MIDDLE = { chair: .55, parcel: .43, plant: .42, board: .5, tyre: .2, bucket: .32 };

export async function buildArena(mats, logo, breathe = async () => {}) {
  const root = new THREE.Group(), add = (m) => { m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m); return m; };
  const tar = mats.noiseTexture(128, 23, 232, 255, false); tar.repeat.set(.9, .9);
  const floorMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: tar });

  /* ground */
  const gr = new Geo(), E = edge(0), n = E.length, R = rng(31);
  for (let i = 0; i < n; i++) { const a = E[i], b = E[(i + 1) % n], q = (p, k) => [p[0] * k, 0, p[1] * k]; gr.face([[0, 0, 0], q(a, .5), q(b, .5)], TAR, UP); gr.face([q(a, .5), q(a, .93), q(b, .93), q(b, .5)], TAR, UP); gr.face([q(a, .93), q(a, 1.02), q(b, 1.02), q(b, .93)], ['#7c7b7a', '#6f6e6d', '#6f6e6d', '#7c7b7a'], UP); }
  add(gr.mesh(floorMat, { cast: false }));

  // what stands round the edge comes in eight slices, so the ones behind you cost nothing
  const g = new Geo(), slices = Array.from({ length: 8 }, () => new Geo()), by = (x, z) => slices[Math.floor((Math.atan2(x, z) / 6.28319 + 1) * 8) % 8];
  const strip = (o0, o1, y0, y1, col) => { const A = edge(o0), B = edge(o1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.face([[A[i][0], y0, A[i][1]], [B[i][0], y1, B[i][1]], [B[j][0], y1, B[j][1]], [A[j][0], y0, A[j][1]]], typeof col === 'function' ? col(i) : col, y0 === y1 ? UP : [E[i][0] * (o1 > o0 ? 3 : 0), y0, E[i][1] * (o1 > o0 ? 3 : 0)]); } };
  const face = (o, y0, y1, col, inward) => { const A = edge(o); for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = inward ? 3 : 0; g.face([[A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [A[j][0], y1, A[j][1]], [A[i][0], y1, A[i][1]]], typeof col === 'function' ? col(i) : col, [A[i][0] * k, y0, A[i][1] * k]); } };
  // the wall: society black and white below, plain above
  face(0, 0, .5, (i) => i % 2 ? T.white : T.ink, true); face(.06, .5, WALL, '#ecd9b6', true); strip(.06, THICK, WALL, WALL, T.white); face(THICK, 0, WALL, '#d5c09a', false);
  // hedge, pavement, kerb, grass
  { const A = edge(1.35, 1); for (let i = 0; i < n; i++) { const p = A[i], q = A[(i + 1) % n], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]); by(x, z).at(x, 0, z, t => t.box(l * 1.04, 1.2 + R() * .3, 1.2, i % 2 ? '#4c7a4c' : '#5a8656', { c: .16, sit: true, tx: .98, tz: .82 }), { ry: Math.atan2(p[2] + q[2], p[3] + q[3]) }); } }
  strip(THICK - .04, 2, .03, .03, '#75694f');                      // the flower bed the hedge stands in
  strip(1.9, 7.4, .12, .12, (i) => i % 2 ? '#ecd9b6' : '#e6d1ab'); face(7.4, -.1, .12, T.white, false); strip(7.4, 26, -.02, -.02, '#7f9468'); strip(26, 120, -.04, -.04, '#879b70');

  // the bays: painted once, in a hurry
  const line = (x0, z0, x1, z1, w = .075, col = WORN) => { const l = Math.hypot(x1 - x0, z1 - z0), ux = (z1 - z0) / l * w, uz = -(x1 - x0) / l * w; g.face([[x0 + ux, .014, z0 + uz], [x1 + ux, .014, z1 + uz], [x1 - ux, .014, z1 - uz], [x0 - ux, .014, z0 - uz]], col, UP); };
  for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], P = (u, v) => [u * c - v * s, u * s + v * c]; for (let i = -7; i <= 7; i++) { const v = i * 3.7, a = P(HALF - 6.6, v), b = P(HALF - .5, v); if (i % 4 !== 3) line(...a, ...b); else { const m = P(HALF - 3.4, v); line(...a, ...m); } } line(...P(HALF - 6.6, -25.9), ...P(HALF - 6.6, 25.9), .06); }
  // which way to go round. nobody has ever gone round that way
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.2832, b = a + .085, r = 25.2; if (i % 11 > 1 && i % 11 < 10) line(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r, .11); }
  const arrow = (x, z, h) => g.at(x, .014, z, q => { q.face([[-.2, 0, -1.7], [.2, 0, -1.7], [.2, 0, .5], [-.2, 0, .5]], WORN, UP); q.face([[-.72, 0, .4], [.72, 0, .4], [0, 0, 1.9]], WORN, UP); }, { ry: h });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .393, r = 33.6; arrow(Math.cos(a) * r, Math.sin(a) * r, -a); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; arrow(Math.cos(a) * 14.6, Math.sin(a) * 14.6, -a); }
  // one bay in the middle, with one permanent tenant
  for (const s of [-1, 1]) { line(s * 2.9, -4.2, s * 2.9, 4.2, .09); line(-2.9, s * 4.2, 2.9, s * 4.2, .09); }
  // oil, patches
  for (let i = 0; i < 30; i++) { const a = R() * 6.28, d = 6 + R() * 36, x = Math.cos(a) * d, z = Math.sin(a) * d, r = .5 + R() * 1.3; g.at(x, .008, z, q => { const pts = Array.from({ length: 8 }, (_, k) => { const b = k / 8 * 6.28, rr = r * (.7 + R() * .5); return [Math.cos(b) * rr, 0, Math.sin(b) * rr * .8]; }); q.face(pts, i % 3 ? '#777675' : '#6b6a6b', [0, -9, 0]); }); }

  // four painted posts with a lamp on top. Low, so they never come between you and a face
  for (const [x, z] of PILLARS) {
    g.at(x, 0, z, q => { for (let i = 0; i < 4; i++) q.tube([[0, i * .5, 0], [0, (i + 1) * .5, 0]], [PILLAR * (1 - i * .02), PILLAR * (1 - (i + 1) * .02)], 12, i % 2 ? T.white : T.ink, { cap: i === 3 }); q.lathe([[.12, 1.98], [.1, 2.3]], 6, '#4b4f60'); q.lathe([[.34, 2.28], [.4, 2.36], [.4, 2.62], [.2, 2.78]], 10, (i) => i === 1 ? T.cream : '#4b4f60'); }, { ry: Math.atan2(x, z) });
  }
  // the ramps: a door on some bricks
  for (const r of RAMPS) g.at(r.x, 0, r.z, q => {
    const w = RAMP.w, l = RAMP.l, h = RAMP.top, P = (x, z, d = 0) => [x, (z + l) / (2 * l) * h - d, z];
    q.face([P(-w, -l), P(w, -l), P(w, l), P(-w, l)], T.tan, [0, -20, 0]); for (const s of [-1, 1]) q.face([P(s * w, -l), P(s * w, l), [s * w, 0, l], [s * w, 0, -l]], '#b97a30', [0, 0, 0]);
    q.face([P(-w, l), P(w, l), [w, 0, l], [-w, 0, l]], T.stripe, [0, 0, 0]);
    for (let i = 0; i < 3; i++) for (let j = -2; j <= 2; j++) q.at(j * .92 + (i % 2) * .3, .22 + i * .4, l + .04, t => t.box(.84, .32, .1, i % 2 ? '#c0552a' : '#a8451f', { c: .02 }));
    for (const z of [-1.9, -.4, 1.1]) for (const s of [-1, 1]) q.face([P(s * .1, z + .75, -.02), P(s * 1.5, z, -.02), P(s * 1.5, z + .55, -.02), P(s * .1, z + 1.3, -.02)], T.white, [0, -20, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -l + i * l / 3, b = a + l / 3; q.face([P(s * w, a, -.018), P(s * (w - .28), a, -.018), P(s * (w - .28), b, -.018), P(s * w, b, -.018)], i % 2 ? T.white : T.ink, [0, -20, 0]); }
  }, { ry: r.h });
  // somebody has been washing a car, and has gone for tea
  for (const p of PUDDLES) {
    g.at(p.x, .018, p.z, q => { const pts = Array.from({ length: 18 }, (_, k) => { const b = k / 18 * 6.283, r = p.r * (1 + .07 * Math.sin(b * 3 + 1) + .05 * Math.sin(b * 5)); return [Math.cos(b) * r, 0, Math.sin(b) * r]; }); q.face(pts, '#8fcdf2', [0, -9, 0]); q.at(.3, .006, .2, t => t.face(pts.map(a => [a[0] * .74, 0, a[2] * .7]), '#a9daf6', [0, -9, 0])); });
    for (let i = 0; i < 15; i++) { const b = R() * 6.283, d = p.r * (.15 + .8 * R()), s = .12 + R() * .24; g.at(p.x + Math.cos(b) * d, .02, p.z + Math.sin(b) * d, q => q.blob(s, s * .55, s, T.white, { d: 1, jit: .08, seed: i })); }
  }

  /* who is watching: hoomans with leashes and nobody on them */
  const tops = [T.ink, T.white, T.teal, T.pink, T.lavender, '#fbd34a'], legs = ['#4b4f60', T.royal, '#8e95a8', T.ink, T.brown], O = edge(5), Q = edge(12), Z = edge(17);
  for (let k = 0; k < 28; k++) { const i = Math.round((k + .3) * n / 28 + (R() - .5) * 2.4) % n, [x, z, nx, nz] = O[i]; hooman(by(x, z), x, .12, z, Math.atan2(-nx, -nz) + (R() - .5) * .7, { top: tops[k % 6], pants: legs[(k * 2) % 5], bun: k % 2 === 1, hair: k % 3 ? T.ink : T.brown, arm: k % 2 ? -1 : 1, seed: k }); }
  for (let k = 0; k < 34; k++) { const i = Math.round((k + .5) * n / 34) % n, [x, z] = (k % 2 ? Q : Z)[i]; const s = by(x, z); if (k % 3 === 0) palm(s, x, z, { h: 9 + R() * 2, seed: k + 3 }); else if (k % 3 === 1) tree(s, x, z, { h: 6.5 + R() * 2, r: 2.4 + R() * .6, seed: k + 9 }); else ashoka(s, x, z, { h: 10 + R() * 3, seed: k + 5 }); }
  for (const [k, col] of [[.08, T.sky], [.34, T.pink], [.59, T.lavender], [.84, T.coral]]) { const [x, z, nx, nz] = edge(8.6)[Math.round(k * n)]; scooter(by(x, z), x, z, Math.atan2(nx, nz) + 1.3, col, 0); }
  { const [x, z, nx, nz] = edge(11)[Math.round(.464 * n)]; tanker(by(x, z), x, z, Math.atan2(nx, nz) + Math.PI / 2); }
  add(g.mesh(mats.world)); for (const q of slices) add(q.mesh(mats.world)); await breathe();

  // towers, one each, so the ones behind you cost nothing
  const D = HALF + 33; let seed = 3;
  for (const [x, z, ry, w, d, f, s] of [[-21, D, Math.PI, 30, 14, 9, 0], [24, D + 3, Math.PI, 28, 15, 12, 1], [D, 26, -Math.PI / 2, 30, 14, 10, 3], [D + 4, -19, -Math.PI / 2, 30, 15, 8, 2], [26, -D, 0, 30, 14, 12, 0], [-18, -D - 3, 0, 30, 15, 9, 3], [-D, -24, Math.PI / 2, 30, 14, 11, 1], [-D - 3, 20, Math.PI / 2, 28, 15, 8, 2], [64, 65, -2.356, 26, 14, 7, 1], [-66, -64, .785, 26, 14, 8, 0], [66, -66, -.785, 24, 14, 10, 2], [-65, 66, 2.356, 24, 14, 9, 3]]) { const t = new Geo(); tower(t, { x, z, ry, w, d, floors: f, seed: seed += 4, sheet: s, sides: 'ZXx' }); add(t.mesh(mats.world, { receive: false, cast: false })); await breathe(); }

  // words: on the ground where they are worn, on the wall where they are ignored
  const lay = (m, x, z, ry, y = .02) => { m.position.set(x, y, z); m.rotation.set(0, ry, 0); m.updateMatrix(); return add(m); };
  const V = paint('VISITORS ONLY', 17, 2.4); lay(V, 0, HALF - 9, Math.PI); { const m = V.clone(); lay(m, 0, 9 - HALF, 0); }
  const C = paint('COW', 2.9, 1.05); lay(C, 0, 3.35, Math.PI); { const m = C.clone(); lay(m, 0, -3.35, 0); }
  { const b = new Geo(), X = HALF + 1.5; for (const s of [-1, 1]) for (const k of [-1, 1]) { b.at(s * X, 0, k * 4.1, q => q.box(.2, 3.0, .2, T.ink, { c: .02, sit: true })); b.at(k * 4.6, 0, s * X, q => q.box(.2, 3.0, .2, T.ink, { c: .02, sit: true })); } add(b.mesh(mats.world)); }
  for (const s of [-1, 1]) {
    lay(sign(['VISITOR PARKING'], { w: 10.4, h: 1.5 }), 0, s * (HALF + 1.36), s > 0 ? Math.PI : 0, 2.35);
    const w = 9.2, board = new THREE.Mesh(new THREE.PlaneGeometry(w + .9, w * 314 / 1527 + .55), new THREE.MeshBasicMaterial({ color: T.white })); lay(board, s * (HALF + 1.36), 0, -s * Math.PI / 2, 2.45);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 314 / 1527), new THREE.MeshBasicMaterial({ map: logo, transparent: true })); lay(mark, s * (HALF + 1.33), 0, -s * Math.PI / 2, 2.45);
  }

  /* the white line, and everywhere you are not allowed to stand */
  const words = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '132px "Archivo Black"'; x.fillText('NO PARKING', 512, 88); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; })();
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF, 2 * HALF).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { r: { value: 60 }, t: { value: 0 }, words: { value: words }, hot: { value: 0 } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float r, t, hot; uniform sampler2D words; varying vec2 p;
      void main(){ float d = length(p) - r; if (d < -.3) discard; float m = ${M.toFixed(1)}, e = length(max(abs(p) - m, 0.)); if (e > ${(CORNER - .05).toFixed(2)}) discard;
        vec3 paper = vec3(.93, .90, .84); float edge = max(fwidth(d), .01);
        if (d < .3) { gl_FragColor = vec4(paper, .95 * smoothstep(-.3, -.3 + edge, d)); return; }
        float w = fract((p.x + p.y) / 2.6 + t * .12), aw = fwidth((p.x + p.y) / 2.6), s = smoothstep(.5 - aw, .5 + aw, w) * smoothstep(1., 1. - aw, w);
        float a = atan(p.x, p.y), k = floor(a / .7853982 + .5), u = (a - k * .7853982) * r, v = d - .95;
        float txt = texture2D(words, vec2(.5 - u / 6.4, v)).a * step(9., r) * step(abs(u), 3.2) * step(0., v) * step(v, 1.);
        gl_FragColor = vec4(mix(vec3(.12, .11, .14), paper, txt), max(.2 + .16 * s + hot * .14, txt * .95)); }` }));
  zone.position.y = .03; zone.renderOrder = 1; zone.visible = false; root.add(zone);

  /* the cow */
  const cg = new Geo(); cow(cg, 0, 0, 0); const cowFade = { value: 1 }, cowMesh = cg.mesh(withFade(mats.world.clone(), cowFade)); root.add(cowMesh);

  /* parked cars, and the lamps that come on when you hit one */
  const cars = CARS.map((c, i) => {
    const b = new Geo(); parked(b, i); const mesh = b.mesh(mats.toy, { cast: false }), l = new Geo(); for (const x of [-1, 1]) for (const z of [-1, 1]) l.at(x * 1.16, .86, z * 2.66, q => q.box(.2, .26, .24, T.ginger, { c: .02 }));
    const lamps = l.mesh(mats.glow, { cast: false, receive: false }); lamps.visible = false; mesh.add(lamps); root.add(mesh); return { mesh, lamps, fresh: mesh.geometry.attributes.position.array.slice(), rock: 0, hit: 0 };
  });
  /* everything standing about, one draw for each kind */
  const kinds = {}; for (const k of Object.keys(LITTERED)) { const b = new Geo(); b.at(0, -MIDDLE[k], 0, () => LITTERED[k](b)); const m = new THREE.InstancedMesh(b.build(), mats.toy, LITTER.filter(l => l[0] === k).length); m.frustumCulled = false; m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(m); kinds[k] = m; }
  root.visible = false;
  return { root, zone, cow: cowMesh, cowFade, cars, kinds };
}
