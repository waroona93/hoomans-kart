// A racer = something the pet has taken over + a simple low-poly body in the
// same coat + the flat wooden head. Forward is +z, wheels stand on y = 0.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, mix } from './geo.js';
import { buildHead, withFade } from './heads.js';
import { LOOK, TILE as T } from './look.js';

const INK = '#2b2a2c', RUBBER = '#2f2e30', STEEL = '#c3c7ca', CREAM = '#f3e8d6';

/* ---------- bodies ---------- */
const paw = (g, x, y, z, col, o = {}) => g.at(x, y, z, q => {
  q.box(.27, .2, .36, col, { c: .06 });
  for (const k of [-.065, 0, .065]) q.at(k, .005, .176, t => t.box(.018, .13, .02, o.claw || LOOK.claws, { c: 0 }));   // the three scratched toes every painting has
}, o);

function indieBody(g, sat = false) {
  const C = '#dfb573', D = '#c9985a', W = CREAM, n = 8;
  g.ao(.55, 1.5, .62, () => {
    g.tube([[0, .5, -.42], [0, .85, -.36], [0, 1.2, -.18], [0, 1.55, .0], [0, 1.95, .08]], [[.5, .48], [.56, .54], [.5, .46], [.4, .36], [.26, .24]], n,
      (i, j) => (j === n - 1 || ((j === 0 || j === n - 2) && i < 3)) ? W : (i === 0 || j === 3 || j === 4 ? D : C));
  });
  // front paws up on the rim of the crate
  for (const s of [-1, 1]) {
    if (sat) { g.tube([[s * .22, 1.42, .12], [s * .24, 1.0, .34], [s * .24, .62, .42]], [.17, .145, .125], 6, C); paw(g, s * .24, .6, .5, W); continue; }
    g.tube([[s * .36, 1.42, .02], [s * .47, 1.34, .46], [s * .47, 1.27, .86]], [.17, .145, .125], 6, C);
    paw(g, s * .47, 1.29, 1.02, W, { rx: .18 });
  }
  // the curl every indie has: up off the rump, over, and back in on itself
  const curl = [], rad = [];
  for (let i = 0; i <= 11; i++) { const t = i / 11, a = -2.0 + t * 5.2, r = .36 - t * .17; curl.push([-.17 - Math.cos(a) * r, 1.4 + Math.sin(a) * r, -.84 + t * .06]); rad.push(.075 + .085 * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI)); }
  g.tube([[-.02, .95, -.6], ...curl], [.12, ...rad], 7, (i) => i > 5 ? W : '#e6bf80', { up: [0, 0, 1] });
}

function gingerBody(g) {
  const C = '#e08c3e', D = '#b8601f', W = '#f6e6cf', n = 8;
  g.ao(.75, 1.5, .7, () => {
    g.tube([[0, .86, -.16], [0, 1.02, -.15], [0, 1.17, -.12], [0, 1.31, -.07], [0, 1.45, -.02], [0, 1.6, .02], [0, 1.95, .06]],
      [[.47, .44], [.53, .48], [.52, .46], [.48, .42], [.43, .38], [.37, .33], [.24, .22]], n,
      (i, j) => (j === n - 1 || ((j === 0 || j === n - 2) && i > 1 && i < 5)) ? W : (i % 2 ? D : C));
    for (const s of [-1, 1]) g.at(s * .4, 1.02, .06, q => q.blob(.24, .25, .36, C, { d: 1, jit: .04, seed: 3 }));
  });
  for (const s of [-1, 1]) {
    g.tube([[s * .19, 1.5, .2], [s * .2, 1.2, .4], [s * .2, .98, .47]], [.15, .125, .12], 6, C);
    paw(g, s * .2, .96, .56, W);
  }
  // tail out of the gap under the backrest
  g.tube([[.3, .98, -.45], [.42, .86, -.82], [.6, .62, -.98], [.86, .52, -1.0], [1.08, .66, -.98], [1.14, .92, -.96], [1.06, 1.1, -.94]], [.1, .11, .115, .12, .12, .115, .06], 6, (i) => i % 2 ? D : C, { up: [0, 0, 1] });
}

function dachshundBody(g) {
  const C = '#c67238', D = '#a4562a', S = '#a4562b', U = '#d98f55', n = 8;
  g.ao(.55, 1.35, .62, () => {
    g.tube([[0, 1.18, -1.74], [0, 1.16, -1.55], [0, 1.13, -1.15], [0, 1.05, -.4], [0, 1.05, .4], [0, 1.14, 1.0], [0, 1.24, 1.42], [0, 1.3, 1.66]],
      [[.2, .2], [.42, .4], [.47, .44], [.44, .41], [.44, .41], [.48, .46], [.42, .44], [.22, .26]], n,
      (i, j) => (j === n - 1) ? S : (j === n / 2 - 1 ? U : C), { up: [0, 1, 0] });
    for (const z of [-1.3, 1.12]) for (const s of [-1, 1]) {
      g.tube([[s * .3, 1.02, z], [s * .34, .74, z], [s * .34, .56, z + .02]], [.2, .15, .13], 6, C);
      paw(g, s * .34, .52, z + .08, D, { claw: '#2a2c33' });
    }
  });
  g.tube([[0, 1.24, 1.26], [0, 1.6, 1.42], [0, 2.1, 1.48]], [[.36, .36], [.28, .28], [.22, .22]], n, C);
  g.tube([[0, 1.3, -1.6], [.05, 1.46, -1.86], [.16, 1.6, -2.1], [.3, 1.66, -2.3]], [.13, .1, .075, .03], 6, (i) => i ? S : C, { up: [1, 0, 0] });
}

/* ---------- karts ---------- */
function crate(g, wheels) {
  const B = '#2c68ad', L = '#3a7ac2', S = '#1b4275', w = 1.8, d = 2.2, y0 = .36, h = .86;
  g.ao(.2, 1.0, .72, () => {
    const side = (len, slot) => {                      // one wall, facing +z, centred
      g.at(0, y0 + h / 2, -.06, q => q.box(len - .2, h - .1, .04, S, { c: 0 }));
      g.at(0, y0 + .1, 0, q => q.box(len - .1, .2, .12, B, { c: .025 }));
      g.at(0, y0 + h * .53, 0, q => q.box(len - .1, .09, .11, B, { c: .02 }));
      const k = Math.round(len / .36);
      for (let i = 1; i < k; i++) {
        const x = -len / 2 + len * i / k, mid = slot && Math.abs(x) < .42;
        if (mid) g.at(x, y0 + h * .34, 0, q => q.box(.085, h * .32, .11, B, { c: .02 }));
        else g.at(x, y0 + h * .5, 0, q => q.box(.085, h * .84, .11, B, { c: .02 }));
      }
      if (slot) for (const s of [-1, 1]) g.at(s * .47, y0 + h * .7, 0, q => q.box(.1, h * .36, .12, B, { c: .02 }));
      g.at(0, y0 + h - .08, .01, q => q.box(len + .04, .17, .16, L, { c: .035 }));
    };
    g.at(0, 0, d / 2 - .06, () => side(w, true));
    g.piece(2, () => g.at(0, 0, -d / 2 + .06, () => side(w, true), { ry: Math.PI }));
    g.piece(3, () => g.at(w / 2 - .06, 0, 0, () => side(d, false), { ry: Math.PI / 2 }));
    g.at(-w / 2 + .06, 0, 0, () => side(d, false), { ry: -Math.PI / 2 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * (w / 2 - .09), y0 + h / 2, z * (d / 2 - .09), q => q.box(.23, h + .02, .23, L, { c: .05 }));
    g.at(0, y0 + .05, 0, q => q.box(w - .1, .1, d - .1, S, { c: .02 }));
  });
  // two milk packets that were here first
  const pack = (x, y, z, o) => g.at(x, y, z, q => {
    q.tube([[0, -.33, 0], [0, -.27, 0], [0, -.04, 0], [0, .13, 0], [0, .27, 0], [0, .35, 0]], [[.24, .012], [.25, .05], [.25, .13], [.25, .12], [.25, .035], [.25, .014]], 8, (i) => i === 2 ? '#3f78bb' : i === 3 || i === 1 ? '#f8f6f0' : '#cfd9e2', { twist: Math.PI / 8 });
  }, { s: 1.12, ...o });
  g.piece(1, () => { pack(.56, 1.3, -.74, { ry: .12, rx: .3, rz: -.1 }); pack(.34, 1.3, -.42, { ry: -.2, rx: .25, rz: .14 }); });
  for (const z of [-.72, .74]) g.at(0, .36, z, q => q.box(1.9, .1, .1, '#8d9296', { c: .02 }));
  for (const x of [-1, 1]) for (const z of [-.72, .74]) wheels.push({ x: x * 1.06, y: .38, z, r: .38, w: .3, front: z > 0, col: RUBBER, hub: '#e9e5da' });
}

function chair(g, wheels) {
  const F = '#46484d', M = '#5a5d63', K = '#2d2e31', S = '#b9bdc0';
  // five-star base on castors
  g.lathe([[.15, .3], [.17, .36], [.13, .46], [.085, .5], [.085, .72], [.13, .74]], 8, S);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
    g.at(0, 0, 0, q => q.tube([[0, .4, 0], [0, .37, .45], [0, .31, .88]], [[.11, .075], [.09, .06], [.07, .05]], 6, S, { up: [0, 1, 0] }), { ry: Math.PI / 2 - a });
    g.at(x * .9, .27, z * .9, q => q.box(.17, .14, .17, K, { c: .04 }));
    wheels.push({ x: x * .9, y: .16, z: z * .9, r: .16, w: .22, castor: true, col: RUBBER, hub: '#77797c' });
  }
  // seat
  g.at(0, .72, 0, q => q.box(.7, .07, .7, K, { c: .03 }));
  g.at(0, .84, .02, q => q.box(1.34, .2, 1.26, F, { c: .085, top: M }));
  // mesh back
  g.piece(3, () => g.at(0, .86, -.66, q => {
    q.at(0, .06, -.02, t => t.tube([[0, -.1, .3], [0, -.06, .02], [0, .24, 0]], [[.1, .04], [.1, .05], [.1, .05]], 6, K, { up: [1, 0, 0] }));
    q.at(0, .5, 0, t => t.box(1.1, .74, .05, '#74787f', { c: .02 }));
    for (const s of [-1, 1]) q.at(s * .57, .5, .01, t => t.box(.11, .82, .13, K, { c: .035 }));
    q.at(0, .9, .01, t => t.box(1.25, .12, .14, K, { c: .04 })); q.at(0, .1, .01, t => t.box(1.25, .11, .13, K, { c: .035 }));
    for (const y of [.3, .43, .56, .69]) q.at(0, y, -.035, t => t.box(1.05, .035, .025, '#5f636a', { c: 0 }));
    q.at(0, .3, -.05, t => t.box(.84, .15, .06, K, { c: .03 }));
    // the office still thinks this is your chair
    for (const s of [-1, 1]) q.at(s * .1 - .24, .7, -.095, t => t.box(.035, .52, .02, '#7c3b36', { c: 0 }), { rz: s * -.2 });
    q.at(-.24, .36, -.12, t => { t.box(.27, .34, .03, '#f2efe7', { c: .015 }); t.at(-.04, .03, -.018, u => u.box(.11, .13, .01, '#9aa7ad', { c: 0 })); t.at(0, -.1, -.018, u => u.box(.18, .03, .01, '#55524f', { c: 0 })); });
  }, { rx: -.1 }));
  // arms
  for (const s of [-1, 1]) g.piece(s > 0 ? 1 : 2, () => {
    g.at(s * .72, .84, -.12, q => q.box(.09, .1, .24, K, { c: .02 }));
    g.at(s * .75, 1.02, -.12, q => q.box(.08, .4, .16, K, { c: .02 }));
    g.at(s * .75, 1.24, -.02, q => q.box(.2, .1, .72, K, { c: .04 }));
  });
}

function board(g, wheels, z0, under, edge, front) {
  const sec = [[-.78, .2, .28], [-.6, .07, .46], [-.46, 0, .5], [.46, 0, .5], [.6, .07, .46], [.78, .2, .28]], t = .085, y = .36;
  g.at(0, y, z0, q => {
    for (let i = 0; i < sec.length - 1; i++) {
      const [z1, y1, w1] = sec[i], [z2, y2, w2] = sec[i + 1], c = [0, (y1 + y2) / 2 + t / 2, (z1 + z2) / 2];
      q.face([[-w1, y1 + t, z1], [w1, y1 + t, z1], [w2, y2 + t, z2], [-w2, y2 + t, z2]], '#3a393b', c);
      q.face([[-w1, y1, z1], [w1, y1, z1], [w2, y2, z2], [-w2, y2, z2]], i === 1 || i === 3 ? '#efe9db' : under, c);
      for (const s of [-1, 1]) q.face([[s * w1, y1, z1], [s * w1, y1 + t, z1], [s * w2, y2 + t, z2], [s * w2, y2, z2]], edge, c);
    }
    for (const [i, s] of [[0, -1], [5, 1]]) { const [z, yy, w] = sec[i]; q.face([[-w, yy, z], [w, yy, z], [w, yy + t, z], [-w, yy + t, z]], edge, [0, yy, z - s]); }
    for (const z of [-.42, .42]) { q.at(0, -.09, z, u => u.box(.34, .16, .18, STEEL, { c: .03 })); q.at(0, -.16, z, u => u.box(.8, .07, .07, STEEL, { c: .01 })); }
  });
  for (const x of [-1, 1]) for (const z of [-.42, .42]) wheels.push({ x: x * .4, y: .18, z: z0 + z, r: .19, w: .24, front, col: '#e6d9bd', hub: '#a79b83', n: 12, hubR: .4 });
}
function skateboards(g, wheels) {
  board(g, wheels, 1.16, '#33586f', '#d3a56a', true);
  board(g, wheels, -1.26, '#b4483a', '#d3a56a', false);
}

// four more sitters: the same simple body in another coat
function sitter(g, { base, top, C, bib, back, mark, paws = bib || C, w = 1, z = 0, tail = 'up', rim, D = C }) {
  const n = 8, H = top - base, y = (t) => base + H * t;
  g.ao(base, base + H * .7, .7, () => {
    g.tube([[0, y(0), z - .2], [0, y(.2), z - .19], [0, y(.42), z - .13], [0, y(.66), z - .05], [0, y(.84), z + .01], [0, y(1), z + .05]], [[.48 * w, .44 * w], [.55 * w, .49 * w], [.52 * w, .45 * w], [.43 * w, .37 * w], [.36 * w, .32 * w], [.25 * w, .23 * w]], n,
      (i, j) => mark && mark(i, j) ? paws : bib && (j === n - 1 || ((j === 0 || j === n - 2) && i > 0 && i < 5)) ? bib : back && j > 1 && j < n - 3 ? back : i % 2 ? D : C);
    if (!rim) for (const s of [-1, 1]) g.at(s * .41 * w, y(.13), z + .06, q => q.blob(.25, .25, .37, C, { d: 1, jit: .04, seed: 3 }));
  });
  for (const s of [-1, 1]) {
    if (rim) { g.tube([[s * .34 * w, y(.62), z + .02], [s * .46 * w, rim[0] + .12, z + rim[1] * .5], [s * .46 * w, rim[0] + .05, z + rim[1] - .16]], [.17, .145, .125], 6, C); paw(g, s * .46 * w, rim[0] + .07, z + rim[1], paws, { rx: .18 }); }
    else { g.tube([[s * .19, y(.68), z + .2], [s * .2, y(.34), z + .4], [s * .2, base + .12, z + .47]], [.15, .125, .12], 6, C); paw(g, s * .2, base + .1, z + .56, paws, { claw: bib ? undefined : C === '#2a2c34' ? '#8a8d96' : undefined }); }
  }
  if (tail === 'up') g.tube([[.1, base + .12, z - .5], [.18, base + .1, z - .85], [.3, base + .3, z - 1.06], [.42, base + .6, z - 1.04], [.62, base + .84, z - 1.0], [.84, base + .88, z - .98]], [.1, .11, .11, .105, .1, .05], 6, C, { up: [1, 0, 0] });
  if (tail === 'husky') { const p = [], r = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = -1.9 + t * 4.0, q = .42 - t * .1; p.push([.08 - Math.cos(a) * q, base + .62 + Math.sin(a) * q, z - .72 + t * .05]); r.push(.12 + .1 * Math.sin(Math.min(1, t * 1.1 + .1) * Math.PI)); } g.tube(p, r, 7, (i) => i > 4 ? T.white : C, { up: [0, 0, 1] }); }
  if (tail === 'side') g.tube([[.3, base + .3, z - .3], [.7, base + .3, z - .44], [1.04, base + .42, z - .54], [1.28, base + .68, z - .6], [1.36, base + 1.0, z - .6], [1.32, base + 1.24, z - .56]], [.12, .16, .21, .22, .16, .03], 7, C, { up: [0, 0, 1] });
  if (tail === 'saddle') g.tube([[.24, base + .26, z - .34], [.66, base + .2, z - .5], [1.0, base + .26, z - .6], [1.26, base + .5, z - .64], [1.36, base + .8, z - .62], [1.35, base + 1.02, z - .58]], [.12, .17, .21, .2, .14, .03], 7, (i) => i < 3 ? back : C, { up: [0, 0, 1] });
  if (tail === 'brush') g.tube([[0, base + .3, z - .44], [.05, base + .12, z - .82], [.14, base + .06, z - 1.12], [.28, base + .26, z - 1.36], [.4, base + .58, z - 1.46]], [.13, .19, .22, .18, .04], 7, (i) => back && i < 3 ? back : C, { up: [1, 0, 0] });
  if (tail === 'stub') g.tube([[0, base + .35, z - .46], [.02, base + .56, z - .68], [.05, base + .74, z - .74]], [.14, .11, .05], 6, back || C, { up: [1, 0, 0] });
  if (tail === 'pom') { g.tube([[-.2, base + .3, z - .4], [-.44, base + .42, z - .56], [-.6, base + .5, z - .62]], [.1, .07, .07], 6, C, { up: [0, 0, 1] }); g.at(-.72, base + .56, z - .64, q => q.blob(.22, .22, .22, D, { d: 1, jit: .08, seed: 5 })); }
  if (tail === 'whip') g.tube([[.24, base + .3, z - .3], [.62, base + .2, z - .5], [.98, base + .26, z - .66], [1.22, base + .56, z - .74], [1.28, base + .92, z - .74]], [.15, .125, .1, .07, .02], 6, C, { up: [0, 0, 1] });
  if (tail === 'lab') g.tube([[0, base + .34, z - .5], [.12, base + .46, z - .85], [.34, base + .66, z - 1.08], [.56, base + .92, z - 1.16]], [.15, .12, .09, .04], 6, C, { up: [1, 0, 0] });
}
const LAB = '#f7e8a4', RED = '#b8502b', JET = '#2a2c34', PERSIAN = '#f3e7c8';

function bowl(g, wheels) {
  const n = 16, b = ['#8f979c', '#b4bbbf', '#eef1f1', '#cfd5d7', '#9aa2a7', '#7f878c', '#a6adb2', '#e3e8e8', '#c2c9cc', '#8b9398', '#a9b0b5', '#d5dadc', '#aab1b6', '#eef1f1', '#c2c9cc', '#9aa2a7'];
  g.piece(2, () => g.tube([[0, .3, 0], [0, .36, 0], [0, .52, 0], [0, .56, 0]], [1.34, 1.42, 1.42, 1.34], n, T.ink, { cap: false }).tube([[0, .56, 0], [0, .57, 0]], [1.34, 1.22], n, T.ink, { cap: false })); g.tube([[0, .34, 0], [0, .57, 0]], [1.2, 1.34], n, '#59606f');
  g.tube([[0, .56, 0], [0, .72, 0], [0, 1.06, 0], [0, 1.16, 0], [0, 1.24, 0]], [1.36, 1.35, 1.16, 1.2, 1.17], n, (i, j) => b[j], { cap: false });
  g.tube([[0, 1.24, 0], [0, 1.1, 0]], [1.17, 1.04], n, '#7f878c', { cap: false });
  g.at(0, 1.08, 0, q => q.lathe([[1.06, 0], [1.05, .03]], 12, T.brown));
  for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .3 + .74 * Math.sqrt((i + 1) / 35); g.piece(Math.cos(a) > 0 ? 1 : 3, () => g.at(Math.cos(a) * r, 1.13, Math.sin(a) * r, q => q.box(.17, .1, .17, i % 3 ? '#8a4a2c' : '#a4623a', { c: .04 }), { ry: a })); }
  for (const x of [-1, 1]) for (const z of [-.78, .8]) wheels.push({ x: x * 1.28, y: .36, z, r: .36, w: .28, front: z > 0, col: RUBBER, hub: '#e9e5da' });
}
function ac(g, wheels) {
  const W = '#f8f6f0', F = '#8f96a6', K = '#59606f';
  g.at(0, .92, 0, q => q.box(2.3, .98, 1.6, W, { c: .06 }));
  // room side: louvres, two knobs, one light
  g.piece(3, () => { g.at(-.32, .92, .81, q => { q.box(1.42, .74, .05, K, { c: .01 }); for (let i = 0; i < 6; i++) q.at(0, -.3 + i * .12, .04, t => t.box(1.4, .05, .08, W, { c: .01 }), { rx: .5 }); });
  g.at(.8, .92, .82, q => { q.box(.5, .74, .05, '#dfe8f2', { c: .02 }); for (const y of [-.16, .1]) q.at(0, y, .05, t => t.tube([[0, 0, -.03], [0, 0, .05]], [.1, .09], 8, T.ink, { up: [0, 1, 0] })); q.at(.12, .29, .04, t => t.box(.07, .07, .03, T.stripe, { c: 0 })); }); });
  // street side: the fins and the fan you walk under in May
  g.at(0, .92, -.81, q => { q.box(2.0, .76, .04, K, { c: 0 }); g.piece(2, () => { for (let i = 0; i < 13; i++) q.at(-.9 + i * .15, 0, -.03, t => t.box(.055, .76, .04, F, { c: 0 })); }); g.piece(1, () => { q.tube([[0, 0, -.05], [0, 0, -.09]], [.36, .36], 12, W, { up: [0, 1, 0] }); q.tube([[0, 0, -.08], [0, 0, -.12]], [.29, .29], 12, K, { up: [0, 1, 0] }); for (const a of [0, 1.05, 2.1]) q.at(0, 0, -.13, t => t.box(.52, .1, .02, F, { c: 0 }), { rz: a }); }); });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.at(s * 1.16, .72 + i * .14, -.35, q => q.box(.02, .05, .7, F, { c: 0 }));
  for (const x of [-1, 1]) for (const z of [-.6, .62]) wheels.push({ x: x * 1.05, y: .34, z, r: .34, w: .26, front: z > 0, col: RUBBER, hub: '#e9e5da' });
}
function cardboard(g, wheels) {
  const B = '#c89a62', L = '#dab27c', S = '#8d6236', w = 2.0, d = 2.0, y0 = .36, h = 1.0;
  g.ao(.2, 1.1, .74, () => {
    for (const [x, z, ry, len] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) g.piece(z < 0 ? 2 : x > 0 ? 3 : 0, () => g.at(x, 0, z, q => {
      q.at(0, y0 + h / 2, 0, t => t.box(len, h, .07, B, { c: .01 })); q.at(0, y0 + h / 2, -.05, t => t.box(len - .1, h - .06, .03, S, { c: 0 }));
      // this side up, says the box, and it is wrong
      if (len === w && z) q.at(.52, y0 + .5, .045, t => { for (const k of [-.13, .13]) { t.face([[k - .1, -.02, 0], [k + .1, -.02, 0], [k, -.24, 0]], S, [0, 0, -1]); t.face([[k - .035, -.04, 0], [k + .035, -.04, 0], [k + .035, .2, 0], [k - .035, .2, 0]], S, [0, 0, -1]); } t.face([[-.26, .25, 0], [.26, .25, 0], [.26, .3, 0], [-.26, .3, 0]], S, [0, 0, -1]); });
      q.at(0, y0 + h / 2, .045, t => t.face([[-.11, -h / 2, 0], [.11, -h / 2, 0], [.11, h / 2, 0], [-.11, h / 2, 0]], '#e9d3a4', [0, 0, -1]));
    }, { ry }));
    g.at(0, y0 + .05, 0, q => q.box(w - .1, .1, d - .1, S, { c: 0 }));
  });
  // flaps, folded out
  for (const [x, z, ry, len, drop] of [[0, d / 2, 0, w - .1, .95], [0, -d / 2, Math.PI, w - .1, 1.05], [w / 2, 0, Math.PI / 2, d - .1, .75], [-w / 2, 0, -Math.PI / 2, d - .1, .85]]) g.piece(z < 0 || x > 0 ? 1 : 3, () => g.at(x, y0 + h, z, q => q.at(0, 0, 0, t => t.at(0, 0, .33, u => u.box(len, .05, .66, L, { c: .01 })), { rx: drop }), { ry }));
  for (const x of [-1, 1]) for (const z of [-.66, .68]) wheels.push({ x: x * 1.1, y: .34, z, r: .34, w: .26, front: z > 0, col: RUBBER, hub: '#e9e5da' });
}
function armchair(g, wheels) {
  const V = '#c43d78', L = '#dc5a92', D = '#8f2656', G = T.tan;
  g.ao(.3, 1.5, .74, () => {
    g.at(0, .66, .05, q => q.box(2.3, .5, 1.95, V, { c: .1 }));
    g.at(0, 1.0, .18, q => q.box(1.5, .28, 1.5, L, { c: .12 }));
    g.piece(3, () => g.at(0, 1.25, -.82, q => { q.box(2.2, 1.4, .42, V, { c: .16, tx: .9 }); for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) for (const s of [-1, 1]) q.at((i - (3 - r) / 2) * .46, .28 - r * .4, s * .215, t => t.box(.09, .09, .04, D, { c: .02 })); }));
    g.piece(1, () => g.tube([[-.98, 1.96, -.82], [0, 2.06, -.82], [.98, 1.96, -.82]], [.17, .19, .17], 8, L, { up: [0, 1, 0] }));
    for (const s of [-1, 1]) g.piece(s > 0 ? 2 : 0, () => { g.at(s * 1.0, 1.02, .1, q => q.box(.4, .62, 1.8, V, { c: .1 })); g.tube([[s * 1.0, 1.38, -.75], [s * 1.0, 1.38, 1.0], [s * 1.0, 1.38, 1.06]], [.24, .24, .2], 8, L, { up: [0, 1, 0] }); g.at(s * 1.0, 1.38, 1.07, q => q.box(.14, .14, .04, G, { c: .03 })); });
  });
  for (const x of [-1, 1]) for (const z of [-.7, .8]) { g.at(x * .92, .4, z, q => q.lathe([[.06, -.12], [.13, .1]], 6, G)); wheels.push({ x: x * .92, y: .2, z, r: .2, w: .2, castor: true, col: G, hub: T.white, n: 9 }); }
}
function trolley(g, wheels) {
  const C = '#fbf8f0', S = '#d9dfe9', G = T.tan, w = 1.9, d = 2.2, y = 1.02;
  g.at(0, y, 0, q => q.box(w + .06, .1, d + .06, C, { c: .04 }));
  // cloth: hangs in folds, with a hem that dips
  for (const [x, z, ry, len] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) g.piece(z < 0 ? 2 : x ? 3 : 0, () => g.at(x, 0, z, q => { const n = 8; for (let i = 0; i < n; i++) { const a = -len / 2 + len * i / n, b = a + len / n, za = i % 2 ? .09 : 0, zb = i % 2 ? 0 : .09, ya = .46 - .12 * Math.sin(i / n * Math.PI), yb = .46 - .12 * Math.sin((i + 1) / n * Math.PI); q.face([[a, ya, za + .05], [b, yb, zb + .05], [b, y, .02], [a, y, .02]], i % 2 ? C : S, [0, .7, -9]); } }, { ry }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.tube([[x * .82, .3, z * .95], [x * .82, 1.0, z * .95]], .05, 6, G, { up: [0, 0, 1] }); wheels.push({ x: x * .82, y: .22, z: z * .95, r: .22, w: .16, castor: true, col: RUBBER, hub: G, n: 9 }); }
  g.at(0, .34, 0, q => q.box(w - .2, .06, d - .2, G, { c: .02 }));
  // handle, dinner, one rose
  g.piece(2, () => g.tube([[-.8, 1.0, -1.1], [-.8, 1.42, -1.28], [.8, 1.42, -1.28], [.8, 1.0, -1.1]], .055, 6, G, { up: [0, 0, 1] }));
  g.piece(1, () => { g.at(-.38, y + .06, .74, q => { q.lathe([[.5, 0], [.52, .04], [.44, .05]], 12, '#dfe4e8'); q.tube([[0, .05, 0], [0, .22, 0], [0, .37, 0], [0, .45, 0]], [.41, .37, .22, .06], 12, (i, j) => ['#aab3bd', '#d5dce2', '#f4f7f8', '#c3cbd3'][j % 4]); q.at(0, .5, 0, t => t.box(.09, .1, .09, G, { c: .03 })); });
  g.at(.52, y + .05, .82, q => { q.lathe([[.1, 0], [.13, .14], [.06, .3], [.08, .34]], 7, T.sky); q.tube([[0, .3, 0], [.03, .62, 0]], .02, 4, '#2f6a40', { up: [0, 0, 1] }); q.at(.03, .7, 0, t => t.blob(.12, .12, .12, '#d3202a', { d: 0, jit: .1 })); }); });
}

/* ---------- six more, 23 December ---------- */
const HUB = '#e9e5da', TIN = '#c3cbd3', YEL = '#fbd34a', RED2 = '#d3202a';
const GOLD = '#dd9324', SHEP = '#c9863c', TAN2 = '#c56a2a', LIVER = '#704029', CURL = '#58331f', CURL2 = '#69402a', FAWN = '#d5b183';
// a round (or oval) rail lying flat
const rail = (g, y, rx, rz, r, col, n = 18, m = 5) => { const p = []; for (let i = 0; i <= n + 1; i++) { const a = 3 + i / n * 6.28318; p.push([Math.sin(a) * rx, y, Math.cos(a) * rz]); } return g.tube(p, r, m, col, { up: [0, 1, 0], cap: false }); };
const hoop = (g, x, r, t, col, n = 16, m = 5, up = [1, 0, 0]) => { const p = []; for (let i = 0; i <= n + 1; i++) { const a = i / n * 6.28318; p.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return g.tube(p, t, m, col, { up, cap: false }); };

// packed for Goa. It is not going to Goa
function suitcase(g, wheels) {
  const C = '#18a39c', S = '#0d7a7c', IN = T.coral, w = 2.0, d = 2.2, y0 = .34, h = .84, y1 = y0 + h;
  const ribs = (len, tall, y, n, out) => { for (let i = 0; i < n; i++) g.at((i - (n - 1) / 2) * len / n, y, out, q => q.box(.15, tall, .06, S, { c: .02 })); };
  g.ao(.2, 1.0, .74, () => {
    g.at(0, y0, 0, q => q.box(w, h, d, C, { c: .14, sit: true }));
    for (const [z, ry, len, n] of [[d / 2, 0, w, 5], [d / 2, Math.PI, w, 5], [w / 2, Math.PI / 2, d, 6], [w / 2, -Math.PI / 2, d, 6]]) g.at(0, 0, 0, () => ribs(len - .3, h - .24, y0 + h * .48, n, z), { ry });
  });
  g.at(0, y1 + .01, 0, q => { q.box(w - .22, .05, d - .22, IN, { c: 0 }); for (const s of [-1, 1]) { q.at(s * (w / 2 - .08), .02, 0, t => t.box(.12, .1, d - .1, TIN, { c: .03 })); q.at(0, .02, s * (d / 2 - .08), t => t.box(w - .1, .1, .12, TIN, { c: .03 })); } });
  g.tube([[-.4, y0 + h * .6, d / 2], [-.32, y0 + h * .6, d / 2 + .16], [.32, y0 + h * .6, d / 2 + .16], [.4, y0 + h * .6, d / 2]], .065, 6, S, { up: [0, 1, 0] });
  // the clothes, which are now a bed
  g.piece(2, () => {
    g.at(.66, y1 + .1, .46, q => { q.box(.5, .13, .62, T.white, { c: .03 }); q.at(.02, .12, -.02, t => t.box(.46, .11, .56, T.sky, { c: .03 })); }, { ry: .12 }); g.at(-.64, y1 + .12, -.5, q => q.box(.5, .18, .6, T.pink, { c: .05 }), { ry: -.2 }); g.at(.6, y1 + .1, -.55, q => q.box(.48, .14, .5, T.white, { c: .04 }), { ry: .3 });
    for (let i = 0; i < 6; i++) g.at(-w / 2 - .06, y1 - .2, -.14 + i * .16, q => q.box(.07, .56 + (i % 3) * .05, .16, i % 2 ? T.white : T.royal, { c: 0 }), { rz: -.1 }); g.at(-w / 2 + .16, y1 + .08, .26, q => q.box(.46, .06, .96, T.royal, { c: .02 }));
    g.tube([[.1, y1 + .1, .86], [.12, y1 + .1, 1.14], [.12, y1 - .1, 1.22], [.12, y1 - .22, 1.22], [.26, y1 - .3, 1.23]], [.1, .12, .12, .13, .09], 6, (i) => i % 2 ? T.white : YEL, { up: [1, 0, 0] });
  });
  g.at(0, y1, -d / 2 + .02, () => {
    g.piece(3, () => { g.at(0, .42, -.13, q => { q.box(w, .78, .3, C, { c: .12 }); q.at(0, 0, .155, t => t.box(w - .26, .56, .03, IN, { c: 0 })); q.at(0, -.1, .18, t => t.box(w - .5, .28, .03, '#ffc9b5', { c: 0 })); }); g.at(0, 0, -.13, () => ribs(w - .3, .54, .42, 5, .16), { ry: Math.PI }); });
    g.piece(1, () => { for (const s of [-1, 1]) g.at(s * .34, .88, -.16, q => q.box(.08, .2, .08, TIN, { c: .02 })); g.at(0, .93, -.16, q => q.box(.86, .12, .16, T.ink, { c: .04 })); g.tube([[.4, .97, -.18], [.56, .9, -.3], [.62, .76, -.34]], .03, 4, RED2, { up: [0, 0, 1] }); g.at(.65, .56, -.35, q => { q.box(.24, .34, .04, T.white, { c: .02 }); q.at(0, .02, -.025, t => t.box(.14, .03, .01, T.ink, { c: 0 })); }, { rz: .12, s: 1.15 }); });
  }, { rx: -.26 });
  for (const x of [-1, 1]) for (const z of [-.72, .76]) wheels.push({ x: x * 1.12, y: .36, z, r: .36, w: .28, front: z > 0, col: T.slate, hub: HUB });
}
// somebody was on duty in this
function guardChair(g, wheels) {
  const B = '#1257d0', L = '#2a72ee', D = '#0a3f9e';
  g.at(0, .44, 0, q => q.box(1.76, .14, 1.76, D, { c: .03 }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.at(x * .72, .7, z * .66, q => q.box(.17, .5, .17, B, { c: .03 }));
  for (let i = 0; i < 5; i++) g.at(0, .97, (i - 2) * .3, q => q.box(1.66, .1, .26, i % 2 ? B : L, { c: .025 }));
  g.piece(3, () => g.at(0, .98, -.7, q => { for (const s of [-1, 1]) q.at(s * .76, .47, 0, t => t.box(.16, .94, .15, B, { c: .03 })); for (const x of [-.45, -.15, .15, .45]) q.at(x, .5, 0, t => t.box(.15, .8, .08, L, { c: .02 })); q.at(0, .93, 0, t => t.box(1.72, .2, .16, L, { c: .05 })); q.at(0, .14, 0, t => t.box(1.5, .14, .12, B, { c: .03 })); }, { rx: -.14 }));
  for (const s of [-1, 1]) g.piece(s > 0 ? 0 : 2, () => { g.at(s * .8, 1.22, .56, q => q.box(.15, .48, .15, B, { c: .03 })); g.at(s * .8, 1.5, -.04, q => q.box(.26, .1, 1.36, L, { c: .03 })); });
  // the barrier. It was down at the time
  for (const s of [-1, 1]) g.at(s * .14, .72, 1.0, q => { for (let i = 0; i < 3; i++) q.at(s * (i + .5) * .37, 0, 0, t => t.box(.37, .23, .21, i % 2 ? T.white : RED2, { c: i === 2 ? .04 : 0 })); for (const [y, l] of [[.06, .16], [-.05, .22], [0, .12]]) q.at(-s * l / 2, y, y, t => t.box(l, .06, .06, '#e9c48d', { c: 0 }), { rz: y * 3 }); }, { rz: s * .15, ry: -s * .06 });
  // name, flat, time. And his torch
  g.piece(1, () => { g.at(.82, 1.58, .1, q => { q.box(.72, .04, .52, RED2, { c: .01 }); for (const s of [-1, 1]) q.at(s * .17, .055, 0, t => { t.box(.32, .06, .46, T.white, { c: .01 }); for (let i = 0; i < 4; i++) t.at(0, .035, -.14 + i * .09, u => u.box(.22, .008, .02, '#8a93a8', { c: 0 })); }, { rz: s * .12 }); }, { ry: .15 });
    g.tube([[-.8, 1.64, -.3], [-.8, 1.64, .1], [-.8, 1.64, .2], [-.8, 1.64, .34]], [.085, .085, .14, .15], 8, (i) => i ? T.slate : T.ink, { up: [0, 1, 0], colB: YEL }); });
  for (const x of [-1, 1]) for (const z of [-.7, .72]) wheels.push({ x: x * 1.02, y: .36, z, r: .36, w: .28, front: z > 0, col: RUBBER, hub: HUB });
}
// the smallest one in it weighs fifty kilos
function pram(g, wheels) {
  const C = '#6fb08d', L = '#84c2a0', D = '#4c8f70', n = 14, y = 1.3;
  g.ao(.5, 1.2, .78, () => g.tube([[0, .62, 0], [0, .74, 0], [0, 1.0, 0], [0, y, 0]], [[.5, .78], [.76, 1.04], [.95, 1.26], [1.02, 1.34]], n, (i) => i === 2 ? L : C, { colB: D }));
  rail(g, y + .02, 1.03, 1.35, .075, T.white); for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * 6.28318; g.at(Math.sin(a) * 1.03, y - .1, Math.cos(a) * 1.34, q => q.box(.2, .13, .05, T.white, { c: .04 }), { ry: a }); }
  g.at(0, y + .04, .34, q => q.blob(.86, .24, .86, YEL, { d: 1, jit: .06, seed: 4 })); g.at(0, y + .02, -.5, q => q.blob(.84, .18, .66, '#f0bf2e', { d: 1, jit: .05, seed: 9 }));
  g.piece(3, () => {
    const cy = y + .06, cz = -.34, P = (t, f, k = 1) => [Math.cos(f) * 1.0 * k, cy + Math.sin(f) * Math.sin(t) * .66 * k, cz - Math.sin(f) * Math.cos(t) * 1.02 * k], A = 5, B = 8, a0 = -.04, a1 = 1.38, far = (p) => [p[0] * 4, cy + (p[1] - cy) * 4, cz + (p[2] - cz) * 4];
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const t0 = a0 + (a1 - a0) * i / A, t1 = a0 + (a1 - a0) * (i + 1) / A, f0 = Math.PI * j / B, f1 = Math.PI * (j + 1) / B, q = [[t0, f0], [t1, f0], [t1, f1], [t0, f1]]; g.face(q.map(([t, f]) => P(t, f)), i % 2 ? C : L, [0, cy, cz]); g.face(q.map(([t, f]) => P(t, f, .96)), D, far(P((t0 + t1) / 2, (f0 + f1) / 2))); }
    for (let j = 0; j < 11; j++) { const p = P(a1, Math.PI * (j + .5) / 11, 1.01); g.at(p[0], p[1], p[2] + .03, q => q.blob(.125, .125, .08, T.white, { d: 0, jit: 0 })); }
  });
  g.piece(2, () => { g.tube([[-.7, 1.18, -1.12], [-.74, 1.62, -1.56], [.74, 1.62, -1.56], [.7, 1.18, -1.12]], .055, 6, D, { up: [0, 0, 1] }); g.tube([[-.56, 1.62, -1.56], [.56, 1.62, -1.56]], .095, 7, T.white, { up: [0, 1, 0] }); });
  // what it was holding when it was taken
  g.piece(1, () => {
    g.at(-.2, y + .2, .98, q => { const V = '#a98bdc'; q.blob(.16, .18, .14, V, { d: 1, jit: .04 }); q.at(0, .26, .02, t => { t.blob(.15, .14, .13, V, { d: 1, jit: .04 }); for (const s of [-1, 1]) { t.at(s * .08, .22, -.01, u => u.box(.09, .28, .06, V, { c: .03 }), { rz: -s * .22 }); t.at(s * .055, .02, .125, u => u.box(.03, .035, .02, T.ink, { c: 0 })); } }, { s: .9 }); for (const s of [-1, 1]) q.at(s * .17, .03, .05, t => t.box(.16, .08, .08, V, { c: .03 }), { rz: s * .4 }); });
    g.at(.24, y + .3, .92, q => { q.lathe([[.1, -.16], [.12, -.12], [.12, .14], [.1, .17]], 8, T.white); q.at(0, .17, 0, t => t.lathe([[.11, 0], [.11, .08]], 8, T.teal)); q.at(0, .25, 0, t => t.lathe([[.06, 0], [.045, .06], [.03, .13]], 6, YEL)); }, { rz: -.45, rx: .3 });
    g.at(0, y - .12, 1.4, q => { q.at(0, 0, .03, t => t.box(.34, .2, .06, '#9ccdf5', { c: .05 })); hoop(q, 0, .1, .025, '#6fb1e8', 10, 4); }, { ry: 0, rx: .25 });
  });
  for (const s of [-1, 1]) g.tube([[s * 1.0, .5, -.86], [s * .62, .66, -.3], [s * .62, .66, .3], [s * 1.0, .5, .86]], .055, 5, D, { up: [0, 1, 0] }); for (const z of [-.86, .86]) g.tube([[-1.08, .5, z], [1.08, .5, z]], .05, 5, D, { up: [0, 1, 0] });
  const make = (q) => { hoop(q, 0, .44, .07, T.white); for (let i = 0; i < 4; i++) q.at(0, 0, 0, t => t.box(.045, .84, .055, D, { c: 0 }), { rx: i * Math.PI / 4 }); q.tube([[-.1, 0, 0], [.1, 0, 0]], .11, 7, L, { up: [0, 1, 0] }); };
  for (const x of [-1, 1]) for (const z of [-.86, .86]) wheels.push({ x: x * 1.1, y: .5, z, r: .5, w: .14, front: z > 0, make });
}
// off, one, two, three. Nobody has found five
function tableFan(g, wheels) {
  const R = '#e2452f', D = '#b5301f', y = 1.16, z = .88, S = T.sky;
  g.ao(.2, .7, .78, () => { g.at(0, .55, 0, q => q.box(1.86, .3, 2.3, R, { c: .08 })); g.at(0, .37, 0, q => q.box(1.62, .1, 2.0, D, { c: .02 })); });
  g.at(0, .69, .66, q => q.lathe([[.36, 0], [.36, .06], [.13, .16], [.08, .3], [.08, .5]], 10, TIN)); g.tube([[0, y, .46], [0, y, .54], [0, y, .74]], [.15, .22, .22], 9, '#aeb7c0', { up: [0, 1, 0] });
  g.piece(1, () => {
    g.at(-.6, .7, 1.0, q => { q.lathe([[.17, 0], [.17, .08], [.11, .12]], 12, T.white); q.at(0, .14, 0, t => t.box(.05, .05, .22, T.ink, { c: 0 }), { ry: .7 }); });
    g.tube([[.5, .52, -1.1], [.66, .36, -1.28], [.42, .19, -1.42], [.5, .26, -1.6], [.6, .38, -1.72]], .045, 5, RED2, { up: [1, 0, 0] }); g.at(.64, .44, -1.8, q => { q.box(.2, .17, .26, RED2, { c: .04 }); for (const s of [-1, 1]) q.at(s * .05, 0, -.18, t => t.box(.03, .05, .14, TIN, { c: 0 })); }, { rx: .5, ry: -.3 });
  });
  g.piece(2, () => g.at(0, y, z, q => { const ring = (zz, r, t) => { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.28318; p.push([Math.sin(a) * r, Math.cos(a) * r, zz]); } q.tube(p, t, 4, T.white, { up: [0, 0, 1], cap: false }); }; ring(-.16, .54, .022); ring(0, .6, .035); ring(.17, .5, .022); ring(.2, .3, .018); for (let i = 0; i < 12; i++) q.at(0, 0, 0, t => { t.tube([[0, .08, .21], [0, .3, .2], [0, .5, .17], [0, .6, 0], [0, .54, -.16], [0, .3, -.2]], .014, 3, T.white, { up: [1, 0, 0], cap: false }); }, { rz: i * Math.PI / 6 }); q.at(0, 0, .215, t => t.tube([[0, 0, -.02], [0, 0, .02]], .1, 9, T.white, { up: [0, 1, 0] })); }));
  // it really does go round
  wheels.push({ x: 0, y, z, r: .5, fan: true, make: (q) => { for (let i = 0; i < 4; i++) q.at(0, 0, 0, t => t.at(0, .28, 0, u => u.box(.32, .44, .035, i % 2 ? '#8ec6f2' : S, { c: .012, tx: 1.3 }), { ry: .42 }), { rz: i * Math.PI / 2 + .3 }); q.tube([[0, 0, -.09], [0, 0, .1]], [.12, .09], 8, T.royal, { up: [0, 1, 0] }); } });
  for (const x of [-1, 1]) for (const zz of [-.74, .74]) wheels.push({ x: x * 1.06, y: .36, z: zz, r: .36, w: .28, front: zz > 0, col: T.slate, hub: HUB });
}
// four people know who was in here last, and none of them are saying
function bathtub(g, wheels) {
  const P = '#f8418a', L = '#ff5f9e', BR = '#dba03a', F = '#cfe6fa', n = 16, y = 1.28;
  g.ao(.5, 1.2, .78, () => g.tube([[0, .6, 0], [0, .7, 0], [0, .98, 0], [0, y, 0]], [[.56, .9], [.78, 1.16], [.96, 1.36], [1.03, 1.44]], n, (i) => i === 2 ? L : P, { colB: F }));
  g.piece(3, () => rail(g, y + .04, 1.05, 1.46, .1, T.white, 20, 6));
  const foam = [[.62, .74, .3], [-.66, .66, .27], [.78, .1, .26], [-.8, -.08, .3], [.66, -.62, .32], [-.6, -.76, .34], [0, -1.02, .34], [.3, 1.08, .22], [-.3, 1.1, .2], [1.02, -.36, .2], [-1.06, .34, .19]];
  foam.forEach(([x, z, r], i) => g.at(x, y + .02 + (i % 3) * .05, z, q => q.blob(r, r * .92, r, i % 3 === 1 ? F : T.white, { d: 1, jit: .06, seed: i + 2 })));
  for (const [x, yy, z, r] of [[.3, y + .3, -.98, .2], [-.34, y + .3, -1.02, .24], [.0, y + .44, -1.06, .14], [1.12, 1.02, .12, .11], [-1.1, .98, .2, .12]]) g.at(x, yy, z, q => q.blob(r, r, r, r < .13 ? T.white : r > .2 ? T.white : F, { d: r > .15 ? 1 : 0, jit: .05, seed: 3 }));
  for (const x of [-1, 1]) for (const z of [-.92, .92]) { g.tube([[x * .62, .84, z * .84], [x * .8, .72, z * .96], [x * .82, .52, z]], [.1, .13, .12], 6, BR, { up: [0, 0, 1] }); g.at(x * .84, .44, z * 1.01, q => { q.blob(.16, .13, .17, BR, { d: 1, jit: .03 }); for (const k of [-.09, 0, .09]) q.at(k, -.02, Math.sign(z) * .14, t => t.blob(.06, .07, .07, '#c08524', { d: 0, jit: 0 })); }); wheels.push({ x: x * 1.02, y: .34, z, r: .34, w: .24, front: z > 0, col: T.slate, hub: HUB }); }
  g.piece(2, () => { g.tube([[.74, 1.3, -1.36], [.76, 1.66, -1.46], [.74, 1.86, -1.38], [.7, 1.9, -1.18], [.66, 1.84, -1.04]], .055, 6, BR, { up: [1, 0, 0] }); g.at(.64, 1.76, -.96, q => { q.lathe([[.22, 0], [.24, .05], [.1, .16], [.05, .2]], 10, BR, { colBottom: '#8a6420' }); }, { rx: -.6 }); g.tube([[-.5, 1.36, -1.5], [-.1, 1.36, -1.5]], .06, 6, BR, { up: [0, 1, 0] }); g.tube([[-.3, 1.36, -1.5], [-.3, 1.6, -1.44], [-.3, 1.62, -1.24], [-.3, 1.5, -1.16]], .055, 6, BR, { up: [1, 0, 0] }); for (const x of [-.52, -.08]) g.at(x, 1.46, -1.5, q => { q.box(.26, .05, .06, BR, { c: .02 }); q.box(.06, .05, .26, BR, { c: .02 }); }); });
  g.piece(1, () => { g.at(0, y + .22, 1.42, q => { q.blob(.17, .13, .22, YEL, { d: 1, jit: .03 }); q.at(0, .19, .1, t => { t.blob(.115, .115, .115, YEL, { d: 1, jit: .02 }); t.at(0, -.02, .14, u => u.box(.1, .05, .1, '#ff8a3c', { c: .015 })); for (const s of [-1, 1]) t.at(s * .06, .035, .09, u => u.box(.03, .035, .02, T.ink, { c: 0 })); }); }, { ry: .35 });
    g.at(-1.1, y - .12, -.55, q => { const B = '#2a72ee'; q.box(.07, .66, .62, B, { c: .02 }); for (const yy of [-.2, -.1]) q.at(0, yy, 0, t => t.box(.085, .05, .63, T.white, { c: 0 })); q.at(.14, .32, 0, t => t.box(.34, .07, .62, B, { c: .02 }), { rz: -.1 }); }); });
}
// a child is looking for this
function tricycle(g, wheels) {
  const R = RED2, L = '#ec3b3b', B = '#1f6cf0';
  g.tube([[0, 1.3, .78], [0, .96, .38], [0, .74, -.2], [0, .52, -.88]], [.11, .12, .11, .09], 7, R, { up: [1, 0, 0] }); for (const s of [-1, 1]) { g.tube([[s * .05, 1.32, .78], [s * .2, 1.2, .84], [s * .2, .56, 1.0]], .06, 6, L, { up: [1, 0, 0] }); g.tube([[s * .06, .72, -.24], [s * .66, .36, -.88]], .055, 6, R, { up: [0, 1, 0] }); }
  g.tube([[0, 1.22, .8], [0, 1.6, .7]], .065, 6, R, { up: [1, 0, 0] }); g.tube([[-.8, .34, -.9], [.8, .34, -.9]], .055, 6, TIN, { up: [0, 1, 0] }); g.at(0, .56, -.88, q => q.box(.66, .07, .34, L, { c: .02 }));
  g.tube([[-.82, 1.6, .46], [-.52, 1.67, .66], [0, 1.6, .7], [.52, 1.67, .66], [.82, 1.6, .46]], .055, 6, TIN, { up: [0, 1, 0] }); for (const s of [-1, 1]) g.tube([[s * .66, 1.64, .57], [s * .9, 1.58, .41]], .085, 7, R, { up: [0, 1, 0] });
  g.tube([[0, .8, -.18], [0, 1.0, -.22]], .07, 6, TIN, { up: [0, 0, 1] }); g.at(0, 1.04, -.24, q => q.box(.84, .17, .74, YEL, { c: .07 }));
  g.piece(2, () => { for (const [s, yy, z] of [[1, .8, 1.08], [-1, .34, .94]]) { g.tube([[s * .12, .56, 1.0], [s * .3, .56, 1.0], [s * .3, yy, z], [s * .46, yy, z]], .035, 5, TIN, { up: [0, 0, 1] }); g.at(s * .5, yy, z, q => q.box(.3, .08, .26, B, { c: .02 })); } });
  g.piece(1, () => { g.at(0, 1.1, 1.26, q => { q.lathe([[.24, 0], [.27, .1], [.27, .12], [.31, .24], [.31, .26], [.34, .38], [.37, .4], [.37, .46]], 10, T.white, { colTop: T.brown }); for (const yy of [.11, .25]) q.at(0, yy, 0, t => t.lathe([[.3 + yy * .1, 0], [.3 + yy * .1, .03]], 10, '#e0d9c6')); q.tube([[0, .4, 0], [.03, .56, .03]], .025, 4, '#2f6a40', { up: [0, 0, 1] }); q.at(.03, .62, .05, t => { for (let i = 0; i < 9; i++) t.at(Math.sin(i * .698) * .13, Math.cos(i * .698) * .13, 0, u => u.box(.075, .13, .03, YEL, { c: .01 }), { rz: -i * .698 }); t.at(0, 0, .02, u => u.tube([[0, 0, -.02], [0, 0, .03]], .085, 8, T.brown, { up: [0, 1, 0] })); }, { rx: -.35 }); }); });
  g.piece(3, () => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.tube([[s * .9, 1.58, .4], [s * (1.02 + i * .03), 1.46, .24 - i * .03], [s * (1.08 + i * .05), 1.18 + i * .05, .06 - i * .08]], .028, 3, i % 2 ? T.pink : YEL, { up: [0, 0, 1] }); g.at(.32, 1.74, .68, q => q.lathe([[.1, -.06], [.11, 0], [.07, .06], [.02, .08]], 9, TIN)); });
  wheels.push({ x: 0, y: .56, z: 1.0, r: .56, w: .2, front: true, col: T.white, hub: R, n: 16, hubR: .68 }); for (const x of [-1, 1]) wheels.push({ x: x * .92, y: .34, z: -.9, r: .34, w: .22, col: T.white, hub: R, hubR: .62 });
}
function shepherdBody(g) {
  sitter(g, { base: 1.02, top: 2.25, C: SHEP, back: JET, w: 1.02, z: .04, tail: 'saddle' });
  g.tube([[-.27, 2.0, .24], [-.12, 1.76, .42], [0, 1.64, .47], [.12, 1.76, .42], [.27, 2.0, .24]], .03, 5, RED2, { up: [0, 0, 1] }); g.at(0, 1.54, .5, q => { q.box(.13, .15, .2, TIN, { c: .03 }); q.at(0, .05, .13, t => t.box(.08, .07, .09, '#aeb7c0', { c: .01 })); });
}
const parti = (g, o) => sitter(g, { base: .74, top: 2.12, C: T.white, back: LIVER, w: 1.02, z: -.26, tail: 'stub', mark: null, ...o });
// it has done this before
function daneBody(g, sat = false) {
  sitter(g, { base: 1.12, top: 2.5, C: FAWN, w: 1.1, z: -.12, rim: sat ? undefined : [1.62, .84], tail: 'whip' }); if (sat) return;
  for (const s of [-1, 1]) { g.tube([[s * .4, 1.36, -.16], [s * .74, 1.5, .3], [s * .84, 1.3, .62], [s * .62, .92, .86], [s * .5, .66, .98]], [.27, .22, .19, .14, .12], 6, FAWN, { up: [1, 0, 0] }); paw(g, s * .5, .6, 1.08, FAWN, { rx: .2 }); }
}

export const BODY = 9;                                                      // the pet itself: never dented, never comes off
export const RACERS = {
  indie: { kart: crate, body: indieBody, neck: [0, 2.42, .1], length: 2.3, loses: { 2: 4 }, rest: .5, sit: (g) => indieBody(g, true) },
  labrador: { kart: bowl, body: (g) => sitter(g, { base: 1.05, top: 2.15, C: LAB, w: 1.12, rim: [1.24, 1.02], tail: 'lab' }), neck: [0, 2.62, .1], length: 2.7, loses: { 0: 4 }, rest: 1.05, sit: (g) => sitter(g, { base: 1.05, top: 2.15, C: LAB, w: 1.12, tail: 'lab' }) },
  husky: { kart: ac, body: (g) => sitter(g, { base: 1.4, top: 2.55, C: RED, bib: T.white, w: 1.06, z: .05, tail: 'husky' }), neck: [0, 2.98, .15], length: 2.0, loses: { 2: 4 }, rest: 1.4 },
  dachshund: { kart: skateboards, body: dachshundBody, neck: [0, 2.36, 1.5], length: 3.9, loses: { 4: 1, 6: 2, 5: 3, 7: 3, 0: 4 }, rest: .42 },
  ginger: { kart: chair, body: gingerBody, neck: [0, 2.5, .1], length: 2.0, loses: { 3: 4 }, rest: .84 },
  black: { kart: cardboard, body: (g) => sitter(g, { base: .5, top: 1.9, C: JET, w: 1.15, rim: [1.4, 1.02], tail: 'up' }), neck: [0, 2.42, .1], length: 2.2, loses: { 0: 4 }, rest: .5, sit: (g) => sitter(g, { base: .5, top: 1.9, C: JET, w: 1.15, tail: 'up' }) },
  persian: { kart: armchair, body: (g) => sitter(g, { base: 1.12, top: 2.3, C: PERSIAN, w: 1.3, z: .12, tail: 'none' }), neck: [0, 2.82, .16], length: 2.2, loses: { 2: 4 }, rest: 1.12 },
  golden: { kart: suitcase, body: (g) => sitter(g, { base: 1.04, top: 2.3, C: GOLD, w: 1.12, rim: [1.24, 1.02], tail: 'side' }), neck: [0, 2.85, .06], length: 2.5, loses: { 2: 4 }, rest: 1.02, sit: (g) => sitter(g, { base: 1.02, top: 2.14, C: GOLD, w: 1.12, tail: 'brush' }) },
  shepherd: { kart: guardChair, body: shepherdBody, neck: [0, 2.74, .06], length: 2.3, loses: { 2: 4 }, rest: 1.02 },
  rottweiler: { kart: pram, body: (g) => sitter(g, { base: 1.16, top: 2.28, C: JET, paws: TAN2, mark: (i, j) => i === 2 && (j === 0 || j === 6), w: 1.24, z: -.02, rim: [1.44, 1.14], tail: 'none' }), neck: [0, 2.78, .04], length: 2.8, loses: { 0: 4 }, rest: 1.16, sit: (g) => sitter(g, { base: 1.16, top: 2.28, C: JET, paws: TAN2, mark: (i, j) => i === 2 && (j === 0 || j === 6), w: 1.24, tail: 'none' }) },
  cocker: { kart: tableFan, body: (g) => parti(g, { rim: [1.56, 1.06] }), neck: [0, 2.68, -.2], length: 2.5, loses: { 0: 3, 3: 4 }, rest: .74, sit: (g) => parti(g, { z: 0 }) },
  poodle: { kart: bathtub, body: (g) => sitter(g, { base: 1.0, top: 2.16, C: CURL, D: CURL2, w: 1.0, rim: [1.44, 1.14], tail: 'pom' }), neck: [0, 2.66, .06], length: 2.9, loses: { 0: 4 }, rest: 1.0, sit: (g) => sitter(g, { base: 1.0, top: 2.16, C: CURL, D: CURL2, tail: 'pom' }) },
  dane: { kart: tricycle, body: daneBody, neck: [0, 3.0, -.08], length: 2.7, loses: { 2: 4 }, rest: 1.12, sit: (g) => daneBody(g, true) },
  tuxedo: { kart: trolley, body: (g) => sitter(g, { base: 1.06, top: 2.3, C: JET, bib: T.white, z: -.3, tail: 'up' }), neck: [0, 2.8, -.2], length: 2.4, loses: { 0: 4 }, rest: 1.06 },
};

/* ---------- LONG: one dog, both kerbs ---------- */
export function buildLong(mats) {
  const root = new THREE.Group(), g = new Geo(), C = '#c67238', S = '#a4562b', U = '#d98f55', D = '#a4562a', X = 4.55, n = 8, pts = [], rad = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10, x = -X - .35 + u * (2 * X + .5); pts.push([x, 1.12 - .16 * Math.sin(u * Math.PI) + (u > .9 ? .08 : 0), 0]); rad.push(i === 0 ? .2 : i === 10 ? .24 : i === 1 || i === 9 ? .43 : .4); }
  g.ao(.55, 1.35, .62, () => { g.tube(pts, rad, n, (i, j) => j === n - 1 ? S : j === n / 2 - 1 ? U : C, { up: [0, 1, 0] }); for (const x of [-X, X - .1]) for (const s of [-1, 1]) { g.tube([[x, 1.02, s * .28], [x, .74, s * .3], [x + .03, .56, s * .3]], [.2, .15, .13], 6, C); paw(g, x + .08, .52, s * .3, D, { ry: Math.PI / 2, claw: '#2a2c33' }); } });
  g.tube([[X - .05, 1.2, 0], [X + .02, 1.6, 0], [X + .05, 2.1, 0]], [.36, .28, .22], n, C, { up: [0, 0, 1] });
  g.tube([[-X - .2, 1.24, 0], [-X - .5, 1.42, .04], [-X - .75, 1.6, .1]], [.13, .1, .04], 6, S, { up: [0, 0, 1] });
  const wheels = []; g.at(X, 0, 0, q => board(q, [], 0, '#33586f', '#d3a56a', true)); g.at(-X, 0, 0, q => board(q, [], 0, '#b4483a', '#d3a56a', false));
  for (const x of [-X, X]) for (const a of [-1, 1]) for (const z of [-.42, .42]) g.at(x + a * .4, .18, z, q => q.wheel(.19, .24, 10, '#e6d9bd', '#a79b83', { hubR: .4 }));
  root.add(g.mesh(mats.toy, { cast: false })); root.userData.neck = [X - .1, 2.36, .1]; return root;
}

// `solo` keeps the wheels apart so they can steer and roll. Everyone else gets them welded on: one shape, one draw
export function buildRacer(id, tex, mats, solo = false) {
  const def = RACERS[id], root = new THREE.Group(), chassis = new THREE.Group(), wheels = [], g = new Geo(), parts = [], fade = { value: 1 }, toy = withFade(mats.toy.clone(), fade);
  g.tags = []; def.kart(g, wheels); g.piece(BODY, () => def.body(g));                    // every triangle knows whether it is kart, pet, or a bit that can fall off
  wheels.forEach((w, i) => {
    const make = w.make || ((q) => q.wheel(w.r, w.w, w.n || (w.r > .3 ? 12 : 8), w.col, w.hub, { hubR: w.hubR || .55 }));
    const n = def.loses[i] || 0; if (!solo || w.castor) { g.piece(n, () => g.at(w.x, w.y, w.z, make)); return; }
    const own = new Geo(); make(own); const m = own.mesh(toy, { cast: false, receive: false }); m.position.set(w.x, w.y, w.z); root.add(m); parts.push({ ...w, mesh: m, n });
  });
  const shell = g.mesh(toy, { cast: false }); chassis.add(shell); root.add(chassis);
  // the head sits on its own pivot and always turns to whoever is watching
  const pivot = new THREE.Group(); pivot.position.set(...def.neck);
  const head = buildHead(id, tex, fade); head.position.set(0, head.userData.lift || 0, .26); pivot.add(head); chassis.add(pivot);
  root.userData = { id, chassis, shell, pivot, head, wheels: parts, def, fade, toy, tags: Uint8Array.from(g.tags) };
  return root;
}

// wheels roll and steer. A fan goes round, and on five it goes round a lot
export function turnWheels(u, dt, v, steer, { wob = 0, hard = false } = {}) {
  for (const w of u.wheels) { if (w.fan) { w.roll = (w.roll || 0) + dt * (hard ? 38 : 12); w.mesh.rotation.z = w.roll; continue; } w.roll = (w.roll || 0) + v * dt / w.r; w.mesh.rotation.set(w.roll, w.front ? steer : 0, wob ? Math.sin(w.roll) * wob : 0, 'YXZ'); }
}

// Turn the face to the camera. A few degrees short of square-on, so the
// thickness of the cut-out always shows.
const v = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler();
export function stareAt(racer, camera, { lean = 0, off = .22 } = {}) {
  const { pivot } = racer.userData;
  racer.updateMatrixWorld(true);
  pivot.getWorldPosition(v);
  const dx = camera.position.x - v.x, dy = camera.position.y - v.y, dz = camera.position.z - v.z;
  const yaw = Math.atan2(dx, dz) + off, down = Math.atan2(dy, Math.hypot(dx, dz)), pitch = down * (.45 + .45 * Math.max(0, Math.min(1, (down - .55) / .4)));    // seen from high up, it looks up at you
  e.set(-pitch, yaw, lean, 'YXZ'); q0.setFromEuler(e);
  pivot.parent.getWorldQuaternion(q1).invert();
  pivot.quaternion.copy(q1.multiply(q0));
}
