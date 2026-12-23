// One thumb, anywhere on the screen. Or keys. The two buttons on the left are for the other thumb.
const FULL = 58, DRIFT_ON = 78, DRIFT_OFF = 52, FAR = 116, BACK_ON = 46, BACK_OFF = 26, LOW = 92;
export function makeInput(pad, knob) {
  const fingers = new Map(), keys = new Set(); let main = null, use = false, fire = false, drifting = false, touched = false, back = false;
  const now = () => performance.now();
  const show = () => { if (!main) { knob.hidden = true; return; } const dx = main.x - main.ax, dy = api.back ? Math.max(0, Math.min(LOW, main.y - main.ay)) : 0; knob.hidden = false; knob.style.transform = `translate(${main.ax}px,${main.ay}px)`; knob.firstChild.style.transform = `translate(${Math.max(-FAR, Math.min(FAR, dx))}px,${dy}px)`; knob.classList.toggle('far', Math.abs(dx) > (drifting ? DRIFT_OFF : DRIFT_ON)); };
  const down = (e) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); touched = e.pointerType !== 'mouse'; try { pad.setPointerCapture(e.pointerId); } catch {} const f = { id: e.pointerId, ax: e.clientX, ay: e.clientY, x: e.clientX, y: e.clientY, t: now(), far: 0 }; fingers.set(f.id, f); if (!main) main = f; show(); };
  const move = (e) => { const f = fingers.get(e.pointerId); if (!f) return; e.preventDefault(); f.x = e.clientX; f.y = e.clientY; f.far = Math.max(f.far, Math.abs(f.x - f.ax), Math.abs(e.clientY - f.ay)); const dx = f.x - f.ax; if (Math.abs(dx) > FAR) f.ax = f.x - Math.sign(dx) * FAR; f.ay = Math.max(f.y - LOW, Math.min(f.y + 12, f.ay)); if (f === main) show(); };       // past the end, the middle comes along
  const up = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(f.id); if (e.type === 'pointerup' && now() - f.t < 240 && f.far < 14) use = true; if (f === main) { main = [...fingers.values()][0] || null; if (main) { main.ax = main.x; main.ay = main.y; } back = false; show(); } };
  pad.addEventListener('pointerdown', down); pad.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up);
  pad.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false }); pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ShiftLeft: 'd', ShiftRight: 'd' };
  const api = {
    on: false, back: false,                                                // back: this game has a reverse
    key(e, press) { if (!api.on) return false; if (MAP[e.code]) { press ? keys.add(e.code) : keys.delete(e.code); return true; } if (press && !e.repeat) { if (e.code === 'Space') use = true; else if (e.code === 'KeyF' || e.code === 'ArrowUp' || e.code === 'KeyW') fire = true; } return ['Space', 'KeyF', 'ArrowUp', 'KeyW'].includes(e.code); },
    fire() { fire = true; }, use() { use = true; },
    // fills in what the kart should do this step
    read(k) {
      const o = k.in; o.back = 0; const held = (n) => { for (const c of keys) if (MAP[c] === n) return true; return false; }, l = held('l'), r = held('r'), d = held('d');
      if (l || r || d) {
        const s = (l ? 1 : 0) - (r ? 1 : 0); back = api.back && d && (back || !(l || r)); if (back) { o.back = 1; o.steer = s; o.drift = false; o.tight = 0; } else if (k.drift) { o.drift = d; o.steer = k.drift; o.tight = s === k.drift ? .9 : s ? 0 : .38; } else { o.steer = s; o.drift = d && !!s; o.tight = .5; } drifting = !!k.drift;
      } else if (main) {
        const dy = main.y - main.ay; back = api.back && (back ? dy > BACK_OFF : dy > BACK_ON && dy > Math.abs(main.x - main.ax) * .75);
        const dx = -(main.x - main.ax), a = Math.abs(dx);                     // the world's left is +x
        if (k.drift ? a < DRIFT_OFF || Math.sign(dx) !== k.drift : a < DRIFT_ON) drifting = false; else drifting = true;
        o.drift = drifting; o.steer = Math.sign(dx) * Math.pow(Math.min(1, Math.max(0, a - 4) / (FULL - 4)), 1.2); o.tight = Math.min(1, Math.max(0, (a - 60) / (FAR - 60))); if (back) { o.back = 1; o.drift = drifting = false; }
      } else { o.steer = 0; o.drift = false; o.tight = 0; drifting = back = false; }
      if (use) { o.use = true; use = false; } if (fire) { o.fire = true; fire = false; }
    },
    reset() { fingers.clear(); keys.clear(); main = null; use = fire = drifting = back = false; show(); },
    get touched() { return touched; },
  };
  return api;
}
