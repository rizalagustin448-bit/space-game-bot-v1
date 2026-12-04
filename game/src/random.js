// Small seeded randomness: the same seed deals the same system, so a
// screenshot and a replay agree. No Math.random anywhere in the game.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit hash of a short string, for per-round wobble. */
export function hashString(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** `count` distinct items drawn from `list` with `rng`, in drawn order. */
export function drawSome(list, count, rng) {
  const pool = list.slice();
  const out = [];
  while (out.length < count && pool.length > 0) {
    const at = Math.floor(rng() * pool.length);
    out.push(pool.splice(at, 1)[0]);
  }
  return out;
}

/** One item drawn from `list` with `rng`. */
export function pickOne(list, rng) {
  return list[Math.floor(rng() * list.length)];
}
