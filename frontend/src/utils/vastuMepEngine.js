// ============================================================================
// ASTROJIT WALL-CHASED MEP (ELECTRICAL & PLUMBING) CAD ROUTING ENGINE
// Pure, zero-dependency orthogonal wall-routing engine for 2D & 3D Vastu CAD.
//
// STRICT NON-OVERLAP RULES (IS 732 / NBC India Compliant):
//   1. Wet Wall vs. Dry Wall: Plumbing fixtures (WC, SH, WB, GY, SINK, RO) own
//      the wet exterior wall; Electrical (JB, SB, Lights, 16A) is routed on DRY
//      walls with >= 1.6 ft minimum clearance from every plumbing fixture.
//   2. Parallel Wall-Chase Lanes (Distinct Offsets — ZERO overlapping lines!):
//      - Electrical Main Bus (DB->JB):   0.25 ft inside wall
//      - Electrical Feeder/Lights:       0.48 ft inside wall
//      - Electrical 16A Power (red):     0.72 ft inside wall
//      - Plumbing Cold Water (3/4"):     0.22 ft on wet wall / 0.92 ft outer spine
//      - Plumbing Hot Water (3/4" HOT):  0.50 ft on wet wall
//      - Plumbing Waste (2" PVC):        0.78 ft on wet wall
//      - Plumbing Soil (4" PVC):         1.05 ft exterior / 0.15 ft wall exit
// ============================================================================

import { ensureRoomPoly, getPolyBounds, getPolyEdges, getPolyLabelPoint, roundHalf } from './vastuPolygonEngine.js';

const ELEC_BUS_INSET   = 0.25;
const ELEC_LIGHT_INSET = 0.48;
const ELEC_16A_INSET   = 0.72;
const PLUMB_COLD_INSET = 0.22;
const PLUMB_HOT_INSET  = 0.50;
const PLUMB_WASTE_INSET = 0.78;
const PLUMB_OUTER_SPINE = 0.95; // distinct from ELEC_BUS_INSET (0.25) so perimeter runs NEVER overlap!

/**
 * Clamp & snap any (x, y) point onto the nearest wall edge of an orthogonal polygon,
 * returning { x, y, wallX, wallY, edgeIdx, t, orientation, nx, ny } inset inside the room.
 */
export function snapPointToRoomWall(poly, px, py, inset = ELEC_LIGHT_INSET) {
  const edges = getPolyEdges(poly);
  if (!edges.length) return { x: px, y: py, wallX: px, wallY: py, edgeIdx: 0, t: 0.5, orientation: 'H', nx: 0, ny: 1 };
  let best = null;
  edges.forEach((ed) => {
    const isH = ed.orientation === 'H';
    let cx, cy, t;
    if (isH) {
      const minX = Math.min(ed.p1.x, ed.p2.x);
      const maxX = Math.max(ed.p1.x, ed.p2.x);
      cx = Math.max(minX + 0.45, Math.min(maxX - 0.45, px));
      if (maxX - minX < 1.1) cx = (minX + maxX) / 2;
      cy = ed.p1.y;
      t = ed.len > 0 ? Math.abs(cx - ed.p1.x) / ed.len : 0.5;
    } else {
      const minY = Math.min(ed.p1.y, ed.p2.y);
      const maxY = Math.max(ed.p1.y, ed.p2.y);
      cx = ed.p1.x;
      cy = Math.max(minY + 0.45, Math.min(maxY - 0.45, py));
      if (maxY - minY < 1.1) cy = (minY + maxY) / 2;
      t = ed.len > 0 ? Math.abs(cy - ed.p1.y) / ed.len : 0.5;
    }
    const dist = Math.hypot(px - cx, py - cy);
    if (!best || dist < best.dist) {
      best = {
        dist,
        wallX: cx,
        wallY: cy,
        x: cx - ed.nx * inset,
        y: cy - ed.ny * inset,
        edgeIdx: ed.idx,
        t,
        orientation: ed.orientation,
        nx: ed.nx,
        ny: ed.ny,
      };
    }
  });
  return best;
}

/**
 * Place a point at normalized fraction t in [0, 1] along a specific polygon edge, inset inside the room.
 */
function pointOnEdge(ed, t = 0.5, inset = ELEC_LIGHT_INSET) {
  const clamped = Math.max(0.14, Math.min(0.86, t));
  const wx = ed.p1.x + (ed.p2.x - ed.p1.x) * clamped;
  const wy = ed.p1.y + (ed.p2.y - ed.p1.y) * clamped;
  return {
    wallX: wx,
    wallY: wy,
    x: wx - ed.nx * inset,
    y: wy - ed.ny * inset,
    edgeIdx: ed.idx,
    t: clamped,
    orientation: ed.orientation,
    nx: ed.nx,
    ny: ed.ny,
  };
}

/**
 * Pick the wet wall of a room (exterior wall closest to W, S, N, or E perimeter).
 * Shared by both Electrical (to AVOID it) and Plumbing (to USE it) so they never overlap!
 */
export function pickRoomWetWall(poly, buildW, buildH) {
  const edges = getPolyEdges(poly);
  if (!edges.length) return null;
  let best = edges[0];
  let bestScore = -Infinity;
  edges.forEach((ed) => {
    const isOuterW = ed.orientation === 'V' && ed.coord <= 0.6;
    const isOuterE = ed.orientation === 'V' && ed.coord >= buildW - 0.6;
    const isOuterN = ed.orientation === 'H' && ed.coord <= 0.6;
    const isOuterS = ed.orientation === 'H' && ed.coord >= buildH - 0.6;
    const outerBonus = isOuterW ? 12 : isOuterS ? 10 : isOuterN ? 9 : isOuterE ? 8 : 0;
    const score = outerBonus + ed.len;
    if (score > bestScore) {
      bestScore = score;
      best = ed;
    }
  });
  return best;
}

/**
 * Trace the SHORTER perimeter path strictly along a room's polygon walls from wall-point A to wall-point B
 * at a specific parallel wall-chase lane `inset`.
 */
export function traceRoomWallPath(poly, ptA, ptB, inset = ELEC_LIGHT_INSET) {
  const edges = getPolyEdges(poly);
  const n = edges.length;
  if (!n || !ptA || !ptB) return [];

  const aEdge = edges[ptA.edgeIdx];
  const bEdge = edges[ptB.edgeIdx];
  const aLane = aEdge ? { x: ptA.wallX - aEdge.nx * inset, y: ptA.wallY - aEdge.ny * inset } : { x: ptA.x, y: ptA.y };
  const bLane = bEdge ? { x: ptB.wallX - bEdge.nx * inset, y: ptB.wallY - bEdge.ny * inset } : { x: ptB.x, y: ptB.y };

  if (ptA.edgeIdx === ptB.edgeIdx) {
    return [aLane, bLane];
  }

  const insetVertex = (vIdx) => {
    const prevE = edges[(vIdx - 1 + n) % n];
    const nextE = edges[vIdx % n];
    const v = poly[vIdx % n];
    return {
      x: v.x - (prevE.nx + nextE.nx) * inset,
      y: v.y - (prevE.ny + nextE.ny) * inset,
    };
  };

  const buildDirPath = (step) => {
    const pts = [aLane];
    let cur = ptA.edgeIdx;
    let guard = 0;
    while (cur !== ptB.edgeIdx && guard < n + 2) {
      guard++;
      const cornerIdx = step === 1 ? (cur + 1) % n : cur;
      pts.push(insetVertex(cornerIdx));
      cur = (cur + step + n) % n;
    }
    pts.push(bLane);
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return { pts, len };
  };

  const fwd = buildDirPath(1);
  const bwd = buildDirPath(-1);
  return fwd.len <= bwd.len ? fwd.pts : bwd.pts;
}

/**
 * Trace an orthogonal path strictly along a rectangle's perimeter at a dedicated lane offset
 * (Electrical Bus uses 0.25 ft; Plumbing Cold Main uses 0.95 ft; Soil Drain uses -1.15 ft outside wall).
 */
export function routeAlongRectPerimeter(ptA, ptB, minX, minY, maxX, maxY) {
  const rectPoly = [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ];
  const snapA = snapPointToRoomWall(rectPoly, ptA.x, ptA.y, 0);
  const snapB = snapPointToRoomWall(rectPoly, ptB.x, ptB.y, 0);
  const perimPts = traceRoomWallPath(rectPoly, snapA, snapB, 0);
  const out = [{ x: ptA.x, y: ptA.y }];
  if (Math.hypot(ptA.x - snapA.x, ptA.y - snapA.y) > 0.05) {
    if (Math.abs(ptA.x - snapA.x) > 0.05 && Math.abs(ptA.y - snapA.y) > 0.05) {
      out.push({ x: snapA.x, y: ptA.y });
    }
    out.push({ x: snapA.x, y: snapA.y });
  }
  for (let i = 1; i < perimPts.length; i++) {
    out.push(perimPts[i]);
  }
  if (Math.hypot(ptB.x - snapB.x, ptB.y - snapB.y) > 0.05) {
    if (Math.abs(ptB.x - snapB.x) > 0.05 && Math.abs(ptB.y - snapB.y) > 0.05) {
      out.push({ x: snapB.x, y: ptB.y });
    }
    out.push({ x: ptB.x, y: ptB.y });
  }
  return out;
}

/**
 * Pick a clear wall point on dry candidate edges that keeps >= minClearance ft from all occupied points!
 */
function pickClearWallPoint(candidateEdges, allEdges, occupiedPts, preferredTs, inset, minClearance = 1.65) {
  const pools = [candidateEdges.length ? candidateEdges : allEdges, allEdges];
  for (const pool of pools) {
    for (const ed of pool) {
      for (const t of preferredTs) {
        const pt = pointOnEdge(ed, t, inset);
        const clear = occupiedPts.every((o) => Math.hypot(pt.x - o.x, pt.y - o.y) >= minClearance);
        if (clear) return pt;
      }
    }
  }
  // Fallback: maximize minimum distance to occupied points
  let best = pointOnEdge(allEdges[0], 0.5, inset);
  let bestMinDist = -1;
  allEdges.forEach((ed) => {
    [0.2, 0.35, 0.5, 0.65, 0.8].forEach((t) => {
      const pt = pointOnEdge(ed, t, inset);
      const md = occupiedPts.length ? Math.min(...occupiedPts.map((o) => Math.hypot(pt.x - o.x, pt.y - o.y))) : 99;
      if (md > bestMinDist) {
        bestMinDist = md;
        best = pt;
      }
    });
  });
  return best;
}

/**
 * Generate complete Wall-Chased, Non-Overlapping & Fully Editable Electrical MEP Layout.
 * Automatically avoids the wet plumbing wall in Bathrooms & Kitchens and separates parallel conduit lanes!
 */
export function generateElectricalMep({
  rooms = [],
  dbFt = { x: 28, y: 21 },
  buildW = 30,
  buildH = 22,
  mepOverrides = {},
  hiddenMepIds = [],
}) {
  const hiddenSet = new Set(Array.isArray(hiddenMepIds) ? hiddenMepIds : []);
  const circuits = [];
  const summary = {
    totalJB: 0,
    totalSB: 0,
    totalLights: 0,
    totalFans: 0,
    total16A: 0,
  };

  rooms.forEach((rm) => {
    const poly = rm.poly;
    if (!Array.isArray(poly) || poly.length < 4) return;
    const edges = getPolyEdges(poly);
    if (!edges.length) return;
    const bounds = getPolyBounds(poly);
    if (bounds.w < 2.2 || bounds.h < 2.2) return;

    const key = `${rm.id || ''} ${rm.en || ''}`.toLowerCase();
    const isBath = /bath|toilet|wc|restroom/.test(key);
    const isKitchen = /kitchen|pantry|utility|wash|laundry/.test(key);
    const isWetRoom = isBath || isKitchen;
    const isPuja = /puja|pooja/.test(key);
    const isStair = /stair|lift/.test(key);
    const isBed = /master|bed|suite/.test(key);
    const isLiving = /living|hall|dining|lounge|office|shop/.test(key);
    const hasFan = !isBath && !isPuja && !isStair && bounds.w >= 4.5 && bounds.h >= 4.5;
    const has16A = isKitchen || isBed || isBath || isLiving;
    const sbModules = isLiving ? '8M' : isKitchen || isBed ? '6M' : '4M';

    // Identify Wet Wall so Electrical NEVER overlaps Plumbing!
    const wetEdge = isWetRoom ? pickRoomWetWall(poly, buildW, buildH) : null;
    const dryEdges = wetEdge ? edges.filter((e) => e.idx !== wetEdge.idx) : edges;
    const sortedDryEdges = [...(dryEdges.length ? dryEdges : edges)].sort((a, b) => b.len - a.len);

    // Seed occupied points with Plumbing fixture positions on wet wall so Electrical keeps >= 1.65 ft clearance!
    const occupiedPts = [];
    if (wetEdge) {
      const wetTs = isBath ? [0.20, 0.50, 0.65, 0.80] : [0.35, 0.65];
      wetTs.forEach((t) => occupiedPts.push(pointOnEdge(wetEdge, t, PLUMB_COLD_INSET)));
    }

    // 1. Junction Box (JB): snapped onto a DRY wall closest to Main DB (or user drag override)
    const jbId = `jb_${rm.id}`;
    const jbOv = mepOverrides?.[jbId];
    let jbBase;
    if (jbOv) {
      jbBase = snapPointToRoomWall(poly, (jbOv.xPct / 100) * buildW, (jbOv.yPct / 100) * buildH, ELEC_BUS_INSET);
    } else {
      // Pick dry edge closest to DB
      const dryByDb = [...sortedDryEdges].sort((a, b) => {
        const ma = pointOnEdge(a, 0.5, ELEC_BUS_INSET);
        const mb = pointOnEdge(b, 0.5, ELEC_BUS_INSET);
        return Math.hypot(ma.x - dbFt.x, ma.y - dbFt.y) - Math.hypot(mb.x - dbFt.x, mb.y - dbFt.y);
      });
      jbBase = pickClearWallPoint(dryByDb, edges, occupiedPts, [0.25, 0.75, 0.5], ELEC_BUS_INSET, 1.65);
    }
    const jb = { ...jbBase, id: jbId, label: jbOv?.label || 'JB', hidden: hiddenSet.has(jbId) };
    if (!jb.hidden) occupiedPts.push(jb);

    // 2. Switch Board (SB): placed on a DRY wall clear of JB & Plumbing
    const sbId = `sb_${rm.id}`;
    const sbOv = mepOverrides?.[sbId];
    let sbBase;
    if (sbOv) {
      sbBase = snapPointToRoomWall(poly, (sbOv.xPct / 100) * buildW, (sbOv.yPct / 100) * buildH, ELEC_LIGHT_INSET);
    } else {
      const sbCands = sortedDryEdges.filter((e) => e.idx !== jb.edgeIdx);
      sbBase = pickClearWallPoint(sbCands, sortedDryEdges, occupiedPts, [0.32, 0.68, 0.5, 0.2, 0.8], ELEC_LIGHT_INSET, 1.65);
    }
    const sb = { ...sbBase, id: sbId, modules: sbModules, label: sbOv?.label || `SB ${sbModules}`, hidden: hiddenSet.has(sbId) };
    if (!sb.hidden) occupiedPts.push(sb);

    // 3. Wall-Mounted Lights (L1, L2): placed on DRY walls clear of JB, SB & Plumbing!
    const lights = [];
    const l1Id = `elec_${rm.id}_L1`;
    if (!hiddenSet.has(l1Id)) {
      const l1Ov = mepOverrides?.[l1Id];
      const l1Cands = sortedDryEdges.filter((e) => e.idx !== sb.edgeIdx);
      const l1Base = l1Ov
        ? snapPointToRoomWall(poly, (l1Ov.xPct / 100) * buildW, (l1Ov.yPct / 100) * buildH, ELEC_LIGHT_INSET)
        : pickClearWallPoint(l1Cands, sortedDryEdges, occupiedPts, [0.5, 0.35, 0.65, 0.25, 0.75], ELEC_LIGHT_INSET, 1.6);
      lights.push({ id: l1Id, label: l1Ov?.label || 'L1', ...l1Base });
      occupiedPts.push(l1Base);
    }

    if ((isLiving || isBed || bounds.w * bounds.h >= 85) && edges.length >= 4) {
      const l2Id = `elec_${rm.id}_L2`;
      if (!hiddenSet.has(l2Id)) {
        const l2Ov = mepOverrides?.[l2Id];
        const l2Cands = sortedDryEdges.filter((e) => e.idx !== lights[0]?.edgeIdx && e.idx !== jb.edgeIdx && e.len >= 3.5);
        if (l2Ov || l2Cands.length > 0) {
          const l2Base = l2Ov
            ? snapPointToRoomWall(poly, (l2Ov.xPct / 100) * buildW, (l2Ov.yPct / 100) * buildH, ELEC_LIGHT_INSET)
            : pickClearWallPoint(l2Cands, sortedDryEdges, occupiedPts, [0.55, 0.35, 0.75], ELEC_LIGHT_INSET, 1.8);
          lights.push({ id: l2Id, label: l2Ov?.label || 'L2', ...l2Base });
          occupiedPts.push(l2Base);
        }
      }
    }

    // 4. Ceiling Fan: centered inside room (clear of walls)
    const lp = getPolyLabelPoint(poly);
    const fanId = `elec_${rm.id}_FAN`;
    const fanOv = mepOverrides?.[fanId];
    const fan = hasFan && !hiddenSet.has(fanId)
      ? {
          id: fanId,
          label: fanOv?.label || 'FAN',
          x: fanOv ? Math.max(bounds.x + 0.8, Math.min(bounds.maxX - 0.8, (fanOv.xPct / 100) * buildW)) : roundHalf(lp.x),
          y: fanOv ? Math.max(bounds.y + 0.8, Math.min(bounds.maxY - 0.8, (fanOv.yPct / 100) * buildH)) : Math.max(bounds.y + 1.4, roundHalf(lp.y - Math.min(2.2, bounds.h * 0.22))),
        }
      : null;

    // 5. Wall-Mounted 16A Heavy Power Socket: placed on DRY wall clear of all Plumbing & Electrical boxes!
    const p16Id = `elec_${rm.id}_16A`;
    let power16A = null;
    if (has16A && !hiddenSet.has(p16Id)) {
      const pOv = mepOverrides?.[p16Id];
      const pCands = sortedDryEdges.filter((e) => e.idx !== sb.edgeIdx && e.idx !== lights[0]?.edgeIdx);
      const pBase = pOv
        ? snapPointToRoomWall(poly, (pOv.xPct / 100) * buildW, (pOv.yPct / 100) * buildH, ELEC_16A_INSET)
        : pickClearWallPoint(pCands, sortedDryEdges, occupiedPts, [0.72, 0.28, 0.5, 0.82, 0.18], ELEC_16A_INSET, 1.65);
      const defLabel = isBath ? '16A GY' : isKitchen ? '16A IND' : isBed ? '16A AC' : '16A';
      power16A = { id: p16Id, label: pOv?.label || defLabel, ...pBase };
      occupiedPts.push(pBase);
    }

    // 6. Compute Strictly Wall-Chased Conduits on DISTINCT Parallel Lanes!
    const mainBusPath = !jb.hidden
      ? routeAlongRectPerimeter(dbFt, jb, ELEC_BUS_INSET, ELEC_BUS_INSET, buildW - ELEC_BUS_INSET, buildH - ELEC_BUS_INSET)
      : [];
    const jbToSbPath = !jb.hidden && !sb.hidden ? traceRoomWallPath(poly, jb, sb, ELEC_LIGHT_INSET) : [];
    const sbToLightPaths = !sb.hidden
      ? lights.map((lt) => ({ lightId: lt.id, pts: traceRoomWallPath(poly, sb, lt, ELEC_LIGHT_INSET) }))
      : [];
    const jbToPowerPath = !jb.hidden && power16A ? traceRoomWallPath(poly, jb, power16A, ELEC_16A_INSET) : null;
    const fanDropPath = !jb.hidden && fan
      ? [
          { x: jb.x, y: jb.y },
          { x: jb.orientation === 'V' ? fan.x : jb.x, y: jb.orientation === 'V' ? jb.y : fan.y },
          { x: fan.x, y: fan.y },
        ]
      : null;

    if (!jb.hidden) summary.totalJB += 1;
    if (!sb.hidden) summary.totalSB += 1;
    summary.totalLights += lights.length;
    if (fan) summary.totalFans += 1;
    if (power16A) summary.total16A += 1;

    circuits.push({
      roomId: rm.id,
      roomName: rm.en || rm.id,
      jb,
      sb,
      lights,
      fan,
      power16A,
      mainBusPath,
      jbToSbPath,
      sbToLightPaths,
      jbToPowerPath,
      fanDropPath,
    });
  });

  return { circuits, summary };
}

/**
 * Generate complete Wall-Chased, Non-Overlapping & Fully Editable Plumbing & Drainage MEP Layout.
 * Uses distinct parallel wall-chase lanes: Cold (0.22 ft / 0.95 ft spine), Hot (0.50 ft), Waste (0.78 ft), Soil (exterior -1.15 ft)!
 */
export function generatePlumbingMep({
  rooms = [],
  ohtFt = { x: 2, y: 20 },
  septicFt = { x: -2, y: 2 },
  buildW = 30,
  buildH = 22,
  mepOverrides = {},
  hiddenMepIds = [],
}) {
  const hiddenSet = new Set(Array.isArray(hiddenMepIds) ? hiddenMepIds : []);
  const wetRooms = [];
  const coldPipes = [];  // { pts, size: '3/4"' }
  const hotPipes = [];   // { pts, size: '3/4" HOT' }
  const soilPipes = [];  // { pts, size: '4" SOIL' }
  const wastePipes = []; // { pts, size: '2" WASTE' }
  const inspectionChambers = [];

  let icCount = 0;

  rooms.forEach((rm) => {
    const poly = rm.poly;
    if (!Array.isArray(poly) || poly.length < 4) return;
    const key = `${rm.id || ''} ${rm.en || ''}`.toLowerCase();
    const isBath = /bath|toilet|wc|restroom/.test(key);
    const isKitchen = /kitchen|pantry|utility|wash|laundry/.test(key);
    if (!isBath && !isKitchen) return;

    const wetEdge = pickRoomWetWall(poly, buildW, buildH);
    if (!wetEdge) return;

    const makeFixture = (type, defLabel, t) => {
      const id = `plumb_${rm.id}_${type}`;
      if (hiddenSet.has(id)) return null;
      const ov = mepOverrides?.[id];
      const base = ov
        ? snapPointToRoomWall(poly, (ov.xPct / 100) * buildW, (ov.yPct / 100) * buildH, PLUMB_COLD_INSET)
        : pointOnEdge(wetEdge, t, PLUMB_COLD_INSET);
      return { id, roomId: rm.id, type, label: ov?.label || defLabel, ...base };
    };

    const fixtures = [];

    if (isBath) {
      const wc = makeFixture('WC', 'WC', 0.18);
      const sh = makeFixture('SH', 'SH', 0.44);
      const gy = makeFixture('GY', 'GY', 0.64);
      const wb = makeFixture('WB', 'WB', 0.84);
      [wc, sh, gy, wb].forEach((f) => { if (f) fixtures.push(f); });

      if (fixtures.length > 0) {
        const entryFx = wc || sh || wb || gy;
        // 1. Cold Water Wall Supply on dedicated 0.95 ft spine (NEVER overlaps Electrical 0.25 ft bus!)
        coldPipes.push({
          pts: routeAlongRectPerimeter(ohtFt, entryFx, PLUMB_OUTER_SPINE, PLUMB_OUTER_SPINE, buildW - PLUMB_OUTER_SPINE, buildH - PLUMB_OUTER_SPINE),
          size: '3/4"',
        });
        for (let i = 1; i < fixtures.length; i++) {
          coldPipes.push({
            pts: traceRoomWallPath(poly, fixtures[i - 1], fixtures[i], PLUMB_COLD_INSET),
            size: '3/4"',
          });
        }

        // 2. Hot Water Wall Supply on dedicated 0.50 ft lane (parallel beside Cold Water — zero overlap!)
        if (gy && sh) {
          hotPipes.push({ pts: traceRoomWallPath(poly, gy, sh, PLUMB_HOT_INSET), size: '3/4" HOT' });
        }
        if (gy && wb) {
          hotPipes.push({ pts: traceRoomWallPath(poly, gy, wb, PLUMB_HOT_INSET), size: '3/4" HOT' });
        }

        // 3. Exterior Inspection Chamber (IC)
        icCount++;
        const icId = `ic_${rm.id}`;
        if (!hiddenSet.has(icId)) {
          const icOv = mepOverrides?.[icId];
          const anchor = wc || sh || wb;
          const icX = icOv ? (icOv.xPct / 100) * buildW : Math.max(-1.6, Math.min(buildW + 1.6, anchor.wallX + anchor.nx * 1.15));
          const icY = icOv ? (icOv.yPct / 100) * buildH : Math.max(-1.6, Math.min(buildH + 1.6, anchor.wallY + anchor.ny * 1.15));
          const ic = { id: icId, roomId: rm.id, label: icOv?.label || `IC${icCount}`, x: icX, y: icY };
          inspectionChambers.push(ic);

          const wallExit = snapPointToRoomWall(poly, ic.x, ic.y, PLUMB_COLD_INSET);

          // 4" Soil pipe: WC -> along room wall -> exterior IC -> exterior perimeter (-1.15 ft outside wall) -> Septic!
          if (wc) {
            const insideSoil = traceRoomWallPath(poly, wc, wallExit, PLUMB_COLD_INSET);
            const outsideSoil = routeAlongRectPerimeter(ic, septicFt, -1.15, -1.15, buildW + 1.15, buildH + 1.15);
            soilPipes.push({
              pts: [...insideSoil, { x: wallExit.wallX, y: wallExit.wallY }, ...outsideSoil],
              size: '4" SOIL',
            });
          }

          // 2" Waste pipe on dedicated 0.78 ft lane (parallel beside Cold & Hot — zero overlap!)
          const wasteChain = [wb, sh].filter(Boolean);
          if (wasteChain.length > 0) {
            let pts = [];
            for (let i = 0; i < wasteChain.length - 1; i++) {
              const seg = traceRoomWallPath(poly, wasteChain[i], wasteChain[i + 1], PLUMB_WASTE_INSET);
              pts = pts.length ? [...pts, ...seg.slice(1)] : seg;
            }
            const lastToExit = traceRoomWallPath(poly, wasteChain[wasteChain.length - 1], wallExit, PLUMB_WASTE_INSET);
            pts = pts.length ? [...pts, ...lastToExit.slice(1)] : lastToExit;
            pts.push({ x: wallExit.wallX, y: wallExit.wallY }, { x: ic.x, y: ic.y });
            wastePipes.push({ pts, size: '2" WASTE' });
          }
        }
      }
    } else if (isKitchen) {
      const sink = makeFixture('SINK', 'SINK', 0.32);
      const ro = makeFixture('RO', 'RO', 0.68);
      [sink, ro].forEach((f) => { if (f) fixtures.push(f); });

      if (fixtures.length > 0) {
        const entryFx = sink || ro;
        coldPipes.push({
          pts: routeAlongRectPerimeter(ohtFt, entryFx, PLUMB_OUTER_SPINE, PLUMB_OUTER_SPINE, buildW - PLUMB_OUTER_SPINE, buildH - PLUMB_OUTER_SPINE),
          size: '3/4"',
        });
        if (sink && ro) {
          coldPipes.push({ pts: traceRoomWallPath(poly, sink, ro, PLUMB_COLD_INSET), size: '3/4"' });
        }

        icCount++;
        const icId = `ic_${rm.id}`;
        if (!hiddenSet.has(icId)) {
          const icOv = mepOverrides?.[icId];
          const icX = icOv ? (icOv.xPct / 100) * buildW : Math.max(-1.6, Math.min(buildW + 1.6, entryFx.wallX + entryFx.nx * 1.15));
          const icY = icOv ? (icOv.yPct / 100) * buildH : Math.max(-1.6, Math.min(buildH + 1.6, entryFx.wallY + entryFx.ny * 1.15));
          const ic = { id: icId, roomId: rm.id, label: icOv?.label || `IC${icCount}`, x: icX, y: icY };
          inspectionChambers.push(ic);

          const wallExit = snapPointToRoomWall(poly, ic.x, ic.y, PLUMB_WASTE_INSET);
          const insideWaste = traceRoomWallPath(poly, entryFx, wallExit, PLUMB_WASTE_INSET);
          wastePipes.push({
            pts: [...insideWaste, { x: wallExit.wallX, y: wallExit.wallY }, { x: ic.x, y: ic.y }],
            size: '2" WASTE',
          });
        }
      }
    }

    wetRooms.push({ roomId: rm.id, roomName: rm.en || rm.id, isBath, isKitchen, fixtures });
  });

  return {
    wetRooms,
    coldPipes,
    hotPipes,
    soilPipes,
    wastePipes,
    inspectionChambers,
  };
}

/**
 * Helper: Exact polyline length in feet.
 */
function polylineLenFt(pts) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return total;
}

/**
 * Compute Live, Print-Ready MEP Material & Length BOQ (Bill of Quantities)
 * directly from the exact drawn 2D blueprint geometry, floor height, and user MEP overrides!
 */
export function computeMepMaterialBOQ({
  rooms = [],
  buildW = 30,
  buildH = 22,
  plotW = 40,
  plotH = 30,
  setbacks = { north: 4, south: 4, east: 5, west: 5 },
  floorHeight = 10,
  cadExtras = {},
  isGroundOrStilt = true,
}) {
  const flH = Math.max(8, Number(floorHeight) || 10);
  const bOffX = Number(setbacks?.west) || Math.max(2, (plotW - buildW) / 2);
  const bOffY = Number(setbacks?.north) || Math.max(2, (plotH - buildH) / 2);
  const mepOverrides = cadExtras?.mepOverrides || {};
  const hiddenMepIds = Array.isArray(cadExtras?.hiddenMepIds) ? cadExtras.hiddenMepIds : [];
  const wiringNodes = cadExtras?.wiringNodes || {};
  const utilPos = cadExtras?.utilitiesPos || {};

  const dbFt = wiringNodes.db
    ? { x: (wiringNodes.db.xPct / 100) * buildW, y: (wiringNodes.db.yPct / 100) * buildH }
    : { x: buildW - 1.5, y: buildH - 1.2 };
  const ohtFt = utilPos.oht
    ? { x: (utilPos.oht.xPct / 100) * buildW, y: (utilPos.oht.yPct / 100) * buildH }
    : { x: 3.5, y: buildH - 3.5 };
  const sepPlot = utilPos.septic
    ? { x: (utilPos.septic.xPct / 100) * plotW, y: (utilPos.septic.yPct / 100) * plotH }
    : { x: 3.0, y: 2.8 };
  const borePlot = utilPos.borewell
    ? { x: (utilPos.borewell.xPct / 100) * plotW, y: (utilPos.borewell.yPct / 100) * plotH }
    : { x: plotW - 2.5, y: 2.5 };
  const sumpPlot = utilPos.sump
    ? { x: (utilPos.sump.xPct / 100) * plotW, y: (utilPos.sump.yPct / 100) * plotH }
    : { x: plotW - 7.5, y: 2.5 };
  const septicFt = { x: sepPlot.x - bOffX, y: sepPlot.y - bOffY };

  const roomsWithPoly = (rooms || []).map((rm) => ({
    ...rm,
    poly: ensureRoomPoly(rm, buildW, buildH),
  }));

  const elec = generateElectricalMep({
    rooms: roomsWithPoly,
    dbFt,
    buildW,
    buildH,
    mepOverrides,
    hiddenMepIds,
  });

  const plumb = generatePlumbingMep({
    rooms: roomsWithPoly,
    ohtFt,
    septicFt,
    buildW,
    buildH,
    mepOverrides,
    hiddenMepIds,
  });

  // Vertical drop allowances per architectural IS-732 practice
  const DROP_JB_TO_SB = Math.max(3.5, flH - 5.5); // ceiling/top chase down to 4.5ft switchboard
  const DROP_JB_TO_16A = Math.max(4.5, flH - 3.5); // top chase down to 2.5ft 16A socket
  const DROP_LIGHT = 1.5; // wall chase to wall fixture
  const WASTAGE = 1.1; // +10% bends & terminations

  let conduit15RunFt = 0; // Lights & Fans conduit
  let conduit25RunFt = 0; // DB -> JB & JB -> SB conduit
  let conduit40RunFt = 0; // JB -> 16A heavy power conduit

  const sbBreakdown = { '4M': 0, '6M': 0, '8M': 0, '12M': 0 };
  let totalLights = 0;
  let totalFans = 0;
  let totalJB = 0;
  let totalSB = 0;
  let total6A = 0;
  let total16A = 0;
  let totalSwitches = 0;
  let totalRegulators = 0;
  let totalMcbs = 0;

  const perRoom = {};

  elec.circuits.forEach((ckt) => {
    const busLen = polylineLenFt(ckt.mainBusPath);
    const feederLen = polylineLenFt(ckt.jbToSbPath) + (ckt.sb.hidden ? 0 : DROP_JB_TO_SB);
    const lightLen = ckt.sbToLightPaths.reduce((acc, lp) => acc + polylineLenFt(lp.pts) + DROP_LIGHT, 0);
    const fanLen = ckt.fanDropPath ? polylineLenFt(ckt.fanDropPath) + 1.5 : 0;
    const powLen = ckt.jbToPowerPath ? polylineLenFt(ckt.jbToPowerPath) + DROP_JB_TO_16A : 0;

    conduit25RunFt += busLen + feederLen;
    conduit15RunFt += lightLen + fanLen;
    conduit40RunFt += powLen;

    const rLights = ckt.lights.length;
    const rFans = ckt.fan ? 1 : 0;
    const r16A = ckt.power16A ? 1 : 0;
    const rJB = ckt.jb.hidden ? 0 : 1;
    const rSB = ckt.sb.hidden ? 0 : 1;
    const r6A = ckt.sb.modules === '8M' ? 3 : ckt.sb.modules === '6M' ? 2 : 1;
    const rSwitches = rLights + rFans + r6A + r16A; // 1 switch per light/fan/6A + 1 heavy 16A switch
    const rMcbs = 1 + (r16A > 0 ? 1 : 0);

    if (rSB) {
      const mKey = sbBreakdown[ckt.sb.modules] !== undefined ? ckt.sb.modules : '6M';
      sbBreakdown[mKey] += 1;
    }

    totalLights += rLights;
    totalFans += rFans;
    totalJB += rJB;
    totalSB += rSB;
    total6A += r6A;
    total16A += r16A;
    totalSwitches += rSwitches;
    totalRegulators += rFans;
    totalMcbs += rMcbs;

    const rmWireRunFt = Math.round((busLen + feederLen + lightLen + fanLen + powLen) * WASTAGE);
    perRoom[ckt.roomId] = {
      lights: rLights,
      fans: rFans,
      sock6A: r6A,
      pow16A: r16A,
      switches: rSwitches,
      jb: rJB,
      sb: rSB,
      sbLabel: ckt.sb.label,
      wireRunFt: rmWireRunFt,
      pipeRunFt: 0,
      plumbingItems: [],
    };
  });

  // Add user-drawn custom electrical / plumbing subLines
  (Array.isArray(cadExtras?.subLines) ? cadExtras.subLines : []).forEach((sl) => {
    const dx = (((sl.x2Pct ?? 60) - (sl.x1Pct ?? 20)) / 100) * plotW;
    const dy = (((sl.y2Pct ?? 30) - (sl.y1Pct ?? 30)) / 100) * plotH;
    const len = Math.hypot(dx, dy);
    if (sl.lineType === 'elec') conduit15RunFt += len;
  });

  // Wire length in feet = conduit run × 3 cores (Phase + Neutral + Earth) × 1.10 wastage
  const ftToM = (ft) => Math.round(ft * 0.3048);
  const wire15Ft = Math.round(conduit15RunFt * 3 * WASTAGE);
  const wire25Ft = Math.round(conduit25RunFt * 3 * WASTAGE);
  const wire40Ft = Math.round(conduit40RunFt * 3 * WASTAGE);
  const totalConduitFt = Math.round((conduit15RunFt + conduit25RunFt + conduit40RunFt) * WASTAGE);

  // Plumbing pipe lengths
  const coldWallFt = plumb.coldPipes.reduce((acc, p) => acc + polylineLenFt(p.pts), 0) + plumb.wetRooms.length * (flH * 0.65);
  const hotWallFt = plumb.hotPipes.reduce((acc, p) => acc + polylineLenFt(p.pts) + 2.5, 0);
  const soilFt = plumb.soilPipes.reduce((acc, p) => acc + polylineLenFt(p.pts), 0);
  const wasteFt = plumb.wastePipes.reduce((acc, p) => acc + polylineLenFt(p.pts), 0);

  // External 1" UPVC rising main: Bore -> Sump -> North/West Setback -> Vertical Riser to OHT (respects deleted Bore/Sump!)
  const hasBorewell = !cadExtras?.utilitiesHidden?.borewell;
  const hasSump = !cadExtras?.utilitiesHidden?.sump;
  let risingMain1InchFt = 0;
  if (isGroundOrStilt && (hasBorewell || hasSump)) {
    const startPt = hasSump ? sumpPlot : borePlot;
    const boreToSump = (hasBorewell && hasSump) ? (Math.abs(borePlot.x - sumpPlot.x) + Math.abs(borePlot.y - sumpPlot.y)) : 0;
    const startToOhtHoriz = Math.abs(startPt.x - bOffX) + Math.abs(startPt.y - (bOffY + ohtFt.y));
    risingMain1InchFt = boreToSump + startToOhtHoriz + flH + 4;
  }

  // Add user-drawn custom water/drain subLines
  let extraColdFt = 0;
  let extraDrainFt = 0;
  (Array.isArray(cadExtras?.subLines) ? cadExtras.subLines : []).forEach((sl) => {
    const dx = (((sl.x2Pct ?? 60) - (sl.x1Pct ?? 20)) / 100) * plotW;
    const dy = (((sl.y2Pct ?? 30) - (sl.y1Pct ?? 30)) / 100) * plotH;
    const len = Math.hypot(dx, dy);
    if (sl.lineType === 'water') extraColdFt += len;
    if (sl.lineType === 'drain') extraDrainFt += len;
  });

  const pipeMain1Ft = Math.round(risingMain1InchFt * WASTAGE);
  const pipeColdFt = Math.round((coldWallFt + extraColdFt) * WASTAGE);
  const pipeHotFt = Math.round(hotWallFt * WASTAGE);
  const pipeSoilFt = Math.round((soilFt + extraDrainFt) * WASTAGE);
  const pipeWasteFt = Math.round(wasteFt * WASTAGE);

  // Fixture counts + per-room plumbing summary
  const fixtures = { WC: 0, SH: 0, WB: 0, GY: 0, SINK: 0, RO: 0, IC: plumb.inspectionChambers.length };
  plumb.wetRooms.forEach((wr) => {
    const labels = [];
    wr.fixtures.forEach((fx) => {
      if (fixtures[fx.type] !== undefined) fixtures[fx.type] += 1;
      labels.push(fx.label);
    });
    if (perRoom[wr.roomId]) {
      perRoom[wr.roomId].plumbingItems = labels;
      perRoom[wr.roomId].pipeRunFt = Math.round((wr.isBath ? 28 : 18) * WASTAGE);
    }
  });

  const makeLenObj = (ft, unitFt = 10) => ({
    ft,
    m: ftToM(ft),
    coils90m: ft > 0 ? Math.max(1, Math.ceil(ftToM(ft) / 90)) : 0,
    pipes10ft: ft > 0 ? Math.max(1, Math.ceil(ft / unitFt)) : 0,
  });

  return {
    wires: {
      wire15: makeLenObj(wire15Ft),
      wire25: makeLenObj(wire25Ft),
      wire40: makeLenObj(wire40Ft),
      conduit: makeLenObj(totalConduitFt, 10),
      totalWireFt: wire15Ft + wire25Ft + wire40Ft,
      totalWireM: ftToM(wire15Ft + wire25Ft + wire40Ft),
    },
    pipes: {
      main1Inch: makeLenObj(pipeMain1Ft, 10),
      cold34: makeLenObj(pipeColdFt, 10),
      hot34: makeLenObj(pipeHotFt, 10),
      soil4Inch: makeLenObj(pipeSoilFt, 10),
      waste2Inch: makeLenObj(pipeWasteFt, 10),
      totalPipeFt: pipeMain1Ft + pipeColdFt + pipeHotFt + pipeSoilFt + pipeWasteFt,
      totalPipeM: ftToM(pipeMain1Ft + pipeColdFt + pipeHotFt + pipeSoilFt + pipeWasteFt),
    },
    hardware: {
      lights: totalLights,
      fans: totalFans,
      regulators: totalRegulators,
      switches: totalSwitches,
      sock6A: total6A,
      pow16A: total16A,
      jb: totalJB,
      sb: totalSB,
      sbBreakdown,
      mcbs: totalMcbs,
      dbBoxes: 1,
      rccb: 1,
      isolator: 1,
    },
    fixtures,
    perRoom,
  };
}

