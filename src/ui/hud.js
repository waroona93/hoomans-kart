import { REST } from '../sim/wreck.js';
// What sits on top of a race or a wreck. Only touches the page when something changed.
export const fmt = (t, d = 1) => { const n = Math.floor(t * 10 ** d) / 10 ** d; return `${Math.floor(n / 60)}:${(n % 60).toFixed(d).padStart(d ? 3 + d : 2, '0')}`; };
export const commas = (n) => Math.round(n).toLocaleString('en-IN'), rupees = (n) => `₹${commas(n)}`;
export function makeHud(root, icons) {
  const $ = (s) => root.querySelector(s), was = {}, set = (k, v, fn) => { if (was[k] !== v) { was[k] = v; fn(v); } }, make = (cls, inner = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = inner; d.hidden = true; root.append(d); return d; };
  const el = { place: $('.place span'), of: $('.place small'), lap: $('.lap'), time: $('.time'), charge: $('.charge'), power: $('.power'), face: $('.power img'), item: $('.item'), pic: $('.item img'), toast: $('.toast'), slam: $('.slam'), hint: $('.hint'), lunge: $('.lunge'), gap: $('.gap'), hp: $('.hp'), now: $('.hp .now'), lag: $('.hp .lag'), ouch: $('.ouch') };
  const near = [0, 1].map(() => make('near', '<i></i><img alt="">')), cash = Array.from({ length: 5 }, () => make('cash')); let toastT = 0, slamT = 0, cashN = 0, shown = 0, kind = 'race', nearT = 0, close = [];
  const say = (box, text) => { box.replaceChildren(Object.assign(document.createElement('span'), { textContent: text })); box.hidden = false; };
  const again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const both = (k, secs, dt) => {
    set('charge', Math.round((k.active > 0 ? k.active / secs : k.power) * 50) * 2, v => el.charge.setAttribute('stroke-dasharray', `${v} 100`)); set('full', k.power >= 1 && !k.active, v => el.power.classList.toggle('full', v)); set('busy', k.active > 0, v => el.power.classList.toggle('busy', v));
    set('item', k.item || '', v => { el.pic.hidden = !v; el.item.classList.remove('new'); if (v) { el.pic.src = icons[v]; void el.item.offsetWidth; el.item.classList.add('new'); } });
    if (toastT > 0 && (toastT -= dt) <= 0) el.toast.hidden = true; if (slamT > 0 && (slamT -= dt) <= 0) el.slam.hidden = true;
  };
  return {
    pet(id, which = 'race') {
      kind = which; const w = kind === 'wreck'; el.face.src = `./assets/tiles/${id}.webp`; for (const k in was) delete was[k]; toastT = slamT = shown = nearT = 0; close = []; el.toast.hidden = el.slam.hidden = el.hint.hidden = el.gap.hidden = true; el.hp.hidden = el.lunge.hidden = !w; el.of.textContent = w ? 'left' : '/8'; for (const n of [...near, ...cash]) n.hidden = true; el.lag.style.transform = 'scaleX(1)';
    },
    update(k, race, dt) {
      set('place', k.place, v => el.place.textContent = v); set('lap', Math.min(race.laps, Math.max(1, k.lap + 1)), v => el.lap.textContent = `LAP ${v}/${race.laps}`); set('time', fmt(Math.max(0, k.done || race.t)), v => el.time.textContent = v); both(k, k.pet.secs, dt);
    },
    // karts left, what you owe, how much of you is left, and who is behind you
    wreck(k, w, dt, spot, [W, H]) {
      set('place', w.left, v => { el.place.textContent = v; again(el.place, 'tick'); }); set('lap', k.wrecks, v => el.lap.textContent = `${v} WRECKED`); shown += (k.bill - shown) * Math.min(1, dt * 7); if (k.bill - shown < 8) shown = k.bill; set('time', Math.round(shown / 10) * 10, v => el.time.textContent = rupees(v));
      const hp = Math.max(0, Math.min(1, k.hp / 100)); set('hp', Math.round(hp * 200), () => { el.now.style.transform = el.lag.style.transform = `scaleX(${hp})`; }); set('low', hp > .5 ? 0 : hp > .25 ? 1 : 2, v => { el.hp.classList.toggle('half', v === 1); el.hp.classList.toggle('low', v === 2); }); both(k, k.pet.arena.secs, dt);
      if ((nearT -= dt) <= 0) { nearT = .2; close = k.out || w.t < 0 ? [] : w.karts.filter(o => o !== k && !o.out).map(o => [Math.hypot(o.x - k.x, o.z - k.z), o]).filter(a => a[0] < 15).sort((a, b) => a[0] - b[0]).map(a => a[1]); }
      set('aim', k.lock >= 0 && !k.item && !(k.rest > 0) && !k.out && w.t > 0, v => el.item.classList.toggle('aim', v)); set('rest', k.item ? -1 : Math.ceil(k.rest / REST * 12), v => { el.lunge.style.setProperty('--r', `${100 - Math.max(0, v) / 12 * 100}%`); el.lunge.hidden = v < 0; el.lunge.classList.toggle('ready', v === 0); });
      let n = 0, px = 0, py = 0; for (const o of close) {
        if (n >= 2) break; const p = spot(o.i), hot = o.wind > 0 && o.mind.to === k.i; if (p.front && p.x > -.02 && p.x < 1.02 && p.y > 0 && p.y < 1.03) continue;
        let dx = (p.x - .5) * W, dy = (p.y - .5) * H; if (!p.front) { dx = -dx; dy = Math.abs(dy) + H; } const x0 = W / 2 - 42, up = H * .5 - 190, dn = H * .5 - 46, f = Math.min(x0 / Math.max(1, Math.abs(dx)), (dy < 0 ? up : dn) / Math.max(1, Math.abs(dy))), flip = document.body.classList.contains('swap'); let X = W / 2 + dx * f, Y = H / 2 + dy * f; if ((flip ? W - X : X) < 150 && Y > H - 262) { if (Math.abs(dx) * H > Math.abs(dy) * W) Y = H - 262; else X = flip ? W - 150 : 150; } if (n && Math.abs(X - px) < 56 && Math.abs(Y - py) < 58) Y = py + (Y > py && py < H * .62 ? 58 : -58); px = X; py = Y; const e = near[n++], d = Math.hypot(o.x - k.x, o.z - k.z);
        const q = o.id; if (e.dataset.pet !== q) { e.dataset.pet = q; e.lastChild.src = `./assets/tiles/${q}.webp`; } e.hidden = false; e.classList.toggle('hot', hot); e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${(hot ? 1.42 : Math.max(.72, Math.min(1.12, 1.3 - d / 26))).toFixed(2)})`; e.firstChild.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(2)}rad)`;
      }
      while (n < 2) near[n++].hidden = true;
    },
    // money goes up beside the pet's face, never over it
    cash(n, p, [W, H], face) { if (!p.front) return; let x = p.x * W, y = p.y * H; const fx = face.x * W, fy = face.y * H, room = W < 700 ? 122 : 108; if (Math.abs(x - fx) < room && y > fy - 80 && y < fy + 115) { const s = x < fx ? -1 : 1; x = fx + s * room; if (x < 60 || x > W - 60) x = fx - s * room; } const e = cash[cashN = (cashN + 1) % cash.length], big = n >= 9000; e.textContent = rupees(Math.round(n / 10) * 10); e.hidden = false; const half = e.textContent.length * (big ? 11.5 : 7.8) + 8; e.style.left = `${Math.max(half, Math.min(W - half, x)).toFixed(0)}px`; e.style.top = `${Math.max(150, Math.min(H - 170, y)).toFixed(0)}px`; e.classList.toggle('big', big); again(e, 'up'); },
    ouch(n) { el.ouch.style.setProperty('--n', Math.min(1, .3 + n / 34).toFixed(2)); again(el.ouch, 'hit'); again(el.hp, 'jolt'); },
    warn(on) { set('warn', on, v => { el.hint.classList.toggle('warn', v); el.hp.classList.toggle('draining', v); }); },
    toast(text, secs = 1.7) { say(el.toast, text); toastT = secs; }, get quiet() { return toastT <= .35; },
    slam(text, secs = .9) { el.slam.hidden = true; void el.slam.offsetWidth; el.slam.textContent = text; el.slam.classList.toggle('wordy', text.length > 8); el.slam.hidden = false; slamT = secs; },
    gap(text) { set('gap', text || '', v => { el.gap.hidden = !v; el.gap.textContent = v; }); },
    hint(text) { set('hint', text || '', v => { if (v) say(el.hint, v); else el.hint.hidden = true; }); },
  };
}
