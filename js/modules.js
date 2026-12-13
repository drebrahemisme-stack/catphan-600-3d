'use strict';

/* ==========================================================================
   Catphan® 600 — Module Builders (CTP404, CTP528, CTP515, CTP486, CTP591)
   + Outer PMMA Shell + Exploded-view helpers
   ========================================================================== */

/* ---------- 1) خط رفيع يربط الشريحة المرفوعة بقاعدتها ---------- */
function drawTierGuide(modKey, ox, oy, oz, baseY) {
  const liftProgress = state.liftAmounts[modKey];
  if (liftProgress <= 0.05) return;
  const topPt = project(transformView({ x: ox, y: oy, z: oz }));
  const botPt = project(transformView({ x: ox, y: baseY, z: oz }));

  renderQueue.push({
    depth: Math.min(topPt.depth, botPt.depth) - 5,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.min(0.7, liftProgress * 0.7);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(botPt.sx, botPt.sy);
        ctx.lineTo(topPt.sx, topPt.sy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(botPt.sx, botPt.sy, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.restore();
      } catch (_) {}
    }
  });
}

/* ---------- 2) بطاقة اسم الشريحة المرفوعة ---------- */
function drawPulledOutLabel3D(modKey, ox, oy, oz) {
  const meta = MODULE_META[modKey];
  if (!meta) return;
  const text = meta.code + ' — ' + meta.title;
  const anchor3 = { x: ox, y: oy - PHANTOM_R * 0.55 - 24, z: oz };
  const anchorV = transformView(anchor3);
  const anchorP = project(anchorV);

  renderQueue.push({
    depth: anchorV.z + 20,
    draw: function () {
      try {
        ctx.save();
        ctx.font = '700 11.5px Inter, "Segoe UI", sans-serif';
        const padX = 12;
        const boxW = ctx.measureText(text).width + padX * 2;
        const boxH = 24;
        const bx = anchorP.sx - boxW * 0.5;
        const by = anchorP.sy - boxH * 0.5;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.shadowColor = 'rgba(15, 23, 42, 0.1)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 12);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, anchorP.sx, anchorP.sy + 0.5);
        ctx.restore();
      } catch (_) {}
    }
  });
}

/* ---------- 3) شريحة CTP404 — 8 مواد + 5 كرات أكريليك + 4 عقد هندسية + 2 ramps ---------- */
function buildModuleCTP404(ox, oy, oz, alpha) {
  const frame = makeFrame(ox, oy, oz);
  const half = MODULE_HALF_DEPTH;
  const meta = MODULE_META.ctp404;
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  // جسم الشريحة
  addCylinder(frame, PHANTOM_INNER_R, -half, half, segs.body,
    function (n) { return pmmaBodyFill(n, meta.bodyTint); },
    'rgba(255,255,255,0.22)', alpha * 0.36);

  // الغطاء العلوي + الاسم
  addDiscCap(frame, PHANTOM_INNER_R, half, segs.body, true,
    function (n) { return shadeColor(meta.capTint, n, 0.76, 0.20, 42, 0.26); },
    function (c, f, rad, zP) {
      const p = project(transformView(f(0, rad * 0.78, zP + 0.4)));
      c.font = '700 10px Inter, sans-serif';
      c.fillStyle = 'rgba(30, 41, 59, 0.72)';
      c.textAlign = 'center';
      c.fillText('CTP404', p.sx, p.sy);
    }, alpha * 0.46, null, { specular: !isMobile, rim: true });

  // منحدرات الأسلاك (Wire Ramps) — 23° لقياس سماكة الشريحة
  CTP404_RAMPS.forEach(function (ramp, i) {
    const rampX = 0;
    const rampY = (i === 0) ? 80 : -80;
    addWireRamp(frame, rampX, rampY, ramp.slopeDir, half + 1.5,
      CTP404_RAMP_ANGLE_DEG, 38, {
        id: ramp.id, modKey: 'ctp404',
        label: 'CTP404 • ' + ramp.label
      }, alpha * 0.9);
  });

  // 8 مواد على حلقة نصف قطرها 64mm
  CTP404_INSERTS.forEach(function (ins) {
    const ix = Math.cos(ins.angle) * CTP404_INSERT_RING_MM;
    const iy = Math.sin(ins.angle) * CTP404_INSERT_RING_MM;
    const isHov = state.hoveredSubItem && state.hoveredSubItem.id === ins.id;
    const isSel = state.selectedSubItem && state.selectedSubItem.id === ins.id;

    addCylinder(
      makeFrame(ox + ix, oy + iy, oz), CTP404_INSERT_RADIUS_MM,
      -half - 1.2, half + 1.2, segs.small,
      function (n) { return shadeColor(ins.rgb, n, 0.56, 0.44, 24, ins.spec); },
      isSel ? '#0d9488' : (isHov ? '#0284c7' : 'rgba(15,23,42,0.18)'),
      alpha * 0.94
    );

    addDiscCap(
      makeFrame(ox + ix, oy + iy, oz), CTP404_INSERT_RADIUS_MM,
      half + 1.2, segs.small, true,
      function (n) { return shadeColor(ins.rgb, n, 0.62, 0.38, 24, ins.spec); },
      null, alpha * 0.94, null, { specular: !isMobile, rim: true }
    );

    const capProj = project(transformView(frame(ix, iy, half + 1.5)));
    const worldPos = frame(ix, iy, half + 1.5);
    renderQueue.push({
      depth: capProj.depth + 2,
      draw: function () {
        if (isSel) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          ctx.save();
          ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(capProj.sx, capProj.sy, CTP404_INSERT_RADIUS_MM * capProj.scale + 4 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        registerSubHit(
          { id: ins.id, modKey: 'ctp404', label: 'CTP404 • ' + ins.short },
          capProj.sx, capProj.sy,
          Math.max(12, CTP404_INSERT_RADIUS_MM * capProj.scale),
          capProj.depth, worldPos
        );
      }
    });
  });

  // 5 كرات أكريليك (Partial Volume) على قوس داخلي r=35mm
  const sphereAngles = [-130, -65, 0, 65, 130].map(function (d) { return d * DEG2RAD; });
  CTP404_ACRYLIC_SPHERES.forEach(function (sph, i) {
    const sx = Math.cos(sphereAngles[i]) * 35;
    const sy = Math.sin(sphereAngles[i]) * 35;
    addSphere(frame, sx, sy, half + 2, sph.dMM / 2, sph.rgb, alpha * 0.95, {
      id: sph.id, modKey: 'ctp404',
      label: 'CTP404 • Acrylic sphere ⌀' + sph.dMM + ' mm (Partial Volume)'
    });
  });

  // 4 عقد هندسية (Pixel Size) — 50mm بين كل عقدتين
  CTP404_GEOMETRY_NODES.forEach(function (node) {
    const rgb = node.isTeflon ? [248, 250, 252] : [148, 163, 184];
    addSphere(frame, node.x, node.y, half + 2, 3.5, rgb, alpha * 0.95, {
      id: node.id, modKey: 'ctp404',
      label: 'CTP404 • ' + node.label + ' (50 mm)'
    });
  });
}

/* ---------- 4) شريحة CTP528 — 21 Line-Pair Gauge + 2 WC beads ---------- */
function buildModuleCTP528(ox, oy, oz, alpha) {
  const frame = makeFrame(ox, oy, oz);
  const half = MODULE_HALF_DEPTH;
  const meta = MODULE_META.ctp528;
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  addCylinder(frame, PHANTOM_INNER_R, -half, half, segs.body,
    function (n) { return pmmaBodyFill(n, meta.bodyTint); },
    'rgba(255,255,255,0.22)', alpha * 0.36);

  addDiscCap(frame, PHANTOM_INNER_R, half, segs.body, true,
    function (n) { return shadeColor(meta.capTint, n, 0.76, 0.20, 42, 0.26); },
    function (c, f, rad, zP) {
      const p = project(transformView(f(0, rad * 0.78, zP + 0.4)));
      c.font = '700 10px Inter, sans-serif';
      c.fillStyle = meta.accent;
      c.textAlign = 'center';
      c.fillText('CTP528 • MTF', p.sx, p.sy);
    }, alpha * 0.46, null, { specular: !isMobile, rim: true });

  // حلقة خارجية خفيفة للتنظيم
  const ringSegs = 48;
  const ringPts = [];
  for (let i = 0; i < ringSegs; i++) {
    const ang = (i / ringSegs) * Math.PI * 2;
    ringPts.push(frame(Math.cos(ang) * CTP528_GAUGE_RING_MM,
                       Math.sin(ang) * CTP528_GAUGE_RING_MM, half + 0.6));
  }
  renderQueue.push({
    depth: transformView(frame(0, 0, half + 0.6)).z + 0.3,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.5));
        ctx.strokeStyle = meta.accent;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        const pts = ringPts.map(function (p) { return project(transformView(p)); });
        ctx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
        ctx.closePath();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } catch (_) {}
    }
  });

  // 21 gauge — موزعة على 2 حلقات
  // حلقة خارجية (r=68): 11 gauge للسعات المنخفضة (1-11 lp/cm) = أشرطة عريضة
  // حلقة داخلية (r=44): 10 gauge للسعات العالية (12-21 lp/cm) = أشرطة ضيقة
  for (let g = 0; g < CTP528_GAUGE_COUNT; g++) {
    let ringR, ringIdx, ringCount;
    if (g < 11) { ringR = CTP528_GAUGE_RING_MM; ringIdx = g; ringCount = 11; }
    else { ringR = CTP528_GAUGE_INNER_MM; ringIdx = g - 11; ringCount = 10; }

    const theta = (ringIdx / ringCount) * Math.PI * 2;
    const gx = Math.cos(theta) * ringR;
    const gy = Math.sin(theta) * ringR;

    const lpcm = g + 1;
    const gaugeId = 'ctp528-lp-' + lpcm;
    const isHov = state.hoveredSubItem && state.hoveredSubItem.id === gaugeId;
    const isSel = state.selectedSubItem && state.selectedSubItem.id === gaugeId;

    // عدد الأشرطة يتناسب مع السعة
    const bars = Math.min(2 + Math.floor(g * 0.12), 4);
    const span = 11;
    const step = span / bars;

    for (let b = 0; b < bars; b++) {
      const offset = -span * 0.5 + (b + 0.5) * step;
      const perpX = -Math.sin(theta) * offset;
      const perpY = Math.cos(theta) * offset;
      addBox(frame, gx + perpX, gy + perpY, 0,
        Math.max(0.9, step * 0.32), 5.5, half + 0.8,
        function (n) {
          return isSel ? '#0d9488' : (isHov ? '#0284c7' :
            shadeColor([60, 72, 88], n, 0.56, 0.44, 28, 0.35));
        }, alpha * 0.94);
    }

    const gProj = project(transformView(frame(gx, gy, half + 1.0)));
    const worldPos = frame(gx, gy, half + 1.0);
    renderQueue.push({
      depth: gProj.depth + 2,
      draw: function () {
        if (isSel) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          ctx.save();
          ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(gProj.sx, gProj.sy, 12 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        registerSubHit(
          { id: gaugeId, modKey: 'ctp528', label: 'CTP528 • Gauge ' + lpcm + ' lp/cm (MTF)' },
          gProj.sx, gProj.sy, 12, gProj.depth, worldPos
        );
      }
    });
  }

  // 2 WC beads
  CTP528_BEADS.forEach(function (bead) {
    addBead(frame, bead.x, bead.y, half + 2.0, CTP528_BEAD_DIAMETER_MM / 2,
      [245, 158, 11], alpha * 0.95, {
        id: bead.id, modKey: 'ctp528', label: 'CTP528 • ' + bead.label
      });
  });
}

/* ---------- 5) شريحة CTP515 — 27 supra (9 × 3 contrasts) + 4 sub-slice ---------- */
function buildModuleCTP515(ox, oy, oz, alpha) {
  const frame = makeFrame(ox, oy, oz);
  const half = MODULE_HALF_DEPTH;
  const meta = MODULE_META.ctp515;
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  addCylinder(frame, PHANTOM_INNER_R, -half, half, segs.body,
    function (n) { return pmmaBodyFill(n, meta.bodyTint); },
    'rgba(255,255,255,0.22)', alpha * 0.36);

  addDiscCap(frame, PHANTOM_INNER_R, half, segs.body, true,
    function (n) { return shadeColor(meta.capTint, n, 0.76, 0.20, 42, 0.26); },
    function (c, f, rad, zP) {
      const p = project(transformView(f(0, rad * 0.78, zP + 0.4)));
      c.font = '700 10px Inter, sans-serif';
      c.fillStyle = meta.accent;
      c.textAlign = 'center';
      c.fillText('CTP515 • LOW-C', p.sx, p.sy);
    }, alpha * 0.46, null, { specular: !isMobile, rim: true });

  // --- Supra-slice: 3 حلقات (1.0%, 0.5%, 0.3%)، 9 أقطار لكل حلقة ---
  CTP515_SUPRA_CONTRASTS.forEach(function (contrast) {
    CTP515_SUPRA_DIAMETERS_MM.forEach(function (dMM, idx) {
      const ang = (idx / CTP515_SUPRA_DIAMETERS_MM.length) * Math.PI * 2;
      const tx = Math.cos(ang) * contrast.ringRadiusMM;
      const ty = Math.sin(ang) * contrast.ringRadiusMM;
      const tId = 'ctp515-supra-' + contrast.level + '-' + dMM;
      const isHov = state.hoveredSubItem && state.hoveredSubItem.id === tId;
      const isSel = state.selectedSubItem && state.selectedSubItem.id === tId;
      const rad = dMM / 2;

      addCylinder(makeFrame(ox + tx, oy + ty, oz), rad,
        -half + 2, half + 0.8, segs.tiny,
        function (n) {
          return isSel ? '#0d9488' : (isHov ? '#0284c7' :
            shadeColor(contrast.rgb, n, 0.65, 0.30, 20, 0.22));
        }, 'rgba(13,148,136,0.28)', alpha * 0.82);
      addDiscCap(makeFrame(ox + tx, oy + ty, oz), rad, half + 0.8,
        segs.tiny, true,
        function (n) { return shadeColor(contrast.rgb, n, 0.72, 0.22, 22, 0.18); },
        null, alpha * 0.82, null, { specular: !isMobile, rim: false });

      const tProj = project(transformView(frame(tx, ty, half + 1.0)));
      const worldPos = frame(tx, ty, half + 1.0);
      renderQueue.push({
        depth: tProj.depth + 2,
        draw: function () {
          if (isSel) {
            const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
            ctx.save();
            ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
            ctx.lineWidth = 2 + pulse * 2;
            ctx.beginPath();
            ctx.arc(tProj.sx, tProj.sy, Math.max(10, rad * tProj.scale) + 4 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          registerSubHit(
            {
              id: tId, modKey: 'ctp515',
              label: 'CTP515 • Supra-slice ⌀' + dMM + ' mm @ ' + contrast.label
            },
            tProj.sx, tProj.sy,
            Math.max(9, rad * tProj.scale),
            tProj.depth, worldPos
          );
        }
      });
    });
  });

  // --- Sub-slice: 4 أقطار (3,5,7,9mm) @ 1.0% ---
  CTP515_SUB_DIAMETERS_MM.forEach(function (dMM, i) {
    const ang = (i / CTP515_SUB_DIAMETERS_MM.length) * Math.PI * 2 + 0.78;
    const tx = Math.cos(ang) * CTP515_SUB_RING_MM;
    const ty = Math.sin(ang) * CTP515_SUB_RING_MM;
    const tId = 'ctp515-sub-' + dMM;
    const isHov = state.hoveredSubItem && state.hoveredSubItem.id === tId;
    const isSel = state.selectedSubItem && state.selectedSubItem.id === tId;
    const rad = dMM / 2;
    const rgb = [125, 211, 252];

    addCylinder(makeFrame(ox + tx, oy + ty, oz), rad,
      -half + 6, half + 0.6, segs.tiny,
      function (n) {
        return isSel ? '#0d9488' : (isHov ? '#0369a1' :
          shadeColor(rgb, n, 0.68, 0.28, 18, 0.20));
      }, 'rgba(2,132,199,0.24)', alpha * 0.74);
    addDiscCap(makeFrame(ox + tx, oy + ty, oz), rad, half + 0.6,
      segs.tiny, true,
      function (n) { return shadeColor(rgb, n, 0.74, 0.22, 20, 0.16); },
      null, alpha * 0.74, null, { specular: !isMobile, rim: false });

    const tProj = project(transformView(frame(tx, ty, half + 1.0)));
    const worldPos = frame(tx, ty, half + 1.0);
    renderQueue.push({
      depth: tProj.depth + 2,
      draw: function () {
        if (isSel) {
          const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
          ctx.save();
          ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
          ctx.lineWidth = 2 + pulse * 2;
          ctx.beginPath();
          ctx.arc(tProj.sx, tProj.sy, Math.max(9, rad * tProj.scale) + 4 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        registerSubHit(
          {
            id: tId, modKey: 'ctp515',
            label: 'CTP515 • Sub-slice ⌀' + dMM + ' mm @ ' + CTP515_SUB_CONTRAST.toFixed(1) + '%'
          },
          tProj.sx, tProj.sy,
          Math.max(9, rad * tProj.scale),
          tProj.depth, worldPos
        );
      }
    });
  });
}

/* ---------- 6) شريحة CTP486 — 5 ROIs (مركز + 4 جهات) ---------- */
function buildModuleCTP486(ox, oy, oz, alpha) {
  const frame = makeFrame(ox, oy, oz);
  const half = MODULE_HALF_DEPTH;
  const meta = MODULE_META.ctp486;
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  addCylinder(frame, PHANTOM_INNER_R, -half, half, segs.body,
    function (n) { return pmmaBodyFill(n, meta.bodyTint); },
    'rgba(255,255,255,0.22)', alpha * 0.38);

  addDiscCap(frame, PHANTOM_INNER_R, half, segs.body, true,
    function (n) { return shadeColor(meta.capTint, n, 0.76, 0.20, 44, 0.26); },
    function (c, f, rad, zP) {
      const p = project(transformView(f(0, rad * 0.78, zP + 0.4)));
      c.font = '700 10px Inter, sans-serif';
      c.fillStyle = 'rgba(30, 41, 59, 0.7)';
      c.textAlign = 'center';
      c.fillText('CTP486 • UNIFORM', p.sx, p.sy);
    }, alpha * 0.48, null, { specular: !isMobile, rim: true });

  CTP486_ROIS.forEach(function (roi) {
    const isHov = state.hoveredSubItem && state.hoveredSubItem.id === roi.id;
    const isSel = state.selectedSubItem && state.selectedSubItem.id === roi.id;
    const cx3 = ox + roi.cx;
    const cy3 = oy + roi.cy;
    const cz3 = oz + half + 0.6;
    const roiProj = project(transformView({ x: cx3, y: cy3, z: cz3 }));

    renderQueue.push({
      depth: roiProj.depth + 0.8,
      draw: function () {
        try {
          const rr = CTP486_ROI_RADIUS_MM * roiProj.scale;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.7));
          ctx.strokeStyle = isSel ? '#0d9488' : (isHov ? '#0284c7' : 'rgba(2, 132, 199, 0.55)');
          ctx.lineWidth = isSel || isHov ? 2 : 1.3;
          ctx.setLineDash(isSel || isHov ? [] : [3, 3]);
          if (isSel) {
            const pulse = 0.5 + 0.5 * Math.sin(state.pulseTime * 6);
            ctx.strokeStyle = 'rgba(13, 148, 136, ' + (0.6 + pulse * 0.4) + ')';
            ctx.lineWidth = 2 + pulse * 2;
            ctx.beginPath();
            ctx.arc(roiProj.sx, roiProj.sy, rr + 4 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(roiProj.sx, roiProj.sy, rr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(roiProj.sx - rr * 0.35, roiProj.sy);
          ctx.lineTo(roiProj.sx + rr * 0.35, roiProj.sy);
          ctx.moveTo(roiProj.sx, roiProj.sy - rr * 0.35);
          ctx.lineTo(roiProj.sx, roiProj.sy + rr * 0.35);
          ctx.stroke();
          ctx.restore();

          registerSubHit(
            { id: roi.id, modKey: 'ctp486', label: 'CTP486 • ' + roi.label },
            roiProj.sx, roiProj.sy,
            Math.max(11, rr + 3), roiProj.depth,
            { x: cx3, y: cy3, z: cz3 }
          );
        } catch (_) {}
      }
    });
  });
}

/* ---------- 7) شريحة CTP591 — 4 MTF beads + 2 bead ramps ---------- */
function buildModuleCTP591(ox, oy, oz, alpha) {
  const frame = makeFrame(ox, oy, oz);
  const half = MODULE_HALF_DEPTH;
  const meta = MODULE_META.ctp591;
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  addCylinder(frame, PHANTOM_INNER_R, -half, half, segs.body,
    function (n) { return pmmaBodyFill(n, meta.bodyTint); },
    'rgba(255,255,255,0.22)', alpha * 0.36);

  addDiscCap(frame, PHANTOM_INNER_R, half, segs.body, true,
    function (n) { return shadeColor(meta.capTint, n, 0.76, 0.20, 42, 0.26); },
    function (c, f, rad, zP) {
      const p = project(transformView(f(0, rad * 0.78, zP + 0.4)));
      c.font = '700 10px Inter, sans-serif';
      c.fillStyle = meta.accent;
      c.textAlign = 'center';
      c.fillText('CTP591 • MTF / Thickness', p.sx, p.sy);
    }, alpha * 0.46, null, { specular: !isMobile, rim: true });

  // 4 MTF beads — في خط أفقي فوق المنتصف
  CTP591_BEADS.forEach(function (bead) {
    addBead(frame, bead.x, bead.y, half + 2.0, CTP591_BEAD_DIAMETER_MM / 2,
      [124, 58, 237], alpha * 0.95, {
        id: bead.id, modKey: 'ctp591', label: 'CTP591 • ' + bead.label + ' — MTF / PSF'
      });
  });

  // 2 Bead Ramps — Coarse & Fine — لقياس سماكة الشريحة
  CTP591_RAMPS.forEach(function (ramp, i) {
    const rampY = (i === 0) ? 65 : -65;
    addWireRamp(frame, 0, rampY, (i === 0 ? 1 : -1), half + 1.5,
      23, (i === 0 ? 42 : 28), {
        id: ramp.id, modKey: 'ctp591',
        label: 'CTP591 • ' + ramp.label
      }, alpha * 0.85);
  });
}

/* ---------- 8) الغلاف الخارجي PMMA + خط اللمعة الأمامي ---------- */
function buildOuterPMMAShell(zSpanHalf, alpha) {
  const frame = makeFrame(0, 0, 0);
  const segs = getSegments();
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;

  addCylinder(frame, PHANTOM_R, -zSpanHalf, zSpanHalf, segs.body,
    function (n) { return shadeColor([186, 232, 250], n, 0.72, 0.25, 64, 0.5); },
    'rgba(255, 255, 255, 0.26)', alpha * 0.18);

  [-zSpanHalf, zSpanHalf].forEach(function (zEdge) {
    addCylinder(makeFrame(0, 0, zEdge), PHANTOM_R, -2.0, 2.0, segs.body,
      function (n) { return shadeColor([214, 242, 253], n, 0.76, 0.24, 52, 0.42); },
      'rgba(255,255,255,0.34)', alpha * 0.36);
  });

  // خط اللمعة الأمامي (بصري فقط)
  renderQueue.push({
    depth: 140,
    draw: function () {
      try {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.22));
        const pts = [];
        const steps = isMobile ? 12 : 18;
        for (let i = 0; i <= steps; i++) {
          const zVal = -zSpanHalf + (i / steps) * zSpanHalf * 2;
          const pt = frame(PHANTOM_R * 0.62, -PHANTOM_R * 0.78, zVal);
          pts.push(project(transformView(pt)));
        }
        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 3.5 * state.zoom);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      } catch (_) {}
    }
  });
}
