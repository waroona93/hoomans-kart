// The longer way round: out of the gate, along the main road, back in past the barrier,
// over somebody's plywood and round the water tank.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, mix, rng } from './geo.js';
import { ROAD, KERB, WALK, frame, at } from './track.js';
import { TILE as T } from './look.js';
import { GATE, JUMP, wrap } from '../sim/track.js';

const EDGE = ROAD + KERB, RED = '#d3202a', YEL = '#fbd34a', PLY = '#dcb47c', GLASS = '#a9daf6';

// two posts and a beam to hang a sign on
export function gateway(g, s, col = T.cream) {
  const f = frame(s), X = EDGE + .95, H = 7.7;
  g.at(f.p.x, 0, f.p.z, q => {
    for (const k of [-1, 1]) q.at(k * X, 0, 0, t => { t.box(1.5, H, 1.5, col, { c: .08, sit: true }); t.at(0, H, 0, u => u.box(1.95, .34, 1.95, T.white, { c: .06, sit: true })); t.at(0, .5, 0, u => u.box(1.62, .9, 1.62, T.royal, { c: .05, sit: true })); t.at(0, H + .34, 0, u => u.lathe([[.5, 0], [.62, .35], [.5, .8], [.12, 1.02]], 9, '#fff3cf')); });
    q.at(0, H - 1.25, 0, t => t.box(X * 2 - 1.3, 1.75, .44, T.ink, { c: .05 }));
  }, { ry: f.yaw });
  return { x: f.p.x, y: H - 1.25, z: f.p.z, yaw: f.yaw, w: X * 2 - 1.5 };
}

// one half of the barrier: it turns about its own end, so this is built with that end at nought
export function arm(mats) {
  const g = new Geo(), L = ROAD + .15, n = 9;
  for (let i = 0; i < n; i++) g.at(-(i + .5) * L / n, 0, 0, q => q.box(L / n, .26, .2, i % 2 ? T.white : RED, { c: 0 }));
  g.at(.42, -.02, 0, q => q.box(.8, .5, .4, T.ink, { c: .06 })); g.at(-L, 0, 0, q => q.box(.1, .34, .28, T.white, { c: .02 }));
  return g.mesh(mats.world);
}
export function armPosts(g, s) { for (const k of [-1, 1]) { const p = at(s, k * (ROAD + .55)); g.at(p.x, 0, p.z, q => { q.box(.5, 1.25, .5, T.ink, { c: .06, sit: true }); q.at(0, 1.25, 0, t => t.box(.62, .12, .62, YEL, { c: .03, sit: true })); }, { ry: frame(s).yaw }); } }

// the guard's cabin, and the guard. Somebody took the chair
export function cabin(g, x, z, ry) {
  g.at(x, .26, z, q => {
    q.box(2.7, 3.3, 2.5, T.white, { c: .06, sit: true }); q.at(0, 0, 0, t => t.box(2.78, 1.0, 2.58, T.royal, { c: .04, sit: true })); q.at(0, 3.3, .1, t => t.box(3.3, .3, 3.2, T.coral, { c: .06, sit: true }));
    q.at(0, 2.2, 1.27, t => t.box(1.7, 1.15, .05, '#3a4a5a', { c: .02 })); q.at(0, 1.55, 1.36, t => t.box(2.0, .1, .3, T.tan, { c: .02 })); for (const k of [-1, 1]) q.at(k * 1.37, 2.2, 0, t => t.box(.05, 1.05, 1.3, '#3a4a5a', { c: .02 }));
  }, { ry });
}
export function asleep(g, x, z, ry) {
  const shirt = '#8fb8e6', trousers = '#3a4370', skin = '#d9a883', cap = '#3a4370';
  g.at(x, .26, z, q => {
    for (const k of [-1, 1]) { q.tube([[k * .24, .26, 0], [k * .3, .27, .8], [k * .34, .22, 1.62]], [.25, .21, .17], 6, trousers); q.at(k * .35, .3, 1.75, t => t.box(.3, .56, .26, '#33323c', { c: .06 }), { rx: -.2 }); }
    q.tube([[0, .2, -.02], [0, .8, -.12], [0, 1.45, -.2], [0, 1.72, -.18]], [[.46, .33], [.5, .34], [.55, .33], [.22, .19]], 8, shirt); q.at(0, .34, -.03, t => t.box(.96, .12, .7, T.ink, { c: .02 }));
    for (const k of [-1, 1]) { q.tube([[k * .54, 1.5, -.18], [k * .68, .95, .05], [k * .2, .62, .42]], [.17, .14, .11], 6, (i) => i > 1 ? skin : shirt); }
    q.at(.1, 1.72, -.08, t => { t.box(.74, .8, .72, skin, { c: .17, sit: true, tx: .96 }); t.at(0, .62, .02, u => u.box(.84, .26, .84, cap, { c: .1, sit: true })); t.at(0, .6, .5, u => u.box(.7, .08, .42, T.ink, { c: .03 }), { rx: .35 }); for (const k of [-1, 1]) t.at(k * .16, .44, .365, u => u.box(.17, .04, .02, '#2f2420', { c: 0 })); t.at(0, .2, .37, u => u.box(.13, .12, .02, '#7d4027', { c: 0 })); }, { rz: -.32, rx: .18 });
    // z, z, z
    [[.95, 2.85, .34], [1.4, 3.5, .5], [2.0, 4.35, .72]].forEach(([a, b, k]) => q.at(a, b, .1, t => { t.at(0, k * .44, 0, u => u.box(k, k * .24, k * .16, T.white, { c: 0 })); t.at(0, -k * .44, 0, u => u.box(k, k * .24, k * .16, T.white, { c: 0 })); t.at(0, 0, 0, u => u.box(k * 1.16, k * .24, k * .16, T.white, { c: 0 }), { rz: .82 }); }));
  }, { ry });
}

// the main road: things you have to overtake on it every day
export function auto(g, x, z, ry, y = .26) {
  g.at(x, y, z, q => {
    for (const k of [-1, 1]) q.at(k * .88, .42, -1.05, t => t.wheel(.42, .24, 10, '#33323c', '#e9e5da')); q.at(0, .42, 1.5, t => t.wheel(.42, .22, 10, '#33323c', '#e9e5da'));
    q.at(0, .5, -.45, t => t.box(2.06, .95, 2.5, YEL, { c: .14, sit: true })); q.at(0, 1.45, -.62, t => t.box(1.92, 1.0, 2.0, '#33323c', { c: .06, sit: true, tx: .96 })); q.at(0, 2.42, -.3, t => t.box(2.08, .42, 2.95, T.ink, { c: .16, sit: true, tz: .9 }));
    q.at(0, .72, 1.05, t => t.box(1.35, .85, 1.1, YEL, { c: .2, sit: true, tx: .86, tz: .7 })); q.at(0, 1.98, .98, t => t.box(1.72, .98, .1, GLASS, { c: .03 }), { rx: -.2 }); for (const k of [-1, 1]) { q.at(k * .92, 1.95, .95, t => t.box(.12, 1.15, .12, T.ink, { c: .02 }), { rx: -.2 }); q.at(k * .98, 1.72, 1.2, t => t.box(.3, .24, .08, T.ink, { c: .03 })); }
    q.at(0, 1.28, 1.6, t => t.lathe([[.2, 0], [.22, .1], [.05, .16]], 9, '#fff3cf'), { rx: Math.PI / 2 }); q.at(0, .82, 1.72, t => t.box(.7, .2, .06, T.white, { c: 0 })); q.at(0, 1.0, -1.74, t => t.box(1.3, .3, .06, '#4fae62', { c: 0 }));
  }, { ry });
}
export function teaStall(g, x, z, ry) {
  g.at(x, .1, z, q => {
    q.box(3.9, 1.5, 1.5, T.teal, { c: .05, sit: true }); q.at(0, 1.5, 0, t => t.box(4.2, .14, 1.8, T.tan, { c: .03, sit: true })); q.at(0, .5, .77, t => t.box(3.4, .2, .04, T.white, { c: 0 }));
    for (const a of [-1.9, 1.9]) for (const b of [-.75, .85]) q.at(a, 0, b, t => t.box(.13, b > 0 ? 4.0 : 3.7, .13, T.brown, { c: .02, sit: true })); q.at(0, 3.95, .15, t => t.box(4.9, .16, 3.0, T.coral, { c: .03 }), { rx: .17 }); for (let i = 0; i < 6; i++) q.at(-2.04 + i * .82, 3.98, 1.63, t => t.box(.82, .5, .07, i % 2 ? T.white : T.coral, { c: 0 }));
    q.at(-1.0, 1.64, 0, t => { t.lathe([[.4, 0], [.5, .2], [.5, .5], [.3, .74], [.1, .8]], 10, '#c3cad0', { colTop: T.ink }); t.tube([[.42, .3, 0], [.78, .46, 0], [.92, .74, 0]], [.11, .08, .06], 6, '#c3cad0', { up: [0, 0, 1] }); t.tube([[-.3, .7, 0], [0, 1.06, 0], [.3, .7, 0]], .045, 5, T.ink, { up: [0, 0, 1] }); });
    for (let i = 0; i < 6; i++) q.at(.1 + (i % 3) * .27, 1.64, .2 + (i / 3 | 0) * .3, t => t.lathe([[.085, 0], [.11, .26]], 7, '#c98a4f', { colTop: '#8a5a33' })); q.at(1.35, 1.64, 0, t => { t.lathe([[.3, 0], [.32, .1], [.32, .62], [.24, .7]], 9, '#f2d9ae'); t.at(0, .7, 0, u => u.lathe([[.27, 0], [.27, .14]], 9, RED)); });
    for (const a of [-1.2, 1.35]) q.at(a, -.1, 2.35, t => { t.at(0, .72, 0, u => u.lathe([[.36, 0], [.36, .1]], 9, a > 0 ? T.pink : T.royal)); for (let i = 0; i < 3; i++) t.at(Math.cos(i * 2.1) * .25, 0, Math.sin(i * 2.1) * .25, u => u.box(.08, .74, .08, T.ink, { c: .01, sit: true })); });
  }, { ry });
}
const SHOP = [[T.lavender, YEL, 1], [T.cream, T.royal, 0], [T.pink, T.teal, 1], [T.sky, T.coral, 0], [T.coral, T.white, 1], [T.white, T.pink, 0]];
export function shop(g, x, z, ry, n) {
  const [wall, awn, open] = SHOP[n % SHOP.length], R = rng(n * 7 + 3), w = 5.9, H = 5.4;
  g.at(x, 0, z, q => {
    q.at(0, 0, -2.2, t => t.box(w, H, 4.4, wall, { c: .04, sit: true, skip: 'z' })); q.at(0, H, -2.2, t => t.box(w + .3, .32, 4.8, T.white, { c: .05, sit: true })); q.at(0, 4.45, .06, t => t.box(w - .3, 1.35, .14, T.ink, { c: .03 })); q.at(0, .12, .35, t => t.box(w - .2, .24, .8, '#cfc6b6', { c: .03 }));
    if (open) { q.at(0, 1.75, .02, t => t.box(w - 1, 3.3, .06, '#4a4358', { c: 0 })); for (let i = 0; i < 9; i++) { const a = -1.9 + (i % 3) * 1.9 + (R() - .5) * .4; q.at(a, .9 + (i / 3 | 0) * 1.05, .1, t => t.box(.7 + R() * .6, .5 + R() * .3, .12, [T.sky, T.pink, YEL, T.white, T.teal, T.coral][Math.floor(R() * 6)], { c: .03 })); } }
    else for (let i = 0; i < 9; i++) q.at(0, .3 + i * .37, .05, t => t.box(w - 1, .35, .1, i % 2 ? '#a7adba' : '#bcc1cc', { c: 0 }));
    for (let i = 0; i < 7; i++) q.at((i - 3) * (w - .3) / 7, 3.62, .72, t => t.box((w - .3) / 7, .1, 1.5, i % 2 ? T.white : awn, { c: 0 }), { rx: .28 });
  }, { ry });
}
// a wall beside the road, following it
export function wall(g, s0, s1, side, off, col = T.cream, h = 2.7) {
  const n = Math.max(2, Math.round((s1 - s0) / 5)), P = (i, y, d = 0) => at(s0 + (s1 - s0) * i / n, side * (off + d), y).toArray();
  for (let i = 0; i < n; i++) { const road = P(i, 1, -30), c = i % 2 ? col : mix(col, '#c98a4f', .12);
    g.face([P(i, .8), P(i + 1, .8), P(i + 1, h), P(i, h)], c, P(i, 1, 30)); g.face([P(i, 0), P(i + 1, 0), P(i + 1, .8), P(i, .8)], T.royal, P(i, 1, 30)); g.face([P(i, 0, .5), P(i + 1, 0, .5), P(i + 1, h, .5), P(i, h, .5)], c, road);
    g.face([P(i, h, -.14), P(i + 1, h, -.14), P(i + 1, h, .64), P(i, h, .64)], T.white, P(i, 0)); g.face([P(i, h, -.14), P(i + 1, h, -.14), P(i + 1, h - .22, -.14), P(i, h - .22, -.14)], T.white, P(i, 1, 30)); }
}

// a sheet of plywood on a pile of bricks. Nobody has said you can't
export function plywood(g) {
  const { s, off, w, l, top } = JUMP, f = frame(s + l / 2), n = 6, base = at(s + l / 2, off);
  g.at(base.x, 0, base.z, q => {
    const y = (z) => top * (z + l / 2) / l + .05;
    for (let i = 0; i < n; i++) { const a = -w + i * 2 * w / n, b = a + 2 * w / n, c = i % 2 ? PLY : mix(PLY, '#c9935a', .3); q.face([[a, y(-l / 2), -l / 2], [b, y(-l / 2), -l / 2], [b, y(l / 2), l / 2], [a, y(l / 2), l / 2]], c, [0, -9, 0]); }
    // which way it goes
    for (const z of [-1.5, .1, 1.7]) for (const k of [-1, 1]) q.face([[0, y(z + .75) + .02, z + .75], [k * 1.35, y(z - .35) + .02, z - .35], [k * 1.35, y(z - .85) + .02, z - .85], [0, y(z + .25) + .02, z + .25]], RED, [0, -9, z]);
    for (const k of [-1, 1]) q.face([[k * w, 0, -l / 2], [k * w, 0, l / 2], [k * w, y(l / 2), l / 2]], mix(PLY, '#6b4a33', .55), [0, .5, 0]); q.face([[-w, 0, l / 2], [w, 0, l / 2], [w, y(l / 2), l / 2], [-w, y(l / 2), l / 2]], mix(PLY, '#6b4a33', .7), [0, .5, 0]); q.face([[-w, y(l / 2), l / 2], [w, y(l / 2), l / 2], [w, y(l / 2) - .14, l / 2 + .02], [-w, y(l / 2) - .14, l / 2 + .02]], '#f0d2a4', [0, .5, 0]);
    for (const k of [-1.7, 0, 1.7]) for (let j = 0; j < 4; j++) q.at(k + (j % 2 ? .06 : -.04), .02 + j * .3, l / 2 + .02, t => t.box(.95, .28, .42, j % 2 ? T.coral : mix(T.coral, '#7d3a24', .25), { c: .03, sit: true }));
  }, { ry: f.yaw });
  // the sand, the spade, and what the barriers were for
  const h = at(s + JUMP.sand.along, off); g.at(h.x, -.04, h.z, q => { q.lathe([[JUMP.sand.r + .2, 0], [JUMP.sand.r - .5, .42], [1.1, 1.05], [.3, 1.35]], 11, '#e6c88f', { colTop: '#f0d9a8' }); q.tube([[.5, .9, -.5], [.85, 2.0, -1.0], [1.12, 2.9, -1.4]], .07, 5, T.brown); q.at(1.16, 3.0, -1.44, t => t.box(.5, .09, .12, T.brown, { c: .02 }), { ry: .4 }); });
  for (const [ds, o, r] of [[-5, -EDGE - 1.7, .2], [JUMP.sand.along + 5, -EDGE - 1.8, -.3]]) { const p = at(s + ds, o); g.at(p.x, .26, p.z, q => { for (const k of [-1, 1]) q.at(k * .95, 0, 0, t => t.box(.16, 1.5, .5, T.ink, { c: .03, sit: true })); for (const y of [.75, 1.25]) for (let i = 0; i < 6; i++) q.at((i - 2.5) * .42, y, .1, t => t.box(.42, .34, .1, i % 2 ? T.white : RED, { c: 0 })); }, { ry: f.yaw + Math.PI + r }); }
}

// everybody can see it from everywhere
export function waterTank(g, x, z) {
  g.at(x, 0, z, q => {
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; q.at(Math.sin(a) * 3.9, 0, Math.cos(a) * 3.9, t => t.box(.8, 11.4, .8, T.white, { c: .06, sit: true }), { ry: a }); }
    for (const y of [3.8, 7.6]) for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 6.283; q.at(Math.sin(a) * 3.4, y, Math.cos(a) * 3.4, t => t.box(4.1, .45, .45, T.cream, { c: .04 }), { ry: a }); }
    q.at(0, 11, 0, t => t.lathe([[2.4, 0], [5.0, 1.3], [5.6, 1.7], [5.6, 2.5]], 14, T.sky)); q.at(0, 13.5, 0, t => t.lathe([[5.62, 0], [5.62, 3.3]], 14, T.white)); q.at(0, 16.8, 0, t => t.lathe([[5.6, 0], [5.6, .9], [5.9, .95], [5.9, 1.4], [3.4, 2.7], [.5, 3.1]], 14, T.sky)); q.at(0, 19.8, 0, t => t.box(.9, .9, .9, T.ink, { c: .1, sit: true }));
    for (const k of [-.32, .32]) q.tube([[k, 0, -4.7], [k, 11, -4.7], [k, 12.6, -5.85], [k, 18, -6.0]], .07, 4, T.ink, { up: [1, 0, 0] }); for (let i = 0; i < 17; i++) { const y = .7 + i; q.at(0, y, y < 11 ? -4.7 : -4.7 - Math.min(1.2, (y - 11) * .75), t => t.box(.7, .08, .08, T.ink, { c: 0 })); }
  });
}
