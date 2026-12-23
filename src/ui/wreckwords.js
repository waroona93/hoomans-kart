// Everything the wreck says out loud. Short, and never impressed.
export const OFF = {
  indie: ['there go the milk packets.', 'the back came off.', 'one side left. fine.'],
  labrador: ['half the kibble is gone.', 'that was the rubber ring.', 'no kibble left. it noticed.'],
  husky: ['the fan came off.', 'that bit looked important.', 'the front came off. it is just a box now.'],
  dachshund: ['that was a wheel.', 'that was another wheel.', 'no back wheels. it has not offered to walk.'],
  ginger: ['the chair lost an arm.', 'the chair lost the other arm.', 'no backrest. bad for posture.'],
  black: ['two flaps gone.', 'no back wall. very airy.', 'this is barely a box.'],
  persian: ['the top came off the armchair.', 'the armchair lost an arm.', 'the armchair lost its back.'],
  tuxedo: ['dinner is on the floor.', 'the handle is gone.', 'the tablecloth is gone.'],
  golden: ['the handle came off.', 'your clothes are on the floor.', 'the lid is gone. it is a tray now.'],
  shepherd: ['the register is gone. nobody was here.', 'the chair lost an arm.', 'the back came off. it is a stool now.'],
  rottweiler: ['it dropped the bunny.', 'nobody can push it now.', 'the hood came off. it is getting sun.'],
  cocker: ['it is unplugged. it has not noticed.', 'the front came off the fan.', 'no blades left. still warm in here.'],
  poodle: ['the duck is gone.', 'the tap came off.', 'the bath lost its edge.'],
  dane: ['the basket is gone. so is the flower.', 'no pedals. it was not using them.', 'the bell is gone. nobody will hear it now.'],
};
// you wrecked them. everybody is fine
export const GONE = {
  indie: 'the indie is fine. the crate is not.', labrador: 'the labrador is eating the wreckage.', husky: 'the husky has a lot to say about this.', dachshund: 'the dachshund got out. it took a while.',
  ginger: 'the ginger cat blames the chair.', black: 'the black cat saw it coming.', persian: 'the persian will be writing to someone.', tuxedo: 'the tuxedo cat would like the bill.',
  golden: 'the golden retriever thinks it won.', shepherd: 'the german shepherd took down your name.', rottweiler: 'the rottweiler would like the bunny back.', cocker: 'the cocker spaniel is still drying off.', poodle: 'the poodle is clean. that is something.', dane: 'the great dane is fine. the tricycle never was.',
};
export const DOWN = ['', 'ONE DOWN', 'TWO DOWN', 'THREE DOWN', 'FOUR DOWN', 'FIVE DOWN', 'SIX DOWN', 'ALL DOWN'];
export const PLACED = ['LAST ONE LEFT', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'WRECKED FIRST'];
const LINES = ['last one driving. nobody clapped. nobody is left.', 'second. one more hit and this was yours.', 'third. it got out and sat down.', 'fourth. perfectly average, with damage.', 'fifth. it has been sitting there for a while.', 'sixth. it watched the rest from the wall.', 'seventh. someone was worse. just the one.', 'first to be wrecked. it is still a first.'];
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export function items(w, t, run = 0) {
  const l = []; if (w) l.push(some(w, 'kart')); if (t.car) l.push(some(t.car, 'dent in a parked car', 'dents in parked cars')); if (t.chair) l.push(some(t.chair, 'chair')); if (t.plant) l.push(some(t.plant, 'plant')); if (t.parcel) l.push(some(t.parcel, 'parcel')); if (t.board) l.push(some(t.board, 'no parking board')); if (t.tyre) l.push(some(t.tyre, 'stack of tyres', 'stacks of tyres')); if (t.bucket) l.push(some(t.bucket, 'bucket'));
  return `${l.length > 3 ? `${l.slice(0, 3).join(', ')} and so on` : l.length ? l.join(', ') : 'nothing broken'}. ${run > 2 ? `${run} hits in a row. ` : ''}cow: unbothered.`;
}
export const placed = (n) => LINES[n - 1];
