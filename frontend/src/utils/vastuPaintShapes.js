/**
 * Astrojit Vastu CAD — Paint-Style Shapes, Arrows, Freehand, Curves, Clouds, Hatching & Architectural/Vastu Symbols
 * Coordinate space: Plot-normalized percentage coordinates so every drawn shape scales cleanly with zoom,
 * plot resizing, PNG/SVG export, and A3 printing.
 */

export const PAINT_DRAW_TOOLS = [
  // Lines & Arrows
  { id: 'line',           en: 'Line',          ta: 'கோடு',            kind: 'line',     desc: 'Straight line (hold Shift for 0°/45°/90°)' },
  { id: 'dashed',         en: 'Dashed Line',   ta: 'புள்ளிக் கோடு',    kind: 'line',     desc: 'Dashed axis / reference / setback line' },
  { id: 'arrow',          en: 'Arrow',         ta: 'அம்புக்குறி',     kind: 'line',     desc: 'Single directional arrow (→)' },
  { id: 'double_arrow',   en: 'Dim Arrow',     ta: 'இரு அம்பு',       kind: 'line',     desc: 'Double-headed dimension arrow (↔) with live ft readout' },
  { id: 'elbow_arrow',    en: 'L-Arrow',       ta: 'L-அம்பு',          kind: 'line',     desc: '90° elbow flow arrow (stairs, circulation, drainage)' },
  { id: 'curve',          en: 'Curve / Arc',   ta: 'வளைவு',           kind: 'line',     desc: 'Curved arc line (arches, garden edge, energy path)' },
  { id: 'curved_arrow',   en: 'Curve Arrow',   ta: 'வளைவு அம்பு',     kind: 'line',     desc: 'Curved directional arrow (clockwise flow / stair turn)' },
  { id: 'u_arrow',        en: 'U-Turn Arrow',  ta: 'U-திருப்பம்',     kind: 'box',      desc: 'U-shaped dog-leg stair / return flow arrow' },
  // Basic & Polygon Shapes
  { id: 'rect',           en: 'Rectangle',     ta: 'செவ்வகம்',         kind: 'box',      desc: 'Rectangle / Box (hold Shift for perfect square)' },
  { id: 'round_rect',     en: 'Round Box',     ta: 'வளைவுப் பெட்டி',   kind: 'box',      desc: 'Rounded-corner rectangle / callout box' },
  { id: 'ellipse',        en: 'Circle/Oval',   ta: 'வட்டம்',           kind: 'box',      desc: 'Circle / Oval (hold Shift for perfect circle)' },
  { id: 'triangle',       en: 'Triangle',      ta: 'முக்கோணம்',        kind: 'box',      desc: 'Isosceles triangle (gable, Agni zone, marker)' },
  { id: 'right_triangle', en: 'Right Tri',     ta: 'செங்கோணம்',        kind: 'box',      desc: 'Right-angled triangle (corner bevel / ramp / slope)' },
  { id: 'diamond',        en: 'Diamond',       ta: 'வைரம்',            kind: 'box',      desc: 'Diamond / Rhombus marker' },
  { id: 'pentagon',       en: 'Pentagon',      ta: 'ஐங்கோணம்',         kind: 'box',      desc: '5-sided Pentagon shape' },
  { id: 'hexagon',        en: 'Hexagon',       ta: 'அறுகோணம்',         kind: 'box',      desc: '6-sided Hexagon (gazebo / mandapam)' },
  { id: 'octagon',        en: 'Octagon',       ta: 'எண்கோணம்',         kind: 'box',      desc: '8-sided Octagon (Ashtadik Vastu zone)' },
  { id: 'trapezoid',      en: 'Trapezoid',     ta: 'சரிவகம்',          kind: 'box',      desc: 'Trapezoid / sloped roof or chamfered site shape' },
  { id: 'star',           en: 'Star',          ta: 'நட்சத்திரம்',      kind: 'box',      desc: '5-point Star highlight (auspicious focal point)' },
  // Architectural & Paint Annotation Tools
  { id: 'hatch_rect',     en: 'Hatch Slab',    ta: 'கோடு நிரப்பு',     kind: 'box',      desc: 'Diagonal hatched rectangle (loft, sunken slab, setback)' },
  { id: 'cross_box',      en: 'OTS / Duct ⊠',  ta: 'OTS / குழி ⊠',    kind: 'box',      desc: 'Open-to-Sky (OTS) / Shaft / Void box with X cross' },
  { id: 'callout',        en: 'Callout',       ta: 'குறிப்பு குமிழ்',  kind: 'box',      desc: 'Speech callout box with pointer tail for notes' },
  { id: 'cloud',          en: 'Rev Cloud',     ta: 'மாற்ற மேகம்',     kind: 'box',      desc: 'AutoCAD revision cloud bubble to mark Vastu edits' },
  { id: 'textbox',        en: 'Text Box',      ta: 'உரைப் பெட்டி',    kind: 'box',      desc: 'Editable annotation text box' },
  // Freehand Brushes & Eraser
  { id: 'freehand',       en: 'Pencil',        ta: 'பென்சில்',         kind: 'freehand', desc: 'Freehand pencil / sketch pen' },
  { id: 'highlighter',    en: 'Highlighter',   ta: 'ஹைலைட்டர்',        kind: 'freehand', desc: 'Semi-transparent wide marker highlighter' },
  { id: 'eraser',         en: 'Eraser',        ta: 'அழிப்பான்',        kind: 'eraser',   desc: 'Click any drawn shape, line or symbol to erase it' },
];

export const PAINT_STAMP_SYMBOLS = [
  // Directional & Architectural Flow Symbols
  { id: 'sym_north',     en: 'North ↑',     ta: 'வடக்கு ↑',     category: 'arch',  color: '#0F2340', fill: '#FEF3C7', label: 'N' },
  { id: 'sym_entry',     en: 'Entry ➔',     ta: 'நுழைவு ➔',     category: 'arch',  color: '#059669', fill: '#D1FAE5', label: 'ENTRY' },
  { id: 'sym_slope',     en: 'Slope ↘',     ta: 'சரிவு ↘',      category: 'arch',  color: '#0284C7', fill: '#E0F2FE', label: 'SLOPE' },
  { id: 'sym_up',        en: 'Stair UP',    ta: 'மேலே ↑',       category: 'arch',  color: '#475569', fill: '#F1F5F9', label: 'UP' },
  { id: 'sym_spiral',    en: 'Spiral St',   ta: 'சுழல் படி',    category: 'arch',  color: '#334155', fill: '#E2E8F0', label: 'UP' },
  { id: 'sym_sun',       en: 'Sun Path',    ta: 'சூரியன்',      category: 'arch',  color: '#D97706', fill: '#FEF3C7', label: 'SUN' },
  { id: 'sym_wind',      en: 'Air Flow',    ta: 'காற்று',       category: 'arch',  color: '#0891B2', fill: '#CFFAFE', label: 'AIR' },
  { id: 'sym_level',     en: 'Level ±0',    ta: 'மட்டம் ±0',    category: 'arch',  color: '#334155', fill: '#FFFFFF', label: "+0.0'" },
  { id: 'sym_section',   en: 'Section A',   ta: 'பிரிவு A',     category: 'arch',  color: '#1E293B', fill: '#F8FAFC', label: 'A-A' },
  { id: 'sym_center',    en: 'Center ℄',    ta: 'மையம் ℄',      category: 'arch',  color: '#7C3AED', fill: '#F3E8FF', label: 'CL' },
  { id: 'sym_earth',     en: 'Earthing',    ta: 'எர்த்',        category: 'arch',  color: '#15803D', fill: '#DCFCE7', label: 'EARTH' },
  { id: 'sym_drain',     en: 'Floor Trap',  ta: 'தரை வடிகால்',  category: 'arch',  color: '#BE185D', fill: '#FCE7F3', label: 'FT' },
  { id: 'sym_tank',      en: 'Tank / Sump', ta: 'நீர்த்தொட்டி', category: 'arch',  color: '#0369A1', fill: '#E0F2FE', label: 'TANK' },
  { id: 'sym_cctv',      en: 'CCTV Cam',    ta: 'CCTV',         category: 'arch',  color: '#1D4ED8', fill: '#DBEAFE', label: 'CCTV' },
  { id: 'sym_wifi',      en: 'Wi-Fi',       ta: 'வைஃபை',        category: 'arch',  color: '#0284C7', fill: '#E0F2FE', label: 'WiFi' },
  { id: 'sym_fire',      en: 'Fire Ext',    ta: 'தீயணைப்பான்',  category: 'arch',  color: '#DC2626', fill: '#FEE2E2', label: 'FIRE' },
  // Vastu & Sacred Markers
  { id: 'sym_swastik',   en: 'Swastik',     ta: 'சுவஸ்திக்',    category: 'vastu', color: '#B91C1C', fill: '#FEE2E2', label: '' },
  { id: 'sym_om',        en: 'Om (ॐ)',      ta: 'ஓம் (ॐ)',      category: 'vastu', color: '#C2410C', fill: '#FFEDD5', label: 'ॐ' },
  { id: 'sym_pyramid',   en: 'Pyramid',     ta: 'பிரமிட்',      category: 'vastu', color: '#B45309', fill: '#FEF3C7', label: 'PYR' },
  { id: 'sym_brahma',    en: 'Brahma ◎',    ta: 'பிரம்மம் ◎',   category: 'vastu', color: '#D97706', fill: '#FFFBEB', label: 'BRAHMA' },
  { id: 'sym_check',     en: 'Vastu OK ✓',  ta: 'சுபம் ✓',      category: 'vastu', color: '#059669', fill: '#D1FAE5', label: '' },
  { id: 'sym_cross',     en: 'Dosha ✕',     ta: 'தோஷம் ✕',      category: 'vastu', color: '#DC2626', fill: '#FEE2E2', label: '' },
];

export const PAINT_STROKE_COLORS = [
  '#0F172A', '#B91C1C', '#EA580C', '#D97706', '#059669', '#0284C7',
  '#2563EB', '#7C3AED', '#DB2777', '#475569', '#15803D', '#78350F',
];

export const PAINT_FILL_COLORS = [
  'none', '#FFFFFF', '#FEF3C7', '#FEE2E2', '#D1FAE5', '#DBEAFE',
  '#EDE9FE', '#FCE7F3', '#FFEDD5', '#CFFAFE', '#F1F5F9', '#FEF9C3',
];

export const PAINT_STROKE_WIDTHS = [1.2, 2, 3.2, 5, 7.5];

export function isLineLikeShape(shapeType) {
  return ['line', 'dashed', 'arrow', 'double_arrow', 'elbow_arrow', 'curve', 'curved_arrow'].includes(shapeType);
}

export function isSymbolShape(shapeType) {
  return String(shapeType || '').startsWith('sym_');
}

export function isFreehandShape(shapeType) {
  return shapeType === 'freehand' || shapeType === 'highlighter';
}

export function getStrokeDashArray(lineStyle, shapeType) {
  const style = lineStyle || (shapeType === 'dashed' ? 'dashed' : 'solid');
  if (style === 'dashed') return '6 4';
  if (style === 'dotted') return '2 3';
  return undefined;
}

/**
 * Compute normalized bounding box in plot % coords for any paint shape.
 */
export function getPaintShapeBoundsPct(sh) {
  if (!sh) return { x1: 0, y1: 0, x2: 0, y2: 0, cx: 0, cy: 0, w: 0, h: 0 };
  if (isFreehandShape(sh.shapeType) && Array.isArray(sh.points) && sh.points.length > 0) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    sh.points.forEach((pt) => {
      if (pt.xPct < minX) minX = pt.xPct;
      if (pt.yPct < minY) minY = pt.yPct;
      if (pt.xPct > maxX) maxX = pt.xPct;
      if (pt.yPct > maxY) maxY = pt.yPct;
    });
    return {
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
      cx: (minX + maxX) / 2,
      cy: (minY + maxY) / 2,
      w: Math.max(0.5, maxX - minX),
      h: Math.max(0.5, maxY - minY),
    };
  }
  const x1 = Math.min(sh.x1Pct ?? 10, sh.x2Pct ?? 20);
  const y1 = Math.min(sh.y1Pct ?? 10, sh.y2Pct ?? 20);
  const x2 = Math.max(sh.x1Pct ?? 10, sh.x2Pct ?? 20);
  const y2 = Math.max(sh.y1Pct ?? 10, sh.y2Pct ?? 20);
  return {
    x1,
    y1,
    x2,
    y2,
    cx: (x1 + x2) / 2,
    cy: (y1 + y2) / 2,
    w: Math.max(0.5, x2 - x1),
    h: Math.max(0.5, y2 - y1),
  };
}

/**
 * Shift any paint shape by (dxPct, dyPct), clamped safely inside [1, 99].
 */
export function shiftPaintShapePct(sh, dxPct, dyPct) {
  const clamp = (v) => Math.max(1, Math.min(99, Number(v.toFixed(2))));
  if (isFreehandShape(sh.shapeType) && Array.isArray(sh.points)) {
    const b = getPaintShapeBoundsPct(sh);
    const cdx = Math.max(1 - b.x1, Math.min(99 - b.x2, dxPct));
    const cdy = Math.max(1 - b.y1, Math.min(99 - b.y2, dyPct));
    return {
      ...sh,
      points: sh.points.map((pt) => ({ xPct: clamp(pt.xPct + cdx), yPct: clamp(pt.yPct + cdy) })),
    };
  }
  const b = getPaintShapeBoundsPct(sh);
  const cdx = Math.max(1 - b.x1, Math.min(99 - b.x2, dxPct));
  const cdy = Math.max(1 - b.y1, Math.min(99 - b.y2, dyPct));
  return {
    ...sh,
    x1Pct: clamp((sh.x1Pct ?? 10) + cdx),
    y1Pct: clamp((sh.y1Pct ?? 10) + cdy),
    x2Pct: clamp((sh.x2Pct ?? 20) + cdx),
    y2Pct: clamp((sh.y2Pct ?? 20) + cdy),
  };
}

/**
 * Build regular N-gon polygon points inside (x, y, w, h).
 */
export function buildRegularPolygonPoints(x, y, w, h, sides = 6, startAngle = -Math.PI / 2) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2;
  const ry = h / 2;
  const pts = [];
  for (let i = 0; i < sides; i += 1) {
    const a = startAngle + (i * 2 * Math.PI) / sides;
    pts.push(`${(cx + Math.cos(a) * rx).toFixed(1)},${(cy + Math.sin(a) * ry).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Build polygon points string for a 5-point star inside (x, y, w, h).
 */
export function buildStarPoints(x, y, w, h) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rxOut = w / 2;
  const ryOut = h / 2;
  const rxIn = rxOut * 0.4;
  const ryIn = ryOut * 0.4;
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rx = i % 2 === 0 ? rxOut : rxIn;
    const ry = i % 2 === 0 ? ryOut : ryIn;
    pts.push(`${(cx + Math.cos(angle) * rx).toFixed(1)},${(cy + Math.sin(angle) * ry).toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Build AutoCAD-style scalloped revision cloud SVG path around (x, y, w, h).
 */
export function buildRevisionCloudPath(x, y, w, h) {
  const stepX = Math.max(12, Math.min(22, w / Math.max(2, Math.round(w / 16))));
  const stepY = Math.max(12, Math.min(22, h / Math.max(2, Math.round(h / 16))));
  const nx = Math.max(2, Math.round(w / stepX));
  const ny = Math.max(2, Math.round(h / stepY));
  const dx = w / nx;
  const dy = h / ny;
  const rx = dx * 0.56;
  const ry = dy * 0.56;
  const segs = [`M ${x.toFixed(1)} ${y.toFixed(1)}`];
  for (let i = 0; i < nx; i += 1) {
    segs.push(`A ${rx.toFixed(1)} ${(dx * 0.4).toFixed(1)} 0 0 1 ${(x + (i + 1) * dx).toFixed(1)} ${y.toFixed(1)}`);
  }
  for (let i = 0; i < ny; i += 1) {
    segs.push(`A ${(dy * 0.4).toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${(x + w).toFixed(1)} ${(y + (i + 1) * dy).toFixed(1)}`);
  }
  for (let i = 0; i < nx; i += 1) {
    segs.push(`A ${rx.toFixed(1)} ${(dx * 0.4).toFixed(1)} 0 0 1 ${(x + w - (i + 1) * dx).toFixed(1)} ${(y + h).toFixed(1)}`);
  }
  for (let i = 0; i < ny; i += 1) {
    segs.push(`A ${(dy * 0.4).toFixed(1)} ${ry.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${(y + h - (i + 1) * dy).toFixed(1)}`);
  }
  segs.push('Z');
  return segs.join(' ');
}

/**
 * Build quadratic Bezier control point for a smooth bowed curve from p1 to p2.
 */
export function buildCurveControlPoint(p1, p2) {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  const bow = Math.min(55, Math.max(12, len * 0.28));
  const nx = len > 0.5 ? -dy / len : 0;
  const ny = len > 0.5 ? dx / len : -1;
  return { x: mx + nx * bow, y: my + ny * bow };
}

/**
 * Build filled arrowhead polygon points at tip (tx, ty) arriving from (fx, fy).
 */
export function buildArrowheadPoints(fx, fy, tx, ty, size = 9) {
  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy);
  if (len < 1) return '';
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const baseX = tx - ux * size;
  const baseY = ty - uy * size;
  const halfW = size * 0.46;
  const p1x = baseX + px * halfW;
  const p1y = baseY + py * halfW;
  const p2x = baseX - px * halfW;
  const p2y = baseY - py * halfW;
  return `${tx.toFixed(1)},${ty.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
}

/**
 * Compute snapped line endpoint (0°, 45°, 90°, 135°, 180°, etc.) when Shift is held.
 */
export function snapLineAngle(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x: x2, y: y2 };
  const angle = Math.atan2(dy, dx);
  const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
  return {
    x: x1 + Math.cos(snapped) * len,
    y: y1 + Math.sin(snapped) * len,
  };
}
