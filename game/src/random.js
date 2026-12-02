// A small seeded random generator (mulberry32) so the screenshot scenes and the
// autopilot replay exactly the same way for a given seed, while real play uses a
// random seed from the clock.
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** One element of `items`, uniformly at random. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
  };
}
