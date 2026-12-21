"use strict";
/* Thermal Skiff — all drawing.
   The world is drawn in world coordinates shifted by the camera;
   the sky, sun and far ridges parallax behind it. Everything is
   canvas shapes: no images, so the game is one small static tree
   and every screenshot is the game's own code rendering. */

function drawScene(ctx, g, now) {
  var level = LEVELS[g.levelIndex];
  drawSky(ctx, level, g.camX, now);
  drawRidge(ctx, level, g.camX, 0.18, 470, 120, level.farRidge, 0.55);
  drawRidge(ctx, level, g.camX, 0.42, 545, 95, level.nearRidge, 0.8);
  ctx.save();
  ctx.translate(-g.camX, 0);
  drawThermals(ctx, g, now);
  drawTerrain(ctx, g, level);
  drawLandingStrip(ctx, g, level, now);
  drawLaunchMeadow(ctx, g, level);
  drawHoops(ctx, g, now);
  drawMotes(ctx, g, now);
  drawStorms(ctx, g, now);
  drawBirds(ctx, g, now);
  drawParticles(ctx, g);
  drawSkiff(ctx, g, now);
  ctx.restore();
  drawHud(ctx, g, level, now);
  if (g.screen === "title") drawTitle(ctx, g, now);
  if (g.screen === "intro") drawIntro(ctx, g, level);
  if (g.screen === "paused") drawPaused(ctx, g);
  if (g.screen === "landed") drawLanded(ctx, g, level);
  if (g.screen === "lost") drawLost(ctx, g, level);
  if (g.screen === "won") drawWon(ctx, g);
}

function drawSky(ctx, level, camX, now) {
  var grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, level.skyTop);
  grad.addColorStop(0.55, level.skyMid);
  grad.addColorStop(1, level.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  var sunX = level.sunX * VIEW_W - (camX * 0.02 % 60);
  var sunY = level.sunY * VIEW_H;
  var glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, "rgba(255,244,200,0.95)");
  glow.addColorStop(0.25, "rgba(255,230,170,0.45)");
  glow.addColorStop(1, "rgba(255,230,170,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = level.sunColor;
  ctx.fill();

  /* Slow drifting fair-weather clouds, two parallax layers. */
  drawCloudBand(ctx, camX, 0.10, 92, 0.50, now);
  drawCloudBand(ctx, camX, 0.26, 168, 0.75, now);
}

function drawCloudBand(ctx, camX, factor, baseY, alpha, now) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#ffffff";
  var spacing = 430;
  var offset = -((camX * factor + now * 0.004) % spacing);
  for (var i = -1; i < 5; i++) {
    var x = offset + i * spacing + (i % 2) * 90;
    var y = baseY + Math.sin(i * 2.3 + baseY) * 26;
    puff(ctx, x, y, 54);
    puff(ctx, x + 48, y + 10, 40);
    puff(ctx, x - 50, y + 12, 36);
    puff(ctx, x + 6, y - 20, 38);
  }
  ctx.restore();
}

function puff(ctx, x, y, r) {
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.5, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRidge(ctx, level, camX, factor, baseY, amp, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (var sx = 0; sx <= VIEW_W; sx += 32) {
    var wx = camX * factor + sx;
    var y = baseY
      - Math.abs(Math.sin(wx * 0.0011 + level.seed % 9)) * amp
      - Math.sin(wx * 0.004 + 2.0) * amp * 0.22;
    ctx.lineTo(sx, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTerrain(ctx, g, level) {
  var x0 = Math.max(0, g.camX - 80);
  var x1 = Math.min(level.length + 400, g.camX + VIEW_W + 80);
  var grad = ctx.createLinearGradient(0, 430, 0, VIEW_H);
  grad.addColorStop(0, level.groundTop);
  grad.addColorStop(1, level.groundLow);
  ctx.beginPath();
  ctx.moveTo(x0, VIEW_H);
  for (var x = x0; x <= x1; x += 24) {
    ctx.lineTo(x, groundY(level, x));
  }
  ctx.lineTo(x1, VIEW_H);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  /* A lighter crest line so the flyable edge reads at a glance. */
  ctx.beginPath();
  for (var cx = x0; cx <= x1; cx += 24) {
    var cy = groundY(level, cx);
    if (cx === x0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
  }
  ctx.strokeStyle = "rgba(255,250,230,0.65)";
  ctx.lineWidth = 3;
  ctx.stroke();

  /* Rock spires: the hard obstacles, drawn as jagged teeth. */
  for (var i = 0; i < g.spires.length; i++) {
    var s = g.spires[i];
    if (s.x < x0 - 120 || s.x > x1 + 120) continue;
    var gy = groundY(level, s.x);
    ctx.beginPath();
    ctx.moveTo(s.x - s.w, gy + 6);
    ctx.lineTo(s.x - s.w * 0.35, gy - s.h * 0.62);
    ctx.lineTo(s.x, gy - s.h);
    ctx.lineTo(s.x + s.w * 0.4, gy - s.h * 0.55);
    ctx.lineTo(s.x + s.w, gy + 6);
    ctx.closePath();
    ctx.fillStyle = level.cliff;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.x, gy - s.h);
    ctx.lineTo(s.x + s.w * 0.4, gy - s.h * 0.55);
    ctx.lineTo(s.x + s.w, gy + 6);
    ctx.lineTo(s.x + s.w * 0.25, gy + 6);
    ctx.closePath();
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fill();
  }

  /* Scattered pines on the crest for scale and speed feel. */
  ctx.fillStyle = "rgba(30,52,38,0.85)";
  for (var px = Math.floor(x0 / 170) * 170; px < x1; px += 170) {
    var h = 26 + ((px * 7919) % 23);
    var py = groundY(level, px + 40);
    if (px > level.length - 1250) continue;
    ctx.beginPath();
    ctx.moveTo(px + 40, py - h);
    ctx.lineTo(px + 52, py);
    ctx.lineTo(px + 28, py);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLaunchMeadow(ctx, g, level) {
  var y = groundY(level, 220);
  ctx.fillStyle = "rgba(255,250,230,0.9)";
  ctx.font = "bold 20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(level.name.toUpperCase(), 240, y - 18);
  /* Windsack on a pole: shows the valley wind at a glance. */
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(120, y);
  ctx.lineTo(120, y - 74);
  ctx.stroke();
  var dir = level.wind >= 0 ? 1 : -1;
  var flap = Math.sin(performance.now() / 180) * 5;
  ctx.beginPath();
  ctx.moveTo(120, y - 74);
  ctx.lineTo(120 + dir * 46, y - 66 + flap);
  ctx.lineTo(120, y - 56);
  ctx.closePath();
  ctx.fillStyle = "#e4572e";
  ctx.fill();
}

function drawLandingStrip(ctx, g, level, now) {
  var x0 = level.length - 620;
  var x1 = level.length - 60;
  var y = groundY(level, level.length - 300);
  ctx.fillStyle = "#4c4a44";
  ctx.fillRect(x0, y - 4, x1 - x0, 12);
  for (var x = x0 + 24; x < x1 - 30; x += 64) {
    ctx.fillStyle = "#f7f2df";
    ctx.fillRect(x, y + 1, 34, 4);
  }
  /* Striped threshold and two beacon lamps that pulse. */
  for (var i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#f7f2df" : "#e4572e";
    ctx.fillRect(x0 + i * 14, y - 4, 14, 12);
  }
  var pulse = 0.55 + 0.45 * Math.sin(now / 260);
  beacon(ctx, x0 + 8, y - 26, pulse);
  beacon(ctx, x1 - 8, y - 26, 1 - pulse * 0.6);
  ctx.fillStyle = "rgba(255,250,230,0.95)";
  ctx.font = "bold 21px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("LAND HERE — gently!", (x0 + x1) / 2, y - 44);
}

function beacon(ctx, x, y, strength) {
  var glow = ctx.createRadialGradient(x, y, 2, x, y, 42);
  glow.addColorStop(0, "rgba(255,214,120," + (0.85 * strength) + ")");
  glow.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 44, y - 44, 88, 88);
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd678";
  ctx.fill();
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.lineTo(x, y + 26);
  ctx.stroke();
}

function drawThermals(ctx, g, now) {
  for (var i = 0; i < g.thermals.length; i++) {
    var t = g.thermals[i];
    if (t.x + t.w < g.camX - 60 || t.x - t.w > g.camX + VIEW_W + 60) continue;
    var top = 120;
    var bottom = groundY(LEVELS[g.levelIndex], t.x);
    var grad = ctx.createLinearGradient(0, bottom, 0, top);
    grad.addColorStop(0, "rgba(255,240,200,0.30)");
    grad.addColorStop(1, "rgba(255,240,200,0.02)");
    ctx.fillStyle = grad;
    ctx.fillRect(t.x - t.w / 2, top, t.w, bottom - top);
    /* Rising spiral motes inside the column. */
    ctx.fillStyle = "rgba(255,252,235,0.85)";
    for (var k = 0; k < 7; k++) {
      var phase = ((now / 2400) + k / 7 + i * 0.37) % 1;
      var yy = bottom - phase * (bottom - top - 30);
      var xx = t.x + Math.sin(phase * 9 + i) * t.w * 0.32;
      ctx.beginPath();
      ctx.arc(xx, yy, 3.4 - phase * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(120,80,20,0.75)";
    ctx.font = "italic 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("rising air", t.x, bottom - 14);
  }
}

function drawHoops(ctx, g, now) {
  for (var i = 0; i < g.hoops.length; i++) {
    var h = g.hoops[i];
    if (h.x < g.camX - 140 || h.x > g.camX + VIEW_W + 140) continue;
    var isNext = i === g.nextHoop;
    var bob = Math.sin(now / 620 + i * 1.7) * 5;
    ctx.save();
    ctx.translate(h.x, h.y + bob);
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, h.r, 0, 0, Math.PI * 2);
    ctx.strokeStyle = h.done ? "rgba(140,200,150,0.55)"
      : (isNext ? "#f6c453" : "rgba(214,164,65,0.65)");
    ctx.lineWidth = isNext ? 10 : 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, h.r, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,250,230,0.8)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (isNext) {
      var pulse = 1 + 0.07 * Math.sin(now / 200);
      ctx.beginPath();
      ctx.ellipse(0, 0, 44 * pulse, (h.r + 14) * pulse, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(246,196,83,0.5)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#7a5410";
      ctx.font = "bold 19px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("hoop " + (i + 1), 0, -h.r - 24);
    }
    if (h.done) {
      ctx.fillStyle = "rgba(70,140,90,0.9)";
      ctx.font = "bold 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("✓", 0, 11);
    }
    ctx.restore();
  }
}

function drawMotes(ctx, g, now) {
  for (var i = 0; i < g.motes.length; i++) {
    var m = g.motes[i];
    if (m.taken || m.x < g.camX - 60 || m.x > g.camX + VIEW_W + 60) continue;
    var tw = 0.75 + 0.25 * Math.sin(now / 240 + i * 2.1);
    var glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 22);
    glow.addColorStop(0, "rgba(255,236,170," + (0.9 * tw) + ")");
    glow.addColorStop(1, "rgba(255,236,170,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(m.x - 24, m.y - 24, 48, 48);
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(now / 900 + i);
    ctx.fillStyle = "#ffdf6b";
    ctx.beginPath();
    for (var p = 0; p < 8; p++) {
      var ang = p * Math.PI / 4;
      var rad = p % 2 ? 4.5 : 11;
      var px = Math.cos(ang) * rad;
      var py = Math.sin(ang) * rad;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawStorms(ctx, g, now) {
  for (var i = 0; i < g.storms.length; i++) {
    var s = g.storms[i];
    if (s.x < g.camX - 260 || s.x > g.camX + VIEW_W + 260) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = "rgba(52,56,74,0.92)";
    puff(ctx, 0, 0, 74);
    puff(ctx, -62, 14, 52);
    puff(ctx, 64, 12, 56);
    ctx.fillStyle = "rgba(38,41,58,0.95)";
    puff(ctx, -18, 22, 58);
    puff(ctx, 42, 24, 48);
    /* Rain streaks under the cloud. */
    ctx.strokeStyle = "rgba(170,200,235,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var r = 0; r < 9; r++) {
      var rx = -88 + r * 22;
      var ry = 44 + ((now / 6 + r * 37) % 56);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
    /* Occasional lightning fork. */
    if ((now / 1400 + i * 0.61) % 1 < 0.07) {
      ctx.strokeStyle = "#ffe98a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, 40);
      ctx.lineTo(-8, 92);
      ctx.lineTo(10, 92);
      ctx.lineTo(-14, 152);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBirds(ctx, g, now) {
  ctx.strokeStyle = "#33404f";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (var i = 0; i < g.birds.length; i++) {
    var b = g.birds[i];
    if (b.x < g.camX - 80 || b.x > g.camX + VIEW_W + 80) continue;
    var flap = Math.sin(now / 130 + b.phase) * 8;
    ctx.beginPath();
    ctx.moveTo(b.x - 17, b.y - flap);
    ctx.quadraticCurveTo(b.x - 6, b.y + 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 6, b.y + 4, b.x + 17, b.y - flap);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y + 1, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = "#33404f";
    ctx.fill();
  }
}

function drawParticles(ctx, g) {
  for (var i = 0; i < g.particles.length; i++) {
    var p = g.particles[i];
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSkiff(ctx, g, now) {
  var p = g.plane;
  if (g.screen === "lost") return;
  var blink = p.invuln > 0 && Math.floor(now / 90) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(1.28, 1.28);
  ctx.globalAlpha = blink ? 0.35 : 1;

  /* Canvas wing, cream with a red tip, seen from the side. */
  ctx.beginPath();
  ctx.moveTo(-48, -2);
  ctx.quadraticCurveTo(-6, -40, 54, -14);
  ctx.quadraticCurveTo(16, -6, -40, 4);
  ctx.closePath();
  ctx.fillStyle = "#f2d492";
  ctx.fill();
  ctx.strokeStyle = "#6e5226";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(30, -22);
  ctx.quadraticCurveTo(44, -19, 54, -14);
  ctx.quadraticCurveTo(42, -8, 28, -7);
  ctx.closePath();
  ctx.fillStyle = "#e4572e";
  ctx.fill();

  /* Wooden hull like a little boat, brass nose. */
  ctx.beginPath();
  ctx.moveTo(-38, 2);
  ctx.quadraticCurveTo(0, 20, 44, 4);
  ctx.quadraticCurveTo(48, 0, 42, -4);
  ctx.lineTo(-30, -4);
  ctx.quadraticCurveTo(-40, -2, -38, 2);
  ctx.closePath();
  ctx.fillStyle = "#9a6a3f";
  ctx.fill();
  ctx.strokeStyle = "#5f4023";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(44, 0, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#f6c453";
  ctx.fill();

  /* Tail fin and fluttering pennant. */
  ctx.beginPath();
  ctx.moveTo(-34, -2);
  ctx.lineTo(-48, -24);
  ctx.lineTo(-30, -22);
  ctx.closePath();
  ctx.fillStyle = "#e4572e";
  ctx.fill();
  var wave = Math.sin(now / 90) * 4;
  ctx.beginPath();
  ctx.moveTo(-48, -24);
  ctx.quadraticCurveTo(-62, -26 + wave, -72, -20 + wave);
  ctx.quadraticCurveTo(-60, -16, -46, -17);
  ctx.closePath();
  ctx.fillStyle = "#2e86ab";
  ctx.fill();

  /* Pilot with scarf streaming in the slipstream. */
  ctx.beginPath();
  ctx.arc(6, -12, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#f2c49b";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, -15, 8, Math.PI, Math.PI * 2);
  ctx.fillStyle = "#6b4a2f";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(-22, -12 + wave, -38, -6 + wave * 1.4);
  ctx.quadraticCurveTo(-20, -2, 2, -3);
  ctx.closePath();
  ctx.fillStyle = "#c0392b";
  ctx.fill();

  /* Struts. */
  ctx.strokeStyle = "#5f4023";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.lineTo(-8, -18);
  ctx.moveTo(20, -4);
  ctx.lineTo(14, -17);
  ctx.stroke();
  ctx.restore();

  /* Slipstream streaks when she is moving fast. */
  if (g.screen === "flying" && p.vx > 300) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var i = 0; i < 4; i++) {
      var sy = p.y - 18 + i * 12 + Math.sin(now / 70 + i) * 3;
      var len = 34 + (p.vx - 300) * 0.12;
      ctx.moveTo(p.x - 52, sy);
      ctx.lineTo(p.x - 52 - len, sy);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = "rgba(18,24,42," + (alpha || 0.72) + ")";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(243,233,210,0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, g, level, now) {
  if (g.screen === "title") return;
  panel(ctx, 18, 16, 430, 104);
  ctx.fillStyle = "#f3e9d2";
  ctx.textAlign = "left";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText(level.name + "  ·  valley " + (g.levelIndex + 1) + " of 3", 36, 46);
  ctx.font = "17px Georgia, serif";
  ctx.fillText("Score " + g.score + "    Hoops " + g.hoopsDone + "/" +
    g.hoops.length + "    Motes " + g.motesGot, 36, 74);
  var secs = Math.floor(g.levelTime);
  var par = level.parSeconds;
  ctx.fillStyle = secs <= par ? "#bfe3b4" : "#f2b8a0";
  ctx.fillText("Time " + secs + "s  (par " + par + "s)", 36, 100);

  /* Hull hearts and climb-energy bar, top right. */
  panel(ctx, VIEW_W - 318, 16, 300, 104);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("Hull", VIEW_W - 298, 46);
  for (var i = 0; i < 3; i++) {
    heart(ctx, VIEW_W - 228 + i * 38, 40, i < g.plane.hull);
  }
  ctx.fillStyle = "#f3e9d2";
  ctx.fillText("Lift", VIEW_W - 298, 82);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(VIEW_W - 238, 68, 196, 15);
  var liftFrac = clamp(g.plane.energy / 100, 0, 1);
  ctx.fillStyle = liftFrac > 0.25 ? "#f6c453" : "#e4572e";
  ctx.fillRect(VIEW_W - 238, 68, 196 * liftFrac, 15);
  ctx.strokeStyle = "rgba(243,233,210,0.6)";
  ctx.lineWidth = 1;
  ctx.strokeRect(VIEW_W - 238, 68, 196, 15);
  ctx.fillStyle = "#cfd8ef";
  ctx.font = "italic 14px Georgia, serif";
  ctx.fillText(g.inThermal ? "rising air — lift refilling"
    : "climbing spends lift; thermals refill it", VIEW_W - 298, 106);

  /* Valley progress ribbon along the bottom. */
  var rx = 190, rw = VIEW_W - 380, ry = VIEW_H - 34;
  panel(ctx, rx - 16, ry - 22, rw + 32, 46, 0.6);
  ctx.strokeStyle = "rgba(243,233,210,0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx + rw, ry);
  ctx.stroke();
  for (var h = 0; h < g.hoops.length; h++) {
    var hx = rx + rw * (g.hoops[h].x / level.length);
    ctx.beginPath();
    ctx.arc(hx, ry, h === g.nextHoop ? 8 : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = g.hoops[h].done ? "#8fce9b"
      : (h === g.nextHoop ? "#f6c453" : "#aab6cc");
    ctx.fill();
  }
  var px = rx + rw * clamp(g.plane.x / level.length, 0, 1);
  ctx.beginPath();
  ctx.moveTo(px, ry - 13);
  ctx.lineTo(px + 11, ry);
  ctx.lineTo(px, ry + 13);
  ctx.lineTo(px - 11, ry);
  ctx.closePath();
  ctx.fillStyle = "#e4572e";
  ctx.fill();
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "bold 15px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText("strip →", rx + rw, ry - 12);
  ctx.textAlign = "left";
  ctx.fillText("launch", rx, ry - 12);

  if (g.message && now < g.messageUntil) {
    ctx.save();
    ctx.globalAlpha = clamp((g.messageUntil - now) / 500, 0, 1);
    panel(ctx, VIEW_W / 2 - 330, 128, 660, 56, 0.62);
    ctx.fillStyle = "#fff7dd";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(g.message, VIEW_W / 2, 168);
    ctx.restore();
  }
  if (g.plane.stalled && g.screen === "flying") {
    ctx.fillStyle = "#ff9d7a";
    ctx.font = "bold 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("STALL — dive to regain speed!", VIEW_W / 2, 210);
  }
}

function heart(ctx, x, y, full) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-15, -4, -8, -16, 0, -7);
  ctx.bezierCurveTo(8, -16, 15, -4, 0, 10);
  ctx.closePath();
  ctx.fillStyle = full ? "#e4572e" : "rgba(255,255,255,0.18)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243,233,210,0.7)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

function bigTitle(ctx, text, y, size, color) {
  ctx.fillStyle = color || "#fff7dd";
  ctx.font = "bold " + size + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(text, VIEW_W / 2, y);
}

function drawTitle(ctx, g, now) {
  panel(ctx, 290, 96, 700, 470, 0.66);
  bigTitle(ctx, "THERMAL SKIFF", 196, 74);
  ctx.fillStyle = "#f6c453";
  ctx.font = "italic 26px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("ride the rising air home", VIEW_W / 2, 238);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "20px Georgia, serif";
  var lines = [
    "Three valleys, one canvas wing, no engine worth the name.",
    "Thread the brass hoops in order, gather sun motes,",
    "spend your lift wisely and refill it in the pale thermals,",
    "then set her down gently on the striped strip.",
    "",
    "Hold W / Space or press the sky to climb · S dives",
    "A brakes, D throttles · P pauses · M mutes",
    "Storm clouds and rock spires cost hull. So does landing hard."
  ];
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], VIEW_W / 2, 292 + i * 31);
  }
  var pulse = 0.7 + 0.3 * Math.sin(now / 300);
  ctx.save();
  ctx.globalAlpha = pulse;
  bigTitle(ctx, "Press Launch or Enter to fly", 540, 28, "#ffe9a8");
  ctx.restore();
}

function drawIntro(ctx, g, level) {
  panel(ctx, 340, 210, 600, 250, 0.78);
  bigTitle(ctx, level.name, 292, 52);
  ctx.fillStyle = "#f6c453";
  ctx.font = "italic 23px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(level.motto, VIEW_W / 2, 334);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "20px Georgia, serif";
  ctx.fillText(g.hoops.length + " hoops · par " + level.parSeconds +
    "s · wind " + (level.wind === 0 ? "calm"
      : (level.wind > 0 ? "behind you" : "against you")),
    VIEW_W / 2, 378);
  bigTitle(ctx, "Enter / tap to launch", 428, 25, "#ffe9a8");
}

function drawPaused(ctx, g) {
  panel(ctx, 440, 270, 400, 170, 0.8);
  bigTitle(ctx, "Paused", 345, 46);
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("P or Launch resumes · R restarts the valley", VIEW_W / 2, 392);
}

function drawLanded(ctx, g, level) {
  panel(ctx, 330, 190, 620, 320, 0.8);
  bigTitle(ctx, "Touchdown!", 272, 54, "#bfe3b4");
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "22px Georgia, serif";
  ctx.textAlign = "center";
  var lines = [
    level.name + " crossed in " + Math.floor(g.levelTime) +
      "s (par " + level.parSeconds + "s)",
    "Hoops " + g.hoopsDone + "/" + g.hoops.length +
      " · Motes " + g.motesGot + " · Hull left " + g.plane.hull,
    "Valley bonus +" + g.lastBonus + " · Score " + g.score
  ];
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], VIEW_W / 2, 330 + i * 38);
  }
  bigTitle(ctx, g.levelIndex < 2 ? "Enter for the next valley"
    : "Enter to finish the journey", 472, 26, "#ffe9a8");
}

function drawLost(ctx, g, level) {
  panel(ctx, 330, 200, 620, 300, 0.82);
  bigTitle(ctx, "Down in " + level.name, 282, 50, "#f2b8a0");
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "22px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(g.lostReason || "The valley keeps the skiff.",
    VIEW_W / 2, 342);
  ctx.fillText("Score " + g.score + " · Hoops " + g.hoopsDone + "/" +
    g.hoops.length + " · Motes " + g.motesGot, VIEW_W / 2, 388);
  bigTitle(ctx, "Enter to try the valley again", 458, 26, "#ffe9a8");
}

function drawWon(ctx, g) {
  panel(ctx, 300, 170, 680, 360, 0.82);
  bigTitle(ctx, "Home before dark", 256, 58, "#ffe9a8");
  ctx.fillStyle = "#f3e9d2";
  ctx.font = "23px Georgia, serif";
  ctx.textAlign = "center";
  var lines = [
    "All three valleys crossed under canvas and rising air.",
    "Final score " + g.score,
    "Hoops threaded " + g.totalHoops + " · Motes gathered " + g.totalMotes,
    "Total flying time " + Math.floor(g.totalTime) + "s"
  ];
  for (var i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], VIEW_W / 2, 322 + i * 40);
  }
  bigTitle(ctx, "Enter to fly the whole route again", 492, 26, "#bfe3b4");
}
