// The booking photo. Same line-up as our Mugshots: ruled height chart, the face, the dark board.
import { HEADS } from '../data/heads-blocks.js';
import { fmt, commas } from './hud.js';
const INK = '#111111', PAPER = '#F7F6F2', load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); }, seed = (s) => { let a = 7; for (const c of s) a = (a * 31 + c.charCodeAt(0)) >>> 0; return () => ((a = (Math.imul(a, 1103515245) + 12345) >>> 0) / 4294967296); };
const cache = new Map(), get = (s) => { if (!cache.has(s)) cache.set(s, load(s)); return cache.get(s); };
// a race books you for overspeeding, a wreck for property damage
const METAL = { gold: ['#e0ad3a', '#c18c22'], silver: ['#c9ccd1', '#a4a9b1'], bronze: ['#c07a45', '#995a2c'] };
export async function takePhoto(cv, { pet, name, time, bill, wrecks, medal }) {
  const broke = bill != null, charge = broke ? 'property damage' : 'overspeeding';
  const [face, logo] = await Promise.all([get(`./assets/faces-blocks/${pet}.webp`), get('./assets/logo/wordmark-offwhite.png'), document.fonts.load('80px "Hoomans Hand"', 'overspeeding 0.123 rs, property damage wrecked gold silver bronze')]);
  const W = cv.width, H = cv.height, x = cv.getContext('2d'), R = seed(pet), hand = (px) => `${px}px "Hoomans Hand"`; x.setTransform(1, 0, 0, 1, 0, 0); x.textBaseline = 'alphabetic';
  x.fillStyle = '#EFEDE6'; x.fillRect(0, 0, W, H);
  // height chart, ruled by hand
  const rule = (y, w, a) => { x.strokeStyle = INK; x.globalAlpha = a; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(-20 + u * (W + 40), y + Math.sin(u * 5 + y) * 2.4 + (R() - .5) * 1.6); } x.stroke(); x.globalAlpha = 1; };
  const gap = 182, low = H - 522, rows = Math.max(4, Math.floor((low - 60) / gap) + 1), top = low - (rows - 1) * gap; for (let i = 0; i < rows; i++) { const y = top + i * gap; rule(y, 6, .42); x.globalAlpha = .55; x.fillStyle = INK; x.font = hand(104); x.fillText(String(rows - i), 56, y - 18); x.globalAlpha = 1; if (i < rows - 1) for (const s of [.25, .5, .75]) { x.globalAlpha = .3; x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(W - 74 - (s === .5 ? 24 : 0), y + gap * s); x.lineTo(W - 40, y + gap * s + (R() - .5) * 3); x.stroke(); x.globalAlpha = 1; } }
  // the board
  const bw = 900, bh = 372, by = H - 62 - bh, tilt = (R() - .5) * .05;
  // the face, standing behind it
  const h = HEADS[pet], xs = h.outline.filter((_, i) => i % 2 === 0), x0 = Math.min(...xs), x1 = Math.max(...xs), fh = h.top - h.bottom, fw = x1 - x0, k = Math.min(840 / fw, (by + 14 - 70) / fh), fy = by + 14 - fh * k;
  x.drawImage(face, (W - fw * k) / 2 - x0 * k, fy - (h.h - h.top) * k, h.w * k, h.h * k);
  x.save(); x.translate(W / 2, by + bh / 2); x.rotate(tilt); x.translate(-bw / 2, -bh / 2); x.fillStyle = INK; x.beginPath(); x.roundRect ? x.roundRect(0, 0, bw, bh, 20) : x.rect(0, 0, bw, bh); x.fill();
  x.fillStyle = PAPER; x.textAlign = 'left'; const fit = (t, px, w) => { x.font = hand(px); const m = x.measureText(t).width; if (m > w) x.font = hand(px * w / m); };
  const tm = broke ? `rs ${commas(bill)}` : fmt(time, 2), thick = (t, X, Y, w) => { x.strokeStyle = PAPER; x.lineWidth = w; x.lineJoin = 'round'; x.strokeText(t, X, Y); x.fillText(t, X, Y); };
  if (broke) {
    // the charge is the joke, so that is the big one. what it owes is the number to beat
    fit(name.toLowerCase(), 112, 470); thick(name.toLowerCase(), 48, 102, 2.6); x.textAlign = 'right'; fit(`${wrecks} wrecked`, 100, 310); thick(`${wrecks} wrecked`, bw - 46, 102, 2.4);
    x.textAlign = 'left'; fit(charge, 190, 806); thick(charge, 48, 226, 3.6); fit(tm, 150, 480); thick(tm, 48, 342, 3.2);
  } else {
    fit(name.toLowerCase(), 158, 425); thick(name.toLowerCase(), 48, 142, 3); fit(charge, 128, 440); thick(charge, 50, 262, 2.5); x.textAlign = 'right'; { // our handwriting has no colon, so it is two full stops, one on top of the other
      const [m, rest] = tm.split(':'); let px = 158; x.font = hand(px); const wide = () => x.measureText(m).width + x.measureText('.').width * 1.5 + x.measureText(rest).width; if (wide() > 335) { px *= 335 / wide(); x.font = hand(px); }
      const dot = x.measureText('.').width, X = bw - 46 - x.measureText(rest).width; thick(rest, bw - 46, 142, 3); thick('.', X - dot * .25, 142 - px * .06, 3); thick('.', X - dot * .25 + 2, 142 - px * .31, 3); thick(m, X - dot * 1.5, 142, 3);
    }
  }
  // a medal goes on the board as well, painted, with its name written next to it
  if (medal && !broke) {
    const [c, d] = METAL[medal], cx = 96, cy = bh - 58, r = 33; x.save(); x.translate(cx, cy); x.rotate(-.08); x.fillStyle = '#d3202a'; x.beginPath(); x.moveTo(-24, -r - 24); x.lineTo(-3, -r - 24); x.lineTo(9, -r + 8); x.lineTo(-9, -r + 8); x.fill(); x.fillStyle = PAPER; x.beginPath(); x.moveTo(24, -r - 24); x.lineTo(3, -r - 24); x.lineTo(-9, -r + 8); x.lineTo(9, -r + 8); x.fill();
    const disc = (q, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 26; i++) { const u = i / 26 * 6.283; x.lineTo(Math.cos(u) * (q + Math.sin(u * 5 + 1) * 1.1), Math.sin(u) * (q + Math.cos(u * 4) * 1.1)); } x.fill(); }; disc(r, c); disc(r - 8, d); disc(r - 11, c); x.restore();
    x.textAlign = 'left'; x.font = hand(92); thick(medal, cx + 52, bh - 32, 2.2);
  }
  const lw = 300, lh = lw * logo.naturalHeight / logo.naturalWidth; x.drawImage(logo, bw - 46 - lw, bh - 48 - lh, lw, lh); x.restore();
  cv.setAttribute('aria-label', `booking photo: ${name}, ${charge}, ${tm}${medal && !broke ? `, ${medal}` : ''}${broke ? `, ${wrecks} wrecked` : ''}, Hoomans`);
}
