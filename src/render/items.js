// The things in the tiffins.
import { Geo } from './geo.js';
import { tiffin, tennisBall } from './scenery.js';
import { TILE as T } from './look.js';

export function biscuit(mats) {
  // the plain rectangular one that comes with chai
  const g = new Geo(), C = T.tan, D = '#b97a30', n = 7;
  g.at(0, .55, 0, q => { q.box(1.3, .86, .2, C, { c: .05 }); for (let i = 0; i < n; i++) for (const s of [-1, 1]) q.at(-.54 + i * .18, s * .45, 0, t => t.box(.11, .09, .18, C, { c: .03 })); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) q.at(s * .67, -.32 + i * .16, 0, t => t.box(.09, .1, .18, C, { c: .03 })); for (const z of [-.105, .105]) { q.at(0, 0, z, t => t.box(.98, .56, .02, '#efb765', { c: 0 })); for (const x of [-.3, 0, .3]) for (const y of [-.14, .14]) q.at(x, y, z * 1.12, t => t.box(.07, .07, .02, D, { c: 0 })); } });
  return g.mesh(mats.toy, { cast: false });
}
export function poop(mats) {
  const g = new Geo(), C = T.brown, D = '#7d4027';
  g.tube([[0, 0, 0], [0, .05, 0], [0, .26, 0], [0, .34, 0]], [.58, .66, .6, .46], 9, C); g.tube([[.03, .3, 0], [.03, .38, 0], [.03, .55, 0], [.03, .62, 0]], [.4, .46, .42, .3], 8, D);
  g.tube([[0, .58, 0], [0, .66, 0], [.02, .8, 0], [.1, .95, .02], [.2, 1.02, .04]], [.24, .29, .23, .12, .03], 7, C);
  return g.mesh(mats.toy, { cast: false });
}
// the cone from the vet. Opens towards +z, and always sits behind the face
export function cone(mats, { r0 = .46, r1 = 1.28, z0 = -.62, z1 = .1 } = {}) {
  const g = new Geo(), n = 14, P = (r, z, i) => [Math.sin(i / n * 6.283) * r, Math.cos(i / n * 6.283) * r, z];
  for (let i = 0; i < n; i++) {
    const a = [P(r0, z0, i), P(r0, z0, i + 1), P(r1, z1, i + 1), P(r1, z1, i)]; { const q = (i + .5) / n * 6.283; g.face(a, i % 2 ? '#dfe8f2' : T.white, [Math.sin(q) * 4, Math.cos(q) * 4, z0 - 2]); } g.face(a.map(p => [p[0] * 1.02, p[1] * 1.02, p[2] - .03]), i % 2 ? '#c5d2e0' : '#dfe8f2', [0, 0, (z0 + z1) / 2]);
    g.face([P(r1, z1, i), P(r1, z1, i + 1), P(r1 * 1.05, z1 + .01, i + 1), P(r1 * 1.05, z1 + .01, i)], T.royal, [0, 0, -9]);
  }
  return g.mesh(mats.toy, { cast: false, receive: false });
}
export function vacuum(mats) {
  const g = new Geo(), R = '#d3202a', K = T.ink;
  g.tube([[0, .62, -1.1], [0, .62, -.98], [0, .62, .2], [0, .62, .42]], [.42, .56, .56, .4], 10, (i, j) => i === 1 && (j === 0 || j === 9) ? T.white : R, { up: [0, 1, 0] });
  g.at(0, 1.2, -.4, q => q.box(.16, .12, .7, K, { c: .04 })); for (const z of [-.68, -.12]) g.at(0, 1.12, z, q => q.box(.14, .16, .1, K, { c: .02 }));
  for (const x of [-1, 1]) g.at(x * .5, .34, -.75, q => q.wheel(.34, .16, 10, K, T.white)); g.at(0, .16, .2, q => q.wheel(.16, .2, 8, K, T.white));
  g.tube([[0, .7, .4], [0, 1.15, .72], [.1, 1.5, 1.05], [.1, 1.35, 1.45], [.05, .85, 1.75], [0, .3, 2.05]], [.12, .12, .12, .11, .09, .09], 7, (i) => i > 3 ? '#c3cbd3' : K, { up: [1, 0, 0] });
  g.at(0, .16, 2.15, q => { q.box(1.15, .2, .42, K, { c: .05 }); q.at(0, -.04, .22, t => t.box(1.0, .08, .03, R, { c: 0 })); });
  return g.mesh(mats.toy, { cast: false });
}
// NOT TODAY: a velvet rope. Low, so it never comes near the face
export function velvetRope(mats) {
  const g = new Geo(), r = 1.75, y = .98;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, A = [Math.sin(a) * r, Math.cos(a) * r], B = [Math.sin(b) * r, Math.cos(b) * r];
    g.at(A[0], .04, A[1], q => { q.lathe([[.24, 0], [.24, .06], [.06, .1], [.055, .98], [.1, 1.0], [.11, 1.08], [.04, 1.16]], 8, T.tan); });
    g.tube([0, .25, .5, .75, 1].map(t => [A[0] + (B[0] - A[0]) * t, y - Math.sin(t * Math.PI) * .3, A[1] + (B[1] - A[1]) * t]), .075, 6, '#c43d78', { up: [0, 1, 0] });
  }
  return g.mesh(mats.toy, { cast: false, receive: false });
}
// 20 litres, from the kitchen. It was full a minute ago
export function can(mats) {
  const g = new Geo(), B = '#7ec3ee', D = '#5ba9dc';
  g.tube([[0, -.62, 0], [0, -.56, 0], [0, -.3, 0], [0, -.24, 0], [0, -.18, 0], [0, .06, 0], [0, .12, 0], [0, .18, 0], [0, .4, 0], [0, .58, 0], [0, .68, 0]], [.42, .48, .48, .45, .48, .48, .45, .48, .47, .3, .17], 12, (i, j) => i === 2 || i === 3 || i === 5 || i === 6 ? D : j % 4 === 1 ? '#a9daf6' : B);
  g.at(0, .72, 0, q => q.tube([[0, -.06, 0], [0, .1, 0]], [.19, .18], 10, T.white)); g.at(0, -.04, .475, q => q.box(.4, .2, .03, T.white, { c: .01 }));
  return g.mesh(mats.toy, { cast: false });
}
// what a bath leaves behind
export function soap(mats) {
  const g = new Geo(), F = '#cfe6fa';
  g.tube([[0, .02, 0], [0, .05, 0], [0, .07, 0]], [1.02, .96, .3], 11, F, { cap: false }); for (const [x, z, r, i] of [[.1, .05, .36, 1], [-.42, .28, .27, 2], [.52, -.24, .26, 3], [-.3, -.46, .3, 4], [.36, .54, .24, 5], [-.76, -.1, .17, 6], [.82, .22, .15, 7]]) g.at(x, .06, z, q => q.blob(r, r * .72, r, i % 3 === 2 ? F : T.white, { d: 1, jit: .05, seed: i, flat: .2 }));
  return g.mesh(mats.toy, { cast: false });
}
export function tape(mats) {
  const g = new Geo(), C = '#a8733a', D = '#8d5c2a';
  g.tube([[0, 0, -.17], [0, 0, .17]], [.56, .56], 16, (i, j) => j % 2 ? C : '#b07b40', { cap: false, up: [0, 1, 0] });
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832, P = (t, r) => [Math.sin(t) * r, Math.cos(t) * r, s * .17]; g.face([P(a, .33), P(b, .33), P(b, .56), P(a, .56)], D, [0, 0, 0]); }
  g.tube([[0, 0, -.17], [0, 0, .17]], [.33, .33], 16, T.cream, { cap: false, up: [0, 1, 0] }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; g.face([[Math.sin(a) * .33, Math.cos(a) * .33, -.17], [Math.sin(b) * .33, Math.cos(b) * .33, -.17], [Math.sin(b) * .33, Math.cos(b) * .33, .17], [Math.sin(a) * .33, Math.cos(a) * .33, .17]], T.cream, [Math.sin(a) * 3, Math.cos(a) * 3, 0]); }
  g.at(.42, .42, 0, q => q.box(.5, .035, .33, C, { c: 0 }), { rz: -.35 });
  return g.mesh(mats.toy, { cast: false });
}
export const makeItems = (mats) => ({ can: can(mats), tape: tape(mats), tiffin: tiffin(mats), ball: tennisBall(mats, .46), biscuit: biscuit(mats), poop: poop(mats), cone: cone(mats), vacuum: vacuum(mats), soap: soap(mats) });
