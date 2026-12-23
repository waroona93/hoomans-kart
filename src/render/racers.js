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
function sitter(g, { base, top, C, bib, w = 1, z = 0, tail = 'up', rim, D = C }) {
  const n = 8, H = top - base, y = (t) => base + H * t;
  g.ao(base, base + H * .7, .7, () => {
    g.tube([[0, y(0), z - .2], [0, y(.2), z - .19], [0, y(.42), z - .13], [0, y(.66), z - .05], [0, y(.84), z + .01], [0, y(1), z + .05]], [[.48 * w, .44 * w], [.55 * w, .49 * w], [.52 * w, .45 * w], [.43 * w, .37 * w], [.36 * w, .32 * w], [.25 * w, .23 * w]], n,
      (i, j) => bib && (j === n - 1 || ((j === 0 || j === n - 2) && i > 0 && i < 5)) ? bib : i % 2 ? D : C);
    if (!rim) for (const s of [-1, 1]) g.at(s * .41 * w, y(.13), z + .06, q => q.blob(.25, .25, .37, C, { d: 1, jit: .04, seed: 3 }));
  });
  for (const s of [-1, 1]) {
    if (rim) { g.tube([[s * .34 * w, y(.62), z + .02], [s * .46 * w, rim[0] + .12, z + rim[1] * .5], [s * .46 * w, rim[0] + .05, z + rim[1] - .16]], [.17, .145, .125], 6, C); paw(g, s * .46 * w, rim[0] + .07, z + rim[1], bib || C, { rx: .18 }); }
    else { g.tube([[s * .19, y(.68), z + .2], [s * .2, y(.34), z + .4], [s * .2, base + .12, z + .47]], [.15, .125, .12], 6, C); paw(g, s * .2, base + .1, z + .56, bib || C, { claw: bib ? undefined : C === '#2a2c34' ? '#8a8d96' : undefined }); }
  }
  if (tail === 'up') g.tube([[.1, base + .12, z - .5], [.18, base + .1, z - .85], [.3, base + .3, z - 1.06], [.42, base + .6, z - 1.04], [.62, base + .84, z - 1.0], [.84, base + .88, z - .98]], [.1, .11, .11, .105, .1, .05], 6, C, { up: [1, 0, 0] });
  if (tail === 'husky') { const p = [], r = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = -1.9 + t * 4.0, q = .42 - t * .1; p.push([.08 - Math.cos(a) * q, base + .62 + Math.sin(a) * q, z - .72 + t * .05]); r.push(.12 + .1 * Math.sin(Math.min(1, t * 1.1 + .1) * Math.PI)); } g.tube(p, r, 7, (i) => i > 4 ? T.white : C, { up: [0, 0, 1] }); }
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

export const BODY = 9;                                                      // the pet itself: never dented, never comes off
export const RACERS = {
  indie: { kart: crate, body: indieBody, neck: [0, 2.42, .1], length: 2.3, loses: { 2: 4 }, rest: .5, sit: (g) => indieBody(g, true) },
  labrador: { kart: bowl, body: (g) => sitter(g, { base: 1.05, top: 2.15, C: LAB, w: 1.12, rim: [1.24, 1.02], tail: 'lab' }), neck: [0, 2.62, .1], length: 2.7, loses: { 0: 4 }, rest: 1.05, sit: (g) => sitter(g, { base: 1.05, top: 2.15, C: LAB, w: 1.12, tail: 'lab' }) },
  husky: { kart: ac, body: (g) => sitter(g, { base: 1.4, top: 2.55, C: RED, bib: T.white, w: 1.06, z: .05, tail: 'husky' }), neck: [0, 2.98, .15], length: 2.0, loses: { 2: 4 }, rest: 1.4 },
  dachshund: { kart: skateboards, body: dachshundBody, neck: [0, 2.36, 1.5], length: 3.9, loses: { 4: 1, 6: 2, 5: 3, 7: 3, 0: 4 }, rest: .42 },
  ginger: { kart: chair, body: gingerBody, neck: [0, 2.5, .1], length: 2.0, loses: { 3: 4 }, rest: .84 },
  black: { kart: cardboard, body: (g) => sitter(g, { base: .5, top: 1.9, C: JET, w: 1.15, rim: [1.4, 1.02], tail: 'up' }), neck: [0, 2.42, .1], length: 2.2, loses: { 0: 4 }, rest: .5, sit: (g) => sitter(g, { base: .5, top: 1.9, C: JET, w: 1.15, tail: 'up' }) },
  persian: { kart: armchair, body: (g) => sitter(g, { base: 1.12, top: 2.3, C: PERSIAN, w: 1.3, z: .12, tail: 'none' }), neck: [0, 2.82, .16], length: 2.2, loses: { 2: 4 }, rest: 1.12 },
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
    const make = (q) => q.wheel(w.r, w.w, w.n || (w.r > .3 ? 12 : 8), w.col, w.hub, { hubR: w.hubR || .55 });
    const n = def.loses[i] || 0; if (!solo || w.castor) { g.piece(n, () => g.at(w.x, w.y, w.z, make)); return; }
    const m = make(new Geo()).mesh(toy, { cast: false, receive: false }); m.position.set(w.x, w.y, w.z); root.add(m); parts.push({ ...w, mesh: m, n });
  });
  const shell = g.mesh(toy, { cast: false }); chassis.add(shell); root.add(chassis);
  // the head sits on its own pivot and always turns to whoever is watching
  const pivot = new THREE.Group(); pivot.position.set(...def.neck);
  const head = buildHead(id, tex, fade); head.position.set(0, head.userData.lift || 0, .26); pivot.add(head); chassis.add(pivot);
  root.userData = { id, chassis, shell, pivot, head, wheels: parts, def, fade, toy, tags: Uint8Array.from(g.tags) };
  return root;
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
