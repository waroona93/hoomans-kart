// Draws a round in the visitor parking. Like view.js it only looks: the rules never hear from it.
import * as THREE from '../../vendor/three/three.module.js';
import { buildArena, edge, SEAT, MIDDLE, PAINT } from './arena.js';
import { makeDamage, dentCar } from './damage.js';
import { warm } from './warm.js';
import { makeShards, makeBars, makeRings, makeStars, makeMarks, makeAim, guard, hides, STAGE } from './effects.js';
import { stareAt, turnWheels } from './racers.js';
import { withFade } from './heads.js';
import { TILE as T } from './look.js';
import { IDS } from '../sim/pets.js';
import { RING, HALF, clear, floor, wall } from '../sim/arena.js';
import { TOP, LINE } from '../sim/wreck.js';
import { DRIFT } from '../sim/race.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), S3 = new THREE.Vector3(), AX = new THREE.Vector3(), E = new THREE.Euler();
const STUFFING = { chair: ['#b4402f', '#93321f'], parcel: ['#d3a56a', T.cream, T.white], plant: [T.stripe, '#4c7a4c', T.brown], board: [T.white, '#b4402f', T.royal], tyre: [T.ink, '#3d404c'], bucket: [T.royal, T.sky] };
const PETS_OUT = 4.4, GONE = 5.7;                                          // seconds a pet sits by its kart before it finds the wall, and the kart is swept up

export async function createWreckView(c, breathe = async () => {}) {
  const { renderer, scene, stage, mats, camera, chalk, puffs, shadows, items, lying, boxes, balls, vacs, flying, screams, rope, long, racer, foam } = c;
  const park = await buildArena(mats, c.logo, breathe); scene.add(park.root);
  const harm = makeDamage(mats), shards = makeShards(scene), bars = makeBars(scene), rings = makeRings(scene), stars = makeStars(scene), aim = makeAim(scene), marks = makeMarks(scene, 460);
  const pieces = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(items.tape.geometry, mats.toy); m.visible = false; scene.add(m); return m; });
  const lineMat = new THREE.MeshBasicMaterial({ color: T.ink, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), lines = new Map(), seats = edge(SEAT.out);
  // everything a kart might need, made before the first hit
  const prep = (m) => {
    const u = m.userData; if (u.kit) return u.kit;
    const fade = { value: 1 }, [hw, hl, top, mz] = harm.half(m), can = new THREE.Mesh(items.can.geometry, u.toy), tape = new THREE.Mesh(harm.tape(m), u.toy), heap = new THREE.Mesh(harm.heap(m), withFade(mats.toy.clone(), fade));
    can.position.set(0, .92, mz + hl + .4); can.visible = tape.visible = heap.visible = false; u.chassis.add(can, tape); scene.add(heap); for (const n of [1, 2, 3]) { harm.shell(m, n); harm.bit(m, n); } harm.sitter(m); harm.paint(m);
    return u.kit = { can, tape, heap, fade, hw, hl, top };
  };
  for (const id of IDS) { prep(racer(id, false)); await breathe(); }
  // the broken shapes too, so that nothing is new in the middle of a crash
  const spare = new THREE.Group(); for (const id of IDS) { const m = racer(id, false), u = m.userData; for (const n of [1, 2, 3]) spare.add(new THREE.Mesh(harm.shell(m, n), u.toy), new THREE.Mesh(harm.bit(m, n), mats.toy)); spare.add(new THREE.Mesh(harm.sitter(m), mats.toy)); }
  scene.add(spare); await warm(scene, camera, chalk, breathe); scene.remove(spare);

  let race = null, rec = [], you = null, cam = null, shake = 0, calmT = 0, now0 = 0, was = [], taken = []; const kick = { x: 0, z: 0, vx: 0, vz: 0 }, feel = { hold: 0, slow: 0, rate: .3 };

  function start(r) {
    race = r; you = r.you >= 0 ? r.karts[r.you] : r.karts[0]; park.root.visible = true; stage.aim(0, 0, HALF + 22); renderer.shadowMap.needsUpdate = true;
    marks.clear(); shards.clear(); stars.clear(); aim.clear(); taken = []; for (const m of lines.values()) { scene.remove(m); m.geometry.dispose(); } lines.clear(); for (const m of pieces) m.visible = false;
    rec = r.karts.map((k) => {
      const m = racer(k.id, k.i === r.you), kit = prep(m), u = m.userData; m.visible = true; m.scale.setScalar(1); u.shell.geometry = harm.shell(m, 0); u.shell.visible = true; u.pivot.position.set(...u.def.neck); u.fade.value = kit.fade.value = 1; kit.can.visible = kit.tape.visible = kit.heap.visible = false;
      return { m, u, kit, stage: 0, x: k.x, y: k.y, z: k.z, H: k.H, h: k.h, lx: 0, lz: 0, flip: 0, cx: k.x, cy: k.y, cz: k.z, ch: k.h, cH: k.H, tilt: 0, rear: 0, sag: 0, sq: 0, vsq: 0, roll: 0, lean: 0, headS: 1, hp: k.hp, hit: 0, puff: 0, smoke: 0, long: 0, out: null, top: u.def.neck[1] + u.head.position.y + u.head.userData.halfHeight };
    });
    park.cars.forEach((q) => { q.mesh.geometry.attributes.position.array.set(q.fresh); dentCar(q.mesh, 99, 99, 99, 0); q.lamps.visible = false; });
    boxes.count = r.boxes.length; r.boxes.forEach(b => { b.pop = 1; }); was = r.cars.map(o => [o.x, o.z, o.H]); cam = null; shake = 0; feel.hold = feel.slow = 0; kick.x = kick.z = kick.vx = kick.vz = 0; park.zone.visible = false;
  }
  function stop() { park.root.visible = false; aim.clear(); for (const m of lines.values()) scene.remove(m); lines.clear(); marks.clear(); shards.clear(); stars.clear(); bars.begin(camera); bars.end(); rings.begin(); rings.end(); for (const m of pieces) m.visible = false; for (const r of rec) { const { u, kit, m } = r; u.shell.geometry = harm.shell(m, 0); u.pivot.position.set(...u.def.neck); m.quaternion.identity(); u.chassis.rotation.set(0, 0, 0); for (const w of u.wheels) { w.mesh.visible = true; } kit.can.visible = kit.tape.visible = kit.heap.visible = false; } race = null; rec = []; }
  const before = () => { race.karts.forEach((k, i) => { const r = rec[i]; r.x = k.x; r.y = k.y; r.z = k.z; r.H = k.H; r.h = k.h; r.lx = k.lx; r.lz = k.lz; r.flip = k.flip; }); race.cars.forEach((o, i) => { was[i][0] = o.x; was[i][1] = o.z; was[i][2] = o.H; }); };

  /* ---------- things that happen ---------- */
  const star = (x, y, z, s) => { const dx = x - camera.position.x, dz = z - camera.position.z, l = Math.hypot(dx, dz) || 1; stars.add(x + dx / l * (1.1 + s * .2), y + s * .1, z + dz / l * (1.1 + s * .2), s); };
  const jolt = (much, nx = 0, nz = 0) => { shake = Math.max(shake, Math.min(.62, much)); kick.vx += nx * much * 17; kick.vz += nz * much * 17; };
  const freeze = (s) => { feel.hold = Math.max(feel.hold, s); }, slow = (s, rate) => { if (feel.slow <= 0 || rate <= feel.rate) feel.rate = rate; feel.slow = Math.max(feel.slow, s); };
  function event(e) {
    const k = e.k >= 0 ? race.karts[e.k] : null, r = k && rec[e.k], mine = k === you, by = e.by >= 0 ? race.karts[e.by] : null, yours = by === you, live = race.you >= 0, ours = live && (mine || yours);
    const X = e.x ?? k?.x, Z = e.z ?? k?.z, near = X == null || Math.hypot(X - you.x, Z - you.z) < 54; if (!near && e.type !== 'stage' && e.type !== 'wreck' && e.type !== 'alarm') return; const y = k ? k.y : 0;
    switch (e.type) {
      case 'go': for (const q of race.karts) puffs.burst(q.x, .3, q.z, 3, { col: T.cream, r: .3, sp: 2 }); break;
      case 'burst': puffs.burst(k.x - Math.sin(k.H) * 1.2, y + .4, k.z - Math.cos(k.H) * 1.2, 5 + e.n * 2, { cols: [STAGE[e.n], T.white], r: .28 + e.n * .05, sp: 4, up: 2.5 }); r.vsq = -3; break;
      case 'jump': r.vsq = 3.4; break;
      case 'wind': puffs.burst(k.x - k.s * 1.2, y + .2, k.z - k.c * 1.2, 5, { col: T.cream, r: .26, sp: 3, up: 1.2 }); r.headS = 1.22; break;
      case 'dash': puffs.burst(k.x - k.s * 1.2, y + .3, k.z - k.c * 1.2, 9, { cols: [T.cream, T.white], r: .34, sp: 6, up: 1.6 }); r.vsq = -3.5; r.headS = 1.12; if (mine) { kick.vx -= k.s * 5; kick.vz -= k.c * 5; } break;
      case 'land': r.vsq = -Math.min(8, 3 + e.hard * .5); puffs.burst(k.x, y + .15, k.z, 5 + Math.min(7, e.hard), { col: T.cream, r: .32, sp: 3 + e.hard * .3, up: 1 }); if (mine) jolt(.08 + e.hard * .018); break;
      case 'wall': case 'cow': if (e.hard > 4 || e.type === 'cow') { puffs.burst(X, y + .6, Z, 4, { col: T.white, r: .2, sp: 4 }); if (e.hard > 8) shards.sparks(X, y + .5, Z, 6, e.nx || 0, e.nz || 0); r.vsq -= Math.min(4, (e.hard || 6) * .3); if (mine) jolt(.05 + (e.hard || 6) * .016, e.nx || 0, e.nz || 0); } break;
      case 'scrape': if (Math.random() < .4) shards.sparks(X, y + .35, Z, 2, 0, 0, 4); break;
      case 'knock': if (e.hard > 4) { puffs.burst(X, y + .8, Z, 3, { col: T.white, r: .16, sp: 4 }); if (e.hard > 9) shards.sparks(X, y + .8, Z, 5, 0, 0); if (mine || e.o === you.i) jolt(.04 + e.hard * .012); } break;
      case 'slam': case 'ram': case 'bat': {
        const n = e.n || 12, s = clamp(n / 34, .22, 1.3), nx = e.nx || 0, nz = e.nz || 0, paint = harm.paint(r.m);
        shards.burst(X, y + .9, Z, Math.round(3 + s * 12), { paint, dx: nx * .5, dz: nz * .5, sp: 4 + s * 5, up: 4 + s * 4, size: .7 + s * .5 }); if (s > .4) shards.sparks(X, y + .8, Z, Math.round(s * 9), nx, nz, 9);
        puffs.burst(X, y + .5, Z, Math.round(3 + s * 5), { cols: [T.cream, T.white], r: .18 + s * .16, sp: 4 + s * 4, up: 1.6 }); star(X, y + 1.15, Z, 1.5 + s * 2.6); r.vsq -= 2 + s * 5; r.hit = 1; r.headS = 1 + s * .16; if (by) rec[e.by].vsq -= 1.5 + s * 2;
        if (ours) { jolt((mine ? .16 : .1) + s * .34, mine ? nx : nx * .5, mine ? nz : nz * .5); if (n > 7) freeze(.025 + s * .055); if (yours && e.over && now0 > calmT) { calmT = now0 + 7; slow(.2, .32); } } break;
      }
      case 'flung': puffs.burst(k.x, y + 1, k.z, 10, { cols: ['#fbd34a', T.white, T.pink], r: .26, sp: 7, up: 4, g: 8 }); star(k.x, y + 1.4, k.z, 3.4); r.vsq = -5; r.hit = 1; if (ours) { jolt(mine ? .42 : .2, e.nx * .8, e.nz * .8); freeze(.04); } break;
      case 'signed': r.vsq = -5; puffs.burst(k.x, y + 1.5, k.z, 9, { cols: [T.white, T.royal], r: .2, sp: 5, up: 4, g: 8 }); if (mine) jolt(.24); break;
      case 'blown': puffs.burst(k.x, y + .8, k.z, 5, { cols: [T.white, T.sky], r: .2, sp: 6, up: 1.5 }); r.hit = 1; if (mine) jolt(.2); break;
      case 'squash': r.vsq = -8; puffs.burst(k.x, y + 1.4, k.z, 6, { col: T.white, r: .22, sp: 5 }); if (ours) jolt(.3); break;
      case 'alarm': { const q = race.cars[e.n], d = park.cars[e.n], dx = X - q.x, dz = Z - q.z, col = PAINT[e.n] || '#a7adba'; dentCar(d.mesh, clamp(dx * q.c - dz * q.s, -1.3, 1.3), .85, clamp(dx * q.s + dz * q.c, -2.75, 2.75), .34, e.roof); d.hit = 1; shards.burst(X, e.roof ? 1.7 : 1, Z, e.roof ? 16 : 9, { paint: [col, T.white, '#a9daf6', '#a9daf6'], sp: 5, up: 6, size: .8 }); star(X, e.roof ? 2 : 1.2, Z, 2.6); if (mine) { jolt(e.roof ? .34 : .2); freeze(.03); } break; }
      case 'smash': shards.burst(X, .7, Z, 7, { paint: STUFFING[e.kind], sp: 3 + e.v * .3, up: 5, size: .9 }); puffs.burst(X, .4, Z, 4, { cols: e.kind === 'bucket' ? [T.sky, T.white] : [T.cream], r: .2, sp: 4, g: e.kind === 'bucket' ? 9 : 0 }); if (mine) jolt(.07); break;
      case 'stage': puffs.burst(k.x, y + 1, k.z, 7, { cols: [T.white, '#8e95a8'], r: .3, sp: 5, up: 3 }); if (mine) jolt(.24); break;
      case 'mend': if (e.n > 4) puffs.burst(k.x, y + .8, k.z, 8, { cols: [T.white, T.cream, T.sky], r: .2, sp: 4, up: 4 }); r.headS = 1.12; break;
      case 'wreck': {
        const paint = harm.paint(r.m); shards.burst(k.x, y + 1, k.z, 30, { paint, sp: 9, up: 9, size: 1.35, life: 4 }); shards.burst(k.x, y + .6, k.z, 4, { paint: [T.ink], sp: 8, up: 10, size: 2.2, life: 4 }); shards.sparks(k.x, y + 1, k.z, 16, 0, 0, 13);
        puffs.burst(k.x, y + .5, k.z, 16, { cols: [T.cream, T.white, '#8e95a8'], r: .5, sp: 9, up: 2.4, life: .8 }); puffs.burst(k.x, y + 1.4, k.z, 9, { cols: ['#4b4f60', T.slate], r: .55, sp: 3, up: 5, life: 1.1, drag: 1 }); star(k.x, y + 1.5, k.z, 6.4); leave(k, r);
        if (live && (mine || yours)) { jolt(.55); freeze(.09); slow(mine ? 1.0 : .62, mine ? .22 : .3); } else jolt(clamp(.4 - Math.hypot(k.x - you.x, k.z - you.z) * .012, 0, .4)); break;
      }
      case 'last': slow(1.1, .25); puffs.burst(k.x, y + 1, k.z, 14, { cols: [T.pink, T.sky, T.tan, T.lavender], r: .22, sp: 7, up: 7, g: 11, life: 1 }); break;
      case 'splash': puffs.burst(X, y + 1, Z, 18, { cols: ['#8fcdf2', T.sky, T.white], r: .3, sp: 8, up: 6, g: 13, life: .7 }); if (mine) jolt(.2); break;
      case 'hit': puffs.burst(k.x, y + .9, k.z, 10, { cols: e.how === 'poop' ? [T.brown, '#7d4027'] : e.how === 'ball' ? [T.white, T.cream] : e.how === 'soap' ? [T.white, '#cfe6fa', T.sky] : [T.slate, T.white], r: .3, sp: 6, up: 4, g: 9 }); shards.burst(k.x, y + .9, k.z, 6, { paint: harm.paint(r.m), sp: 5 }); if (mine) jolt(.36); break;
      case 'blocked-hit': puffs.burst(k.x, y + 1.8, k.z, 8, { cols: [T.white, T.royal], r: .24, sp: 6, up: 4, g: 9 }); break;
      case 'reflect': puffs.burst(X, y + 1, Z, 9, { cols: [T.white, '#b4402f', T.tan], r: .24, sp: 7, up: 3 }); star(X, y + 1.2, Z, 2.6); break;
      case 'shoved': puffs.burst(k.x, y + .4, k.z, 4, { col: T.cream, r: .28, sp: 4 }); r.hit = 1; if (mine) jolt(.3); break;
      case 'crossed': r.vsq = -4; if (mine) jolt(.25); break;
      case 'box': puffs.burst(X, .9, Z, 7, { cols: ['#cfd5d7', T.tan, T.white], r: .2, sp: 5, up: 5, g: 13 }); break;
      case 'eat': case 'scrap': { const f = flying.find(f => f.t >= 1) || flying[0]; f.t = 0; f.x = X; f.z = Z; f.k = e.k; r.headS = 1.16; break; }
      case 'pick': r.headS = 1.1; break;
      case 'oops': puffs.burst(k.x, y + 1.6, k.z, 6, { cols: [T.white, T.tan], r: .2, sp: 4, up: 5, g: 12 }); break;
      case 'ready': r.headS = 1.18; break;
      case 'power': r.headS = 1.3; puffs.burst(k.x, y + .5, k.z, 12, { cols: [T.white, T.pink, T.sky], r: .3, sp: 7, up: 2.5 }); if (k.id === 'husky') { screams.forEach((s, i) => { s.t = -.02 * (i % 3); s.x = k.x; s.z = k.z; s.i = i; }); jolt(mine ? .3 : .2); } break;
      case 'vacuum-off': puffs.burst(X, 1, Z, 8, { cols: [T.slate, T.white], r: .3, sp: 5 }); break;
      case 'bounce': puffs.burst(X, .8, Z, 3, { col: T.white, r: .14, sp: 3 }); break;
    }
  }
  // the kart carries on without it. The pet sits down where it was
  function leave(k, r) {
    const v = Math.hypot(k.vx, k.vz), a0 = v > 3 ? Math.atan2(-k.vx, -k.vz) : Math.atan2(camera.position.x - k.x, camera.position.z - k.z); let x = k.x, z = k.z;
    for (let i = 0; i < 9; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .75, px = k.x + Math.sin(a) * 2.7, pz = k.z + Math.cos(a) * 2.7; if (clear(px, pz, .9, 0, race.cars)) { x = px; z = pz; break; } }
    let best = 0, near = 1e9; seats.forEach(([sx, sz], i) => { const d = (sx - x) ** 2 + (sz - z) ** 2; if (d < near && taken.every(t => Math.hypot(t[0] - sx, t[1] - sz) > 2.6)) { near = d; best = i; } }); taken.push(seats[best]);
    r.out = { t: 0, fx: k.x, fy: k.y + r.u.def.rest, fz: k.z, x, z, ry: Math.atan2(camera.position.x - x, camera.position.z - z), seat: seats[best], landed: false };
    r.u.shell.geometry = harm.sitter(r.m); r.u.shell.visible = true; r.kit.can.visible = r.kit.tape.visible = false; r.u.cone.visible = false; for (const w of r.u.wheels) w.mesh.visible = false;
  }

  /* ---------- karts ---------- */
  function drive(k, r, alpha, dt, now, t) {
    const { m, u, kit } = r, mine = k === you, x = lerp(r.x, k.x, alpha), y = lerp(r.y, k.y, alpha), z = lerp(r.z, k.z, alpha), H = r.H + turn(r.H, k.H) * alpha, flip = Math.abs(k.flip - r.flip) > .5 ? k.flip : lerp(r.flip, k.flip, alpha), s = Math.sin(H), co = Math.cos(H);
    r.cx = x; r.cy = y; r.cz = z; r.cH = H; r.ch = r.h + turn(r.h, k.h) * alpha;
    if (r.stage !== k.stage) { r.stage = k.stage; u.shell.geometry = harm.shell(m, Math.min(3, k.stage)); }
    r.vsq += (-r.sq * 260 - r.vsq * 15) * dt; r.sq = clamp(r.sq + r.vsq * dt, -.3, .3); r.headS += (1 - r.headS) * Math.min(1, dt * 7); r.hit = Math.max(0, r.hit - dt * 3.5);
    // up the door on the bricks, and off the end of it
    const slope = k.air ? clamp(k.vy * -.03, -.35, .3) : -Math.atan((floor(x + s * .9, z + co * .9) - floor(x - s * .9, z - co * .9)) / 1.8); r.tilt += (clamp(slope, -.5, .5) - r.tilt) * Math.min(1, dt * (k.air ? 5 : 14));
    Q.setFromEuler(E.set(r.tilt, H, 0, 'YXZ')); V.set(0, 0, 0);
    if (flip) { AX.set(k.fz, 0, -k.fx).normalize(); Q2.setFromAxisAngle(AX, flip * Math.PI * 2); Q.premultiply(Q2); V.set(0, 1.15, 0).applyQuaternion(Q2); V.set(-V.x, 1.15 - V.y, -V.z);
      const q = Math.cos(flip * Math.PI * 2); V.y += Math.max(0, floor(x, z) + .2 - y - 1.15 + (q < 0 ? (r.top - 1.15) * -q : 1.15 * q) - (q < 0 ? 0 : 1.15 * q)); }                       // upside down it still keeps its head off the ground
    m.position.set(x + V.x, y + V.y, z + V.z); m.quaternion.copy(Q);
    // the body leans the way it was thrown; the wheels stay where they are
    const lx = lerp(r.lx, k.lx, alpha), lz = lerp(r.lz, k.lz, alpha), side = lx * co - lz * s, ahead = lx * s + lz * co, rush = Math.min(1, k.v / 14), bad = k.stage;
    r.roll += (clamp(k.steer * .05 + k.drift * -.11, -.2, .2) - r.roll) * Math.min(1, dt * 8);
    r.rear += ((k.wind > 0 ? -.34 + Math.sin(now * 70) * .05 : k.dash > 0 ? .09 : 0) - r.rear) * Math.min(1, dt * (k.wind > 0 ? 11 : 16));
    const b = u.chassis; b.position.y = Math.abs(Math.sin(now * 17 + k.i * 2)) * (.01 + bad * .012) * rush; b.rotation.z = r.roll - side * .62 + (bad > 1 ? Math.sin(now * 21 + k.i) * .014 * bad * rush : 0) + (k.zoom > 0 ? Math.sin(now * 40) * .05 : 0); b.rotation.x = ahead * .62 + (k.boost > 0 || k.zoom > 0 ? -.07 : 0) + r.rear; b.scale.set(1 - r.sq * .45, 1 + r.sq, 1 - r.sq * .45);
    r.sag += ((k.id === 'dachshund' && bad > 2 ? 1 : 0) - r.sag) * Math.min(1, dt * 9); b.position.y -= r.sag * .14; b.rotation.x -= r.sag * .12;      // no wheels left at the back, so that board drags
    for (const w of u.wheels) w.mesh.visible = !(w.n && w.n <= bad); turnWheels(u, dt, k.vx * s + k.vz * co, k.steer * .42, { wob: bad > 2 ? .14 : 0, hard: k.id === 'cocker' && k.active > 0 });
    kit.can.visible = k.can > 0; kit.tape.visible = k.taped > 0; u.cone.visible = k.cone;
    // long: nose to tail across half the parking, going round
    const lon = k.id === 'dachshund' && k.active > 0; r.long += ((lon ? 1 : 0) - r.long) * Math.min(1, dt * 9); const L = r.long > .03 && k.id === 'dachshund'; u.shell.visible = !L; if (L) for (const w of u.wheels) w.mesh.visible = false;
    if (L) { long.visible = true; long.position.copy(m.position); long.quaternion.setFromAxisAngle(U, H - Math.PI / 2); long.scale.set(.25 + .75 * r.long, 1, 1); u.pivot.position.set(0, long.userData.neck[1], long.userData.neck[0] * long.scale.x); } else u.pivot.position.set(...u.def.neck);
    if (k.id === 'persian' && k.active > 0) { rope.visible = true; rope.position.set(x, y, z); rope.rotation.y = now * 1.3; const q = Math.min(1, (k.pet.arena.secs - k.active) * 5, k.active * 5); rope.scale.set(.6 + .4 * q, q, .6 + .4 * q); }
    u.head.scale.setScalar(r.headS * (k.id === 'husky' && k.active > 0 ? 1.12 + Math.sin(now * 55) * .05 : 1));
    const gy = floor(x, z), high = clamp(1 - (y - gy) * .13, .45, 1); if (L) shadows.add(x, gy, z, H, 0, .7, 4.9 * long.scale.x); else shadows.add(x, gy, z, H, k.air ? 0 : r.tilt, (kit.hw + .2) * high, (u.def.length * .5 + .35) * high);
    r.hp += (k.hp - r.hp) * Math.min(1, dt * 10);
    trail(k, r, x, y, z, H, dt, mine, now);
  }
  function trail(k, r, x, y, z, h, dt, mine, now) {
    const sn = Math.sin(h), cs = Math.cos(h), bx = x - sn * 1.05, bz = z - cs * 1.05, lx = cs * .92, lz = -sn * .92, skid = !k.air && !k.flip && (Math.abs(k.slip) > 3.6 || k.drift) && k.v > 3, i = k.i * 2;
    if (skid) { marks.lay(i, bx + lx, y, bz + lz, k.d); marks.lay(i + 1, bx - lx, y, bz - lz, k.d); } else { marks.lift(i); marks.lift(i + 1); }
    // your own smoke stays low: it is not allowed near the face
    r.smoke -= dt; if (k.stage > 1 && r.smoke < 0 && !k.flip) { r.smoke = k.stage > 2 ? .085 : .19; const a = Math.random() - .5; if (mine) puffs.add(bx + lx * a * 2, y + .35, bz + lz * a * 2, { vx: -sn * 3 + a, vz: -cs * 3 + a, vy: .5, r: .22, life: .6, col: k.stage > 2 ? '#4b4f60' : '#9aa2b4', grow: 1.7 }); else puffs.add(x - sn * .5 + a, y + 1.1, z - cs * .5 - a, { vx: a, vz: a, vy: 2.6, r: .27, life: .85, col: k.stage > 2 ? '#4b4f60' : '#9aa2b4', grow: 2, drag: .7 }); }
    r.puff -= dt; if (r.puff > 0 || k.air) return; const back = { vx: -sn * 2, vz: -cs * 2 };
    if (k.zoom > 0 || k.boost > 0) { r.puff = .035; const s = Math.random() < .5 ? .6 : -.6; puffs.add(bx + lx * s, y + .4, bz + lz * s, { ...back, vy: 1, r: .26, life: .32, col: k.zoom > 0 ? [T.ginger, T.white, '#fbd34a'][Math.random() * 3 | 0] : Math.random() < .6 ? '#ff8a3c' : T.white, grow: .6 }); }
    else if (k.drift) { r.puff = mine ? .035 : .07; let n = 0; while (n < 3 && k.held >= DRIFT[n]) n++; for (const s of [-1, 1]) puffs.add(bx + lx * s, y + .18, bz + lz * s, { vy: .9 + n * .4, r: .17 + n * .05, life: .34 + n * .04, col: n ? STAGE[n] : T.cream, grow: 1.6 }); }
    else if (k.ground === 1 && k.v > 4) { r.puff = .045; puffs.add(bx, y + .2, bz, { vx: (Math.random() - .5) * 6, vz: (Math.random() - .5) * 6, vy: 4, g: 12, r: .22, life: .45, col: Math.random() < .5 ? T.sky : T.white }); }
    else if (skid && Math.abs(k.slip) > 5) { r.puff = .05; puffs.add(bx + lx * (Math.random() - .5) * 2, y + .2, bz + lz * (Math.random() - .5) * 2, { vy: .8, r: .22, life: .5, col: T.cream, grow: 1.8 }); }
    else if (k.id === 'cocker' && k.active > 0) { r.puff = .025; const a = k.h + (Math.random() - .5) * .6, v = 15 + Math.random() * 9; puffs.add(x + Math.sin(k.h) * 1.7, y + .7 + Math.random() * .9, z + Math.cos(k.h) * 1.7, { vx: Math.sin(a) * v + k.vx, vz: Math.cos(a) * v + k.vz, vy: .3, r: .14 + Math.random() * .12, life: .55, col: Math.random() < .6 ? T.white : T.sky, grow: 1.4 }); }
    else if (k.id === 'poodle' && k.active > 0) { r.puff = .05; puffs.add(x + (Math.random() - .5) * 2, y + 1.3, z + (Math.random() - .5) * 2, { vx: k.vx * .4, vz: k.vz * .4, vy: 2.4 + Math.random() * 1.6, r: .14 + Math.random() * .14, life: .8, col: Math.random() < .5 ? T.white : '#cfe6fa', grow: .7 }); }
    else if (k.id === 'rottweiler' && k.active > 0) { r.puff = .05; const a = Math.random() * 6.283; puffs.add(x + Math.sin(a) * 1.5, y + .5, z + Math.cos(a) * 1.5, { vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: 3, g: 7, r: .22, life: .42, col: Math.random() < .5 ? '#d3202a' : T.white }); }
    else if (k.id === 'indie' && k.active > 0) { r.puff = .06; puffs.add(bx, y + .3, bz, { ...back, vy: 1.6, r: .2, life: .45, col: T.tan }); }
  }
  // no kart. It sits, and it looks at you
  function sit(k, r, alpha, dt, now) {
    const o = r.out, { m, u, kit } = r, hp = kit.heap; o.t += dt; r.hp = 0;
    hp.visible = o.t < GONE; if (hp.visible) { const hx = lerp(r.x, k.x, alpha), hz = lerp(r.z, k.z, alpha); hp.position.set(hx, Math.max(0, lerp(r.y, k.y, alpha)), hz); hp.rotation.set(.05, r.H + turn(r.H, k.H) * alpha, .09, 'YXZ'); kit.fade.value = clamp((GONE - o.t) * 1.6, 0, 1); shadows.add(hx, 0, hz, hp.rotation.y, 0, kit.hw + .2, kit.hl + .2); r.smoke -= dt; if (r.smoke < 0 && o.t < 4.6) { r.smoke = .12; puffs.add(hx + (Math.random() - .5) * .9, .7, hz + (Math.random() - .5) * .9, { vy: 2.8, r: .3, life: 1.1, col: Math.random() < .5 ? '#4b4f60' : T.slate, grow: 2.2, drag: .6 }); } }
    let x = o.x, y = 0, z = o.z; const hop = .66;
    if (o.t < hop) { const q = o.t / hop; x = lerp(o.fx, o.x, q); z = lerp(o.fz, o.z, q); y = lerp(o.fy, 0, q) + Math.sin(q * Math.PI) * 2.4; }
    else if (!o.landed) { o.landed = true; r.vsq = -6; puffs.burst(x, .15, z, 6, { col: T.cream, r: .26, sp: 3, up: 1 }); }
    if (o.t > PETS_OUT) { const q = ease(clamp((o.t - PETS_OUT) / 1.05, 0, 1)), [sx, sz, nx, nz] = o.seat; x = lerp(o.x, sx, q); z = lerp(o.z, sz, q); y = lerp(0, SEAT.y, q) + Math.sin(q * Math.PI) * 4.4; o.ry += turn(o.ry, Math.atan2(-nx, -nz)) * Math.min(1, dt * 5); if (q === 1 && !o.home) { o.home = true; r.vsq = -5; } }
    r.vsq += (-r.sq * 260 - r.vsq * 15) * dt; r.sq = clamp(r.sq + r.vsq * dt, -.3, .3); r.headS += (1 - r.headS) * Math.min(1, dt * 7);
    r.cx = x; r.cy = y; r.cz = z; m.position.set(x, y, z); m.quaternion.setFromAxisAngle(U, o.ry); const b = u.chassis; b.position.y = 0; b.rotation.set(0, 0, 0); b.scale.set(1 - r.sq * .45, 1 + r.sq, 1 - r.sq * .45); u.head.scale.setScalar(r.headS); u.pivot.position.set(u.def.neck[0], u.def.neck[1] - u.def.rest, u.def.neck[2]); shadows.add(x, o.home ? SEAT.y : 0, z, o.ry, 0, .7, .85);
  }

  /* ---------- everything else that moves ---------- */
  function things(alpha, dt, now, t) {
    race.boxes.forEach((b, i) => { b.pop = b.back > 0 ? 0 : Math.min(1, (b.pop ?? 1) + dt * 4); const s = b.back > 0 ? 0 : (b.pop < 1 ? ease(b.pop) * 1.05 : 1); boxes.setMatrixAt(i, M.compose(V.set(b.x, b.y + .36 + Math.sin(now * 2.4 + i) * .09, b.z), Q.setFromAxisAngle(U, now * 1.5 + i), S3.set(s, s, s))); if (s > .5) shadows.add(b.x, b.y, b.z, 0, 0, .6, .6); }); boxes.instanceMatrix.needsUpdate = true;
    const used = {}; let p = 0; for (const n in lying) used[n] = 0;
    for (const o of race.loose) {
      const grow = Math.min(1, o.age * 4), arc = o.age < .62 ? o.age / .62 : 1;
      if (o.kind === 'part') { const m = pieces[p++]; if (!m) continue; const q = racer(o.pet, false), geo = harm.bit(q, o.piece || 1); m.geometry = geo; m.visible = true; m.position.set(lerp(o.fx, o.x, arc), o.y + geo.userData.rest + .12 + (arc < 1 ? Math.sin(arc * Math.PI) * 3.4 : Math.sin(now * 3 + o.id) * .08 + .1), lerp(o.fz, o.z, arc)); m.rotation.set(arc < 1 ? o.age * 9 : 0, arc < 1 ? o.age * 7 : now * 1.1 + o.id, 0); shadows.add(m.position.x, o.y, m.position.z, 0, 0, .7, .7); if (arc === 1) rings.add(o.x, o.y, o.z, 1.25 + Math.sin(now * 5) * .06); continue; }
      const m = lying[o.kind]?.[used[o.kind]++]; if (!m) continue; if (o.kind === 'soap') { foam(m, o, 11); continue; } const hop = o.age < .5 ? Math.sin(o.age * 2 * Math.PI) * 1.2 : 0; m.visible = true; m.position.set(lerp(o.fx ?? o.x, o.x, arc), o.y + hop + ({ ball: .45, cone: 1, can: .8, tape: .75 }[o.kind] || 0), lerp(o.fz ?? o.z, o.z, arc)); m.rotation.y = o.kind === 'poop' ? o.id : now * 1.6; m.rotation.x = o.kind === 'cone' ? -.5 : 0; m.scale.setScalar((o.kind === 'poop' ? 1.05 : o.kind === 'cone' ? .8 : .95) * (.3 + .7 * grow)); shadows.add(m.position.x, o.y, m.position.z, 0, 0, .6, .6); if (o.kind !== 'poop' && arc === 1) rings.add(o.x, o.y, o.z, 1.05);
    }
    for (; p < pieces.length; p++) pieces[p].visible = false; for (const n in lying) for (let i = used[n]; i < lying[n].length; i++) lying[n][i].visible = false;
    balls.forEach((m, i) => { const b = race.balls[i]; m.visible = !!b; if (b) { m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 12; shadows.add(b.x, floor(b.x, b.z), b.z, 0, 0, .5, .5); } });
    vacs.forEach((m, i) => { const v = race.vacs[i]; m.visible = !!v; if (v) { m.position.set(v.x, v.y, v.z); m.rotation.y = v.h + Math.sin(now * 9) * .12; m.scale.setScalar(1.15); shadows.add(v.x, v.y, v.z, v.h, 0, .9, 1.6); if (Math.random() < .5) puffs.add(v.x, v.y + .4, v.z, { r: .18, life: .35, col: T.slate }); } });
    for (const f of flying) { if (f.t >= 1) { f.mesh.visible = false; continue; } f.t = Math.min(1, f.t + dt * 3.2); const r = rec[f.k], e = f.t * f.t; f.mesh.visible = true; f.mesh.position.set(lerp(f.x, r.cx, e), r.cy + .4 + Math.sin(f.t * Math.PI) * 2.4 + e * .8, lerp(f.z, r.cz, e)); f.mesh.rotation.set(f.t * 7, f.t * 5, 0); f.mesh.scale.setScalar(1.05 - e * .6); }
    for (const s of screams) { if (s.t > 1.1) { s.mesh.visible = false; continue; } s.t += dt; s.mesh.visible = s.t > 0; if (s.t <= 0) continue; const a = s.i / screams.length * 6.283, d = 2.5 + s.t * 17, g = 1.4 + s.t * 2.2; s.mesh.position.set(s.x + Math.sin(a) * d, 1.7 + g * .3, s.z + Math.cos(a) * d); if (hides(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, g * .4)) s.mesh.visible = false; s.mesh.scale.setScalar(g); s.mesh.material.opacity = clamp((1.1 - s.t) * 2.4, 0, 1); }
    for (const l of race.lines) if (!lines.has(l.id)) { const n = 14, pos = [], g = new THREE.BufferGeometry(), sn = Math.sin(l.h), cs = Math.cos(l.h); let a = null; for (let i = 0; i <= n; i++) { const o = -LINE + 2 * LINE * i / n, w = .3 + .1 * Math.sin(i * 7.3), j = .16 * Math.sin(i * 3.1 + l.id), b = [w, -w].map(q => [l.x + cs * o + sn * (q + j), .04, l.z - sn * o + cs * (q + j)]); if (a) pos.push(...a[0], ...b[0], ...a[1], ...a[1], ...b[0], ...b[1]); a = b; } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, lineMat); m.renderOrder = 2; scene.add(m); lines.set(l.id, m); }
    for (const [id, m] of lines) if (!race.lines.some(l => l.id === id)) { scene.remove(m); m.geometry.dispose(); lines.delete(id); }
    // other people's cars
    race.cars.forEach((o, i) => { const d = park.cars[i], x = lerp(was[i][0], o.x, alpha), z = lerp(was[i][1], o.z, alpha); d.hit = Math.max(0, d.hit - dt * 2.2); d.mesh.position.set(x, 0, z); d.mesh.rotation.set(0, was[i][2] + turn(was[i][2], o.H) * alpha, Math.sin(now * 26) * (o.rock || 0) * .07 + Math.sin(now * 31) * d.hit * .03, 'YXZ'); d.lamps.visible = o.loud > 0 && now * 2.6 % 1 < .55; shadows.add(x, 0, z, o.H, 0, 1.5, 3); });
    // and their chairs
    const at = {}; for (const n in park.kinds) at[n] = 0;
    for (const q of race.stuff) { const m = park.kinds[q.kind], up = Math.abs(Math.cos(q.tip)), mid = lerp({ chair: .5, parcel: .5, plant: .4, board: .1, tyre: .55, bucket: .3 }[q.kind], MIDDLE[q.kind], up); AX.set(Math.cos(q.dir), 0, -Math.sin(q.dir)); Q.setFromAxisAngle(U, q.h).premultiply(Q2.setFromAxisAngle(AX, q.tip)); m.setMatrixAt(at[q.kind]++, M.compose(V.set(q.x, q.y + mid, q.z), Q, S3.set(1, 1, 1))); shadows.add(q.x, floor(q.x, q.z), q.z, 0, 0, q.r + .06, q.r + .06); }
    for (const n in park.kinds) park.kinds[n].instanceMatrix.needsUpdate = true;
    const zu = park.zone.material.uniforms; park.zone.visible = race.ring < RING.big - .5; zu.r.value = race.ring; zu.t.value = now; zu.hot.value += ((you.beyond > 0 ? 1 : 0) - zu.hot.value) * Math.min(1, dt * 6);
    const w = race.cow; park.cow.position.set(w.x, Math.abs(Math.sin(now * 13)) * Math.min(1, w.moo || 0) * .07, w.z); park.cow.rotation.y = w.h; shadows.add(w.x, 0, w.z, 0, 0, 1.7, 1.9);
  }

  /* ---------- the eye ---------- */
  function look(dt, now, t) {
    const k = you, r = rec[k.i], wide = clamp((camera.aspect - .56) / .9, 0, 1), fast = k.boost > 0 || k.zoom > 0 || k.dash > 0, lon = k.id === 'dachshund' && k.active > 0, rush = clamp(k.v / TOP, 0, 1), q = (n) => 1 - Math.exp(-dt * n);
    const want = { dist: lerp(9.7, 9.2, wide) + rush * .7 + (lon ? 5 : 0), h: lerp(7.5, 6, wide) + (lon ? 3 : 0), fov: lerp(72, 56, wide) + rush * 3 + (k.zoom > 0 ? 11 : k.dash > 0 ? 9 : fast ? 6 : 0) - (feel.slow > 0 ? 5 : 0) };
    if (!cam) cam = { yaw: r.ch, dist: want.dist, h: want.h, fov: want.fov, d: want.dist, y: want.h, orbit: 0 };
    cam.dist += (want.dist - cam.dist) * q(4); cam.h += (want.h - cam.h) * q(4); cam.fov += (want.fov - cam.fov) * q(k.dash > 0 ? 14 : fast ? 7 : 4); if (!k.stop && !r.out) cam.yaw += turn(cam.yaw, r.ch) * q(6.5);
    // in front before it starts, and in front again when it is over
    let orbit = 0, close = 0; if (t < 0) { const u = ease(clamp((-t - .7) / 2.2, 0, 1)); orbit = u * 2.5; close = u; } const end = r.out ? r.out.t - .25 : k.done ? t - k.done - .5 : -1;
    if (end > 0) { const u = ease(clamp(end / 1.5, 0, 1)); close = u; orbit = r.out ? turn(cam.yaw, r.out.ry + Math.PI) * u + end * .12 : u * 2.75; }
    const yaw = cam.yaw + orbit, dx = Math.sin(yaw), dz = Math.cos(yaw), far = lerp(cam.dist, 6.4, close); let d = far; while (d > 2.4 && wall(r.cx - dx * d, r.cz - dz * d) < -4.4) d -= .35;       // it never goes further out than the footpath: it goes up
    cam.d += (d - cam.d) * q(d < cam.d ? 14 : 4); const hh = lerp(cam.h, 3.1, close) + Math.max(0, far - cam.d) * .72, gy = floor(r.cx, r.cz) * .6 + Math.max(0, r.cy - 1) * .35, y = gy + hh; cam.y += (y - cam.y) * q(6); if (Math.abs(cam.y - y) > 5) cam.y = y;
    for (const a of ['x', 'z']) { const v = 'v' + a; kick[v] += (-kick[a] * 260 - kick[v] * 19) * dt; kick[a] += kick[v] * dt; } shake = Math.max(0, shake - dt * 1.35 - shake * dt * 2.2); const sx = Math.sin(now * 61) * shake * .42, sy = Math.sin(now * 47 + 1) * shake * .36, ahead = lerp(5.2, 0, close) * clamp(cam.d / far, .35, 1);
    camera.position.set(r.cx - dx * cam.d + sx + kick.x, cam.y + sy, r.cz - dz * cam.d + kick.z); if (Math.abs(camera.fov - cam.fov) > .01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    const ay = gy + lerp(1.0, r.out ? 1.25 : 1.6, close); cam.ay = cam.ay == null ? ay : cam.ay + (ay - cam.ay) * q(8); camera.up.set(Math.sin(now * 53) * shake * .06, 1, 0); camera.lookAt(r.cx + Math.sin(cam.yaw) * ahead + kick.x * .4, cam.ay, r.cz + Math.cos(cam.yaw) * ahead + kick.z * .4); camera.updateMatrixWorld();
  }

  // dt: how much of the round went by. real: how much of your life did
  function frame(alpha, dt, now, real) {
    now0 = now;
    const t = race.t; shadows.begin(); rings.begin(); long.visible = rope.visible = false;
    race.karts.forEach((k, i) => rec[i].out ? sit(k, rec[i], alpha, dt, now) : drive(k, rec[i], alpha, dt, now, t));
    look(real, now, t); rec[you.i].u.head.getWorldPosition(V); const hx = V.x, hz = V.z; guard(camera.position, V, .78); things(alpha, dt, now, t); shadows.end(); rings.end(); puffs.tick(dt); shards.tick(dt, floor, wall); stars.tick(real);
    const y = rec[you.i], ux = hx - camera.position.x, uz = hz - camera.position.z, ud = Math.hypot(ux, uz) || 1; bars.begin(camera);      // from the eye to the face, not to the wheels
    rec.forEach((r, i) => {
      const k = race.karts[i], want = r.out ? 0 : k.spin > 0 || k.daze > 0 ? Math.sin(now * 13 + i) * .26 : k.stop > 0 ? .3 : -k.drift * .17 - k.steer * .05 + (k.zoom > 0 ? Math.sin(now * 32 + 1) * .14 : 0) + (r.hit > 0 ? Math.sin(now * 30) * .16 * r.hit : 0); r.lean += (want - r.lean) * Math.min(1, dt * 10); stareAt(r.m, camera, { lean: r.lean, off: i % 2 ? .2 : -.2 });
      const dx = r.cx - camera.position.x, dz = r.cz - camera.position.z, deep = Math.max(.1, (dx * ux + dz * uz) / ud), side = Math.abs(dx * uz - dz * ux) / ud * ud / deep, behind = ud - deep, show = i === you.i ? 1 : deep < 3 ? 0 : Math.max(clamp((1.35 - behind) / .7, 0, 1), clamp((side - 1.2 - 1.1 * ud / deep) / .6, 0, 1), r.out ? 0 : .16); r.u.fade.value += (show - r.u.fade.value) * Math.min(1, real * 14); if (r.u.fade.value > .995) r.u.fade.value = 1; r.m.visible = r.u.fade.value > .02;
      if (i !== you.i && !r.out && r.hp < 99.5 && !hides(r.cx, r.cy + r.top + .45, r.cz, .7) && r.u.fade.value > .7 && Math.hypot(r.cx - y.cx, r.cz - y.cz) < 46) bars.add(r.cx, r.cy + r.top + .45, r.cz, 1.9, .2, clamp(r.hp / 100, 0, 1), r.hit > .55 ? '#ffffff' : k.hp > 50 ? T.white : k.hp > 25 ? '#fbc65a' : '#e5533d', camera);
    }); bars.end();
    { const o = race.you >= 0 && !you.out && t >= 0 && !race.over && you.lock >= 0 ? rec[you.lock] : null; aim.tick({ x: y.cx, z: y.cz }, o && { x: o.cx, z: o.cz, top: o.cy + o.top }, you.lock, !(you.rest > 0) && !you.item && !(you.dash > 0), real, now, floor, camera, o && race.karts[you.lock].mind?.grudge); }
    { const w = race.cow, dx = w.x - camera.position.x, dz = w.z - camera.position.z, deep = (dx * ux + dz * uz) / ud, side = Math.abs(dx * uz - dz * ux) / ud, cs = Math.sin(w.h) * uz / ud - Math.cos(w.h) * ux / ud, wide = Math.abs(cs) * 2.7 + 1.0, show = deep > ud + .6 + Math.sqrt(Math.max(0, 1 - cs * cs)) * 2 || side > wide + 1.3 * Math.max(.2, deep) / ud ? 1 : .12; park.cowFade.value += (show - park.cowFade.value) * Math.min(1, real * 14); }
    stage.rideWith(camera, y.cx, y.cy, y.cz); return chalk.render(scene, camera);
  }
  // where on the screen somebody is: x, y from 0 to 1, and whether you can see them
  const spot = (i, up = 1.4) => { const r = rec[i]; V.set(r.cx, r.cy + up, r.cz).applyMatrix4(camera.matrixWorldInverse); const front = V.z < 0; V.applyMatrix4(camera.projectionMatrix); return { x: V.x * .5 + .5, y: -V.y * .5 + .5, front }; };
  // where a face is on the screen, and how much of it, so that nothing gets put on top of it. wide is in screen heights
  const face = (i) => { const r = rec[i], q = r.u.head.userData, a = spot(i, r.top), b = spot(i, r.top - q.halfHeight * 2); return { x: a.x, y: (a.y + b.y) / 2, top: a.y, low: b.y, wide: (b.y - a.y) * q.halfWidth / (q.halfHeight * 2) }; };
  const place = (x, y, z) => { V.set(x, y, z).project(camera); return { x: V.x * .5 + .5, y: -V.y * .5 + .5, front: V.z < 1 }; };
  const over = (i) => { const r = rec[i]; if (!r || r.out || !r.m.visible || r.u.fade.value < .85) return null; const p = spot(i, r.top + (r.hp < 99.5 ? .64 : .06)), y = rec[you.i]; return p.front && p.x > .02 && p.x < .98 && p.y > .1 && p.y < 1 ? { ...p, d: Math.hypot(r.cx - y.cx, r.cz - y.cz) } : null; };
  return { start, stop, before, event, frame, feel, spot, face, place, over, get rec() { return rec; }, park };
}
