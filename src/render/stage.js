// Light, sky, haze and the camera. Early morning: low warm sun, cool shade.
import * as THREE from '../../vendor/three/three.module.js';
import { TILE } from './look.js';

export const SUN = new THREE.Vector3(.74, .64, .20).normalize();

export function makeRenderer(canvas, dpr) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  r.setPixelRatio(dpr); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
  return r;
}

export function buildStage(scene) {
  const HAZE = new THREE.Color(TILE.sky), L = (c, k = 1) => new THREE.Color().setRGB(c[0] / k, c[1] / k, c[2] / k, THREE.LinearSRGBColorSpace);
  scene.background = HAZE; scene.fog = new THREE.Fog(HAZE, 90, 520);
  // sun + sky add up to plain white on flat ground, so the road stays a true mid grey. Paint has almost no shading, only a second tone
  const sun = new THREE.DirectionalLight(L([.29, .27, .235], SUN.y), Math.PI), hemi = new THREE.HemisphereLight(L([.71, .73, .765]), L([.88, .86, .86]), Math.PI);
  const fill = new THREE.DirectionalLight(0xffffff, Math.PI * .14);
  // nothing in the world moves its shadow, so the whole lap is lit once and kept
  const mid = new THREE.Vector3(58, 0, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .12; sun.shadow.radius = 1.6; sun.shadow.intensity = .5;
  const c = sun.shadow.camera; c.left = c.bottom = -128; c.right = c.top = 128; c.near = 1; c.far = 420; sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(SUN, 210);
  scene.add(sun, sun.target, hemi, fill, fill.target);
  // the race lights the whole lap, the arena only itself
  const aim = (x, z, half) => { mid.set(x, 0, z); sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(SUN, 210); c.left = c.bottom = -half; c.right = c.top = half; c.updateProjectionMatrix(); sun.shadow.normalBias = half < 80 ? .06 : .12; };
  return { sun, fill, aim, rideWith(camera, x, y, z) { fill.position.copy(camera.position); fill.target.position.set(x, y, z); } };      // whatever the camera looks at is never in the dark
}
