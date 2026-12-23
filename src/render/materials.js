import * as THREE from '../../vendor/three/three.module.js';
import { rng } from './geo.js';

// soft low-res blotches, like a texture that was 64 pixels wide on a disc
function noiseTexture(size, seed, lo, hi, blur) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'), R = rng(seed), im = x.createImageData(size, size), f = new Float32Array(size * size);
  for (const [cell, amp] of [[size / 4, .5], [size / 8, .3], [size / 16 * (blur ? 1 : .5), .35]]) {
    const n = Math.max(2, Math.round(size / cell)), v = Array.from({ length: n * n }, R);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const u = i / size * n, w = j / size * n, a = Math.floor(u), b = Math.floor(w), s = u - a, t = w - b, g = (p, q) => v[((q + n) % n) * n + (p + n) % n];
      const sx = s * s * (3 - 2 * s), sy = t * t * (3 - 2 * t);
      f[j * size + i] += amp * ((g(a, b) * (1 - sx) + g(a + 1, b) * sx) * (1 - sy) + (g(a, b + 1) * (1 - sx) + g(a + 1, b + 1) * sx) * sy);
    }
  }
  for (let i = 0; i < f.length; i++) { const v = Math.round(lo + (hi - lo) * Math.min(1, Math.max(0, f[i] / 1.15))); im.data.set([v, v, v, 255], i * 4); }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// gouache on rough paper: brush blotches in the world, the tooth of the paper in chalk.js
export function makeMaterials() {
  const grain = noiseTexture(128, 5, 243, 255, false);
  const world = new THREE.MeshLambertMaterial({ vertexColors: true, map: grain });
  const toy = new THREE.MeshLambertMaterial({ vertexColors: true });        // pets and karts: clean paint
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });         // things that ignore light
  return { world, toy, glow, grain, noiseTexture };
}
