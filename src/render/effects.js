// Dust, boosts, splashes, shadows, tyre marks: a few big paper-coloured lumps, all in a handful of draws.
import * as THREE from '../../vendor/three/three.module.js';
import { TILE as T } from './look.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), UPWARD = new THREE.Vector3(0, 1, 0);
export const STAGE = [T.cream, T.sky, T.pink, '#ff8a3c'];                 // what the drift dust turns into as it gets longer

// The face is the joke, so nothing that flies about is ever drawn between it and the eye.
const G = { r: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, q: 1 };
export const guard = (eye, face, r) => { G.r = r; G.x = eye.x; G.y = eye.y; G.z = eye.z; G.dx = face.x - eye.x; G.dy = face.y - eye.y; G.dz = face.z - eye.z; G.q = G.dx * G.dx + G.dy * G.dy + G.dz * G.dz || 1; };
export const hides = (x, y, z, s) => { if (!G.r) return false; const a = x - G.x, b = y - G.y, c = z - G.z, t = (a * G.dx + b * G.dy + c * G.dz) / G.q; if (t <= 0 || t > .98) return false; const u = a - G.dx * t, v = b - G.dy * t, w = c - G.dz * t, m = G.r * t + s; return u * u + v * v + w * w < m * m; };

export function makePuffs(scene, max = 190) {
  const mat = new THREE.MeshLambertMaterial({ flatShading: true }), mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat, max), list = [];
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, C.set('#fff')); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; scene.add(mesh);
  return {
    add(x, y, z, { vx = 0, vy = 1, vz = 0, r = .3, life = .5, col = T.cream, g = 0, grow = 1.4, drag = 2 } = {}) { if (list.length >= max) list.shift(); list.push({ x, y, z, vx, vy, vz, r, life, age: 0, col, g, grow, drag, a: Math.random() * 6 }); },
    burst(x, y, z, n, o = {}) { const { sp = 5, up = 3, cols = [o.col || T.cream] } = o; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .6, k = sp * (.6 + Math.random() * .6); this.add(x, y, z, { ...o, vx: Math.sin(a) * k, vz: Math.cos(a) * k, vy: up * (.6 + Math.random() * .7), col: cols[i % cols.length] }); } },
    tick(dt) {
      let n = 0;
      for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.age += dt; if (p.age >= p.life) { list.splice(i, 1); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      for (const p of list) { const t = p.age / p.life, r = p.r * (1 + (p.grow - 1) * t) * (t > .55 ? (1 - t) / .45 : 1); if (hides(p.x, p.y, p.z, r)) continue; M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.a, p.a * 2, p.a + p.age * 3)), S.set(r, r, r)); mesh.setMatrixAt(n, M); mesh.setColorAt(n, C.set(p.col)); n++; }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
    clear() { list.length = 0; mesh.count = 0; },
  };
}
export function makeShadows(scene, max = 24) {
  const g = new THREE.CircleGeometry(1, 14); g.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#23222c', transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), max);
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); let n = 0;
  return { begin() { n = 0; }, add(x, y, z, yaw, pitch, w, l) { if (n < max) { M.compose(P.set(x, y + .035, z), Q.setFromEuler(E.set(pitch, yaw, 0, 'YXZ')), S.set(w, 1, l)); E.order = 'XYZ'; mesh.setMatrixAt(n++, M); } }, end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; } };
}
// tyre marks behind the kart you are driving
export function makeMarks(scene, max = 150) {
  const pos = new Float32Array(max * 12), geo = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < max; i++) idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#4d4c50', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.frustumCulled = false; scene.add(m);
  let n = 0; let last = [], W = .13;
  return {
    lay(w, x, y, z, yaw) { const l = last[w], ax = Math.cos(yaw) * W, az = -Math.sin(yaw) * W, now = [x + ax, y + .03, z + az, x - ax, y + .03, z - az]; if (l) { const dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz < .25) return; pos.set([...l.p, ...now], (n % max) * 12); n++; geo.attributes.position.needsUpdate = true; } last[w] = { x, z, p: now }; },
    lift(w) { if (w == null) last = []; else last[w] = null; }, clear() { pos.fill(0); n = 0; geo.attributes.position.needsUpdate = true; this.lift(); },
  };
}

/* ---------- the arena only ---------- */
// bits of kart: thrown, bounced off the ground and the wall, left lying for a moment
export function makeShards(scene, max = 190) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), max), list = [], AX = new THREE.Vector3(), out = {};
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, C.set('#fff')); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; scene.add(mesh); const rgb = (c) => typeof c === 'string' ? (C.set(c), [C.r, C.g, C.b]) : c;
  return {
    add(x, y, z, vx, vy, vz, w, h, l, col, life = 3) { if (list.length >= max) list.shift(); const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u); list.push({ x, y, z, vx, vy, vz, w, h, l, col: rgb(col), life, age: 0, ax: Math.cos(a) * q, ay: u, az: Math.sin(a) * q, a: Math.random() * 6, spin: (6 + Math.random() * 16) * (Math.random() < .5 ? -1 : 1), still: false }); },
    // thrown mostly one way: dx, dz is where the hit went
    burst(x, y, z, n, { paint, dx = 0, dz = 0, sp = 6, up = 5, size = 1, life = 2.6 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = sp * (.3 + Math.random() * .9), s = size * (.5 + Math.random() * .9), flat = Math.random() < .6; this.add(x + (Math.random() - .5) * .5, y + (Math.random() - .3) * .5, z + (Math.random() - .5) * .5, Math.sin(a) * k + dx * sp * (.4 + Math.random()), up * (.35 + Math.random()), Math.cos(a) * k + dz * sp * (.4 + Math.random()), .34 * s, (flat ? .06 : .16) * s, (.2 + Math.random() * .34) * s, paint[Math.random() * paint.length | 0], life * (.6 + Math.random() * .8)); } },
    // hot little ones, gone at once
    sparks(x, y, z, n, dx, dz, sp = 7) { for (let i = 0; i < n; i++) this.add(x, y, z, dx * sp * Math.random() + (Math.random() - .5) * sp, 1 + Math.random() * 4, dz * sp * Math.random() + (Math.random() - .5) * sp, .05, .05, .26, i % 3 ? '#fbd34a' : '#ff8a3c', .16 + Math.random() * .26); },
    tick(dt, floor, wall) {
      let n = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]; p.age += dt; if (p.age >= p.life) { list.splice(i, 1); continue; } if (p.still) continue;
        p.vy -= 21 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.spin * dt; const g = floor(p.x, p.z) + p.h * .5 + .02;
        if (p.y < g) { p.y = g; if (p.vy < -1.6) { p.vy *= -.38; p.vx *= .62; p.vz *= .62; p.spin *= .55; } else { p.still = true; p.ax = 0; p.ay = 1; p.az = 0; } }
        if (wall(p.x, p.z, out) < .1) { const v = p.vx * out.nx + p.vz * out.nz; if (v < 0 && p.y < 1.2) { p.vx -= 1.6 * v * out.nx; p.vz -= 1.6 * v * out.nz; p.x += out.nx * .1; p.z += out.nz * .1; } }
      }
      for (const p of list) { if (hides(p.x, p.y, p.z, Math.max(p.w, p.h, p.l) * .6)) continue; const k = Math.min(1, (p.life - p.age) * 4); M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(AX.set(p.ax, p.ay, p.az), p.a), S.set(p.w * k, p.h * k, p.l * k)); mesh.setMatrixAt(n, M); mesh.setColorAt(n, C.setRGB(p.col[0], p.col[1], p.col[2])); n++; }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
    clear() { list.length = 0; mesh.count = 0; },
  };
}
// how much kart somebody has left, held above their head
export function makeBars(scene, max = 24) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.NoBlending, opacity: 0 }), mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, max), R = new THREE.Vector3(), F = new THREE.Vector3(); let n = 0;
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, C.set('#fff')); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.count = 0; scene.add(mesh);
  const put = (x, y, z, w, h, col, cam, near) => { M.compose(P.set(x, y, z).addScaledVector(F, near), cam.quaternion, S.set(w, h, 1)); mesh.setMatrixAt(n, M); mesh.setColorAt(n++, C.set(col)); };
  return {
    begin(cam) { n = 0; R.set(1, 0, 0).applyQuaternion(cam.quaternion); F.set(0, 0, 1).applyQuaternion(cam.quaternion); },
    add(x, y, z, w, h, full, col, cam) { if (n + 3 > max) return; put(x, y, z, w + h * .9, h * 1.9, T.ink, cam, 0); put(x, y, z, w, h, '#5b5d68', cam, .02); if (full > 0) { const q = w * full; put(x - R.x * (w - q) / 2, y - R.y * (w - q) / 2, z - R.z * (w - q) / 2, q, h, col, cam, .04); } },
    end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; },
  };
}
// a chalk ring under anything worth picking up
export function makeRings(scene, max = 40) {
  const mesh = new THREE.InstancedMesh(new THREE.RingGeometry(.86, 1, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: T.white, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), max); let n = 0;
  mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  return { begin() { n = 0; }, add(x, y, z, r) { if (n < max) mesh.setMatrixAt(n++, M.compose(P.set(x, y + .04, z), Q.identity(), S.set(r, 1, r))); }, end() { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; } };
}
// four corners round whoever your lunge would hit, a pointer over its head, and arrows on the ground all the way there
export function makeAim(scene) {
  const flat = (tris) => { const g = new THREE.BufferGeometry(), p = [], c = []; for (const [col, y, pts] of tris) { const k = new THREE.Color(col); for (const q of pts) { p.push(q[0], y, q[1]); c.push(k.r, k.g, k.b); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const quad = (a, b, d, e) => [a, d, b, a, e, d], arcs = (r0, r1, cut, col, y) => { const t = []; for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + cut, a1 = (q + 1) * Math.PI / 2 - cut, n = 7; for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n, P = (r, w) => [Math.sin(w) * r, Math.cos(w) * r]; t.push([col, y, quad(P(r0, u), P(r1, u), P(r1, v), P(r0, v))]); } } return t; };
  const vee = (w, l, t, col, y) => [-1, 1].map(s => [col, y, s > 0 ? quad([0, l], [w, 0], [w, -t], [0, l - t]) : quad([0, l - t], [-w, -t], [-w, 0], [0, l])]);
  const mat = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const ring = new THREE.Mesh(flat([...arcs(1.62, 2.42, .26, T.ink, 0), ...arcs(1.74, 2.3, .33, T.white, .006)]), mat()), way = new THREE.InstancedMesh(flat([...vee(.86, .74, .66, T.ink, 0), ...vee(.7, .59, .38, T.white, .006)]), mat(), 8); way.frustumCulled = false;
  // drawn like the health bars: finished art, so the chalk edge leaves it alone
  const pin = (() => { const g = new THREE.BufferGeometry(), I = new THREE.Color(T.ink), W = new THREE.Color(T.white), p = [], c = [], tri = (col, z, pts) => { for (const q of pts) { p.push(q[0], q[1], z); c.push(col.r, col.g, col.b); } }; tri(I, 0, [[-.78, .98], [0, -.16], [.78, .98]]); tri(W, .02, [[-.5, .83], [0, .1], [.5, .83]]); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, blending: THREE.NoBlending, opacity: 0 })); })();
  for (const m of [ring, way, pin]) { m.renderOrder = 3; m.visible = false; scene.add(m); } let on = 0, at = -1, pop = 0;
  return {
    ring, way, pin,
    // from: you. to: them. hot: the lunge is ready, so say where it goes. red: it has an arrow already
    tick(from, to, id, hot, dt, now, ground, cam, red) {
      on += ((to ? 1 : 0) - on) * Math.min(1, dt * 16); if (to && id !== at) { at = id; pop = 1; } if (!to) at = -1; pop = Math.max(0, pop - dt * 5); ring.visible = !!to && on > .05; way.visible = ring.visible && hot; pin.visible = way.visible && !red; if (!to) return;
      ring.position.set(to.x, ground(to.x, to.z) + .06, to.z); ring.rotation.y = now * (hot ? 1.6 : .5); ring.scale.setScalar((1 + pop * .5) * (hot ? 1 + Math.sin(now * 9) * .05 : .92)); ring.material.opacity = (hot ? 1 : .55) * on;
      if (cam) { const s = .72 + pop * .5; pin.position.set(to.x, to.top + .75 + Math.abs(Math.sin(now * 6)) * .32, to.z); pin.quaternion.copy(cam.quaternion); pin.scale.set(s, s, s); }
      const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz) || 1, a = 2.5, b = d - 2.9, step = 1.35; let n = 0; for (let q = a + now * 5 % step; q < b && n < 8; q += step) { const x = from.x + dx / d * q, z = from.z + dz / d * q, s = Math.min(1, (q - a) * 1.6 + .2, (b - q) * 1.6 + .2); way.setMatrixAt(n++, M.compose(P.set(x, ground(x, z) + .05, z), Q.setFromAxisAngle(UPWARD, Math.atan2(dx, dz)), S.set(s, 1, s))); } way.count = n; way.instanceMatrix.needsUpdate = true;
    },
    clear() { ring.visible = way.visible = pin.visible = false; on = 0; at = -1; },
  };
}
// where two karts met
export function makeStars(scene, n = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); x.lineJoin = 'round';
  const star = (k, col, line) => { x.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832, r = (i % 2 ? 58 : [116, 92, 108, 84, 118, 90, 104, 96, 114, 86, 100][i >> 1]) * k; x[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r); } x.closePath(); if (line) { x.lineWidth = 12; x.strokeStyle = T.ink; x.stroke(); } x.fillStyle = col; x.fill(); };
  star(1, T.white, true); star(.62, '#fbd98a'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const list = Array.from({ length: n }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 9, s: 1 }; }); let at = 0;
  return {
    add(X, Y, Z, s) { const p = list[at++ % n]; p.t = 0; p.s = s; p.m.position.set(X, Y, Z); p.m.material.rotation = Math.random() * 6; },
    tick(dt) { for (const p of list) { p.t += dt; const u = p.t / .17; p.m.visible = u < 1; if (u < 1) p.m.scale.setScalar(p.s * (u < .35 ? .5 + u / .35 * .6 : 1.1 - (u - .35) * 1.2)); } }, clear() { for (const p of list) { p.t = 9; p.m.visible = false; } },
  };
}
