'use strict';

/* ==========================================================================
   Catphan® 600 — Math & Projection
   رياضيات المتجهات، الدوران (Yaw/Pitch)، الإسقاط المتعامد، التظليل
   ========================================================================== */

/* ---------- 1) متجهات 3D أساسية ---------- */
function normalize3(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot3(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub3(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add3(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale3(v, s) {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function cross3(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/* ---------- 2) اتجاه الإضاءة (ثابت عالمي) ---------- */
const LIGHT_DIR = normalize3({ x: 0.42, y: -0.74, z: 0.52 });

/* ---------- 3) تحويل نقطة من فضاء العالم لفضاء العرض (Yaw ثم Pitch) ---------- */
/* يستخدم state.yaw و state.pitch — معرّفة في main.js */
function transformView(pt) {
  const cosY = Math.cos(state.yaw);
  const sinY = Math.sin(state.yaw);
  const x1 = pt.x * cosY + pt.z * sinY;
  const z1 = -pt.x * sinY + pt.z * cosY;

  const cosP = Math.cos(state.pitch);
  const sinP = Math.sin(state.pitch);
  const y2 = pt.y * cosP - z1 * sinP;
  const z2 = pt.y * sinP + z1 * cosP;

  return { x: x1, y: y2, z: z2 };
}

/* ---------- 4) الإسقاط المتعامد على الشاشة ---------- */
/* يستخدم state.zoom, state.panX, state.panY, width, height */
function project(vPt) {
  const minDim = Math.max(240, Math.min(width, height));
  const scale = (minDim / 560) * 1.18 * state.zoom;

  const centerX = width * 0.5 + state.panX;
  const centerY = height * (height > width ? 0.47 : 0.49) + state.panY;

  return {
    sx: centerX + vPt.x * scale,
    sy: centerY + vPt.y * scale,
    scale: scale,
    depth: vPt.z
  };
}

/* ---------- 5) تظليل لون حسب اتجاه السطح ---------- */
function shadeColor(rgb, normal, ambient, diffuse, specPower, specStrength) {
  const nDotL = Math.max(0, dot3(normal, LIGHT_DIR));
  const halfVec = normalize3({ x: LIGHT_DIR.x, y: LIGHT_DIR.y, z: LIGHT_DIR.z + 1.0 });
  const spec = Math.pow(Math.max(0, dot3(normal, halfVec)), specPower) * specStrength;
  const factor = ambient + diffuse * nDotL + spec;
  const r = Math.min(255, Math.max(0, Math.round(rgb[0] * factor)));
  const g = Math.min(255, Math.max(0, Math.round(rgb[1] * factor)));
  const b = Math.min(255, Math.max(0, Math.round(rgb[2] * factor)));
  return `rgb(${r}, ${g}, ${b})`;
}

/* ---------- 6) بناء إطار محلي (translate) ---------- */
function makeFrame(ox, oy, oz) {
  return function (lx, ly, lz) {
    return { x: ox + lx, y: oy + ly, z: oz + lz };
  };
}

/* ---------- 7) دوال المسافة ---------- */
function dist2D(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/* ---------- 8) تحويل الدرجات للراديان والعكس ---------- */
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function degToRad(d) { return d * DEG2RAD; }
function radToDeg(r) { return r * RAD2DEG; }

/* ---------- 9) مناطق الأمان على الشاشة (حل مشكلة الموبايل) ---------- */
/* ترجع الحدود الآمنة (top/bottom) اللي مش بتغطيها الـ UI panels */
function getSafeScreenRect() {
  // header ثابت فوق ~ 52px + callout ~ 30px = 82px
  const safeTop = 92;
  // bottom dock ~ 140px على الموبايل، 130px على الديسكتوب
  const dockH = Math.min(window.innerWidth, window.innerHeight) < 700 ? 160 : 140;
  const safeBottom = height - dockH;
  return { safeTop: safeTop, safeBottom: safeBottom };
}

/* ---------- 10) توافق: roundRect مضمون على المتصفحات القديمة ---------- */
if (typeof CanvasRenderingContext2D !== 'undefined' &&
    typeof CanvasRenderingContext2D.prototype.roundRect !== 'function') {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
    else r = { tl: r.tl || 0, tr: r.tr || 0, br: r.br || 0, bl: r.bl || 0 };
    this.beginPath();
    this.moveTo(x + r.tl, y);
    this.lineTo(x + w - r.tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    this.lineTo(x + w, y + h - r.br);
    this.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    this.lineTo(x + r.bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    this.lineTo(x, y + r.tl);
    this.quadraticCurveTo(x, y, x + r.tl, y);
    this.closePath();
    return this;
  };
}
