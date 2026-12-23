// Item pictures for the buttons, photographed from the real 3D items.
import * as THREE from '../../vendor/three/three.module.js';
export function icon(renderer, mesh, { size = 160, turn = [.35, .5, 0], zoom = 1 } = {}) {
  const s = new THREE.Scene(), m = mesh.clone(), box = new THREE.Box3().setFromObject(m), r = box.getSize(new THREE.Vector3()).length() / 2, c = box.getCenter(new THREE.Vector3());
  const h = new THREE.Group(); m.position.sub(c); h.add(m); h.rotation.set(...turn); s.add(h, new THREE.HemisphereLight(0xffffff, 0xb0a898, Math.PI * .8));
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI * .55); sun.position.set(-1, 1.6, 1.4); s.add(sun);
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 100); cam.position.z = r / Math.sin(12 * Math.PI / 180) / zoom;
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(size * size * 4);
  const a = renderer.getClearAlpha(), col = renderer.getClearColor(new THREE.Color()); renderer.setClearColor(0x000000, 0);
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); renderer.setRenderTarget(null); renderer.setClearColor(col, a); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), im = x.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let i = 0; i < size; i++) { const k = ((size - 1 - y) * size + i) * 4, o = (y * size + i) * 4, al = px[k + 3] / 255; for (let j = 0; j < 3; j++) im.data[o + j] = al ? Math.min(255, px[k + j] / al) : 0; im.data[o + 3] = px[k + 3]; }
  x.putImageData(im, 0, 0); return cv;
}
