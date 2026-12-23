// The Neon Night Market circuit: a loop of road segments with curves and
// hills, dressed with lantern poles, food stalls, neon signs and market
// arches. Built once, identical every race; item boxes and coin arcs sit at
// fixed spots the game clones into live state.
(function (global) {
  'use strict';

  var SEG = 200;            // world units per segment
  var RUMBLE = 3;           // segments per colour band
  var ROAD_W = 2150;        // half-width of the road in world units
  var LANES = 3;

  var COLORS = {
    light: { road: '#3a3566', ground: '#1d1440', rumble: '#ff5ca8', lane: '#7df9ff', edge: '#ffd166' },
    dark:  { road: '#342f5e', ground: '#190f38', rumble: '#f4f1ff', lane: null,      edge: '#ff5ca8' },
    start: { road: '#45407a', ground: '#1d1440', rumble: '#ffd166', lane: '#ffffff', edge: '#ffd166' }
  };

  var SIGNS = ['夜市', '拉面', '奶茶', '烤串', '灯笼', '糖葫芦', '饺子', '刨冰', '章鱼烧', '桂花糕'];
  var STALL_HUES = ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff', '#ff8a5c', '#c792ff'];

  function easeIn(a, b, t) { return a + (b - a) * t * t; }
  function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
  function lastY(segments) { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

  function addSegment(segments, curve, y) {
    var n = segments.length;
    segments.push({
      index: n,
      curve: curve,
      p1: { world: { x: 0, y: lastY(segments), z: n * SEG }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y, z: (n + 1) * SEG }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      color: Math.floor(n / RUMBLE) % 2 ? COLORS.dark : COLORS.light,
      fog: 0, clip: 0, looped: false
    });
  }

  function addRoad(segments, enter, hold, leave, curve, dy) {
    var startY = lastY(segments);
    var endY = startY + (dy || 0) * SEG;
    var total = enter + hold + leave;
    var n;
    for (n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
    for (n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }

  function addSprite(segments, segIndex, type, offset, data) {
    var seg = segments[((segIndex % segments.length) + segments.length) % segments.length];
    seg.sprites.push({ type: type, offset: offset, data: data || {} });
  }

  function buildTrack() {
    var segments = [];
    // The lap: start straight, lantern sweepers, the stall-lined market
    // mile, a hairpin around the ferris wheel, a chicane, home straight.
    addRoad(segments, 18, 18, 18, 0, 0);      // start / finish straight
    addRoad(segments, 22, 22, 22, 2, 4);      // gentle right, rising
    addRoad(segments, 14, 14, 14, 0, 2);      // short straight
    addRoad(segments, 26, 26, 26, -3, 8);     // left sweeper up the hill
    addRoad(segments, 18, 18, 18, 4, -4);     // S-curve right
    addRoad(segments, 18, 18, 18, -4, -4);    // S-curve left
    addRoad(segments, 16, 34, 16, 1, 0);      // market mile, stalls both sides
    addRoad(segments, 26, 30, 26, 6, -8);     // ferris-wheel hairpin, dropping
    addRoad(segments, 14, 14, 14, 0, -2);     // breather straight
    addRoad(segments, 24, 24, 24, -4, 6);     // left climb
    addRoad(segments, 14, 14, 14, 5, 0);      // chicane right
    addRoad(segments, 14, 14, 14, -5, 0);     // chicane left
    addRoad(segments, 18, 22, 18, 2, -2);     // final bend onto the straight
    // close the loop back to the start height
    var dy = -lastY(segments) / SEG;
    addRoad(segments, 10, 10, 10, 0, dy);

    var count = segments.length;
    var i, seg;
    // start/finish band + gantry
    for (i = 0; i < RUMBLE; i++) segments[i].color = COLORS.start;
    addSprite(segments, 30, 'gantry', 0, { text: 'NEON NIGHT MARKET GP' });
    // checkpoint arches at a third and two thirds round
    addSprite(segments, Math.floor(count / 3), 'arch', 0, { text: '夜 市 大 街' });
    addSprite(segments, Math.floor((2 * count) / 3), 'arch', 0, { text: '灯 笼 巷' });
    addSprite(segments, count - 26, 'arch', 0, { text: '终 点 在 前' });

    // roadside dressing, deterministic so every race looks the same
    var rng = global.NM.makeRng('night-market-scenery');
    for (i = 6; i < count; i += 2) {
      seg = segments[i];
      var side = i % 4 === 0 ? -1 : 1;
      if (i % 6 === 0) addSprite(segments, i, 'lantern', side * 1.35, { hue: STALL_HUES[i % STALL_HUES.length] });
      if (i % 14 === 4) addSprite(segments, i, 'stall', -side * 2.2, { hue: STALL_HUES[(i / 2) % STALL_HUES.length | 0], sign: SIGNS[(i / 14 | 0) % SIGNS.length] });
      if (i % 18 === 8) addSprite(segments, i, 'sign', side * 1.85, { text: SIGNS[(i / 18 | 0) % SIGNS.length], hue: STALL_HUES[(i / 7 | 0) % STALL_HUES.length] });
      if (i % 30 === 12) addSprite(segments, i, 'umbrella', -side * 1.85, { hue: STALL_HUES[(i / 11 | 0) % STALL_HUES.length] });
      if (rng.chance(0.16)) addSprite(segments, i + 1, 'lantern', -side * 1.35, { hue: STALL_HUES[rng.int(0, 5)] });
    }

    // item-box rows: three floating boxes across the road, eight rows a lap
    var boxes = [];
    for (i = 0; i < 8; i++) {
      var at = Math.floor(((i + 0.55) / 8) * count);
      [-0.55, 0, 0.55].forEach(function (x) { boxes.push({ seg: at, x: x }); });
    }
    // coin arcs on the racing line through the bends
    var coins = [];
    for (i = 0; i < 10; i++) {
      var base = Math.floor(((i + 0.3) / 10) * count);
      var bend = segments[base].curve;
      for (var k = 0; k < 6; k++) {
        coins.push({ seg: (base + k * 2) % count, x: Math.max(-0.7, Math.min(0.7, -bend * 0.14 + Math.sin(k / 5 * Math.PI) * 0.25)) });
      }
    }

    return {
      segments: segments,
      length: count * SEG,
      count: count,
      boxes: boxes,
      coins: coins,
      minimap: minimapPoints(segments)
    };
  }

  // Schematic circuit outline for the minimap: a closed spline through
  // control points shaped like the lap (start straight at the bottom,
  // hairpin top right, chicane down the left). Dots ride it by progress.
  function minimapPoints() {
    var ctrl = [
      [0.50, 0.96], [0.76, 0.90], [0.93, 0.68], [0.79, 0.47],
      [0.93, 0.29], [0.74, 0.10], [0.47, 0.17], [0.31, 0.05],
      [0.12, 0.19], [0.23, 0.42], [0.08, 0.63], [0.25, 0.83]
    ];
    var pts = [], n = ctrl.length, per = 24;
    for (var i = 0; i < n; i++) {
      var p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
      for (var k = 0; k < per; k++) {
        var t = k / per, t2 = t * t, t3 = t2 * t;
        pts.push({
          x: 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          y: 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        });
      }
    }
    return pts;
  }

  function findSegment(segments, z) {
    var n = segments.length;
    var idx = Math.floor(z / SEG) % n;
    return segments[(idx + n) % n];
  }

  global.NM = global.NM || {};
  global.NM.track = {
    SEG: SEG, RUMBLE: RUMBLE, ROAD_W: ROAD_W, LANES: LANES,
    COLORS: COLORS, buildTrack: buildTrack, findSegment: findSegment
  };
})(typeof window !== 'undefined' ? window : globalThis);
