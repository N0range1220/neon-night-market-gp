// Every picture in Neon Night Market GP is drawn with canvas paths at run
// time: karts with drivers and rear wings, lantern poles, food stalls with
// striped awnings, neon signs, market arches, item boxes, coins and peels.
// No image files anywhere in the game.
(function (global) {
  'use strict';

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // A kart seen from behind. (x, y) is the ground point under its centre,
  // w its width in pixels. opts: tilt, brake, boost (0/1/2), shield,
  // spin (radians), number, helmet colour, time for flame flicker.
  function drawKart(ctx, x, y, w, color, opts) {
    opts = opts || {};
    var h = w * 0.74;
    ctx.save();
    ctx.translate(x, y);
    if (opts.spin) ctx.rotate(opts.spin);
    else if (opts.tilt) ctx.rotate(opts.tilt);
    // ground shadow
    ctx.fillStyle = 'rgba(5,2,20,0.45)';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.52, h * 0.09, 0, 0, Math.PI * 2); ctx.fill();

    var tireW = w * 0.20, tireH = h * 0.42;
    [-1, 1].forEach(function (side) {
      var tx = side * w * 0.40 - tireW / 2, ty = -tireH;
      var tg = ctx.createLinearGradient(tx, ty, tx + tireW, ty);
      tg.addColorStop(0, '#17142b'); tg.addColorStop(0.5, '#35305a'); tg.addColorStop(1, '#100d22');
      ctx.fillStyle = tg;
      rr(ctx, tx, ty, tireW, tireH, tireW * 0.32); ctx.fill();
      ctx.fillStyle = '#cfd6ff';
      ctx.beginPath(); ctx.ellipse(side * w * 0.40, -tireH * 0.42, tireW * 0.20, tireH * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = Math.max(1, w * 0.012);
      for (var i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(tx + tireW * 0.12, -tireH * i / 4);
        ctx.lineTo(tx + tireW * 0.88, -tireH * i / 4);
        ctx.stroke();
      }
    });

    // boost flames behind the exhausts
    if (opts.boost) {
      var flick = 0.85 + 0.3 * Math.sin((opts.time || 0) * 46 + x);
      [-1, 1].forEach(function (side) {
        var fx = side * w * 0.13, fl = w * (opts.boost === 2 ? 0.52 : 0.38) * flick;
        var fg = ctx.createLinearGradient(fx, -h * 0.10, fx, -h * 0.10 + fl);
        if (opts.boost === 2) { fg.addColorStop(0, '#bdf3ff'); fg.addColorStop(0.45, '#38b6ff'); fg.addColorStop(1, 'rgba(56,182,255,0)'); }
        else { fg.addColorStop(0, '#fff3b0'); fg.addColorStop(0.45, '#ff9f1c'); fg.addColorStop(1, 'rgba(255,80,60,0)'); }
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(fx - w * 0.055, -h * 0.12);
        ctx.quadraticCurveTo(fx, -h * 0.12 + fl, fx + w * 0.055, -h * 0.12);
        ctx.closePath(); ctx.fill();
      });
    }

    // body shell
    var bg = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.06);
    bg.addColorStop(0, shade(color, 1.25)); bg.addColorStop(0.55, color); bg.addColorStop(1, shade(color, 0.55));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.08);
    ctx.lineTo(-w * 0.30, -h * 0.44);
    ctx.quadraticCurveTo(-w * 0.28, -h * 0.58, -w * 0.16, -h * 0.60);
    ctx.lineTo(w * 0.16, -h * 0.60);
    ctx.quadraticCurveTo(w * 0.28, -h * 0.58, w * 0.30, -h * 0.44);
    ctx.lineTo(w * 0.34, -h * 0.08);
    ctx.quadraticCurveTo(0, h * 0.02, -w * 0.34, -h * 0.08);
    ctx.closePath(); ctx.fill();
    // side pods + racing stripe
    ctx.fillStyle = shade(color, 0.72);
    rr(ctx, -w * 0.40, -h * 0.34, w * 0.16, h * 0.24, w * 0.05); ctx.fill();
    rr(ctx, w * 0.24, -h * 0.34, w * 0.16, h * 0.24, w * 0.05); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-w * 0.035, -h * 0.60, w * 0.07, h * 0.34);
    // brake light bar
    ctx.fillStyle = opts.brake ? '#ff2e4d' : '#8c1d33';
    if (opts.brake) { ctx.shadowColor = '#ff2e4d'; ctx.shadowBlur = w * 0.08; }
    rr(ctx, -w * 0.20, -h * 0.20, w * 0.40, h * 0.055, h * 0.03); ctx.fill();
    ctx.shadowBlur = 0;
    // exhaust pipes
    ctx.fillStyle = '#9aa3c7';
    [-1, 1].forEach(function (side) {
      rr(ctx, side * w * 0.13 - w * 0.045, -h * 0.16, w * 0.09, h * 0.09, w * 0.03); ctx.fill();
      ctx.fillStyle = '#23203f';
      ctx.beginPath(); ctx.ellipse(side * w * 0.13, -h * 0.085, w * 0.032, h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9aa3c7';
    });
    // number plate
    ctx.fillStyle = '#ffffff';
    rr(ctx, -w * 0.11, -h * 0.42, w * 0.22, h * 0.17, w * 0.04); ctx.fill();
    ctx.fillStyle = '#1c1740';
    ctx.font = '900 ' + Math.round(h * 0.15) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(opts.number || 1), 0, -h * 0.33);

    // driver: jacket, arms, helmet with stripe
    ctx.fillStyle = shade(color, 0.8);
    ctx.beginPath();
    ctx.moveTo(-w * 0.17, -h * 0.52);
    ctx.quadraticCurveTo(-w * 0.19, -h * 0.78, -w * 0.10, -h * 0.82);
    ctx.lineTo(w * 0.10, -h * 0.82);
    ctx.quadraticCurveTo(w * 0.19, -h * 0.78, w * 0.17, -h * 0.52);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(color, 0.65); ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(side * w * 0.15, -h * 0.74);
      ctx.quadraticCurveTo(side * w * 0.27, -h * 0.66, side * w * 0.24, -h * 0.54);
      ctx.stroke();
    });
    var helmet = opts.helmet || '#ffffff';
    var hg = ctx.createRadialGradient(-w * 0.05, -h * 1.0, w * 0.03, 0, -h * 0.94, w * 0.20);
    hg.addColorStop(0, shade(helmet, 1.3)); hg.addColorStop(1, shade(helmet, 0.62));
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.165, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, -h * 0.94, w * 0.165, Math.PI * 1.18, Math.PI * 1.82); ctx.fill();
    ctx.fillRect(-w * 0.04, -h * 1.10, w * 0.08, h * 0.20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-w * 0.07, -h * 1.02, w * 0.045, h * 0.035, -0.6, 0, Math.PI * 2); ctx.fill();

    // rear wing on struts, above the helmet line
    ctx.fillStyle = '#241f4d';
    ctx.fillRect(-w * 0.20, -h * 0.86, w * 0.045, h * 0.30);
    ctx.fillRect(w * 0.155, -h * 0.86, w * 0.045, h * 0.30);
    var wg = ctx.createLinearGradient(0, -h * 1.02, 0, -h * 0.84);
    wg.addColorStop(0, shade(color, 1.2)); wg.addColorStop(1, shade(color, 0.6));
    ctx.fillStyle = wg;
    rr(ctx, -w * 0.44, -h * 1.0, w * 0.88, h * 0.13, w * 0.04); ctx.fill();
    ctx.fillStyle = shade(color, 0.5);
    rr(ctx, -w * 0.47, -h * 1.06, w * 0.05, h * 0.24, w * 0.02); ctx.fill();
    rr(ctx, w * 0.42, -h * 1.06, w * 0.05, h * 0.24, w * 0.02); ctx.fill();

    if (opts.shield) {
      ctx.strokeStyle = 'rgba(140,240,255,0.9)'; ctx.lineWidth = Math.max(2, w * 0.016);
      ctx.fillStyle = 'rgba(120,220,255,0.13)';
      ctx.beginPath(); ctx.ellipse(0, -h * 0.52, w * 0.58, h * 0.62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-w * 0.30, -h * 0.88, w * 0.10, h * 0.05, -0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawLanternPole(ctx, x, y, w, hue, time) {
    var h = w * 2.6;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(5,2,20,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.4, w * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c2658'; ctx.lineWidth = Math.max(2, w * 0.09); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.quadraticCurveTo(w * 0.5, -h - w * 0.12, w * 0.72, -h + w * 0.18); ctx.stroke();
    drawLantern(ctx, w * 0.72, -h + w * 0.62, w * 0.62, hue, time);
    ctx.restore();
  }

  function drawLantern(ctx, x, y, w, hue, time) {
    var sway = Math.sin((time || 0) * 1.7 + x * 0.01) * w * 0.05;
    ctx.save(); ctx.translate(x + sway, y);
    var glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 1.15);
    glow.addColorStop(0, 'rgba(255,190,90,0.5)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, w * 1.15, 0, Math.PI * 2); ctx.fill();
    var g = ctx.createRadialGradient(-w * 0.18, -w * 0.2, w * 0.08, 0, 0, w * 0.62);
    g.addColorStop(0, '#fff2cf'); g.addColorStop(0.55, hue); g.addColorStop(1, shade(hue, 0.6));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, w * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,20,0.45)'; ctx.lineWidth = Math.max(1, w * 0.03);
    [-0.3, 0, 0.3].forEach(function (f) {
      ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(f) * w + w * 0.06, w * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.fillStyle = '#7a2d1e';
    ctx.fillRect(-w * 0.16, -w * 0.52, w * 0.32, w * 0.12);
    ctx.fillRect(-w * 0.16, w * 0.40, w * 0.32, w * 0.12);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(1, w * 0.05);
    ctx.beginPath(); ctx.moveTo(0, w * 0.52); ctx.lineTo(0, w * 0.78); ctx.stroke();
    ctx.restore();
  }

  function drawStall(ctx, x, y, w, hue, sign) {
    var h = w * 0.95;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(5,2,20,0.45)';
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.62, w * 0.09, 0, 0, Math.PI * 2); ctx.fill();
    // counter with warm interior glow
    var ig = ctx.createLinearGradient(0, -h * 0.72, 0, 0);
    ig.addColorStop(0, '#5b3418'); ig.addColorStop(1, '#2c1a3e');
    ctx.fillStyle = ig;
    rr(ctx, -w * 0.5, -h * 0.66, w, h * 0.66, w * 0.04); ctx.fill();
    ctx.fillStyle = 'rgba(255,196,96,0.85)';
    rr(ctx, -w * 0.42, -h * 0.60, w * 0.84, h * 0.30, w * 0.03); ctx.fill();
    // jars and bowls on the counter
    ['#ff8a5c', '#2ee6a8', '#ffd166', '#ff5ca8', '#54c8ff'].forEach(function (c, i) {
      ctx.fillStyle = c;
      var jx = -w * 0.34 + i * w * 0.17;
      rr(ctx, jx, -h * 0.52, w * 0.11, h * 0.18, w * 0.03); ctx.fill();
    });
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(-w * 0.54, -h * 0.34, w * 1.08, h * 0.07);
    // posts + striped awning
    ctx.fillStyle = '#241a45';
    ctx.fillRect(-w * 0.52, -h * 0.95, w * 0.06, h * 0.95);
    ctx.fillRect(w * 0.46, -h * 0.95, w * 0.06, h * 0.95);
    var stripes = 7;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? '#fff6ea' : hue;
      var sx = -w * 0.62 + (w * 1.24) * i / stripes;
      ctx.beginPath();
      ctx.moveTo(sx, -h * 0.78);
      ctx.lineTo(sx + w * 1.24 / stripes, -h * 0.78);
      ctx.lineTo(sx + w * 1.24 / stripes - w * 0.05, -h * 1.02);
      ctx.lineTo(sx - w * 0.05, -h * 1.02);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + w * 1.24 / stripes / 2, -h * 0.78, w * 1.24 / stripes / 2, 0, Math.PI);
      ctx.fill();
    }
    // sign board + hanging lanterns
    ctx.fillStyle = '#1c1440';
    rr(ctx, -w * 0.30, -h * 1.22, w * 0.60, h * 0.20, w * 0.04); ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = Math.max(1.5, w * 0.02); ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '700 ' + Math.round(h * 0.15) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sign || '夜市', 0, -h * 1.11);
    drawLantern(ctx, -w * 0.56, -h * 0.62, w * 0.20, hue, 0);
    drawLantern(ctx, w * 0.56, -h * 0.62, w * 0.20, '#ffd166', 2);
    ctx.restore();
  }

  function drawSign(ctx, x, y, w, text, hue) {
    var h = w * 2.3;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#241a45';
    ctx.fillRect(-w * 0.06, -h, w * 0.12, h);
    ctx.shadowColor = hue; ctx.shadowBlur = w * 0.35;
    ctx.fillStyle = '#150e33';
    rr(ctx, -w * 0.42, -h, w * 0.84, h * 0.78, w * 0.14); ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = Math.max(2, w * 0.07); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6ea';
    ctx.font = '900 ' + Math.round(w * 0.52) + 'px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var chars = String(text || '夜市').split('');
    chars.forEach(function (ch, i) {
      ctx.fillText(ch, 0, -h + h * 0.78 * (i + 0.5) / chars.length);
    });
    ctx.restore();
  }

  function drawUmbrella(ctx, x, y, w, hue, time) {
    var h = w * 1.7;
    ctx.save(); ctx.translate(x, y);
    ctx.strokeStyle = '#2c2658'; ctx.lineWidth = Math.max(2, w * 0.07); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#fff6ea' : hue;
      ctx.beginPath();
      ctx.moveTo(0, -h - w * 0.28);
      ctx.arc(0, -h, w * 0.95, Math.PI + i * Math.PI / 8, Math.PI + (i + 1) * Math.PI / 8);
      ctx.closePath(); ctx.fill();
    }
    drawLantern(ctx, 0, -h + w * 0.34, w * 0.34, '#ffd166', time);
    ctx.restore();
  }

  // Market arch / start gantry spanning the road. roadHalf = half the road
  // width in pixels at this segment; the pillars stand just outside it.
  function drawArch(ctx, cx, groundY, roadHalf, text, gantry, time) {
    var pillarW = Math.max(6, roadHalf * 0.10);
    var topY = groundY - roadHalf * 1.02;
    var px = roadHalf * 1.14;
    ctx.save();
    [-1, 1].forEach(function (side) {
      var x = cx + side * px;
      var pg = ctx.createLinearGradient(x - pillarW / 2, 0, x + pillarW / 2, 0);
      pg.addColorStop(0, '#3a1450'); pg.addColorStop(0.5, '#6d1f5e'); pg.addColorStop(1, '#2c0f42');
      ctx.fillStyle = pg;
      rr(ctx, x - pillarW / 2, topY, pillarW, groundY - topY, pillarW * 0.3); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - pillarW / 2, topY + (groundY - topY) * 0.30, pillarW, Math.max(2, pillarW * 0.16));
      ctx.fillRect(x - pillarW / 2, topY + (groundY - topY) * 0.68, pillarW, Math.max(2, pillarW * 0.16));
      drawLantern(ctx, x, topY - pillarW * 0.55, pillarW * 1.15, '#ff5ca8', time);
    });
    // beam with tiled roof lip
    var beamH = Math.max(10, roadHalf * 0.20);
    var bg = ctx.createLinearGradient(0, topY - beamH, 0, topY + beamH * 0.4);
    bg.addColorStop(0, '#8c2a6e'); bg.addColorStop(1, '#4a1750');
    ctx.fillStyle = bg;
    rr(ctx, cx - px - pillarW * 0.7, topY - beamH * 0.55, (px + pillarW * 0.7) * 2, beamH, beamH * 0.3); ctx.fill();
    ctx.fillStyle = '#2ee6a8';
    rr(ctx, cx - px - pillarW * 0.95, topY - beamH * 0.78, (px + pillarW * 0.95) * 2, beamH * 0.30, beamH * 0.15); ctx.fill();
    // banner
    var bw = Math.min(px * 1.5, Math.max(90, roadHalf * 1.35));
    ctx.fillStyle = gantry ? '#fff6ea' : '#1c1440';
    rr(ctx, cx - bw / 2, topY - beamH * 0.42, bw, beamH * 0.78, beamH * 0.2); ctx.fill();
    if (gantry) {
      // chequered strip under the gantry banner
      var sq = beamH * 0.26;
      for (var i = 0; i < Math.floor(bw / sq); i++) {
        ctx.fillStyle = i % 2 ? '#17142b' : '#ffffff';
        ctx.fillRect(cx - bw / 2 + i * sq, topY + beamH * 0.36, sq, sq);
      }
    }
    ctx.fillStyle = gantry ? '#c2185b' : '#ffd166';
    ctx.font = '900 ' + Math.round(beamH * 0.52) + 'px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, topY - beamH * 0.02);
    // lantern string sagging under the beam
    var n = 9;
    for (var k = 0; k < n; k++) {
      var t = k / (n - 1);
      var lx = cx - px * 0.92 + px * 1.84 * t;
      var ly = topY + beamH * 0.55 + Math.sin(t * Math.PI) * roadHalf * 0.10;
      drawLantern(ctx, lx, ly, Math.max(7, roadHalf * 0.075), ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff'][k % 4], time + k);
    }
    ctx.restore();
  }

  function drawItemBox(ctx, x, y, w, time) {
    var bob = Math.sin((time || 0) * 3.2 + x * 0.02) * w * 0.10;
    ctx.save(); ctx.translate(x, y + bob);
    var glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 1.05);
    glow.addColorStop(0, 'rgba(125,249,255,0.55)'); glow.addColorStop(1, 'rgba(125,249,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, w * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin((time || 0) * 2.1 + x * 0.01) * 0.14);
    var g = ctx.createLinearGradient(-w / 2, -w / 2, w / 2, w / 2);
    g.addColorStop(0, '#7df9ff'); g.addColorStop(0.55, '#54c8ff'); g.addColorStop(1, '#ff5ca8');
    ctx.fillStyle = g;
    rr(ctx, -w / 2, -w / 2, w, w, w * 0.22); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, w * 0.05); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 ' + Math.round(w * 0.72) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, w * 0.04);
    ctx.restore();
  }

  function drawCoin(ctx, x, y, w, time) {
    var squash = Math.abs(Math.cos((time || 0) * 4 + x * 0.03));
    ctx.save(); ctx.translate(x, y - w * 0.55 + Math.sin((time || 0) * 3 + x) * w * 0.06);
    var g = ctx.createRadialGradient(-w * 0.15, -w * 0.15, w * 0.05, 0, 0, w * 0.55);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, '#ffd166'); g.addColorStop(1, '#e08a00');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, Math.max(w * 0.08, w * 0.5 * squash), w * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b96a00'; ctx.lineWidth = Math.max(1, w * 0.06); ctx.stroke();
    if (squash > 0.45) {
      ctx.fillStyle = '#b96a00';
      ctx.font = '900 ' + Math.round(w * 0.55) + 'px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, w * 0.03);
    }
    ctx.restore();
  }

  function drawPeel(ctx, x, y, w) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(5,2,20,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 0, w * 0.5, w * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = w * 0.20; ctx.lineCap = 'round';
    [-0.9, -0.3, 0.35, 0.95].forEach(function (a) {
      ctx.beginPath();
      ctx.moveTo(0, -w * 0.08);
      ctx.quadraticCurveTo(Math.sin(a) * w * 0.42, -w * 0.42, Math.sin(a) * w * 0.58, -w * 0.10);
      ctx.stroke();
    });
    ctx.strokeStyle = '#e0a800'; ctx.lineWidth = w * 0.07;
    ctx.beginPath(); ctx.moveTo(0, -w * 0.08); ctx.lineTo(0, -w * 0.34); ctx.stroke();
    ctx.restore();
  }

  global.NM = global.NM || {};
  global.NM.sprites = {
    rr: rr, shade: shade,
    drawKart: drawKart,
    drawLanternPole: drawLanternPole,
    drawLantern: drawLantern,
    drawStall: drawStall,
    drawSign: drawSign,
    drawUmbrella: drawUmbrella,
    drawArch: drawArch,
    drawItemBox: drawItemBox,
    drawCoin: drawCoin,
    drawPeel: drawPeel
  };
})(typeof window !== 'undefined' ? window : globalThis);
