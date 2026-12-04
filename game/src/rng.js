/* rng.js — deterministic seeded random numbers for the star chart.
   One fixed seed per run so the chart is the same every flight. */
(function () {
  'use strict';

  /** mulberry32: a small fast seeded PRNG. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Roll a number in [min, max). */
  function range(rng, min, max) { return min + rng() * (max - min); }

  /** Pick one entry from an array. */
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  /** Integer roll in [min, max]. */
  function int(rng, min, max) { return Math.floor(range(rng, min, max + 1)); }

  window.HeliosRng = { mulberry32: mulberry32, range: range, pick: pick, int: int };
})();
