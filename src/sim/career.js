// What is remembered between games: how good the others have got, who has not forgiven you, and
// what there is to beat. Plain rules, no storage: main.js writes the answers down.
import { IDS } from './pets.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// How strong the others are. A win makes them practise, an easy win makes them practise twice. Two games on the podium
// without winning, or one that went badly, and they ease off. Everybody ends up winning some and losing some
export const RACE = [.86, .885, .905, .922, .936, .95, .961, .971, .98, .988, .995, 1.002], WRECK = [.6, .7, .78, .86, .93, 1, 1.07, 1.14, 1.21, 1.28], START = { race: 2, wreck: 1 };
export function climb({ rank = 0, dry = 0 } = {}, place, easily = false, top = RACE.length - 1) {
  if (place === 1) return { rank: clamp(rank + (easily ? 2 : 1), 0, top), dry: 0 };
  dry += place > 3 ? 2 : 1; return dry > 1 ? { rank: clamp(rank - 1, 0, top), dry: 0 } : { rank: clamp(rank, 0, top), dry };
}

// Three medals, the same for every pet. Fastest first.
export const MEDALS = [['gold', 105], ['silver', 110], ['bronze', 120]];
export const medal = (time) => time > 0 ? (MEDALS.find(([, t]) => time <= t) || [null])[0] : null;
export const next = (time) => MEDALS.slice().reverse().find(([, t]) => !(time > 0) || time > t) || null;          // the one to go for now

// Who you were worst to. e is something that happened, me is your number: how much whoever it happened to minds
const RACED = { hit: 3, sat: 3, signed: 2.5, crossed: 2, blown: 1.5, knock: .5 }, WRECKED = { wreck: 6, bat: 1.5, flung: 1.5, squash: 1.5, hit: 1.5, signed: 1, crossed: 1 };
export function spite(e, me, wreck) {
  if (e.type === 'knock' && !wreck) return e.k === me ? [e.o, RACED.knock] : e.o === me ? [e.k, RACED.knock] : null;
  if (e.by !== me || e.k === me || !(e.k >= 0)) return null; if (wreck && e.type === 'ram') return [e.k, Math.min(3, e.n / 6)];
  const n = (wreck ? WRECKED : RACED)[e.type]; return n ? [e.k, n] : null;
}
// The grudge after a game. was: { pet, n } or null, here: was it in this one, even: did it get you back.
// minds: [[pet, how much it minds]], pet: yours. It lasts until it has beaten you. Then somebody else has a turn
export function hold(was, { here = false, even = false, minds = [], pet = '' } = {}) {
  if (was && here && !even) return { pet: was.pet, n: Math.min(9, was.n + 1) };
  const [id, n] = minds.filter(([id]) => id !== pet && !(was && id === was.pet)).sort((a, b) => b[1] - a[1])[0] || [];
  if (id && n >= 3) return { pet: id, n: 1 };
  return was && !here ? { pet: was.pet, n: was.n } : null;
}
// Whatever was written down might be old, or edited. Only what makes sense comes back
export function recall(text) {
  let o = {}; try { o = JSON.parse(text) || {}; } catch {} const whole = (v, top, or) => Number.isInteger(v) ? clamp(v, 0, top) : or, part = (p, top, or) => ({ rank: whole(p?.rank, top, or), dry: whole(p?.dry, 1, 0) }), g = o.grudge;
  return { race: part(o.race, RACE.length - 1, START.race), wreck: part(o.wreck, WRECK.length - 1, START.wreck), grudge: g && IDS.includes(g.pet) ? { pet: g.pet, n: Math.max(1, whole(g.n, 9, 1)) } : null };
}
// best times, one for each pet
export function clock(text) { let o = {}; try { o = JSON.parse(text) || {}; } catch {} const t = {}; for (const id of IDS) if (typeof o[id] === 'number' && o[id] > 70 && o[id] < 235) t[id] = o[id]; return t; }
