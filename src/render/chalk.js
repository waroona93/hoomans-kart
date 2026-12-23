// The Breed Blocks finish, done once over the whole frame: every edge gets the
// broken, chalky rim of a dry brush, and everything sits on one sheet of paper.
// Pixels written with alpha 0 (the faces) are already paintings and pass through.
import * as THREE from '../../vendor/three/three.module.js';
import { rng } from './geo.js';

function tooth(size = 256) {
  // r,g: where the bristles skip. b: the paper
  const R = rng(9), d = new Uint8Array(size * size * 4), layer = (cell) => { const n = size / cell, v = Float32Array.from({ length: n * n }, R); return (x, y) => { const u = x / cell, w = y / cell, a = Math.floor(u), b = Math.floor(w), s = u - a, t = w - b, g = (p, q) => v[((q % n) * n) + (p % n)]; return (g(a, b) * (1 - s) + g(a + 1, b) * s) * (1 - t) + (g(a, b + 1) * (1 - s) + g(a + 1, b + 1) * s) * t; }; };
  const f = [layer(2), layer(4), layer(8), layer(2), layer(4), layer(8), layer(1), layer(2), layer(4)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const o = (y * size + x) * 4, m = (a, b, c, i) => a * f[i](x, y) + b * f[i + 1](x, y) + c * f[i + 2](x, y); d[o] = m(.4, .4, .2, 0) * 255; d[o + 1] = m(.4, .4, .2, 3) * 255; d[o + 2] = m(.35, .4, .25, 6) * 255; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function makeChalk(renderer, { edge = .95, paper = .10 } = {}) {
  const size = new THREE.Vector2(), rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: rt.texture }, tooth: { value: tooth() }, px: { value: new THREE.Vector2() }, dpr: { value: 1 }, edge: { value: 1 }, paper: { value: paper } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D map, tooth; uniform vec2 px; uniform float dpr, edge, paper; varying vec2 vUv;
      void main(){
        vec2 q = gl_FragCoord.xy / (256. * dpr);
        vec3 n = texture2D(tooth, q * 2.7).rgb;
        vec4 own = texture2D(map, vUv);
        vec4 moved = texture2D(map, vUv + (n.rg - .5) * 2. * edge * px * 1.6);
        vec3 c = own.a < .5 || moved.a < .5 ? own.rgb : moved.rgb;
        if (own.a > .5) c *= 1. + (n.b - .5) * paper;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scene = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad);
  // follow the canvas: call after every change of size or sharpness
  const fit = () => { renderer.getDrawingBufferSize(size); const dpr = renderer.getPixelRatio(), u = mat.uniforms; rt.setSize(size.x, size.y); u.px.value.set(1 / size.x, 1 / size.y); u.dpr.value = dpr; u.edge.value = edge * dpr; }; fit();
  return { rt, fit, touch(s, c) { renderer.setRenderTarget(rt); renderer.render(s, c); renderer.setRenderTarget(null); }, render(s, c) { renderer.setRenderTarget(rt); renderer.render(s, c); const { calls, triangles } = renderer.info.render; renderer.setRenderTarget(null); renderer.render(scene, cam); return { calls: calls + 1, tris: triangles }; } };
}
