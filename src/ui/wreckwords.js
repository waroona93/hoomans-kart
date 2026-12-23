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
};
// you wrecked them. everybody is fine
export const GONE = {
  indie: 'the indie is fine. the crate is not.', labrador: 'the labrador is eating the wreckage.', husky: 'the husky has a lot to say about this.', dachshund: 'the dachshund got out. it took a while.',
  ginger: 'the ginger cat blames the chair.', black: 'the black cat saw it coming.', persian: 'the persian will be writing to someone.', tuxedo: 'the tuxedo cat would like the bill.',
};
export const DOWN = ['', 'ONE DOWN', 'TWO DOWN', 'THREE DOWN', 'FOUR DOWN', 'FIVE DOWN', 'SIX DOWN', 'ALL DOWN'];
export const PLACED = ['LAST ONE LEFT', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'WRECKED FIRST'];
const LINES = ['last one driving. nobody clapped. nobody is left.', 'second. one more hit and this was yours.', 'third. it got out and sat down.', 'fourth. perfectly average, with damage.', 'fifth. it has been sitting there for a while.', 'sixth. it watched the rest from the wall.', 'seventh. someone was worse. just the one.', 'first to be wrecked. it is still a first.'];
const some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export function items(w, t) {
  const l = []; if (w) l.push(some(w, 'kart')); if (t.car) l.push(some(t.car, 'dent in a parked car', 'dents in parked cars')); if (t.chair) l.push(some(t.chair, 'chair')); if (t.plant) l.push(some(t.plant, 'plant')); if (t.parcel) l.push(some(t.parcel, 'parcel')); if (t.board) l.push(some(t.board, 'no parking board')); if (t.tyre) l.push(some(t.tyre, 'stack of tyres', 'stacks of tyres')); if (t.bucket) l.push(some(t.bucket, 'bucket'));
  return l.length ? `${l.join(', ')}. cow: unbothered.` : 'nothing broken. cow: unbothered.';
}
export const placed = (n) => LINES[n - 1];
