'use strict';

/* ==========================================================================
   Catphan® 600 — UI Layer
   اللوحة، الأزرار، سحب الشيت، Hover، Callout، Prev/Next، الزوايا
   ========================================================================== */

/* ---------- 1) مراجع DOM ---------- */
const panelEl       = document.getElementById('textbook-panel');
const panelEyebrow  = document.getElementById('textbook-eyebrow');
const panelTitle    = document.getElementById('textbook-title');
const panelBody     = document.getElementById('textbook-body');
const panelPrevBtn  = document.getElementById('textbook-prev');
const panelNextBtn  = document.getElementById('textbook-next');
const sheetHandle   = document.getElementById('sheet-handle');
const bottomDock    = document.getElementById('bottom-dock');
const calloutEl     = document.getElementById('active-callout');
const hoverTip      = document.getElementById('hover-tooltip');

/* ---------- 2) عرض اللوحة ---------- */
function getPanelWidth() {
  if (width < 600) return Math.min(width * 0.82, 340);
  if (width < 1024) return Math.min(width * 0.55, 380);
  return Math.min(420, width * 0.38);
}

/* ---------- 3) محتوى اللوحة ---------- */
function getTextbookContent(hit) {
  const modNames = {
    ctp404: 'Sensitometry & Geometry',
    ctp528: 'High Resolution / MTF',
    ctp515: 'Low Contrast',
    ctp486: 'Uniformity',
    ctp591: 'Slice Thickness & MTF Beads'
  };
  const prefix = hit.modKey.toUpperCase() + ' • ';
  let title = hit.label || '';
  if (title.indexOf(prefix) === 0) title = title.substring(prefix.length);

  const tableHTML =
    '<details class="hud-table">' +
      '<summary>HU Values (120 kVp)</summary>' +
      '<table>' +
        '<thead><tr><th>Material</th><th>HU</th><th>Tol.</th></tr></thead>' +
        '<tbody>' +
          HU_TABLE.map(function (r) {
            return '<tr><td>' + r.material + '</td><td>' + r.expected + '</td><td>±' + r.tolerance + '</td></tr>';
          }).join('') +
        '</tbody>' +
      '</table>' +
    '</details>';

  let bodyHTML = '';

  if (hit.modKey === 'ctp404') {
    const ins  = CTP404_INSERTS.find(function (i) { return i.id === hit.id; });
    const sph  = CTP404_ACRYLIC_SPHERES.find(function (s) { return s.id === hit.id; });
    const node = CTP404_GEOMETRY_NODES.find(function (n) { return n.id === hit.id; });
    const ramp = CTP404_RAMPS.find(function (r) { return r.id === hit.id; });

    if (ins) {
      bodyHTML = '<h3>Material: ' + ins.name + '</h3>' +
        '<ul>' +
          '<li><strong>Expected HU:</strong> ' + ins.hu + '</li>' +
          '<li><strong>Tolerance:</strong> ±' + ins.huTol + ' HU</li>' +
        '</ul>' +
        '<p><strong>Purpose:</strong> Verifies HU accuracy and linearity. Used to construct calibration curves and detect beam hardening.</p>' +
        tableHTML;
    } else if (sph) {
      bodyHTML = '<h3>Acrylic Sphere ⌀' + sph.dMM + ' mm</h3>' +
        '<p><strong>Purpose:</strong> Tests partial volume averaging. The five spheres (⌀2–10 mm) verify the system\'s ability to resolve small high-contrast objects.</p>';
    } else if (node) {
      bodyHTML = '<h3>' + node.label + '</h3>' +
        '<p><strong>Distance:</strong> ' + CTP404_GEOMETRY_DISTANCE_MM + ' mm between adjacent nodes.</p>' +
        '<p><strong>Purpose:</strong> Measures in-plane geometry (pixel size). The Teflon pin has high contrast for accurate localization.</p>';
    } else if (ramp) {
      bodyHTML = '<h3>' + ramp.label + '</h3>' +
        '<p><strong>Angle:</strong> ' + CTP404_RAMP_ANGLE_DEG + '°</p>' +
        '<p><strong>Purpose:</strong> Measures slice thickness. The 23° wire creates a known relationship between z-position and in-plane displacement.</p>';
    }
  } else if (hit.modKey === 'ctp528') {
    if (hit.id.indexOf('ctp528-lp-') === 0) {
      const lp = parseInt(hit.id.replace('ctp528-lp-', ''), 10);
      bodyHTML = '<h3>Line-Pair Gauge: ' + lp + ' lp/cm</h3>' +
        '<p><strong>Purpose:</strong> Measures high-contrast spatial resolution. The 21 gauges span 1–21 lp/cm.</p>' +
        '<p><strong>MTF:</strong> Higher lp/cm requires better resolution to be resolved. The highest resolvable gauge correlates with the MTF cutoff frequency.</p>';
    } else if (hit.id.indexOf('ctp528-bead-') === 0) {
      bodyHTML = '<h3>Tungsten Bead ⌀' + CTP528_BEAD_DIAMETER_MM + ' mm</h3>' +
        '<p><strong>Purpose:</strong> Point Spread Function (PSF) analysis. Used to compute MTF via the bead method (AAPM TG-233).</p>';
    }
  } else if (hit.modKey === 'ctp515') {
    if (hit.id.indexOf('ctp515-supra-') === 0) {
      const parts = hit.id.split('-');
      const contrast = parts[2];
      const diam = parts[3];
      bodyHTML = '<h3>Supra-slice Target</h3>' +
        '<ul>' +
          '<li><strong>Diameter:</strong> ' + diam + ' mm</li>' +
          '<li><strong>Contrast:</strong> ' + contrast + '%</li>' +
        '</ul>' +
        '<p><strong>Purpose:</strong> Low-contrast detection. Evaluates the system\'s ability to resolve objects with tiny differences from background.</p>';
    } else if (hit.id.indexOf('ctp515-sub-') === 0) {
      const diam = hit.id.replace('ctp515-sub-', '');
      bodyHTML = '<h3>Sub-slice Target</h3>' +
        '<ul>' +
          '<li><strong>Diameter:</strong> ' + diam + ' mm</li>' +
          '<li><strong>Contrast:</strong> ' + CTP515_SUB_CONTRAST + '%</li>' +
        '</ul>' +
        '<p><strong>Purpose:</strong> Tests partial volume and slice thickness effects on low-contrast detectability.</p>';
    }
  } else if (hit.modKey === 'ctp486') {
    const roi = CTP486_ROIS.find(function (r) { return r.id === hit.id; });
    if (roi) {
      bodyHTML = '<h3>' + roi.label + '</h3>' +
        '<p><strong>Purpose:</strong> Measures image uniformity. The mean HU here should match the center within ±20 HU.</p>' +
        '<p><strong>Clinical:</strong> Non-uniformity indicates beam hardening (cupping) or scatter artifacts.</p>';
    }
  } else if (hit.modKey === 'ctp591') {
    if (hit.id.indexOf('ctp591-bead-') === 0) {
      bodyHTML = '<h3>MTF Bead ⌀' + CTP591_BEAD_DIAMETER_MM + ' mm</h3>' +
        '<p><strong>Purpose:</strong> In-plane MTF via the bead method. Beads are arranged at multiple positions for PSF analysis.</p>';
    } else if (hit.id.indexOf('ctp591-ramp-') === 0) {
      const ramp = CTP591_RAMPS.find(function (r) { return r.id === hit.id; });
      bodyHTML = '<h3>' + (ramp ? ramp.label : 'Bead Ramp') + '</h3>' +
        '<p><strong>Purpose:</strong> Measures slice thickness. Bead ramps at 23° create a known z→xy relationship for accurate thickness calculation.</p>';
    }
  }

  return {
    eyebrow: hit.modKey.toUpperCase() + ' • ' + (modNames[hit.modKey] || ''),
    title: title,
    bodyHTML: bodyHTML || '<p>No data available for this element.</p>'
  };
}

/* ---------- 4) تحديث محتوى اللوحة (بدون أنيميشن) ---------- */
function updatePanelContent(hit) {
  const content = getTextbookContent(hit);
  panelEyebrow.textContent = content.eyebrow;
  panelTitle.textContent = content.title;
  panelBody.innerHTML = content.bodyHTML;
  panelBody.scrollTop = 0;

  state.panel.targetHit = hit;
  state.panel.targetWorldPos = hit.worldPos
    ? { x: hit.worldPos.x, y: hit.worldPos.y, z: hit.worldPos.z }
    : null;

  updateNavButtons();
}

/* ---------- 5) حساب Pan آمن (حل مشكلة الموبايل) ---------- */
function safePanTo(hit) {
  const willBeSheet = width <= 900;

  if (willBeSheet) {
    // ارتفاع الشيت الحالي على الشاشة
    const sheetTopPx = height * (1 - state.panel.sheetHeight / 100);
    const safeTopPx = 100;                    // header + callout
    const safeBottomPx = sheetTopPx - 30;     // 30px margin

    let desiredY = hit.sy;
    if (hit.sy < safeTopPx) desiredY = safeTopPx + 20;
    else if (hit.sy > safeBottomPx) desiredY = safeBottomPx - 20;

    if (Math.abs(desiredY - hit.sy) > 4) {
      state.targetPanY = state.panY + (desiredY - hit.sy);
    }

    // توسيط أفقي لو الهدف بعيد عن المنتصف
    if (Math.abs(hit.sx - width / 2) > width * 0.25) {
      state.targetPanX = state.panX + (width / 2 - hit.sx) * 0.5;
    }
  } else {
    // ديسكتوب — إزاحة أفقية حسب جهة اللوحة
    const panelW = getPanelWidth();
    let shiftX = 0;
    if (state.panel.side === 'right') {
      const visibleRight = width - panelW - 60;
      if (hit.sx > visibleRight) shiftX = visibleRight - hit.sx;
    } else {
      const visibleLeft = panelW + 60;
      if (hit.sx < visibleLeft) shiftX = visibleLeft - hit.sx;
    }
    state.targetPanX = state.panX + shiftX;
    state.targetPanY = 0;
  }
}

/* ---------- 6) فتح اللوحة ---------- */
function openTextbookPanel(hit, side) {
  updatePanelContent(hit);

  const wasOpen = state.panel.open;
  const wasSheet = state.panel.isSheet;
  const wasSide = state.panel.side;
  const willBeSheet = width <= 900;

  state.panel.isSheet = willBeSheet;
  state.panel.side = willBeSheet ? 'bottom' : side;

  // احسب Pan آمن عند أول فتح أو تغيير الجهة
  const needsPan = !wasOpen ||
    (wasSheet !== willBeSheet) ||
    (!willBeSheet && wasSide !== side);

  if (needsPan) safePanTo(hit);

  if (willBeSheet) {
    panelEl.setAttribute('data-side', 'bottom');
    bottomDock.classList.add('pushed-down');
    panelEl.style.height = state.panel.sheetHeight + 'vh';
  } else {
    panelEl.setAttribute('data-side', side);
    bottomDock.classList.remove('pushed-down');
    panelEl.style.height = '';
  }

  void panelEl.offsetWidth;
  panelEl.classList.add('open');
  panelEl.setAttribute('aria-hidden', 'false');

  state.panel.open = true;
  state.panel.targetHit = hit;
  state.panel.targetWorldPos = hit.worldPos
    ? { x: hit.worldPos.x, y: hit.worldPos.y, z: hit.worldPos.z }
    : null;

  state.autoRotate = false;
  document.getElementById('btn-autorotate').classList.remove('toggle-on');

  updateNavButtons();
}

/* ---------- 7) إغلاق اللوحة ---------- */
function closeTextbookPanel() {
  panelEl.classList.remove('open');
  panelEl.setAttribute('aria-hidden', 'true');
  bottomDock.classList.remove('pushed-down');
  state.panel.open = false;
  state.panel.targetWorldPos = null;
  state.panel.targetHit = null;
  state.targetPanX = 0;
  state.targetPanY = 0;
  state.panel.sheetHeight = 45;
  hoverTip.classList.remove('visible');
  updateNavButtons();
}

/* ---------- 8) تحديث حالة أزرار Prev/Next ---------- */
function updateNavButtons() {
  if (!panelPrevBtn || !panelNextBtn) return;

  const items = (state.selectedMod && state.selectedMod !== 'all')
    ? hitTargets.filter(function (t) { return t.modKey === state.selectedMod; })
    : [];

  const enabled = state.panel.open && items.length > 1;
  panelPrevBtn.disabled = !enabled;
  panelNextBtn.disabled = !enabled;

  if (enabled) {
    let idx = -1;
    if (state.selectedSubItem) {
      idx = items.findIndex(function (t) { return t.id === state.selectedSubItem.id; });
    }
    const pos = idx >= 0 ? (idx + 1) : '—';
    panelPrevBtn.textContent = '← السابق (' + pos + '/' + items.length + ')';
    panelNextBtn.textContent = 'التالي (' + pos + '/' + items.length + ') →';
  } else {
    panelPrevBtn.textContent = '← السابق';
    panelNextBtn.textContent = 'التالي →';
  }
}

/* ---------- 9) التنقل بين العناصر ---------- */
function navigateSubItem(direction) {
  if (!state.panel.open) return;
  if (!state.selectedMod || state.selectedMod === 'all') return;

  const items = hitTargets.filter(function (t) { return t.modKey === state.selectedMod; });
  if (items.length < 2) return;

  let currentIdx = -1;
  if (state.selectedSubItem) {
    currentIdx = items.findIndex(function (t) { return t.id === state.selectedSubItem.id; });
  }

  let nextIdx = currentIdx + direction;
  if (nextIdx < 0) nextIdx = items.length - 1;
  if (nextIdx >= items.length) nextIdx = 0;

  const nextItem = items[nextIdx];
  state.selectedSubItem = nextItem;
  onInspectSelection({ type: 'sub-element', id: nextItem.id, modKey: nextItem.modKey, label: nextItem.label, sx: nextItem.sx, sy: nextItem.sy, worldPos: nextItem.worldPos });
  updatePanelContent(nextItem);
}

/* ---------- 10) زوايا (Yaw/Pitch) ---------- */
function updateAngleInputs() {
  const yawInp = document.getElementById('input-yaw');
  const pitchInp = document.getElementById('input-pitch');
  if (!yawInp || !pitchInp) return;

  if (document.activeElement !== yawInp) {
    let degY = Math.round(state.yaw * RAD2DEG) % 360;
    if (degY < 0) degY += 360;
    yawInp.value = degY;
  }
  if (document.activeElement !== pitchInp) {
    pitchInp.value = Math.round(state.pitch * RAD2DEG);
  }
}

function applyAngleInputs() {
  const yawInp = document.getElementById('input-yaw');
  const pitchInp = document.getElementById('input-pitch');
  if (!yawInp || !pitchInp) return;

  const yawDeg = parseFloat(yawInp.value);
  const pitchDeg = parseFloat(pitchInp.value);

  if (!isNaN(yawDeg)) state.yaw = yawDeg * DEG2RAD;
  if (!isNaN(pitchDeg)) state.pitch = clamp(pitchDeg, -60, 60) * DEG2RAD;
}

/* ---------- 11) Callout ---------- */
function onInspectSelection(selection) {
  if (!calloutEl) return;
  if (!selection || !selection.label) {
    calloutEl.textContent = '';
    calloutEl.classList.remove('visible');
    return;
  }
  calloutEl.textContent = selection.label;
  calloutEl.classList.add('visible');
}

/* ---------- 12) البحث عن Hit Target ---------- */
function findHitTarget(px, py) {
  let best = null;
  for (let i = hitTargets.length - 1; i >= 0; i--) {
    const t = hitTargets[i];
    const d = Math.hypot(px - t.sx, py - t.sy);
    if (d <= t.radius) {
      if (!best || t.depth > best.depth) best = t;
    }
  }
  return best;
}

/* ---------- 13) اختيار وحدة ---------- */
function setSelectedModule(modKey) {
  state.selectedMod = modKey;

  if (state.selectedSubItem && state.selectedSubItem.modKey !== modKey) {
    state.selectedSubItem = null;
  }

  document.querySelectorAll('#module-buttons .neu-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.mod === modKey);
  });

  // إغلاق اللوحة عند تغيير الوحدة من الأزرار
  if (state.panel.open) closeTextbookPanel();

  if (modKey === 'all') {
    onInspectSelection(null);
  } else {
    const meta = MODULE_META[modKey];
    onInspectSelection({ type: 'module', modKey: modKey, label: meta ? meta.callout : '' });
    state.autoRotate = false;
    document.getElementById('btn-autorotate').classList.remove('toggle-on');
  }
}

/* ==========================================================================
   14) EVENT LISTENERS
   ========================================================================== */

/* --- أزرار الوحدات --- */
document.querySelectorAll('#module-buttons .neu-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const mod = btn.dataset.mod;
    if (mod !== 'all' && state.selectedMod === mod) setSelectedModule('all');
    else setSelectedModule(mod);
  });
});

/* --- Auto-rotate --- */
document.getElementById('btn-autorotate').addEventListener('click', function () {
  state.autoRotate = !state.autoRotate;
  this.classList.toggle('toggle-on', state.autoRotate);
});

/* --- Explode --- */
document.getElementById('btn-explode').addEventListener('click', function () {
  state.targetExplode = state.targetExplode > 0.2 ? 0.0 : 1.0;
  this.classList.toggle('toggle-on', state.targetExplode > 0.2);
});

/* --- Zoom --- */
document.getElementById('btn-zoom-in').addEventListener('click', function () {
  state.targetZoom = Math.min(1.85, state.targetZoom + 0.16);
});
document.getElementById('btn-zoom-out').addEventListener('click', function () {
  state.targetZoom = Math.max(0.55, state.targetZoom - 0.16);
});

/* --- Reset --- */
document.getElementById('btn-reset').addEventListener('click', function () {
  state.yaw = -0.56;
  state.pitch = 0.34;
  state.targetZoom = 1.0;
  state.targetExplode = 0.0;
  state.targetPanX = 0;
  state.targetPanY = 0;
  state.autoRotate = false;
  document.getElementById('btn-explode').classList.remove('toggle-on');
  document.getElementById('btn-autorotate').classList.remove('toggle-on');
  closeTextbookPanel();
  setSelectedModule('all');
  updateAngleInputs();
});

/* --- Angle inputs --- */
document.getElementById('input-yaw').addEventListener('change', applyAngleInputs);
document.getElementById('input-pitch').addEventListener('change', applyAngleInputs);
document.getElementById('btn-zero-angle').addEventListener('click', function () {
  state.yaw = 0;
  state.pitch = 0;
  updateAngleInputs();
});

/* --- إغلاق اللوحة --- */
document.getElementById('textbook-close').addEventListener('click', function () {
  closeTextbookPanel();
  state.selectedSubItem = null;
  onInspectSelection({ type: 'module', modKey: state.selectedMod, label: (MODULE_META[state.selectedMod] || {}).callout || '' });
});

/* --- Prev/Next --- */
panelPrevBtn.addEventListener('click', function () { navigateSubItem(-1); });
panelNextBtn.addEventListener('click', function () { navigateSubItem(+1); });

/* --- Escape --- */
window.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && state.panel.open) {
    closeTextbookPanel();
    state.selectedSubItem = null;
    onInspectSelection({ type: 'module', modKey: state.selectedMod, label: (MODULE_META[state.selectedMod] || {}).callout || '' });
  }
});

/* --- سحب الـ bottom sheet --- */
let sheetDragStartY = 0;
let sheetDragStartHeight = 45;

sheetHandle.addEventListener('pointerdown', function (e) {
  state.panel.isDraggingSheet = true;
  sheetDragStartY = e.clientY;
  sheetDragStartHeight = state.panel.sheetHeight;
  e.preventDefault();
});

/* --- Pointer Down على الكانفس (بدء السحب) --- */
canvas.addEventListener('pointerdown', function (e) {
  state.dragging = true;
  state.dragMoved = false;
  state.lastX = e.clientX;
  state.lastY = e.clientY;
});

/* --- Pointer Move على النافذة (سحب الشيت + Hover + Drag) --- */
window.addEventListener('pointermove', function (e) {
  // (أ) سحب الشيت
  if (state.panel.isDraggingSheet) {
    const dy = e.clientY - sheetDragStartY;
    const dyPercent = (dy / height) * 100;
    let newH = sheetDragStartHeight - dyPercent;
    newH = clamp(newH, 25, 85);
    state.panel.sheetHeight = newH;
    panelEl.style.height = newH + 'vh';
    return;
  }

  // (ب) Hover
  if (!state.dragging) {
    const hit = findHitTarget(e.clientX, e.clientY);
    state.hoveredSubItem = hit;
    canvas.style.cursor = hit ? 'pointer' : 'grab';

    if (hit && !state.panel.open && e.pointerType !== 'touch') {
      hoverTip.textContent = hit.label;
      hoverTip.style.left = e.clientX + 'px';
      hoverTip.style.top = e.clientY + 'px';
      hoverTip.classList.add('visible');
    } else {
      hoverTip.classList.remove('visible');
    }
    return;
  }

  // (ج) Drag (تدوير)
  const dx = e.clientX - state.lastX;
  const dy = e.clientY - state.lastY;
  if (Math.abs(dx) + Math.abs(dy) > 3) state.dragMoved = true;
  state.lastX = e.clientX;
  state.lastY = e.clientY;
  state.yaw += dx * 0.0085;
  state.pitch = clamp(state.pitch + dy * 0.0075, -Math.PI / 3, Math.PI / 3);
  updateAngleInputs();
});

/* --- Pointer Up على النافذة --- */
window.addEventListener('pointerup', function (e) {
  // إنهاء سحب الشيت
  if (state.panel.isDraggingSheet) {
    state.panel.isDraggingSheet = false;
    if (state.panel.sheetHeight < 30) closeTextbookPanel();
    return;
  }

  // كشف الكليك (مفيش سحب)
  const wasClick = state.dragging && !state.dragMoved;
  state.dragging = false;
  if (!wasClick) return;

  // تجاهل الكليكات على UI عناصر ثابتة
  if (e.target && e.target.closest && e.target.closest('aside, nav, header, #bottom-dock')) return;

  const hit = findHitTarget(e.clientX, e.clientY);

  // مفيش هدف → إغلاق اللوحة
  if (!hit) {
    if (state.panel.open) {
      closeTextbookPanel();
      state.selectedSubItem = null;
      onInspectSelection(null);
    }
    return;
  }

  // تغيير الوحدة لو الهدف من وحدة تانية
  if (state.selectedMod !== hit.modKey) setSelectedModule(hit.modKey);

  // نفس العنصر + اللوحة مفتوحة → Toggle off
  const alreadySelected = state.selectedSubItem && state.selectedSubItem.id === hit.id;
  if (alreadySelected && state.panel.open) {
    closeTextbookPanel();
    state.selectedSubItem = null;
    onInspectSelection({ type: 'module', modKey: hit.modKey, label: (MODULE_META[hit.modKey] || {}).callout || '' });
    return;
  }

  // تحديد عنصر جديد
  state.selectedSubItem = hit;
  onInspectSelection({ type: 'sub-element', id: hit.id, modKey: hit.modKey, label: hit.label, sx: hit.sx, sy: hit.sy, worldPos: hit.worldPos });

  const side = hit.sx > width / 2 ? 'right' : 'left';
  openTextbookPanel(hit, side);
});

/* --- Touch: Pinch Zoom --- */
canvas.addEventListener('touchstart', function (e) {
  if (e.touches.length === 2) {
    state.pinchDist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
  }
}, { passive: true });

canvas.addEventListener('touchmove', function (e) {
  if (e.touches.length === 2 && state.pinchDist) {
    const dist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY
    );
    const ratio = dist / state.pinchDist;
    state.targetZoom = clamp(state.targetZoom * ratio, 0.55, 1.85);
    state.pinchDist = dist;
  }
}, { passive: true });

canvas.addEventListener('touchend', function () {
  state.pinchDist = null;
}, { passive: true });

/* --- Wheel Zoom --- */
canvas.addEventListener('wheel', function (e) {
  e.preventDefault();
  const delta = e.deltaY > 0 ? -0.1 : 0.1;
  state.targetZoom = clamp(state.targetZoom + delta, 0.55, 1.85);
}, { passive: false });
