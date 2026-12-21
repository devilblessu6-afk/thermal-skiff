"use strict";
/* Thermal Skiff — the three valleys.
   Each level is a long side-scrolling valley flown left to right.
   The terrain is a sum of seeded sine ridges, so a level is fully
   described by its seed and ridge recipe; hoops, motes, thermals,
   birds and storm clouds are scattered from the same seed in
   main.js, which keeps every run of a valley identical and fair. */

var VIEW_W = 1280;
var VIEW_H = 720;

var LEVELS = [
  {
    name: "Dawn Coast",
    motto: "First light, gentle air, the sea below.",
    seed: 20261221,
    length: 8600,
    parSeconds: 75,
    skyTop: "#7fb2dd",
    skyMid: "#cfe3ee",
    skyLow: "#f7d9a8",
    sunX: 0.78,
    sunY: 0.30,
    sunColor: "#fff3c4",
    farRidge: "#8aa7c4",
    nearRidge: "#5d7f9e",
    groundTop: "#7fae6d",
    groundLow: "#46683f",
    cliff: "#6b7f6a",
    water: "#4d86b8",
    baseGround: 618,
    ridgeAmp: 46,
    ridgeFreq: 0.0016,
    spires: 5,
    hoops: 6,
    motes: 26,
    thermals: 6,
    birds: 4,
    storms: 2,
    wind: 0
  },
  {
    name: "Noon Canyon",
    motto: "Hot rock, tall thermals, narrow walls.",
    seed: 11235813,
    length: 9800,
    parSeconds: 85,
    skyTop: "#5fa8d8",
    skyMid: "#a8d4ec",
    skyLow: "#f2e3b3",
    sunX: 0.50,
    sunY: 0.16,
    sunColor: "#fffbe0",
    farRidge: "#c49a72",
    nearRidge: "#a9764f",
    groundTop: "#c98d54",
    groundLow: "#7c4f2c",
    cliff: "#96683c",
    water: "#5d97a8",
    baseGround: 640,
    ridgeAmp: 88,
    ridgeFreq: 0.0021,
    spires: 9,
    hoops: 8,
    motes: 32,
    thermals: 8,
    birds: 6,
    storms: 3,
    wind: -14
  },
  {
    name: "Dusk Highlands",
    motto: "Last light. Ride it home or walk.",
    seed: 987654,
    length: 11000,
    parSeconds: 95,
    skyTop: "#3d4470",
    skyMid: "#8a5f7d",
    skyLow: "#f0a56b",
    sunX: 0.16,
    sunY: 0.52,
    sunColor: "#ffd9a0",
    farRidge: "#5b5578",
    nearRidge: "#453f5e",
    groundTop: "#5e6b52",
    groundLow: "#333d30",
    cliff: "#4c4a5e",
    water: "#3e5a78",
    baseGround: 628,
    ridgeAmp: 72,
    ridgeFreq: 0.0019,
    spires: 11,
    hoops: 9,
    motes: 36,
    thermals: 9,
    birds: 8,
    storms: 5,
    wind: 18
  }
];

/* Small deterministic generator (mulberry32) so a valley's layout
   never changes between attempts or screenshots. */
function makeRng(seed) {
  var state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    var t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Height of the ground surface (a y coordinate) at world x.
   Two sine octaves plus a flattened apron at the launch meadow
   (left end) and the landing strip (right end) so both ends of
   every valley are honest, readable ground. */
function groundY(level, x) {
  var f = level.ridgeFreq;
  var y = level.baseGround
    - Math.sin(x * f + level.seed % 17) * level.ridgeAmp
    - Math.sin(x * f * 2.7 + 1.3) * level.ridgeAmp * 0.38
    - Math.sin(x * f * 6.1 + 4.0) * 9;
  var launch = smoothstep(0, 900, x);
  var landing = smoothstep(level.length - 1100, level.length - 250, x);
  var flat = level.baseGround + 34;
  y = flat + (y - flat) * launch;
  y = y + (flat - y) * landing;
  return y;
}

function smoothstep(a, b, x) {
  var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}
