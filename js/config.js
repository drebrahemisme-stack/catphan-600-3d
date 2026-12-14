'use strict';

/* ==========================================================================
   Catphan® 600 — Configuration & Data
   ========================================================================== */

/* ---------- 1) الأبعاد الفيزيائية ---------- */
const PHANTOM_R         = 112;
const PHANTOM_INNER_R   = PHANTOM_R - 4;
const MODULE_DEPTH      = 42;
const MODULE_HALF_DEPTH = MODULE_DEPTH / 2;
const MODULE_SPACING    = 52;

/* مواضع Z للوحدات الخمس */
const MODULE_Z = {
  ctp486: -2 * MODULE_SPACING,
  ctp515: -1 * MODULE_SPACING,
  ctp528:  0,
  ctp404:  1 * MODULE_SPACING,
  ctp591:  2 * MODULE_SPACING
};

const MODULE_ORDER = ['ctp486', 'ctp515', 'ctp528', 'ctp404', 'ctp591'];

/* ---------- 2) بيانات الوحدات ---------- */
const MODULE_META = {
  ctp404: {
    code: 'CTP404',
    title: 'Sensitometry & Geometry',
    arabic: 'قياس الحساسية والهندسة',
    bodyTint: [182, 232, 248],
    capTint:  [208, 242, 254],
    accent:   'rgba(2, 132, 199, 0.85)',
    callout:  'شريحة 1 • CTP404: قياس الحساسية والهندسة'
  },
  ctp528: {
    code: 'CTP528',
    title: 'High Resolution / MTF',
    arabic: 'الدقة المكانية والـ MTF',
    bodyTint: [175, 228, 250],
    capTint:  [204, 240, 254],
    accent:   'rgba(2, 132, 199, 0.85)',
    callout:  'شريحة 2 • CTP528: الدقة المكانية والـ MTF'
  },
  ctp515: {
    code: 'CTP515',
    title: 'Low Contrast',
    arabic: 'التباين المنخفض',
    bodyTint: [178, 234, 236],
    capTint:  [206, 244, 246],
    accent:   'rgba(13, 148, 136, 0.85)',
    callout:  'شريحة 3 • CTP515: أهداف التباين المنخفض'
  },
  ctp486: {
    code: 'CTP486',
    title: 'Uniformity',
    arabic: 'تجانس الصورة',
    bodyTint: [190, 234, 250],
    capTint:  [214, 245, 254],
    accent:   'rgba(30, 41, 59, 0.7)',
    callout:  'شريحة 4 • CTP486: التجانس المائي'
  },
  ctp591: {
    code: 'CTP591',
    title: 'Slice Thickness & MTF Beads',
    arabic: 'سماكة الشريحة وكرات MTF',
    bodyTint: [220, 215, 250],
    capTint:  [233, 230, 254],
    accent:   'rgba(124, 58, 237, 0.85)',
    callout:  'شريحة 5 • CTP591: سماكة الشريحة وكرات MTF'
  }
};

/* ---------- 3) CTP404 ---------- */
const CTP404_INSERTS = [
  { id: 'ctp404-air',   name: 'Air',         hu: -1000, huTol: 100, rgb: [71, 85, 105],   spec: 0.12, angle: 0,                short: 'Air (−1000 HU)' },
  { id: 'ctp404-tef',   name: 'Teflon',      hu: 990,   huTol: 100, rgb: [248, 250, 252], spec: 0.45, angle: Math.PI * 0.25,  short: 'Teflon (+990 HU)' },
  { id: 'ctp404-del',   name: 'Delrin',      hu: 340,   huTol: 40,  rgb: [186, 198, 212], spec: 0.25, angle: Math.PI * 0.5,   short: 'Delrin (+340 HU)' },
  { id: 'ctp404-acr',   name: 'Acrylic',     hu: 120,   huTol: 30,  rgb: [56, 189, 248],  spec: 0.32, angle: Math.PI * 0.75,  short: 'Acrylic (+120 HU)' },
  { id: 'ctp404-pol',   name: 'Polystyrene', hu: -35,   huTol: 30,  rgb: [251, 191, 36],  spec: 0.30, angle: Math.PI,         short: 'Polystyrene (−35 HU)' },
  { id: 'ctp404-ldpe',  name: 'LDPE',        hu: -100,  huTol: 30,  rgb: [45, 212, 191],  spec: 0.25, angle: Math.PI * 1.25,  short: 'LDPE (−100 HU)' },
  { id: 'ctp404-pmp',   name: 'PMP',         hu: -200,  huTol: 30,  rgb: [167, 139, 250], spec: 0.28, angle: Math.PI * 1.5,   short: 'PMP (−200 HU)' },
  { id: 'ctp404-water', name: 'Water vial',  hu: 0,     huTol: 5,   rgb: [186, 230, 253], spec: 0.22, angle: Math.PI * 1.75,  short: 'Water vial (0 HU)' }
];

const CTP404_INSERT_RADIUS_MM  = 11.5;
const CTP404_INSERT_RING_MM    = 64;

const CTP404_ACRYLIC_SPHERES = [
  { id: 'ctp404-sphere-1', dMM: 2,  x: -40, y: -40, rgb: [56, 189, 248] },
  { id: 'ctp404-sphere-2', dMM: 4,  x: -20, y: -40, rgb: [56, 189, 248] },
  { id: 'ctp404-sphere-3', dMM: 6,  x:   0, y: -40, rgb: [56, 189, 248] },
  { id: 'ctp404-sphere-4', dMM: 8,  x:  20, y: -40, rgb: [56, 189, 248] },
  { id: 'ctp404-sphere-5', dMM: 10, x:  40, y: -40, rgb: [56, 189, 248] }
];

const CTP404_GEOMETRY_NODES = [
  { id: 'ctp404-node-1', label: 'Air node #1',    isTeflon: false, rgb: [148, 163, 184], x: -25, y: 25 },
  { id: 'ctp404-node-2', label: 'Teflon pin #2',  isTeflon: true,  rgb: [248, 250, 252], x:  25, y: 25 },
  { id: 'ctp404-node-3', label: 'Air node #3',    isTeflon: false, rgb: [148, 163, 184], x: -25, y: -25 },
  { id: 'ctp404-node-4', label: 'Air node #4',    isTeflon: false, rgb: [148, 163, 184], x:  25, y: -25 }
];
const CTP404_GEOMETRY_DISTANCE_MM = 50;

const CTP404_RAMP_ANGLE_DEG = 23;
const CTP404_RAMPS = [
  { id: 'ctp404-ramp-1', label: 'Ramp #1 — 23° wire (slice thickness)', baseX: -55, baseY: 55, slopeDir: +1 },
  { id: 'ctp404-ramp-2', label: 'Ramp #2 — 23° wire (slice thickness)', baseX:  55, baseY: 55, slopeDir: -1 }
];

/* ---------- 4) CTP528 ---------- */
const CTP528_GAUGE_COUNT     = 21;
const CTP528_GAUGE_RING_MM   = 68;
const CTP528_GAUGE_INNER_MM  = 44;
const CTP528_BEAD_DIAMETER_MM = 0.28;
const CTP528_BEADS = [
  { id: 'ctp528-bead-1', x: -22, y: -16, label: 'Tungsten bead #1 (⌀0.28 mm) — PSF / MTF' },
  { id: 'ctp528-bead-2', x:  22, y:  16, label: 'Tungsten bead #2 (⌀0.28 mm) — PSF / MTF' }
];

/* ---------- 5) CTP515 ---------- */
const CTP515_SUPRA_CONTRASTS = [
  { level: 1.0, label: '1.0%', rgb: [45, 212, 191],  ringRadiusMM: 48 },
  { level: 0.5, label: '0.5%', rgb: [14, 165, 233],  ringRadiusMM: 62 },
  { level: 0.3, label: '0.3%', rgb: [99, 102, 241],  ringRadiusMM: 76 }
];
const CTP515_SUPRA_DIAMETERS_MM = [2, 3, 4, 5, 6, 7, 8, 9, 15];

const CTP515_SUB_CONTRAST       = 1.0;
const CTP515_SUB_DIAMETERS_MM   = [3, 5, 7, 9];
const CTP515_SUB_RING_MM        = 30;

/* ---------- 6) CTP486 ---------- */
const CTP486_ROI_RADIUS_MM = 14;
const CTP486_ROI_RING_MM   = 70;
const CTP486_ROIS = [
  { id: 'ctp486-roi-center', cx: 0, cy: 0, angle: 0, label: 'Central ROI' },
  { id: 'ctp486-roi-top',    cx: 0, cy: -CTP486_ROI_RING_MM, angle: -Math.PI / 2, label: 'Top ROI (12 o\'clock)' },
  { id: 'ctp486-roi-right',  cx: CTP486_ROI_RING_MM, cy: 0, angle: 0, label: 'Right ROI (3 o\'clock)' },
  { id: 'ctp486-roi-bottom', cx: 0, cy: CTP486_ROI_RING_MM, angle: Math.PI / 2, label: 'Bottom ROI (6 o\'clock)' },
  { id: 'ctp486-roi-left',   cx: -CTP486_ROI_RING_MM, cy: 0, angle: Math.PI, label: 'Left ROI (9 o\'clock)' }
];

/* ---------- 7) CTP591 ---------- */
const CTP591_BEAD_COUNT        = 4;
const CTP591_BEAD_DIAMETER_MM  = 0.28;
const CTP591_BEADS = [
  { id: 'ctp591-bead-1', x: -40, y: 0, label: 'Bead #1 (⌀0.28 mm)' },
  { id: 'ctp591-bead-2', x: -14, y: 0, label: 'Bead #2 (⌀0.28 mm)' },
  { id: 'ctp591-bead-3', x:  14, y: 0, label: 'Bead #3 (⌀0.28 mm)' },
  { id: 'ctp591-bead-4', x:  40, y: 0, label: 'Bead #4 (⌀0.28 mm)' }
];
const CTP591_RAMPS = [
  { id: 'ctp591-ramp-coarse', label: 'Coarse bead ramp (slice 2–10 mm)', rgb: [124, 58, 237], baseX: -50, baseY: -50 },
  { id: 'ctp591-ramp-fine',   label: 'Fine bead ramp (slice 0.5–2 mm)',  rgb: [219, 39, 119], baseX:  50, baseY: -50 }
];

/* ---------- 8) HU Table ---------- */
const HU_TABLE = [
  { material: 'Teflon',      expected: '+990',  tolerance: '100' },
  { material: 'Delrin',      expected: '+340',  tolerance: '40'  },
  { material: 'Acrylic',     expected: '+120',  tolerance: '30'  },
  { material: 'Polystyrene', expected: '−35',   tolerance: '30'  },
  { material: 'LDPE',        expected: '−100',  tolerance: '30'  },
  { material: 'PMP',         expected: '−200',  tolerance: '30'  },
  { material: 'Water',       expected: '0',     tolerance: '5'   },
  { material: 'Air',         expected: '−1000', tolerance: '100' }
];

/* ---------- 9) Segments (Performance) ---------- */
const SEGMENTS_DESKTOP = { body: 48, small: 28, tiny: 20 };
const SEGMENTS_MOBILE  = { body: 28, small: 18, tiny: 14 };

function getSegments() {
  const isMobile = Math.min(window.innerWidth, window.innerHeight) < 700;
  return isMobile ? SEGMENTS_MOBILE : SEGMENTS_DESKTOP;
}

/* ---------- 10) ترتيب التنقل المخصص (Next/Prev) ---------- */
const NAV_ORDER = {
  ctp404: [
    'ctp404-air', 'ctp404-tef', 'ctp404-del', 'ctp404-acr', 'ctp404-pol', 'ctp404-ldpe', 'ctp404-pmp', 'ctp404-water',
    'ctp404-sphere-1', 'ctp404-sphere-2', 'ctp404-sphere-3', 'ctp404-sphere-4', 'ctp404-sphere-5',
    'ctp404-node-1', 'ctp404-node-2', 'ctp404-node-3', 'ctp404-node-4',
    'ctp404-ramp-1', 'ctp404-ramp-2'
  ],
  ctp528: [
    'ctp528-lp-1', 'ctp528-lp-2', 'ctp528-lp-3', 'ctp528-lp-4', 'ctp528-lp-5', 'ctp528-lp-6', 'ctp528-lp-7', 'ctp528-lp-8', 'ctp528-lp-9', 'ctp528-lp-10',
    'ctp528-lp-11', 'ctp528-lp-12', 'ctp528-lp-13', 'ctp528-lp-14', 'ctp528-lp-15', 'ctp528-lp-16', 'ctp528-lp-17', 'ctp528-lp-18', 'ctp528-lp-19', 'ctp528-lp-20', 'ctp528-lp-21',
    'ctp528-bead-1', 'ctp528-bead-2'
  ],
  ctp515: [
    'ctp515-supra-1-2', 'ctp515-supra-1-3', 'ctp515-supra-1-4', 'ctp515-supra-1-5', 'ctp515-supra-1-6', 'ctp515-supra-1-7', 'ctp515-supra-1-8', 'ctp515-supra-1-9', 'ctp515-supra-1-15',
    'ctp515-supra-0.5-2', 'ctp515-supra-0.5-3', 'ctp515-supra-0.5-4', 'ctp515-supra-0.5-5', 'ctp515-supra-0.5-6', 'ctp515-supra-0.5-7', 'ctp515-supra-0.5-8', 'ctp515-supra-0.5-9', 'ctp515-supra-0.5-15',
    'ctp515-supra-0.3-2', 'ctp515-supra-0.3-3', 'ctp515-supra-0.3-4', 'ctp515-supra-0.3-5', 'ctp515-supra-0.3-6', 'ctp515-supra-0.3-7', 'ctp515-supra-0.3-8', 'ctp515-supra-0.3-9', 'ctp515-supra-0.3-15',
    'ctp515-sub-3', 'ctp515-sub-5', 'ctp515-sub-7', 'ctp515-sub-9'
  ],
  ctp486: [
    'ctp486-roi-center', 'ctp486-roi-top', 'ctp486-roi-right', 'ctp486-roi-bottom', 'ctp486-roi-left'
  ],
  ctp591: [
    'ctp591-bead-1', 'ctp591-bead-2', 'ctp591-bead-3', 'ctp591-bead-4',
    'ctp591-ramp-coarse', 'ctp591-ramp-fine'
  ]
};
