// Draws a race. It only ever reads the race, never changes it.
import * as THREE from '../../vendor/three/three.module.js';
import { makeMaterials } from './materials.js';
import { makeRenderer, buildStage } from './stage.js';
import { makeChalk } from './chalk.js';
import { buildWorld } from './world.js';
import { loadFace } from './heads.js';
import { buildRacer, buildLong, stareAt, turnWheels } from './racers.js';
import { makeItems, velvetRope, cone as coneMesh } from './items.js';
import { makePuffs, makeShadows, makeMarks, guard, hides, STAGE } from './effects.js';
import { icon } from './icons.js';
import { createWreckView } from './wreckview.js';
import { warm } from './warm.js';
import { TILE as T } from './look.js';
import { IDS } from '../sim/pets.js';
import { HIT, DRIFT } from '../sim/race.js';
import { MAIN, PARK, LENGTH, TUNNEL, PARK_HALF, JUMP, EXIT, GATE, height, ply, project, sample, wrap } from '../sim/track.js';
// what hangs over the road, and how high its underside is: the banner, the two gates, the way into the basement
const LOW = [[0, 4.7], [EXIT, 5.6], [GATE.s, 5.6], [TUNNEL.in - .9, TUNNEL.roof - .05]];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const f0 = {}, V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), S3 = new THREE.Vector3();
export const TIERS = [{ dpr: 2, msaa: 4 }, { dpr: 1.6, msaa: 4 }, { dpr: 1.3, msaa: 4 }, { dpr: 1, msaa: 2 }];

export async function createView(canvas, step = () => {}, first = IDS[0]) {
  const renderer = makeRenderer(canvas, 1), scene = new THREE.Scene(), stage = buildStage(scene), mats = makeMaterials(), camera = new THREE.PerspectiveCamera(70, 1, .15, 620), chalk = makeChalk(renderer);
  // the pet on the menu comes first. everybody else arrives while you are choosing
  const faces = {}, asked = {}, face = (id, breathe) => asked[id] ??= loadFace(id, breathe).then(t => faces[id] = t, e => { delete asked[id]; throw e; });
  const logoP = new THREE.TextureLoader().loadAsync('./assets/logo/wordmark-black.png'), firstP = face(first);
  const logo = await logoP; logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 8; step(.35); await firstP; step(.5);
  await new Promise(r => setTimeout(r)); const world = await buildWorld(scene, mats, logo); step(.8); await new Promise(r => setTimeout(r));
  const items = makeItems(mats), puffs = makePuffs(scene), shadows = makeShadows(scene, 150), marks = makeMarks(scene), pack = {}, solos = {};
  const racer = (id, solo) => { const box = solo ? solos : pack; if (!box[id]) { const r = buildRacer(id, faces[id], mats, solo), c = coneMesh({ toy: r.userData.toy }, { r1: r.userData.head.userData.halfWidth + .42 }); c.visible = false; c.position.set(0, r.userData.head.position.y, .1); r.userData.pivot.add(c); r.userData.cone = c; r.visible = false; box[id] = r; scene.add(r); } return box[id]; };
  racer(first, true); step(.95);
  // the other thirteen, a little at a time so the menu never stumbles. a dropped connection gets a few more tries
  const sure = async (id, breathe) => { for (let n = 1; ; n++) try { return await face(id, breathe); } catch (e) { if (n > 5) throw e; await new Promise(r => setTimeout(r, 600 * n)); } };
  let coming = null; const all = (breathe = async () => {}) => coming ??= (async () => {
    const rest = IDS.filter(id => id !== first); await Promise.all([0, 1, 2].map(async lane => { for (let i = lane; i < rest.length; i += 3) await sure(rest[i], breathe); }));
    for (const id of IDS) { racer(id, false); await breathe(); } await warm(scene, camera, chalk, breathe); api.full = true;
  })().catch(e => { coming = null; throw e; });
  const long = buildLong(mats); long.visible = false; scene.add(long); const rope = velvetRope(mats); rope.visible = false; scene.add(rope);
  const icons = {}; for (const [k, z] of [['biscuit', 1.12], ['ball', 1.0], ['poop', 1.1], ['cone', 1.05], ['vacuum', 1.1], ['can', 1.1], ['tape', 1.02]]) icons[k] = icon(renderer, k === 'cone' ? items.cone : items[k], { zoom: z, turn: k === 'cone' ? [.3, -.5, 0] : k === 'vacuum' ? [.35, -.9, 0] : k === 'biscuit' ? [0, .35, .12] : k === 'tape' ? [.1, -.6, 0] : [.35, .5, 0] }).toDataURL();

  // tiffins on the road, one draw for all of them
  const boxes = new THREE.InstancedMesh(items.tiffin.geometry, mats.toy, 40); boxes.frustumCulled = false; boxes.count = 0; scene.add(boxes);
  const pool = (make, n) => { const a = Array.from({ length: n }, () => { const m = make(); m.visible = false; scene.add(m); return m; }); return a; }, copy = (m) => () => new THREE.Mesh(m.geometry, m.material);
  const lying = Object.fromEntries(['biscuit', 'ball', 'poop', 'cone', 'vacuum', 'can', 'tape', 'soap'].map(k => [k, pool(copy(items[k]), k === 'poop' ? 14 : k === 'soap' ? 44 : 5)])), balls = pool(copy(items.ball), 14), vacs = pool(copy(items.vacuum), 2), flying = pool(copy(items.tiffin), 6).map(mesh => ({ mesh, t: 1 }));
  // AAAAAA
  const aTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '118px "Archivo Black"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 20; x.strokeStyle = '#111'; x.strokeText('A', 64, 70); x.fillStyle = T.white; x.fillText('A', 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const screams = pool(() => new THREE.Sprite(new THREE.SpriteMaterial({ map: aTex, transparent: true, depthWrite: false })), 9).map(mesh => ({ mesh, t: 9 }));
  // the air, when you are sitting in somebody else's: strips of paper going past, low and at the sides
  const wind = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .05, 1), new THREE.MeshBasicMaterial({ color: T.white }), 14), gusts = Array.from({ length: 14 }, (_, i) => ({ u: i / 14, side: i % 2 ? 1 : -1, w: Math.random(), h: Math.random() })); wind.frustumCulled = false; wind.count = 0; scene.add(wind);
  const lines = new Map();
  const crossLine = (l) => { const P0 = l.path ? PARK : MAIN, half = l.path ? PARK_HALF : 5.62, n = 16, pos = []; sample(P0, l.s, f0); const y = (l.path ? 0 : height(l.s)) + .035; let a = null; for (let i = 0; i <= n; i++) { const o = -half + 2 * half * i / n, w = .34 + .1 * Math.sin(i * 7.3), j = .16 * Math.sin(i * 3.1 + l.id), b = [w, -w].map(k => [f0.x + f0.tz * o + f0.tx * (k + j), y, f0.z - f0.tx * o + f0.tz * (k + j)]); if (a) pos.push(...a[0], ...b[0], ...a[1], ...a[1], ...b[0], ...b[1]); a = b; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: T.ink, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); scene.add(m); return m; };

  /* ---------- size and sharpness ---------- */
  let tier = 0, W = 0, H = 0, limit = 9;
  const setTier = (n) => { tier = clamp(n, 0, TIERS.length - 1); const q = TIERS[tier]; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.dpr)); renderer.setSize(W, H, false); chalk.rt.samples = q.msaa; chalk.rt.dispose(); chalk.fit(); };
  const resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; if (w === W && h === H) return; W = w; H = h; camera.aspect = W / H; camera.updateProjectionMatrix(); setTier(tier); };
  // a slow phone gets a softer picture, never a slower race
  const gauge = { n: 0, sum: 0, fps: 60, bad: 0, clock: 0, frames: 0, worst: 0, low: 60 };
  const measure = (dt) => { gauge.clock += dt; gauge.frames++; gauge.worst = Math.max(gauge.worst, dt); if (gauge.clock < .75) return; const f = gauge.frames / gauge.clock; gauge.fps = f; gauge.low = 1 / gauge.worst; gauge.clock = gauge.frames = gauge.worst = 0; if (gauge.hold > 0) { gauge.hold--; return; } if (f < 50) { if (++gauge.bad >= 2 && tier < TIERS.length - 1) { setTier(tier + 1); gauge.bad = 0; gauge.hold = 1; } } else gauge.bad = 0; };

  /* ---------- one race ---------- */
  let race = null, rec = [], you = null, ghost = null, cam = null, phase = 0, shake = 0, arena = null, making = null;
  // the arena is only built once somebody asks for it
  const ready = (breathe) => making ??= all(breathe).then(() => createWreckView({ renderer, scene, stage, mats, camera, chalk, logo, puffs, shadows, items, lying, boxes, balls, vacs, flying, screams, rope, long, racer, foam }, breathe)).then(v => arena = v).catch(e => { making = null; throw e; });
  const wreck = () => race?.kind === 'wreck';
  const base = () => { const wide = clamp((camera.aspect - .56) / .9, 0, 1); return { fov: lerp(70, 56, wide), dist: lerp(7.6, 8.2, wide), h: lerp(5.0, 4.5, wide) }; };
  function start(r, { ghost: g = null } = {}) {
    if (wreck()) arena.stop(); race = r; for (const m of [...Object.values(pack), ...Object.values(solos)]) m.visible = false; for (const m of lines.values()) scene.remove(m); lines.clear(); puffs.clear(); marks.clear(); long.visible = rope.visible = false; for (const f of flying) { f.t = 1; f.mesh.visible = false; } for (const s of screams) { s.t = 9; s.mesh.visible = false; }
    if (r.kind === 'wreck') { world.root.visible = false; wind.count = 0; if (ghost) scene.remove(ghost.m); ghost = null; for (const k in lying) for (const m of lying[k]) m.visible = false; arena.start(r); return; }
    stage.aim(32, 27, 128); you = r.you >= 0 ? r.karts[r.you] : r.karts[0];
    rec = r.karts.map((k) => { const m = racer(k.id, k.i === r.you); m.visible = true; return { m, x: k.x, y: k.y, z: k.z, h: k.h, d: k.d, hop: 0, vhop: 0, sq: 0, vsq: 0, lean: 0, roll: 0, vis: 0, puff: 0, headS: 1, long: 0, roll2: 0 }; });
    if (ghost) scene.remove(ghost.m); ghost = g ? makeGhost(g) : null; cam = null; phase = 0; shake = 0; wind.count = 0;
    world.root.visible = true; boxes.count = r.boxes.length; r.boxes.forEach((b) => { b.pop = 1; });
    renderer.shadowMap.needsUpdate = true;
  }
  // a friend's old race: same pet, half there
  function makeGhost(g) {
    const m = buildRacer(g.pet, faces[g.pet], mats, false), u = m.userData, mk = [];
    const pre = (o) => { const p = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ colorWrite: false })); p.renderOrder = 5; o.add(p); };
    const shellM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false }); u.shell.material = shellM; u.shell.renderOrder = 6; pre(u.shell); mk.push(shellM);
    const [side, front] = u.head.children, sideM = shellM.clone(); side.material = sideM; side.renderOrder = 6; mk.push(sideM);
    const fm = new THREE.MeshBasicMaterial({ map: faces[g.pet], transparent: true, opacity: .5, alphaTest: .22, depthWrite: false }); front.material = fm; front.renderOrder = 7; mk.push(fm);
    m.visible = false; scene.add(m); return { m, g, mk, pos: new THREE.Vector3() };
  }
  const before = () => { if (wreck()) return arena.before(); race.karts.forEach((k, i) => { const r = rec[i]; r.x = k.x; r.y = k.y; r.z = k.z; r.h = k.h; r.d = k.d; }); };

  /* ---------- things that happen ---------- */
  function event(e) {
    if (wreck()) return arena.event(e);
    const k = e.k >= 0 ? race.karts[e.k] : null, r = k && rec[e.k], near = k && Math.hypot(k.x - you.x, k.z - you.z) < 60, mine = k === you; if (k && !near && e.type !== 'power') return;
    switch (e.type) {
      case 'go': for (const q of race.karts) puffs.burst(q.x, q.y + .3, q.z, 3, { col: T.cream, r: .3, sp: 2 }); break;
      case 'drift': r.vhop = 3.2; break;
      case 'burst': puffs.burst(k.x - Math.sin(k.h) * 1.2, k.y + .4, k.z - Math.cos(k.h) * 1.2, 5 + e.n * 2, { cols: [STAGE[e.n], T.white], r: .28 + e.n * .05, sp: 4, up: 2.5 }); r.vsq = -3; break;
      case 'land': r.vsq = -5.5; puffs.burst(k.x, k.y + .15, k.z, 6, { col: T.cream, r: .3, sp: 4, up: 1 }); if (mine) shake = Math.max(shake, .12); break;
      case 'jump': r.vsq = 3; break;
      case 'wall': case 'knock': case 'blocked': if (near) puffs.burst(k.x, k.y + .7, k.z, 4, { col: T.white, r: .2, sp: 5 }); if (mine) shake = Math.max(shake, .16); break;
      case 'cow': puffs.burst(k.x, k.y + .7, k.z, 5, { col: T.white, r: .24, sp: 5 }); if (mine) shake = .2; break;
      case 'auto': puffs.burst(k.x, k.y + .8, k.z, 7, { cols: ['#fbd34a', T.white, '#33323c'], r: .2, sp: 6, up: 3, g: 9 }); r.vsq = -3; if (mine) shake = .26; break;
      case 'sling': puffs.burst(k.x - Math.sin(k.h) * 1.4, k.y + .4, k.z - Math.cos(k.h) * 1.4, 6, { cols: [T.white, T.sky], r: .24, sp: 4, up: 1.6 }); r.vsq = 3; break;
      case 'squeeze': puffs.burst(k.x, k.y + .3, k.z, 5, { cols: [T.white, T.cream], r: .15, sp: 6, up: 1.4 }); break;
      case 'hit': puffs.burst(k.x, k.y + .9, k.z, 10, { cols: e.how === 'poop' ? [T.brown, '#7d4027'] : e.how === 'ball' ? [T.white, T.cream] : e.how === 'soap' ? [T.white, '#cfe6fa', T.sky] : e.how === 'tantrum' ? ['#fbd34a', T.white, T.pink] : [T.slate, T.white], r: .3, sp: 6, up: 4, g: 9 }); if (mine) shake = .42; break;
      case 'blocked-hit': puffs.burst(k.x, k.y + 1.8, k.z, 8, { cols: [T.white, T.royal], r: .24, sp: 6, up: 4, g: 9 }); break;
      case 'ramp': r.vsq = 4; puffs.burst(k.x, k.y - .2, k.z, 7, { cols: ['#e6c88f', T.cream], r: .26, sp: 5, up: 2, g: 9 }); break;
      case 'pole': puffs.burst(k.x, k.y + 1, k.z, 9, { cols: ['#d3202a', T.white], r: .2, sp: 7, up: 5, g: 13 }); if (mine) shake = e.strong ? .2 : .4; break;
      case 'signed': r.vsq = -4; puffs.burst(k.x, k.y + 1.4, k.z, 9, { cols: [T.white, T.royal], r: .2, sp: 5, up: 4, g: 8 }); if (mine) shake = .25; break;
      case 'sat': r.vsq = -9; puffs.burst(k.x, k.y + .3, k.z, 12, { col: T.cream, r: .32, sp: 7, up: 1 }); if (mine) shake = .42; break;
      case 'blown': puffs.burst(k.x, k.y + .8, k.z, 5, { cols: [T.white, T.sky], r: .2, sp: 6, up: 1 }); break;
      case 'crossed': r.vsq = -4; if (mine) shake = .25; break;
      case 'box': puffs.burst(e.x, k.y + .9, e.z, 7, { cols: ['#cfd5d7', T.tan, T.white], r: .2, sp: 5, up: 5, g: 13 }); break;
      case 'eat': if (e.x != null) { const f = flying.find(f => f.t >= 1) || flying[0]; f.t = 0; f.x = e.x; f.z = e.z; f.k = e.k; } r.headS = 1.16; break;
      case 'oops': puffs.burst(k.x, k.y + 1.6, k.z, 6, { cols: [T.white, T.tan], r: .2, sp: 4, up: 5, g: 12 }); break;
      case 'ready': r.headS = 1.18; break;
      case 'power': r.headS = 1.3; puffs.burst(k.x, k.y + .5, k.z, 12, { cols: [T.white, T.pink, T.sky], r: .3, sp: 7, up: 2.5 });
        if (k.id === 'husky') { screams.forEach((s, i) => { s.t = -i * .11; s.s = lapS(k) + 3 + i * 4.4; s.i = i; }); if (mine) shake = .3; } break;
      case 'vacuum-off': puffs.burst(e.x, 1, e.z, 8, { cols: [T.slate, T.white], r: .3, sp: 5 }); break;
      case 'done': puffs.burst(k.x, k.y + 1, k.z, 14, { cols: [T.pink, T.sky, T.tan, T.lavender], r: .22, sp: 7, up: 7, g: 11, life: 1 }); break;
    }
  }
  const lapS = (k) => k.path ? wrap(k.prog) : k.s;

  /* ---------- a frame ---------- */
  function frame(alpha, dt, now, gone = dt) {
    resize(); if (!race) return null; measure(dt); phase += dt; if (wreck()) return arena.frame(alpha, gone, now, dt);
    const t = race.t; shadows.begin(); long.visible = rope.visible = false;
    for (let i = 0; i < rec.length; i++) {
      const k = race.karts[i], r = rec[i], m = r.m, u = m.userData, x = lerp(r.x, k.x, alpha), y = lerp(r.y, k.y, alpha), z = lerp(r.z, k.z, alpha), h = r.h + turn(r.h, k.h) * alpha, mine = k === you;
      r.cx = x; r.cy = y; r.cz = z; r.ch = h; r.cd = r.d + turn(r.d, k.d) * alpha;
      // little springs: hop into a drift, squash on landing
      r.vhop -= 26 * dt; r.hop = Math.max(0, r.hop + r.vhop * dt); if (!r.hop) r.vhop = Math.max(0, r.vhop); r.vsq += (-r.sq * 260 - r.vsq * 16) * dt; r.sq = clamp(r.sq + r.vsq * dt, -.3, .3);
      r.headS += (1 - r.headS) * Math.min(1, dt * 7); r.vis += ((k.drift ? k.drift * .20 : 0) - r.vis) * Math.min(1, dt * 9);
      const spin = k.spin > 0 ? ease(1 - k.spin / HIT) * Math.PI * 4 : 0, wood = k.path ? 0 : ply(k.s, k.off), tilt = k.path || k.air ? 0 : wood ? JUMP.top / JUMP.l : (height(k.s + 1.2) - height(k.s - 1.2)) / 2.4;
      m.position.set(x, y + r.hop, z); m.rotation.set(-Math.atan(tilt) - (k.air ? clamp(k.vy * .025, -.2, .22) : 0), h + r.vis + spin, 0, 'YXZ');
      r.roll += (clamp(k.steer * .05 + k.drift * -.11, -.2, .2) - r.roll) * Math.min(1, dt * 8);
      const rough = k.ground === 2 ? .05 : k.ground === 1 ? .025 : .008, c = u.chassis; c.position.y = Math.abs(Math.sin(now * 17 + i * 2)) * rough * Math.min(1, k.v / 14); c.rotation.z = r.roll + (k.zoom > 0 ? Math.sin(now * 40) * .05 : 0); c.rotation.x = k.boost > 0 || k.zoom > 0 ? -.07 : 0; c.scale.set(1 - r.sq * .45, 1 + r.sq, 1 - r.sq * .45);
      turnWheels(u, dt, k.v, k.steer * .42, { hard: k.id === 'cocker' && k.active > 0 });
      // the cone goes behind the face, and long is long
      u.cone.visible = k.cone; const isLong = k.id === 'dachshund' && k.active > 0; r.long += ((isLong ? 1 : 0) - r.long) * Math.min(1, dt * 8);
      const L = r.long > .03 && k.id === 'dachshund'; u.shell.visible = !L; for (const w of u.wheels) w.mesh.visible = !L;
      if (L) { long.visible = true; long.position.copy(m.position); long.rotation.copy(m.rotation); long.scale.set(.25 + .75 * r.long, 1, 1); u.pivot.position.set(long.userData.neck[0] * long.scale.x, long.userData.neck[1], long.userData.neck[2]); } else u.pivot.position.set(...u.def.neck);
      if (k.id === 'persian' && k.active > 0) { rope.visible = true; rope.position.set(x, y, z); rope.rotation.y = now * 1.3; const s = Math.min(1, (6 - k.active) * 5, k.active * 5); rope.scale.set(.6 + .4 * s, s, .6 + .4 * s); }
      u.head.scale.setScalar(r.headS * (k.id === 'husky' && k.active > 0 ? 1.12 + Math.sin(now * 55) * .05 : 1));
      if (L) { shadows.add(x, y, z, h, -Math.atan(tilt), 4.9 * long.scale.x, .7); } else shadows.add(x, k.path ? 0 : height(k.s) + wood, z, m.rotation.y, -Math.atan(tilt), 1.35, u.def.length * .5 + .35);
      dust(k, r, x, y, z, h, dt, mine);
    }
    if (ghost) moveGhost(t); blow(dt);
    moveCamera(dt, now);
    const M1 = moveThings(dt, now, alpha); world.tick(now, dt, race); if (race.cow.n !== world.seen) { world.seen = race.cow.n; world.cow.position.set(race.cow.x, 0, race.cow.z); world.cow.rotation.y = race.cow.h; renderer.shadowMap.needsUpdate = true; }
    rec[you.i].m.userData.head.getWorldPosition(V); const hx = V.x, hz = V.z; guard(camera.position, V, .78); shadows.end(); puffs.tick(dt);
    // everybody looks at you. Nobody looks at the road
    for (let i = 0; i < rec.length; i++) { const k = race.karts[i], r = rec[i]; const want = k.spin > 0 ? Math.sin(k.spin * 14) * .3 : k.stop > 0 ? .3 : k.swerve > 0 ? Math.sin(now * 20) * .2 : -k.drift * .17 - k.steer * .05 + (k.zoom > 0 ? Math.sin(now * 32 + 1) * .14 : 0); r.lean += (want - r.lean) * Math.min(1, dt * 10); stareAt(r.m, camera, { lean: r.lean, off: i % 2 ? .2 : -.2 }); }
    { const ux = hx - camera.position.x, uz = hz - camera.position.z, ud = Math.hypot(ux, uz) || 1;      // from the eye to the face, which is a long way in front of the wheels when the dachshund is long
      { const c = race.cow, dx = c.x - camera.position.x, dz = c.z - camera.position.z, deep = (dx * ux + dz * uz) / ud, side = Math.abs(dx * uz - dz * ux) / ud, want = deep > ud + .6 || side > 1.2 + 2.6 * Math.max(.2, deep) / ud ? 1 : .12; world.cowFade.value += (want - world.cowFade.value) * Math.min(1, dt * 14); }
      // an auto stays solid however close you go, unless it is really about to stand in front of your pet
      for (const a of world.autos) { const dx = a.x - camera.position.x, dz = a.z - camera.position.z, deep = (dx * ux + dz * uz) / ud, side = Math.abs(dx * uz - dz * ux) / ud, want = deep > ud + 1.4 || side > 1.36 + .98 * Math.max(.2, deep) / ud ? 1 : .1; a.fade.value += (want - a.fade.value) * Math.min(1, dt * 16); }
      // the washing goes thin as soon as your pet is through it, and stays that way until you are through it too
      for (const h of world.sheets) { const px = hx - h.x, pz = hz - h.z, ex = camera.position.x - h.x, ez = camera.position.z - h.z, a = px * h.nx + pz * h.nz, b = ex * h.nx + ez * h.nz, u = clamp(-b / ((a - b) || 1), 0, 1), w = (ex + (px - ex) * u) * h.nz - (ez + (pz - ez) * u) * h.nx, want = a > -1.6 && a < 40 && b < 3 && Math.abs(w) < 2.6 + u ? .08 : 1; h.fade.value += (want - h.fade.value) * Math.min(1, dt * 30); }
      for (let i = 0; i < rec.length; i++) { const r = rec[i], q = r.m.userData, dx = r.cx - camera.position.x, dz = r.cz - camera.position.z, deep = Math.max(.1, (dx * ux + dz * uz) / ud), side = Math.abs(dx * uz - dz * ux) / ud * ud / deep, behind = ud - deep, want = i === you.i ? 1 : deep < 3.3 ? 0 : Math.max(clamp((1.25 - behind) / .7, 0, 1), clamp((side - 1.15 - 1.1 * ud / deep) / .6, 0, 1)); q.fade.value += (want - q.fade.value) * Math.min(1, dt * 14); if (q.fade.value > .995) q.fade.value = 1; r.m.visible = q.fade.value > .02; } }
    if (ghost && ghost.m.visible) stareAt(ghost.m, camera, { off: .2 });
    stage.rideWith(camera, rec[you.i].cx, rec[you.i].cy, rec[you.i].cz);
    return chalk.render(scene, camera);
  }
  function blow(dt) {
    const k = you, r = rec[k.i], on = k.tow > .12 && !k.done ? k.tow : 0; let n = 0; if (on) { const s = Math.sin(r.ch), c = Math.cos(r.ch), full = k.tow >= 1 ? 1.5 : 1; Q.setFromAxisAngle(U, r.ch);
      for (const g of gusts) { g.u += dt * (1.3 + on * 1.5) * full; if (g.u > 1) { g.u %= 1; g.w = Math.random(); g.h = Math.random(); } const a = 4.8 - g.u * 8.6, b = g.side * (1.32 + g.w * .8), l = (.4 + on * 1.7) * Math.min(1, g.u * 5, (1 - g.u) * 5) * full; wind.setMatrixAt(n++, M.compose(V.set(r.cx + s * a + c * b, r.cy + .22 + g.h * .95, r.cz + c * a - s * b), Q, S3.set(.5 + on * full * .7, .5 + on * full * .7, Math.max(.01, l)))); } wind.instanceMatrix.needsUpdate = true; }
    wind.count = n;
  }
  function dust(k, r, x, y, z, h, dt, mine) {
    r.puff -= dt; const bx = x - Math.sin(h) * 1.05, bz = z - Math.cos(h) * 1.05, lx = Math.cos(h) * .95, lz = -Math.sin(h) * .95, back = { vx: -Math.sin(h) * 2, vz: -Math.cos(h) * 2 };
    if (mine) { if (k.drift && !k.air) { marks.lay(0, bx + lx, k.gy, bz + lz, k.d); marks.lay(1, bx - lx, k.gy, bz - lz, k.d); } else marks.lift(); }
    if (r.puff > 0 || k.air || Math.hypot(x - you.x, z - you.z) > 45) return;
    if (k.zoom > 0 || k.boost > 0) { r.puff = .035; const s = Math.random() < .5 ? 1 : -1; puffs.add(bx + lx * s * .6, y + .4, bz + lz * s * .6, { ...back, vy: 1, r: .26, life: .32, col: k.zoom > 0 ? [T.ginger, T.white, '#fbd34a'][Math.random() * 3 | 0] : Math.random() < .6 ? '#ff8a3c' : T.white, grow: .6 }); }
    else if (k.drift) { r.puff = mine ? .035 : .07; let n = 0; while (n < 3 && k.held >= DRIFT[n]) n++; for (const s of [-1, 1]) puffs.add(bx + lx * s, y + .18, bz + lz * s, { vx: -k.drift * Math.cos(h) * 1.5, vz: k.drift * Math.sin(h) * 1.5, vy: .9 + n * .4, r: .17 + n * .05, life: .34 + n * .04, col: n ? STAGE[n] : T.cream, grow: 1.6 }); }
    else if (k.ground === 3 && k.v > 5) { r.puff = .04; puffs.add(bx, y + .2, bz, { vx: (Math.random() - .5) * 6, vz: (Math.random() - .5) * 6, vy: 4, g: 12, r: .22, life: .45, col: Math.random() < .5 ? T.sky : T.white }); }
    else if (k.ground === 2 && k.v > 5) { r.puff = .07; puffs.add(bx + lx * (Math.random() - .5) * 2, y + .15, bz + lz * (Math.random() - .5) * 2, { ...back, vy: 2.4, g: 8, r: .15, life: .42, col: Math.random() < .5 ? '#5a8656' : '#879b70' }); }
    else if (k.id === 'cocker' && k.active > 0) { r.puff = .03; const a = h + (Math.random() - .5) * .42, s = 15 + Math.random() * 8; puffs.add(x + Math.sin(h) * 1.6, y + .7 + Math.random() * .9, z + Math.cos(h) * 1.6, { vx: Math.sin(a) * (k.v + s), vz: Math.cos(a) * (k.v + s), vy: .3, r: .13 + Math.random() * .1, life: .55, col: Math.random() < .6 ? T.white : T.sky, grow: 1.4 }); }
    else if (k.id === 'poodle' && k.active > 0) { r.puff = .05; puffs.add(x + (Math.random() - .5) * 2, y + 1.3, z + (Math.random() - .5) * 2, { vx: Math.sin(h) * k.v * .4, vz: Math.cos(h) * k.v * .4, vy: 2.4 + Math.random() * 1.6, r: .14 + Math.random() * .14, life: .8, col: Math.random() < .5 ? T.white : '#cfe6fa', grow: .7 }); }
    else if (k.id === 'rottweiler' && k.active > 0) { r.puff = .05; const s = Math.random() < .5 ? 1 : -1; puffs.add(x + lx * s, y + 2.6, z + lz * s, { vx: lx * s * 5, vz: lz * s * 5, vy: 3, g: 5, r: .2, life: .4, col: Math.random() < .5 ? '#d3202a' : T.white }); }
    else if (k.id === 'indie' && k.active > 0) { r.puff = .06; puffs.add(bx, y + .3, bz, { ...back, vy: 1.6, r: .2, life: .45, col: T.tan }); }
  }
  function moveThings(dt, now) {
    race.boxes.forEach((b, i) => { b.pop = b.back > 0 ? 0 : Math.min(1, (b.pop ?? 1) + dt * 4); const s = b.back > 0 ? 0 : 1.0 * (b.pop < 1 ? ease(b.pop) * 1.05 : 1); if (b.up && s) shadows.add(b.x, 1.0, b.z, 0, 0, .6, .6); boxes.setMatrixAt(i, M.compose(V.set(b.x, b.y + .32 + Math.sin(now * 2.4 + i) * .09, b.z), Q.setFromAxisAngle(U, now * 1.5 + i), S3.set(s, s, s))); }); boxes.instanceMatrix.needsUpdate = true;
    const used = Object.fromEntries(Object.keys(lying).map(k => [k, 0]));
    for (const o of race.loose) { const m = lying[o.kind][used[o.kind]++]; if (!m) continue; if (o.kind === 'soap') { foam(m, o); continue; } const p = Math.min(1, o.age * 4), hop = o.age < .5 ? Math.sin(o.age * 2 * Math.PI) * 1.2 : 0; m.visible = true; m.position.set(o.x, o.y + hop + (o.kind === 'ball' ? .45 : o.kind === 'cone' ? 1 : 0), o.z); m.rotation.y = o.kind === 'poop' ? o.id : now * 1.6; m.rotation.x = o.kind === 'cone' ? -.5 : 0; m.scale.setScalar((o.kind === 'poop' ? 1.05 : o.kind === 'cone' ? .8 : .95) * (.3 + .7 * p)); shadows.add(o.x, o.y, o.z, 0, 0, .6, .6); }
    for (const k in lying) for (let i = used[k]; i < lying[k].length; i++) lying[k][i].visible = false;
    balls.forEach((m, i) => { const b = race.balls[i]; m.visible = !!b; if (b) { m.position.set(b.x, b.y, b.z); m.rotation.x += dt * 12; shadows.add(b.x, b.path ? 0 : height(b.s), b.z, 0, 0, .5, .5); } });
    vacs.forEach((m, i) => { const v = race.vacs[i]; m.visible = !!v; if (v) { m.position.set(v.x, v.y, v.z); m.rotation.y = v.h + Math.sin(now * 9) * .12; m.scale.setScalar(1.15); shadows.add(v.x, v.y, v.z, v.h, 0, .9, 1.6); if (Math.random() < .5) puffs.add(v.x, v.y + .4, v.z, { r: .18, life: .35, col: T.slate }); } });
    for (const f of flying) { if (f.t >= 1) { f.mesh.visible = false; continue; } f.t = Math.min(1, f.t + dt * 3.2); const r = rec[f.k], e = f.t * f.t; f.mesh.visible = true; f.mesh.position.set(lerp(f.x, r.cx, e), r.cy + .4 + Math.sin(f.t * Math.PI) * 2.4 + e * .8, lerp(f.z, r.cz, e)); f.mesh.rotation.set(f.t * 7, f.t * 5, 0); f.mesh.scale.setScalar(1.05 - e * .6); }
    for (const s of screams) { if (s.t > 1.5) { s.mesh.visible = false; continue; } s.t += dt; s.mesh.visible = s.t > 0; if (s.t <= 0) continue; const at = (((s.s + s.t * 14) % LENGTH) + LENGTH) % LENGTH; sample(MAIN, at, f0); const g = 1.5 + s.i * .42 + s.t * 1.2; s.mesh.position.set(f0.x + f0.tz * Math.sin(s.i * 2.2 + now * 30) * .25, height(at) + 3.9 + g * .5, f0.z - f0.tx * Math.sin(s.i * 2.2 + now * 30) * .25); s.mesh.scale.setScalar(g); s.mesh.material.opacity = clamp((1.5 - s.t) * 2.2, 0, 1); if (hides(s.mesh.position.x, s.mesh.position.y, s.mesh.position.z, g * .55)) s.mesh.visible = false; }
    for (const l of race.lines) if (!lines.has(l.id)) lines.set(l.id, crossLine(l)); for (const [id, m] of lines) if (!race.lines.some(l => l.id === id)) { scene.remove(m); m.geometry.dispose(); lines.delete(id); }
    // the washing moves for whoever goes through it
    for (const h of world.sheets) for (const k of race.karts) if (!k.path && k.off < -.1 && k.off > -5.4 && Math.abs(wrap(k.s - h.s)) < 1.3 && h.hit < .6) { h.hit = 1; if (k === you && api.onSheet) api.onSheet(); }
  }
  const foam = (m, o, life = 9) => { m.visible = true; m.position.set(o.x, o.y + .02, o.z); m.rotation.set(0, o.id * 1.7, 0); const s = Math.min(1, o.age * 5) * clamp((life - o.age) * 1.6, .05, 1) * (1 + (o.id % 5) * .05); m.scale.set(s, s, s); };
  function moveGhost(t) {
    const g = ghost.g, m = ghost.m, on = t < g.time + 1.5; m.visible = on; if (!on) return; g.at(Math.max(0, t), f0); m.position.set(f0.x, f0.y, f0.z); m.rotation.set(0, f0.h, 0, 'YXZ'); const y = rec[you.i], d = Math.hypot(f0.x - camera.position.x, f0.z - camera.position.z), o = .46 * Math.min(clamp((d - 5) / 4, 0, 1), clamp((Math.hypot(f0.x - y.cx, f0.z - y.cz) - 1.8) / 3, 0, 1)), q = m.userData; m.visible = o > .02; for (const t of ghost.mk) t.opacity = o; ghost.pos.set(f0.x, f0.y + q.def.neck[1] + q.head.position.y + q.head.userData.halfHeight + .5, f0.z);
    shadows.add(f0.x, f0.y, f0.z, f0.h, 0, 1.1, 1.3);
  }
  function moveCamera(dt, now) {
    const k = you, r = rec[k.i], b = base(), t = race.t, wild = k.zoom > 0, fast = k.boost > 0 || wild;
    const lon = k.id === 'dachshund' && k.active > 0, want = { dist: b.dist + (lon ? 7.6 : 0) + (fast ? .5 : 0), h: b.h + (lon ? 3.6 : 0), fov: b.fov + (lon ? 7 * clamp(1.3 - camera.aspect, 0, 1) : 0) + (wild ? 15 : k.boost > 0 ? 8 : 0) };
    if (!cam) { cam = { yaw: r.cd, dist: want.dist, h: want.h, fov: want.fov, y: r.cy + want.h, roll: 0, fit: 1 }; }
    const q = (n) => 1 - Math.exp(-dt * n); cam.dist += (want.dist - cam.dist) * q(4); cam.h += (want.h - cam.h) * q(4); cam.fov += (want.fov - cam.fov) * q(fast ? 7 : 3.5);
    if (!k.stop) cam.yaw += turn(cam.yaw, r.cd) * q(7.5);
    // before the start it walks round the front, so you can see who you are dealing with. After the finish it goes back there
    let orbit = 0, close = 0; if (t < 0) { const u = ease(clamp((-t - .7) / 2.2, 0, 1)); orbit = u * 2.5; close = u; } if (k.done) { const u = ease(clamp((t - k.done - .15) / 1.5, 0, 1)); orbit = u * 2.75; close = u; }
    const yaw = cam.yaw + orbit, dx = Math.sin(yaw), dz = Math.cos(yaw);
    // a long way back on a bend is somebody's shop, so it comes closer until it is over the road again
    let fit = 1; if (cam.dist > 9.2 && !k.path && !close) { const off = Math.abs(project(MAIN, r.cx - dx * cam.dist, r.cz - dz * cam.dist, k.s - cam.dist, 18).off); if (off > 6) fit = Math.max(.52, Math.sqrt(6 / off)); } cam.fit += (fit - cam.fit) * q(fit < cam.fit ? 12 : 3);
    const dist = lerp(cam.dist * cam.fit, 6.6, close), ground = k.path ? 0 : height(k.s), hh = lerp(cam.h, 3.0, close);
    let y = Math.max(ground, r.cy * .5 + ground * .5) + hh; const cs = k.path ? -1 : (k.s - dist * Math.cos(orbit) + LENGTH) % LENGTH; if (cs > TUNNEL.in - 1.5 && cs < TUNNEL.out + 1.6) y = Math.min(y, TUNNEL.roof - .42);
    // and it ducks under anything that would come down in front of the face
    if (!k.path && !close) for (const [s, under] of LOW) { const past = wrap(k.s - s), face = r.cy + 1.9; if (past > .5 && past < dist + 1.5) y = Math.min(y, face + (under - .75 - face) * dist / past); }
    cam.y += (y - cam.y) * q(y < cam.y ? 16 : 6); if (Math.abs(cam.y - y) > 4) cam.y = y;
    shake = Math.max(0, shake - dt * 1.1); const sx = Math.sin(now * 61) * shake * .35, sy = Math.sin(now * 47 + 1) * shake * .3, ahead = lerp(8, 0, close);
    camera.position.set(r.cx - dx * dist + sx, cam.y + sy, r.cz - dz * dist); if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    const ax = r.cx + Math.sin(cam.yaw) * ahead, az = r.cz + Math.cos(cam.yaw) * ahead, ay = lerp(k.path ? 1.35 : Math.max(height((k.s + 8) % LENGTH), ground - 1.4) + 1.35, ground + lerp(1.35, camera.aspect < .8 ? 1.6 : 1.9, close), close); cam.ay = cam.ay == null || Math.abs(cam.ay - ay) > 5 ? ay : cam.ay + (ay - cam.ay) * q(8); camera.up.set(0, 1, 0); camera.lookAt(ax, cam.ay, az); camera.updateMatrixWorld();
  }

  /* ---------- the showroom behind the menu ---------- */
  const room = new THREE.Scene(); room.background = new THREE.Color('#F7F6F2'); { const s = new THREE.DirectionalLight(0xffffff, Math.PI * .45); s.position.set(-.5, .9, .8); room.add(s, new THREE.HemisphereLight(0xffffff, 0xe6e0e4, Math.PI * .8)); }
  const roomCam = new THREE.PerspectiveCamera(26, 1, .1, 80), roomShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dedbd3' })); room.add(roomShadow); let shown = null, pop = 1;
  function showroom(id, rect, dt, now) {
    resize(); if (!faces[id]) { face(id).catch(() => {}); if (shown) { scene.add(shown); shown.visible = false; shown = null; } roomShadow.scale.setScalar(.001); return chalk.render(room, roomCam); }
    const m = racer(id, true); if (shown !== m) { if (shown && shown.parent === room) scene.add(shown), shown.visible = false; shown = m; room.add(m); pop = 0; }
    pop = Math.min(1, pop + dt * 4.5); const u = m.userData, bounce = 1 + Math.sin(pop * Math.PI) * .07; m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, now * .55 + .5, 0); m.scale.setScalar(bounce); u.chassis.position.y = 0; u.chassis.rotation.set(0, 0, 0); u.chassis.scale.set(1, 1, 1); u.cone.visible = false; u.shell.visible = true; u.pivot.position.set(...u.def.neck); u.head.scale.setScalar(1); for (const w of u.wheels) { w.mesh.visible = true; if (w.fan) w.mesh.rotation.z = now * 5; else w.mesh.rotation.set(0, w.front ? .3 : 0, 0, 'YXZ'); }
    roomShadow.scale.set(u.def.length * .62, 1, u.def.length * .62);
    const top = u.def.neck[1] + u.head.position.y + u.head.userData.halfHeight, tall = top + .95, wide = Math.max(u.def.length * 1.38, 3.4), vh = 2 * Math.tan(13 * Math.PI / 180), d = Math.max(tall / vh * H / rect.height, wide / vh * H / rect.width); roomCam.aspect = W / H; roomCam.position.set(0, top * .5 + d * .2, d * .98); roomCam.lookAt(0, top * .5 - .02, 0); roomCam.setViewOffset(W, H, W / 2 - (rect.left + rect.width / 2), H / 2 - (rect.top + rect.height / 2), W, H); roomCam.updateMatrixWorld();
    stareAt(m, roomCam, { off: .2 }); return chalk.render(room, roomCam);
  }
  // back to the menu: whatever was broken is whole again
  const leave = () => { if (wreck()) arena.stop(); race = null; };
  const leaveRoom = () => { if (shown) { shown.scale.setScalar(1); scene.add(shown); shown.visible = false; shown = null; } };

  // just above somebody's head, as far as the screen goes. null if they are not on it, or not really there
  function over(i) {
    if (wreck()) return arena.over(i); const r = rec[i], q = r?.m.userData; if (!r || !r.m.visible || q.fade.value < .85) return null; V.set(r.cx, r.cy + q.def.neck[1] + q.head.position.y + q.head.userData.halfHeight + .04, r.cz).project(camera);
    return V.z < 1 && Math.abs(V.x) < .96 && Math.abs(V.y) < .8 ? { x: V.x * .5 + .5, y: -V.y * .5 + .5, d: Math.hypot(r.cx - rec[you.i].cx, r.cz - rec[you.i].cz) } : null;
  }
  const api = { canvas, renderer, camera, icons, full: false, all, ready, get arena() { return arena; }, get rec() { return rec; }, start: (r, o) => { leaveRoom(); start(r, o); }, before, event, frame, over, leave, showroom, gauge, get tier() { return tier; }, setTier, resize, get ghost() { return ghost; }, get size() { return [W, H]; } };
  resize(); await warm(scene, camera, chalk, () => document.hidden ? 0 : new Promise(r => setTimeout(r))); step(1); return api;
}
