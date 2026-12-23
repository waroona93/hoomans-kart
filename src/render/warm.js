// A phone stops for a moment the first time it is asked to draw something. So everything gets drawn
// once ahead of time, a few things at a time, where nobody can see it, and nothing is new once you are driving.
const LAYER = 7, seen = new WeakSet();
export async function warm(scene, camera, chalk, breathe = async () => {}) {
  const eye = camera.clone(), all = [], lights = []; eye.layers.set(LAYER); eye.position.set(0, 60, 0); eye.lookAt(0, 0, 0); eye.updateMatrixWorld();
  scene.traverse(o => { if (o.isLight) lights.push(o); else if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && !seen.has(o)) all.push(o); }); for (const l of lights) l.layers.enable(LAYER);
  for (let i = 0; i < all.length; i += 9) {
    const undo = [], keep = (o, key, v) => { undo.push([o, key, o[key]]); o[key] = v; };
    for (const o of all.slice(i, i + 9)) { seen.add(o); for (let p = o; p; p = p.parent) if (!p.visible) keep(p, 'visible', true); keep(o, 'frustumCulled', false); if (o.isInstancedMesh && !o.count) keep(o, 'count', 1); o.layers.enable(LAYER); undo.push([o]); }
    chalk.touch(scene, eye); for (const [o, key, v] of undo.reverse()) if (key) o[key] = v; else o.layers.disable(LAYER); await breathe();
  }
  for (const l of lights) l.layers.disable(LAYER); return all.length;
}
