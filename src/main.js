// Hoomans Kart. Menu, a race or a wreck, booking photo, and round again.
import { createView } from './render/view.js';
import { Race, DT } from './sim/race.js';
import { Wreck } from './sim/wreck.js';
import { PETS, IDS, ITEMS, deal } from './sim/pets.js';
import { Recorder, encode, decode, encodeScore, decodeScore, cleanName, NAME_MAX } from './sim/ghost.js';
import { makeInput } from './ui/input.js';
import { makeSound } from './ui/sound.js';
import { makeHud, fmt, rupees } from './ui/hud.js';
import { OFF, GONE, DOWN, PLACED, items, placed } from './ui/wreckwords.js';
import { RACE, WRECK, recall, clock, climb, hold, spite, medal, MEDALS } from './sim/career.js';
import { remembers, paid, noted, behind, feud, won, goal, beat } from './ui/words.js';
import { takePhoto } from './ui/photo.js';
import { SHOP } from './data/shop.js';
import * as THREE from '../vendor/three/three.module.js';

const $ = (s) => document.querySelector(s), body = document.body, el = (t, o = {}) => Object.assign(document.createElement(t), o);
// some browsers do not let a page write anything down. then it is remembered until the page is closed
const kept = new Map(), store = { get(k, d) { try { return localStorage.getItem('kart.' + k) ?? kept.get(k) ?? d; } catch { return kept.get(k) ?? d; } }, set(k, v) { kept.set(k, String(v)); try { localStorage.setItem('kart.' + k, v); } catch {} } };
const coarse = () => matchMedia('(pointer: coarse)').matches || input.touched;
const sound = makeSound(), input = makeInput($('#pad'), $('#knob'));
let view, hud, mode = 'load', pet = IDS.includes(store.get('pet')) ? store.get('pet') : IDS[Math.floor(Math.random() * IDS.length)], race = null, rec = null, me = null, acc = 0, last = 0, paused = false, endAt = 0, lastRun = null, beeped = 9, ghost = null, room = null, fpsOn = false, taps = [], runs = +store.get('runs', 0) || 0, wrecks = +store.get('wrecks', 0) || 0, kind = store.get('kind') === 'wreck' ? 'wreck' : 'race', score = null, wanted = false;
// what is remembered: how good the others have got, who has not forgiven you, your best time with each pet
let career = recall(store.get('career')), times = clock(store.get('times')), minds = {}, foe = null, chase = null, after = { up: 0, mood: '', who: '' };
const learned = { run: +store.get('knowsRun', 0) || 0, steer: false, back: false, item: store.get('knowsItem') === '1', power: store.get('knowsPower') === '1', drift: store.get('knowsDrift') === '1', tow: +store.get('knowsTow', 0) || 0 };

/* ---------- screens ---------- */
let swapped = store.get('swap') === '1';                                // the two buttons, on the right instead
const sides = (v) => { swapped = v; store.set('swap', v ? '1' : '0'); body.classList.toggle('swap', v); for (const b of document.querySelectorAll('.sides')) b.textContent = v ? 'put the buttons on the left' : 'left handed? put the buttons on the right'; };
const SCREENS = ['load', 'menu', 'how', 'pause', 'end', 'share'];
function show(...names) { for (const s of SCREENS) $('#' + s).hidden = !names.includes(s); }
function go(next) {
  mode = next; body.className = `${next === 'race' ? (kind === 'wreck' ? 'racing wrecking' : 'racing') : next === 'end' ? 'ending' : ''}${swapped ? ' swap' : ''}`; $('#hud').hidden = next !== 'race'; input.on = next === 'race'; input.back = kind === 'wreck'; $('#tag').hidden = $('#sore').hidden = true;
  if (next !== 'race') { sound.drive(null, 0); input.reset(); }
}
const low = (id) => PETS[id].name.toLowerCase(), a = (id) => { const n = low(id); return `${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n}`; };

function menu() {
  go('menu'); show('menu'); race = null; view.leave(); pick(pet, true); medals();
  for (const b of document.querySelectorAll('.modes .go')) b.classList.toggle('first', b.dataset.kind === kind);
  measureRoom();
}
// the line at the top: what a friend did. or, once there is something to beat, what you did
function dare() {
  const d = $('.dare'), worst = +store.get('worst', 0) || 0, t = ghost ? `${ghost.name || 'someone'} did it in ${fmt(ghost.time, 2)} with ${a(ghost.pet)}. your turn.` : score ? `${score.name || 'someone'} did ${rupees(score.bill)} of damage with ${a(score.pet)}. your turn.` : kind === 'wreck' ? worst && `your worst bill is ${rupees(worst)}.` : Object.keys(times).length && goal(times[pet]);
  d.hidden = !t; d.textContent = t || '';
}
const medals = () => { for (const b of $('.tiles').children) { const id = b.dataset.pet, m = medal(times[id]); if (m) b.dataset.medal = m; else delete b.dataset.medal; b.setAttribute('aria-label', PETS[id].name + (m ? `, ${m}` : '')); } };
const measureRoom = () => { const r = $('.room').getBoundingClientRect(); room = r.width && r.height ? { left: r.left, top: r.top, width: r.width, height: r.height } : null; };
function pick(id, quiet) {
  pet = id; store.set('pet', id); const p = PETS[id]; $('.who h2').textContent = p.name; fit(); $('.took').textContent = `took over ${p.took}.`; const q = kind === 'wreck' ? p.arena : p; $('.can b').textContent = q.power; $('.can span').textContent = q.does; dare();
  for (const b of $('.tiles').children) { const on = b.dataset.pet === id; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; } if (!quiet) { sound.wake(); sound.tap(); } measureRoom();
}
// a long name gets smaller letters, never a second line
function fit() { const h = $('.who h2'), r = document.createRange(); h.style.fontSize = ''; r.selectNodeContents(h); const w = r.getBoundingClientRect().width, full = h.parentElement.clientWidth; if (w > full && full) h.style.fontSize = `${(parseFloat(getComputedStyle(h).fontSize) * full / w * .985).toFixed(1)}px`; }
function tiles() {
  for (const id of IDS) { const b = el('button'); b.dataset.pet = id; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', PETS[id].name); b.append(el('img', { src: `./assets/tiles/${id}.webp`, alt: '', draggable: false })); b.onclick = () => pick(id); $('.tiles').append(b); }
}
function how() {
  const touch = coarse(), w = kind === 'wreck'; $('#how h2').textContent = w ? 'HOW TO WRECK' : 'HOW TO DRIVE'; $('#how .lead').textContent = w ? 'eight karts go in. the last one still driving wins.' : 'it accelerates by itself. the rest is on you.';
  const rows = w ? [['side or back', 'ram them there. head on hurts you too.'], ['three in a row', 'the bill doubles. get hit hard and you lose it.'], ...(touch ? [['slide a thumb', 'steers. slide further to whip round.'], ['pull it down', 'brakes, then reverses.'], ['top button', 'lunges. or uses what you are holding.'], ['bottom button', "your pet's power, once the frame is full."]] : [[['←', '→'], 'steer. then hold ↓ as well to whip round.'], [['↓'], 'brakes, then reverses.'], [['SPACE'], 'lunge. or use what you are holding.'], [['F'], "your pet's power, once the frame is full."]])] : touch ? [['slide a thumb', 'steers. start anywhere.'], ['slide further', 'drifts. ease off for a boost.'], ['sit behind one', 'it pulls you along. swing out to fly past.'], ['top button', 'uses what you are holding. so does a tap anywhere.'], ['bottom button', "your pet's power, once the frame is full."]]
    : [[['←', '→'], 'steer.'], [['↓'], 'hold in a corner to drift. let go for a boost.'], ['sit behind one', 'it pulls you along. swing out to fly past.'], [['SPACE'], 'use what you are holding.'], [['F'], "your pet's power, once the frame is full."]];
  $('#how dl').replaceChildren(...rows.flatMap(([k, v]) => { const dt = el('dt'); if (Array.isArray(k)) dt.append(...k.map(t => el('kbd', { textContent: t }))); else dt.textContent = k; return [dt, el('dd', { textContent: v })]; }));
  $('#how .sides').hidden = !touch; mode = 'how'; show('how'); $('#how .go').focus({ preventScroll: true });
}

/* ---------- a race, or a wreck ---------- */
// the parking is built in the background once the menu is up, and never while you are racing
const breathe = async () => { do await new Promise(r => setTimeout(r, wanted ? 0 : 24)); while (!wanted && (mode === 'race' || document.hidden)); };
async function begin(which = kind) {
  const card = which === 'wreck' ? 'howWreck' : 'how'; kind = which; store.set('kind', kind);
  sound.wake(); if (store.get(card) !== '1') { store.set(card, '1'); how(); return; }
  if (!view.full || (kind === 'wreck' && !view.arena)) {
    wanted = true; $('#load p').textContent = view.full ? 'moving the cars.' : 'waking everyone up.'; $('.bar').hidden = true; mode = 'load'; show('load');
    try { await view.all(breathe); if (kind === 'wreck') { $('#load p').textContent = 'moving the cars.'; await view.ready(breathe); } } catch { $('#load p').textContent = 'the internet went for a walk. press it again.'; await new Promise(r => setTimeout(r, 2400)); menu(); return; } finally { wanted = false; }
  }
  // eight of the fourteen, and you start near the back, like everybody on their first day
  const you = 5, sore = career.grudge && career.grudge.pet !== pet ? career.grudge.pet : '', grid = deal(Math.random, pet, you, sore), rank = career[kind].rank, q = new URLSearchParams(location.search), seed = +q.get('seed') || (Math.random() * 1e9) | 0;
  race = kind === 'wreck' ? new Wreck({ grid, you, seed, level: WRECK[rank], grudge: sore }) : new Race({ grid, you, seed, level: RACE[rank], wits: rank / (RACE.length - 1), grudge: sore }); me = race.karts[you]; rec = new Recorder(me); acc = 0; endAt = endIn = 0; beeped = 4; paused = false; learned.steer = learned.back = false;
  tempo = 1; owed = loud = 0; soon = []; kidded.clear(); heard.clear(); input.reset(); foe = sore ? race.karts.find(k => k.id === sore) : null; minds = {}; lurk = { at: -99, n: 0, close: false }; soreT = 0; chase = ghost || (kind === 'race' ? mine() : null);
  view.start(race, { ghost: chase }); hud.pet(pet, kind); hud.warn(false); if (foe) hud.toast(remembers(low(sore), career.grudge.n), 3); show(); go('race'); view.gauge.hold = 2; last = 0;
}
// your own best race, to drive against. with this pet if there is one, or whichever was the fastest
const mine = () => { const id = times[pet] ? pet : Object.keys(times).sort((p, q) => times[p] - times[q])[0], g = id ? decode(store.get('best.' + id)) : null; return g && Object.assign(g, { name: 'your best' }); };
// who you were worst to is written down as it happens. how it ended decides what the others make of you next time
function note(e, say) { const s = spite(e, me.i, kind === 'wreck'); if (!s) return; const id = race.karts[s[0]].id; minds[id] = (minds[id] || 0) + s[1]; if (foe && s[0] === foe.i && s[1] >= 1.5 && !foe.out && once('noted')) say(noted(low(id))); }
function settle(place, easily, even) {
  const was = foe ? career.grudge : null, old = career[kind].rank; career[kind] = climb(career[kind], place, easily, (kind === 'wreck' ? WRECK : RACE).length - 1);
  career.grudge = hold(career.grudge, { here: !!foe, even, minds: Object.entries(minds), pet }); store.set('career', JSON.stringify(career)); after = { up: career[kind].rank - old, mood: was || career.grudge?.n === 1 ? feud(was, even, career.grudge, low) : '', who: career.grudge?.pet || was?.pet };
}
// the red arrow: over its head, and only when it is in front of you
let soreT = 0, lurk = { at: -99, n: 0, close: false };
function arrow() {
  const e = $('#sore'), p = foe && !foe.out && !foe.done && !me.done && !me.out && !race.over ? view.over(foe.i) : null, [w, h] = view.size, loud = (race.t < 4.2 || race.t < soreT) && p && p.y * h > 188; if (!p || p.d > 44) { e.hidden = true; return; }
  const s = Math.max(.62, Math.min(1, 1.25 - p.d / 40)), x = p.x * w; e.hidden = false; e.classList.toggle('loud', loud); if (loud) e.style.setProperty('--in', `${Math.max(62 - x, 0) + Math.min(w - 62 - x, 0)}px`); e.style.transform = `translate(${(p.x * w).toFixed(1)}px,${(p.y * h - 6).toFixed(1)}px) scale(${loud ? 1 : s.toFixed(2)})`;
}
function stalk() {
  if (!foe || foe.done || me.done || race.t < 6 || foe.path !== me.path) return; const d = me.prog - foe.prog; if (d > 1.5 && d < 7.5) { if (!lurk.close && lurk.n < 3 && race.t - lurk.at > 14 && hud.quiet) { lurk.n++; lurk.at = race.t; hud.toast(behind(low(foe.id)), 1.8); sound.lurk(); } lurk.close = true; } else if (d > 14 || d < 0) lurk.close = false;
}
const hitBy = (how, who) => !who ? 'your own. impressive.' : ({ ball: `tennis ball. from ${who}.`, poop: `${who} did not pick up.`, soap: `${who} is having a bath. you slid.`, tantrum: `you touched ${who}.` })[how] || 'the vacuum found you.';
function happen(e) {
  if (e.k >= 0) e.pet = race.karts[e.k].id; const k = e.k >= 0 ? race.karts[e.k] : null, mine = k === me, by = e.by >= 0 && e.by !== me.i ? low(race.karts[e.by].id) : null;
  note(e, t => hud.toast(t, 2)); if (mine && foe && e.by === foe.i) soreT = race.t + 2.6;
  view.event(e); const d = k ? Math.hypot(k.x - me.x, k.z - me.z) : e.x != null ? Math.hypot(e.x - me.x, e.z - me.z) : 0; sound.event(e, mine, mine ? 1 : e.type === 'power' ? Math.max(.25, .8 - d / 120) : Math.max(0, .55 - d / 45));
  if (mine) switch (e.type) {
    case 'hit': hud.toast(foe && e.by === foe.i && once('paid') ? paid(by) : hitBy(e.how, by && `the ${by}`), 2); break;
    case 'signed': hud.toast('the german shepherd needs you to sign in. name, flat, time.', 2.2); break;
    case 'sat': hud.toast('the great dane sat on you. it thinks it is small.', 2.2); break;
    case 'blown': hud.toast('the cocker spaniel has the fan on five.', 2); break;
    case 'pole': hud.toast(e.strong ? 'that was the barrier.' : 'all vehicles must stop. you did.', 2); break;
    case 'ramp': if (once('ramp')) hud.toast('nobody said you could do that.'); break;
    case 'blocked-hit': hud.toast('the cone worked.'); break;
    case 'crossed': hud.toast('a black cat crossed here. you stop.', 2); break;
    case 'oops': hud.toast(`the ${low('tuxedo')} dropped your ${ITEMS[e.item].toLowerCase().replace('the ', '')}.`, 2); break;
    case 'cow': hud.toast('the cow was here first.'); break;
    case 'auto': hud.toast(once('auto') ? 'that auto was for the airport.' : 'still parked. two more minutes.'); break;
    case 'sling': if (learned.tow < 2) { store.set('knowsTow', ++learned.tow); hud.toast('they did all the work. thank them later.', 2); } break;
    case 'squeeze': if (store.get('knowsClose') !== '1') { store.set('knowsClose', '1'); hud.toast('that close gets you a boost.', 2); } else hud.toast(({ cow: 'the cow did not notice.', auto: 'the auto did not move. it never does.', pole: 'just in time. the guard is still asleep.' })[e.what], 1.6); break;
    case 'blocked': hud.toast('the dachshund is long. wait.'); break;
    case 'lap': if (e.lap < race.laps) hud.toast(e.lap === race.laps - 1 ? 'last lap.' : `lap ${e.lap + 1}. the cow has moved.`); break;
    case 'power': hud.slam(k.pet.power); learned.power = true; store.set('knowsPower', '1'); break;
    case 'use': learned.item = true; store.set('knowsItem', '1'); break;
    case 'burst': learned.drift = true; store.set('knowsDrift', '1'); break;
    case 'done': finish(); break;
  } else if (e.type === 'power') {
    if (e.pet === 'husky' && me.swerve > 1.9) hud.toast('the husky is screaming.', 2); else if (e.pet === 'tuxedo') { if (!me.item) hud.toast('oops, says the tuxedo cat.'); }
  } else if (e.type === 'use' && e.item === 'vacuum') hud.toast(me.place === 1 ? 'somebody switched on the vacuum. it wants you.' : 'somebody switched on the vacuum.', 2.2);
}
function finish() {
  const next = race.karts.filter(k => k !== me).sort((p, q) => q.prog - p.prog)[0]; settle(me.place, me.prog - next.prog > 60, !!foe && foe.done > 0 && foe.done < me.done);
  hud.hint(''); endAt = race.t + 2.9; lastRun = { pet, time: me.done, place: me.place, list: rec.list, ghost }; runs++; store.set('runs', runs); hud.slam(['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'LAST'][me.place - 1], 2.4);
}
function hints() {
  if (me.done) return; const t = coarse(); if (Math.abs(me.in.steer) > .3) learned.steer = true;
  hud.hint(race.t < 5 && !learned.steer && runs < 2 ? (t ? 'slide a thumb to steer' : '← → to steer') : me.item && !learned.item && race.t > 1 ? (t ? 'tap the box to use it' : 'space to use it') : me.power >= 1 && !learned.power ? (t ? 'tap your pet for its power' : 'F for its power') : learned.tow < 2 && me.tow > .25 ? (me.tow >= 1 ? 'now pull out.' : 'stay right behind them.') : race.t > 9 && race.t < 30 && !learned.drift && runs < 3 ? (t ? 'slide further to drift. ease off for a boost.' : 'hold ↓ in a corner to drift. let go for a boost.') : '');
}

/* ---------- what a wreck says and does ---------- */
let endIn = 0, tempo = 1, owed = 0, loud = 0, whistled = 0, soon = [], where = null; const kidded = new Set(), once = (k) => !kidded.has(k) && !!kidded.add(k);
const buzz = (p) => { if (!sound.mute) try { navigator.vibrate?.(p); } catch {} }, heard = new Map();
// the same line twice in a row stops being funny
const tell = (t, w = 1, secs = 1.9) => { if (!t || (w < loud && !hud.quiet) || (w < 4 && race.t - (heard.get(t) ?? -99) < 16)) return; heard.set(t, race.t); loud = w; hud.toast(t, secs); };
const from = (e) => { const f = ((e.x - me.x) * me.s + (e.z - me.z) * me.c) / me.bl; return f > .55 ? 'head on' : f < -.5 ? 'from behind' : 'from the side'; };
function crash(e) {
  const k = e.k >= 0 ? race.karts[e.k] : null, mine = k === me, ours = e.by === me.i && !mine, who = e.by >= 0 && e.by !== me.i ? `the ${low(race.karts[e.by].id)}` : null, name = k ? `the ${low(k.id)}` : ''; if (k) e.pet = k.id; note(e, t => tell(t, 2, 2)); if (mine && foe && e.by === foe.i) soreT = race.t + 2.6; view.event(e);
  const x = e.x ?? (k || me).x, z = e.z ?? (k || me).z, d = Math.hypot(x - me.x, z - me.z), my = mine || ours || e.o === me.i; if (my) where = [x, z];
  sound.event(e, mine, my ? 1 : e.type === 'wreck' ? Math.max(.35, .95 - d / 60) : e.type === 'power' ? Math.max(.25, .8 - d / 70) : Math.max(0, .62 - d / 46), my);
  if (mine) switch (e.type) {
    case 'ram': hud.ouch(e.n); buzz(e.n > 20 ? 45 : 20); if (e.n > 16 && who) tell(foe && e.by === foe.i && once('paid') ? paid(low(foe.id)) : `${who}, ${from(e)}.`, 2); break;
    case 'link': if (e.m > 1 && learned.run < 2 && once('run')) tell('three in a row. the bill doubles.', 3, 2.4); break;
    case 'bank': hud.ran(true); store.set('knowsRun', ++learned.run); tell(`${rupees(Math.round(e.n / 10) * 10)} extra. you kept it.`, 2, 2); break;
    case 'spill': hud.ran(false); buzz([30, 40, 60]); tell(who ? `${who} cost you ${rupees(Math.round(e.n / 10) * 10)}.` : `${rupees(Math.round(e.n / 10) * 10)}, gone.`, 3, 2.2); break;
    case 'slam': hud.ouch(e.n); buzz(35); tell(e.what === 'car' ? 'that was a parked car.' : e.what === 'pillar' ? 'that was a pillar.' : 'that was the wall.', 2); break;
    case 'cow': tell('the cow was here first.', 2); break;
    case 'squash': hud.ouch(22); buzz(50); tell(e.by >= 0 && race.karts[e.by].id === 'dane' ? 'the great dane sat on you. it thinks it is small.' : `${who || 'somebody'} landed on you.`, 3); break;
    case 'flung': hud.ouch(18); buzz(50); tell('you touched the rottweiler.', 3); break;
    case 'signed': tell('the german shepherd needs you to sign in. name, flat, time.', 3, 2.2); break;
    case 'blown': tell('the cocker spaniel has the fan on five.', 3); break;
    case 'bat': hud.ouch(16); buzz(50); tell('that was the dachshund. all of it.', 3); break;
    case 'hit': hud.ouch(10); buzz(30); tell(hitBy(e.how, who), 3); break;
    case 'blocked-hit': tell('the cone worked.', 2); break;
    case 'crossed': tell('a black cat crossed here. you stop.', 3); break;
    case 'oops': tell(`the tuxedo cat dropped your ${ITEMS[e.item].toLowerCase().replace('the ', '')}.`, 3); break;
    case 'shoved': buzz(40); tell('the husky is screaming.', 3); break;
    case 'reflect': tell('it bounced off. not today.', 2); break;
    case 'stage': tell(OFF[me.id][e.n - 1], 3, 2.2); break;
    case 'use': learned.item = true; store.set('knowsItem', '1'); if (e.item === 'tape') tell('taped up. nobody will notice.', 2); else if (e.item === 'can' && wrecks < 4 && once('can')) tell('now ram someone with it.', 2, 2.4); break;
    case 'power': hud.slam(me.pet.arena.power); learned.power = true; store.set('knowsPower', '1'); break;
    case 'dash': kidded.add('dash'); break;
    case 'burst': learned.drift = true; store.set('knowsDrift', '1'); break;
    case 'scrap': if (wrecks < 3 && once('scrap')) tell('loose parts fix you. take more.', 2); break;
    case 'alarm': if (once('alarm')) tell('somebody will come down about that.', 2); break;
    case 'beyond': if (once('beyond')) tell('that is no parking.', 3); break;
    case 'wreck': buzz([90, 40, 140]); hud.ouch(34); over(PLACED[me.place - 1], me.beyond > .2 ? 'you were told about the line.' : who ? `${who} did this. it did not even look.` : 'you did this yourself.', 4.1); break;
    case 'last': over(PLACED[0], 'nobody clapped. nobody is left.', 4.4); break;
  } else if (ours) switch (e.type) {
    case 'ram': buzz(e.n > 20 ? 26 : 12); break;
    case 'reflect': hud.ouch(12); buzz(50); tell(`not today, says ${name}.`, 3); break;
    case 'squash': buzz(30); tell(me.id === 'dane' ? `you sat on ${name}.` : `you landed on ${name}.`, 3); break;
    case 'flung': buzz(26); tell(`${name} touched you. briefly.`, 2); break;
    case 'hit': tell(({ ball: `tennis ball. straight into ${name}.`, poop: `${name} found it.`, soap: `${name} slid on your bath.` })[e.how] || `the vacuum found ${name}.`, 2); break;
    case 'wreck': buzz([50, 30, 80]); hud.slam(DOWN[me.wrecks], 1.5); tell(GONE[k.id], 4, 2.6); break;
  } else if (e.type === 'wreck') tell(who ? `${who} wrecked ${name}.` : `${name} wrecked itself.`, 2); else if (e.type === 'ring') tell('the white line is closing in. stay inside it.', 4, 3); else if (e.type === 'use' && e.item === 'vacuum') tell('somebody switched on the vacuum.', 1); else if (e.type === 'missed' && e.at === me.i) tell(`${name} missed.`, 1, 1.5);
  if (e.type === 'wreck' && !me.out && race.left === 2) { const o = race.karts.find(q => q !== me && !q.out); if (o) soon.push({ in: 1.9, text: `just you and the ${low(o.id)} now.` }); }
}
function over(big, small, secs) {
  settle(me.place || 1, me.hp > 60, !!foe && (!foe.out || foe.place < me.place)); hud.hint(''); hud.warn(false); soon = []; endIn = secs; wrecks++; store.set('wrecks', wrecks); hud.slam(big, 2.6); tell(small, 9, 4);
}
function pointers(dt) {
  for (const q of soon) if ((q.in -= dt) <= 0) tell(q.text, 5, 2.6); soon = soon.filter(q => q.in > 0); if (me.out || race.over) return; const t = coarse(), far = me.beyond > .1; if (Math.abs(me.in.steer) > .3) learned.steer = true; if (me.in.back) learned.back = true;
  if (far && (whistled -= dt) <= 0) { whistled = .8; sound.whistle(); } if (!far) whistled = .8; hud.warn(far);
  hud.hint(race.t < -.15 ? `${me.pet.arena.power.toLowerCase()}: ${me.pet.arena.does}` : far ? 'get back inside the line' : race.t < 5 && !learned.steer && wrecks < 2 ? (t ? 'slide a thumb to steer' : '← → to steer') : race.t > 1.2 && race.t < 12 && wrecks < 3 && !kidded.has('dash') && !me.item ? (me.lock >= 0 ? (t ? 'that ring means you will hit them. tap the box.' : 'that ring means you will hit them. hit space.') : 'point yourself at someone.') : me.item && !learned.item ? (t ? 'tap the box to use it' : 'space to use it') : me.power >= 1 && !learned.power ? (t ? 'tap your pet for its power' : 'F for its power')
    : learned.run < 2 && me.pot > 0 ? (me.chainT > 2.2 ? 'hit another one. or get out of there.' : 'stay clear until the bar is empty.') : wrecks < 3 && me.hp < 60 && !kidded.has('scrap') ? 'drive over loose parts to fix yourself.' : race.t > 14 && race.t < 26 && !learned.back && wrecks < 2 ? (t ? 'pull your thumb down to brake and reverse.' : 'hold ↓ to brake and reverse.') : race.t > 26 && race.t < 42 && !learned.drift && wrecks < 3 ? (t ? 'slide further to whip round.' : 'hold ↓ in a turn to whip round.') : '');
}

/* ---------- the booking photo ---------- */
const LINES = ['first. nobody clapped.', 'second. it says it let them win.', 'third. still made the photo.', 'fourth. it was looking at you the whole time.', 'fifth. it has seen worse. so have you.', 'sixth. it stopped caring on lap one.', 'seventh. someone was slower. remember that.', 'last. on purpose, apparently.'];
async function end() {
  if (kind === 'wreck') return booked(); const r = lastRun, g = r.ghost, d = g ? g.time - r.time : 0, had = times[r.pet] || 0, m = medal(r.time); sound.shutter(); sound.drive(null, 0); if (!had || r.time < had) keep(r); r.medal = m; if (m && m !== medal(had) && !(had < r.time && had)) sound.medal(3 - MEDALS.findIndex(q => q[0] === m));
  $('#end .bill').hidden = false; $('#end .bill').textContent = beat(r.time, had); mood(); $('.again').textContent = 'RACE AGAIN';
  $('#end .line').textContent = g ? (Math.abs(d) < .005 ? `a dead heat with ${g.name || 'your friend'}. suspicious.` : d > 0 ? `you beat ${g.name || 'your friend'} by ${d.toFixed(2)} seconds. tell them.` : `${g.name || 'your friend'} is still ${(-d).toFixed(2)} seconds faster.`) : r.place === 1 ? won(after.up, career.race.rank) : LINES[r.place - 1];
  shop(r.pet); go('end'); show('end'); await develop();
}
// whoever is going to remember this, looking at you
function mood() { const e = $('#end .mood'); e.hidden = !after.mood; if (!after.mood) return; e.firstChild.src = `./assets/tiles/${after.who}.webp`; e.lastChild.textContent = after.mood; }
// a better time than you had with this pet: that is the ghost from now on
function keep(r) { const text = encode({ pet: r.pet, name: '', time: r.time, list: r.list }); if (!decode(text)) return; times[r.pet] = Math.floor(r.time * 1e4) / 1e4; store.set('best.' + r.pet, text); store.set('times', JSON.stringify(times)); }
async function booked() {
  const bill = Math.round(me.bill / 10) * 10, r = lastRun = { kind, pet, bill, wrecks: me.wrecks, place: me.place, tally: { ...me.tally }, run: me.run, rival: score }, g = score, n = g?.name || 'your friend', best = +store.get('worst', 0) || 0; sound.shutter(); sound.drive(null, 0);
  if (bill > best) store.set('worst', bill); $('#end .line').textContent = g ? (bill === g.bill ? `exactly what ${n} owes. suspicious.` : bill > g.bill ? `you owe ${rupees(bill - g.bill)} more than ${n}. tell them.` : `${n} still owes ${rupees(g.bill - bill)} more than you.`) : placed(r.place);
  $('#end .bill').hidden = false; $('#end .bill').textContent = `${best && bill > best ? 'a new personal worst. ' : ''}the bill: ${items(r.wrecks, r.tally, r.run)}`; mood(); $('.again').textContent = 'WRECK AGAIN'; shop(r.pet); go('end'); show('end'); await develop();
}
function shop(id) {
  const r = { pet: id }, s = SHOP[r.pet] || SHOP.all, link = $('.shop'); link.href = `${s.url}?utm_source=hoomans-kart&utm_medium=game&utm_content=${r.pet}`; link.textContent = s.text;
}

// the photo takes the shape of the room it has, so a plain screenshot is full
async function develop() {
  const cv = $('.photo'), wide = matchMedia('(min-aspect-ratio:1/1) and (min-width:700px)').matches, r = cv.getBoundingClientRect(), slot = $('.acts').getBoundingClientRect().top - r.top - 12, H = wide ? 1240 : Math.round(1080 * Math.max(1.08, Math.min(1.62, slot / r.width)));
  if (cv.height !== H) cv.height = H; await takePhoto(cv, { ...lastRun, name: PETS[lastRun.pet].name }).catch((e) => console.error(e));
}

/* ---------- challenge a friend ---------- */
function challenge() {
  const wr = lastRun.kind === 'wreck'; $('#share .lead').textContent = wr ? 'they get your bill to beat. nobody pays it.' : 'they race your ghost. it will not slow down for them.';
  const inp = $('#share input'), ways = $('.ways'), note = $('.note'); inp.value = cleanName(store.get('name', '')); note.hidden = true; show('end', 'share'); mode = 'share';
  const link = () => { const n = cleanName(inp.value); store.set('name', n); return `${location.origin === 'null' ? '' : location.origin}${location.pathname}${wr ? `#w=${encodeScore({ ...lastRun, name: n })}` : `#g=${encode({ pet: lastRun.pet, name: n, time: lastRun.time, list: lastRun.list })}`}`; };
  const words = () => wr ? `i did ${rupees(lastRun.bill)} of damage with ${a(lastRun.pet)}. beat that.` : `i did it in ${fmt(lastRun.time, 2)} with ${a(lastRun.pet)}. beat that.`, say = (t) => { note.textContent = t; note.hidden = false; };
  const copy = async () => { const t = link(); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const x = el('textarea', { value: t }); x.style.cssText = 'position:fixed;left:0;top:0;opacity:0;user-select:text;-webkit-user-select:text'; body.append(x); x.focus(); x.select(); x.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch {} x.remove(); } if (ok) say('copied. send it to someone slow.'); else { say(t); note.style.cssText = 'user-select:text;-webkit-user-select:text;word-break:break-all;max-height:7em;overflow:auto'; } };
  const framed = self !== top, list = []; if (navigator.share && !framed) list.push(['SHARE', async () => { try { await navigator.share({ text: words(), url: link() }); } catch (e) { if (e.name !== 'AbortError') say('no share sheet in here. use one of the other two.'); } }]);
  // a plain link, because in-app browsers often block a window opened by a script
  const wa = el('a', { textContent: 'WHATSAPP', target: '_blank', rel: 'noopener' }), fresh = () => { wa.href = `https://wa.me/?text=${encodeURIComponent(`${words()} ${link()}`)}`; }; fresh(); inp.oninput = inp.onchange = fresh; wa.onpointerdown = fresh;
  ways.replaceChildren(...list.map(([t, fn]) => el('button', { textContent: t, onclick: fn })), wa, el('button', { textContent: 'COPY THE LINK', onclick: copy })); [...ways.children].forEach((c, i) => { c.className = i ? 'dare-btn' : 'go'; });
  if (framed) say('this copy is a preview, so its links will not open for anyone else.');
}

/* ---------- the loop ---------- */
function loop(ms) {
  requestAnimationFrame(loop); const now = ms / 1000, dt = Math.min(.1, last ? now - last : 1 / 60); last = now;
  if (paused || document.hidden || mode === 'load') return; let info = null;
  if (mode === 'race' && kind === 'wreck') info = wreckFrame(now, dt); else if (mode === 'race') {
    acc += dt; let n = 0; while (acc >= DT && n < 7) { view.before(); input.read(me); race.step(); rec.step(race.t); for (const e of race.events) happen(e); race.events.length = 0; acc -= DT; n++; } if (n === 7) acc = 0;
    if (race.t < 0) { const c = Math.ceil(-race.t); if (c < beeped && c <= 3) { beeped = c; sound.beep(false); hud.slam(String(c), .7); } } else if (beeped > 0) { beeped = 0; sound.beep(true); hud.slam('GO', .7); }
    info = view.frame(acc / DT, dt, now); hud.update(me, race, dt); hints(); tag(); arrow(); stalk(); gap(dt);
    const v = race.vacs[0]; sound.drive(me.done ? null : me, v ? Math.max(.02, .2 - Math.hypot(v.x - me.x, v.z - me.z) / 260) : 0);
    if (endAt && race.t > endAt) { endAt = 0; end(); }
  } else if (mode === 'menu' && room) info = view.showroom(pet, room, dt, now);
  if (fpsOn && info) { fpsN++; fpsT += dt; fpsW = Math.max(fpsW, dt); if (fpsT > .5) { $('#fps').textContent = `${(fpsN / fpsT).toFixed(0)} fps, slowest ${(1 / fpsW).toFixed(0)}\n${info.calls} draws, ${(info.tris / 1000).toFixed(0)}k triangles\nsharpness ${view.renderer.getPixelRatio().toFixed(2)}, step ${view.tier}`; fpsN = fpsT = fpsW = 0; } }
}
// the round can stop for a blink, or run slow. you and the screen never do
function wreckFrame(now, dt) {
  const f = view.arena.feel; let part = 0; if (f.hold > 0) f.hold -= dt; else { const goal = f.slow > 0 ? f.rate : 1; f.slow = Math.max(0, f.slow - dt); tempo += (goal - tempo) * Math.min(1, dt * (goal < 1 ? 22 : 7)); if (goal === 1 && tempo > .985) tempo = 1; part = dt * tempo; }
  acc += part; let n = 0; while (acc >= DT && n < 7) { view.before(); input.read(me); race.step(); for (const e of race.events) crash(e); race.events.length = 0; acc -= DT; n++; } if (n === 7) acc = 0;
  if (race.t < 0) { const c = Math.ceil(-race.t); if (c < beeped && c <= 3) { beeped = c; sound.beep(false); hud.slam(String(c), .7); } } else if (beeped > 0) { beeped = 0; sound.beep(true); hud.slam('WRECK', .8); }
  const info = view.frame(acc / DT, dt, now, part), size = view.size; hud.wreck(me, race, dt, view.arena.spot, size); if (me.bill - owed > 90) { const [x, z] = where || [me.x, me.z]; hud.cash(me.bill - owed, view.arena.place(x, 1.9, z), size, view.arena.face(me.i)); owed = me.bill; } pointers(dt); arrow();
  if (score && !me.out) hud.gap(me.bill > score.bill ? `past ${score.name || 'your friend'}. keep going.` : `${score.name || 'your friend'}: ${rupees(score.bill)}`);
  const v = race.vacs[0]; sound.drive(me.out || race.over ? null : me, v ? Math.max(.02, .2 - Math.hypot(v.x - me.x, v.z - me.z) / 200) : 0, tempo);
  if (endIn > 0) { if (me.in.use && endIn < 2.7) endIn = 0; me.in.use = false; if ((endIn -= dt) <= 0) { endIn = 0; end(); } } return info;
}
// how far your friend is ahead, in seconds of road
let gapT = 0; const spot = {};
function gap(dt) {
  if (!chase || race.t < 2 || me.done || race.t > chase.time) { if (chase) hud.gap(''); return; } if ((gapT -= dt) > 0) return; gapT = .25;
  chase.at(race.t, spot); const s = (spot.prog - me.prog) / 19, n = chase.name || 'your friend'; hud.gap(Math.abs(s) < .1 ? `level with ${n}` : `${n}, ${Math.abs(s).toFixed(1)}s ${s > 0 ? 'ahead' : 'behind'}`);
}
let fpsN = 0, fpsT = 0, fpsW = 0; const P = new THREE.Vector3();
function tag() {
  const g = view.ghost, t = $('#tag'); if (!g || !g.m.visible || me.done) { t.hidden = true; return; } P.copy(g.pos).project(view.camera); if (P.z > 1 || Math.abs(P.x) > 1.1 || Math.abs(P.y) > 1) { t.hidden = true; return; }
  if (t.textContent !== (chase.name || 'your friend')) t.textContent = chase.name || 'your friend'; const [w, h] = view.size; t.hidden = false; const side = t.offsetWidth / 2 + 6; t.style.transform = `translate(${Math.max(side, Math.min(w - side, (P.x + 1) / 2 * w)).toFixed(1)}px,${((1 - P.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`;
}
const pause = (v) => { if (mode !== 'race' || paused === v || (v && (me.done || me.out))) return; $('#pause .quit').textContent = kind === 'wreck' ? 'leave the parking' : 'leave the race'; paused = v; show(...(v ? ['pause'] : [])); sound.sleep(v); input.reset(); input.on = !v; last = 0; if (v) $('#pause .go').focus({ preventScroll: true }); };

/* ---------- buttons ---------- */
const SPEAK = '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3"><path d="M3 10h5l7-6v20l-7-6H3z" fill="currentColor"/>', muteIcon = () => { $('#mute').innerHTML = SPEAK + (sound.mute ? '<path d="M19 10l7 8M26 10l-7 8"/></svg>' : '<path d="M19 9c3 3 3 7 0 10M22.500 5.500c5 5 5 12 0 17"/></svg>'); $('#mute').setAttribute('aria-pressed', sound.mute); };
sound.mute = store.get('mute') === '1'; muteIcon(); $('#mute').onclick = () => { sound.mute = !sound.mute; store.set('mute', sound.mute ? '1' : '0'); muteIcon(); sound.wake(); };
for (const b of document.querySelectorAll('.modes .go')) b.onclick = () => begin(b.dataset.kind); $('#how .go').onclick = () => begin(); $('#pause .go').onclick = () => pause(false); $('#pause .quit').onclick = () => { paused = false; sound.sleep(false); menu(); };
$('.again').onclick = () => begin(); $('.swap').onclick = menu; $('.acts .dare-btn').onclick = challenge; $('#share .back').onclick = () => { show('end'); mode = 'end'; };
$('#share input').oninput = (e) => { const v = Array.from(e.target.value); if (v.length > NAME_MAX) e.target.value = v.slice(0, NAME_MAX).join(''); };
for (const [name, act] of [['.power', 'fire'], ['.item', 'use']]) { const b = $(name); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); input[act](); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down')); }
sides(swapped); for (const b of document.querySelectorAll('.sides')) b.onclick = () => sides(!swapped);
$('#menu .mark').addEventListener('click', () => { const t = performance.now(); taps = [...taps.filter(x => t - x < 2500), t]; if (taps.length >= 5) { taps = []; fpsOn = !fpsOn; $('#fps').hidden = !fpsOn; } });
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; sound.wake(); if (mode === 'race' && (e.code === 'Escape' || e.code === 'KeyP')) { pause(!paused); return; } if (input.key(e, true)) { e.preventDefault(); return; } if (mode === 'menu' && /^Arrow/.test(e.code)) { const n = IDS.length, d = { ArrowRight: 1, ArrowLeft: n - 1, ArrowDown: 7, ArrowUp: n - 7 }[e.code]; pick(IDS[(IDS.indexOf(pet) + d) % n]); e.preventDefault(); } else if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'A') { if (mode === 'menu' || mode === 'end') begin(); } });
addEventListener('keyup', (e) => input.key(e, false)); addEventListener('blur', () => input.reset()); addEventListener('pointerdown', () => sound.wake(), { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); sound.sleep(true); } else if (!paused) { sound.sleep(false); last = 0; } });
addEventListener('resize', () => { if (view) { view.resize(); fit(); measureRoom(); if (mode === 'end') develop(); } }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault());
const readLink = () => { const m = /^#([gw])=(.+)$/.exec(location.hash); ghost = m && m[1] === 'g' ? decode(m[2]) : null; score = m && m[1] === 'w' ? decodeScore(m[2]) : null; if (ghost) kind = 'race'; if (score) kind = 'wreck'; }; addEventListener('hashchange', () => { readLink(); if (mode === 'menu' || mode === 'end' || mode === 'share') menu(); });

/* ---------- off we go ---------- */
(async () => {
  readLink(); tiles();
  try { await Promise.all([document.fonts.load('40px "Archivo Black"'), document.fonts.load('16px Archivo')]); view = await createView($('#game'), (p) => { $('.bar i').style.width = `${Math.round(p * 100)}%`; }, pet); }
  catch (e) { console.error(e); $('#load p').textContent = 'this phone will not draw it. try another browser.'; return; }
  view.onSheet = () => sound.sheet(); hud = makeHud($('#hud'), view.icons); body.classList.remove('loading'); menu(); requestAnimationFrame(loop); setTimeout(() => view.ready(breathe).catch(() => {}), 150);
  if (new URLSearchParams(location.search).has('dev')) Object.assign(window, { kart: { view, hud, IDS, begin, pick, menu, get race() { return race; }, get kind() { return kind; }, get score() { return score; }, get tempo() { return tempo; }, get career() { return career; }, get times() { return times; }, get foe() { return foe; }, get chase() { return chase; }, store, get me() { return me; }, get mode() { return mode; }, get run() { return lastRun; }, input, skip(t) { while (race.t < t && !me.done && !me.out && !race.over) { view.before(); if (typeof me.auto === 'function') me.auto(); else if (!me.auto) input.read(me); race.step(); rec.step(race.t); for (const e of race.events) (kind === 'wreck' ? crash : happen)(e); race.events.length = 0; } } } });})();
