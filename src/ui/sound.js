// Every sound is made here, out of oscillators and noise. No files.
export function makeSound() {
  let ac = null, out, hard, hiss, motor, skid, hoover, mute = false; const R = Math.random;
  const wake = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { ac = new A(); } catch { ac = null; return; }
    const squash = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = mute ? 0 : .8; out.connect(squash); squash.connect(ac.destination);
    // big hits go through a box that clips, so they punch instead of just being loud
    hard = ac.createWaveShaper(); { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 2.6) * .82; hard.curve = c; } hard.connect(out);
    hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const loop = (type, f, q, make) => { const g = ac.createGain(), b = ac.createBiquadFilter(); g.gain.value = 0; b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(g); g.connect(out); const s = make(b); return { g, b, s }; }, noise = (b) => { const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(b); s.start(); return s; };
    motor = loop('lowpass', 420, 1, (b) => [['square', 0], ['triangle', 7]].map(([t, c]) => { const o = ac.createOscillator(); o.type = t; o.detune.value = c; o.connect(b); o.start(); return o; }));
    skid = loop('bandpass', 1500, 2.2, noise); hoover = loop('bandpass', 700, 1.2, noise);
  };
  const tone = (f0, f1, len, { type = 'triangle', g = .2, at = 0, a = .006, lp, to = out } = {}) => { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.001, t + len); let n = o; if (lp) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; o.connect(b); n = b; } n.connect(v); v.connect(to); o.start(t); o.stop(t + len + .02); };
  const puff = (len, f0, f1, { q = 1, g = .2, at = 0, type = 'bandpass', to = out } = {}) => { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(v); v.connect(to); s.start(t, R() * .8); s.stop(t + len + .02); };
  const tin = (g = 1, at = 0) => { for (const [f, l] of [[1180, .32], [1870, .22], [2710, .16], [3560, .1]]) tone(f * (.98 + R() * .04), f * .985, l, { type: 'sine', g: .075 * g, at, a: .002 }); puff(.04, 4000, 2500, { g: .12 * g, at }); };
  const howl = (g) => { if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), v = ac.createGain(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(760, t + .35); o.frequency.setValueAtTime(760, t + 1.1); o.frequency.exponentialRampToValueAtTime(420, t + 1.9); l.frequency.value = 7.5; lg.gain.value = 26; l.connect(lg); lg.connect(o.frequency); b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = 1.1; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.5 * g, t + .12); v.gain.setValueAtTime(.5 * g, t + 1.4); v.gain.exponentialRampToValueAtTime(.001, t + 1.95); o.connect(b); b.connect(v); v.connect(out); o.start(t); l.start(t); o.stop(t + 2); l.stop(t + 2); };
  const moo = (g) => { tone(128, 98, 1.05, { type: 'sawtooth', g: .34 * g, a: .14, lp: 520 }); tone(256, 196, 1.0, { type: 'sawtooth', g: .10 * g, a: .16, lp: 700 }); };
  const POWER = {
    indie: (g) => [392, 523, 659].forEach((f, i) => tone(f, f, .16, { g: .2 * g, at: i * .08 })),
    labrador: (g) => { for (let i = 0; i < 6; i++) { puff(.07, 1600, 500, { g: .3 * g, at: i * .13, q: 2 }); tone(190, 120, .07, { g: .22 * g, at: i * .13 }); } },
    husky: howl, dachshund: (g) => { tone(120, 620, .5, { type: 'sine', g: .3 * g }); tone(124, 640, .5, { type: 'triangle', g: .12 * g }); },
    ginger: (g) => { for (let i = 0; i < 12; i++) tone(500 + (i % 4) * 160 + i * 26, 520 + (i % 4) * 160 + i * 26, .06, { type: 'square', g: .07 * g, at: i * .045 }); },
    black: (g) => { tone(98, 92, 1.3, { type: 'sine', g: .42 * g }); tone(146, 138, 1.1, { type: 'triangle', g: .16 * g }); },
    persian: (g) => { tone(294, 294, .16, { g: .24 * g }); tone(208, 206, .36, { g: .26 * g, at: .19 }); },
    tuxedo: (g) => { for (let i = 0; i < 5; i++) tin(.9 * g, i * .07 + R() * .03); tone(520, 170, .3, { type: 'sine', g: .2 * g }); },
    golden: (g) => { for (let i = 0; i < 3; i++) { tone(260 + i * 60, 720 + i * 90, .12, { type: 'sine', g: .28 * g, at: i * .1 }); puff(.06, 900, 2200, { g: .16 * g, at: i * .1 }); } },
    shepherd: (g) => { whistle(.42, .15 * g); for (const at of [.5, .72]) { tone(150, 60, .12, { type: 'sine', g: .5 * g, at }); puff(.04, 1500, 600, { g: .34 * g, at }); } },
    rottweiler: (g) => { tone(88, 62, .7, { type: 'sawtooth', g: .3 * g, lp: 640, a: .05 }); tone(93, 66, .7, { type: 'sawtooth', g: .24 * g, lp: 520, a: .05 }); for (let i = 0; i < 4; i++) tone(1500 + i * 130, 1400, .05, { type: 'square', g: .05 * g, at: .1 + i * .09, lp: 3000 }); },
    cocker: (g) => { tone(300, 300, .03, { type: 'square', g: .16 * g, lp: 2200 }); puff(2.6, 260, 1500, { type: 'bandpass', g: .5 * g, q: .5, at: .05 }); tone(58, 176, 1.6, { type: 'sawtooth', g: .12 * g, lp: 700, a: .2, at: .05 }); },
    poodle: (g) => { puff(.6, 1700, 300, { type: 'lowpass', g: .55 * g }); for (let i = 0; i < 12; i++) { const f = 480 + R() * 1100; tone(f, f * 1.7, .07, { type: 'sine', g: .12 * g, at: .08 + i * .07 + R() * .04 }); } },
    dane: (g) => { tone(120, 520, .34, { type: 'sine', g: .36 * g }); for (const at of [0, .13]) tone(2350, 2330, .3, { type: 'sine', g: .1 * g, at, a: .002 }); },
  };
  // what each kart is made of is what you hear when it gets hit
  const J = () => .9 + R() * .2, MAT = {
    plastic: (g, at = 0) => { const j = J(); puff(.07, 2300, 700, { g: .5 * g, q: 1.4, at }); tone(410 * j, 200, .09, { type: 'square', g: .1 * g, lp: 1600, at }); tone(700 * j, 330, .06, { g: .14 * g, at: at + .022 }); },
    steel: (g, at = 0) => { tin(1.5 * g, at); tone(236 * J(), 230, .5, { type: 'sine', g: .17 * g, at }); },
    sheet: (g, at = 0) => { const j = J(); tone(152 * j, 118, .3, { type: 'sawtooth', g: .13 * g, lp: 900, at }); tone(620 * j, 588, .2, { type: 'square', g: .04 * g, lp: 2400, at }); puff(.13, 3200, 1200, { g: .32 * g, q: .8, at }); },
    wood: (g, at = 0) => { const j = J(); tone(540 * j, 380, .05, { g: .36 * g, at }); tone(262 * j, 186, .09, { type: 'sine', g: .32 * g, at }); puff(.025, 1800, 900, { g: .36 * g, at, q: 2 }); },
    card: (g, at = 0) => { puff(.15, 900, 250, { g: .65 * g, q: .7, at }); puff(.05, 2600, 1300, { g: .2 * g, q: .8, at: at + .035 }); },
    soft: (g, at = 0) => { tone(122 * J(), 60, .17, { type: 'sine', g: .45 * g, at }); puff(.17, 480, 180, { g: .55 * g, q: .6, at }); },
    plates: (g, at = 0) => { for (let i = 0; i < 4; i++) { const f = 1900 + R() * 2100; tone(f, f * .99, .1 + R() * .1, { type: 'sine', g: .07 * g, at: at + i * .028, a: .002 }); } puff(.06, 5200, 3000, { g: .22 * g, at }); },
    pot: (g, at = 0) => { for (let i = 0; i < 3; i++) { const f = 720 + R() * 900; tone(f, f * .94, .07, { g: .16 * g, at: at + i * .03, a: .002 }); } puff(.09, 1700, 600, { g: .4 * g, q: 1, at }); },
    rubber: (g, at = 0) => { tone(82, 168, .13, { type: 'sine', g: .5 * g, at }); tone(168, 88, .16, { type: 'sine', g: .3 * g, at: at + .12 }); },
  }, SHELL = { indie: 'plastic', labrador: 'steel', husky: 'sheet', dachshund: 'wood', ginger: 'plastic', black: 'card', persian: 'soft', tuxedo: 'plates', golden: 'plastic', shepherd: 'wood', rottweiler: 'soft', cocker: 'sheet', poodle: 'pot', dane: 'steel' }, STUFF = { chair: 'plastic', parcel: 'card', plant: 'pot', board: 'steel', tyre: 'rubber', bucket: 'plastic' };
  // much: 0 a nudge, 1 the worst thing that has happened all day
  const crunch = (mat, much, g) => {
    tone(124 - 34 * much, 36, .12 + .2 * much, { type: 'sine', g: (.3 + .55 * much) * g, a: .003, to: hard }); puff(.05 + .1 * much, 1500 + 1000 * much, 230, { g: (.32 + .6 * much) * g, q: .6, to: hard }); MAT[mat](g * (.45 + .55 * much), .004);
    if (much > .35) puff(.26 * much, 3700, 800, { g: .26 * much * g, q: .5, at: .016 }); if (much > .5) for (let i = 0; i < 3; i++) MAT[mat](.24 * g, .13 + i * .1 + R() * .08);
  };
  function whistle(len, g, at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), v = ac.createGain(); o.type = 'sine'; o.frequency.value = 2380; l.type = 'square'; l.frequency.value = 34; lg.gain.value = 150; l.connect(lg); lg.connect(o.frequency); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .02); v.gain.setValueAtTime(g, t + len - .04); v.gain.linearRampToValueAtTime(0, t + len); o.connect(v); v.connect(out); o.start(t); l.start(t); o.stop(t + len + .02); l.stop(t + len + .02); puff(len, 3000, 2600, { g: g * .5, at, q: 3 }); }
  let alarmed = 0; const alarm = (n, g) => {
    if (ac.currentTime < alarmed) return; alarmed = ac.currentTime + 2.6; const o = (f0, f1, len, at) => tone(f0, f1, len, { type: 'square', g: .055 * g, lp: 2100, at, a: .012 });
    if (n % 3 === 0) for (let i = 0; i < 8; i++) o(i % 2 ? 640 : 860, i % 2 ? 640 : 860, .25, .25 + i * .25); else if (n % 3 === 1) for (let i = 0; i < 11; i++) o(720, 1240, .16, .25 + i * .18); else for (let i = 0; i < 4; i++) { o(392, 390, .3, .25 + i * .5); o(494, 491, .3, .25 + i * .5); }
  };
  const boom = (mat, g) => {
    crunch(mat, 1, g); tone(86, 25, .85, { type: 'sine', g: .8 * g, to: hard }); puff(.95, 2700, 150, { type: 'lowpass', g: .6 * g, q: .4, to: hard }); for (let i = 0; i < 7; i++) MAT[i % 3 ? mat : 'steel'](.32 * g * (1 - i * .09), .16 + i * .11 + R() * .07);
    let t = .95, d = .21; while (d > .024) { tone(1720, 1700, .05, { type: 'sine', g: .075 * g, at: t, a: .002 }); tone(2590, 2570, .03, { type: 'sine', g: .04 * g, at: t, a: .002 }); t += d; d *= .85; }                     // something round, coming to rest
  };
  // things only a wreck does
  function wreck(e, mine, g, my) {
    const n = e.type, mat = SHELL[e.pet] || 'plastic';
    if (n === 'wind') { tone(66, 205, .42, { type: 'sawtooth', g: .2 * g, lp: 900, a: .05 }); puff(.4, 300, 900, { g: .12 * g, q: .8 }); } else if (n === 'dash') { puff(.34, 520, 3000, { g: .34 * g, q: .7 }); tone(150, 470, .24, { type: 'sawtooth', g: .16 * g, lp: 1500 }); } else if (n === 'ram') crunch(mat, Math.min(1, e.n / 38), g); else if (n === 'wreck') boom(mat, Math.max(.3, g)); else if (n === 'slam') crunch(mat, .3 + e.n / 26, g);
    else if (n === 'wall') { const h = Math.min(1, e.hard / 15); if (mine) crunch(mat, h * .55, .5 + h * .35); else MAT[mat](.3 * g); } else if (n === 'knock') { const h = Math.min(1, e.hard / 14); if (my) { MAT[mat](.35 + h * .4); tone(130, 62, .1, { type: 'sine', g: .3 }); } }
    else if (n === 'alarm') { crunch('sheet', .7, g); for (let i = 0; i < 6; i++) { const f = 3200 + R() * 2600; tone(f, f, .06, { type: 'sine', g: .05 * g, at: .05 + R() * .3, a: .002 }); } alarm(e.n, Math.max(.25, g)); } else if (n === 'smash') { MAT[STUFF[e.kind]](.85 * g); if (e.kind === 'bucket') puff(.3, 1500, 420, { type: 'lowpass', g: .4 * g }); } else if (n === 'rattle') MAT[STUFF[e.kind]](.3 * g);
    else if (n === 'stage') { if (mine) for (let i = 0; i < 4; i++) MAT[mat](.5 - i * .1, i * .09); } else if (n === 'scrape') { if (mine) puff(.1, 3000, 2300, { q: 3, g: .12 }); } else if (n === 'splash') { puff(.55, 1500, 260, { type: 'lowpass', g: .75 * g }); for (let i = 0; i < 7; i++) { const f = 700 + R() * 900; tone(f, f * 1.6, .05, { type: 'sine', g: .1 * g, at: .12 + R() * .45 }); } }
    else if (n === 'bat') { MAT.wood(1.2 * g); crunch(mat, .7, g); } else if (n === 'squash') { tone(170, 440, .2, { type: 'sine', g: .34 * g }); crunch(mat, .55, g); } else if (n === 'reflect') { tone(1046, 1040, .45, { type: 'sine', g: .2 * g }); tone(196, 98, .3, { g: .3 * g }); } else if (n === 'shoved') puff(.4, 500, 1900, { g: .3 * g, q: .7 }); else if (n === 'flung') { tone(92, 60, .3, { type: 'sawtooth', g: .3 * g, lp: 700 }); crunch(mat, .7, g); }
    else if (n === 'scrap' && mine) { MAT.wood(.6); tone(523, 523, .06, { g: .16, at: .05 }); tone(784, 784, .09, { g: .16, at: .11 }); } else if (n === 'ring') { whistle(.22, .13); whistle(.6, .13, .32); } else if (n === 'beyond' && mine) whistle(.34, .12); else if (n === 'last' && mine) [523, 523, 784, 1046].forEach((f, i) => tone(f, f, i === 3 ? .5 : .14, { g: .2, at: i * .13 }));
    else return false; return true;
  }
  return {
    whistle: () => whistle(.3, .11), wake, get mute() { return mute; }, set mute(v) { mute = v; if (ac) out.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); },
    sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); },
    drive(k, vac, tempo = 1) { if (!ac) return; const slide = k && k.hp != null && !k.air ? Math.max(0, Math.abs(k.slip) - 2.4) / 9 : 0, t = ac.currentTime, on = k ? 1 : 0, v = k ? k.v * (.35 + .65 * tempo) : 0, f = (46 + v * 4.6 + (k && k.boost > 0 ? 26 : 0) + (k && k.zoom > 0 ? 60 : 0)) * (.55 + .45 * tempo); motor.s[0].frequency.setTargetAtTime(f, t, .05); motor.s[1].frequency.setTargetAtTime(f * 1.5, t, .05); motor.b.frequency.setTargetAtTime(260 + v * 16, t, .08); motor.g.gain.setTargetAtTime(on * .05, t, .08); skid.g.gain.setTargetAtTime(slide > .02 ? Math.min(.15, slide * .15) * tempo : k && k.drift && !k.air ? .09 + Math.min(.05, k.held * .03) : k && k.ground === 2 && v > 4 ? .03 : 0, t, .04); skid.b.frequency.setTargetAtTime(k && k.drift ? 1250 + Math.min(900, k.held * 480) : 700, t, .05); hoover.g.gain.setTargetAtTime(vac, t, .1); },
    beep(last) { tone(last ? 880 : 440, last ? 880 : 440, last ? .5 : .16, { type: 'square', g: .1, lp: 2600 }); }, tap() { tone(420, 380, .05, { g: .16 }); }, shutter() { puff(.03, 5000, 3000, { g: .5, q: .7 }); puff(.05, 2600, 1500, { g: .4, at: .09, q: .7 }); }, sheet() { puff(.32, 900, 380, { g: .32, q: .8 }); },
    event(e, mine, g, my) {
      if (!ac || g <= .02) return; const n = e.type; if (my !== undefined && wreck(e, mine, g, my)) return;
      if (n === 'drift' && mine) tone(300, 420, .07, { g: .12 }); else if (n === 'burst') { if (mine) { tone(170 + e.n * 50, 520 + e.n * 170, .3, { type: 'sawtooth', g: .13, lp: 1900 }); puff(.4, 900, 3200, { g: .16, q: .8 }); } }
      else if (n === 'jump' && mine) tone(210, 420, .2, { type: 'sine', g: .16 }); else if (n === 'land' && mine) { tone(120, 58, .14, { type: 'sine', g: .4 }); puff(.06, 500, 200, { g: .2 }); }
      else if (n === 'box') tin(g); else if (n === 'pick' && mine) { tone(660, 660, .06, { g: .14, at: .1 }); tone(880, 880, .09, { g: .14, at: .17 }); } else if (n === 'eat') { puff(.06, 1500, 600, { g: .3 * g, q: 2 }); tone(210, 130, .06, { g: .2 * g }); }
      else if (n === 'use') { if (e.item === 'biscuit') { for (let i = 0; i < 3; i++) puff(.05, 3200, 1400, { g: .26 * g, at: i * .06, q: 1.6 }); if (mine) puff(.4, 900, 3000, { g: .14, q: .8 }); } else if (e.item === 'ball') tone(260, 700, .12, { type: 'sine', g: .28 * g }); else if (e.item === 'poop') { tone(170, 74, .2, { type: 'sine', g: .34 * g }); puff(.12, 420, 190, { g: .24 * g }); } else if (e.item === 'cone') tone(240, 480, .16, { type: 'square', g: .07 * g, lp: 1500 }); else tone(90, 240, .5, { type: 'sawtooth', g: .14 * g, lp: 900 }); }
      else if (n === 'bounce') tone(320, 170, .08, { type: 'sine', g: .2 * g }); else if (n === 'hit') { tone(760, 160, .55, { type: 'triangle', g: .24 * g }); puff(.12, 900, 300, { g: .3 * g }); } else if (n === 'blocked-hit') { tone(300, 620, .1, { type: 'square', g: .08 * g, lp: 1800 }); tone(620, 300, .16, { type: 'square', g: .07 * g, at: .1, lp: 1800 }); }
      else if (n === 'crossed') tone(196, 98, .6, { type: 'triangle', g: .26 * g }); else if (n === 'oops') tin(.5 * g); else if (n === 'power') POWER[e.pet]?.(g); else if (n === 'ready' && mine) [523, 659, 784].forEach((f, i) => tone(f, f, .12, { g: .13, at: i * .07 }));
      else if ((n === 'wall' || n === 'knock') && mine) { tone(140, 70, .1, { type: 'sine', g: .34 }); puff(.05, 700, 300, { g: .16 }); } else if (n === 'cow') moo(g); else if (n === 'ramp') { MAT.wood(.7 * g); if (mine) tone(190, 520, .34, { type: 'sine', g: .2 }); } else if (n === 'pole') { MAT.wood(1.1 * g); tone(210, 90, .5, { type: 'triangle', g: .3 * g }); tone(225, 96, .45, { type: 'triangle', g: .16 * g, at: .06 }); }
      else if (n === 'signed') { for (const at of [0, .2]) { tone(140, 58, .12, { type: 'sine', g: .5 * g, at }); puff(.04, 1600, 600, { g: .3 * g, at }); } } else if (n === 'sat') { tone(96, 34, .3, { type: 'sine', g: .8 * g }); puff(.2, 500, 160, { g: .5 * g, q: .6 }); tone(760, 980, .18, { type: 'square', g: .05 * g, at: .06, lp: 2000 }); } else if (n === 'blown') puff(.7, 500, 1500, { g: .3 * g, q: .6 }); else if (n === 'vacuum-off') tone(240, 50, .5, { type: 'sawtooth', g: .14, lp: 800 });
      else if (n === 'lap' && mine) [784, 1046].forEach((f, i) => tone(f, f, .16, { g: .16, at: i * .1 })); else if (n === 'done' && mine) [523, 523, 784, 1046].forEach((f, i) => tone(f, f, i === 3 ? .5 : .14, { g: .2, at: i * .13 }));
    },
  };
}
