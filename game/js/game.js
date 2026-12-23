// Neon Night Market GP — race simulation and input.
// You start 12th on the grid under the gantry, rev for a perfect start,
// then chase eleven rivals through three laps on one of four Lantern Cup
// circuits: drift for boost and heat, slipstream for speed, grab ? boxes
// for eight items, collect coins, earn medals, and cross the finish first.
(function (global) {
  'use strict';

  var NM = global.NM, L = NM.logic, T = NM.track, R = NM.render, A = NM.audio;
  var MAX_SPEED = 12400;
  var ACCEL = 3500, BRAKE = -9800, DECEL = -1500;
  var OFFROAD_DECEL = -6800, OFFROAD_LIMIT = 3600;
  var CENTRIFUGAL = 0.30, STEER_RATE = 2.15;

  var KART_COLORS = L.KARTS;
  var RIVALS = [
    { name: 'Momo', color: '#ff8a5c', helmet: '#ffffff' },
    { name: 'Yuzu', color: '#ffd93b', helmet: '#c2185b' },
    { name: 'Kiki', color: '#c792ff', helmet: '#ffffff' },
    { name: 'Taro', color: '#54c8ff', helmet: '#123a6e' },
    { name: 'Suki', color: '#ff5ca8', helmet: '#7df9ff' },
    { name: 'Bao', color: '#2ee6a8', helmet: '#7a4d00' },
    { name: 'Ren', color: '#7df9ff', helmet: '#ff8a5c' },
    { name: 'Pip', color: '#ff2e4d', helmet: '#ffffff' },
    { name: 'Noa', color: '#a8ffcb', helmet: '#123a6e' },
    { name: 'Jun', color: '#ffb3d9', helmet: '#7a4d00' },
    { name: 'Aki', color: '#8ecbff', helmet: '#c2185b' }
  ];
  var SKILLS = [0.938, 0.926, 0.914, 0.902, 0.890, 0.878, 0.866, 0.854, 0.842, 0.830, 0.818];
  var GRID = [];
  for (var gi = 0; gi < 11; gi++) {
    GRID.push({ dz: 1500 + Math.floor((10 - gi) / 2) * 1200, x: gi % 2 ? 0.5 : -0.5 });
  }

  var params = new URLSearchParams(global.location ? global.location.search : '');
  var seed = params.get('seed') || 'night-market-gp';
  var shot = params.get('shot');

  var G = {
    state: 'title', time: 0, track: T.buildTrack(),
    racers: [], player: null, standings: [], position: 12, lap: 1,
    raceTime: 0, lapTime: 0, lapStart: 0, bestLap: null,
    coins: 0, itemsUsed: 0, spins: 0, combo: 0, comboTimer: 0,
    banner: null, toast: null, particles: [],
    skyOffset: 0, cameraZ: 0, playerX: 0, cameraDepth: 0.84,
    countdown: 0, rev: 0, demoZ: 0,
    kartColors: KART_COLORS, colorChoice: 0, difficulty: 'casual',
    mode: 'cup', trackChoice: 0, cupRace: 0, cupPoints: {}, cupDone: false,
    stats: null, medals: [], newMedals: [], slipTimer: 0, inkTime: 0,
    keys: { up: false, down: false, left: false, right: false, drift: false },
    mouseSteer: 0, maxSpeed: MAX_SPEED, frozen: false,
    boxes: [], coinsList: [], peels: [],
    boxesBySeg: {}, coinsBySeg: {}, peelsBySeg: {},
    rng: NM.makeRng(seed), lastBeep: 99, bumpCd: 0, coinSndCd: 0, resultTimer: 0
  };

  function makeRacer(name, color, helmet, number, isPlayer) {
    return {
      name: name, color: color, helmet: helmet, number: number, isPlayer: !!isPlayer,
      progress: 0, x: 0, speed: 0, skill: 1, finishTime: null, item: null,
      boostTime: 0, boostTier: 0, shieldTime: 0, spinTime: 0, spinAngle: 0,
      drifting: false, driftTime: 0, driftDir: 0, steerVisual: 0, offroad: false,
      aiOffset: 0, aiPhase: 0, aiBoostCd: 0, peelCd: 0, wheelspinTime: 0, closeArmed: true,
      magnetTime: 0, starTime: 0, slowTime: 0, heat: 0, itemCd: 0
    };
  }

  function loadMedals() {
    try {
      var raw = global.localStorage && global.localStorage.getItem('nm-medals');
      G.medals = raw ? JSON.parse(raw) : [];
    } catch (e) { G.medals = []; }
  }
  function saveMedals() {
    try {
      if (global.localStorage) global.localStorage.setItem('nm-medals', JSON.stringify(G.medals));
    } catch (e) { /* private mode: medals live for the session */ }
  }
  function freshStats() {
    return { perfectStart: false, position: 12, superDrifts: 0, coins: 0,
      bestCombo: 0, peelHits: 0, slipstreams: 0, itemsUsed: 0, spins: 0,
      worstPosition: 12, cupWon: false };
  }

  function resetRace() {
    G.rng = NM.makeRng(seed + '-' + G.trackChoice + '-' + G.cupRace);
    G.track = T.buildTrack(G.mode === 'cup' ? G.cupRace : G.trackChoice);
    var choice = KART_COLORS[G.colorChoice];
    G.player = makeRacer('You', choice.body, choice.helmet, 1, true);
    G.player.x = 0;
    G.racers = [G.player];
    RIVALS.forEach(function (r, i) {
      var racer = makeRacer(r.name, r.color, r.helmet, i + 2, false);
      racer.skill = SKILLS[i] + (G.difficulty === 'pro' ? 0.045 : 0);
      racer.progress = GRID[i].dz;
      racer.x = GRID[i].x;
      racer.aiOffset = G.rng.range(-0.3, 0.3);
      racer.aiPhase = G.rng.range(0, 6.28);
      racer.aiBoostCd = G.rng.range(6, 16);
      racer.peelCd = G.rng.range(14, 30);
      G.racers.push(racer);
    });
    G.boxes = G.track.boxes.map(function (b) { return { seg: b.seg, x: b.x, active: true, respawnAt: 0 }; });
    G.coinsList = G.track.coins.map(function (c) { return { seg: c.seg, x: c.x, taken: false }; });
    G.peels = [];
    indexPickups();
    G.raceTime = 0; G.lapTime = 0; G.lapStart = 0; G.bestLap = null;
    G.coins = 0; G.itemsUsed = 0; G.spins = 0; G.combo = 0; G.comboTimer = 0;
    G.banner = null; G.toast = null; G.particles = [];
    G.lap = 1; G.rev = 0; G.lastBeep = 99; G.resultTimer = 0;
    G.stats = freshStats(); G.newMedals = []; G.slipTimer = 0; G.inkTime = 0;
    updateDerived();
    syncCamera();
  }

  function indexPickups() {
    G.boxesBySeg = {}; G.coinsBySeg = {};
    G.boxes.forEach(function (b) { (G.boxesBySeg[b.seg] = G.boxesBySeg[b.seg] || []).push(b); });
    G.coinsList.forEach(function (c) { (G.coinsBySeg[c.seg] = G.coinsBySeg[c.seg] || []).push(c); });
  }

  function indexPeels() {
    G.peelsBySeg = {};
    G.peels.forEach(function (p) {
      var seg = T.findSegment(G.track.segments, p.progress).index;
      (G.peelsBySeg[seg] = G.peelsBySeg[seg] || []).push(p);
    });
  }

  function updateDerived() {
    G.standings = L.standings(G.racers);
    G.position = L.positionOf(G.racers, G.player);
    G.lap = L.lapFor(G.player.progress, G.track.length);
  }

  function syncCamera() {
    G.cameraDepth = G.player && G.player.boostTime > 0 ? 0.78 : 0.84;
    var z = G.player.progress - R.CAMERA_HEIGHT * G.cameraDepth;
    G.cameraZ = ((z % G.track.length) + G.track.length) % G.track.length;
    G.playerX = G.player.x;
  }

  function showBanner(text, sub, seconds) {
    G.banner = { text: text, sub: sub || '', born: G.time, until: G.time + (seconds || 2.2) };
  }
  function showToast(text, seconds) {
    G.toast = { text: text, until: G.time + (seconds || 2.4) };
  }

  function burst(x, y, colors, n, speed, size, gravity) {
    for (var i = 0; i < n; i++) {
      var a = G.rng.range(0, Math.PI * 2), v = G.rng.range(speed * 0.3, speed);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35,
        life: G.rng.range(0.4, 0.95), maxLife: 0.95,
        size: G.rng.range(size * 0.5, size), color: G.rng.pick(colors),
        gravity: gravity || 0
      });
    }
    if (G.particles.length > 420) G.particles.splice(0, G.particles.length - 420);
  }

  function startRace() {
    A.unlock(); A.click();
    if (G.mode === 'cup' && (G.state === 'title' || G.cupDone)) {
      G.cupRace = 0; G.cupPoints = {}; G.cupDone = false;
    }
    resetRace();
    G.state = 'countdown';
    G.countdown = 3.35;
  }

  function useItem() {
    var p = G.player;
    if (G.state !== 'race' || !p.item || p.spinTime > 0) return;
    var item = p.item;
    p.item = null;
    G.itemsUsed++;
    if (item === 'chili') {
      p.boostTime = 2.6; p.boostTier = 1;
      A.boost(); showToast('🌶 Chili Boost!');
      burst(R.W / 2, R.H - 120, ['#ff9f1c', '#ffd166', '#ff5ca8'], 22, 260, 6);
    } else if (item === 'bubble') {
      p.shieldTime = 7;
      A.shield(); showToast('🫧 Bubble Shield up!');
    } else if (item === 'peel') {
      G.peels.push({ progress: p.progress - 700, x: p.x, owner: p, born: G.raceTime });
      A.drop(); showToast('🍌 Peel dropped!');
    } else if (item === 'rocket') {
      p.boostTime = 3.2; p.boostTier = 2;
      A.boost(); showToast('🚀 Rocket Rush!');
      burst(R.W / 2, R.H - 120, ['#54c8ff', '#ffffff', '#ff5ca8'], 30, 320, 7);
    } else if (item === 'magnet') {
      p.magnetTime = 8;
      A.pickup(); showToast('🧲 Coin Magnet on!');
    } else if (item === 'ink') {
      var ahead = null;
      G.racers.forEach(function (r) {
        if (r !== p && r.progress > p.progress && (!ahead || r.progress < ahead.progress)) ahead = r;
      });
      if (ahead && ahead.shieldTime <= 0 && ahead.starTime <= 0) {
        ahead.slowTime = 2.6;
        showToast('🦑 Ink splat on ' + ahead.name + '!');
      } else showToast('🦑 Ink splashed — nobody ahead!');
      A.drop();
    } else if (item === 'bolt') {
      var zapped = 0;
      G.racers.forEach(function (r) {
        if (r !== p && r.progress > p.progress && r.shieldTime <= 0 && r.starTime <= 0) {
          r.slowTime = Math.max(r.slowTime, 1.8); zapped++;
        }
      });
      A.crash(); showToast('⚡ Lantern Bolt zapped ' + zapped + ' karts!');
      burst(R.W / 2, 220, ['#ffd166', '#ffffff', '#7df9ff'], 36, 380, 6);
    } else if (item === 'star') {
      p.starTime = 5; p.boostTime = Math.max(p.boostTime, 5); p.boostTier = 2;
      A.fanfare(); showToast('⭐ Lucky Star — invincible!');
    }
    G.stats.itemsUsed = G.itemsUsed;
  }

  function spinRacer(racer) {
    if (racer.starTime > 0) return;
    racer.spinTime = 1.15;
    racer.speed *= 0.32;
    racer.drifting = false; racer.driftTime = 0;
    if (racer.isPlayer) {
      G.spins++; G.combo = 0;
      A.spin(); showToast('🍌 You spun on a peel!');
      burst(R.W / 2, R.H - 130, ['#ffd93b', '#ffffff', '#ff5ca8'], 26, 300, 6);
    }
  }

  function wrapDelta(a, b, length) {
    var d = (a - b) % length;
    if (d > length / 2) d -= length;
    if (d < -length / 2) d += length;
    return d;
  }

  function updatePlayer(dt) {
    var p = G.player;
    var speedPercent = p.speed / MAX_SPEED;
    var steer = (G.keys.left ? -1 : 0) + (G.keys.right ? 1 : 0) + G.mouseSteer;
    steer = Math.max(-1, Math.min(1, steer));
    p.steerVisual += (steer - p.steerVisual) * Math.min(1, dt * 9);

    if (p.spinTime > 0) {
      p.spinTime -= dt;
      p.spinAngle += dt * 11;
      p.speed += DECEL * 2.2 * dt;
      if (p.spinTime <= 0) p.spinAngle = 0;
    } else {
      var kart = KART_COLORS[G.colorChoice];
      var dx = dt * STEER_RATE * kart.steer * Math.min(1, Math.abs(speedPercent) + 0.18);
      p.x += dx * steer * (p.speed < 0 ? -1 : 1);
      var seg = T.findSegment(G.track.segments, p.progress + R.CAMERA_HEIGHT * G.cameraDepth);
      p.x -= dx * speedPercent * seg.curve * CENTRIFUGAL;

      // drift: hold Shift while steering, release for a boost
      var wantDrift = G.keys.drift && steer !== 0 && p.speed > MAX_SPEED * 0.5;
      if (wantDrift) {
        if (!p.drifting) { p.drifting = true; p.driftDir = steer > 0 ? 1 : -1; p.driftTime = 0; }
        p.driftTime += dt;
        p.heat = Math.min(1, p.heat + dt * 0.34);
        p.x += p.driftDir * dt * 0.85;
        p.speed -= 620 * dt;
        if (G.rng.chance(0.75)) {
          G.particles.push({
            x: R.W / 2 + p.driftDir * -70 + G.rng.range(-26, 26), y: R.H - 26,
            vx: -p.driftDir * G.rng.range(40, 130), vy: G.rng.range(-70, -18),
            life: G.rng.range(0.35, 0.7), maxLife: 0.7, size: G.rng.range(5, 11),
            color: 'rgba(230,230,255,0.8)', gravity: -60
          });
        }
        if (G.rng.chance(0.1)) A.drift();
      } else if (p.drifting) {
        var tier = L.driftTier(p.driftTime);
        p.drifting = false;
        if (tier > 0) {
          var heatBonus = p.heat >= 0.85 ? 0.7 : p.heat >= 0.5 ? 0.35 : 0;
          p.boostTime = Math.max(p.boostTime, (tier === 2 ? 1.5 : 0.9) + heatBonus);
          p.boostTier = tier;
          if (tier === 2) G.stats.superDrifts++;
          A.boost();
          showToast(tier === 2 ? '💙 Super drift boost!' : '🔥 Drift boost!');
        }
        p.driftTime = 0;
        p.heat *= 0.35;
      }

      if (!p.drifting) p.heat = Math.max(0, p.heat - dt * 0.12);
      var maxEff = MAX_SPEED * kart.speed * (p.boostTime > 0 ? 1.42 : 1);
      if (p.slowTime > 0) { p.slowTime -= dt; maxEff = Math.min(maxEff, MAX_SPEED * 0.55); }
      if (p.wheelspinTime > 0) { p.wheelspinTime -= dt; maxEff = Math.min(maxEff, MAX_SPEED * 0.42); }
      if (G.keys.up) p.speed += ACCEL * kart.accel * (p.boostTime > 0 ? 1.7 : 1) * dt;
      else if (G.keys.down) p.speed += (p.speed > 300 ? BRAKE : -1400) * dt;
      else p.speed += DECEL * dt;
      if (p.boostTime > 0) {
        p.boostTime -= dt;
        p.speed += ACCEL * 0.9 * dt;
        if (G.rng.chance(0.6)) burst(R.W / 2 + G.rng.range(-46, 46), R.H - 34, ['#ff9f1c', '#ffd166'], 1, 90, 5);
      }
      p.offroad = Math.abs(p.x) > 1;
      if (p.offroad && p.speed > OFFROAD_LIMIT) p.speed += OFFROAD_DECEL * dt;
      p.speed = Math.max(-2600, Math.min(maxEff, p.speed));
      if (Math.abs(p.x) > 2.45) {
        p.x = Math.sign(p.x) * 2.45;
        if (p.speed > MAX_SPEED * 0.45 && G.bumpCd <= 0) {
          if (p.shieldTime > 0) { showToast('🫧 Shield saved you!'); }
          else { p.speed *= 0.55; A.crash(); showToast('💥 Stall-side scrape!'); }
          G.bumpCd = 0.8;
          burst(R.W / 2 + Math.sign(p.x) * 150, R.H - 90, ['#ffd166', '#ffffff'], 16, 240, 5);
        }
      }
    }
    if (p.shieldTime > 0) p.shieldTime -= dt;
    if (p.magnetTime > 0) p.magnetTime -= dt;
    if (p.starTime > 0) p.starTime -= dt;
    // slipstream: tuck in behind a rival to charge a speed burst
    var drafting = false;
    if (G.state === 'race' && p.speed > MAX_SPEED * 0.55 && p.spinTime <= 0) {
      for (var si = 0; si < G.racers.length; si++) {
        var sr = G.racers[si];
        var sdz = sr.progress - p.progress;
        if (sr !== p && sdz > 500 && sdz < 2400 && Math.abs(sr.x - p.x) < 0.34) { drafting = true; break; }
      }
    }
    if (drafting) {
      G.slipTimer += dt;
      p.speed += 1500 * dt;
      if (G.slipTimer >= 1.4) {
        G.slipTimer = 0;
        G.stats.slipstreams++;
        p.boostTime = Math.max(p.boostTime, 1.1); p.boostTier = Math.max(p.boostTier, 1);
        A.boost(); showToast('🌬 Slipstream burst!');
      }
    } else G.slipTimer = Math.max(0, G.slipTimer - dt * 2);
    var prevProgress = p.progress;
    p.progress += p.speed * dt;
    G.skyOffset += T.findSegment(G.track.segments, p.progress).curve * speedPercent * dt * 900;

    // lap crossing / finish
    var prevLap = L.lapFor(prevProgress, G.track.length);
    var newLap = L.lapFor(p.progress, G.track.length);
    if (newLap > prevLap && p.finishTime == null) {
      var lapDone = G.raceTime - G.lapStart;
      if (G.bestLap == null || lapDone < G.bestLap) G.bestLap = lapDone;
      G.lapStart = G.raceTime;
      G.coinsList.forEach(function (c) { c.taken = false; });
      if (newLap === L.TOTAL_LAPS) { showBanner('FINAL LAP!', 'One lap to the lanterns — go!', 2.4); A.lap(); }
      else { showBanner('LAP ' + newLap, 'Best lap ' + L.formatTime(G.bestLap), 2.0); A.lap(); }
    }
    if (p.finishTime == null && L.isFinished(p.progress, G.track.length)) {
      p.finishTime = G.raceTime;
      finishRace();
      G.state = 'finished';
      G.resultTimer = 1.5;
      showBanner('FINISH!', '', 1.6);
      A.fanfare();
      burst(R.W / 2, 240, ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff', '#ffffff'], 90, 460, 7, 320);
    }
    G.lapTime = G.raceTime - G.lapStart;
    checkPickups();
    checkRivalContact(dt);
  }

  function finishRace() {
    updateDerived();
    if (G.mode === 'cup') {
      G.standings.forEach(function (r, i) {
        G.cupPoints[r.name] = (G.cupPoints[r.name] || 0) + L.cupPointsFor(i + 1);
      });
      if (G.cupRace >= T.TRACKS.length - 1) {
        G.cupDone = true;
        var best = Math.max.apply(null, Object.keys(G.cupPoints).map(function (k) { return G.cupPoints[k]; }));
        G.stats.cupWon = (G.cupPoints[G.player.name] || 0) >= best;
      }
    }
    G.stats.position = G.position;
    G.stats.coins = G.coins;
    G.stats.spins = G.spins;
    G.stats.itemsUsed = G.itemsUsed;
    G.newMedals = L.medalsEarned(G.stats).filter(function (id) {
      return G.medals.indexOf(id) < 0;
    });
    G.medals = G.medals.concat(G.newMedals);
    saveMedals();
  }

  function checkPickups() {
    var p = G.player;
    var here = ((p.progress % G.track.length) + G.track.length) % G.track.length;
    G.boxes.forEach(function (box) {
      if (!box.active) {
        if (G.raceTime >= box.respawnAt) box.active = true;
        return;
      }
      if (p.item || p.spinTime > 0) return;
      var dz = wrapDelta(box.seg * T.SEG, here, G.track.length);
      if (Math.abs(dz) < 420 && Math.abs(p.x - box.x) < 0.32) {
        box.active = false;
        box.respawnAt = G.raceTime + 7;
        p.item = L.rollItem(G.rng, G.position, G.racers.length);
        A.pickup();
        showToast(L.ITEMS[p.item].glyph + ' ' + L.ITEMS[p.item].name + ' — Space to use!');
        burst(R.W / 2, R.H - 170, ['#7df9ff', '#ff5ca8', '#ffffff'], 20, 240, 6);
      }
    });
    G.coinsList.forEach(function (coin) {
      if (coin.taken) return;
      var dz = wrapDelta(coin.seg * T.SEG, here, G.track.length);
      var reach = p.magnetTime > 0 ? 2600 : 420;
      var wide = p.magnetTime > 0 ? 1.1 : 0.32;
      if (Math.abs(dz) < reach && Math.abs(p.x - coin.x) < wide) {
        coin.taken = true;
        G.coins++;
        if (G.coinSndCd <= 0) { A.coin(); G.coinSndCd = 0.12; }
        burst(R.W / 2, R.H - 150, ['#ffd166', '#fff3b0'], 8, 170, 5);
      }
    });
    // peels under the player
    for (var i = G.peels.length - 1; i >= 0; i--) {
      var peel = G.peels[i];
      if (G.raceTime - peel.born > 26) { G.peels.splice(i, 1); continue; }
      if (peel.owner === p && G.raceTime - peel.born < 1.2) continue;
      if (Math.abs(peel.progress - p.progress) < 380 && Math.abs(p.x - peel.x) < 0.32 && p.spinTime <= 0) {
        G.peels.splice(i, 1);
        if (p.shieldTime > 0 || p.starTime > 0) { showToast('🫧 Shield blocked the peel!'); A.shield(); }
        else spinRacer(p);
      }
    }
  }

  function checkRivalContact(dt) {
    var p = G.player;
    if (G.bumpCd > 0) G.bumpCd -= dt;
    if (G.coinSndCd > 0) G.coinSndCd -= dt;
    G.racers.forEach(function (r) {
      if (r === p) return;
      var dz = r.progress - p.progress;
      var dx = r.x - p.x;
      if (Math.abs(dz) < 430 && Math.abs(dx) < 0.34) {
        // bump: shove apart, the kart behind loses speed
        p.x -= Math.sign(dx || 1) * dt * 1.6;
        r.x += Math.sign(dx || 1) * dt * 1.2;
        if (dz > 0 && p.speed > r.speed) p.speed = Math.max(r.speed * 0.94, p.speed - 2600 * dt);
        if (G.bumpCd <= 0) { A.bump(); G.bumpCd = 0.5; burst(R.W / 2 + Math.sign(dx) * 120, R.H - 110, ['#ffffff', '#ffd166'], 10, 200, 5); }
        r.closeArmed = false;
      } else if (r.closeArmed && dz < 0 && dz > -900 && Math.abs(dx) >= 0.34 && Math.abs(dx) < 0.66 && p.speed > MAX_SPEED * 0.62) {
        // just swept past a rival: near-miss combo
        r.closeArmed = false;
        G.combo++; G.comboTimer = 4;
        if (G.combo > G.stats.bestCombo) G.stats.bestCombo = G.combo;
        A.close();
        showToast('💨 CLOSE! Combo ×' + G.combo);
      }
      if (dz > 2600) r.closeArmed = true;
    });
    if (G.comboTimer > 0) { G.comboTimer -= dt; if (G.comboTimer <= 0) G.combo = 0; }
  }

  function updateAI(dt) {
    var p = G.player;
    G.racers.forEach(function (r) {
      if (r === p) return;
      if (r.spinTime > 0) {
        r.spinTime -= dt;
        r.spinAngle += dt * 11;
        r.speed = Math.max(1100, r.speed - 5200 * dt);
        if (r.spinTime <= 0) r.spinAngle = 0;
      } else {
        var ahead = T.findSegment(G.track.segments, r.progress + 2800);
        var target = MAX_SPEED * r.skill * (1 - Math.min(0.38, Math.abs(ahead.curve) * 0.05));
        if (r.slowTime > 0) { r.slowTime -= dt; target = Math.min(target, MAX_SPEED * 0.52); }
        if (r.starTime > 0) { r.starTime -= dt; target = MAX_SPEED * 1.30; }
        // rivals roll and use items too
        r.itemCd -= dt;
        if (r.itemCd <= 0 && r.finishTime == null) {
          r.itemCd = G.rng.range(11, 24);
          var rolled = L.rollItem(G.rng, L.positionOf(G.racers, r), G.racers.length);
          if (rolled === 'bubble') r.shieldTime = 7;
          else if (rolled === 'star') { r.starTime = 4; }
          else if (rolled === 'bolt' && p.progress > r.progress && p.shieldTime <= 0 && p.starTime <= 0) {
            p.slowTime = Math.max(p.slowTime, 1.6);
            showToast('⚡ ' + r.name + ' zapped you with a Lantern Bolt!');
          } else if (rolled === 'ink' && p.progress > r.progress && p.progress - r.progress < 9000) {
            G.inkTime = 2.2;
            showToast('🦑 ' + r.name + ' splashed ink on you!');
          } else if (rolled === 'peel') {
            if (G.peels.length < 9) G.peels.push({ progress: r.progress - 700, x: r.x, owner: r, born: G.raceTime });
          } else { r.boostTime = Math.max(r.boostTime, rolled === 'rocket' ? 2.6 : 1.8); r.boostTier = rolled === 'rocket' ? 2 : 1; }
        }
        // rubber band keeps the pack honest but catchable
        var diff = p.progress - r.progress;
        target *= 1 + Math.max(-0.045, Math.min(0.07, diff / 110000));
        if (r.boostTime > 0) { r.boostTime -= dt; target = MAX_SPEED * 1.34; }
        else {
          r.aiBoostCd -= dt;
          if (r.aiBoostCd <= 0) {
            r.aiBoostCd = G.rng.range(9, 20);
            if (diff > 3500 && r.finishTime == null) { r.boostTime = 1.7; r.boostTier = 1; }
          }
        }
        if (r.speed < target) r.speed = Math.min(target, r.speed + 2700 * dt);
        else r.speed = Math.max(target, r.speed - 6800 * dt);
        r.brakeVisual = r.speed > target + 700;
        // racing line with a personal wander, peel and player avoidance
        var lineX = Math.max(-0.72, Math.min(0.72, -ahead.curve * 0.15)) + r.aiOffset + Math.sin(G.time * 0.35 + r.aiPhase) * 0.22;
        G.peels.forEach(function (peel) {
          var dz = peel.progress - r.progress;
          if (dz > 0 && dz < 2100 && Math.abs(peel.x - r.x) < 0.42) lineX = peel.x + (r.x >= peel.x ? 0.75 : -0.75);
        });
        if (Math.abs(p.progress - r.progress) < 900 && Math.abs(p.x - r.x) < 0.4) {
          lineX = p.x + (r.x >= p.x ? 0.62 : -0.62);
        }
        var move = Math.max(-0.9 * dt, Math.min(0.9 * dt, lineX - r.x));
        r.x += move;
        r.steerVisual = move / Math.max(dt, 0.001) * 0.5;
        // rivals drop peels for whoever is chasing them
        r.peelCd -= dt;
        if (r.peelCd <= 0) {
          r.peelCd = G.rng.range(16, 34);
          var gap = r.progress - p.progress;
          if (gap > 1600 && gap < 9000 && r.finishTime == null && G.peels.length < 7) {
            G.peels.push({ progress: r.progress - 700, x: r.x, owner: r, born: G.raceTime });
          }
        }
      }
      if (r.shieldTime > 0) r.shieldTime -= dt;
      r.progress += r.speed * dt;
      if (r.finishTime == null && L.isFinished(r.progress, G.track.length)) r.finishTime = G.raceTime;
      // AI versus peels
      for (var i = G.peels.length - 1; i >= 0; i--) {
        var peel = G.peels[i];
        if (peel.owner === r && G.raceTime - peel.born < 1.2) continue;
        if (Math.abs(peel.progress - r.progress) < 380 && Math.abs(r.x - peel.x) < 0.32 && r.spinTime <= 0) {
          G.peels.splice(i, 1);
          if (r.shieldTime > 0 || r.starTime > 0) { /* bubble pops the peel */ }
          else {
            spinRacer(r);
            if (peel.owner === p) { G.stats.peelHits++; showToast('🍌 ' + r.name + ' spun on your peel!'); }
          }
        }
      }
    });
  }

  function assignCars() {
    G.track.segments.forEach(function (seg) { if (seg.cars.length) seg.cars = []; });
    if (G.state === 'title') return;
    G.racers.forEach(function (r) {
      if (r === G.player) return;
      var seg = T.findSegment(G.track.segments, r.progress);
      seg.cars.push({
        racer: r, x: r.x, tilt: (r.steerVisual || 0) * 0.05,
        brake: !!r.brakeVisual, boostTier: r.boostTime > 0 ? r.boostTier : 0,
        shield: r.shieldTime > 0, spinAngle: r.spinAngle
      });
    });
  }

  function updateParticles(dt) {
    for (var i = G.particles.length - 1; i >= 0; i--) {
      var p = G.particles[i];
      p.life -= dt;
      if (p.life <= 0) { G.particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
    }
  }

  function update(dt) {
    if (G.frozen) { assignCars(); indexPeels(); updateDerived(); return; }
    G.time += dt;
    updateParticles(dt);
    if (G.state === 'title') {
      G.demoZ += 2700 * dt;
      var seg = T.findSegment(G.track.segments, G.demoZ + 1200);
      G.cameraZ = ((G.demoZ % G.track.length) + G.track.length) % G.track.length;
      G.playerX += ((-seg.curve * 0.10) - G.playerX) * Math.min(1, dt * 2);
      G.skyOffset += seg.curve * dt * 260;
      A.engine(0, false);
    } else if (G.state === 'countdown') {
      G.countdown -= dt;
      var beep = Math.ceil(G.countdown - 0.35);
      if (beep !== G.lastBeep && beep >= 1 && beep <= 3) { G.lastBeep = beep; A.countBeep(false); }
      G.rev = Math.max(0, Math.min(1, G.rev + (G.keys.up ? 1.45 : -1.05) * dt));
      if (G.countdown <= 0.35 && G.state === 'countdown') {
        G.state = 'race';
        A.countBeep(true);
        var quality = L.startQuality(G.rev);
        if (quality === 'perfect') {
          G.stats.perfectStart = true;
          G.player.boostTime = 1.7; G.player.boostTier = 1;
          showBanner('GO!', '⭐ Perfect start!', 1.8);
        } else if (quality === 'wheelspin') {
          G.player.wheelspinTime = 1.1;
          showBanner('GO!', '💨 Wheelspin — too much rev!', 1.8);
        } else showBanner('GO!', '', 1.4);
        G.countdown = 0;
      }
      A.engine(0.12 + G.rev * 0.55, true);
      syncCamera();
    } else if (G.state === 'race' || G.state === 'finished') {
      G.raceTime += dt;
      if (G.inkTime > 0) G.inkTime -= dt;
      updatePlayer(dt);
      updateAI(dt);
      updateDerived();
      if (G.position > G.stats.worstPosition) G.stats.worstPosition = G.position;
      syncCamera();
      A.engine(Math.abs(G.player.speed) / MAX_SPEED, true);
      if (G.state === 'finished') {
        G.resultTimer -= dt;
        if (G.rng.chance(0.3)) burst(G.rng.range(200, R.W - 200), 150, ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff'], 14, 320, 6, 300);
        if (G.resultTimer <= 0) { G.state = 'results'; updateDerived(); }
      }
    } else if (G.state === 'results') {
      if (G.rng.chance(0.12)) burst(G.rng.range(160, R.W - 160), 120, ['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff'], 12, 300, 6, 300);
      A.engine(0, false);
    }
    assignCars();
    indexPeels();
  }

  // ---- deterministic screenshot states (?shot=cover|grid|final|finish) ----
  function setupShot(name) {
    resetRace();
    G.frozen = true;
    G.time = 12.4;
    var len = G.track.length;
    var rivals = G.racers.slice(1);
    function place(list) {
      list.forEach(function (spec, i) {
        rivals[i].progress = G.player.progress + spec[0];
        rivals[i].x = spec[1];
        rivals[i].speed = MAX_SPEED * 0.9;
      });
    }
    if (name === 'grid') {
      G.state = 'countdown';
      G.countdown = 2.35;
      G.rev = 0.74;
      G.raceTime = 0;
    } else if (name === 'cover') {
      G.state = 'race';
      G.player.progress = len + Math.floor(G.track.count / 3) * T.SEG - 5400;
      G.player.x = 0.16;
      G.player.speed = MAX_SPEED * 0.97;
      G.player.item = 'chili';
      G.player.steerVisual = 0.4;
      G.coins = 17; G.combo = 3;
      G.raceTime = 38.42; G.lapStart = 26.06; G.lapTime = 12.36; G.bestLap = 15.84;
      place([[1400, -0.42], [2900, 0.38], [4600, -0.2], [-1200, 0.55], [-2600, -0.5], [-4200, 0.2], [-6000, -0.3], [-8000, -0.12], [-10200, 0.45], [-12600, -0.4], [-15200, 0.1]]);
      G.stats.bestCombo = 3;
      rivals[0].boostTime = 1; rivals[0].boostTier = 1;
      showBanner('LAP 2', 'Best lap 0:15.84', 99);
      showToast('🌶 Chili Boost — Space to use!', 99);
    } else if (name === 'final') {
      G.state = 'race';
      G.player.progress = len * 2 + len * 0.60;
      G.player.x = -0.28;
      G.player.speed = MAX_SPEED * 1.06;
      G.player.item = 'peel';
      G.player.shieldTime = 4.2;
      G.player.boostTime = 0.9; G.player.boostTier = 2;
      G.player.drifting = true; G.player.driftTime = 1.25; G.player.driftDir = 1;
      G.player.steerVisual = 0.9;
      G.coins = 31; G.combo = 4;
      G.raceTime = 71.08; G.lapStart = 55.9; G.lapTime = 15.18; G.bestLap = 15.02;
      place([[1750, 0.30], [-1450, -0.55], [-3200, 0.45], [-5200, -0.25], [-7400, 0.5], [-9600, -0.45], [-11600, -0.2], [-13800, 0.35], [-16200, -0.5], [-18800, 0.15], [-21600, -0.35]]);
      G.player.heat = 0.9;
      showBanner('FINAL LAP!', 'One lap to the lanterns — go!', 99);
      for (var i = 0; i < 26; i++) {
        G.particles.push({
          x: R.W / 2 - 90 + G.rng.range(-70, 30), y: R.H - 30 + G.rng.range(-16, 6),
          vx: -90, vy: -40, life: 0.6, maxLife: 0.7, size: G.rng.range(5, 12),
          color: 'rgba(230,230,255,0.85)', gravity: -60
        });
      }
    } else if (name === 'finish') {
      G.state = 'results';
      G.mode = 'cup'; G.cupRace = 3; G.cupDone = true;
      G.track = T.buildTrack(3);
      len = G.track.length;
      G.player.progress = len * 3 + 900;
      G.player.finishTime = 76.42;
      G.raceTime = 76.42; G.bestLap = 15.02; G.lapTime = 15.4;
      G.coins = 38; G.itemsUsed = 6; G.spins = 0;
      var times = [77.85, 79.30, 80.12, 82.47, 84.03, 86.58, 89.21, 91.40, 93.05, 95.62, 98.18];
      rivals.forEach(function (r, i) {
        r.finishTime = times[i];
        r.progress = len * 3 + 900 - (i + 1) * 1400;
        r.x = (i % 2 ? 0.4 : -0.4);
      });
      // cup points after four races: you take the Lantern Cup
      G.cupPoints = { You: 52 };
      rivals.forEach(function (r, i) { G.cupPoints[r.name] = 47 - i * 3; });
      G.stats = { perfectStart: true, position: 1, superDrifts: 4, coins: 38,
        bestCombo: 6, peelHits: 2, slipstreams: 3, itemsUsed: 6, spins: 0,
        worstPosition: 12, cupWon: true };
      G.medals = L.medalsEarned(G.stats);
      G.newMedals = G.medals.slice();
      for (var k = 0; k < 110; k++) {
        G.particles.push({
          x: G.rng.range(140, R.W - 140), y: G.rng.range(70, 430),
          vx: G.rng.range(-40, 40), vy: G.rng.range(20, 90),
          life: G.rng.range(0.5, 1), maxLife: 1, size: G.rng.range(3, 7),
          color: G.rng.pick(['#ff5ca8', '#ffd166', '#2ee6a8', '#54c8ff', '#ffffff']), gravity: 120
        });
      }
    }
    updateDerived();
    syncCamera();
    assignCars();
    indexPeels();
  }

  // ---- input ----
  function bindInput(canvas) {
    var keyMap = {
      ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
      ShiftLeft: 'drift', ShiftRight: 'drift'
    };
    global.addEventListener('keydown', function (e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
      A.unlock();
      if (keyMap[e.code]) G.keys[keyMap[e.code]] = true;
      if (e.repeat) return;
      if (e.code === 'Space') useItem();
      if (e.code === 'Enter') {
        if (G.state === 'title') startRace();
        else if (G.state === 'results') {
          if (G.mode === 'cup' && !G.cupDone) { G.cupRace++; resetRace(); G.state = 'countdown'; G.countdown = 3.35; }
          else startRace();
        }
      }
      if (e.code === 'KeyP') {
        if (G.state === 'race') G.state = 'paused';
        else if (G.state === 'paused') G.state = 'race';
      }
      if (e.code === 'KeyM') showToast(A.setMuted(!A.isMuted()) ? '🔇 Sound off' : '🔊 Sound on');
      if (e.code === 'KeyR' && G.state === 'race') {
        G.player.x = 0; G.player.speed *= 0.5;
        showToast('↺ Back on the track');
      }
    });
    global.addEventListener('keyup', function (e) {
      if (keyMap[e.code]) G.keys[keyMap[e.code]] = false;
    });

    function toGame(e) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width * R.W,
        y: (e.clientY - rect.top) / rect.height * R.H
      };
    }
    function hit(b, p) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

    canvas.addEventListener('pointerdown', function (e) {
      A.unlock();
      var p = toGame(e);
      if (G.state === 'title') {
        // kart colour circles
        for (var i = 0; i < KART_COLORS.length; i++) {
          var cx = R.W / 2 + (i - (KART_COLORS.length - 1) / 2) * 148;
          if (Math.hypot(p.x - cx, p.y - 368) < 66) {
            G.colorChoice = i; A.click(); resetRace(); return;
          }
        }
        var buttons = R.titleButtons(G);
        for (var j = 0; j < buttons.length; j++) {
          if (hit(buttons[j], p)) {
            if (buttons[j].id === 'start') startRace();
            else if (buttons[j].id === 'mode') {
              G.mode = G.mode === 'cup' ? 'single' : 'cup';
              G.cupRace = 0; G.cupPoints = {}; G.cupDone = false;
              A.click(); resetRace();
            } else if (buttons[j].id === 'track') {
              G.trackChoice = (G.trackChoice + 1) % T.TRACKS.length;
              if (G.mode === 'cup') G.mode = 'single';
              A.click(); resetRace();
            } else { G.difficulty = G.difficulty === 'pro' ? 'casual' : 'pro'; A.click(); resetRace(); }
            return;
          }
        }
        return;
      }
      if (G.state === 'results') {
        if (hit(R.resultsButtons(G)[0], p)) {
          if (G.mode === 'cup' && !G.cupDone) { G.cupRace++; A.click(); resetRace(); G.state = 'countdown'; G.countdown = 3.35; }
          else startRace();
        }
        return;
      }
      if (G.state === 'paused') { G.state = 'race'; return; }
      if (G.state === 'race') {
        // tapping the item slot uses the item; holding elsewhere steers
        if (p.x < 230 && p.y > R.H - 170) { useItem(); return; }
        G.mouseSteer = Math.max(-1, Math.min(1, (p.x - R.W / 2) / 300));
        G.keys.up = true;
      }
      if (G.state === 'countdown') G.keys.up = true;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (G.mouseSteer !== 0 && G.state === 'race') {
        var p = toGame(e);
        G.mouseSteer = Math.max(-1, Math.min(1, (p.x - R.W / 2) / 300));
      }
    });
    function release() { G.mouseSteer = 0; if (!G.keys.up) return; G.keys.up = false; }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('pointerleave', release);
  }

  function boot() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');
    loadMedals();
    resetRace();
    if (shot) setupShot(shot);
    bindInput(canvas);
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (G.state !== 'paused') update(dt);
      R.draw(ctx, G);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  NM.game = { G: G, startRace: startRace, useItem: useItem, resetRace: resetRace, setupShot: setupShot };
  global.__game = G;
})(typeof window !== 'undefined' ? window : globalThis);
