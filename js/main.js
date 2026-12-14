'use strict';

/* ==========================================================================
   Catphan® 600 — Main Entry
   تهيئة الكانفس، الحالة العامة، بدء الحلقة، Credit (Made by)
   ========================================================================== */

/* ---------- 1) مراجع الكانفس ---------- */
const canvas = document.getElementById('scene-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;

/* ---------- 2) أبعاد الشاشة ---------- */
let width = 360;
let height = 640;
let dpr = 1;

/* ---------- 3) المخازن العالمية ---------- */
let hitTargets = [];
const renderQueue = [];

/* ---------- 4) الحالة العامة (تم تعديل الزوايا لـ 10 درجات) ---------- */
const state = {
  /* الزاوية الافتراضية: 10 درجات لليسار، و0 للبيتش */
  yaw: 10 * Math.PI / 180,
  pitch: 0,
  
  /* أضفنا أهداف الزوايا للحركة الناعمة (12 o'clock) */
  targetYaw: 10 * Math.PI / 180,
  targetPitch: 0,
  
  zoom: 1.0,
  targetZoom: 1.0,
  autoRotate: false,
  explode: 0.0,
  targetExplode: 0.0,
  selectedMod: 'all',
  selectedSubItem: null,
  hoveredSubItem: null,
  panX: 0,
  targetPanX: 0,
  panY: 0,
  targetPanY: 0,
  liftAmounts: {
    ctp404: 0,
    ctp528: 0,
    ctp515: 0,
    ctp486: 0,
    ctp591: 0
  },
  dragging: false,
  lastX: 0,
  lastY: 0,
  dragMoved: false,
  pinchDist: null,
  pulseTime: 0,
  panel: {
    open: false,
    side: 'right',
    targetWorldPos: null,
    targetHit: null,
    isSheet: false,
    sheetHeight: 45,
    isDraggingSheet: false
  }
};

/* ---------- 5) ضبط أبعاد الكانفس ---------- */
function resizeCanvas() {
  try {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width || window.innerWidth || 360));
    const h = Math.max(240, Math.floor(rect.height || window.innerHeight || 640));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = w;
    height = h;
    canvas.width = Math.max(240, Math.floor(w * dpr));
    canvas.height = Math.max(240, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  } catch (err) {
    if (typeof showError === 'function') showError('تعذر ضبط أبعاد لوحة الرسم: ' + err.message);
  }
}

/* ---------- 6) Credit (Made by) ---------- */
(function injectCredit() {
  if (document.getElementById('site-credit')) return;

  const style = document.createElement('style');
  style.textContent = [
    '#site-credit {',
    '  position: fixed;',
    '  bottom: 12px;',
    '  left: 12px;',
    '  z-index: 11;',
    '  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;',
    '  font-size: 11px;',
    '  font-weight: 600;',
    '  color: #475569;',
    '  padding: 5px 11px;',
    '  background: rgba(255, 255, 255, 0.68);',
    '  backdrop-filter: blur(10px);',
    '  -webkit-backdrop-filter: blur(10px);',
    '  border: 1px solid rgba(255, 255, 255, 0.85);',
    '  border-radius: 999px;',
    '  box-shadow: 2px 2px 8px rgba(197, 208, 220, 0.55);',
    '  display: flex;',
    '  align-items: center;',
    '  gap: 6px;',
    '  pointer-events: auto;',
    '  user-select: none;',
    '  transition: transform 0.18s ease, box-shadow 0.18s ease;',
    '  white-space: nowrap;',
    '}',
    '#site-credit:hover {',
    '  transform: translateY(-2px);',
    '  box-shadow: 3px 4px 12px rgba(2, 132, 199, 0.25);',
    '}',
    '#site-credit .credit-label {',
    '  color: #94a3b8;',
    '  font-weight: 500;',
    '}',
    '#site-credit a {',
    '  color: #0284c7;',
    '  text-decoration: none;',
    '  font-weight: 700;',
    '  transition: color 0.15s ease;',
    '}',
    '#site-credit a:hover {',
    '  color: #0d9488;',
    '  text-decoration: underline;',
    '}',
    '#site-credit .credit-dot {',
    '  color: #cbd5e1;',
    '  font-size: 14px;',
    '  line-height: 1;',
    '}',
    '@media (max-width: 600px) {',
    '  #site-credit {',
    '    bottom: 2px;',
    '    left: 6px;',
    '    font-size: 8.5px;',
    '    padding: 2px 7px;',
    '    gap: 3px;',
    '    opacity: 0.82;',
    '  }',
    '  #site-credit:hover { opacity: 1; }',
    '  #site-credit .credit-dot { display: none; }',
    '  #site-credit .credit-label { font-size: 7.5px; }',
    '}'
  ].join('\n');
  document.head.appendChild(style);

  const el = document.createElement('footer');
  el.id = 'site-credit';
  el.setAttribute('aria-label', 'Credit');
  el.innerHTML =
    '<span class="credit-label">Made by</span>' +
    '<a href="https://www.linkedin.com/in/YOUR-LINKEDIN-USERNAME" target="_blank" rel="noopener noreferrer">Medical Physicist Ebrahem Nagy</a>' +
    '<span class="credit-dot">·</span>' +
    '<a href="https://github.com/YOUR-GITHUB-USERNAME" target="_blank" rel="noopener noreferrer">GitHub</a>';
  document.body.appendChild(el);
})();

/* ---------- 7) بدء التشغيل ---------- */
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
updateAngleInputs();
requestAnimationFrame(loop);
