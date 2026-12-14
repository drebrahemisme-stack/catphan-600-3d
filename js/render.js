'use strict';

/* ==========================================================================
   Catphan® 600 — Scene Renderer & Animation Loop
   ========================================================================== */

/* ---------- 1) ظل أرضي ناعم ---------- */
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
        const grad = ctx.createRadialGradient(shadowProj.sx, shadowProj.sy, rx * 0.1, shadowProj.sx, shadowProj.sy, rx);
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

/* ---------- 2) خيط اللوحة ---------- */
function drawPanelThread() {
  if (!state.panel.open || !state.panel.targetWorldPos) return;

  const worldPos = state.panel.targetWorldPos;
  const vPos = transformView(worldPos);
  const pPos = project(vPos);
  let startX, startY;

  if (state.panel.isSheet) {
    startX = width * 0.5;
    startY = height - (state.panel.sheetHeight / 100) * height;
  } else {
    const panelW = getPanelWidth();
    startX = state.panel.side === 'right' ? (width - panelW - 12) : (panelW + 12);
    startY = 120;
  }

  renderQueue.push({
    depth: -9998,
    draw: function () {
      try {
        ctx.save();
        let ctrl1X = startX + (pPos.sx > startX ? 80 : -80);
        let ctrl1Y = startY;
        let ctrl2X = pPos.sx;
        let ctrl2Y = pPos.sy - 90;

        if (state.panel.isSheet) {
          ctrl1X = startX; ctrl1Y = startY - 80;
          ctrl2X = pPos.sx; ctrl2Y = pPos.sy + 80;
        }

        ctx.strokeStyle = 'rgba(2, 132, 199, 0.18)';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, pPos.sx, pPos.sy); ctx.stroke();

        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(ctrl1X, ctrl1Y, ctrl2X, ctrl2Y, pPos.sx, pPos.sy); ctx.stroke();

        [ [pPos.sx, pPos.sy, 5], [startX, startY, 4] ].forEach(function(pt) {
          ctx.beginPath(); ctx.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2);
          ctx.fillStyle = '#0284c7'; ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
        });
        ctx.restore();
      } catch (_) {}
    }
  });
}

/* ---------- 3) تحديث الحالة (مع الحركة الناعمة) ---------- */
function updateState(dt) {
  if (state.autoRotate && !state.dragging && !state.panel.open) {
    state.targetYaw += dt * 0.42;
  }

  /* 💡 السحر هنا: اللف الناعم (Smooth Interpolation) */
  state.yaw += (state.targetYaw - state.yaw) * Math.min(1, dt * 6);
  state.pitch += (state.targetPitch - state.pitch) * Math.min(1, dt * 6);

  if (typeof updateAngleInputs === 'function') updateAngleInputs();

  state.zoom    += (state.targetZoom    - state.zoom)    * Math.min(1, dt * 10);
  state.explode += (state.targetExplode - state.explode) * Math.min(1, dt * 8);
  state.panX    += (state.targetPanX    - state.panX)    * Math.min(1, dt * 6);
  state.panY    += (state.targetPanY    - state.panY)    * Math.min(1, dt * 6);
  state.pulseTime += dt;

  const zoomReadout = document.getElementById('zoom-readout');
  if (zoomReadout) zoomReadout.textContent = Math.round(state.zoom * 100) + '%';

  Object.keys(state.liftAmounts).forEach(function (key) {
    const targetLift = (state.selectedMod === key) ? 1.0 : 0.0;
    state.liftAmounts[key] += (targetLift - state.liftAmounts[key]) * Math.min(1, dt * 7.5);
  });
}

function getDynamicLift() {
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  return (minDim < 700) ? Math.max(90, Math.min(130, height * 0.14)) : 200;
}

/* ---------- 4) رسم المشهد ---------- */
function renderScene() {
  if (!ctx) return;
  try {
    if (width < 200 || height < 200) resizeCanvas();
    ctx.clearRect(0, 0, width, height);
    renderQueue.length = 0;
    hitTargets = [];

    drawSoftGroundShadow();

    const hasSelection = state.selectedMod !== 'all';
    const shellAlpha = hasSelection ? 0.36 : 0.88;
    const zSpan = 106 + state.explode * 46;
    buildOuterPMMAShell(zSpan, shellAlpha);

    const dynamicLift = getDynamicLift();

    MODULE_ORDER.forEach(function (key, idx) {
      const explodeOffset = (idx - 2) * 34 * state.explode;
      const lift = state.liftAmounts[key];
      const ox = 0;
      const oy = -lift * dynamicLift;
      const oz = MODULE_Z[key] + explodeOffset;

      const modAlpha = (hasSelection && state.selectedMod !== key) ? 0.15 : 1.0;
      const builder = MODULE_BUILDERS[key];
      if (builder) builder(ox, oy, oz, modAlpha);

      if (lift > 0.1) drawTierGuide(key, ox, oy, oz, 0);
      if (lift > 0.35) drawPulledOutLabel3D(key, ox, oy, oz);
    });

    drawPanelThread();

    renderQueue.sort(function (a, b) { return a.depth - b.depth; });
    for (let i = 0; i < renderQueue.length; i++) renderQueue[i].draw();
  } catch (err) {
    showError('حدث خطأ أثناء رسم المجسم: ' + err.message);
  }
}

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

const MODULE_BUILDERS = {
  ctp404: buildModuleCTP404,
  ctp528: buildModuleCTP528,
  ctp515: buildModuleCTP515,
  ctp486: buildModuleCTP486,
  ctp591: buildModuleCTP591
};

function showError(msg) {
  const errEl = document.getElementById('error-banner');
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.style.display = 'block';
}
