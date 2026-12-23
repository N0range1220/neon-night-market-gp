// Seeded random numbers for Neon Night Market GP.
// One tiny generator (mulberry32) drives item rolls, AI wander and particle
// jitter, so a ?seed= in the URL reproduces a whole race exactly.
(function (global) {
  'use strict';

  function hashSeed(text) {
    var h = 2166136261 >>> 0;
    var s = String(text == null ? 'night-market' : text);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    var state = (typeof seed === 'number' ? seed >>> 0 : hashSeed(seed)) || 1;
    function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (lo, hi) { return lo + next() * (hi - lo); },
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (list) { return list[Math.floor(next() * list.length)]; },
      chance: function (p) { return next() < p; }
    };
  }

  global.NM = global.NM || {};
  global.NM.makeRng = makeRng;
  global.NM.hashSeed = hashSeed;
})(typeof window !== 'undefined' ? window : globalThis);
