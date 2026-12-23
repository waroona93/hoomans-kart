// Our own flat breed faces, cut out like a wooden toy. The front is the drawing
// itself, unlit, so every colour on screen is the colour that was drawn.
import * as THREE from '../../vendor/three/three.module.js';
import { HEADS } from '../data/heads-blocks.js';

const DEPTH = 0.38;

// paint the drawing over spread copies of itself, so the cut edge never shows a pale rim
async function bleed(img, breathe) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d');
  for (const r of [26, 18, 12, 8, 5, 3, 1.5]) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.drawImage(img, Math.cos(a) * r, Math.sin(a) * r); } if (breathe) await breathe(); }
  x.drawImage(img, 0, 0);
  return c;
}

// The painted edge is the cut, so the alpha stays and only the colour is spread
export async function loadFace(id, breathe) {
  const img = new Image(); img.src = `./assets/faces-blocks/${id}.webp`; await img.decode();
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const a = x.getImageData(0, 0, w, h).data;
  x.clearRect(0, 0, w, h); x.drawImage(await bleed(img, breathe), 0, 0); const b = x.getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((h - 1 - j) * w + i) * 4, k = (j * w + i) * 4; d[o] = b[k]; d[o + 1] = b[k + 1]; d[o + 2] = b[k + 2]; d[o + 3] = a[k + 3]; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

const pairs = (a) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i], a[i + 1])); return o; };

// alpha 0 tells the chalk pass to leave these pixels alone: they are already painted
export const asPainted = (m) => { m.transparent = true; m.blending = THREE.NoBlending; m.opacity = 0; return m; };

export function buildHead(id, tex, fade = { value: 1 }) {
  const h = HEADS[id], k = h.px, mid = (h.top + h.bottom) / 2, out = pairs(h.outline), n = out.length, zf = DEPTH / 2, zb = -DEPTH / 2;
  const X = (x) => (x - h.cx) * k, Y = (y) => (y - mid) * k, p = [], col = [];
  // front: the painting itself on a flat card, cut by its own brushed edge
  const gf = new THREE.PlaneGeometry(h.w * k, h.h * k); gf.translate(X(h.w / 2), Y(h.h / 2), zf);
  // thickness, in the coat a brush-width in from the edge
  const inn = out.map((q, i) => { const a = out[(i + n - 1) % n], b = out[(i + 1) % n], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return new THREE.Vector2(q.x - dy / l * 9, q.y + dx / l * 9); });
  const im = tex.image, sx = im.width / h.w, sy = im.height / h.h, c0 = new THREE.Color();
  const raw = inn.map((q) => { const s = [0, 0, 0]; let m = 0; for (let v = -7; v <= 7; v += 2) for (let u = -7; u <= 7; u += 2) { const x = Math.round((q.x + u) * sx), y = Math.round((q.y + v) * sy), o = (y * im.width + x) * 4; if (x < 0 || y < 0 || x >= im.width || y >= im.height || im.data[o + 3] < 200) continue; c0.setRGB(im.data[o] / 255, im.data[o + 1] / 255, im.data[o + 2] / 255, THREE.SRGBColorSpace); s[0] += c0.r; s[1] += c0.g; s[2] += c0.b; m++; } return m ? s.map(v => v / m) : null; });
  for (let i = 0; i < 2 * n; i++) raw[i % n] ??= raw[(i + n - 1) % n];
  const coat = raw.map((_, i) => [0, 1, 2].map(k => .62 * (raw[(i + n - 1) % n][k] + 2 * raw[i][k] + raw[(i + 1) % n][k]) / 4));      // one shade darker, evened out
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = out[i], b = out[j];
    for (const [q, z, c] of [[a, zb, coat[i]], [b, zb, coat[j]], [b, zf - .004, coat[j]], [a, zb, coat[i]], [b, zf - .004, coat[j]], [a, zf - .004, coat[i]]]) { p.push(X(q.x), Y(q.y), z); col.push(...c); }
  }
  for (const t of THREE.ShapeUtils.triangulateShape(out, [])) for (const i of [t[0], t[2], t[1]]) { p.push(X(out[i].x), Y(out[i].y), zb); col.push(...coat[0]); }
  const gs = new THREE.BufferGeometry();
  for (const [name, arr, c] of [['position', p, 3], ['color', col, 3]]) gs.setAttribute(name, new THREE.Float32BufferAttribute(arr, c));
  const g = new THREE.Group();
  const mf = new THREE.Mesh(gf, cutout(tex, fade)), side = new THREE.Mesh(gs, withFade(asPainted(new THREE.MeshBasicMaterial({ vertexColors: true })), fade));
  g.add(side, mf);
  const chin = (h.chin - mid) * k;
  g.userData = { halfHeight: (h.top - h.bottom) / 2 * k, halfWidth: (Math.max(...out.map(q => q.x)) - Math.min(...out.map(q => q.x))) / 2 * k, lift: -.86 - chin };
  return g;
}
// a kart between you and your pet dissolves like a dry brush, so nothing ever covers the face
export const DISSOLVE = 'uniform float fade; void dissolve(){ if (fade < .99) { vec2 p = mod(floor(gl_FragCoord.xy * .5), 4.); float a = mod(p.x * 5. + p.y * 9. + mod(p.x * p.y, 3.) * 2., 16.) / 16.; if (a >= fade) discard; } }';
export function withFade(mat, fade) {
  mat.onBeforeCompile = (s) => { s.uniforms.fade = fade; s.fragmentShader = s.fragmentShader.replace('void main() {', DISSOLVE + '\nvoid main() {\n  dissolve();'); }; mat.customProgramCacheKey = () => 'fade'; return mat;
}
// the painting, cut by its own alpha, written with alpha 0
function cutout(tex, fade) {
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, fade },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: DISSOLVE + 'uniform sampler2D map; varying vec2 vUv; void main(){ dissolve(); vec4 c = texture2D(map, vUv); if (c.a < .5) discard; gl_FragColor = vec4(c.rgb, 0.); }',
  });
  m.transparent = true; m.blending = THREE.NoBlending; m.depthWrite = true;
  return m;
}
