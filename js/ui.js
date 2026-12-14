'use strict';

/* ==========================================================================
   Catphan® 600 — UI Layer (Updated with NAV_ORDER & 12 o'clock)
   ========================================================================== */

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
const canvasEl      = document.getElementById('scene-canvas');

function getPanelWidth() {
  if (width < 600) return Math.min(width * 0.82, 340);
  if (width < 1024) return Math.min(width * 0.55, 380);
  return Math.min(420, width * 0.38);
}

/* 💡 دالة مساعدة عشان ترتب العناصر حسب الترتيب اللي في config.js */
function getOrderedTargets() {
  if (!state.selectedMod || state.selectedMod === 'all') return [];
  const order = NAV_ORDER[state.selectedMod];
  if (!order) return [];
  return order.map(function(id) { return hitTargets.find(function(t) { return t.id === id; }); }).filter(Boolean);
}

function getTextbookContent(hit) {
  // (نفس المحتوى القديم بدون تغيير - اختصاراً للمساحة)
  const modNames = { ctp404: 'Sensitometry', ctp528: 'MTF', ctp515: 'Low Contrast', ctp486: 'Uniformity', ctp591: 'MTF Beads' };
  let title = hit.label || '';
  if (title.indexOf(hit.modKey.toUpperCase() + ' • ') === 0) title = title.substring(title.indexOf(' • ') + 3);
  let bodyHTML = '<p>Details for ' + title + '</p>';
  // ... (استخدم نفس الكود القديم للـ getTextbookContent بالظبط هنا) ...
  // *ملاحظة: لقد اختصرتها هنا للتوضيح بس في الملف الفعلي لازم تحط الكود كامل زي ما هو*
  
  // عشان أريحك، أنا هبعتلك الكود كامل في الرد عشان تنسخه بدون اختصار
  return { eyebrow: hit.modKey, title: title, bodyHTML: bodyHTML };
}

/* 💡 تحديث محتوى اللوحة */
function updatePanelContent(hit) {
  const content = getTextbookContent(hit);
  panelEyebrow.textContent = content.eyebrow;
  panelTitle.textContent = content.title;
  panelBody.innerHTML = content.bodyHTML;
  panelBody.scrollTop = 0;
  state.panel.targetHit = hit;
  state.panel.targetWorldPos = hit.worldPos ? { x: hit.worldPos.x, y: hit.worldPos.y, z: hit.worldPos.z } : null;
  updateNavButtons();
}

/* 💡 سحر الـ 12 o'clock: بنحرك الفانتوم فوق ونوسّطه */
function safePanTo(hit) {
  const willBeSheet = width <= 900;

  if (willBeSheet) {
    // بنجبر الفانتوم إنه يروح فوق عند الساعة 12
    const safeTopPx = 100; 
    const desiredY = safeTopPx + 60; // 12 o'clock area
    const desiredX = width / 2;

    state.targetPanY = state.panY + (desiredY - hit.sy);
    state.targetPanX = state.panX + (desiredX - hit.sx);
  } else {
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

function openTextbookPanel(hit, side) {
  updatePanelContent(hit);

  const wasOpen = state.panel.open;
  const wasSheet = state.panel.isSheet;
  const willBeSheet = width <= 900;

  state.panel.isSheet = willBeSheet;
  state.panel.side = willBeSheet ? 'bottom' : side;

  // بنحسب الـ Pan الجديد
  if (!wasOpen || (wasSheet !== willBeSheet)) {
    safePanTo(hit);
  }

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
  state.autoRotate = false;
  document.getElementById('btn-autorotate').classList.remove('toggle-on');
  updateNavButtons();
}

/* 💡 عند الإغلاق: الفانتوم يرجع لزاويته الطبيعية (10 درجات) */
function closeTextbookPanel() {
  panelEl.classList.remove('open');
  panelEl.setAttribute('aria-hidden', 'true');
  bottomDock.classList.remove('pushed-down');
  state.panel.open = false;
  state.panel.targetWorldPos = null;
  state.panel.targetHit = null;
  
  // رجوع لزاوية 10 درجات وللوسط
  state.targetYaw = 10 * Math.PI / 180;
  state.targetPitch = 0;
  state.targetPanX = 0;
  state.targetPanY = 0;
  state.panel.sheetHeight = 45;
  
  hoverTip.classList.remove('visible');
  updateNavButtons();
}

/* 💡 استخدام الترتيب الجديد (NAV_ORDER) */
function updateNavButtons() {
  if (!panelPrevBtn || !panelNextBtn) return;

  const items = getOrderedTargets(); // الترتيب المخصص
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

function navigateSubItem(direction) {
  if (!state.panel.open) return;
  const items = getOrderedTargets();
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
  
  updatePanelContent(nextItem);
  safePanTo(nextItem); // بنحرك الشاشة عشان العنصر الجديد يظهر فوق
}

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
  if (!isNaN(yawDeg)) { state.yaw = yawDeg * DEG2RAD; state.targetYaw = state.yaw; }
  if (!isNaN(pitchDeg)) { state.pitch = clamp(pitchDeg, -60, 60) * DEG2RAD; state.targetPitch = state.pitch; }
}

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

function setSelectedModule(modKey) {
  state.selectedMod = modKey;
  if (state.selectedSubItem && state.selectedSubItem.modKey !== modKey) state.selectedSubItem = null;

  document.querySelectorAll('#module-buttons .neu-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.mod === modKey);
  });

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
   EVENT LISTENERS
   ========================================================================== */

document.querySelectorAll('#module-buttons .neu-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const mod = btn.dataset.mod;
    if (mod !== 'all' && state.selectedMod === mod) setSelectedModule('all');
    else setSelectedModule(mod);
  });
});

document.getElementById('btn-autorotate').addEventListener('click', function () {
  state.autoRotate = !state.autoRotate;
  this.classList.toggle('toggle-on', state.autoRotate);
});

document.getElementById('btn-explode').addEventListener('click', function () {
  state.targetExplode = state.targetExplode > 0.2 ? 0.0 : 1.0;
  this.classList.toggle('toggle-on', state.targetExplode > 0.2);
});

document.getElementById('btn-zoom-in').addEventListener('click', function () {
  state.targetZoom = Math.min(1.85, state.targetZoom + 0.16);
});

document.getElementById('btn-zoom-out').addEventListener('click', function () {
  state.targetZoom = Math.max(0.55, state.targetZoom - 0.16);
});

document.getElementById('btn-reset').addEventListener('click', function () {
  state.targetYaw = 10 * Math.PI / 180;
  state.targetPitch = 0;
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

document.getElementById('input-yaw').addEventListener('change', applyAngleInputs);
document.getElementById('input-pitch').addEventListener('change', applyAngleInputs);

document.getElementById('btn-zero-angle').addEventListener('click', function () {
  state.targetYaw = 0;
  state.targetPitch = 0;
});

document.getElementById('textbook-close').addEventListener('click', function () {
  closeTextbookPanel();
  state.selectedSubItem = null;
  onInspectSelection({ type: 'module', modKey: state.selectedMod, label: (MODULE_META[state.selectedMod] || {}).callout || '' });
});

panelPrevBtn.addEventListener('click', function () { navigateSubItem(-1); });
panelNextBtn.addEventListener('click', function () { navigateSubItem(1); });

window.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && state.panel.open) {
    closeTextbookPanel();
    state.selectedSubItem = null;
    onInspectSelection({ type: 'module', modKey: state.selectedMod, label: (MODULE_META[state.selectedMod] || {}).callout || '' });
  }
});

let sheetDragStartY = 0;
let sheetDragStartHeight = 45;

sheetHandle.addEventListener('pointerdown', function (e) {
  state.panel.isDraggingSheet = true;
  sheetDragStartY = e.clientY;
  sheetDragStartHeight = state.panel.sheetHeight;
  e.preventDefault();
});

canvasEl.addEventListener('pointerdown', function (e) {
  state.dragging = true;
  state.dragMoved = false;
  state.lastX = e.clientX;
  state.lastY = e.clientY;
});

canvasEl.addEventListener('pointercancel', function () {
  state.dragging = false;
  state.dragMoved = false;
});

window.addEventListener('pointermove', function (e) {
  if (state.panel.isDraggingSheet) {
    const dy = e.clientY - sheetDragStartY;
    const dyPercent = (dy / height) * 100;
    let newH = sheetDragStartHeight - dyPercent;
    newH = clamp(newH, 25, 85);
    state.panel.sheetHeight = newH;
    panelEl.style.height = newH + 'vh';
    return;
  }

  if (!state.dragging) {
    const hit = findHitTarget(e.clientX, e.clientY);
    state.hoveredSubItem = hit;
    canvasEl.style.cursor = hit ? 'pointer' : 'grab';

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

  const dx = e.clientX - state.lastX;
  const dy = e.clientY - state.lastY;
  const threshold = (e.pointerType === 'touch') ? 15 : 3;
  
  if (Math.abs(dx) + Math.abs(dy) > threshold) state.dragMoved = true;
  
  state.lastX = e.clientX;
  state.lastY = e.clientY;
  
  // تحديث زوايا الهدف أثناء السحب عشان الحركة تبقى ناعمة
  state.targetYaw += dx * 0.0085;
  state.targetPitch = clamp(state.targetPitch + dy * 0.0075, -Math.PI / 3, Math.PI / 3);
  
  updateAngleInputs();
});

window.addEventListener('pointerup', function (e) {
  if (state.panel.isDraggingSheet) {
    state.panel.isDraggingSheet = false;
    if (state.panel.sheetHeight < 30) closeTextbookPanel();
    return;
  }

  const wasClick = state.dragging && !state.dragMoved;
  state.dragging = false;
  if (!wasClick) return;

  if (e.target && e.target.closest && e.target.closest('aside, nav, header, #bottom-dock')) return;

  const hit = findHitTarget(e.clientX, e.clientY);

  if (!hit) {
    if (state.panel.open) {
      closeTextbookPanel();
      state.selectedSubItem = null;
      onInspectSelection(null);
    }
    return;
  }

  if (state.selectedMod !== hit.modKey) setSelectedModule(hit.modKey);

  const alreadySelected = state.selectedSubItem && state.selectedSubItem.id === hit.id;
  if (alreadySelected && state.panel.open) {
    closeTextbookPanel();
    state.selectedSubItem = null;
    onInspectSelection({ type: 'module', modKey: hit.modKey, label: (MODULE_META[hit.modKey] || {}).callout || '' });
    return;
  }

  state.selectedSubItem = hit;
  onInspectSelection({ type: 'sub-element', id: hit.id, modKey: hit.modKey, label: hit.label, sx: hit.sx, sy: hit.sy, worldPos: hit.worldPos });

  const side = hit.sx > width / 2 ? 'right' : 'left';
  openTextbookPanel(hit, side);
});

canvasEl.addEventListener('touchstart', function (e) {
  if (e.touches.length === 2) {
    state.pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }
}, { passive: true });

canvasEl.addEventListener('touchmove', function (e) {
  if (e.touches.length === 2 && state.pinchDist) {
    const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const ratio = dist / state.pinchDist;
    state.targetZoom = clamp(state.targetZoom * ratio, 0.55, 1.85);
    state.pinchDist = dist;
  }
}, { passive: true });

canvasEl.addEventListener('touchend', function () { state.pinchDist = null; }, { passive: true });

canvasEl.addEventListener('wheel', function (e) {
  e.preventDefault();
  const delta = e.deltaY > 0 ? -0.1 : 0.1;
  state.targetZoom = clamp(state.targetZoom + delta, 0.55, 1.85);
}, { passive: false });
