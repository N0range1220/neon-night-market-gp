// The four Lantern Cup circuits: loops of road segments with curves and
// hills, dressed with lantern poles, food stalls, neon signs and arches.
// Each track has its own layout, palette, signage and minimap outline.
// Built once per race; item boxes and coin arcs sit at fixed spots the
// game clones into live state.
(function (global) {
  'use strict';

  var SEG = 200;
  var RUMBLE = 3;
  var ROAD_W = 2150;
  var LANES = 3;

  // road: [enter, hold, leave, curve, dy] pieces; the loop is closed
  // automatically back to the start height.
  var TRACKS = [
    {
      id: 'night-market', name: 'Night Market Circuit', short: '夜市大街',
      gantry: 'NEON NIGHT MARKET GP', arches: ['夜 市 大 街', '灯 笼 巷', '终 点 在 前'],
      signs: ['夜市', '拉面', '奶茶', '烤串', '灯笼', '糖葫芦', '饺子', '刨冰', '章鱼烧', '桂花糕'],
      hues: ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff', '#ff8a5c', '#c792ff'],
      colors: {
        light: { road: '#3a3566', ground: '#1d1440', rumble: '#ff5ca8', lane: '#7df9ff', edge: '#ffd166' },
        dark:  { road: '#342f5e', ground: '#190f38', rumble: '#f4f1ff', lane: null,      edge: '#ff5ca8' },
        start: { road: '#45407a', ground: '#1d1440', rumble: '#ffd166', lane: '#ffffff', edge: '#ffd166' }
      },
      road: [
        [18,18,18,0,0],[22,22,22,2,4],[14,14,14,0,2],[26,26,26,-3,8],
        [18,18,18,4,-4],[18,18,18,-4,-4],[16,34,16,1,0],[26,30,26,6,-8],
        [14,14,14,0,-2],[24,24,24,-4,6],[14,14,14,5,0],[14,14,14,-5,0],
        [18,22,18,2,-2]
      ],
      minimap: [[0.50,0.96],[0.76,0.90],[0.93,0.68],[0.79,0.47],[0.93,0.29],[0.74,0.10],[0.47,0.17],[0.31,0.05],[0.12,0.19],[0.23,0.42],[0.08,0.63],[0.25,0.83]]
    },
    {
      id: 'riverside', name: 'Riverside Lanterns', short: '河滨灯会',
      gantry: 'RIVERSIDE LANTERNS', arches: ['河 滨 灯 会', '水 上 花 市', '终 点 在 前'],
      signs: ['河灯', '渔火', '藕粉', '莲子', '画舫', '夜游', '冰粉', '凉虾', '豆花', '醪糟'],
      hues: ['#54c8ff', '#2ee6a8', '#ffd166', '#7df9ff', '#ff5ca8', '#a8ffcb'],
      colors: {
        light: { road: '#2e4a66', ground: '#0f2a3d', rumble: '#2ee6a8', lane: '#a8ffcb', edge: '#54c8ff' },
        dark:  { road: '#28425e', ground: '#0c2436', rumble: '#f4f1ff', lane: null,      edge: '#2ee6a8' },
        start: { road: '#38607f', ground: '#0f2a3d', rumble: '#ffd166', lane: '#ffffff', edge: '#ffd166' }
      },
      road: [
        [20,20,20,0,0],[30,30,30,3,3],[16,16,16,-2,0],[20,26,20,-5,6],
        [14,14,14,0,-3],[26,26,26,4,-6],[18,30,18,1,2],[22,22,22,-4,4],
        [16,16,16,5,0],[16,16,16,-5,0],[24,24,24,2,-4],[18,18,18,-2,-2]
      ],
      minimap: [[0.50,0.95],[0.82,0.88],[0.95,0.58],[0.80,0.38],[0.88,0.16],[0.60,0.06],[0.34,0.16],[0.14,0.08],[0.06,0.34],[0.20,0.58],[0.10,0.82],[0.28,0.90]]
    },
    {
      id: 'neon-alley', name: 'Neon Alley GP', short: '霓虹巷',
      gantry: 'NEON ALLEY GP', arches: ['霓 虹 巷', '电 玩 城', '终 点 在 前'],
      signs: ['电玩', '街机', '扭蛋', '手办', '唱片', '咖啡', '书店', '花店', '酒吧', '夜宵'],
      hues: ['#ff2e4d', '#c792ff', '#54c8ff', '#ff5ca8', '#ffd166', '#2ee6a8'],
      colors: {
        light: { road: '#402a5e', ground: '#22103d', rumble: '#c792ff', lane: '#ff5ca8', edge: '#54c8ff' },
        dark:  { road: '#382453', ground: '#1c0d33', rumble: '#f4f1ff', lane: null,      edge: '#c792ff' },
        start: { road: '#4d3573', ground: '#22103d', rumble: '#ffd166', lane: '#ffffff', edge: '#ffd166' }
      },
      road: [
        [14,14,14,0,0],[16,16,16,6,2],[12,12,12,-6,0],[16,16,16,6,-2],
        [12,12,12,-6,2],[20,20,20,3,6],[14,14,14,-7,-4],[18,24,18,0,0],
        [16,16,16,-5,4],[16,16,16,5,-4],[20,20,20,-3,-2],[16,20,16,2,0]
      ],
      minimap: [[0.50,0.96],[0.70,0.82],[0.62,0.62],[0.86,0.50],[0.78,0.28],[0.92,0.12],[0.58,0.05],[0.36,0.22],[0.12,0.14],[0.18,0.40],[0.08,0.66],[0.30,0.84]]
    },
    {
      id: 'ferris-plaza', name: 'Ferris Plaza Circuit', short: '摩天轮广场',
      gantry: 'FERRIS PLAZA CIRCUIT', arches: ['摩 天 轮 广 场', '旋 转 木 马', '终 点 在 前'],
      signs: ['摩天轮', '旋转木马', '棉花糖', '爆米花', '碰碰车', '气球', '冰淇淋', '热狗', '薯条', '果汁'],
      hues: ['#ffd166', '#ff8a5c', '#ff5ca8', '#2ee6a8', '#54c8ff', '#fff3b0'],
      colors: {
        light: { road: '#4a3a5e', ground: '#2a1a40', rumble: '#ffd166', lane: '#ff8a5c', edge: '#ff5ca8' },
        dark:  { road: '#423254', ground: '#241638', rumble: '#f4f1ff', lane: null,      edge: '#ffd166' },
        start: { road: '#584870', ground: '#2a1a40', rumble: '#ff5ca8', lane: '#ffffff', edge: '#ffffff' }
      },
      road: [
        [22,22,22,0,2],[28,28,28,-3,6],[18,18,18,2,0],[24,32,24,5,-6],
        [16,16,16,0,-2],[20,20,20,-6,4],[14,14,14,4,0],[14,14,14,-4,0],
        [26,26,26,3,-5],[18,26,18,-1,3],[20,24,20,2,-2]
      ],
      minimap: [[0.50,0.96],[0.84,0.86],[0.94,0.56],[0.74,0.40],[0.86,0.18],[0.56,0.04],[0.28,0.14],[0.08,0.30],[0.22,0.52],[0.10,0.76],[0.30,0.88]]
    }
  ];

  function easeIn(a, b, t) { return a + (b - a) * t * t; }
  function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
  function lastY(segments) { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

  function addSegment(segments, curve, y, colors) {
    var n = segments.length;
    segments.push({
      index: n,
      curve: curve,
      p1: { world: { x: 0, y: lastY(segments), z: n * SEG }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y, z: (n + 1) * SEG }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      color: Math.floor(n / RUMBLE) % 2 ? colors.dark : colors.light,
      fog: 0, clip: 0, looped: false
    });
  }

  function addRoad(segments, enter, hold, leave, curve, dy, colors) {
    var startY = lastY(segments);
    var endY = startY + (dy || 0) * SEG;
    var total = enter + hold + leave;
    var n;
    for (n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total), colors);
    for (n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total), colors);
    for (n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total), colors);
  }

  function addSprite(segments, segIndex, type, offset, data) {
    var seg = segments[((segIndex % segments.length) + segments.length) % segments.length];
    seg.sprites.push({ type: type, offset: offset, data: data || {} });
  }

  function buildTrack(trackIndex) {
    var def = TRACKS[((trackIndex || 0) % TRACKS.length + TRACKS.length) % TRACKS.length];
    var segments = [];
    def.road.forEach(function (piece) {
      addRoad(segments, piece[0], piece[1], piece[2], piece[3], piece[4], def.colors);
    });
    var dy = -lastY(segments) / SEG;
    addRoad(segments, 10, 10, 10, 0, dy, def.colors);
    segments[segments.length - 1].p2.world.y = 0; // exact loop closure

    var count = segments.length;
    var i, seg;
    for (i = 0; i < RUMBLE; i++) segments[i].color = def.colors.start;
    addSprite(segments, 30, 'gantry', 0, { text: def.gantry });
    addSprite(segments, Math.floor(count / 3), 'arch', 0, { text: def.arches[0] });
    addSprite(segments, Math.floor((2 * count) / 3), 'arch', 0, { text: def.arches[1] });
    addSprite(segments, count - 26, 'arch', 0, { text: def.arches[2] });

    var rng = global.NM.makeRng('scenery-' + def.id);
    for (i = 6; i < count; i += 2) {
      seg = segments[i];
      var side = i % 4 === 0 ? -1 : 1;
      if (i % 6 === 0) addSprite(segments, i, 'lantern', side * 1.35, { hue: def.hues[i % def.hues.length] });
      if (i % 14 === 4) addSprite(segments, i, 'stall', -side * 2.2, { hue: def.hues[(i / 2) % def.hues.length | 0], sign: def.signs[(i / 14 | 0) % def.signs.length] });
      if (i % 18 === 8) addSprite(segments, i, 'sign', side * 1.85, { text: def.signs[(i / 18 | 0) % def.signs.length], hue: def.hues[(i / 7 | 0) % def.hues.length] });
      if (i % 30 === 12) addSprite(segments, i, 'umbrella', -side * 1.85, { hue: def.hues[(i / 11 | 0) % def.hues.length] });
      if (rng.chance(0.16)) addSprite(segments, i + 1, 'lantern', -side * 1.35, { hue: def.hues[rng.int(0, 5)] });
    }

    var boxes = [];
    for (i = 0; i < 8; i++) {
      var at = Math.floor(((i + 0.55) / 8) * count);
      [-0.55, 0, 0.55].forEach(function (x) { boxes.push({ seg: at, x: x }); });
    }
    var coins = [];
    for (i = 0; i < 10; i++) {
      var base = Math.floor(((i + 0.3) / 10) * count);
      var bend = segments[base].curve;
      for (var k = 0; k < 6; k++) {
        coins.push({ seg: (base + k * 2) % count, x: Math.max(-0.7, Math.min(0.7, -bend * 0.14 + Math.sin(k / 5 * Math.PI) * 0.25)) });
      }
    }

    return {
      def: def,
      name: def.name,
      segments: segments,
      length: count * SEG,
      count: count,
      boxes: boxes,
      coins: coins,
      minimap: minimapPoints(def.minimap)
    };
  }

  function minimapPoints(ctrl) {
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
    TRACKS: TRACKS, buildTrack: buildTrack, findSegment: findSegment
  };
})(typeof window !== 'undefined' ? window : globalThis);
