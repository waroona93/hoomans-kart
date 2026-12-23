// Who races, what they took over, and what each one can do.
// arena: the same power when there is no road, only a parking full of karts. soft is how much a hit costs it.
// speed / pickup / grip are small nudges around 1. charge is how fast the power fills.
export const PETS = {
  indie:     { name: 'Indie',      took: 'a blue plastic milk crate',         power: 'KNOWS THE ROAD',    does: 'grass and water stop slowing it down. it cuts every corner.', secs: 6, speed: 0.9925, pickup: 1.05, grip: 1.03, weight: 1.0, charge: 1.0,
    arena: { power: 'STREET SMART', does: "walls and pillars don't bother it. it turns on the spot.", secs: 6, soft: .914, ram: 1 } },
  labrador:  { name: 'Labrador',   took: 'a giant steel food bowl',          power: 'LUNCH',             does: 'everything on the road flies to it. all of it gets eaten.',    secs: 5, speed: 0.9993, pickup: .94,  grip: .97,  weight: 1.3, charge: 1.0,
    arena: { power: 'LUNCH', does: 'everything lying around flies to it. it eats the lot and gets better.', secs: 4, soft: 1.276, ram: 1 } },
  husky:     { name: 'Husky',      took: 'a window AC',          power: 'SCREAM',            does: 'it screams. everyone ahead swerves.',                         secs: 2, speed: 1.0120, pickup: .96,  grip: .97,  weight: 1.1, charge: 1.0,
    arena: { power: 'SCREAM', does: 'it screams. everyone nearby goes backwards.', secs: 1.6, soft: .981, ram: 1 } },
  dachshund: { name: 'Dachshund',  took: 'two skateboards, one for each end',    power: 'LONG',              does: 'it stretches across the whole road. nobody gets past.',        secs: 5, speed: 1.0140, pickup: 1.0,  grip: .98,  weight: .9,  charge: 1.12,
    arena: { power: 'LONG', does: 'it goes long and swings round like a bat.', secs: 4, soft: .976, ram: 1 } },
  ginger:    { name: 'Ginger cat', took: 'your office chair',  power: '3 AM ZOOMIES',      does: 'far too fast. very little steering.',                         secs: 3, speed: 0.9879, pickup: 1.06, grip: 1.02, weight: .9,  charge: 1.0,
    arena: { power: '3 AM ZOOMIES', does: 'hits three times as hard. very little steering.', secs: 3, soft: .873, ram: 1 } },
  black:     { name: 'Black cat',  took: 'a cardboard box',      power: 'CROSSED YOUR PATH', does: 'leaves a line across the road. everyone stops at it.',         secs: 1, speed: 1.0007, pickup: 1.04, grip: 1.04, weight: .85, charge: 1.0,
    arena: { power: 'CROSSED YOUR PATH', does: 'leaves a line. whoever crosses it stops dead.', secs: 1, soft: .906, ram: 1 } },
  persian:   { name: 'Persian',    took: 'a velvet armchair',    power: 'NOT TODAY',         does: 'nothing can touch it.',                                       secs: 6, speed: 1.0104, pickup: .92,  grip: .98,  weight: 1.3, charge: 1.0,
    arena: { power: 'NOT TODAY', does: 'nothing can touch it. hit it and it hurts you.', secs: 4.5, soft: 1.232, ram: 1 } },
  tuxedo:    { name: 'Tuxedo cat', took: 'a room service trolley', power: 'OOPS',            does: 'knocks the item out of every paw and onto the road.',          secs: 1, speed: 1.0109, pickup: 1.0,  grip: 1.0,  weight: 1.0, charge: 1.1,
    arena: { power: 'OOPS', does: 'knocks the item out of every paw.', secs: 1, soft: .934, ram: 1 } },
};
export const IDS = Object.keys(PETS);
export const ITEMS = { biscuit: 'Biscuit', ball: 'Tennis ball', poop: "Didn't pick up", cone: 'The cone', vacuum: 'Vacuum cleaner', tape: 'Brown tape', can: '20 litre can' };
