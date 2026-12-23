// The lap, as plain numbers. No graphics in here: the race and the drawing both read this.
// Heading +z, "left" is +x. Offsets are metres to the left of the centre line.
export const ROAD = 5.2;             // half width
export const KERB = .42, WALK = 3.4;
const EDGE = ROAD + KERB;

// centripetal Catmull-Rom through the points, resampled to even steps of about a metre
function spline(P, closed) {
  const n = P.length, at = (i) => closed ? P[(i + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i];
  const raw = [], segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = [0];
    for (let j = 1; j < 4; j++) k.push(k[j - 1] + Math.sqrt(Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])));
    for (let q = 0; q < 60; q++) {
      const t = k[1] + (k[2] - k[1]) * q / 60, L = (a, b, ta, tb) => [0, 1].map(d => a[d] * (tb - t) / (tb - ta) + b[d] * (t - ta) / (tb - ta));
      const a1 = L(p[0], p[1], k[0], k[1]), a2 = L(p[1], p[2], k[1], k[2]), a3 = L(p[2], p[3], k[2], k[3]);
      raw.push(L(L(a1, a2, k[0], k[2]), L(a2, a3, k[1], k[3]), k[1], k[2]));
    }
  }
  raw.push(closed ? raw[0] : P[n - 1]);
  const d = [0]; for (let i = 1; i < raw.length; i++) d.push(d[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const len = d[d.length - 1], N = Math.round(len), step = len / N, M = closed ? N : N + 1, X = new Float64Array(M), Z = new Float64Array(M);
  for (let i = 0, j = 0; i < M; i++) { const s = i * step; while (j < d.length - 2 && d[j + 1] < s) j++; const u = (s - d[j]) / (d[j + 1] - d[j] || 1); X[i] = raw[j][0] + (raw[j + 1][0] - raw[j][0]) * u; Z[i] = raw[j][1] + (raw[j + 1][1] - raw[j][1]) * u; }
  const TX = new Float64Array(M), TZ = new Float64Array(M), K = new Float64Array(M), w = (i) => closed ? (i + M) % M : Math.min(M - 1, Math.max(0, i));
  for (let i = 0; i < M; i++) { const a = w(i - 1), b = w(i + 1), dx = X[b] - X[a], dz = Z[b] - Z[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  for (let i = 0; i < M; i++) { const a = w(i - 2), b = w(i + 2); K[i] = (TX[b] * TZ[a] - TZ[b] * TX[a]) / (4 * step); }      // + bends left
  return { len, step, n: M, closed, X, Z, TX, TZ, K };
}

// up the drive, out of the gate, round by the main road, in past the barrier, down through the basement,
// round the park, under the washing, over the plywood, round the water tank and home
const PTS = [[0, 0], [0, 32], [0, 58], [-7, 82], [-22.5, 100], [-37.6, 115.5], [-42, 127], [-39.8, 137.5], [-32.5, 145.3], [-22, 148.2], [-4, 146.5], [14, 141], [36, 130], [60, 115], [78, 94], [86, 64], [86, 36], [87, 12], [101, -4], [121, -14], [130, -36], [115, -59], [84, -66], [56, -78], [24, -86], [-12, -91], [-46, -93], [-56, -90.3], [-63.3, -83], [-66, -73], [-63.3, -63], [-56, -55.7], [-46, -53], [-32, -53.4], [-18, -54], [-9, -51.6], [-2.4, -45], [0, -36], [0, -16]];
export const MAIN = spline(PTS, true);
// the way through the park: straight on where the road goes round
export const PARK = spline([[86.6, 14], [86, 2], [84, -16], [85, -36], [84, -52], [80, -67]], false);
export const LENGTH = MAIN.len;

export function sample(P, s, out = {}) {
  let q = s / P.step; if (P.closed) q = ((q % P.n) + P.n) % P.n; else q = Math.min(P.n - 1.0001, Math.max(0, q));
  const i = Math.floor(q), j = P.closed ? (i + 1) % P.n : Math.min(P.n - 1, i + 1), u = q - i;
  out.x = P.X[i] + (P.X[j] - P.X[i]) * u; out.z = P.Z[i] + (P.Z[j] - P.Z[i]) * u;
  const tx = P.TX[i] + (P.TX[j] - P.TX[i]) * u, tz = P.TZ[i] + (P.TZ[j] - P.TZ[i]) * u, l = Math.hypot(tx, tz) || 1;
  out.tx = tx / l; out.tz = tz / l; out.k = P.K[i] + (P.K[j] - P.K[i]) * u; out.i = i;
  return out;
}
// nearest place on the line, looked for around `hint` only
const pr = { s: 0, off: 0 };
export function project(P, x, z, hint, reach = 9) {
  const c = Math.round(hint / P.step); let best = 1e9, bi = 0;
  for (let k = -reach; k <= reach; k++) { let i = c + k; if (P.closed) i = ((i % P.n) + P.n) % P.n; else if (i < 0 || i >= P.n) continue; const dx = x - P.X[i], dz = z - P.Z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
  const dx = x - P.X[bi], dz = z - P.Z[bi], along = dx * P.TX[bi] + dz * P.TZ[bi];
  let s = bi * P.step + Math.max(-P.step, Math.min(P.step, along)); if (P.closed) s = ((s % P.len) + P.len) % P.len;
  pr.s = s; pr.off = dx * P.TZ[bi] - dz * P.TX[bi];
  return pr;
}
export const wrap = (d) => { d = ((d % LENGTH) + LENGTH) % LENGTH; return d > LENGTH / 2 ? d - LENGTH : d; };       // shortest signed way round

const near = (x, z) => project(MAIN, x, z, MAIN.len / 2, Math.ceil(MAIN.n / 2)).s;

// where the park path leaves and rejoins the road
export const PARK_IN = near(PARK.X[0], PARK.Z[0]), PARK_OUT = near(PARK.X[PARK.n - 1], PARK.Z[PARK.n - 1]);
export const PARK_HALF = 8.5;

// the basement: down, along, up
export const TUNNEL = { a: near(83.6, 84), b: near(86.4, 18), depth: 4.4, ramp: 21, roof: 2.0 };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export function height(s) {
  const { a, b, depth, ramp } = TUNNEL; if (s < a || s > b) return 0;
  return -depth * Math.min(smooth((s - a) / ramp), smooth((b - s) / ramp));
}
TUNNEL.in = TUNNEL.a + 11.8; TUNNEL.out = TUNNEL.b - 11.8;                       // where the roof starts and stops

// speed breakers, bedsheets, puddles, box rows, places the cow likes
export const BREAKERS = [near(-4, 77), near(40, -82), near(-24, -54)];
export const SHEETS = { s: near(70, -71), n: 3, gap: 7, side: -1 };              // the right-hand lane
export const PUDDLES = [{ s: near(-41, 128), off: -2.7, r: 2.4 }, { s: near(129.5, -34), off: 2.6, r: 2.4 }, { s: near(-32, -53), off: -2.4, r: 2.1 }];
export const POND = { s: 33, off: 3.4, r: 4.6 };                                  // in the park
export const ROWS = [near(0, 46), near(-27, 103), near(0, 146), near(62, 113), near(86, 50), near(118, -13), near(104, -63), near(-44, -53)];
export const COWS = [[near(0, 56), 2.6], [near(-33, 108), -2.4], [near(16, 141), 2.3], [near(76, 97), 2.2], [near(112, -9), -2.2], [near(121, -53), 2.6], [near(-60, -87), -2.2], [near(0, -22), 2.4]];
// autos, parked for two minutes. five are half on the road, as usual. the other three found an actual space: how far round, how far off, how crooked
export const AUTO = { w: 1.03, l: 1.78 }, AUTOS = [[98, 5.55, .09], [121, -6.95, .12], [126.5, -6.95, .06], [188, -5.55, -.08], [218, -6.95, -.1], [249, -5.55, .07], [535, 5.55, -.1], [610, 5.55, .08]].map(([s, off, turn]) => { const f = sample(MAIN, s), h = Math.atan2(f.tx, f.tz) + turn; return { s, off, x: f.x + f.tz * off, z: f.z - f.tx * off, h, sin: Math.sin(h), cos: Math.cos(h) }; });
// the way out has a sign over it. The way in has a barrier, and a guard, who is asleep
export const EXIT = near(0, 66);
export const GATE = { s: near(34, 131), every: 5.6, y: 1.05, in: .3, out: ROAD + .5 };
// somebody is mending the road. They have gone for tea and left the plywood
export const JUMP = { s: near(8, -88), off: -2.75, w: 2.35, l: 5.2, top: 1.35, sand: { along: 11, r: 2.5 } };
// 0 = down, 1 = up. The two halves take turns, so one of them is always open
export function pole(t, side) {
  const p = ((t / GATE.every + (side > 0 ? 0 : .5)) % 1 + 1) % 1; return p < .43 ? 0 : p < .5 ? smooth((p - .43) / .07) : p < .93 ? 1 : 1 - smooth((p - .93) / .07);
}
// how high the plywood is, that far along and across
export function ply(s, off) { const d = wrap(s - JUMP.s); return d < 0 || d > JUMP.l || Math.abs(off - JUMP.off) > JUMP.w ? 0 : JUMP.top * d / JUMP.l; }

// how far off the line a kart can go before something solid: left, right
export const LIM = { L: new Float64Array(MAIN.n), R: new Float64Array(MAIN.n) };
// the grass you can cut across: from, to, which side, how wide. An indie knows them all
export const LAWNS = [[near(-6, 81), near(-26, 102), 'R', 13], [near(-39, 114), near(-2, 147), 'L', 14], [near(40, 127), near(80, 91), 'L', 15], [near(-34, -93), near(-50, -54), 'L', 14], [near(-26, -54), near(0, -33), 'R', 13]];
{
  const base = EDGE + 1.9, set = (a, b, side, v) => { for (let i = 0; i < MAIN.n; i++) { const s = i * MAIN.step, d = (((s - a) % LENGTH) + LENGTH) % LENGTH, span = (((b - a) % LENGTH) + LENGTH) % LENGTH; if (d <= span) { const e = Math.min(1, Math.min(d, span - d) / 10); LIM[side][i] = base + (v - base) * smooth(e); } } };
  LIM.L.fill(base); LIM.R.fill(base);
  for (const [a, b, side, v] of LAWNS) set(a, b, side, v);
  set(PARK_IN - 6, PARK_IN + 24, 'L', 17); set(PARK_OUT - 26, PARK_OUT + 8, 'L', 17);
  for (let i = 0; i < MAIN.n; i++) { const s = i * MAIN.step; if ((s > TUNNEL.a - 2 && s < TUNNEL.b + 2) || Math.abs(s - EXIT) < 3 || Math.abs(s - GATE.s) < 4) LIM.L[i] = LIM.R[i] = EDGE - .15; }
}
export const limits = (s) => { const i = Math.min(MAIN.n - 1, Math.max(0, Math.round(s / MAIN.step) % MAIN.n)); return [LIM.L[i], LIM.R[i]]; };
const grass = (s, off) => (off > 0 ? LIM.L : LIM.R)[Math.round(s / MAIN.step) % MAIN.n] > 10;

// what is under the wheels: 0 road, 1 pavement, 2 grass, 3 water
export function ground(path, s, off) {
  if (path === 1) return Math.hypot(s - POND.s, off - POND.off) < POND.r ? 3 : 2;
  const a = Math.abs(off);
  if (Math.hypot(wrap(s - JUMP.s - JUMP.sand.along), off - JUMP.off) < JUMP.sand.r) return 2;      // a heap of sand
  if (a < EDGE) { for (const p of PUDDLES) if (Math.hypot(wrap(s - p.s), off - p.off) < p.r) return 3; return 0; }
  return a < EDGE + WALK && !grass(s, off) ? 1 : 2;
}
export const GRIP = [1, .87, .53, .47];                                           // share of top speed each lets you keep
// progress round the lap for either path
export const lapProgress = (path, s) => path ? PARK_IN + (PARK_OUT - PARK_IN) * Math.min(1, s / PARK.len) : s;
export const parkRate = (PARK_OUT - PARK_IN) / PARK.len;
