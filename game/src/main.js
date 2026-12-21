"use strict";
/* Thermal Skiff — game state, flight model and flow.
   Flight is deliberately simple and readable: the skiff always
   moves forward, gravity pulls her down, holding climb spends a
   lift meter that only thermals refill quickly, diving trades
   height for speed, and flying too slowly stalls. Hoops must be
   threaded in order; motes are optional score; the strip at the
   far end wants a gentle arrival, not a heroic one. */

var canvas = document.getElementById("sky");
var ctx = canvas.getContext("2d");

var G = {
  screen: "title",
  levelIndex: 0,
  camX: 0,
  score: 0,
  levelTime: 0,
  totalTime: 0,
  hoops: [],
  motes: [],
  thermals: [],
  spires: [],
  birds: [],
  storms: [],
  particles: [],
  nextHoop: 0,
  hoopsDone: 0,
  motesGot: 0,
  totalHoops: 0,
  totalMotes: 0,
  combo: 0,
  inThermal: false,
  message: "",
  messageUntil: 0,
  lostReason: "",
  lastBonus: 0,
  plane: freshPlane()
};

function freshPlane() {
  return {
    x: 240, y: 430, vx: 250, vy: 0, angle: 0,
    hull: 3, energy: 100, invuln: 0, stalled: false
  };
}

var keys = {};
var pointerHeld = false;
var lastTs = 0;

function buildLevel(index) {
  var level = LEVELS[index];
  var rng = makeRng(level.seed);
  G.levelIndex = index;
  G.levelTime = 0;
  G.nextHoop = 0;
  G.hoopsDone = 0;
  G.motesGot = 0;
  G.combo = 0;
  G.particles = [];
  G.inThermal = false;
  G.plane = freshPlane();
  G.plane.y = groundY(level, 240) - 190;
  G.camX = 0;

  var span = level.length - 1900;
  G.hoops = [];
  for (var i = 0; i < level.hoops; i++) {
    var hx = 1150 + span * (i + 0.5) / level.hoops + (rng() - 0.5) * 260;
    G.hoops.push({
      x: hx,
      y: 250 + rng() * 230,
      r: 74 - index * 6,
      done: false
    });
  }

  G.motes = [];
  for (var m = 0; m < level.motes; m++) {
    var mx = 800 + rng() * (level.length - 1600);
    /* Half the motes string along a gentle arc near a hoop line,
       the rest scatter, so chasing them is a route choice. */
    var my = (m % 2 === 0)
      ? 300 + Math.sin(mx * 0.0016 + index) * 130 + (rng() - 0.5) * 60
      : 190 + rng() * 330;
    G.motes.push({ x: mx, y: my, taken: false });
  }

  G.thermals = [];
  for (var t = 0; t < level.thermals; t++) {
    G.thermals.push({
      x: 950 + (level.length - 2100) * (t + 0.5) / level.thermals
        + (rng() - 0.5) * 300,
      w: 150 + rng() * 70
    });
  }

  G.spires = [];
  for (var s = 0; s < level.spires; s++) {
    var sx = 1400 + rng() * (level.length - 2900);
    G.spires.push({ x: sx, w: 54 + rng() * 46, h: 120 + rng() * 150 });
  }

  G.birds = [];
  for (var b = 0; b < level.birds; b++) {
    G.birds.push({
      x: 1200 + rng() * (level.length - 2200),
      y: 200 + rng() * 260,
      vx: -(26 + rng() * 30),
      phase: rng() * Math.PI * 2,
      homeY: 0
    });
    G.birds[b].homeY = G.birds[b].y;
  }

  G.storms = [];
  for (var c = 0; c < level.storms; c++) {
    G.storms.push({
      x: 1800 + (level.length - 3400) * (c + 0.5) / level.storms
        + (rng() - 0.5) * 400,
      y: 150 + rng() * 150,
      r: 105
    });
  }
}

function say(text, now, ms) {
  G.message = text;
  G.messageUntil = now + (ms || 1900);
}

function burst(x, y, color, count, speed) {
  for (var i = 0; i < count; i++) {
    var ang = Math.random() * Math.PI * 2;
    var v = speed * (0.35 + Math.random() * 0.85);
    G.particles.push({
      x: x, y: y,
      vx: Math.cos(ang) * v,
      vy: Math.sin(ang) * v - 30,
      size: 2.5 + Math.random() * 3.5,
      color: color,
      life: 0.7 + Math.random() * 0.6,
      maxLife: 1.2
    });
  }
}

function startRun() {
  G.score = 0;
  G.totalHoops = 0;
  G.totalMotes = 0;
  G.totalTime = 0;
  buildLevel(0);
  G.screen = "intro";
}

function launch() {
  Sound.wake();
  if (G.screen === "title" || G.screen === "won") {
    startRun();
    return;
  }
  if (G.screen === "intro") {
    G.screen = "flying";
    Sound.launch();
    say("Away she goes — hoop 1 ahead", performance.now());
    return;
  }
  if (G.screen === "paused") {
    G.screen = "flying";
    return;
  }
  if (G.screen === "landed") {
    if (G.levelIndex < 2) {
      buildLevel(G.levelIndex + 1);
      G.screen = "intro";
    } else {
      G.screen = "won";
      Sound.landed();
    }
    return;
  }
  if (G.screen === "lost") {
    buildLevel(G.levelIndex);
    G.screen = "intro";
  }
}

function hurt(reason, now) {
  var p = G.plane;
  if (p.invuln > 0 || G.screen !== "flying") return;
  p.hull -= 1;
  p.invuln = 1.6;
  G.combo = 0;
  burst(p.x, p.y, "#e4572e", 16, 170);
  if (p.hull <= 0) {
    G.screen = "lost";
    G.lostReason = reason;
    Sound.lost();
  } else {
    Sound.bump();
    say(reason + " Hull " + p.hull + " left.", now, 2200);
  }
}

function update(dt, now) {
  /* Particles and birds drift on every screen so title and
     result panels sit over a living valley. */
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var pt = G.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 190 * dt;
    if (pt.life <= 0) G.particles.splice(i, 1);
  }
  for (var b = 0; b < G.birds.length; b++) {
    var bird = G.birds[b];
    bird.x += bird.vx * dt;
    bird.y = bird.homeY + Math.sin(now / 700 + bird.phase) * 16;
    if (bird.x < G.camX - 160) bird.x = G.camX + VIEW_W + 160;
  }
  if (G.screen !== "flying") {
    /* Gentle idle bob on the meadow / strip behind panels. */
    if (G.screen === "title" || G.screen === "intro") {
      G.plane.y = groundY(LEVELS[G.levelIndex], 240) - 190
        + Math.sin(now / 650) * 7;
      G.plane.angle = Math.sin(now / 650 + 0.6) * 0.05;
    }
    return;
  }

  var level = LEVELS[G.levelIndex];
  var p = G.plane;
  G.levelTime += dt;
  G.totalTime += dt;
  p.invuln = Math.max(0, p.invuln - dt);

  var climb = keys.KeyW || keys.ArrowUp || keys.Space || pointerHeld;
  var dive = keys.KeyS || keys.ArrowDown;
  var brake = keys.KeyA || keys.ArrowLeft;
  var throttle = keys.KeyD || keys.ArrowRight;

  /* Forward speed: throttle and brake nudge a cruise speed,
     diving feeds speed, climbing bleeds it, wind pushes. */
  var cruise = 265 + (throttle ? 105 : 0) - (brake ? 95 : 0);
  p.vx += (cruise - p.vx) * Math.min(1, dt * 1.6);
  p.vx += level.wind * dt;
  if (dive) p.vx += 150 * dt;
  if (climb) p.vx -= 55 * dt;
  p.vx = clamp(p.vx, 120, 470);

  /* Vertical: gravity, lift from the wing (paid from the lift
     meter), free lift inside a thermal, stall when too slow. */
  var wasThermal = G.inThermal;
  G.inThermal = false;
  for (var t = 0; t < G.thermals.length; t++) {
    var th = G.thermals[t];
    if (Math.abs(p.x - th.x) < th.w / 2 && p.y > 110) {
      G.inThermal = true;
    }
  }
  if (G.inThermal && !wasThermal) {
    Sound.thermal();
    say("Rising air — lift refilling", now, 1300);
  }

  p.vy += 262 * dt;                       /* gravity */
  p.vy -= clamp(p.vx - 140, 0, 150) * 1.95 * dt;  /* wing lift */
  if (climb && p.energy > 0) {
    p.vy -= 470 * dt;
    p.energy = Math.max(0, p.energy - 22 * dt);
  }
  if (dive) p.vy += 450 * dt;
  if (G.inThermal) {
    p.vy -= 380 * dt;
    p.energy = Math.min(100, p.energy + 34 * dt);
  } else {
    p.energy = Math.min(100, p.energy + 3.5 * dt);
  }
  p.vy *= Math.pow(0.32, dt);             /* air drag */
  p.vy = clamp(p.vy, -330, 380);

  var wasStalled = p.stalled;
  p.stalled = p.vx < 165 && !G.inThermal;
  if (p.stalled) {
    p.vy += 260 * dt;
    if (!wasStalled) Sound.stall();
  }

  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.angle = clamp(Math.atan2(p.vy, p.vx) * 0.85, -0.55, 0.65);
  if (p.y < 56) { p.y = 56; p.vy = Math.max(p.vy, 0); }
  G.camX = clamp(p.x - 380, 0, Math.max(0, level.length - VIEW_W + 260));

  checkPickups(now);
  checkHazards(now, level);
  checkLanding(now, level);
}

function checkPickups(now) {
  var p = G.plane;

  /* Hoops count only in order; crossing the next hoop's plane
     inside its ring threads it, crossing outside is a miss you
     can circle back for only by braking — so aim early. */
  var hoop = G.hoops[G.nextHoop];
  if (hoop && Math.abs(p.x - hoop.x) < 26) {
    if (Math.abs(p.y - hoop.y) < hoop.r - 8) {
      hoop.done = true;
      G.nextHoop += 1;
      G.hoopsDone += 1;
      G.totalHoops += 1;
      G.combo += 1;
      var gained = 150 + G.combo * 25;
      G.score += gained;
      p.energy = Math.min(100, p.energy + 18);
      burst(hoop.x, hoop.y, "#f6c453", 22, 200);
      Sound.hoop();
      say("Hoop threaded +" + gained +
        (G.nextHoop < G.hoops.length
          ? " — hoop " + (G.nextHoop + 1) + " next"
          : " — all hoops! The strip awaits"), now, 2100);
    }
  }

  for (var i = 0; i < G.motes.length; i++) {
    var m = G.motes[i];
    if (m.taken) continue;
    var dx = p.x - m.x;
    var dy = p.y - m.y;
    if (dx * dx + dy * dy < 42 * 42) {
      m.taken = true;
      G.motesGot += 1;
      G.totalMotes += 1;
      G.combo += 1;
      G.score += 40 + Math.min(G.combo, 10) * 5;
      burst(m.x, m.y, "#ffdf6b", 10, 130);
      Sound.mote(G.combo);
    }
  }
}

function checkHazards(now, level) {
  var p = G.plane;

  for (var i = 0; i < G.spires.length; i++) {
    var s = G.spires[i];
    var topY = groundY(level, s.x) - s.h;
    if (Math.abs(p.x - s.x) < s.w * 0.55 && p.y > topY + 14) {
      hurt("Rock spire! Canvas tears.", now);
      p.vy = -240;
      p.vx = Math.max(190, p.vx);
      return;
    }
  }

  for (var c = 0; c < G.storms.length; c++) {
    var st = G.storms[c];
    var dx = p.x - st.x;
    var dy = p.y - st.y;
    if (dx * dx + dy * dy < st.r * st.r) {
      Sound.thunder();
      hurt("Storm cloud! The skiff shudders.", now);
      p.vy = 260;
      return;
    }
  }

  for (var b = 0; b < G.birds.length; b++) {
    var bird = G.birds[b];
    var bx = p.x - bird.x;
    var by = p.y - bird.y;
    if (bx * bx + by * by < 34 * 34) {
      hurt("Bird strike! Feathers everywhere.", now);
      p.vy = -180;
      bird.x -= 260;
      return;
    }
  }

  /* Ground contact away from the strip: a scrape if gentle,
     a wreck if fast or steep. */
  var gy = groundY(level, p.x);
  var onStrip = p.x > level.length - 640 && p.x < level.length - 40;
  if (p.y > gy - 16 && !onStrip) {
    if (p.vy > 215 || p.vx > 400) {
      p.hull = 0;
      G.screen = "lost";
      G.lostReason = "She came down too hard on the hillside.";
      burst(p.x, gy - 10, "#c9a06b", 30, 220);
      Sound.lost();
    } else {
      hurt("Scraped the hillside!", now);
      p.y = gy - 46;
      p.vy = -230;
      p.vx = Math.max(210, p.vx);
    }
  }
}

function checkLanding(now, level) {
  var p = G.plane;
  var stripY = groundY(level, level.length - 300);
  var overStrip = p.x > level.length - 620 && p.x < level.length - 40;
  if (overStrip && p.y >= stripY - 18) {
    if (p.vy > 240 || p.vx > 415) {
      p.hull = 0;
      G.screen = "lost";
      G.lostReason = "Too hot over the strip — she cartwheeled.";
      burst(p.x, stripY - 12, "#e4572e", 34, 240);
      Sound.lost();
      return;
    }
    p.y = stripY - 18;
    p.vy = 0;
    p.angle = 0;
    var timeBonus = Math.max(0,
      Math.round((level.parSeconds - G.levelTime) * 12));
    var hoopBonus = G.hoopsDone === G.hoops.length ? 400 : 0;
    var hullBonus = p.hull * 120;
    G.lastBonus = 500 + timeBonus + hoopBonus + hullBonus;
    G.score += G.lastBonus;
    G.screen = "landed";
    burst(p.x, p.y - 30, "#8fce9b", 36, 230);
    burst(p.x, p.y - 30, "#f6c453", 24, 180);
    Sound.landed();
    return;
  }
  if (p.x > level.length + 120) {
    G.screen = "lost";
    G.lostReason = "She overshot the strip into the dark beyond.";
    Sound.lost();
  }
}

function onKeyDown(event) {
  keys[event.code] = true;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]
      .indexOf(event.code) >= 0) {
    event.preventDefault();
  }
  Sound.wake();
  if (event.code === "Enter") launch();
  if (event.code === "KeyP") {
    if (G.screen === "flying") G.screen = "paused";
    else if (G.screen === "paused") G.screen = "flying";
  }
  if (event.code === "KeyM") setSoundLabel(Sound.toggleMute());
  if (event.code === "KeyR" &&
      (G.screen === "flying" || G.screen === "paused" ||
       G.screen === "lost")) {
    buildLevel(G.levelIndex);
    G.screen = "intro";
  }
}

function onKeyUp(event) {
  keys[event.code] = false;
}

function setSoundLabel(muted) {
  var btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = muted ? "Sound off" : "Sound on";
}

function bindControls() {
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("pointerdown", function (event) {
    Sound.wake();
    if (G.screen === "flying") {
      pointerHeld = true;
    } else {
      launch();
    }
    event.preventDefault();
  });
  window.addEventListener("pointerup", function () {
    pointerHeld = false;
  });
  var start = document.getElementById("btn-start");
  if (start) start.addEventListener("click", launch);
  var pause = document.getElementById("btn-pause");
  if (pause) pause.addEventListener("click", function () {
    if (G.screen === "flying") G.screen = "paused";
    else if (G.screen === "paused") G.screen = "flying";
  });
  var sound = document.getElementById("btn-sound");
  if (sound) sound.addEventListener("click", function () {
    Sound.wake();
    setSoundLabel(Sound.toggleMute());
  });
}

function frame(ts) {
  var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000 || 0.016));
  lastTs = ts;
  update(dt, ts);
  drawScene(ctx, G, ts);
  requestAnimationFrame(frame);
}

/* Screenshot scenes (?shot=1..4): the same draw code, posed at
   four honest moments — title, mid-valley hoop chase, a thermal
   climb in the canyon, and the dusk landing approach. */
function poseShot(n) {
  if (n === 1) {
    buildLevel(0);
    G.screen = "title";
    G.plane.x = 148;
    G.plane.y = 318;
    G.plane.angle = -0.1;
    G.camX = 0;
  } else if (n === 2) {
    buildLevel(0);
    G.screen = "flying";
    G.score = 640;
    G.levelTime = 31;
    G.hoopsDone = 2;
    G.nextHoop = 2;
    G.hoops[0].done = true;
    G.hoops[1].done = true;
    G.motesGot = 7;
    var hoop = G.hoops[2];
    G.plane.x = hoop.x - 430;
    G.plane.y = hoop.y + 26;
    G.plane.vx = 340;
    G.plane.angle = -0.12;
    G.camX = clamp(G.plane.x - 380, 0, 99999);
    say("Hoop threaded +200 — hoop 3 next", performance.now(), 60000);
  } else if (n === 3) {
    buildLevel(1);
    G.screen = "flying";
    G.score = 1480;
    G.levelTime = 44;
    G.hoopsDone = 4;
    G.nextHoop = 4;
    for (var i = 0; i < 4; i++) G.hoops[i].done = true;
    G.motesGot = 13;
    var th = G.thermals[3];
    G.plane.x = th.x - 60;
    G.plane.y = 330;
    G.plane.vx = 290;
    G.plane.angle = -0.34;
    G.plane.energy = 58;
    G.inThermal = true;
    G.camX = clamp(G.plane.x - 430, 0, 99999);
    say("Rising air — lift refilling", performance.now(), 60000);
  } else if (n === 4) {
    buildLevel(2);
    G.screen = "flying";
    G.score = 3260;
    G.levelTime = 81;
    G.hoopsDone = 9;
    G.nextHoop = 9;
    for (var j = 0; j < G.hoops.length; j++) G.hoops[j].done = true;
    G.motesGot = 24;
    var level = LEVELS[2];
    G.plane.x = level.length - 1050;
    G.plane.y = groundY(level, level.length - 300) - 210;
    G.plane.vx = 270;
    G.plane.angle = 0.14;
    G.plane.hull = 2;
    G.camX = level.length - 1180;
    say("All hoops! The strip awaits", performance.now(), 60000);
  }
}

function boot() {
  buildLevel(0);
  G.screen = "title";
  bindControls();
  var shot = 0;
  if (typeof location !== "undefined" && location.search) {
    var match = /[?&]shot=(\d)/.exec(location.search);
    if (match) shot = parseInt(match[1], 10);
  }
  if (shot >= 1 && shot <= 4) poseShot(shot);
  requestAnimationFrame(frame);
}

boot();
