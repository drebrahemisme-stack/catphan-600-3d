'use strict';

/* ==========================================================================
   Catphan® 600 — Scene Renderer & Animation Loop
   حلقة الرسم، إدارة الحالة، الظل الأرضي، خيط اللوحة، الغلاف الديناميكي
   ========================================================================== */

/* ---------- 1) ظل أرضي ناعم أسفل الفانتوم ---------- */
function drawSoftGroundShadow() {
  const shadowCenter = transformView({ x: 0, y: PHANTOM_R + 38, z: 0 });
  const shadowProj = project(shadowCenter);
  const rx = 180 * state.zoom * shadowProj.scale;
  const ry = 38 * state.zoom * shadowProj.scale;

  renderQueue.push({
    depth: -9999,
    draw: function () {
      try {
        ctx.save();
        const grad = ctx.createRadialGradient(
          shadowProj.sx, shadowProj.sy, rx * 0.1,
          shadowProj.sx, shadowProj.sy, rx
        );
        grad.addColorStop(0, 'rgba(15, 23, 42, 0.11)');
        grad.addColorStop(0.65, 'rgba(100, 116, 139, 0.04)');
        grad.addColorStop(1, 'rgba(100, 116, 139, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(shadowProj.sx, shadowProj.sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } catch (_) {}
    }
  });
}

/* ---------- 2) خيط يربط اللوحة بالعنصر المحدد ---------- */
function drawPanelThread() {
  if (!state.panel.open || !state.panel.targetWorldPos) return;

  const worldPos = state.panel.targetWorldPos;
  const vPos = transformView(worldPos);
  const pPos = project(vPos);

  let startX, startY;

  if (state.panel.isSheet) {
    // موبايل: الخيط من أعلى الـ bottom sheet
    const panelH = (state.panel.sheetHeight / 100) * height;
    startX = width * 0.5;
    startY = height - panelH;
  } else {
    // ديسكتوب: الخيط من حافة اللوحة الجانبية
    const panelW = getPanelWidth();
    const isRight = state.panel.side === 'right';
    startX = isRight ? (width - panelW - 12) : (panelW + 12);
    startY = 120;
  }

  renderQueue.push({
    depth: -9998,
    draw: function () {
      try {
        ctx.save();
        let ctrl1X, ctrl1Y, ctrl2X, ctrl2Y;

        if (state.panel.isSheet) {
          ctrl1X = startX;
          ctrl1Y = startY - 80;
          ctrl2X = pPos.sx;
          ctrl2Y = pPos.sy + 80;
        } else {
          ctrl1X = startX + (pPos.sx > startX ? 80 : -80);
          ctrl1Y = startY;
          ctrl2X = pPos.sx;
          ctrl2Y = pPos.sy - 90;
        }

        // خط عريض شفاف
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.18)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, pPos.sx, pPos.sy);
        ctx.stroke();

        // خط رفيع واضح
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, pPos.sx, pPos.sy);
        ctx.stroke();

        // نقطة الطرف (عند العنصر)
        ctx.beginPath();
        ctx.arc(pPos.sx, pPos.sy, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // نقطة البداية (عند اللوحة)
        ctx.beginPath();
        ctx.arc(startX, startY, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      } catch (_) {}
    }
  });
}

/* ---------- 3) تحديث الحالة كل إطار ---------- */
function updateState(dt) {
  // تدوير تلقائي (يتوقف أثناء السحب أو فتح اللوحة)
  if (state.autoRotate && !state.dragging && !state.panel.open) {
    state.yaw += dt * 0.42;
    if (typeof updateAngleInputs === 'function') updateAngleInputs();
  }

  // انتقالات ناعمة
  state.zoom    += (state.targetZoom    - state.zoom)    * Math.min(1, dt * 10);
  state.explode += (state.targetExplode - state.explode) * Math.min(1, dt * 8);
  state.panX    += (state.targetPanX    - state.panX)    * Math.min(1, dt * 6);
  state.panY    += (state.targetPanY    - state.panY)    * Math.min(1, dt * 6);
  state.pulseTime += dt;

  // تحديث عدّاد الزوم
  const zoomReadout = document.getElementById('zoom-readout');
  if (zoomReadout) zoomReadout.textContent = Math.round(state.zoom * 100) + '%';

  // رفع الشريحة المختارة
  Object.keys(state.liftAmounts).forEach(function (key) {
    const targetLift = (state.selectedMod === key) ? 1.0 : 0.0;
    state.liftAmounts[key] += (targetLift - state.liftAmounts[key]) * Math.min(1, dt * 7.5);
  });
}

/* ---------- 4) حساب الرفع الديناميكي (حل مشكلة الموبايل) ---------- */
/* على الموبايل: الرفع يعتمد على ارتفاع الشاشة، بحد أقصى ~130px
   على الديسكتوب: الرفع الأصلي 200px */
function getDynamicLift() {
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  if (minDim < 700) {
    // موبايل: رفع أقل بكثير
    return Math.max(90, Math.min(130, height * 0.14));
  }
  // ديسكتوب
  return 200;
}

/* ---------- 5) رسم المشهد الكامل ---------- */
function renderScene() {
  if (!ctx) return;
  try {
    if (width < 200 || height < 200) resizeCanvas();

    ctx.clearRect(0, 0, width, height);
    renderQueue.length = 0;
    hitTargets = [];

    // الظل الأرضي (أسفل كل شيء)
    drawSoftGroundShadow();

    const hasSelection = state.selectedMod !== 'all';
    const shellAlpha = hasSelection ? 0.36 : 0.88;

    // زد span الغلاف لو فيه explode
    const zSpan = 106 + state.explode * 46;
    buildOuterPMMAShell(zSpan, shellAlpha);

    // رفع ديناميكي حسب الجهاز
    const dynamicLift = getDynamicLift();

    // رسم الوحدات بالترتيب
    MODULE_ORDER.forEach(function (key, idx) {
      // فك (Explode): توزيع رأسي
      const explodeOffset = (idx - 2) * 34 * state.explode;
      const lift = state.liftAmounts[key];
      const elevatedY = -lift * dynamicLift;
      const ox = 0;
      const oy = elevatedY;
      const oz = MODULE_Z[key] + explodeOffset;

      // شفافية الوحدة غير المختارة
      const modAlpha = (hasSelection && state.selectedMod !== key) ? 0.15 : 1.0;

      // استدعاء دالة البناء المناسبة
      const builder = MODULE_BUILDERS[key];
      if (builder) builder(ox, oy, oz, modAlpha);

      // خط الرفع + بطاقة الاسم
      if (lift > 0.1) drawTierGuide(key, ox, oy, oz, 0);
      if (lift > 0.35) drawPulledOutLabel3D(key, ox, oy, oz);
    });

    // خيط اللوحة (يُرسم فوق كل شيء تقريبًا)
    drawPanelThread();

    // ترتيب الرسومات حسب العمق (Painter's algorithm)
    renderQueue.sort(function (a, b) { return a.depth - b.depth; });
    for (let i = 0; i < renderQueue.length; i++) {
      renderQueue[i].draw();
    }
  } catch (err) {
    showError('حدث خطأ أثناء رسم المجسم: ' + err.message);
  }
}

/* ---------- 6) حلقة العرض ---------- */
let lastTime = performance.now();

function loop(now) {
  try {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    updateState(dt);
    renderScene();
  } catch (err) {
    showError('خطأ في حلقة العرض: ' + err.message);
  }
  requestAnimationFrame(loop);
}

/* ---------- 7) خريطة بُناة الوحدات ---------- */
/* معرّفة هنا بعد تعريف كل الدوال في modules.js (نفس الملف المحمّل قبل ده) */
const MODULE_BUILDERS = {
  ctp404: buildModuleCTP404,
  ctp528: buildModuleCTP528,
  ctp515: buildModuleCTP515,
  ctp486: buildModuleCTP486,
  ctp591: buildModuleCTP591
};

/* ---------- 8) عرض الأخطاء ---------- */
function showError(msg) {
  const errEl = document.getElementById('error-banner');
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}
