// Rendering for Neon Night Market GP: a pseudo-3D road projected segment by
// segment under a neon skyline, plus the full race HUD (lap, position,
// standings, minimap, speedometer, item slot), title screen and results
// podium. Everything is canvas paths; the only state it reads is G.
(function (global) {
  'use strict';

  var W = 1280, H = 800;
  var DRAW = 150;                 // segments drawn ahead
  var CAMERA_HEIGHT = 1180;
  var FOG_DENSITY = 4.6;
  var FOG_COLOR = '42,20,80';
  var SPRITE_W = { lantern: 700, stall: 2050, sign: 690, umbrella: 1120, box: 600, coin: 430, peel: 540, kart: 640 };
  var FONT = '"Segoe UI", system-ui, sans-serif';

  var stars = [];
  (function () {
    var rng = global.NM.makeRng('night-market-stars');
    for (var i = 0; i < 170; i++) stars.push({ x: rng.next() * W, y: rng.next() * 360, r: rng.range(0.6, 2.1), tw: rng.range(0, 6.28) });
  })();
  var buildingsFar = skyline('far', 46, 64, 148);
  var buildingsNear = skyline('near', 34, 40, 104);
  function skyline(seed, count, minH, maxH) {
    var rng = global.NM.makeRng('skyline-' + seed);
    var list = [], x = 0;
    for (var i = 0; i < count; i++) {
      var w = rng.range(46, 110), h = rng.range(minH, maxH);
      var windows = [];
      for (var k = 0; k < 14; k++) windows.push({ x: rng.next(), y: rng.next(), on: rng.chance(0.62), warm: rng.chance(0.7) });
      list.push({ x: x, w: w, h: h, windows: windows, sign: rng.chance(0.3) ? rng.pick(['#ff5ca8', '#2ee6a8', '#54c8ff', '#ffd166']) : null });
      x += w + rng.range(2, 14);
    }
    return { list: list, width: x };
  }

  function project(p, cameraX, cameraY, cameraZ, cameraDepth) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = cameraDepth / Math.max(1, p.camera.z);
    p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * global.NM.track.ROAD_W * W / 2);
  }

  function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  function drawSky(ctx, G) {
    var horizon = H / 2 + 6;
    var g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, '#12083a'); g.addColorStop(0.45, '#2b1454');
    g.addColorStop(0.78, '#5e1f63'); g.addColorStop(1, '#a83a6e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, horizon);
    // stars
    stars.forEach(function (s) {
      var a = 0.35 + 0.6 * Math.abs(Math.sin(G.time * 0.8 + s.tw));
      ctx.fillStyle = 'rgba(255,246,220,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    // moon with halo
    var mx = 1090 - (G.skyOffset * 0.12 % 1400), my = 96;
    if (mx < -120) mx += 1400;
    var halo = ctx.createRadialGradient(mx, my, 20, mx, my, 130);
    halo.addColorStop(0, 'rgba(255,238,190,0.5)'); halo.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(mx, my, 130, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffefc4';
    ctx.beginPath(); ctx.arc(mx, my, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(230,205,150,0.7)';
    [[-14, -8, 9], [12, 14, 7], [16, -18, 5]].forEach(function (c) {
      ctx.beginPath(); ctx.arc(mx + c[0], my + c[1], c[2], 0, Math.PI * 2); ctx.fill();
    });
    drawFerris(ctx, G, horizon);
    drawSkylineLayer(ctx, buildingsFar, G.skyOffset * 0.35, horizon, '#24104d', 0.75);
    drawSkylineLayer(ctx, buildingsNear, G.skyOffset * 0.8, horizon, '#170a38', 1);
    // ground base under the road
    ctx.fillStyle = '#1d1440';
    ctx.fillRect(0, horizon, W, H - horizon);
  }

  function drawFerris(ctx, G, horizon) {
    var cx = 862 - (G.skyOffset * 0.22 % 1600);
    if (cx < -260) cx += 1600;
    var cy = horizon - 104, r = 98;
    ctx.save();
    ctx.strokeStyle = 'rgba(84,200,255,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,92,168,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.stroke();
    var rot = G.time * 0.12;
    var hues = ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff'];
    for (var i = 0; i < 10; i++) {
      var a = rot + i * Math.PI / 5;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.strokeStyle = 'rgba(160,170,255,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = hues[i % 4];
      ctx.beginPath(); ctx.arc(x, y + 8, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,220,0.95)';
      ctx.beginPath(); ctx.arc(x, y + 6, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#24104d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 52, horizon); ctx.lineTo(cx, cy); ctx.lineTo(cx + 52, horizon); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawSkylineLayer(ctx, layer, offset, horizon, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var start = -((offset % layer.width) + layer.width) % layer.width;
    for (var rep = 0; rep < 2; rep++) {
      var baseX = start + rep * layer.width;
      if (baseX > W) break;
      layer.list.forEach(function (b) {
        var x = baseX + b.x;
        if (x + b.w < 0 || x > W) return;
        ctx.fillStyle = color;
        ctx.fillRect(x, horizon - b.h, b.w, b.h);
        b.windows.forEach(function (win) {
          if (!win.on) return;
          ctx.fillStyle = win.warm ? 'rgba(255,205,110,0.9)' : 'rgba(150,230,255,0.85)';
          ctx.fillRect(x + 5 + win.x * (b.w - 14), horizon - b.h + 8 + win.y * (b.h - 20), 5, 7);
        });
        if (b.sign) {
          ctx.shadowColor = b.sign; ctx.shadowBlur = 12;
          ctx.fillStyle = b.sign;
          ctx.fillRect(x + b.w * 0.32, horizon - b.h + 12, b.w * 0.36, 7);
          ctx.shadowBlur = 0;
        }
      });
    }
    ctx.restore();
  }

  function renderSegment(ctx, x1, y1, w1, x2, y2, w2, color) {
    var r1 = w1 / 7.5, r2 = w2 / 7.5;
    var l1 = w1 / 46, l2 = w2 / 46;
    ctx.fillStyle = color.ground;
    ctx.fillRect(0, y2, W, y1 - y2);
    polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color.rumble);
    polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, color.rumble);
    polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, color.road);
    // glowing road edges
    polygon(ctx, x1 - w1, y1, x1 - w1 + l1 * 2.2, y1, x2 - w2 + l2 * 2.2, y2, x2 - w2, y2, color.edge);
    polygon(ctx, x1 + w1 - l1 * 2.2, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 - l2 * 2.2, y2, color.edge);
    if (color.lane) {
      var laneW1 = w1 * 2 / global.NM.track.LANES, laneW2 = w2 * 2 / global.NM.track.LANES;
      var lx1 = x1 - w1 + laneW1, lx2 = x2 - w2 + laneW2;
      for (var i = 1; i < global.NM.track.LANES; i++) {
        polygon(ctx, lx1 - l1 / 2, y1, lx1 + l1 / 2, y1, lx2 + l2 / 2, y2, lx2 - l2 / 2, y2, color.lane);
        lx1 += laneW1; lx2 += laneW2;
      }
    }
  }

  function drawRoad(ctx, G) {
    var T = global.NM.track, S = global.NM.sprites;
    var segments = G.track.segments, count = segments.length;
    var cameraDepth = G.cameraDepth;
    var playerZ = CAMERA_HEIGHT * cameraDepth;
    var position = G.cameraZ;
    var base = T.findSegment(segments, position);
    var basePercent = (position % T.SEG) / T.SEG;
    var playerSeg = T.findSegment(segments, position + playerZ);
    var playerPercent = ((position + playerZ) % T.SEG) / T.SEG;
    var playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPercent;
    var maxy = H;
    var x = 0, dx = -(base.curve * basePercent);
    var n, seg;
    for (n = 0; n < DRAW; n++) {
      seg = segments[(base.index + n) % count];
      seg.looped = seg.index < base.index;
      seg.fog = 1 - Math.exp(-FOG_DENSITY * Math.pow(n / DRAW, 2) * 2.2);
      seg.clip = maxy;
      var camZ = position - (seg.looped ? G.track.length : 0);
      project(seg.p1, G.playerX * T.ROAD_W - x, CAMERA_HEIGHT + playerY, camZ, cameraDepth);
      project(seg.p2, G.playerX * T.ROAD_W - x - dx, CAMERA_HEIGHT + playerY, camZ, cameraDepth);
      x += dx; dx += seg.curve;
      if (seg.p1.camera.z <= cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
      renderSegment(ctx, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.w,
        seg.p2.screen.x, seg.p2.screen.y, seg.p2.screen.w, seg.color);
      maxy = seg.p1.screen.y;
    }
    // sprites and karts, far to near, clipped by the hill crest
    for (n = DRAW - 1; n >= 0; n--) {
      seg = segments[(base.index + n) % count];
      var scale = seg.p1.screen.scale;
      if (!scale || seg.p1.camera.z <= 0) continue;
      var destY = seg.p1.screen.y;
      var clipH = seg.clip;
      var i, sp, destX, destW;
      for (i = 0; i < seg.sprites.length; i++) {
        sp = seg.sprites[i];
        if (sp.type === 'arch' || sp.type === 'gantry') {
          if (seg.p1.screen.w > 14) {
            clipDraw(ctx, clipH, function () {
              S.drawArch(ctx, seg.p1.screen.x, destY, seg.p1.screen.w, sp.data.text, sp.type === 'gantry', G.time);
            });
          }
          continue;
        }
        destW = SPRITE_W[sp.type] * scale * W / 2;
        if (destW < 3) continue;
        destX = seg.p1.screen.x + scale * sp.offset * T.ROAD_W * W / 2;
        (function (sp2, dx2, dw2) {
          clipDraw(ctx, clipH, function () {
            if (sp2.type === 'lantern') S.drawLanternPole(ctx, dx2, destY, dw2, sp2.data.hue, G.time);
            else if (sp2.type === 'stall') S.drawStall(ctx, dx2, destY, dw2, sp2.data.hue, sp2.data.sign);
            else if (sp2.type === 'sign') S.drawSign(ctx, dx2, destY, dw2, sp2.data.text, sp2.data.hue);
            else if (sp2.type === 'umbrella') S.drawUmbrella(ctx, dx2, destY, dw2, sp2.data.hue, G.time);
          });
        })(sp, destX, destW);
      }
      // live pickups sitting on this segment
      drawPickups(ctx, G, seg, scale, destY, clipH);
      // rival karts
      for (i = 0; i < seg.cars.length; i++) {
        var car = seg.cars[i];
        destW = SPRITE_W.kart * scale * W / 2;
        if (destW < 6) continue;
        destX = seg.p1.screen.x + scale * car.x * T.ROAD_W * W / 2;
        (function (car2, dx2, dw2) {
          clipDraw(ctx, clipH, function () {
            S.drawKart(ctx, dx2, destY, dw2, car2.racer.color, {
              tilt: car2.tilt, brake: car2.brake, boost: car2.boostTier,
              shield: car2.shield, spin: car2.spinAngle, number: car2.racer.number,
              helmet: car2.racer.helmet, time: G.time
            });
            if (dw2 > 52 && G.state !== 'title') nameTag(ctx, dx2, destY - dw2 * 0.86, car2.racer.name, car2.racer.color);
          });
        })(car, destX, destW);
      }
      if (seg.fog > 0.03 && seg.p1.screen.y > seg.p2.screen.y) {
        ctx.fillStyle = 'rgba(' + FOG_COLOR + ',' + (seg.fog * 0.82).toFixed(3) + ')';
        ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y + 1);
      }
    }
  }

  function clipDraw(ctx, clipY, fn) {
    if (clipY >= H) { fn(); return; }
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();
    fn();
    ctx.restore();
  }

  function drawPickups(ctx, G, seg, scale, destY, clipH) {
    var S = global.NM.sprites, T = global.NM.track;
    (G.boxesBySeg[seg.index] || []).forEach(function (box) {
      if (!box.active) return;
      var w = SPRITE_W.box * scale * W / 2;
      if (w < 4) return;
      var x = seg.p1.screen.x + scale * box.x * T.ROAD_W * W / 2;
      clipDraw(ctx, clipH, function () { S.drawItemBox(ctx, x, destY - w * 0.74, w, G.time); });
    });
    (G.coinsBySeg[seg.index] || []).forEach(function (coin) {
      if (coin.taken) return;
      var w = SPRITE_W.coin * scale * W / 2;
      if (w < 3) return;
      var x = seg.p1.screen.x + scale * coin.x * T.ROAD_W * W / 2;
      clipDraw(ctx, clipH, function () { S.drawCoin(ctx, x, destY, w, G.time); });
    });
    (G.peelsBySeg[seg.index] || []).forEach(function (peel) {
      var w = SPRITE_W.peel * scale * W / 2;
      if (w < 3) return;
      var x = seg.p1.screen.x + scale * peel.x * T.ROAD_W * W / 2;
      clipDraw(ctx, clipH, function () { S.drawPeel(ctx, x, destY, w); });
    });
  }

  function nameTag(ctx, x, y, name, color) {
    ctx.save();
    ctx.font = '700 15px ' + FONT;
    var w = ctx.measureText(name).width + 18;
    ctx.fillStyle = 'rgba(16,8,42,0.78)';
    global.NM.sprites.rr(ctx, x - w / 2, y - 24, w, 22, 11); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x - w / 2 + 11, y - 13, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6ea'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(name, x - w / 2 + 20, y - 12);
    ctx.restore();
  }

  function panel(ctx, x, y, w, h, border) {
    ctx.fillStyle = 'rgba(18,9,46,0.78)';
    global.NM.sprites.rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = border || 'rgba(255,92,168,0.55)';
    ctx.lineWidth = 2; ctx.stroke();
  }

  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawHud(ctx, G) {
    var L = global.NM.logic, p = G.player;
    // lap + position, top left
    panel(ctx, 18, 16, 232, 96);
    text(ctx, 'LAP', 38, 44, 20, '#7df9ff');
    text(ctx, G.lap + '/' + L.TOTAL_LAPS, 92, 46, 44, '#ffffff');
    text(ctx, L.ordinal(G.position), 38, 88, 34, '#ffd166');
    text(ctx, 'of ' + G.racers.length, 118, 90, 19, '#cfd6ff', 'left', 600);
    // standings ticker under it
    panel(ctx, 18, 122, 232, G.standings.length * 21 + 14, 'rgba(125,249,255,0.4)');
    G.standings.forEach(function (r, i) {
      var y = 122 + 17 + i * 21;
      if (r === p) {
        ctx.fillStyle = 'rgba(255,209,102,0.20)';
        global.NM.sprites.rr(ctx, 26, y - 10, 216, 20, 8); ctx.fill();
      }
      text(ctx, String(i + 1), 40, y, 16, '#cfd6ff', 'center', 700);
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(62, y, 7, 0, Math.PI * 2); ctx.fill();
      text(ctx, r.name, 78, y, 16, r === p ? '#ffd166' : '#fff6ea', 'left', r === p ? 900 : 600);
      var gap = (r === p || G.state === 'countdown') ? '' : gapText(G, r);
      if (gap) text(ctx, gap, 240, y, 14, '#9fb4ff', 'right', 600);
    });
    // race clock, top centre
    panel(ctx, W / 2 - 150, 16, 300, 74, 'rgba(255,209,102,0.5)');
    text(ctx, 'TIME  ' + L.formatTime(G.raceTime), W / 2, 40, 27, '#ffffff', 'center');
    text(ctx, 'LAP ' + L.formatTime(G.lapTime) + '   BEST ' + L.formatTime(G.bestLap), W / 2, 70, 17, '#7df9ff', 'center', 700);
    if (G.mode === 'cup') text(ctx, '🏮 LANTERN CUP · RACE ' + (G.cupRace + 1) + '/4', W / 2, 108, 17, '#ffd166', 'center', 900);
    drawMinimap(ctx, G);
    drawSpeedo(ctx, G);
    drawItemSlot(ctx, G);
    // banner + toast
    if (G.banner && G.time < G.banner.until) {
      var age = G.time - (G.banner.born || 0);
      var pop = age < 0.3 ? 1 + 0.16 * (1 - age / 0.3) : 1;
      ctx.save();
      ctx.translate(W / 2, 196); ctx.scale(pop, pop);
      ctx.shadowColor = 'rgba(255,92,168,0.8)'; ctx.shadowBlur = 26;
      text(ctx, G.banner.text, 0, 0, 64, '#ffffff', 'center', 900);
      ctx.shadowBlur = 0;
      if (G.banner.sub) text(ctx, G.banner.sub, 0, 48, 24, '#ffd166', 'center', 700);
      ctx.restore();
    }
    if (G.toast && G.time < G.toast.until) {
      panel(ctx, W / 2 - 190, H - 282, 380, 46, 'rgba(46,230,168,0.6)');
      text(ctx, G.toast.text, W / 2, H - 258, 23, '#eafff5', 'center', 800);
    }
    if (G.combo >= 2) {
      text(ctx, 'COMBO ×' + G.combo, W / 2, H - 312, 30, '#ffd166', 'center', 900);
    }
  }

  function gapText(G, r) {
    var d = (r.progress - G.player.progress) / 1000;
    return (d >= 0 ? '+' : '') + d.toFixed(1);
  }

  function drawMinimap(ctx, G) {
    var x = W - 222, y = 16, w = 204, h = 168;
    panel(ctx, x, y, w, h, 'rgba(125,249,255,0.45)');
    text(ctx, (G.track.name || 'NIGHT MARKET CIRCUIT').toUpperCase(), x + w / 2, y + 20, 13, '#7df9ff', 'center', 800);
    var pts = G.track.minimap;
    var mx = x + 18, my = y + 36, mw = w - 36, mh = h - 52;
    ctx.strokeStyle = 'rgba(207,214,255,0.9)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(function (pt, i) {
      var px = mx + pt.x * mw, py = my + pt.y * mh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,92,168,0.85)'; ctx.lineWidth = 2;
    ctx.stroke();
    // start marker
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx + pts[0].x * mw - 4, my + pts[0].y * mh - 4, 8, 8);
    G.racers.forEach(function (r) {
      var frac = ((r.progress % G.track.length) + G.track.length) % G.track.length / G.track.length;
      var pt = pts[Math.floor(frac * (pts.length - 1))];
      var px = mx + pt.x * mw, py = my + pt.y * mh;
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(px, py, r === G.player ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      if (r === G.player) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
    });
  }

  function drawSpeedo(ctx, G) {
    var cx = W - 118, cy = H - 104, r = 82;
    panel(ctx, cx - 102, cy - 96, 204, 178, 'rgba(255,92,168,0.45)');
    var kmh = Math.round(Math.abs(G.player.speed) / G.maxSpeed * 148);
    var frac = Math.min(1.18, Math.abs(G.player.speed) / G.maxSpeed);
    ctx.strokeStyle = 'rgba(207,214,255,0.25)'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r - 14, Math.PI * 0.78, Math.PI * 2.22); ctx.stroke();
    var grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
    grad.addColorStop(0, '#2ee6a8'); grad.addColorStop(0.6, '#ffd166'); grad.addColorStop(1, '#ff5ca8');
    ctx.strokeStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, r - 14, Math.PI * 0.78, Math.PI * (0.78 + 1.44 * Math.min(1, frac))); ctx.stroke();
    text(ctx, String(kmh), cx, cy - 8, 52, '#ffffff', 'center', 900);
    text(ctx, 'km/h', cx, cy + 30, 18, '#7df9ff', 'center', 700);
    if (G.player.boostTime > 0) text(ctx, 'BOOST!', cx, cy + 56, 20, '#ff9f1c', 'center', 900);
    else if (G.player.drifting) text(ctx, 'DRIFT ' + G.player.driftTime.toFixed(1) + 's', cx, cy + 56, 19, '#54c8ff', 'center', 900);
  }

  function drawItemSlot(ctx, G) {
    var x = 18, y = H - 150;
    panel(ctx, x, y, 196, 132, 'rgba(46,230,168,0.5)');
    text(ctx, 'ITEM  [Space]', x + 98, y + 22, 16, '#2ee6a8', 'center', 800);
    var item = G.player.item ? global.NM.logic.ITEMS[G.player.item] : null;
    ctx.fillStyle = item ? 'rgba(255,209,102,0.22)' : 'rgba(255,255,255,0.06)';
    global.NM.sprites.rr(ctx, x + 58, y + 36, 80, 64, 14); ctx.fill();
    ctx.strokeStyle = item ? '#ffd166' : 'rgba(207,214,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    if (item) {
      text(ctx, item.glyph, x + 98, y + 66, 42, '#ffffff', 'center');
      text(ctx, item.name, x + 98, y + 116, 17, '#ffd166', 'center', 800);
    } else {
      text(ctx, '?', x + 98, y + 68, 38, 'rgba(207,214,255,0.5)', 'center', 900);
      text(ctx, 'grab a ? box', x + 98, y + 116, 16, '#9fb4ff', 'center', 600);
    }
    // coins + shield status beside the slot
    text(ctx, '★ ' + G.coins, x + 262, y + 40, 30, '#ffd166', 'left', 900);
    text(ctx, 'coins', x + 262, y + 66, 16, '#cfd6ff', 'left', 600);
    if (G.player.shieldTime > 0) text(ctx, '🫧 shield ' + G.player.shieldTime.toFixed(0) + 's', x + 262, y + 98, 19, '#7df9ff', 'left', 800);
    else if (G.player.starTime > 0) text(ctx, '⭐ star ' + G.player.starTime.toFixed(0) + 's', x + 262, y + 98, 19, '#ffd166', 'left', 800);
    else if (G.player.magnetTime > 0) text(ctx, '🧲 magnet ' + G.player.magnetTime.toFixed(0) + 's', x + 262, y + 98, 19, '#ff8a5c', 'left', 800);
    if (G.player.heat > 0.03) {
      text(ctx, 'HEAT', x + 262, y + 122, 13, '#ff9f1c', 'left', 900);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      global.NM.sprites.rr(ctx, x + 308, y + 116, 110, 11, 6); ctx.fill();
      ctx.fillStyle = G.player.heat >= 0.85 ? '#ff2e4d' : '#ff9f1c';
      global.NM.sprites.rr(ctx, x + 308, y + 116, Math.max(8, 110 * G.player.heat), 11, 6); ctx.fill();
    }
    if (G.slipTimer > 0.15) text(ctx, '🌬 SLIPSTREAM…', W / 2, H - 348, 24, '#7df9ff', 'center', 900);
  }

  function drawParticles(ctx, G) {
    G.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (G.player.boostTime > 0 && G.state === 'race') {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (var i = 0; i < 14; i++) {
        var a = (i / 14) * Math.PI * 2 + G.time * 0.7;
        var r1 = 330 + (i % 3) * 60, r2 = r1 + 90;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
        ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * 0.62);
        ctx.stroke();
      }
    }
  }

  function drawPlayerKart(ctx, G) {
    var p = G.player;
    var bounce = Math.sin(G.time * 31) * (Math.abs(p.speed) / G.maxSpeed) * 3.2;
    var offroadShake = p.offroad && Math.abs(p.speed) > 800 ? Math.sin(G.time * 47) * 4 : 0;
    var w = 322;
    global.NM.sprites.drawKart(ctx, W / 2 + p.steerVisual * 26, H - 14 + bounce + offroadShake, w, p.color, {
      tilt: p.steerVisual * 0.055 + (p.drifting ? p.driftDir * 0.16 : 0),
      brake: G.keys.down, boost: p.boostTime > 0 ? p.boostTier : 0,
      shield: p.shieldTime > 0, spin: p.spinAngle, number: p.number,
      helmet: p.helmet, time: G.time
    });
    // drift charge bar under the kart
    if (p.drifting || p.driftTime > 0) {
      var bw = 240, frac = Math.min(1, p.driftTime / 1.6);
      ctx.fillStyle = 'rgba(16,8,42,0.75)';
      global.NM.sprites.rr(ctx, W / 2 - bw / 2, H - 40, bw, 16, 8); ctx.fill();
      ctx.fillStyle = frac >= 1 ? '#38b6ff' : frac >= 0.44 ? '#ff9f1c' : '#ffd166';
      if (frac > 0) { global.NM.sprites.rr(ctx, W / 2 - bw / 2 + 2, H - 38, (bw - 4) * frac, 12, 6); ctx.fill(); }
      text(ctx, 'DRIFT BOOST', W / 2, H - 56, 15, '#7df9ff', 'center', 800);
    }
  }

  function drawCountdown(ctx, G) {
    var label = G.countdown > 0.35 ? String(Math.ceil(G.countdown - 0.35)) : 'GO!';
    ctx.save();
    ctx.shadowColor = label === 'GO!' ? 'rgba(46,230,168,0.9)' : 'rgba(255,92,168,0.9)';
    ctx.shadowBlur = 34;
    text(ctx, label, W / 2, 250, 150, label === 'GO!' ? '#2ee6a8' : '#ffffff', 'center', 900);
    ctx.restore();
    panel(ctx, W / 2 - 430, 318, 860, 42, 'rgba(255,209,102,0.4)');
    text(ctx, 'Hold ↑ / W to rev — keep the needle in the green for a perfect start!', W / 2, 340, 23, '#ffe9b8', 'center', 700);
    // rev meter, bottom-left so the 12-kart grid stays fully visible
    var bw = 340, x = 34, y = H - 222;
    panel(ctx, x - 16, y - 44, bw + 32, 92, 'rgba(255,209,102,0.55)');
    text(ctx, 'REV — PERFECT START IN THE GREEN', x + bw / 2, y - 24, 16, '#ffd166', 'center', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    global.NM.sprites.rr(ctx, x, y, bw, 26, 13); ctx.fill();
    ctx.fillStyle = 'rgba(46,230,168,0.75)';
    ctx.fillRect(x + bw * 0.62, y, bw * 0.24, 26);
    ctx.fillStyle = 'rgba(255,46,77,0.75)';
    ctx.fillRect(x + bw * 0.86, y, bw * 0.14, 26);
    var nx = x + bw * Math.min(1, G.rev);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 24); ctx.lineTo(nx + 9, y - 24);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2.5, y, 5, 26);
  }

  function titleButtons(G) {
    var trackName = global.NM.track.TRACKS[G.trackChoice].name;
    return [
      { id: 'start', x: W / 2 - 170, y: 548, w: 340, h: 66, label: '🏁  START RACE' },
      { id: 'mode', x: W / 2 - 352, y: 628, w: 336, h: 46, label: G.mode === 'cup' ? '🏮 Lantern Cup · 4 races' : 'Single Race' },
      { id: 'track', x: W / 2 + 16, y: 628, w: 336, h: 46, label: 'Track: ' + trackName },
      { id: 'difficulty', x: W / 2 - 170, y: 686, w: 340, h: 44, label: 'Rivals: ' + (G.difficulty === 'pro' ? 'PRO ⭐' : 'CASUAL') }
    ];
  }

  function drawTitle(ctx, G) {
    ctx.fillStyle = 'rgba(10,4,32,0.42)';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = 'rgba(255,92,168,0.95)'; ctx.shadowBlur = 30;
    text(ctx, 'NEON NIGHT MARKET', W / 2, 108, 82, '#ffffff', 'center', 900);
    ctx.shadowColor = 'rgba(125,249,255,0.95)';
    text(ctx, 'G P', W / 2, 182, 74, '#7df9ff', 'center', 900);
    ctx.restore();
    text(ctx, 'Lantern Cup: 4 tracks · 12 racers · 8 items · slipstream, drift heat, 12 medals', W / 2, 238, 23, '#ffe9b8', 'center', 700);
    // kart colour picker
    text(ctx, 'YOUR KART', W / 2, 292, 19, '#cfd6ff', 'center', 800);
    G.kartColors.forEach(function (c, i) {
      var x = W / 2 + (i - (G.kartColors.length - 1) / 2) * 148;
      if (i === G.colorChoice) {
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, 362, 62, 0, Math.PI * 2); ctx.stroke();
      }
      global.NM.sprites.drawKart(ctx, x, 418, 118, c.body, { number: 1, helmet: c.helmet, time: G.time });
      text(ctx, c.name, x, 436, 17, i === G.colorChoice ? '#ffd166' : '#cfd6ff', 'center', 900);
    });
    var kart = G.kartColors[G.colorChoice];
    text(ctx, kart.name + ' — ' + kart.blurb + ' · SPD ' + kart.speed.toFixed(2) + ' · ACC ' + kart.accel.toFixed(2) + ' · STR ' + kart.steer.toFixed(2), W / 2, 462, 19, '#ffe9b8', 'center', 800);
    panel(ctx, W / 2 - 380, 478, 760, 56, 'rgba(125,249,255,0.45)');
    text(ctx, '↑/W drive · ↓/S brake · ←→/AD steer · Shift drift = boost + heat · Space item', W / 2, 498, 19, '#fff6ea', 'center', 700);
    text(ctx, 'Tuck behind a rival for slipstream · mouse hold steers · P pause · M mute · R reset', W / 2, 522, 19, '#fff6ea', 'center', 700);
    titleButtons(G).forEach(function (b) {
      var hot = b.id === 'start';
      ctx.fillStyle = hot ? '#ff5ca8' : 'rgba(28,18,70,0.9)';
      global.NM.sprites.rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
      ctx.strokeStyle = hot ? '#ffd166' : '#7df9ff'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, hot ? 32 : 21, '#ffffff', 'center', 900);
    });
  }

  function resultsButtons(G) {
    var label = '↻  RACE AGAIN';
    if (G && G.mode === 'cup' && !G.cupDone) label = '🏮  NEXT CUP RACE ' + (G.cupRace + 2) + '/4';
    else if (G && G.mode === 'cup' && G.cupDone) label = '🏮  NEW LANTERN CUP';
    return [{ id: 'again', x: W / 2 - 190, y: 700, w: 380, h: 58, label: label }];
  }

  function drawResults(ctx, G) {
    var L = global.NM.logic, S = global.NM.sprites;
    ctx.fillStyle = 'rgba(10,4,32,0.55)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, 120, 54, W - 240, 612, 'rgba(255,209,102,0.65)');
    var p = G.player;
    ctx.save();
    ctx.shadowColor = 'rgba(255,209,102,0.9)'; ctx.shadowBlur = 24;
    var cupTitle = G.mode === 'cup' && G.cupDone && G.stats && G.stats.cupWon;
    text(ctx, cupTitle ? '👑 LANTERN CUP CHAMPION!' : G.position === 1 ? '🏆 YOU WIN THE NIGHT MARKET GP!' : 'FINISH — ' + L.ordinal(G.position) + ' PLACE', W / 2, 104, 46, '#ffffff', 'center', 900);
    ctx.restore();
    text(ctx, 'Time ' + L.formatTime(G.raceTime) + ' · Best lap ' + L.formatTime(G.bestLap) + ' · ★ ' + G.coins + ' coins · ' + G.itemsUsed + ' items used', W / 2, 146, 23, '#7df9ff', 'center', 700);
    // podium: 2nd, 1st, 3rd
    var order = [G.standings[1], G.standings[0], G.standings[2]];
    var heights = [86, 132, 60], labels = ['2', '1', '3'];
    order.forEach(function (r, i) {
      if (!r) return;
      var x = 330 + i * 210, baseY = 560;
      ctx.fillStyle = i === 1 ? '#8c6a1d' : '#3a2f6e';
      S.rr(ctx, x - 82, baseY - heights[i], 164, heights[i], 10); ctx.fill();
      ctx.strokeStyle = i === 1 ? '#ffd166' : 'rgba(207,214,255,0.5)'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, labels[i], x, baseY - heights[i] / 2, 54, '#ffffff', 'center', 900);
      S.drawKart(ctx, x, baseY - heights[i] - 6, i === 1 ? 168 : 138, r.color, { number: r.number, helmet: r.helmet, time: G.time });
      text(ctx, r.name, x, baseY - heights[i] - (i === 1 ? 150 : 128), 24, r === p ? '#ffd166' : '#fff6ea', 'center', 900);
    });
    // full standings, right side (12 racers, cup points when in the cup)
    var sx = 838;
    text(ctx, G.mode === 'cup' ? 'RESULTS · CUP PTS' : 'RESULTS', sx + 130, 188, 21, '#ffd166', 'center', 900);
    G.standings.forEach(function (r, i) {
      var y = 218 + i * 31;
      if (r === p) {
        ctx.fillStyle = 'rgba(255,209,102,0.20)';
        S.rr(ctx, sx - 8, y - 14, 272, 28, 10); ctx.fill();
      }
      text(ctx, L.ordinal(i + 1), sx + 24, y, 20, '#cfd6ff', 'center', 800);
      ctx.fillStyle = r.color;
      ctx.beginPath(); ctx.arc(sx + 58, y, 9, 0, Math.PI * 2); ctx.fill();
      text(ctx, r.name, sx + 76, y, 21, r === p ? '#ffd166' : '#fff6ea', 'left', r === p ? 900 : 600);
      var tail = i === 0 && r.finishTime != null ? L.formatTime(r.finishTime)
        : r.finishTime != null ? '+' + (r.finishTime - G.standings[0].finishTime).toFixed(1) + 's'
        : '+' + ((G.standings[0].progress - r.progress) / 1000).toFixed(1);
      if (G.mode === 'cup') tail += '  ·  ' + (G.cupPoints[r.name] || 0) + ' pts';
      text(ctx, tail, sx + 258, y, 16, '#9fb4ff', 'right', 600);
    });
    // grade medallion
    var grade = L.gradeFor(G.position, G.coins, G.spins);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(196, 252, 56, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6ea'; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, grade, 196, 254, 62, '#7a4d00', 'center', 900);
    text(ctx, 'GRADE', 196, 326, 17, '#ffd166', 'center', 900);
    // medal wall under the podium: all 12, lit when unlocked
    text(ctx, 'MEDALS ' + G.medals.length + '/12' + (G.newMedals.length ? ' · ' + G.newMedals.length + ' NEW!' : ''), 330, 586, 18, '#ffd166', 'center', 900);
    L.MEDALS.forEach(function (m, i) {
      var mx = 176 + i * 56, my = 626;
      var got = G.medals.indexOf(m.id) >= 0;
      var fresh = G.newMedals.indexOf(m.id) >= 0;
      ctx.globalAlpha = got ? 1 : 0.28;
      ctx.fillStyle = fresh ? '#ffd166' : 'rgba(255,255,255,0.10)';
      ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
      if (fresh) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke(); }
      text(ctx, m.glyph, mx, my + 1, 25, '#ffffff', 'center');
      ctx.globalAlpha = 1;
    });
    if (G.mode === 'cup') {
      text(ctx, G.cupDone ? 'Lantern Cup final points — 4 races done' : 'Lantern Cup race ' + (G.cupRace + 1) + ' of 4 · points carry over', 640, 664, 19, '#ffe9b8', 'center', 800);
    }
    resultsButtons(G).forEach(function (b) {
      ctx.fillStyle = '#ff5ca8';
      S.rr(ctx, b.x, b.y, b.w, b.h, 16); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 28, '#ffffff', 'center', 900);
    });
  }

  function draw(ctx, G) {
    drawSky(ctx, G);
    drawRoad(ctx, G);
    drawParticles(ctx, G);
    if (G.state !== 'title') drawPlayerKart(ctx, G);
    if (G.state === 'race' || G.state === 'countdown' || G.state === 'finished') drawHud(ctx, G);
    if (G.state === 'countdown') drawCountdown(ctx, G);
    if (G.state === 'title') drawTitle(ctx, G);
    if (G.state === 'results') drawResults(ctx, G);
    if (G.inkTime > 0 && G.state === 'race') {
      ctx.fillStyle = 'rgba(8,4,24,' + Math.min(0.55, G.inkTime * 0.3) + ')';
      for (var ii = 0; ii < 9; ii++) {
        var ix = (ii * 173) % W, iy = (ii * 211) % H;
        ctx.beginPath(); ctx.arc(ix, iy, 90 + (ii % 3) * 55, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, '🦑 INK!', W / 2, 150, 40, '#c792ff', 'center', 900);
    }
    if (G.state === 'paused') {
      ctx.fillStyle = 'rgba(10,4,32,0.55)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', W / 2, 350, 72, '#ffffff', 'center', 900);
      text(ctx, 'Press P or click to keep racing', W / 2, 416, 26, '#7df9ff', 'center', 700);
    }
    // soft vignette
    var v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(5,2,20,0.38)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  global.NM = global.NM || {};
  global.NM.render = {
    W: W, H: H, CAMERA_HEIGHT: CAMERA_HEIGHT,
    draw: draw, titleButtons: titleButtons, resultsButtons: resultsButtons
  };
})(typeof window !== 'undefined' ? window : globalThis);
