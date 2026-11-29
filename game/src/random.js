// Tumbleworks — seeded random numbers. One clear job: deterministic randomness so a
// screenshot scene (`?seed=`) builds the same way every time it is taken.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const random = mulberry32(seed);
  return {
    next() { return random(); },
    range(min, max) { return min + random() * (max - min); },
    int(min, max) { return Math.floor(min + random() * (max - min + 1)); },
    pick(list) { return list[Math.floor(random() * list.length)]; },
  };
}
