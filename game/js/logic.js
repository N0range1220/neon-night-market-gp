// Pure race rules for Neon Night Market GP: laps, positions, item odds,
// kart stats, cup points, medals, grades and clock formatting. No DOM in
// here, so the node test suite can load this file and check every rule.
(function (global) {
  'use strict';

  var TOTAL_LAPS = 3;
  var RACERS = 12;

  // The eight pickup items.
  var ITEMS = {
    chili:  { id: 'chili',  name: 'Chili Boost',   glyph: '🌶', blurb: '2.6s of fiery speed' },
    bubble: { id: 'bubble', name: 'Bubble Shield', glyph: '🫧', blurb: '7s of peel-proof bubble' },
    peel:   { id: 'peel',   name: 'Banana Peel',   glyph: '🍌', blurb: 'drop it behind you' },
    rocket: { id: 'rocket', name: 'Rocket Rush',   glyph: '🚀', blurb: '3.2s of huge speed' },
    magnet: { id: 'magnet', name: 'Coin Magnet',   glyph: '🧲', blurb: '8s: coins fly to you' },
    ink:    { id: 'ink',    name: 'Ink Splash',    glyph: '🦑', blurb: 'splats the kart ahead' },
    bolt:   { id: 'bolt',   name: 'Lantern Bolt',  glyph: '⚡', blurb: 'zaps everyone ahead' },
    star:   { id: 'star',   name: 'Lucky Star',    glyph: '⭐', blurb: '5s invincible + fast' }
  };
  var ITEM_IDS = Object.keys(ITEMS);

  // Item odds lean on race position: leaders draw defence and traps, the
  // back of the pack draws rockets, bolts and stars, so a race stays close.
  function itemWeights(position, racers) {
    var t = racers <= 1 ? 0 : (position - 1) / (racers - 1); // 0 leader .. 1 last
    return {
      chili:  0.16 + 0.20 * t,
      bubble: 0.30 - 0.20 * t,
      peel:   0.28 - 0.20 * t,
      rocket: 0.02 + 0.22 * t * t,
      magnet: 0.10 + 0.02 * t,
      ink:    0.10 - 0.02 * t,
      bolt:   0.01 + 0.10 * t * t,
      star:   0.03 + 0.08 * t
    };
  }

  function rollItem(rng, position, racers) {
    var w = itemWeights(position, racers || RACERS);
    var total = 0, i;
    for (i = 0; i < ITEM_IDS.length; i++) total += w[ITEM_IDS[i]];
    var r = rng.next() * total;
    for (i = 0; i < ITEM_IDS.length; i++) {
      r -= w[ITEM_IDS[i]];
      if (r <= 0) return ITEM_IDS[i];
    }
    return 'chili';
  }

  // Four selectable karts: top speed / acceleration / steering multipliers
  // that really feed the driving physics.
  var KARTS = [
    { id: 'lantern', name: 'Lantern', body: '#ff5ca8', helmet: '#ffffff', speed: 1.00, accel: 1.00, steer: 1.00, blurb: 'balanced all-rounder' },
    { id: 'comet',   name: 'Comet',   body: '#54c8ff', helmet: '#ffd166', speed: 1.07, accel: 0.88, steer: 0.92, blurb: 'fastest top speed' },
    { id: 'dumpling',name: 'Dumpling',body: '#ffd166', helmet: '#ff5ca8', speed: 0.96, accel: 1.18, steer: 1.05, blurb: 'quick off the line' },
    { id: 'bamboo',  name: 'Bamboo',  body: '#2ee6a8', helmet: '#ffffff', speed: 0.99, accel: 0.98, steer: 1.22, blurb: 'sharpest steering' }
  ];

  // Lantern Cup: four races, points by finishing position.
  var CUP_POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
  function cupPointsFor(position) {
    return CUP_POINTS[position - 1] || 0;
  }

  // Twelve medals, unlocked by real race events and kept between visits.
  var MEDALS = [
    { id: 'perfect-start', glyph: '⭐', name: 'Perfect Start' },
    { id: 'first-win',     glyph: '🏆', name: 'Night Champion' },
    { id: 'podium',        glyph: '🥉', name: 'Podium Finish' },
    { id: 'drift-master',  glyph: '💙', name: 'Drift Master' },
    { id: 'coin-rich',     glyph: '🪙', name: 'Coin Rich' },
    { id: 'combo-king',    glyph: '💨', name: 'Combo King' },
    { id: 'peel-sniper',   glyph: '🍌', name: 'Peel Sniper' },
    { id: 'slipstream',    glyph: '🌬', name: 'Slipstream Ace' },
    { id: 'item-user',     glyph: '🎁', name: 'Item Fanatic' },
    { id: 'clean-race',    glyph: '🧼', name: 'Clean Race' },
    { id: 'comeback',      glyph: '📈', name: 'Comeback Kid' },
    { id: 'cup-champion',  glyph: '👑', name: 'Lantern Cup Champion' }
  ];

  // stats: {perfectStart, position, superDrifts, coins, bestCombo,
  // peelHits, slipstreams, itemsUsed, spins, worstPosition, cupWon}
  function medalsEarned(stats) {
    var out = [];
    function add(id, cond) { if (cond) out.push(id); }
    add('perfect-start', !!stats.perfectStart);
    add('first-win', stats.position === 1);
    add('podium', stats.position <= 3);
    add('drift-master', stats.superDrifts >= 3);
    add('coin-rich', stats.coins >= 30);
    add('combo-king', stats.bestCombo >= 5);
    add('peel-sniper', stats.peelHits >= 2);
    add('slipstream', stats.slipstreams >= 3);
    add('item-user', stats.itemsUsed >= 6);
    add('clean-race', stats.spins === 0 && stats.position <= 6);
    add('comeback', stats.worstPosition >= 10 && stats.position <= 3);
    add('cup-champion', !!stats.cupWon);
    return out;
  }

  function lapFor(progress, trackLength, totalLaps) {
    var laps = totalLaps || TOTAL_LAPS;
    if (progress < 0) return 1;
    return Math.min(laps, Math.floor(progress / trackLength) + 1);
  }

  function isFinished(progress, trackLength, totalLaps) {
    return progress >= trackLength * (totalLaps || TOTAL_LAPS);
  }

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

  // End-of-race grade for a 12-kart field.
  function gradeFor(position, coins, spins) {
    var score = (13 - position) * 7 + Math.min(18, coins) - spins * 7;
    if (position === 1 && score >= 96) return 'S';
    if (score >= 78) return 'A';
    if (score >= 56) return 'B';
    if (score >= 36) return 'C';
    return 'D';
  }

  function startQuality(rev) {
    if (rev >= 0.62 && rev <= 0.86) return 'perfect';
    if (rev > 0.86) return 'wheelspin';
    return 'plain';
  }

  function driftTier(seconds) {
    if (seconds >= 1.6) return 2;
    if (seconds >= 0.7) return 1;
    return 0;
  }

  global.NM = global.NM || {};
  global.NM.logic = {
    TOTAL_LAPS: TOTAL_LAPS,
    RACERS: RACERS,
    ITEMS: ITEMS,
    ITEM_IDS: ITEM_IDS,
    itemWeights: itemWeights,
    rollItem: rollItem,
    KARTS: KARTS,
    CUP_POINTS: CUP_POINTS,
    cupPointsFor: cupPointsFor,
    MEDALS: MEDALS,
    medalsEarned: medalsEarned,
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
