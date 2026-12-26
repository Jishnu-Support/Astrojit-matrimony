/**
 * Shared Wall Thickness, 4-Side Room Wall, Shared/Merged Wall (9" / 4.5" / 0"),
 * Outer-to-Outer Built-Up Math, Consumed vs Remaining Clear Space Audit,
 * Setback, and Compound Wall Calculation Engine for Astrojit Vastu 2D/3D CAD.
 */

export const WALL_THICKNESS_PRESETS = [
  { val: 9, label: '9" (230 mm)', short: '9"' },
  { val: 6, label: '6" (150 mm)', short: '6"' },
  { val: 4.5, label: '4.5" (115 mm)', short: '4.5"' },
  { val: 11.5, label: '11.5" (290 mm)', short: '11.5"' },
  { val: 0, label: '0" (Open / Merged)', short: '0"' },
];

export const GATE_TYPES = [
  { id: 'double_swing', en: 'Double Swing', ta: 'இரட்டை கதவு கேட்', defaultW: 12 },
  { id: 'sliding',      en: 'Sliding Gate', ta: 'ஸ்லைடிங் கேட்',     defaultW: 12 },
  { id: 'single_swing', en: 'Single Swing', ta: 'ஒற்றை கேட்',       defaultW: 8 },
  { id: 'arch_double',  en: 'Arch + Double', ta: 'ஆர்ச் + கேட்',     defaultW: 12 },
  { id: 'wicket',       en: 'Wicket (Walk)', ta: 'சிறிய நடை கேட்',   defaultW: 4 },
];

export const GATE_LIGHT_TYPES = [
  { id: 'globe',     en: 'Globe Lamp',      ta: 'உருண்டை விளக்கு',  defaultW: 12 },
  { id: 'lantern',   en: 'Heritage Lantern', ta: 'லாந்தர் விளக்கு', defaultW: 15 },
  { id: 'solar_led', en: 'Solar Pillar LED', ta: 'சோலார் விளக்கு',  defaultW: 10 },
  { id: 'bollard',   en: 'Modern Bollard',   ta: 'நவீன தூண் விளக்கு', defaultW: 12 },
  { id: 'flood',     en: 'Warm Spot/Flood',  ta: 'ஃப்ளட் லைட்',     defaultW: 24 },
];

export const GATE_LIGHT_PLACEMENTS = [
  { id: 'both_pillars',     en: 'Both Pillars (2)',  ta: 'இரு தூண்கள் (2)', count: 2 },
  { id: 'pillars_and_arch', en: '2 Pillars + Arch (3)', ta: '2 தூண் + ஆர்ச் (3)', count: 3 },
  { id: 'left_pillar',      en: 'Left Pillar (1)',   ta: 'இடது தூண் (1)',   count: 1 },
  { id: 'right_pillar',     en: 'Right Pillar (1)',  ta: 'வலது தூண் (1)',   count: 1 },
];

export const GATE_LIGHT_COLORS = [
  { id: 'warm',     en: 'Warm 3000K',     ta: 'மஞ்சள் (3000K)', hex: '#F59E0B', glow: '#FDE68A', threeHex: 0xffd27d },
  { id: 'daylight', en: 'Daylight 4000K', ta: 'இயற்கை (4000K)', hex: '#FEF3C7', glow: '#FEF9C3', threeHex: 0xfff5d6 },
  { id: 'cool',     en: 'Cool 6500K',     ta: 'வெள்ளை (6500K)', hex: '#BAE6FD', glow: '#E0F2FE', threeHex: 0xdbeafe },
];

export const DEFAULT_WALL_SPECS = {
  outerUniform: true,
  outerIn: 9,
  outerNorthIn: 9,
  outerSouthIn: 9,
  outerEastIn: 9,
  outerWestIn: 9,
  // false (Standard Indian Civil Plan): entered Build L x B IS Outer-to-Outer (outer walls sit inside L x B).
  // true: entered Build L x B is Clear Inner span (outer walls added outside L x B).
  includeOuterInLength: false,
  defaultInnerIn: 4.5,
  wallHeightFt: 10.5,
  compoundThicknessIn: 9,
  compoundUniformHeight: false,
  compoundHeightFt: 6,
  compoundNorthH: 5,
  compoundSouthH: 7,
  compoundEastH: 5,
  compoundWestH: 7,
  compoundGateWidthFt: 10,
  compoundGates: [], // Array of user-defined Compound Gate objects with Pillar Lights
  sharedWalls: {}, // { "roomA__roomB": 9 | 4.5 | 0 }
};

export function normalizeCompoundGate(raw, idx = 0) {
  const g = raw || {};
  const side = ['N', 'S', 'E', 'W'].includes(String(g.side || '').toUpperCase())
    ? String(g.side).toUpperCase()
    : 'E';
  const gateType = GATE_TYPES.some((t) => t.id === g.gateType) ? g.gateType : 'double_swing';
  const lightType = GATE_LIGHT_TYPES.some((t) => t.id === g.lightType) ? g.lightType : 'globe';
  const lightPlacement = GATE_LIGHT_PLACEMENTS.some((p) => p.id === g.lightPlacement) ? g.lightPlacement : 'both_pillars';
  const lightColor = GATE_LIGHT_COLORS.some((c) => c.id === g.lightColor) ? g.lightColor : 'warm';
  return {
    id: g.id || `cgate-${Date.now()}-${idx}`,
    label: g.label || (gateType === 'wicket' ? 'Wicket Gate' : 'Main Gate'),
    side, // 'N' | 'S' | 'E' | 'W'
    gateType, // 'double_swing' | 'sliding' | 'single_swing' | 'arch_double' | 'wicket'
    widthFt: Math.max(2.5, Math.min(30, Number(g.widthFt) || (gateType === 'wicket' ? 4 : 12))),
    heightFt: Math.max(3, Math.min(12, Number(g.heightFt) || 6.5)),
    offsetFt: Math.max(0.5, Number(g.offsetFt) || 3), // Distance from West (for N/S) or North (for E/W) corner
    hasPillars: g.hasPillars !== false,
    pillarSizeIn: [12, 15, 18].includes(Number(g.pillarSizeIn)) ? Number(g.pillarSizeIn) : 15,
    pillarHeightFt: Math.max(4, Math.min(14, Number(g.pillarHeightFt) || 7.5)),
    lightsEnabled: g.lightsEnabled !== false,
    lightPlacement, // 'both_pillars' | 'pillars_and_arch' | 'left_pillar' | 'right_pillar'
    lightType, // 'globe' | 'lantern' | 'solar_led' | 'bollard' | 'flood'
    lightColor, // 'warm' | 'daylight' | 'cool'
    lightWatts: Math.max(3, Math.min(100, Number(g.lightWatts) || 12)),
  };
}

export function createCompoundGate(side = 'E', plotN = 40, plotS = 40, plotE = 30, plotW = 30, overrides = {}) {
  const s = ['N', 'S', 'E', 'W'].includes(String(side || '').toUpperCase()) ? String(side).toUpperCase() : 'E';
  const sideLen = s === 'N' ? Number(plotN) || 40 : s === 'S' ? Number(plotS) || 40 : s === 'E' ? Number(plotE) || 30 : Number(plotW) || 30;
  const gateType = overrides.gateType || 'double_swing';
  const defaultW = gateType === 'wicket' ? 4 : Math.min(12, Math.max(6, Math.round(sideLen * 0.32)));
  const widthFt = Math.min(Math.max(2.5, sideLen - 2), Number(overrides.widthFt) || defaultW);
  // Default auspicious Vastu offset:
  // E/W wall -> towards North-East / North-West (near top = small offset from North)
  // N wall -> towards North-East (near right = larger offset from West)
  // S wall -> towards South-East (near right = larger offset from West)
  let defaultOffset = 3;
  if (s === 'N' || s === 'S') {
    defaultOffset = Math.max(1.5, Number((sideLen - widthFt - 2.5).toFixed(1)));
  } else {
    defaultOffset = Math.max(1.5, Math.min(Number((sideLen - widthFt - 1.5).toFixed(1)), 3.5));
  }
  return normalizeCompoundGate({
    id: `cgate-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: gateType === 'wicket' ? 'Wicket Gate' : 'Main Gate',
    side: s,
    gateType,
    widthFt,
    heightFt: gateType === 'wicket' ? 6 : 6.5,
    offsetFt: defaultOffset,
    hasPillars: true,
    pillarSizeIn: gateType === 'wicket' ? 12 : 15,
    pillarHeightFt: gateType === 'wicket' ? 6.5 : 7.5,
    lightsEnabled: true,
    lightPlacement: gateType === 'arch_double' ? 'pillars_and_arch' : 'both_pillars',
    lightType: 'globe',
    lightColor: 'warm',
    lightWatts: 12,
    ...overrides,
  });
}

/**
 * Evaluate Vastu Zone & Auspiciousness of a Compound Gate along its plot boundary side.
 */
export function evaluateCompoundGateVastu(gate, sideLenFt) {
  const len = Math.max(1, Number(sideLenFt) || 30);
  const centerFt = (Number(gate.offsetFt) || 0) + (Number(gate.widthFt) || 10) / 2;
  const ratio = Math.max(0, Math.min(1, centerFt / len));
  const side = String(gate.side || 'E').toUpperCase();

  if (side === 'E') {
    if (ratio <= 0.45) return { zone: 'NE-E', good: true, labelEn: 'Auspicious NE/E Gate', labelTa: 'உத்தம வடகிழக்கு கேட்' };
    if (ratio <= 0.65) return { zone: 'E', good: true, labelEn: 'Good East Center', labelTa: 'நல்ல கிழக்கு மையம்' };
    return { zone: 'SE', good: false, labelEn: 'SE Caution (Shift North)', labelTa: 'தென்கிழக்கு (வடக்கே நகர்த்துக)' };
  }
  if (side === 'N') {
    if (ratio >= 0.52) return { zone: 'NE-N', good: true, labelEn: 'Auspicious NE/N Gate', labelTa: 'உத்தம வடகிழக்கு கேட்' };
    if (ratio >= 0.35) return { zone: 'N', good: true, labelEn: 'Good North Center', labelTa: 'நல்ல வடக்கு மையம்' };
    return { zone: 'NW', good: false, labelEn: 'NW Caution (Shift East)', labelTa: 'வடமேற்கு (கிழக்கே நகர்த்துக)' };
  }
  if (side === 'S') {
    if (ratio >= 0.55) return { zone: 'SE-S', good: true, labelEn: 'Auspicious SE Gate', labelTa: 'உத்தம தென்கிழக்கு கேட்' };
    return { zone: 'SW', good: false, labelEn: 'SW Avoid (Shift East)', labelTa: 'தென்மேற்கு தவிர்க்க (கிழக்கே நகர்த்துக)' };
  }
  // West wall
  if (ratio <= 0.48) return { zone: 'NW-W', good: true, labelEn: 'Auspicious NW Gate', labelTa: 'உத்தம வடமேற்கு கேட்' };
  return { zone: 'SW', good: false, labelEn: 'SW Avoid (Shift North)', labelTa: 'தென்மேற்கு தவிர்க்க (வடக்கே நகர்த்துக)' };
}

/**
 * Compute exact light count & 2D/3D plot coordinates (in feet from plot NW corner) for a gate's lights.
 */
export function getCompoundGateLights(gate, plotW, plotH) {
  if (!gate || !gate.lightsEnabled) return [];
  const side = String(gate.side || 'E').toUpperCase();
  const sideLen = (side === 'N' || side === 'S') ? (Number(plotW) || 40) : (Number(plotH) || 30);
  const wFt = Math.min(Math.max(2.5, Number(gate.widthFt) || 10), Math.max(2.5, sideLen - 1));
  const offFt = Math.max(0.5, Math.min(sideLen - wFt - 0.5, Number(gate.offsetFt) || 2));
  const pHalf = ((Number(gate.pillarSizeIn) || 15) / 12) / 2;

  const startCoord = Math.max(0.3, offFt - pHalf);
  const endCoord = Math.min(sideLen - 0.3, offFt + wFt + pHalf);
  const midCoord = offFt + wFt / 2;

  const toPt = (alongFt, slot) => {
    if (side === 'N') return { xFt: alongFt, yFt: 0, slot, gateId: gate.id };
    if (side === 'S') return { xFt: alongFt, yFt: Number(plotH) || 30, slot, gateId: gate.id };
    if (side === 'E') return { xFt: Number(plotW) || 40, yFt: alongFt, slot, gateId: gate.id };
    return { xFt: 0, yFt: alongFt, slot, gateId: gate.id };
  };

  const pl = gate.lightPlacement || 'both_pillars';
  const pts = [];
  if (pl === 'both_pillars' || pl === 'left_pillar' || pl === 'pillars_and_arch') {
    pts.push(toPt(startCoord, 'left'));
  }
  if (pl === 'both_pillars' || pl === 'right_pillar' || pl === 'pillars_and_arch') {
    pts.push(toPt(endCoord, 'right'));
  }
  if (pl === 'pillars_and_arch') {
    pts.push(toPt(midCoord, 'arch'));
  }
  return pts;
}

export function normalizeWallSpecs(raw) {
  const s = { ...DEFAULT_WALL_SPECS, ...(raw || {}) };
  s.sharedWalls = { ...(raw?.sharedWalls || {}) };
  s.compoundGates = Array.isArray(raw?.compoundGates)
    ? raw.compoundGates.map((g, i) => normalizeCompoundGate(g, i))
    : [];
  return s;
}

/**
 * Format decimal feet into crisp architectural Feet'-Inches" (preserving half-inches like 4.5" or 7.5").
 * Examples: 29 -> 29'-0", 24.625 -> 24'-7.5", 4.375 -> 4'-4.5"
 */
export function formatFeetInches(decimalFt) {
  const num = Number(decimalFt);
  if (!Number.isFinite(num) || num < 0) return `0'-0"`;
  const totalInRaw = num * 12;
  const totalIn = Math.round(totalInRaw * 2) / 2;
  const ft = Math.floor(totalIn / 12);
  const remIn = Number((totalIn - ft * 12).toFixed(1));
  const inStr = Number.isInteger(remIn) ? String(remIn) : String(remIn);
  return `${ft}'-${inStr}"`;
}

export function getSharedWallPairKey(idA, idB) {
  return [String(idA), String(idB)].sort().join('__');
}

export function getOuterWallIn(wallSpecs, side) {
  const ws = normalizeWallSpecs(wallSpecs);
  if (ws.outerUniform) return Number(ws.outerIn) || 9;
  if (side === 'north') return Number(ws.outerNorthIn) || 9;
  if (side === 'south') return Number(ws.outerSouthIn) || 9;
  if (side === 'east') return Number(ws.outerEastIn) || 9;
  if (side === 'west') return Number(ws.outerWestIn) || 9;
  return Number(ws.outerIn) || 9;
}

export function getCompoundWallHeights(wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  if (ws.compoundUniformHeight) {
    const h = Math.max(2, Number(ws.compoundHeightFt) || 6);
    return { north: h, south: h, east: h, west: h };
  }
  return {
    north: Math.max(2, Number(ws.compoundNorthH) || 5),
    south: Math.max(2, Number(ws.compoundSouthH) || 7),
    east: Math.max(2, Number(ws.compoundEastH) || 5),
    west: Math.max(2, Number(ws.compoundWestH) || 7),
  };
}

/**
 * Compute full Building Outer-to-Outer & Inner Clear Design Dimensions including Outer Wall Inches.
 */
export function computeOuterWallDesignDims(buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const bw = Math.max(0, Number(buildW) || 0);
  const bh = Math.max(0, Number(buildH) || 0);
  const outerNIn = getOuterWallIn(ws, 'north');
  const outerSIn = getOuterWallIn(ws, 'south');
  const outerEIn = getOuterWallIn(ws, 'east');
  const outerWIn = getOuterWallIn(ws, 'west');

  const outerNFt = outerNIn / 12;
  const outerSFt = outerSIn / 12;
  const outerEFt = outerEIn / 12;
  const outerWFt = outerWIn / 12;

  // false (default) => Build L×B is Outer-to-Outer (outer walls sit INSIDE buildW×buildH)
  // true => Outer walls added OUTSIDE buildW×buildH
  const includeOuterInLength = ws.includeOuterInLength === true;
  const addW = outerWFt + outerEFt;
  const addH = outerNFt + outerSFt;

  const totalOuterW = includeOuterInLength ? Number((bw + addW).toFixed(4)) : bw;
  const totalOuterH = includeOuterInLength ? Number((bh + addH).toFixed(4)) : bh;
  const innerSpanW = includeOuterInLength ? bw : Math.max(0.5, Number((bw - addW).toFixed(4)));
  const innerSpanH = includeOuterInLength ? bh : Math.max(0.5, Number((bh - addH).toFixed(4)));

  // Inner clear floor coordinates inside [0..buildW] × [0..buildH]
  const innerMinX = includeOuterInLength ? 0 : outerWFt;
  const innerMaxX = includeOuterInLength ? bw : Math.max(outerWFt + 1, bw - outerEFt);
  const innerMinY = includeOuterInLength ? 0 : outerNFt;
  const innerMaxY = includeOuterInLength ? bh : Math.max(outerNFt + 1, bh - outerSFt);

  const totalOuterAreaSqFt = Math.round(totalOuterW * totalOuterH);
  const innerAreaSqFt = Math.round(innerSpanW * innerSpanH);

  return {
    includeOuterInLength,
    outerNIn,
    outerSIn,
    outerEIn,
    outerWIn,
    outerNFt,
    outerSFt,
    outerEFt,
    outerWFt,
    innerMinX,
    innerMaxX,
    innerMinY,
    innerMaxY,
    totalOuterW,
    totalOuterH,
    innerSpanW,
    innerSpanH,
    totalOuterAreaSqFt,
    innerAreaSqFt,
    outerWallAreaSqFt: Math.max(0, totalOuterAreaSqFt - innerAreaSqFt),
    labelOuterW: formatFeetInches(totalOuterW),
    labelOuterH: formatFeetInches(totalOuterH),
    labelInnerW: formatFeetInches(innerSpanW),
    labelInnerH: formatFeetInches(innerSpanH),
    wallNoteW: `${outerWIn}"W+${outerEIn}"E`,
    wallNoteH: `${outerNIn}"N+${outerSIn}"S`,
  };
}

/**
 * Resolve a room's 4-side wall thicknesses (in inches).
 */
export function getRoomFourSideWallsIn(room, buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const dims = computeOuterWallDesignDims(buildW, buildH, ws);
  const eps = 0.55;
  const x = Number(room.xFt ?? 0);
  const y = Number(room.yFt ?? 0);
  const w = Number(room.wFt ?? 0);
  const h = Number(room.hFt ?? 0);
  const rw = room.walls || {};

  const isNorthOuter = y <= dims.innerMinY + eps;
  const isSouthOuter = y + h >= dims.innerMaxY - eps;
  const isWestOuter = x <= dims.innerMinX + eps;
  const isEastOuter = x + w >= dims.innerMaxX - eps;

  return {
    north: rw.north !== undefined && rw.north !== '' ? Number(rw.north) : (isNorthOuter ? getOuterWallIn(ws, 'north') : Number(ws.defaultInnerIn)),
    south: rw.south !== undefined && rw.south !== '' ? Number(rw.south) : (isSouthOuter ? getOuterWallIn(ws, 'south') : Number(ws.defaultInnerIn)),
    east: rw.east !== undefined && rw.east !== '' ? Number(rw.east) : (isEastOuter ? getOuterWallIn(ws, 'east') : Number(ws.defaultInnerIn)),
    west: rw.west !== undefined && rw.west !== '' ? Number(rw.west) : (isWestOuter ? getOuterWallIn(ws, 'west') : Number(ws.defaultInnerIn)),
    isOuter: { north: isNorthOuter, south: isSouthOuter, east: isEastOuter, west: isWestOuter },
  };
}

/**
 * Detect all adjacent/touching room pairs that share a common wall segment
 * (whether flush OR separated by a 4.5"–12" masonry partition wall gap).
 */
export function detectSharedRoomWalls(rooms, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const list = Array.isArray(rooms) ? rooms : [];
  const pairs = [];
  const seen = new Set();
  const minGap = -0.25;
  const maxGap = 1.05; // detects 0" flush, 4.5" (0.375'), 6" (0.5'), 9" (0.75'), 11.5" (0.96')

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const ax1 = Number(a.xFt ?? 0);
    const ay1 = Number(a.yFt ?? 0);
    const ax2 = ax1 + Number(a.wFt ?? 0);
    const ay2 = ay1 + Number(a.hFt ?? 0);

    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      const bx1 = Number(b.xFt ?? 0);
      const by1 = Number(b.yFt ?? 0);
      const bx2 = bx1 + Number(b.wFt ?? 0);
      const by2 = by1 + Number(b.hFt ?? 0);

      let sideOnA = null;
      let sideOnB = null;
      let sharedLen = 0;
      let actualGapFt = 0;

      // Vertical shared wall (A East faces B West, or A West faces B East)
      const overlapY = Math.min(ay2, by2) - Math.max(ay1, by1);
      if (overlapY >= 1.0) {
        const gAE = bx1 - ax2;
        const gAW = ax1 - bx2;
        if (gAE >= minGap && gAE <= maxGap) {
          sideOnA = 'east';
          sideOnB = 'west';
          sharedLen = overlapY;
          actualGapFt = Math.max(0, gAE);
        } else if (gAW >= minGap && gAW <= maxGap) {
          sideOnA = 'west';
          sideOnB = 'east';
          sharedLen = overlapY;
          actualGapFt = Math.max(0, gAW);
        }
      }

      // Horizontal shared wall (A South faces B North, or A North faces B South)
      const overlapX = Math.min(ax2, bx2) - Math.max(ax1, bx1);
      if (!sideOnA && overlapX >= 1.0) {
        const gAS = by1 - ay2;
        const gAN = ay1 - by2;
        if (gAS >= minGap && gAS <= maxGap) {
          sideOnA = 'south';
          sideOnB = 'north';
          sharedLen = overlapX;
          actualGapFt = Math.max(0, gAS);
        } else if (gAN >= minGap && gAN <= maxGap) {
          sideOnA = 'north';
          sideOnB = 'south';
          sharedLen = overlapX;
          actualGapFt = Math.max(0, gAN);
        }
      }

      if (sideOnA) {
        const pairKey = getSharedWallPairKey(a.id, b.id);
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        const hasExplicit = ws.sharedWalls[pairKey] !== undefined;
        const thicknessIn = hasExplicit ? Number(ws.sharedWalls[pairKey]) : Number(ws.defaultInnerIn ?? 4.5);
        pairs.push({
          pairKey,
          roomA: a,
          roomB: b,
          sideOnA,
          sideOnB,
          sharedLengthFt: Number(sharedLen.toFixed(1)),
          actualGapFt: Number(actualGapFt.toFixed(3)),
          thicknessIn,
          isConfigured: hasExplicit,
        });
      }
    }
  }
  return pairs;
}

/**
 * Determine the effective wall thickness (in inches) for a single polygon edge `ed`
 * of room `rm` (used in both 2D SVG and 3D Three.js wall extrusion).
 */
export function getEdgeWallThicknessIn(ed, rm, allRooms, buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const dims = computeOuterWallDesignDims(buildW, buildH, ws);
  const four = getRoomFourSideWallsIn(rm, buildW, buildH, ws);
  const eps = 0.55;
  const x1 = ed.p1.x;
  const y1 = ed.p1.y;
  const x2 = ed.p2.x;
  const y2 = ed.p2.y;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  let side = 'north';
  if (ed.orientation === 'H') {
    side = Math.abs(y1 - rm.yFt) <= Math.abs(y1 - (rm.yFt + rm.hFt)) ? 'north' : 'south';
  } else {
    side = Math.abs(x1 - rm.xFt) <= Math.abs(x1 - (rm.xFt + rm.wFt)) ? 'west' : 'east';
  }

  const onOuterN = ed.orientation === 'H' && y1 <= dims.innerMinY + eps;
  const onOuterS = ed.orientation === 'H' && y1 >= dims.innerMaxY - eps;
  const onOuterW = ed.orientation === 'V' && x1 <= dims.innerMinX + eps;
  const onOuterE = ed.orientation === 'V' && x1 >= dims.innerMaxX - eps;

  if (onOuterN) return rm.walls?.north !== undefined ? Number(rm.walls.north) : getOuterWallIn(ws, 'north');
  if (onOuterS) return rm.walls?.south !== undefined ? Number(rm.walls.south) : getOuterWallIn(ws, 'south');
  if (onOuterW) return rm.walls?.west !== undefined ? Number(rm.walls.west) : getOuterWallIn(ws, 'west');
  if (onOuterE) return rm.walls?.east !== undefined ? Number(rm.walls.east) : getOuterWallIn(ws, 'east');

  if (Array.isArray(allRooms) && ws.sharedWalls) {
    for (const other of allRooms) {
      if (other.id === rm.id) continue;
      const ox1 = Number(other.xFt ?? 0);
      const oy1 = Number(other.yFt ?? 0);
      const ox2 = ox1 + Number(other.wFt ?? 0);
      const oy2 = oy1 + Number(other.hFt ?? 0);
      const touches = ed.orientation === 'H'
        ? (Math.abs(y1 - oy1) <= 1.05 || Math.abs(y1 - oy2) <= 1.05) && midX >= ox1 - 0.3 && midX <= ox2 + 0.3
        : (Math.abs(x1 - ox1) <= 1.05 || Math.abs(x1 - ox2) <= 1.05) && midY >= oy1 - 0.3 && midY <= oy2 + 0.3;
      if (touches) {
        const key = getSharedWallPairKey(rm.id, other.id);
        if (ws.sharedWalls[key] !== undefined) {
          return Number(ws.sharedWalls[key]);
        }
      }
    }
  }

  return four[side];
}

/**
 * Compute Clear Inner Carpet Dimensions (ft) of a room.
 */
export function getRoomClearCarpetDims(room, buildW, buildH, wallSpecs) {
  const four = getRoomFourSideWallsIn(room, buildW, buildH, wallSpecs);
  const wOuter = Number(room.wFt ?? 0);
  const hOuter = Number(room.hFt ?? 0);
  const innerW = Math.max(1, Number(wOuter.toFixed(3)));
  const innerH = Math.max(1, Number(hOuter.toFixed(3)));
  return {
    innerW,
    innerH,
    carpetSqFt: Math.round(innerW * innerH),
    walls: four,
  };
}

/**
 * Compute exact Civil Wall-Stack Consumed Space & Remaining Clear Free Space
 * along both North-South (vertical column stacks) and West-East (horizontal row stacks),
 * counting EVERY shared interior wall strictly ONCE (zero double-counting!).
 */
export function computeWallChainAudit(rooms, buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const dims = computeOuterWallDesignDims(buildW, buildH, ws);
  const list = Array.isArray(rooms) ? rooms : [];

  const analyzeAxis = (axis) => {
    const isNS = axis === 'NS';
    const totalOuterSpan = isNS ? dims.totalOuterH : dims.totalOuterW;
    const outerStartIn = isNS ? dims.outerNIn : dims.outerWIn;
    const outerEndIn = isNS ? dims.outerSIn : dims.outerEIn;
    const outerWallsFt = (outerStartIn + outerEndIn) / 12;
    const innerSpan = isNS ? dims.innerSpanH : dims.innerSpanW;
    const innerMin = isNS ? dims.innerMinY : dims.innerMinX;
    const innerMax = isNS ? dims.innerMaxY : dims.innerMaxX;

    if (list.length === 0) {
      return {
        axis,
        totalOuterSpan,
        outerWallsFt,
        roomsClearFt: 0,
        innerWallsFt: 0,
        innerWallCount: 0,
        totalConsumedFt: outerWallsFt,
        remainingFreeFt: Math.max(0, totalOuterSpan - outerWallsFt),
        chainRooms: [],
        gapStartFt: innerMin,
        gapEndFt: innerMax,
      };
    }

    // Group rooms into overlapping strips along the perpendicular axis and pick the busiest stack
    const perpSamples = new Set();
    list.forEach((r) => {
      const pStart = isNS ? Number(r.xFt ?? 0) : Number(r.yFt ?? 0);
      const pLen = isNS ? Number(r.wFt ?? 0) : Number(r.hFt ?? 0);
      perpSamples.add(Number((pStart + pLen / 2).toFixed(2)));
      perpSamples.add(Number((pStart + Math.min(1.5, pLen * 0.25)).toFixed(2)));
    });

    let bestResult = null;
    for (const sample of perpSamples) {
      const stack = list
        .filter((r) => {
          const p1 = isNS ? Number(r.xFt ?? 0) : Number(r.yFt ?? 0);
          const p2 = p1 + (isNS ? Number(r.wFt ?? 0) : Number(r.hFt ?? 0));
          return sample >= p1 + 0.1 && sample <= p2 - 0.1;
        })
        .sort((a, b) => (isNS ? Number(a.yFt ?? 0) - Number(b.yFt ?? 0) : Number(a.xFt ?? 0) - Number(b.xFt ?? 0)));

      if (stack.length === 0) continue;

      const roomsClearFt = stack.reduce((acc, r) => acc + (isNS ? Number(r.hFt ?? 0) : Number(r.wFt ?? 0)), 0);
      let innerWallsIn = 0;
      let innerWallCount = 0;
      const wallBreakdown = [];

      for (let i = 0; i < stack.length; i++) {
        const r = stack[i];
        const four = getRoomFourSideWallsIn(r, buildW, buildH, ws);
        const startPos = isNS ? Number(r.yFt ?? 0) : Number(r.xFt ?? 0);
        const endPos = startPos + (isNS ? Number(r.hFt ?? 0) : Number(r.wFt ?? 0));
        const startSide = isNS ? 'north' : 'west';
        const endSide = isNS ? 'south' : 'east';

        // 1. Start-side interior closing wall (ONLY if first room in stack doesn't touch outer wall)
        if (i === 0 && startPos > innerMin + 0.65) {
          const wIn = Number(r.walls?.[startSide] ?? ws.defaultInnerIn ?? 4.5);
          if (wIn > 0) {
            innerWallsIn += wIn;
            innerWallCount += 1;
            wallBreakdown.push({ label: `${r.en || r.id} (${startSide[0].toUpperCase()})`, inches: wIn });
          }
        }

        // 2. Wall between room[i] and room[i+1] (shared wall counted strictly ONCE!)
        if (i < stack.length - 1) {
          const next = stack[i + 1];
          const nextStart = isNS ? Number(next.yFt ?? 0) : Number(next.xFt ?? 0);
          const gap = nextStart - endPos;
          const pairKey = getSharedWallPairKey(r.id, next.id);
          if (gap <= 1.25) {
            // Adjacent/merged pair: single shared wall!
            const sharedIn = ws.sharedWalls[pairKey] !== undefined
              ? Number(ws.sharedWalls[pairKey])
              : Number(r.walls?.[endSide] ?? next.walls?.[startSide] ?? ws.defaultInnerIn ?? 4.5);
            if (sharedIn > 0) {
              innerWallsIn += sharedIn;
              innerWallCount += 1;
              wallBreakdown.push({ label: `${r.en || r.id} ↔ ${next.en || next.id}`, inches: sharedIn });
            }
          } else {
            // Separate rooms with an open hallway between them: each has its own closing wall
            const wEnd = Number(r.walls?.[endSide] ?? ws.defaultInnerIn ?? 4.5);
            const wNextStart = Number(next.walls?.[startSide] ?? ws.defaultInnerIn ?? 4.5);
            if (wEnd > 0) { innerWallsIn += wEnd; innerWallCount += 1; wallBreakdown.push({ label: `${r.en || r.id} (${endSide[0].toUpperCase()})`, inches: wEnd }); }
            if (wNextStart > 0) { innerWallsIn += wNextStart; innerWallCount += 1; wallBreakdown.push({ label: `${next.en || next.id} (${startSide[0].toUpperCase()})`, inches: wNextStart }); }
          }
        }

        // 3. End-side interior closing wall (ONLY if last room in stack doesn't touch outer wall)
        if (i === stack.length - 1 && endPos < innerMax - 0.65) {
          const wIn = Number(r.walls?.[endSide] ?? ws.defaultInnerIn ?? 4.5);
          if (wIn > 0) {
            innerWallsIn += wIn;
            innerWallCount += 1;
            wallBreakdown.push({ label: `${r.en || r.id} (${endSide[0].toUpperCase()})`, inches: wIn });
          }
        }
      }

      const innerWallsFt = innerWallsIn / 12;
      const totalConsumedFt = Number((outerWallsFt + roomsClearFt + innerWallsFt).toFixed(4));
      const remainingFreeFt = Number((totalOuterSpan - totalConsumedFt).toFixed(4));

      // Find largest free gap along this stack for visual dimension indicator
      const firstStart = isNS ? Number(stack[0].yFt ?? 0) : Number(stack[0].xFt ?? 0);
      const lastEnd = isNS
        ? Number(stack[stack.length - 1].yFt ?? 0) + Number(stack[stack.length - 1].hFt ?? 0)
        : Number(stack[stack.length - 1].xFt ?? 0) + Number(stack[stack.length - 1].wFt ?? 0);
      const topGap = Math.max(0, firstStart - innerMin);
      const botGap = Math.max(0, innerMax - lastEnd);

      const candidate = {
        axis,
        samplePos: sample,
        totalOuterSpan,
        innerSpan,
        outerWallsFt,
        roomsClearFt,
        innerWallsFt,
        innerWallsIn,
        innerWallCount,
        wallBreakdown,
        totalConsumedFt,
        remainingFreeFt,
        chainRooms: stack,
        freeGapSide: topGap >= botGap ? (isNS ? 'north' : 'west') : (isNS ? 'south' : 'east'),
        freeGapStartFt: topGap >= botGap ? innerMin : lastEnd,
        freeGapEndFt: topGap >= botGap ? firstStart : innerMax,
      };

      if (
        !bestResult ||
        candidate.chainRooms.length > bestResult.chainRooms.length ||
        (candidate.chainRooms.length === bestResult.chainRooms.length && candidate.totalConsumedFt > bestResult.totalConsumedFt)
      ) {
        bestResult = candidate;
      }
    }

    return bestResult || {
      axis,
      totalOuterSpan,
      innerSpan,
      outerWallsFt,
      roomsClearFt: 0,
      innerWallsFt: 0,
      innerWallsIn: 0,
      innerWallCount: 0,
      wallBreakdown: [],
      totalConsumedFt: outerWallsFt,
      remainingFreeFt: Math.max(0, totalOuterSpan - outerWallsFt),
      chainRooms: [],
    };
  };

  return {
    dims,
    ns: analyzeAxis('NS'),
    ew: analyzeAxis('EW'),
  };
}

/**
 * Compute snapped room coordinates so rooms sit strictly inside outer walls
 * and adjacent stacked rooms are separated by their EXACT shared partition wall thickness (4.5" / 9" / 0").
 */
export function computeWallSpacedRoomsPatch(rooms, buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const dims = computeOuterWallDesignDims(buildW, buildH, ws);
  const list = (Array.isArray(rooms) ? rooms : []).map((r) => ({
    ...r,
    x: Number(r.xFt ?? 0),
    y: Number(r.yFt ?? 0),
    w: Number(r.wFt ?? 0),
    h: Number(r.hFt ?? 0),
  }));

  // 1. Clamp every room cleanly inside the inner clear walls [innerMinX..innerMaxX] × [innerMinY..innerMaxY]
  list.forEach((r) => {
    r.x = Math.max(dims.innerMinX, Math.min(Math.max(dims.innerMinX, dims.innerMaxX - r.w), r.x));
    r.y = Math.max(dims.innerMinY, Math.min(Math.max(dims.innerMinY, dims.innerMaxY - r.h), r.y));
    // Snap near South/East outer walls flush against the inner face of the outer wall
    if (dims.innerMaxY - (r.y + r.h) <= 0.85) r.y = Math.max(dims.innerMinY, dims.innerMaxY - r.h);
    if (dims.innerMaxX - (r.x + r.w) <= 0.85) r.x = Math.max(dims.innerMinX, dims.innerMaxX - r.w);
    if (r.y - dims.innerMinY <= 0.85) r.y = dims.innerMinY;
    if (r.x - dims.innerMinX <= 0.85) r.x = dims.innerMinX;
  });

  // 2. Separate vertically adjacent rooms by their exact shared wall thickness (South-to-North pass)
  const byBottomDesc = [...list].sort((a, b) => (b.y + b.h) - (a.y + a.h));
  for (let i = 0; i < byBottomDesc.length; i++) {
    const lower = byBottomDesc[i];
    for (let j = i + 1; j < byBottomDesc.length; j++) {
      const upper = byBottomDesc[j];
      const overlapX = Math.min(lower.x + lower.w, upper.x + upper.w) - Math.max(lower.x, upper.x);
      if (overlapX < 1.0) continue;
      const gapY = lower.y - (upper.y + upper.h);
      if (gapY >= -1.5 && gapY <= 1.05) {
        const pairKey = getSharedWallPairKey(lower.id, upper.id);
        const wallIn = ws.sharedWalls[pairKey] !== undefined ? Number(ws.sharedWalls[pairKey]) : Number(ws.defaultInnerIn ?? 4.5);
        const wallFt = wallIn / 12;
        const targetY = Math.max(dims.innerMinY, Number((lower.y - wallFt - upper.h).toFixed(4)));
        upper.y = targetY;
      }
    }
  }

  // 3. Separate horizontally adjacent rooms by their exact shared wall thickness (West-to-East pass)
  const byLeftAsc = [...list].sort((a, b) => a.x - b.x);
  for (let i = 0; i < byLeftAsc.length; i++) {
    const leftRm = byLeftAsc[i];
    for (let j = i + 1; j < byLeftAsc.length; j++) {
      const rightRm = byLeftAsc[j];
      const overlapY = Math.min(leftRm.y + leftRm.h, rightRm.y + rightRm.h) - Math.max(leftRm.y, rightRm.y);
      if (overlapY < 1.0) continue;
      const gapX = rightRm.x - (leftRm.x + leftRm.w);
      if (gapX >= -1.5 && gapX <= 1.05) {
        const pairKey = getSharedWallPairKey(leftRm.id, rightRm.id);
        const wallIn = ws.sharedWalls[pairKey] !== undefined ? Number(ws.sharedWalls[pairKey]) : Number(ws.defaultInnerIn ?? 4.5);
        const wallFt = wallIn / 12;
        const targetX = Math.min(Math.max(dims.innerMinX, dims.innerMaxX - rightRm.w), Number((leftRm.x + leftRm.w + wallFt).toFixed(4)));
        rightRm.x = targetX;
      }
    }
  }

  const patch = {};
  list.forEach((r) => {
    const rx = Number(r.x.toFixed(4));
    const ry = Number(r.y.toFixed(4));
    const rw = Number(r.w.toFixed(4));
    const rh = Number(r.h.toFixed(4));
    patch[r.id] = {
      customX: rx,
      customY: ry,
      customW: rw,
      customH: rh,
      length: rw,
      breadth: rh,
      poly: [
        { x: rx, y: ry },
        { x: rx + rw, y: ry },
        { x: rx + rw, y: ry + rh },
        { x: rx, y: ry + rh },
      ],
    };
  });
  return patch;
}

/**
 * Compute Compound Wall Running Length & Surface Area across all 4 plot sides.
 */
export function computeCompoundWallSummary(plotN, plotS, plotE, plotW, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const heights = getCompoundWallHeights(ws);
  const n = Math.max(0, Number(plotN) || 0);
  const s = Math.max(0, Number(plotS) || 0);
  const e = Math.max(0, Number(plotE) || 0);
  const w = Math.max(0, Number(plotW) || 0);
  const gates = ws.compoundGates || [];

  const gateWBySide = { N: 0, S: 0, E: 0, W: 0 };
  let totalGateLights = 0;
  let totalGateLightWatts = 0;
  gates.forEach((g) => {
    const gw = Math.max(0, Number(g.widthFt) || 0);
    if (gateWBySide[g.side] !== undefined) gateWBySide[g.side] += gw;
    if (g.lightsEnabled) {
      const plObj = GATE_LIGHT_PLACEMENTS.find((p) => p.id === g.lightPlacement);
      const cnt = plObj ? plObj.count : 2;
      totalGateLights += cnt;
      totalGateLightWatts += cnt * (Number(g.lightWatts) || 12);
    }
  });

  const sumGateWidth = gates.length > 0
    ? gateWBySide.N + gateWBySide.S + gateWBySide.E + gateWBySide.W
    : Math.max(0, Number(ws.compoundGateWidthFt) || 10);

  const totalPerimeterFt = Math.max(0, Number((n + s + e + w - sumGateWidth).toFixed(1)));
  const areaSqFt = gates.length > 0
    ? Math.max(
        0,
        Math.round(
          Math.max(0, n - gateWBySide.N) * heights.north +
          Math.max(0, s - gateWBySide.S) * heights.south +
          Math.max(0, e - gateWBySide.E) * heights.east +
          Math.max(0, w - gateWBySide.W) * heights.west
        )
      )
    : Math.max(
        0,
        Math.round(n * heights.north + s * heights.south + e * heights.east + w * heights.west - sumGateWidth * Math.min(heights.north, heights.east))
      );

  const swHigherGood = heights.south >= heights.north && heights.west >= heights.east;
  return {
    northLen: n,
    southLen: s,
    eastLen: e,
    westLen: w,
    gateWidthFt: Number(sumGateWidth.toFixed(1)),
    gateCount: gates.length,
    totalGateLights,
    totalGateLightWatts,
    totalPerimeterFt,
    areaSqFt,
    thicknessIn: Number(ws.compoundThicknessIn) || 9,
    heights,
    swHigherGood,
  };
}

/**
 * Compute full Built-Up Area breakdown INCLUDING Outer Walls & Interior Partition Walls
 * plus total running length and sq.ft footprint of every masonry wall inside the Build Area.
 */
export function computeBuildWallBreakdown(rooms, sharedWallPairs, buildW, buildH, wallSpecs) {
  const dims = computeOuterWallDesignDims(buildW, buildH, wallSpecs);
  const list = Array.isArray(rooms) ? rooms : [];
  const pairs = Array.isArray(sharedWallPairs) ? sharedWallPairs : detectSharedRoomWalls(list, wallSpecs);

  let innerWallRunFt = 0;
  let innerWallAreaSqFtRaw = 0;
  pairs.forEach((p) => {
    const tIn = Number(p.thicknessIn) || 0;
    const len = Number(p.sharedLengthFt) || 0;
    if (tIn > 0 && len > 0) {
      innerWallRunFt += len;
      innerWallAreaSqFtRaw += len * (tIn / 12);
    }
  });

  const roomsClearAreaSqFt = Math.round(list.reduce((s, r) => s + (Number(r.area) || (Number(r.wFt) || 0) * (Number(r.hFt) || 0)), 0));
  const outerWallAreaSqFt = dims.outerWallAreaSqFt;
  const innerWallAreaSqFt = Math.round(innerWallAreaSqFtRaw);
  const totalWallAreaSqFt = outerWallAreaSqFt + innerWallAreaSqFt;
  const netUsableInnerSqFt = Math.max(0, dims.innerAreaSqFt - innerWallAreaSqFt);

  return {
    ...dims,
    innerWallRunFt: Number(innerWallRunFt.toFixed(1)),
    innerWallCount: pairs.filter((p) => Number(p.thicknessIn) > 0).length,
    outerWallAreaSqFt,
    innerWallAreaSqFt,
    totalWallAreaSqFt,
    roomsClearAreaSqFt,
    netUsableInnerSqFt,
    wallPctOfBuild: dims.totalOuterAreaSqFt > 0 ? Math.round((totalWallAreaSqFt / dims.totalOuterAreaSqFt) * 100) : 0,
  };
}
