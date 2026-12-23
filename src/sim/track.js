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

const PTS = [[0, 0], [0, 34], [0, 68], [7, 96], [32, 114], [62, 108], [82, 88], [86, 62], [86, 36], [87, 12], [101, -4], [123, -15], [130, -38], [113, -61], [84, -66], [56, -78], [24, -86], [4, -74], [0, -48], [0, -22]];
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

// where the park path leaves and rejoins the road
export const PARK_IN = project(MAIN, PARK.X[0], PARK.Z[0], 255, 200).s, PARK_OUT = project(MAIN, PARK.X[PARK.n - 1], PARK.Z[PARK.n - 1], 380, 140).s;
export const PARK_HALF = 8.5;

// the basement: down, along, up
const near = (x, z) => project(MAIN, x, z, MAIN.len / 2, Math.ceil(MAIN.n / 2)).s;
export const TUNNEL = { a: near(83.6, 84), b: near(86.4, 18), depth: 4.4, ramp: 21, roof: 2.0 };
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export function height(s) {
  const { a, b, depth, ramp } = TUNNEL; if (s < a || s > b) return 0;
  return -depth * Math.min(smooth((s - a) / ramp), smooth((b - s) / ramp));
}
TUNNEL.in = TUNNEL.a + 11.8; TUNNEL.out = TUNNEL.b - 11.8;                       // where the roof starts and stops

// speed breakers, bedsheets, puddles, box rows, places the cow likes
export const BREAKERS = [near(1.2, 76), near(58, -77), near(0, -36)];
export const SHEETS = { s: near(70, -71), n: 3, gap: 7, side: -1 };              // the right-hand lane
export const PUDDLES = [{ s: near(40, 114.5), off: -2.7, r: 2.3 }, { s: near(129.5, -34), off: 2.6, r: 2.4 }];
export const POND = { s: 33, off: 3.4, r: 4.6 };                                  // in the park
export const ROWS = [near(0, 46), near(52, 111.5), near(86, 50), near(118, -13), near(100, -64), near(40, -83)];
export const COWS = [[near(0, 58), 2.6], [near(18, 107), -2.4], [near(74, 98.5), 2.2], [near(112, -9), -2.2], [near(121, -53), 2.6], [near(30, -86), -2.2], [near(0, -26), 2.4]];

// how far off the line a kart can go before something solid: left, right
export const LIM = { L: new Float64Array(MAIN.n), R: new Float64Array(MAIN.n) };
{
  const base = EDGE + 1.9, set = (a, b, side, v) => { for (let i = 0; i < MAIN.n; i++) { const s = i * MAIN.step, d = (((s - a) % LENGTH) + LENGTH) % LENGTH, span = (((b - a) % LENGTH) + LENGTH) % LENGTH; if (d <= span) { const e = Math.min(1, Math.min(d, span - d) / 10); LIM[side][i] = base + (v - base) * smooth(e); } } };
  LIM.L.fill(base); LIM.R.fill(base);
  set(near(2, 84), near(76, 96), 'L', 15);                                       // the big lawn inside the first bend
  set(near(56, -78), near(0, -58), 'L', 14);                                     // and the one before the straight
  set(PARK_IN - 6, PARK_IN + 24, 'L', 17); set(PARK_OUT - 26, PARK_OUT + 8, 'L', 17);
  for (let i = 0; i < MAIN.n; i++) { const s = i * MAIN.step; if (s > TUNNEL.a - 2 && s < TUNNEL.b + 2) LIM.L[i] = LIM.R[i] = EDGE - .15; }
}
export const limits = (s) => { const i = Math.min(MAIN.n - 1, Math.max(0, Math.round(s / MAIN.step) % MAIN.n)); return [LIM.L[i], LIM.R[i]]; };

// what is under the wheels: 0 road, 1 pavement, 2 grass, 3 water
export function ground(path, s, off) {
  if (path === 1) return Math.hypot(s - POND.s, off - POND.off) < POND.r ? 3 : 2;
  const a = Math.abs(off);
  if (a < EDGE) { for (const p of PUDDLES) if (Math.hypot(wrap(s - p.s), off - p.off) < p.r) return 3; return 0; }
  return a < EDGE + WALK && !(off > 0 && LIM.L[Math.round(s / MAIN.step) % MAIN.n] > 10) ? 1 : 2;
}
export const GRIP = [1, .87, .53, .47];                                           // share of top speed each lets you keep
// progress round the lap for either path
export const lapProgress = (path, s) => path ? PARK_IN + (PARK_OUT - PARK_IN) * Math.min(1, s / PARK.len) : s;
export const parkRate = (PARK_OUT - PARK_IN) / PARK.len;
