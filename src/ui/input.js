// One thumb, anywhere on the screen. Or keys.
const FULL = 58, DRIFT_ON = 78, DRIFT_OFF = 52, FAR = 116;
export function makeInput(pad, knob) {
  const fingers = new Map(), keys = new Set(); let main = null, use = false, fire = false, drifting = false, touched = false;
  const now = () => performance.now();
  const show = () => { if (!main) { knob.hidden = true; return; } const dx = main.x - main.ax; knob.hidden = false; knob.style.transform = `translate(${main.ax}px,${main.ay}px)`; knob.firstChild.style.transform = `translate(${Math.max(-FAR, Math.min(FAR, dx))}px,0)`; knob.classList.toggle('far', Math.abs(dx) > (drifting ? DRIFT_OFF : DRIFT_ON)); };
  const down = (e) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); touched = e.pointerType !== 'mouse'; try { pad.setPointerCapture(e.pointerId); } catch {} const f = { id: e.pointerId, ax: e.clientX, ay: e.clientY, x: e.clientX, t: now(), far: 0 }; fingers.set(f.id, f); if (!main) main = f; show(); };
  const move = (e) => { const f = fingers.get(e.pointerId); if (!f) return; e.preventDefault(); f.x = e.clientX; f.far = Math.max(f.far, Math.abs(f.x - f.ax), Math.abs(e.clientY - f.ay)); const dx = f.x - f.ax; if (Math.abs(dx) > FAR) f.ax = f.x - Math.sign(dx) * FAR; if (f === main) show(); };       // past the end, the middle comes along
  const up = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(f.id); if (e.type === 'pointerup' && now() - f.t < 240 && f.far < 14) use = true; if (f === main) { main = [...fingers.values()][0] || null; if (main) main.ax = main.x; show(); } };
  pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up);
  pad.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ShiftLeft: 'd', ShiftRight: 'd' };
  const api = {
    on: false,
    key(e, press) { if (!api.on) return false; if (MAP[e.code]) { press ? keys.add(e.code) : keys.delete(e.code); return true; } if (press && !e.repeat) { if (e.code === 'Space') use = true; else if (e.code === 'KeyF' || e.code === 'ArrowUp' || e.code === 'KeyW') fire = true; } return ['Space', 'KeyF', 'ArrowUp', 'KeyW'].includes(e.code); },
    fire() { fire = true; },
    // fills in what the kart should do this step
    read(k) {
      const o = k.in; const held = (n) => { for (const c of keys) if (MAP[c] === n) return true; return false; }, l = held('l'), r = held('r'), d = held('d');
      if (l || r || d) {
        const s = (l ? 1 : 0) - (r ? 1 : 0); if (k.drift) { o.drift = d; o.steer = k.drift; o.tight = s === k.drift ? .9 : s ? 0 : .38; } else { o.steer = s; o.drift = d && !!s; o.tight = .5; } drifting = !!k.drift;
      } else if (main) {
        const dx = -(main.x - main.ax), a = Math.abs(dx);                     // the world's left is +x
        if (k.drift ? a < DRIFT_OFF || Math.sign(dx) !== k.drift : a < DRIFT_ON) drifting = false; else drifting = true;
        o.drift = drifting; o.steer = Math.sign(dx) * Math.pow(Math.min(1, Math.max(0, a - 4) / (FULL - 4)), 1.2); o.tight = Math.min(1, Math.max(0, (a - 60) / (FAR - 60)));
      } else { o.steer = 0; o.drift = false; o.tight = 0; drifting = false; }
      if (use) { o.use = true; use = false; } if (fire) { o.fire = true; fire = false; }
    },
    reset() { fingers.clear(); keys.clear(); main = null; use = fire = drifting = false; show(); },
    get touched() { return touched; },
  };
  return api;
}
