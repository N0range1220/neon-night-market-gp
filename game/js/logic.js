// Pure race rules for Neon Night Market GP: laps, positions, item odds,
// grades and clock formatting. No DOM in here, so the node test suite can
// load this file and check every rule directly.
(function (global) {
  'use strict';

  var TOTAL_LAPS = 3;
  var RACERS = 8;

  // The three pickup items. Chili = boost, bubble = shield, peel = trap.
  var ITEMS = {
    chili:  { id: 'chili',  name: 'Chili Boost',   glyph: '🌶', blurb: '2.6s of fiery speed' },
    bubble: { id: 'bubble', name: 'Bubble Shield', glyph: '🫧', blurb: '7s of peel-proof bubble' },
    peel:   { id: 'peel',   name: 'Banana Peel',   glyph: '🍌', blurb: 'drop it behind you' }
  };

  // Item odds lean on race position: leaders mostly draw defence, the back
  // of the pack draws boosts, so a race stays close to the last corner.
  function itemWeights(position, racers) {
    var t = racers <= 1 ? 0 : (position - 1) / (racers - 1); // 0 leader .. 1 last
    return {
      chili: 0.18 + 0.52 * t,
      bubble: 0.44 - 0.24 * t,
      peel: 0.38 - 0.28 * t
    };
  }

  function rollItem(rng, position, racers) {
    var w = itemWeights(position, racers || RACERS);
    var total = w.chili + w.bubble + w.peel;
    var r = rng.next() * total;
    if (r < w.chili) return 'chili';
    if (r < w.chili + w.bubble) return 'bubble';
    return 'peel';
  }

  // Progress is measured in world units from the start line; a racer's lap
  // and finish both fall out of it.
  function lapFor(progress, trackLength, totalLaps) {
    var laps = totalLaps || TOTAL_LAPS;
    if (progress < 0) return 1;
    return Math.min(laps, Math.floor(progress / trackLength) + 1);
  }

  function isFinished(progress, trackLength, totalLaps) {
    return progress >= trackLength * (totalLaps || TOTAL_LAPS);
  }

  // Rank every racer by progress (finished racers by finish time first).
  // Returns a new array, best first; each entry keeps its racer reference.
  function standings(racers) {
    return racers.slice().sort(function (a, b) {
      var af = a.finishTime != null, bf = b.finishTime != null;
      if (af && bf) return a.finishTime - b.finishTime;
      if (af) return -1;
      if (bf) return 1;
      return b.progress - a.progress;
    });
  }

  function positionOf(racers, me) {
    var table = standings(racers);
    for (var i = 0; i < table.length; i++) if (table[i] === me) return i + 1;
    return table.length;
  }

  function ordinal(n) {
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function formatTime(seconds) {
    if (seconds == null || !isFinite(seconds)) return '--:--.--';
    var m = Math.floor(seconds / 60);
    var s = seconds - m * 60;
    var whole = Math.floor(s);
    var cents = Math.floor((s - whole) * 100);
    return m + ':' + (whole < 10 ? '0' : '') + whole + '.' + (cents < 10 ? '0' : '') + cents;
  }

  // End-of-race grade: position first, then coins and clean driving polish it.
  function gradeFor(position, coins, spins) {
    var score = (9 - position) * 10 + Math.min(18, coins) - spins * 7;
    if (position === 1 && score >= 92) return 'S';
    if (score >= 78) return 'A';
    if (score >= 58) return 'B';
    if (score >= 38) return 'C';
    return 'D';
  }

  // Perfect-start window on the rev meter (0..1): inside it at GO = boost,
  // above it = wheelspin, below it = a plain start.
  function startQuality(rev) {
    if (rev >= 0.62 && rev <= 0.86) return 'perfect';
    if (rev > 0.86) return 'wheelspin';
    return 'plain';
  }

  // Drift charge: seconds of held drift -> boost tier on release.
  function driftTier(seconds) {
    if (seconds >= 1.6) return 2; // super boost, blue flames
    if (seconds >= 0.7) return 1; // mini boost, orange flames
    return 0;
  }

  global.NM = global.NM || {};
  global.NM.logic = {
    TOTAL_LAPS: TOTAL_LAPS,
    RACERS: RACERS,
    ITEMS: ITEMS,
    itemWeights: itemWeights,
    rollItem: rollItem,
    lapFor: lapFor,
    isFinished: isFinished,
    standings: standings,
    positionOf: positionOf,
    ordinal: ordinal,
    formatTime: formatTime,
    gradeFor: gradeFor,
    startQuality: startQuality,
    driftTier: driftTier
  };
})(typeof window !== 'undefined' ? window : globalThis);
