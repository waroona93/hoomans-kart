// The society: where everything stands along the lap.
import * as THREE from '../../vendor/three/three.module.js';
import { Geo, rng } from './geo.js';
import { MAIN, PARK, LENGTH, ROAD, KERB, WALK, LIM, TUNNEL, BREAKERS, SHEETS, PUDDLES, PARK_HALF, EXIT, GATE, JUMP, AUTOS, project, wrap, pole } from '../sim/track.js';
import { buildRoad, buildGround, buildWater, buildBasement, at, frame, SECTORS } from './track.js';
import { withFade } from './heads.js';
import { tower, tree, ashoka, palm, pot, hedge, car, lamp, banner, startLine, speedBreaker, hooman, cow, sign, slide, swings, bench, post, tanker, scooter } from './scenery.js';
import { gateway, arm, armPosts, cabin, asleep, auto, teaStall, shop, wall, plywood, waterTank } from './outside.js';
import { TILE as T } from './look.js';

const EDGE = ROAD + KERB;
// x, z, turn, width, depth, floors, paper. Everything stands clear of the lap.
export const TOWERS = [
  [24, 4, -1.571, 26, 14, 9, 0], [24.5, 38, -1.571, 24, 15, 11, 1], [-23, 20, 1.571, 26, 14, 8, 3], [-25, 54, 1.571, 26, 16, 11, 2], [-24, -16, 1.571, 26, 15, 10, 1], [29, 78, -1.75, 24, 15, 9, 0],
  [-64, 100, 1.25, 26, 16, 10, 0], [-64, 142, 1.75, 26, 16, 11, 3], [-34, 172, 2.6, 26, 16, 12, 2], [6, 172, 3.02, 26, 16, 10, 1], [44, 157, -2.7, 26, 16, 11, 3], [82, 137, -2.45, 26, 16, 9, 2],
  [111, 104, -2.0, 24, 16, 9, 0], [114, 62, -1.571, 26, 16, 11, 3], [118, 24, -1.75, 22, 15, 9, 2], [152, 0, -1.9, 26, 16, 10, 1], [158, -40, -1.45, 28, 16, 11, 0], [140, -82, -.7, 26, 16, 9, 3],
  [104, -94, -.2, 26, 16, 10, 2], [62, -106, .1, 26, 16, 11, 1], [28, -114, .1, 28, 16, 9, 3], [-10, -117, .05, 26, 16, 10, 2], [-46, -120, .1, 26, 16, 11, 0], [-82, -108, .75, 26, 16, 9, 1],
  [-94, -72, 1.571, 26, 16, 10, 3], [-83, -36, 2.2, 26, 16, 11, 2], [-50, -26, 3.0, 24, 15, 9, 0],
  [58, 14, 1.571, 26, 15, 10, 2], [56, -28, 1.571, 24, 14, 8, 0], [58, 52, 1.571, 24, 14, 9, 3], [26, -36, -1.571, 24, 15, 8, 2],
];

const TANK = [-46, -73], WALLS = [[106, 120, 1], [180, 225, 1], [560, 636, -1]], walled = (s, k) => WALLS.some(([a, b, q]) => q === k && s > a - 3 && s < b + 3);
const SHOPS = { 1: ['TAILOR'], 3: ['FURNITURE', 'NO STOCK'], 6: ['MEDICAL'], 8: ['SWEETS'] }, names = [];

export async function buildWorld(scene, mats, logo) {
  const root = new THREE.Group(); scene.add(root);
  const add = (m) => { m.matrixAutoUpdate = false; m.updateMatrix(); root.add(m); return m; };
  add(buildGround(mats)); add(buildWater(mats)); root.add(buildRoad(mats));
  // towers: one mesh each, so the ones behind you cost nothing
  TOWERS.forEach(([x, z, ry, w, d, floors, sheet], i) => { const g = new Geo(); tower(g, { x, z, ry, w, d, floors, seed: 5 + i * 3, sheet, sides: 'ZXx' }); add(g.mesh(mats.world, { receive: false })); });
  { const g = buildBasement(mats, car), s = (TUNNEL.in + TUNNEL.out) / 2, p = at(s, 0); g.at(0, 3.4, 0, q => tower(q, { x: p.x, z: p.z, ry: frame(s).yaw + Math.PI / 2, w: 26, d: 17, floors: 9, seed: 99, sheet: 1, sides: 'ZzXx' })); add(g.mesh(mats.world)); }

  // everything small goes into the stretch of lap it stands beside
  const G = Array.from({ length: SECTORS + 1 }, () => new Geo()), sec = (s) => G[Math.floor((((s % LENGTH) + LENGTH) % LENGTH) / LENGTH * SECTORS) % SECTORS], park = G[SECTORS], R = rng(77);
  const spot = (s, o, P) => { const p = at(s, o, 0, P); return [p.x, p.z]; };
  const clear = (x, z, r) => TOWERS.every(([tx, tz, ry, w, d]) => { const dx = x - tx, dz = z - tz, c = Math.cos(ry), n = Math.sin(ry), u = dx * c - dz * n, v = dx * n + dz * c; return Math.abs(u) > w / 2 + r + 1.2 || Math.abs(v) > d / 2 + r + 1.8; });
  const offPark = (x, z, r) => { const q = project(PARK, x, z, PARK.len / 2, 60); return Math.abs(q.off) > PARK_HALF + r || q.s < 1 || q.s > PARK.len - 1; };
  const offRoad = (x, z, r) => { const q = project(MAIN, x, z, 0, Math.ceil(MAIN.n / 2)); return Math.abs(q.off) > EDGE + r; };
  startLine(sec(1), 0); BREAKERS.forEach(s => speedBreaker(sec(s), s));
  // where the shops are there are no trees
  const MARKET = [128, 216], shops = (s, k) => k < 0 && s > MARKET[0] - 6 && s < MARKET[1] + 5;

  let n = 0;
  for (let s = 5; s < LENGTH; s += 8.6) for (const k of [-1, 1]) {
    n++; if (s > TUNNEL.a - 5 && s < TUNNEL.b + 4) continue; const lim = (k > 0 ? LIM.L : LIM.R)[Math.round(s / MAIN.step) % MAIN.n], lawn = lim > 8.4, o = lawn ? lim + 2.4 : EDGE + WALK + 1.3, [x, z] = spot(s, k * o), f = frame(s), t = (Math.round(s / 8.6) + (k > 0 ? 1 : 0)) % 4;
    if (!offPark(x, z, 1.5) || !offRoad(x, z, 3) || shops(s, k) || Math.abs(s - EXIT) < 4 || Math.abs(s - GATE.s) < 6 || Math.hypot(x - TANK[0], z - TANK[1]) < 9) continue; const g = sec(s);
    if (t === 0 && clear(x, z, .6)) palm(g, x, z, { h: 8 + R() * 2, seed: n + 5 }); else if (t === 2 && clear(x + f.l.x * k, z + f.l.z * k, 1.6)) tree(g, x + f.l.x * k, z + f.l.z * k, { h: 6 + R() * 1.5, r: 2.2 + R() * .5, seed: n + 7 }); else if (clear(x, z, .4)) ashoka(g, x, z, { h: 9 + R() * 3, seed: n + 9 });
    const s2 = s + 4.3, lim2 = (k > 0 ? LIM.L : LIM.R)[Math.round(s2 / MAIN.step) % MAIN.n], [hx, hz] = spot(s2, k * (lim2 > 8.4 ? lim2 + 1.7 : EDGE + WALK + 1.5)); if (offPark(hx, hz, 1) && offRoad(hx, hz, 2) && !shops(s2, k) && !walled(s2, k)) hedge(g, hx, hz, 6.2, frame(s2).yaw, n);
  }
  for (const s of [22, 92, 118, 150, 182, 212, 254, 284, 403, 433, 463, 495, 551, 604, 632, 664, 696, 743, 775]) { const k = Math.round(s / 9) % 2 ? 1 : -1, lawn = (k > 0 ? LIM.L : LIM.R)[Math.round(s / MAIN.step)] > 8.4, q = lawn ? -k : k, [x, z] = spot(s, q * (EDGE + .55)); lamp(sec(s), x, z, frame(s).yaw + (q > 0 ? -Math.PI / 2 : Math.PI / 2)); }
  for (const [s, k] of [[12, 1], [28, -1], [29.6, -1], [31.2, -1], [58, 1], [59.6, 1], [226, -1], [240, -1], [411, -1], [412.6, -1], [477, 1], [765, -1], [766.6, -1]]) { const [x, z] = spot(s, k * (EDGE + WALK - .5)); pot(sec(s), x, .26, z, 1, s * 3 | 0); }

  // hoomans, each holding a leash with nobody on it
  const tops = [T.ink, T.white, T.teal, T.pink, T.lavender, '#fbd34a'], legs = ['#4b4f60', T.royal, '#8e95a8', T.ink, T.brown];
  [[46, 1, -.45], [37, -1, .4], [16, 1, -.6], [88, 1, -.6], [110, -1, .6], [153, -1, .5], [171, -1, .4], [204, -1, .5], [222, 1, -.5], [272, -1, .5], [290, -1, .5], [395, -1, .6], [423, -1, .5], [451, -1, .4], [477, -1, .5], [503, -1, .6], [545, -1, .5], [571, -1, .5], [616, -1, .4], [656, -1, .5], [690, -1, .4], [724, 1, -.6], [757, 1, -.6], [783, -1, .5]].forEach(([s, k, turn], i) => {
    const [x, z] = spot(s, k * (EDGE + 2.45)), f = frame(s); hooman(sec(s), x, .26, z, f.yaw + (k > 0 ? -Math.PI / 2 : Math.PI / 2) + turn, { top: tops[i % 6], pants: legs[(i * 2) % 5], bun: i % 2 === 1, hair: i % 3 ? T.ink : T.brown, arm: i % 2 ? -1 : 1, seed: i }); });

  // parked things
  for (const [s, k, col] of [[114, -1, T.sky], [413, -1, T.pink], [465, -1, T.lavender], [562, -1, T.coral], [762, 1, T.sky]]) { const [x, z] = spot(s, k * (EDGE + 2.5)); scooter(sec(s), x, z, frame(s).yaw + 1.2 * k, col); }
  { const s = PUDDLES[1].s, [x, z] = spot(s + 1, -(EDGE + WALK + 3.6)); if (clear(x, z, 2)) tanker(sec(s), x, z, frame(s).yaw); }

  // out of the gate and along the main road
  gateway(sec(EXIT), EXIT); gateway(sec(GATE.s), GATE.s, T.pink); armPosts(sec(GATE.s), GATE.s);
  for (const [a, b, k] of WALLS) for (let s = a; s < b - 1; s += 11) wall(sec(s), s, Math.min(b, s + 11), k, EDGE + WALK + .9);
  for (let i = 0, s = MARKET[0] + 3; s < MARKET[1] - 4; i++, s += i === 4 ? 9.5 : 5.6) { const f = frame(s), [x, z] = spot(s, -(EDGE + WALK + 1.6)); shop(sec(s), x, z, Math.atan2(f.l.x, f.l.z), i); names.push([i, s]); }
  { const s = 223.5, [x, z] = spot(s, -(EDGE + WALK + 1.5)), f = frame(s); teaStall(sec(s), x, z, Math.atan2(f.l.x, f.l.z)); }
  { const s = GATE.s + 6.4, [x, z] = spot(s, EDGE + 2.4), f = frame(s); cabin(sec(s), x, z, Math.atan2(-f.l.x, -f.l.z)); const [ax, az] = spot(s - 2.6, EDGE + 1.55); asleep(sec(s), ax, az, Math.atan2(-f.l.x - f.t.x * .9, -f.l.z - f.t.z * .9)); }
  plywood(sec(JUMP.s)); { const g = new Geo(); waterTank(g, ...TANK); add(g.mesh(mats.world)); }

  // the park
  for (let s = 9; s < PARK.len - 12; s += 5.4) for (const k of [-1, 1]) { const o = k * (PARK_HALF + 1.6), [x, z] = spot(s, o, PARK); if (offRoad(x, z, 4.6)) { hedge(park, x, z, 5.2, frame(s, PARK).yaw, s | 0); if ((s / 5.4 | 0) % 2) { const [tx, tz] = spot(s + 2, k * (PARK_HALF + 4.2), PARK); if (clear(tx, tz, 2) && offRoad(tx, tz, 6)) tree(park, tx, tz, { h: 6.5, r: 2.5, seed: s + k + 40 | 0 }); } } }
  { const a = spot(47, 13.6, PARK), b = spot(27, 14.4, PARK), c = spot(38, -13.2, PARK), y = frame(40, PARK).yaw; slide(park, ...a, y - 1.2); swings(park, ...b, y + 1.3); bench(park, ...c, y + 1.5); }
  for (let i = 0; i < 26; i++) { const [x, z] = spot(8 + R() * 66, (R() - .5) * 15, PARK); if (!offRoad(x, z, 1)) continue; park.at(x, -.03, z, q => { for (let j = 0; j < 4; j++) q.at(0, 0, 0, t => t.face([[-.09, 0, 0], [.09, 0, 0], [0, .42 + R() * .2, .16]], '#5a8656', [0, .1, -1]), { ry: j * 1.6 + R() }); }); }

  for (const g of G) if (g.pos.length) add(g.mesh(mats.world));
  // words
  const put = (m, x, y, z, ry) => { m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); return add(m); };
  const over = (s, lines, ink) => { const f = frame(s); put(sign(lines, { w: 9.4, h: 1.45, ink }), f.p.x - f.t.x * .24, 6.45, f.p.z - f.t.z * .24, f.yaw + Math.PI); };
  over(EXIT, ['THANK YOU FOR', 'DRIVING SLOWLY']); over(GATE.s, ['ALL VEHICLES', 'MUST STOP'], '#fbd34a');
  for (const [i, s] of names) if (SHOPS[i]) { const f = frame(s), [x, z] = spot(s, -(EDGE + WALK + 1.6) + .16); put(sign(SHOPS[i], { w: 5.3, h: 1.2 }), x, 4.45, z, Math.atan2(f.l.x, f.l.z)); }
  { const s = JUMP.s - 9, f = frame(s), p = at(s, -(EDGE + 1.5)), y = f.yaw + Math.PI - .2, g = new Geo(); post(g, p.x, .2, p.z, 3.1); g.at(p.x, 3.3, p.z, q => q.box(2.7, 1.75, .1, '#fbd34a', { c: .03 }), { ry: y }); add(g.mesh(mats.world)); put(sign(['MEN AT', 'TEA'], { w: 2.5, h: 1.6, ink: T.ink, paper: '#fbd34a' }), p.x + Math.sin(y) * .07, 3.3, p.z + Math.cos(y) * .07, y); }
  { const s = GATE.s + 26, f = frame(s), p = at(s, -(EDGE + 1.5)), y = f.yaw + Math.PI - .2, g = new Geo(); post(g, p.x, .2, p.z, 3.0); g.at(p.x, 3.2, p.z, q => q.box(2.5, 1.65, .1, T.white, { c: .03 }), { ry: y }); add(g.mesh(mats.world)); put(sign(['SPEED', 'LIMIT 10'], { w: 2.35, h: 1.5, ink: '#d3202a', paper: T.white }), p.x + Math.sin(y) * .07, 3.2, p.z + Math.cos(y) * .07, y); }
  for (const a of [1.72, -.5]) put(sign(['NO WATER TODAY', 'ASK THE POODLE'], { w: 9.2, h: 2.5, ink: T.white, paper: T.royal }), TANK[0] + Math.sin(a) * 5.72, 15.1, TANK[1] + Math.cos(a) * 5.72, a);
  // the barrier: half the road at a time
  const arms = [1, -1].map((k) => { const m = arm(mats), p = at(GATE.s, k * (ROAD + .55), GATE.y), f = frame(GATE.s); m.position.copy(p); m.rotation.set(0, f.yaw + (k > 0 ? 0 : Math.PI), 0, 'YXZ'); root.add(m); return { m, k, a: 0 }; });
  for (const [s, q] of [[TUNNEL.in, -1], [TUNNEL.out, 1]]) { const f = frame(s), p = at(s, 0).addScaledVector(f.t, q * .3 + q * .58); put(sign(['BASEMENT PARKING'], { w: 9.6, h: 1.15 }), p.x, TUNNEL.roof + .92, p.z, f.yaw + (q < 0 ? Math.PI : 0)); }
  { const g = new Geo(), p = at(15, 7.0, 0, PARK), y = frame(15, PARK).yaw + Math.PI - .25; for (const k of [-1.1, 1.1]) post(g, p.x + Math.cos(y) * k, 0, p.z - Math.sin(y) * k, 2.9); g.at(p.x, 2.55, p.z, q => q.box(3.3, 1.7, .1, T.white, { c: .03 }), { ry: y }); add(g.mesh(mats.world)); put(sign(['NO PETS', 'ALLOWED'], { w: 3.1, h: 1.5, ink: T.white, paper: '#d3202a' }), p.x + Math.sin(y) * .07, 2.55, p.z + Math.cos(y) * .07, y); }
  if (logo) root.add(banner(0, logo, mats));

  // the washing: each sheet hangs from its line and moves when something goes through it
  const sheets = [];
  for (let i = 0; i < SHEETS.n; i++) {
    const s = SHEETS.s + i * SHEETS.gap, f = frame(s), g = new Geo(), a = at(s, -(EDGE + .7)), b = at(s, EDGE + .7), H = 4.75;
    post(g, a.x, 0, a.z, H + .2, T.brown); post(g, b.x, 0, b.z, H + .2, T.brown); const sag = (u) => H - .35 * Math.sin(u * Math.PI);
    g.tube(Array.from({ length: 7 }, (_, j) => { const u = j / 6; return [a.x + (b.x - a.x) * u, sag(u), a.z + (b.z - a.z) * u]; }), .035, 4, T.ink, { up: [0, 0, 1], cap: false }); add(g.mesh(mats.world));
    const geo = sheetGeo(i), fade = { value: 1 }, m = new THREE.Mesh(geo, withFade(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), fade)), c = at(s, -2.75); m.position.set(c.x, H - .32 - 1.62, c.z); m.rotation.y = f.yaw; root.add(m);
    sheets.push({ s, mesh: m, fade, x: c.x, z: c.z, nx: f.t.x, nz: f.t.z, base: geo.attributes.position.array.slice(), hit: 0, phase: i * 1.7 });
  }
  // the cow is one piece: it never moves while you are looking
  const cg = new Geo(); cow(cg, 0, 0, 0); const cowFade = { value: 1 }, cowMesh = cg.mesh(withFade(mats.world.clone(), cowFade)); root.add(cowMesh);
  // the autos are solid, so each one is a piece of its own and can step out of the way of a face. two wheels up on the kerb
  const ag = new Geo(); auto(ag, 0, 0, 0, 0); const body = ag.build(), back = sign(['NO PETS', 'NO CHANGE'], { w: 1.56, h: .74, ink: T.ink, paper: '#fbd34a' });
  const autos = AUTOS.map((a) => { const fade = { value: 1 }, m = new THREE.Mesh(body, withFade(mats.world.clone(), fade)), b = new THREE.Mesh(back.geometry, withFade(back.material.clone(), fade)), kerb = Math.abs(a.off) < 6; m.castShadow = m.receiveShadow = true; b.position.set(0, 1.93, -1.66); b.rotation.y = Math.PI; m.add(b); m.position.set(a.x, kerb ? .13 : .26, a.z); m.rotation.set(0, a.h, kerb ? Math.sign(a.off) * .147 : 0, 'YXZ'); root.add(m); return { m, fade, x: a.x, z: a.z }; });
  return {
    root, cow: cowMesh, cowFade, autos, sheets,
    tick(t, dt, race) {
      if (race) for (const o of arms) { const free = race.gate.up[o.k > 0 ? 0 : 1] - race.t, want = free > 0 ? 1.15 : pole(race.t, o.k); o.a += (want - o.a) * Math.min(1, dt * (free > 0 ? 26 : 16)); o.m.rotation.z = -o.a * 1.36 + (free > 1.6 ? Math.sin(t * 38) * .05 * (free - 1.6) : 0); }
      for (const h of sheets) {
        h.hit = Math.max(0, h.hit - dt * 1.1); const p = h.mesh.geometry.attributes.position, b = h.base;
        for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], low = (1.65 - y) / 3.3; p.array[i * 3 + 2] = low * (Math.sin(t * 1.6 + x * 1.1 + h.phase) * .13 + Math.sin(x * 2.2 + h.phase) * .10) + h.hit * h.hit * low * (2.6 + Math.sin(t * 19 + x * 2) * .5); p.array[i * 3 + 1] = y + h.hit * h.hit * low * 1.1; }
        p.needsUpdate = true;
      }
    },
  };
}
// a white bedsheet: soft folds and one woven border, painted on
function sheetGeo(seed) {
  const geo = new THREE.PlaneGeometry(4.5, 3.3, 12, 6).toNonIndexed(), p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), tone = ['#f7f3ea', '#e9edf5', '#f7f3ea', '#dde4ef'], band = [T.sky, T.pink, T.lavender][seed % 3];
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, f = Math.floor((x + 2.25) / .375); c.set(y < -1.1 ? band : tone[(f * 3 + seed) % 4]); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo;
}
// a check for the desk: how close does any tower come to the lap
export function towerGaps() { return TOWERS.map(([x, z, ry, w, d], i) => { let m = 1e9, ms = 0; for (const [P, ex] of [[MAIN, 0], [PARK, 1]]) for (let j = 0; j < P.n; j++) { const dx = P.X[j] - x, dz = P.Z[j] - z, c = Math.cos(ry), n = Math.sin(ry), u = Math.max(0, Math.abs(dx * c - dz * n) - w / 2), v = Math.max(0, Math.abs(dx * n + dz * c) - d / 2), g = Math.hypot(u, v); if (g < m) { m = g; ms = ex ? 'park ' + j : j; } } return [i, +m.toFixed(1), ms]; }); }
