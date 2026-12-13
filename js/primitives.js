'use strict';

/* ==========================================================================
   Catphan® 600 — Geometry Primitives
   الأشكال الهندسية الأساسية: المضلعات، الأسطوانات، الأقراص، الصناديق،
   الكرات، المنحدرات، الحبيبات الصغيرة
   ========================================================================== */

/* ---------- 1) إضافة مضلع للـ renderQueue (مع إمكانية hit-testing) ---------- */
function enqueuePolygon(pts3, fillStyle, strokeStyle, alpha, depthOverride, meta) {
  if (!Array.isArray(pts3) || pts3.length < 3) return;

  const vPts = pts3.map(transformView);
  const pPts = vPts.map(project);

  let sumZ = 0;
  for (let i = 0; i < vPts.length; i++) sumZ += vPts[i].z;
  const avgZ = depthOverride !== undefined ? depthOverride : sumZ / vPts.length;

  let cx = 0, cy = 0, wx = 0, wy = 0, wz = 0;
  for (let i = 0; i < pPts.length; i++) { cx += pPts[i].sx; cy += pPts[i].sy; }
  for (let i = 0; i < pts3.length; i++) { wx += pts3[i].x; wy += pts3[i].y; wz += pts3[i].z; }
  cx /= pPts.length;
  cy /= pPts.length;
  wx /= pts3.length;
  wy /= pts3.length;
  wz /= pts3.length;

  renderQueue.push({
    depth: avgZ,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha !== undefined ? alpha : 1));
        ctx.beginPath();
        ctx.moveTo(pPts[0].sx, pPts[0].sy);
        for (let i = 1; i < pPts.length; i++) ctx.lineTo(pPts[i].sx, pPts[i].sy);
        ctx.closePath();
        if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); }
        if (strokeStyle) { ctx.strokeStyle = strokeStyle; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.restore();

        if (meta) {
          hitTargets.push({
            id: meta.id,
            modKey: meta.modKey,
            label: meta.label,
            sx: cx, sy: cy,
            radius: meta.radius || 14,
            depth: avgZ,
            worldPos: { x: wx, y: wy, z: wz }
          });
        }
      } catch (_) {}
    }
  });
}

/* ---------- 2) تسجيل hit target مستقل (لا يرسم شيئًا) ---------- */
function registerSubHit(meta, sx, sy, radius, depth, worldPos) {
  hitTargets.push({
    id: meta.id,
    modKey: meta.modKey,
    label: meta.label,
    sx: sx,
    sy: sy,
    radius: radius,
    depth: depth,
    worldPos: worldPos ? { x: worldPos.x, y: worldPos.y, z: worldPos.z } : null
  });
}

/* ---------- 3) أسطوانة (جسم جانبي) ---------- */
function addCylinder(frame, radius, z0, z1, segments, fillFn, strokeStyle, alpha, meta) {
  const segs = Math.max(12, segments || 32);
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const aMid = (a0 + a1) * 0.5;

    const x0 = Math.cos(a0) * radius;
    const y0 = Math.sin(a0) * radius;
    const x1 = Math.cos(a1) * radius;
    const y1 = Math.sin(a1) * radius;

    const p0 = frame(x0, y0, z0);
    const p1 = frame(x1, y1, z0);
    const p2 = frame(x1, y1, z1);
    const p3 = frame(x0, y0, z1);

    const localN = { x: Math.cos(aMid), y: Math.sin(aMid), z: 0 };
    const worldOrigin = frame(0, 0, 0);
    const worldTip = frame(localN.x, localN.y, 0);
    const viewN = normalize3(sub3(transformView(worldTip), transformView(worldOrigin)));

    const fill = typeof fillFn === 'function' ? fillFn(viewN, (z0 + z1) * 0.5) : fillFn;
    enqueuePolygon([p0, p1, p2, p3], fill, strokeStyle, alpha, undefined, i === 0 ? meta : null);
  }
}

/* ---------- 4) قرص مغلق (غطاء علوي/سفلي) ---------- */
function addDiscCap(frame, radius, zPos, segments, isFront, fillFn, overlayDraw, alpha, meta, options) {
  const opts = options || {};
  const segs = Math.max(12, segments || 32);
  const center3 = frame(0, 0, zPos);
  const viewCenter = transformView(center3);
  const projCenter = project(viewCenter);

  const pA = transformView(frame(1, 0, zPos));
  const pB = transformView(frame(0, 1, zPos));
  let nView = cross3(sub3(pA, viewCenter), sub3(pB, viewCenter));
  nView = normalize3(nView);
  if (!isFront) nView = { x: -nView.x, y: -nView.y, z: -nView.z };

  const fill = typeof fillFn === 'function' ? fillFn(nView, zPos) : fillFn;
  const ringPts = [];
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    ringPts.push(frame(Math.cos(ang) * radius, Math.sin(ang) * radius, zPos));
  }
  enqueuePolygon(ringPts, fill, 'rgba(255,255,255,0.28)', alpha, viewCenter.z, meta);

  if (opts.rim !== false) {
    renderQueue.push({
      depth: viewCenter.z + 0.35,
      draw: function () {
        try {
          const r = radius * projCenter.scale;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, (alpha !== undefined ? alpha : 1) * 0.55));
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = Math.max(1, r * 0.04);
          ctx.beginPath();
          ctx.arc(projCenter.sx, projCenter.sy, r * 0.94, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } catch (_) {}
      }
    });
  }

  if (opts.specular !== false) {
    renderQueue.push({
      depth: viewCenter.z + 0.45,
      draw: function () {
        try {
          const r = radius * projCenter.scale;
          if (r < 3) return;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, (alpha !== undefined ? alpha : 1) * 0.42));
          const gx = projCenter.sx + r * 0.32;
          const gy = projCenter.sy - r * 0.32;
          const grad = ctx.createRadialGradient(gx, gy, r * 0.04, gx, gy, r * 0.72);
          grad.addColorStop(0, 'rgba(255,255,255,0.95)');
          grad.addColorStop(0.35, 'rgba(255,255,255,0.3)');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(projCenter.sx, projCenter.sy, r * 0.95, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } catch (_) {}
      }
    });
  }

  if (typeof overlayDraw === 'function') {
    renderQueue.push({
      depth: viewCenter.z + 0.6,
      draw: function () {
        try {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha !== undefined ? alpha : 1));
          overlayDraw(ctx, frame, radius, zPos, projCenter);
          ctx.restore();
        } catch (_) {}
      }
    });
  }
}

/* ---------- 5) صندوق (box) ---------- */
function addBox(frame, cx, cy, cz, hx, hy, hz, fillFn, alpha, meta) {
  const corners = [
    frame(cx - hx, cy - hy, cz - hz), frame(cx + hx, cy - hy, cz - hz),
    frame(cx + hx, cy + hy, cz - hz), frame(cx - hx, cy + hy, cz - hz),
    frame(cx - hx, cy - hy, cz + hz), frame(cx + hx, cy - hy, cz + hz),
    frame(cx + hx, cy + hy, cz + hz), frame(cx - hx, cy + hy, cz + hz)
  ];
  const faces = [
    [4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6],
    [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]
  ];
  faces.forEach(function (idxList, fIdx) {
    const fPts = idxList.map(function (idx) { return corners[idx]; });
    const v0 = transformView(fPts[0]);
    const v1 = transformView(fPts[1]);
    const v2 = transformView(fPts[2]);
    const fn = normalize3(cross3(sub3(v1, v0), sub3(v2, v0)));
    const fill = typeof fillFn === 'function' ? fillFn(fn, fIdx) : fillFn;
    enqueuePolygon(fPts, fill, null, alpha, undefined, fIdx === 0 ? meta : null);
  });
}

/* ---------- 6) كرة (مع pulse عند الاختيار) ---------- */
function addSphere(frame, lx, ly, lz, radius, rgb, alpha, meta) {
  const c3 = frame(lx, ly, lz);
  const cV = transformView(c3);
  const cP = project(cV);
  const rScreen = Math.max(2.6, radius * cP.scale);
  const a = alpha !== undefined ? alpha : 1.0;

  renderQueue.push({
    depth: cV.z + radius * 0.4,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, a));

        const isHovered = meta && state.hoveredSubItem && state.hoveredSubItem.id === meta.id;
        const isSelected = meta && state.selectedSubItem && state.selectedSubItem.id === meta.id;

        const grad = ctx.createRadialGradient(
          cP.sx - rScreen * 0.38, cP.sy - rScreen * 0.38, rScreen * 0.08,
          cP.sx, cP.sy, rScreen
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, 'rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')');
        grad.addColorStop(1, 'rgb(' + Math.floor(rgb[0] * 0.35) + ', ' + Math.floor(rgb[1] * 0.35) + ', ' + Math.floor(rgb[2] * 0.35) + ')');

        ctx.beginPath();
        ctx.arc(cP.sx, cP.sy, rScreen, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        if (isSelected) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(cP.sx, cP.sy, rScreen + 4 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isHovered) {
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cP.sx, cP.sy, rScreen + 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        if (meta) {
          hitTargets.push({
            id: meta.id,
            modKey: meta.modKey,
            label: meta.label,
            sx: cP.sx,
            sy: cP.sy,
            radius: Math.max(10, rScreen + 6),
            depth: cV.z,
            worldPos: { x: c3.x, y: c3.y, z: c3.z }
          });
        }
      } catch (_) {}
    }
  });
}

/* ---------- 7) منحدر سلكي (Wire Ramp) — لقياس سماكة الشريحة ---------- */
/* يمثل سلكًا مائلًا بزاوية 23° فوق الغطاء العلوي، يُرسم كخط سميك */
function addWireRamp(frame, baseX, baseY, slopeDir, zTop, angleDeg, lengthMM, meta, alpha) {
  const angleRad = (angleDeg || 23) * Math.PI / 180;
  const halfLen = (lengthMM || 40) * 0.5;
  const dx = Math.cos(angleRad) * halfLen * (slopeDir || 1);
  const dz = Math.sin(angleRad) * halfLen * 2;

  const startW = frame(baseX - dx, baseY, zTop);
  const endW = frame(baseX + dx, baseY, zTop + dz);

  const startV = transformView(startW);
  const endV = transformView(endW);
  const startP = project(startV);
  const endP = project(endV);

  const isHovered = meta && state.hoveredSubItem && state.hoveredSubItem.id === meta.id;
  const isSelected = meta && state.selectedSubItem && state.selectedSubItem.id === meta.id;
  const a = alpha !== undefined ? alpha : 1.0;

  renderQueue.push({
    depth: (startV.z + endV.z) * 0.5 + 5,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, a));

        // ظل خفيف
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.lineWidth = Math.max(2.5, startP.scale * 0.8);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startP.sx + 1, startP.sy + 1);
        ctx.lineTo(endP.sx + 1, endP.sy + 1);
        ctx.stroke();

        // السلك نفسه
        ctx.strokeStyle = isSelected ? '#0d9488' : (isHovered ? '#0284c7' : 'rgba(220, 220, 235, 0.95)');
        ctx.lineWidth = Math.max(1.8, startP.scale * 0.5);
        ctx.beginPath();
        ctx.moveTo(startP.sx, startP.sy);
        ctx.lineTo(endP.sx, endP.sy);
        ctx.stroke();

        // نقطتا الطرف
        [startP, endP].forEach(function (p) {
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#475569';
          ctx.fill();
        });

        if (isSelected) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          const midX = (startP.sx + endP.sx) * 0.5;
          const midY = (startP.sy + endP.sy) * 0.5;
          ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(midX, midY, 10 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        if (meta) {
          const midX = (startP.sx + endP.sx) * 0.5;
          const midY = (startP.sy + endP.sy) * 0.5;
          registerSubHit(
            meta,
            midX, midY,
            14,
            (startV.z + endV.z) * 0.5 + 5,
            { x: (startW.x + endW.x) * 0.5, y: (startW.y + endW.y) * 0.5, z: (startW.z + endW.z) * 0.5 }
          );
        }
      } catch (_) {}
    }
  });
}

/* ---------- 8) حبيبة صغيرة (Bead) — للـ MTF في CTP528/CTP591 ---------- */
/* ترسم دائرة صغيرة جدًا مع halo عند Hover/Select */
function addBead(frame, lx, ly, lz, radiusMM, rgb, alpha, meta) {
  const c3 = frame(lx, ly, lz);
  const cV = transformView(c3);
  const cP = project(cV);
  const rScreen = Math.max(2.2, radiusMM * cP.scale);
  const a = alpha !== undefined ? alpha : 1.0;

  renderQueue.push({
    depth: cV.z + radiusMM * 0.5,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, a));

        const isHovered = meta && state.hoveredSubItem && state.hoveredSubItem.id === meta.id;
        const isSelected = meta && state.selectedSubItem && state.selectedSubItem.id === meta.id;

        // halo خفيف للرؤية
        const haloR = Math.max(8, rScreen + 6);
        const halo = ctx.createRadialGradient(cP.sx, cP.sy, rScreen * 0.2, cP.sx, cP.sy, haloR);
        halo.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.55)');
        halo.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cP.sx, cP.sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // الحبيبة نفسها
        const grad = ctx.createRadialGradient(
          cP.sx - rScreen * 0.3, cP.sy - rScreen * 0.3, rScreen * 0.05,
          cP.sx, cP.sy, rScreen
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')');
        grad.addColorStop(1, 'rgb(' + Math.floor(rgb[0] * 0.4) + ',' + Math.floor(rgb[1] * 0.4) + ',' + Math.floor(rgb[2] * 0.4) + ')');
        ctx.beginPath();
        ctx.arc(cP.sx, cP.sy, rScreen, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        if (isSelected) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          ctx.strokeStyle = 'rgba(124, 58, 237, ' + (0.7 + pulse * 0.3) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(cP.sx, cP.sy, haloR - pulse * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (isHovered) {
          ctx.strokeStyle = '#7c3aed';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cP.sx, cP.sy, haloR - 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        if (meta) {
          hitTargets.push({
            id: meta.id,
            modKey: meta.modKey,
            label: meta.label,
            sx: cP.sx,
            sy: cP.sy,
            radius: Math.max(12, haloR),
            depth: cV.z,
            worldPos: { x: c3.x, y: c3.y, z: c3.z }
          });
        }
      } catch (_) {}
    }
  });
}

/* ---------- 9) جسم PMMA للوحدة (fill موحد) ---------- */
function pmmaBodyFill(n, tintRgb) {
  const base = tintRgb || [186, 235, 250];
  return shadeColor(base, n, 0.72, 0.24, 38, 0.32);
}
