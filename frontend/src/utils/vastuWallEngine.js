/**
 * Shared Wall Thickness, 4-Side Room Wall, Shared/Merged Wall (9" / 4.5" / 0"),
 * Setback, and Compound Wall Calculation Engine for Astrojit Vastu 2D/3D CAD.
 */

export const WALL_THICKNESS_PRESETS = [
  { val: 9, label: '9" (230 mm)', short: '9"' },
  { val: 6, label: '6" (150 mm)', short: '6"' },
  { val: 4.5, label: '4.5" (115 mm)', short: '4.5"' },
  { val: 11.5, label: '11.5" (290 mm)', short: '11.5"' },
  { val: 0, label: '0" (Open / Merged)', short: '0"' },
];

export const DEFAULT_WALL_SPECS = {
  outerUniform: true,
  outerIn: 9,
  outerNorthIn: 9,
  outerSouthIn: 9,
  outerEastIn: 9,
  outerWestIn: 9,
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
  sharedWalls: {}, // { "roomA__roomB": 9 | 4.5 | 0 }
};

export function normalizeWallSpecs(raw) {
  const s = { ...DEFAULT_WALL_SPECS, ...(raw || {}) };
  s.sharedWalls = { ...(raw?.sharedWalls || {}) };
  return s;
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
 * Resolve a room's 4-side wall thicknesses (in inches), taking into account:
 * 1) Explicit room.walls.{north,south,east,west}
 * 2) Perimeter outer wall inheritance if the room touches North/South/East/West building boundary
 * 3) Default inner partition thickness (4.5")
 */
export function getRoomFourSideWallsIn(room, buildW, buildH, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const eps = 0.45;
  const x = Number(room.xFt ?? 0);
  const y = Number(room.yFt ?? 0);
  const w = Number(room.wFt ?? 0);
  const h = Number(room.hFt ?? 0);
  const rw = room.walls || {};

  const isNorthOuter = y <= eps;
  const isSouthOuter = y + h >= (Number(buildH) || 0) - eps;
  const isWestOuter = x <= eps;
  const isEastOuter = x + w >= (Number(buildW) || 0) - eps;

  return {
    north: rw.north !== undefined && rw.north !== '' ? Number(rw.north) : (isNorthOuter ? getOuterWallIn(ws, 'north') : Number(ws.defaultInnerIn)),
    south: rw.south !== undefined && rw.south !== '' ? Number(rw.south) : (isSouthOuter ? getOuterWallIn(ws, 'south') : Number(ws.defaultInnerIn)),
    east: rw.east !== undefined && rw.east !== '' ? Number(rw.east) : (isEastOuter ? getOuterWallIn(ws, 'east') : Number(ws.defaultInnerIn)),
    west: rw.west !== undefined && rw.west !== '' ? Number(rw.west) : (isWestOuter ? getOuterWallIn(ws, 'west') : Number(ws.defaultInnerIn)),
    isOuter: { north: isNorthOuter, south: isSouthOuter, east: isEastOuter, west: isWestOuter },
  };
}

/**
 * Detect all adjacent/touching room pairs that share a common wall segment.
 * Returns array of { pairKey, roomA, roomB, sideOnA, sideOnB, sharedLengthFt, thicknessIn, isConfigured }
 */
export function detectSharedRoomWalls(rooms, wallSpecs) {
  const ws = normalizeWallSpecs(wallSpecs);
  const list = Array.isArray(rooms) ? rooms : [];
  const pairs = [];
  const seen = new Set();
  const tol = 0.55;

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

      // Vertical shared wall (A East touches B West, or A West touches B East)
      const overlapY = Math.min(ay2, by2) - Math.max(ay1, by1);
      if (overlapY >= 1.0) {
        if (Math.abs(ax2 - bx1) <= tol) {
          sideOnA = 'east';
          sideOnB = 'west';
          sharedLen = overlapY;
        } else if (Math.abs(bx2 - ax1) <= tol) {
          sideOnA = 'west';
          sideOnB = 'east';
          sharedLen = overlapY;
        }
      }

      // Horizontal shared wall (A South touches B North, or A North touches B South)
      const overlapX = Math.min(ax2, bx2) - Math.max(ax1, bx1);
      if (!sideOnA && overlapX >= 1.0) {
        if (Math.abs(ay2 - by1) <= tol) {
          sideOnA = 'south';
          sideOnB = 'north';
          sharedLen = overlapX;
        } else if (Math.abs(by2 - ay1) <= tol) {
          sideOnA = 'north';
          sideOnB = 'south';
          sharedLen = overlapX;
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
  const four = getRoomFourSideWallsIn(rm, buildW, buildH, ws);
  const eps = 0.45;
  const x1 = ed.p1.x;
  const y1 = ed.p1.y;
  const x2 = ed.p2.x;
  const y2 = ed.p2.y;
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;

  // Determine which side of the room this edge belongs to
  let side = 'north';
  if (ed.orientation === 'H') {
    side = Math.abs(y1 - rm.yFt) <= Math.abs(y1 - (rm.yFt + rm.hFt)) ? 'north' : 'south';
  } else {
    side = Math.abs(x1 - rm.xFt) <= Math.abs(x1 - (rm.xFt + rm.wFt)) ? 'west' : 'east';
  }

  // Check if edge lies on outer building boundary
  const onOuterN = ed.orientation === 'H' && y1 <= eps;
  const onOuterS = ed.orientation === 'H' && y1 >= buildH - eps;
  const onOuterW = ed.orientation === 'V' && x1 <= eps;
  const onOuterE = ed.orientation === 'V' && x1 >= buildW - eps;

  if (onOuterN) return rm.walls?.north !== undefined ? Number(rm.walls.north) : getOuterWallIn(ws, 'north');
  if (onOuterS) return rm.walls?.south !== undefined ? Number(rm.walls.south) : getOuterWallIn(ws, 'south');
  if (onOuterW) return rm.walls?.west !== undefined ? Number(rm.walls.west) : getOuterWallIn(ws, 'west');
  if (onOuterE) return rm.walls?.east !== undefined ? Number(rm.walls.east) : getOuterWallIn(ws, 'east');

  // Check if this edge touches another room with an explicit sharedWall thickness
  if (Array.isArray(allRooms) && ws.sharedWalls) {
    for (const other of allRooms) {
      if (other.id === rm.id) continue;
      const ox1 = Number(other.xFt ?? 0);
      const oy1 = Number(other.yFt ?? 0);
      const ox2 = ox1 + Number(other.wFt ?? 0);
      const oy2 = oy1 + Number(other.hFt ?? 0);
      const touches = ed.orientation === 'H'
        ? (Math.abs(y1 - oy1) <= 0.55 || Math.abs(y1 - oy2) <= 0.55) && midX >= ox1 - 0.3 && midX <= ox2 + 0.3
        : (Math.abs(x1 - ox1) <= 0.55 || Math.abs(x1 - ox2) <= 0.55) && midY >= oy1 - 0.3 && midY <= oy2 + 0.3;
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
 * Compute Clear Inner Carpet Dimensions (ft) of a room after deducting its 4-side wall thicknesses.
 */
export function getRoomClearCarpetDims(room, buildW, buildH, wallSpecs) {
  const four = getRoomFourSideWallsIn(room, buildW, buildH, wallSpecs);
  const wOuter = Number(room.wFt ?? 0);
  const hOuter = Number(room.hFt ?? 0);
  // Outer walls deduct full thickness on outer side; interior shared walls deduct half on each side
  const deductW = (four.isOuter.west ? four.west : four.west / 2) / 12 + (four.isOuter.east ? four.east : four.east / 2) / 12;
  const deductH = (four.isOuter.north ? four.north : four.north / 2) / 12 + (four.isOuter.south ? four.south : four.south / 2) / 12;
  const innerW = Math.max(1, Number((wOuter - deductW).toFixed(2)));
  const innerH = Math.max(1, Number((hOuter - deductH).toFixed(2)));
  return {
    innerW,
    innerH,
    carpetSqFt: Math.round(innerW * innerH),
    walls: four,
  };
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
  const gate = Math.max(0, Number(ws.compoundGateWidthFt) || 10);
  const totalPerimeterFt = Math.max(0, Number((n + s + e + w - gate).toFixed(1)));
  const areaSqFt = Math.max(
    0,
    Math.round(n * heights.north + s * heights.south + e * heights.east + w * heights.west - gate * Math.min(heights.north, heights.east))
  );
  const swHigherGood = heights.south >= heights.north && heights.west >= heights.east;
  return {
    northLen: n,
    southLen: s,
    eastLen: e,
    westLen: w,
    gateWidthFt: gate,
    totalPerimeterFt,
    areaSqFt,
    thicknessIn: Number(ws.compoundThicknessIn) || 9,
    heights,
    swHigherGood,
  };
}
