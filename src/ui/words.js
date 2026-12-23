// What gets said about last time: who has not forgiven you, and what there is to beat. Short, and never impressed
import { fmt } from './hud.js';
import { medal, next } from '../sim/career.js';

/* ---------- the grudge ---------- */
export const remembers = (who, n) => n < 2 ? `the ${who} remembers you.` : n < 3 ? `the ${who} still remembers you.` : n < 4 ? `the ${who} has not let it go.` : `${n} games now. the ${who} is counting.`;
export const paid = (who) => `that was for last time, says the ${who}.`, noted = (who) => `the ${who} is writing this down.`, behind = (who) => `the ${who} is right behind you.`;
// afterwards. was: who had it in for you, even: did it beat you, now: who does from here on
export function feud(was, even, now, name) {
  if (was && even) return now ? `the ${name(was.pet)} got even. the ${name(now.pet)} is next in line.` : `the ${name(was.pet)} got even. it will sleep now.`;
  if (was) return now.n < 3 ? `you beat the ${name(was.pet)}. that will not help.` : `the ${name(was.pet)} lost again. it is not letting this go.`;
  return now ? `the ${name(now.pet)} will remember this.` : '';
}

/* ---------- the others ---------- */
export const won = (up, rank) => up > 1 ? 'first, by a lot. the others noticed.' : up ? (rank < 5 ? 'first. nobody clapped. the others have started practising.' : 'first. nobody clapped. they are practising at night now.') : 'first. nobody clapped.';

/* ---------- the clock ---------- */
const from = (n) => n ? `${n[0]} is ${fmt(n[1], 0)}.` : '', two = (a, b) => b ? `${a} ${b}` : a;
// on the menu, for the pet you are looking at
export const goal = (best) => best ? `best ${fmt(best, 2)}. ${from(next(best)) || 'nothing left to prove.'}` : `${from(next(0))} go on.`;
// after a race. had: your best before this one, with this pet. 0 if there was none
export function beat(time, had) {
  const now = medal(time), before = medal(had), best = had && had < time ? had : time, more = from(next(best));
  if (now && now !== before && (!had || time < had)) return now === 'gold' ? 'that is gold. nobody will believe you.' : `that is ${now}. ${more}`;
  if (!had) return two('now there is a time to beat.', more);
  const d = Math.abs(had - time).toFixed(2); return two(time < had ? `your best yet, by ${d}.` : `${d} off your best.`, more);
}
