// Who races, what they took over, and what each one can do.
// arena: the same power when there is no road, only a parking full of karts. soft is how much a hit costs it.
// speed / pickup / grip are small nudges around 1. charge is how fast the power fills.
export const PETS = {
  indie:     { name: 'Indie',      took: 'a blue plastic milk crate',         power: 'KNOWS THE ROAD',    does: 'grass and water stop slowing it down. it cuts every corner.', secs: 6, speed: 0.9901, pickup: 1.05, grip: 1.03, weight: 1.0, charge: 1.0,
    arena: { power: 'STREET SMART', does: "walls and pillars don't bother it. it turns on the spot.", secs: 6, soft: 0.933, ram: 1 } },
  labrador:  { name: 'Labrador',   took: 'a giant steel food bowl',          power: 'LUNCH',             does: 'everything on the road flies to it. all of it gets eaten.',    secs: 5, speed: 0.9974, pickup: .94,  grip: .97,  weight: 1.3, charge: 1.0,
    arena: { power: 'LUNCH', does: 'everything lying around flies to it. it eats the lot and gets better.', secs: 4, soft: 1.363, ram: 1 } },
  husky:     { name: 'Husky',      took: 'a window AC',          power: 'SCREAM',            does: 'it screams. everyone ahead swerves.',                         secs: 2, speed: 1.0133, pickup: .96,  grip: .97,  weight: 1.1, charge: 1.0,
    arena: { power: 'SCREAM', does: 'it screams. everyone nearby goes backwards.', secs: 1.6, soft: 0.991, ram: 1 } },
  dachshund: { name: 'Dachshund',  took: 'two skateboards, one for each end',    power: 'LONG',              does: 'it stretches across the whole road. nobody gets past.',        secs: 5, speed: 1.0175, pickup: 1.0,  grip: .98,  weight: .9,  charge: 1.12,
    arena: { power: 'LONG', does: 'it goes long and swings round like a bat.', secs: 4, soft: 0.941, ram: 1 } },
  ginger:    { name: 'Ginger cat', took: 'your office chair',  power: '3 AM ZOOMIES',      does: 'far too fast. very little steering.',                         secs: 2.3, speed: 0.9852, pickup: 1.06, grip: 1.02, weight: .9,  charge: 1.0,
    arena: { power: '3 AM ZOOMIES', does: 'hits three times as hard. very little steering.', secs: 3, soft: 0.921, ram: 1 } },
  black:     { name: 'Black cat',  took: 'a cardboard box',      power: 'CROSSED YOUR PATH', does: 'leaves a line across the road. everyone stops at it.',         secs: 1, speed: 0.9978, pickup: 1.04, grip: 1.04, weight: .85, charge: 1.0,
    arena: { power: 'CROSSED YOUR PATH', does: 'leaves a line. whoever crosses it stops dead.', secs: 1, soft: 0.927, ram: 1 } },
  persian:   { name: 'Persian',    took: 'a velvet armchair',    power: 'NOT TODAY',         does: 'nothing can touch it.',                                       secs: 6, speed: 1.0086, pickup: .92,  grip: .98,  weight: 1.3, charge: 1.0,
    arena: { power: 'NOT TODAY', does: 'nothing can touch it. hit it and it hurts you.', secs: 4.5, soft: 1.166, ram: 1 } },
  tuxedo:    { name: 'Tuxedo cat', took: 'a room service trolley', power: 'OOPS',            does: 'knocks the item out of every paw and onto the road.',          secs: 1, speed: 1.0112, pickup: 1.0,  grip: 1.0,  weight: 1.0, charge: 1.1,
    arena: { power: 'OOPS', does: 'knocks the item out of every paw.', secs: 1, soft: 0.938, ram: 1 } },
  // new ones go at the end: a challenge link stores the pet by its number
  golden:    { name: 'Golden retriever', took: 'your packed suitcase', power: 'FETCH',        does: 'three tennis balls go up the road. somebody else can fetch them.', secs: 1, speed: 1.0092, pickup: 1.03, grip: 1.01, weight: 1.15, charge: 1.25,
    arena: { power: 'FETCH', does: 'three tennis balls, straight at whoever is in front.', secs: 1, soft: 0.911, ram: 1 } },
  shepherd:  { name: 'German shepherd', took: "the guard's chair", power: 'SIGN THE REGISTER', does: 'whoever is ahead has to stop and sign in. name, flat, time.', secs: 1, speed: 1.0023, pickup: 1.0, grip: 1.0, weight: 1.15, charge: 1.0,
    arena: { power: 'SIGN THE REGISTER', does: 'everyone nearby stops to sign in. go and hit them.', secs: 1, soft: 1.018, ram: 1 } },
  rottweiler: { name: 'Rottweiler', took: "somebody's old pram",       power: 'TANTRUM',          does: 'whoever touches it goes spinning. it will not say sorry.',      secs: 5, speed: 1.0004, pickup: .95, grip: .98, weight: 1.35, charge: 1.0,
    arena: { power: 'TANTRUM', does: 'whoever touches it goes flying.', secs: 4, soft: 1.042, ram: 1 } },
  cocker:    { name: 'Cocker spaniel', took: 'the table fan',         power: 'FAN ON FIVE',       does: 'blows everyone in front of it off the road.',                  secs: 4.5, speed: 1.0023, pickup: 1.02, grip: 1.01, weight: .95, charge: 1.0,
    arena: { power: 'FAN ON FIVE', does: 'point it at people. they leave.', secs: 4, soft: 0.995, ram: 1 } },
  poodle:    { name: 'Mini poodle', took: 'the bathtub, water and all', power: 'BATH TIME',      does: 'soap all over the road. whoever is behind it slides.',         secs: 2.6, speed: 1.0051, pickup: 1.02, grip: 1.02, weight: .95, charge: 1.0,
    arena: { power: 'BATH TIME', does: 'leaves soap wherever it goes. everyone else slides.', secs: 4, soft: 0.942, ram: 1 } },
  dane:      { name: 'Great Dane', took: "a small child's tricycle",   power: 'LAP DOG',           does: 'it thinks it is small. it sits on whoever is in front.',        secs: 1, speed: 0.9983, pickup: .94, grip: .97, weight: 1.4, charge: 1.0,
    arena: { power: 'LAP DOG', does: 'it thinks it is small. it sits on the nearest one.', secs: 1, soft: 0.999, ram: 1 } },
};
export const IDS = Object.keys(PETS), FIELD = 8;                          // eight to a game, whoever they are
export const on = (k, id) => k.id === id && k.active > 0;
// eight of them in any order, with yours (if you have one) in the seat you asked for
export function deal(rand, pet, seat = 0, sure = '') { const o = IDS.filter(i => i !== pet); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } const at = o.indexOf(sure); if (at >= FIELD - 1) o[seat ? seat - 1 : 0] = sure; o.length = pet ? FIELD - 1 : FIELD; if (pet) o.splice(seat, 0, pet); return o; }
export const ITEMS = { biscuit: 'Biscuit', ball: 'Tennis ball', poop: "Didn't pick up", cone: 'The cone', vacuum: 'Vacuum cleaner', tape: 'Brown tape', can: '20 litre can' };
