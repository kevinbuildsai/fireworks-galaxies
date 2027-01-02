import * as THREE from 'three';

/**
 * Deterministic linear-congruential RNG with toy-diorama variation helpers.
 * The sequence is fixed on purpose: a given seed always reproduces the same
 * handmade-looking jitter in sizes, angles and shades.
 */
export function createRng(seed) {
  let state = seed >>> 0;

  const rnd = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const jitter = (hex, amount = 0.025) => {
    const c = new THREE.Color(hex);
    c.offsetHSL(rr(-amount, amount) * 0.3, rr(-amount, amount) * 0.4, rr(-amount, amount));
    return c;
  };

  return { rnd, rr, pick, jitter };
}
