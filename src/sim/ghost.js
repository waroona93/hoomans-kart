// A whole race inside a link. Two samples a second, two bytes each: how far, and how far to the side.
// Anything that comes back from a link is a stranger's: check all of it, trust none of it.
import { MAIN, PARK, LENGTH, PARK_IN, parkRate, sample, height, wrap, lapProgress } from './track.js';
import { IDS } from './pets.js';

const VER = 2, BILL = 1, STEP = .5, Q = .08, SIDE = 35 / 255, MAXN = 480;      // VER 2: the lap got longer, so an old race no longer fits it
export const NAME_MAX = 12;
export function cleanName(v) { return Array.from(String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{N}\p{M} .'_-]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, NAME_MAX).join('').trim(); }

export class Recorder {
  constructor(k) { this.k = k; this.list = []; }
  step(t) { const k = this.k; if (t < 0 || (k.done && t > k.done + STEP) || this.list.length >= MAXN) return; if (t >= this.list.length * STEP - 1e-6) this.list.push({ path: k.path, prog: k.prog, off: k.off }); }
}
// FNV-1a, folded to three bytes. Not a lock, just enough that an edited link is never mistaken for a race
const check = (b, n) => { let h = 0x811c9dc5; for (let i = 0; i < n; i++) h = Math.imul(h ^ b[i], 0x01000193); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return [h >>> 16 & 255, h >>> 8 & 255, h & 255]; };
const b64 = (u) => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

export function encode({ pet, name, time, list }) {
  const n = Math.min(MAXN, list.length), nm = new TextEncoder().encode(cleanName(name)), gaps = []; let open = -1;
  for (let i = 0; i <= n; i++) { const p = i < n && list[i].path; if (p && open < 0) open = i; if (!p && open >= 0) { gaps.push([open, i]); open = -1; } }
  const p0 = Math.round((list[0].prog + 100) * 10), t = Math.floor(time * 100 + 1e-6), o = [VER, IDS.indexOf(pet), t >> 8, t & 255, p0 >> 8, p0 & 255, n >> 8, n & 255, Math.min(9, gaps.length)];
  for (const [a, b] of gaps.slice(0, 9)) o.push(a >> 8, a & 255, b >> 8, b & 255);
  o.push(nm.length, ...nm); let at = p0 / 10 - 100;
  for (let i = 0; i < n; i++) { const d = Math.max(0, Math.min(255, Math.round((list[i].prog - at) / Q))); at += d * Q; o.push(d, Math.max(0, Math.min(255, Math.round(list[i].off / SIDE + 127.5)))); }
  o.push(...check(o, o.length)); return b64(Uint8Array.from(o));
}

// returns a ghost, or null for anything at all that is not right
export function decode(text, laps = 3) {
  try {
    if (typeof text !== 'string' || text.length < 40 || text.length > 1600 || !/^[A-Za-z0-9_-]+$/.test(text)) return null;
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/')), b = Uint8Array.from(bin, c => c.charCodeAt(0)), L = b.length, sum = check(b, L - 3);
    if (b64(b) !== text || sum.some((v, j) => v !== b[L - 3 + j]) || b[0] !== VER || b[1] >= IDS.length) return null;
    const time = (b[2] << 8 | b[3]) / 100, n = b[6] << 8 | b[7], m = b[8]; let at = (b[4] << 8 | b[5]) / 10 - 100, i = 9;
    if (!(time > 70 && time < 235) || n < 90 || n > MAXN || m > 9 || at > 0 || at < -60) return null;
    const park = new Uint8Array(n); let last = 0;
    for (let g = 0; g < m; g++) { const a = b[i] << 8 | b[i + 1], z = b[i + 2] << 8 | b[i + 3]; i += 4; if (a < last || z <= a || z > n) return null; park.fill(1, a, z); last = z; }
    const len = b[i++]; if (len > NAME_MAX * 4 || i + len + 2 * n + 3 !== L) return null;
    const name = cleanName(new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(i, i + len))); i += len;
    const P = new Float64Array(n), O = new Float64Array(n); for (let k = 0; k < n; k++) { at += b[i++] * Q; P[k] = at; O[k] = (b[i++] - 127.5) * SIDE; }
    const end = Math.min(n - 1, Math.floor(time / STEP)); if (Math.abs(n - 1 - time / STEP) > 2.5 || Math.abs(P[end] - laps * LENGTH) > 32) return null;
    return new Ghost(IDS[b[1]], name, time, P, O, park);
  } catch { return null; }
}

// A wreck has no ghost, only a bill. Same rules: a stranger wrote it, so all of it is checked
const TOP = 3e6;
export function encodeScore({ pet, name, bill, wrecks, place }) {
  const nm = new TextEncoder().encode(cleanName(name)), n = Math.min(TOP, Math.max(0, Math.round(bill))), o = [BILL, IDS.indexOf(pet), place, wrecks, n >> 16 & 255, n >> 8 & 255, n & 255, nm.length, ...nm];
  o.push(...check(o, o.length)); return b64(Uint8Array.from(o));
}
export function decodeScore(text) {
  try {
    if (typeof text !== 'string' || text.length < 14 || text.length > 90 || !/^[A-Za-z0-9_-]+$/.test(text)) return null;
    const b = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), L = b.length, sum = check(b, L - 3), bill = b[4] << 16 | b[5] << 8 | b[6], len = b[7];
    if (b64(b) !== text || sum.some((v, j) => v !== b[L - 3 + j]) || b[0] !== BILL || b[1] >= IDS.length || b[2] < 1 || b[2] > 8 || b[3] > 7 || bill > TOP || len > NAME_MAX * 4 || 8 + len + 3 !== L) return null;
    return { pet: IDS[b[1]], place: b[2], wrecks: b[3], bill, name: cleanName(new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(8, 8 + len))) };
  } catch { return null; }
}

const f = {}, g = {};
export class Ghost {
  constructor(pet, name, time, P, O, park) { Object.assign(this, { pet, name, time, P, O, park, n: P.length }); }
  spot(prog, off, path, out) {
    const s = ((prog % LENGTH) + LENGTH) % LENGTH, q = path ? (s - PARK_IN) / parkRate : s; sample(path ? PARK : MAIN, q, f);
    out.x = f.x + f.tz * off; out.z = f.z - f.tx * off; out.y = path ? 0 : height(s); out.h = Math.atan2(f.tx, f.tz); return out;
  }
  at(t, out) {
    const u = Math.min(this.n - 1.001, Math.max(0, t / STEP)), i = Math.floor(u), k = u - i, c = (A) => { const p = A[Math.max(0, i - 1)], q = A[i], r = A[i + 1], s = A[Math.min(this.n - 1, i + 2)]; return q + .5 * k * (r - p + k * (2 * p - 5 * q + 4 * r - s + k * (3 * (q - r) + s - p))); };
    if (this.park[i] === this.park[i + 1]) { this.spot(c(this.P), this.park[Math.max(0, i - 1)] === this.park[i] ? c(this.O) : this.O[i] + (this.O[i + 1] - this.O[i]) * k, this.park[i], out); }
    else { this.spot(this.P[i], this.O[i], this.park[i], out); this.spot(this.P[i + 1], this.O[i + 1], this.park[i + 1], g); out.h = Math.atan2(g.x - out.x, g.z - out.z); out.x += (g.x - out.x) * k; out.z += (g.z - out.z) * k; out.y += (g.y - out.y) * k; }
    out.prog = c(this.P); return out;
  }
}
