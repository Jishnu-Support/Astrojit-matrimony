/**
 * Astrojit Architectural Orthogonal Polygon Room & Structural Column Engine
 * Enables arbitrary room shapes (Rectangle, L-Shape, T-Shape, U-Shape, Stepped),
 * exact partial-wall boolean carving/extending on neighbor rooms, exact shoelace area,
 * interior label placement, and editable RCC pillar placement.
 */

const EPS = 1e-4;
export const roundHalf = (v) => Math.round(v * 2) / 2;

export function rectToPoly(x, y, w, h) {
  const x1 = roundHalf(x);
  const y1 = roundHalf(y);
  const x2 = roundHalf(x + w);
  const y2 = roundHalf(y + h);
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

export function getPolyBounds(poly) {
  if (!Array.isArray(poly) || poly.length < 3) {
    return { x: 0, y: 0, w: 0, h: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    x: roundHalf(minX),
    y: roundHalf(minY),
    w: roundHalf(Math.max(0, maxX - minX)),
    h: roundHalf(Math.max(0, maxY - minY)),
    maxX: roundHalf(maxX),
    maxY: roundHalf(maxY),
  };
}

// Shoelace formula (returns exact area in sq.ft)
export function getPolyArea(poly) {
  if (!Array.isArray(poly) || poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

// Signed shoelace area (positive = clockwise in SVG Y-down coordinate system)
function getSignedArea(poly) {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

export function normalizePolyOrientation(poly) {
  if (!Array.isArray(poly) || poly.length < 3) return poly || [];
  // In SVG Y-down coordinates, clockwise loop has positive signed area
  const sa = getSignedArea(poly);
  return sa < 0 ? [...poly].reverse() : poly;
}

export function isRectPoly(poly) {
  return Array.isArray(poly) && poly.length === 4;
}

export function formatFtDim(ft) {
  const r = roundHalf(Number(ft) || 0);
  return Number.isInteger(r) ? `${r}'` : `${r.toFixed(1)}'`;
}

export function formatFtIn(ft) {
  const whole = Math.floor(ft + 1e-6);
  const inches = Math.round((ft - whole) * 12);
  if (inches === 12) return `${whole + 1}'-0"`;
  return `${whole}'-${inches}"`;
}

// Returns orthogonal edges with outward normals (clockwise SVG Y-down polygon)
export function getPolyEdges(poly) {
  const pts = normalizePolyOrientation(poly);
  if (pts.length < 3) return [];
  const edges = [];
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < EPS) continue;
    if (Math.abs(dx) < Math.abs(dy)) {
      // Vertical edge
      edges.push({
        idx: i,
        orientation: 'V',
        coord: p1.x,
        start: Math.min(p1.y, p2.y),
        end: Math.max(p1.y, p2.y),
        p1,
        p2,
        len: roundHalf(Math.abs(dy)),
        nx: dy > 0 ? 1 : -1,
        ny: 0,
      });
    } else {
      // Horizontal edge
      edges.push({
        idx: i,
        orientation: 'H',
        coord: p1.y,
        start: Math.min(p1.x, p2.x),
        end: Math.max(p1.x, p2.x),
        p1,
        p2,
        len: roundHalf(Math.abs(dx)),
        nx: 0,
        ny: dx > 0 ? -1 : 1,
      });
    }
  }
  return edges;
}

// Fast ray-casting point-in-polygon test
export function pointInPoly(px, py, poly) {
  if (!Array.isArray(poly) || poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Finds the best visual label center guaranteed INSIDE any concave/L/T/U polygon
export function getPolyLabelPoint(poly) {
  const b = getPolyBounds(poly);
  if (!Array.isArray(poly) || poly.length <= 4) {
    return { x: b.x + b.w / 2, y: b.y + b.h / 2, boxW: b.w, boxH: b.h };
  }
  const ys = Array.from(new Set(poly.map((p) => p.y))).sort((a, c) => a - c);
  const strips = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const y1 = ys[i], y2 = ys[i + 1];
    if (y2 - y1 < EPS) continue;
    const midY = (y1 + y2) / 2;
    const xs = [];
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k];
      const c = poly[(k + 1) % poly.length];
      if (Math.abs(a.x - c.x) < EPS) {
        const minY = Math.min(a.y, c.y);
        const maxY = Math.max(a.y, c.y);
        if (midY > minY && midY < maxY) xs.push(a.x);
      }
    }
    xs.sort((a, c) => a - c);
    for (let m = 0; m + 1 < xs.length; m += 2) {
      const x1 = xs[m], x2 = xs[m + 1];
      if (x2 - x1 > EPS) {
        strips.push({ x1, x2, y1, y2, w: x2 - x1, h: y2 - y1 });
      }
    }
  }
  if (strips.length === 0) {
    return { x: b.x + b.w / 2, y: b.y + b.h / 2, boxW: b.w, boxH: b.h };
  }
  // Pick the strip with largest visual inscribed area (biasing wider strips slightly so text fits cleanly)
  let best = strips[0];
  let bestScore = -1;
  for (const s of strips) {
    const score = s.w * s.h * (1 + Math.min(1, s.w / Math.max(1, s.h)) * 0.25);
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return {
    x: (best.x1 + best.x2) / 2,
    y: (best.y1 + best.y2) / 2,
    boxW: best.w,
    boxH: best.h,
  };
}

// Ensure a room object always resolves to a valid polygon in building-local feet [0..buildW] x [0..buildH]
export function ensureRoomPoly(rm, buildW, buildH) {
  if (Array.isArray(rm.poly) && rm.poly.length >= 4) {
    return normalizePolyOrientation(
      rm.poly.map((p) => ({
        x: Math.max(0, Math.min(buildW, roundHalf(p.x))),
        y: Math.max(0, Math.min(buildH, roundHalf(p.y))),
      }))
    );
  }
  const hasCustom =
    typeof rm.customX === 'number' &&
    typeof rm.customY === 'number' &&
    typeof rm.customW === 'number' &&
    typeof rm.customH === 'number';
  const wFt = hasCustom ? Math.max(2, Math.min(buildW, rm.customW)) : ((rm.w || 25) / 100) * buildW;
  const hFt = hasCustom ? Math.max(2, Math.min(buildH, rm.customH)) : ((rm.h || 25) / 100) * buildH;
  const xFt = hasCustom ? Math.max(0, Math.min(buildW - wFt, rm.customX)) : ((rm.x || 0) / 100) * buildW;
  const yFt = hasCustom ? Math.max(0, Math.min(buildH - hFt, rm.customY)) : ((rm.y || 0) / 100) * buildH;
  return rectToPoly(xFt, yFt, wFt, hFt);
}

// Simplify collinear consecutive points in a closed polygon
function simplifyPoly(pts) {
  if (!pts || pts.length < 4) return pts;
  const clean = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const sameX = Math.abs(prev.x - curr.x) < EPS && Math.abs(curr.x - next.x) < EPS;
    const sameY = Math.abs(prev.y - curr.y) < EPS && Math.abs(curr.y - next.y) < EPS;
    const dup = Math.abs(prev.x - curr.x) < EPS && Math.abs(prev.y - curr.y) < EPS;
    if (!sameX && !sameY && !dup) {
      clean.push({ x: roundHalf(curr.x), y: roundHalf(curr.y) });
    }
  }
  return clean;
}

// Check 4-connectivity of a boolean grid mask for one room
function isSingleComponent(hasFn, nx, ny) {
  let start = null;
  let total = 0;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      if (hasFn(i, j)) {
        total++;
        if (!start) start = [i, j];
      }
    }
  }
  if (total === 0) return false;
  const visited = new Set([`${start[0]},${start[1]}`]);
  const q = [start];
  let count = 0;
  while (q.length > 0) {
    const [ci, cj] = q.shift();
    count++;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = ci + di, nj = cj + dj;
      if (ni >= 0 && ni < nx && nj >= 0 && nj < ny && hasFn(ni, nj)) {
        const key = `${ni},${nj}`;
        if (!visited.has(key)) {
          visited.add(key);
          q.push([ni, nj]);
        }
      }
    }
  }
  return count === total;
}

// Convert a connected grid cell mask back into a single simple orthogonal clockwise polygon
function cellsToPolygon(hasFn, xs, ys) {
  const nx = xs.length - 1;
  const ny = ys.length - 1;
  if (!isSingleComponent(hasFn, nx, ny)) return null;

  const ptKey = (i, j) => `${i},${j}`;
  const adj = new Map();
  const addEdge = (i1, j1, i2, j2) => {
    const k = ptKey(i1, j1);
    if (!adj.has(k)) adj.set(k, []);
    adj.get(k).push({ i: i2, j: j2 });
  };

  let totalEdges = 0;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      if (!hasFn(i, j)) continue;
      if (!hasFn(i, j - 1)) { addEdge(i, j, i + 1, j); totalEdges++; }         // Top: L -> R
      if (!hasFn(i + 1, j)) { addEdge(i + 1, j, i + 1, j + 1); totalEdges++; } // Right: T -> B
      if (!hasFn(i, j + 1)) { addEdge(i + 1, j + 1, i, j + 1); totalEdges++; } // Bottom: R -> L
      if (!hasFn(i - 1, j)) { addEdge(i, j + 1, i, j); totalEdges++; }         // Left: B -> T
    }
  }
  if (totalEdges < 4) return null;

  // Reject pinch-corners (vertex with out-degree > 1 means figure-8 or touching diagonal)
  for (const list of adj.values()) {
    if (list.length !== 1) return null;
  }

  // Trace single closed loop
  const firstKey = adj.keys().next().value;
  const [si, sj] = firstKey.split(',').map(Number);
  const loop = [];
  let ci = si, cj = sj;
  let steps = 0;
  do {
    loop.push({ x: xs[ci], y: ys[cj] });
    const nextList = adj.get(ptKey(ci, cj));
    if (!nextList || nextList.length === 0) return null;
    ci = nextList[0].i;
    cj = nextList[0].j;
    steps++;
    if (steps > totalEdges + 2) return null;
  } while (ci !== si || cj !== sj);

  // If loop didn't visit all exterior edges, there is a hole inside the room -> reject!
  if (steps !== totalEdges) return null;

  const simp = simplifyPoly(loop);
  return simp.length >= 4 ? normalizePolyOrientation(simp) : null;
}

/**
 * Exact Orthogonal Boolean Wall Drag!
 * Drags ONLY the selected wall segment `edgeIdx` of `roomId` to `targetCoord`.
 * Supports 3 CAD Wall Modes:
 * - `'carve'` (default): Expanding carves ONLY the overlapping segment from unlocked neighbor(s);
 *   shrinking/contracting ONLY shrinks this room and NEVER pulls/stretches neighbors (like Puja Room) along with it!
 * - `'independent'`: Edits ONLY this room's wall — never alters, carves, or stretches any other room!
 * - `'linked'`: Coupled shared wall — contracting also extends adjacent unlocked neighbor(s) into the vacated space.
 * Any room in `lockedIds` is strictly protected from being carved or stretched.
 * Returns a map `{ [id]: { poly, bounds, area } }` for touched rooms, or `null` if invalid.
 */
export function dragRoomEdgePolygon({
  rooms,
  roomId,
  edgeIdx,
  targetCoord,
  buildW,
  buildH,
  mode = 'carve',
  lockedIds = [],
  spanStart = null,
  spanEnd = null,
}) {
  const lockedSet = new Set(lockedIds || []);
  if (lockedSet.has(roomId)) return null;

  const targetRoom = rooms.find((r) => r.id === roomId);
  if (!targetRoom) return null;

  const edges = getPolyEdges(targetRoom.poly);
  const edge = edges[edgeIdx];
  if (!edge) return null;

  const isV = edge.orientation === 'V';
  const clamped = isV
    ? Math.max(0, Math.min(buildW, roundHalf(targetCoord)))
    : Math.max(0, Math.min(buildH, roundHalf(targetCoord)));

  const oldCoord = edge.coord;
  if (Math.abs(clamped - oldCoord) < 0.25) return null;

  const delta = clamped - oldCoord;
  const outwardDir = isV ? edge.nx : edge.ny;
  const isExpanding = delta * outwardDir > 0;

  const effStart = typeof spanStart === 'number' ? Math.max(edge.start, roundHalf(spanStart)) : edge.start;
  const effEnd = typeof spanEnd === 'number' ? Math.min(edge.end, roundHalf(spanEnd)) : edge.end;
  if (effEnd - effStart < 1) return null;

  // Swept rectangle strip S (strictly along effStart..effEnd for partial-wall L/T/U dragging!)
  const stripX1 = isV ? Math.min(oldCoord, clamped) : effStart;
  const stripX2 = isV ? Math.max(oldCoord, clamped) : effEnd;
  const stripY1 = isV ? effStart : Math.min(oldCoord, clamped);
  const stripY2 = isV ? effEnd : Math.max(oldCoord, clamped);

  // In 'independent' mode, rasterize ONLY the target room so NO other room is ever touched!
  const activeRooms = mode === 'independent' ? [targetRoom] : rooms;

  // Collect all unique sorted X & Y coordinates
  const xSet = new Set([0, buildW, roundHalf(stripX1), roundHalf(stripX2)]);
  const ySet = new Set([0, buildH, roundHalf(stripY1), roundHalf(stripY2)]);
  activeRooms.forEach((rm) => {
    (rm.poly || []).forEach((p) => {
      xSet.add(roundHalf(p.x));
      ySet.add(roundHalf(p.y));
    });
  });

  const dedupeSorted = (set) => {
    const arr = Array.from(set).sort((a, b) => a - b);
    const out = [];
    for (const v of arr) {
      if (out.length === 0 || Math.abs(v - out[out.length - 1]) > EPS) out.push(v);
    }
    return out;
  };
  const xs = dedupeSorted(xSet);
  const ys = dedupeSorted(ySet);
  const nx = xs.length - 1;
  const ny = ys.length - 1;
  if (nx <= 0 || ny <= 0) return null;

  // Rasterize current ownership onto compressed grid
  const owner = Array.from({ length: nx }, () => new Array(ny).fill(null));
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      // Target room checked last so its own cells are exact
      for (const rm of activeRooms) {
        if (rm.id !== roomId && pointInPoly(mx, my, rm.poly)) {
          owner[i][j] = rm.id;
        }
      }
      if (pointInPoly(mx, my, targetRoom.poly)) {
        owner[i][j] = roomId;
      }
    }
  }

  // Only in 'linked' mode do we pull/stretch adjacent neighbor(s) into the vacated strip on contraction!
  const outsideNeighborBySpan = {};
  if (!isExpanding && mode === 'linked') {
    if (isV) {
      let outCol = -1;
      for (let i = 0; i < nx; i++) {
        if (edge.nx < 0 && Math.abs(xs[i + 1] - oldCoord) < EPS) { outCol = i; break; }
        if (edge.nx > 0 && Math.abs(xs[i] - oldCoord) < EPS) { outCol = i; break; }
      }
      if (outCol >= 0) {
        for (let j = 0; j < ny; j++) {
          const my = (ys[j] + ys[j + 1]) / 2;
          if (my > stripY1 && my < stripY2) {
            outsideNeighborBySpan[j] = owner[outCol][j];
          }
        }
      }
    } else {
      let outRow = -1;
      for (let j = 0; j < ny; j++) {
        if (edge.ny < 0 && Math.abs(ys[j + 1] - oldCoord) < EPS) { outRow = j; break; }
        if (edge.ny > 0 && Math.abs(ys[j] - oldCoord) < EPS) { outRow = j; break; }
      }
      if (outRow >= 0) {
        for (let i = 0; i < nx; i++) {
          const mx = (xs[i] + xs[i + 1]) / 2;
          if (mx > stripX1 && mx < stripX2) {
            outsideNeighborBySpan[i] = owner[i][outRow];
          }
        }
      }
    }
  }

  // Apply boolean edit STRICTLY inside swept strip S
  const touchedIds = new Set([roomId]);
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    if (mx <= stripX1 || mx >= stripX2) continue;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      if (my <= stripY1 || my >= stripY2) continue;

      const prevOwner = owner[i][j];
      if (isExpanding) {
        if (prevOwner && prevOwner !== roomId) {
          if (lockedSet.has(prevOwner)) return null; // Never carve a locked room!
          touchedIds.add(prevOwner);
        }
        owner[i][j] = roomId;
      } else {
        if (prevOwner === roomId) {
          if (mode === 'linked') {
            const fillId = isV ? outsideNeighborBySpan[j] : outsideNeighborBySpan[i];
            if (fillId && fillId !== roomId && !lockedSet.has(fillId)) {
              owner[i][j] = fillId;
              touchedIds.add(fillId);
            } else {
              owner[i][j] = null;
            }
          } else {
            // 'carve' & 'independent': NEVER pull/stretch neighbors on contraction!
            owner[i][j] = null;
          }
        }
      }
    }
  }

  // Rebuild & validate polygons for all touched rooms
  const result = {};
  for (const rId of touchedIds) {
    const hasFn = (i, j) => i >= 0 && i < nx && j >= 0 && j < ny && owner[i][j] === rId;
    const nextPoly = cellsToPolygon(hasFn, xs, ys);
    if (!nextPoly) return null; // Would disconnect, create hole, or erase room!
    const area = getPolyArea(nextPoly);
    const bounds = getPolyBounds(nextPoly);
    if (area < 6 || bounds.w < 2.5 || bounds.h < 2.5) return null; // Minimum practical room size
    result[rId] = { poly: nextPoly, bounds, area: Math.round(area) };
  }

  return result;
}

/**
 * Splits a straight wall segment of a room into 2 independently draggable half-walls
 * by adding a subtle inward step on the second half (1.5 ft), enabling arbitrary alcove / T / U / Z sculpting!
 */
export function splitRoomEdgePolygon(poly, edgeIdx, buildW, buildH) {
  const edges = getPolyEdges(poly);
  const edge = edges[edgeIdx];
  if (!edge || edge.len < 4) return null;

  const isV = edge.orientation === 'V';
  const mid = roundHalf((edge.start + edge.end) / 2);
  const step = 1.5;
  const insetCoord = isV
    ? Math.max(0, Math.min(buildW, roundHalf(edge.coord - edge.nx * step)))
    : Math.max(0, Math.min(buildH, roundHalf(edge.coord - edge.ny * step)));

  const stripX1 = isV ? Math.min(edge.coord, insetCoord) : mid;
  const stripX2 = isV ? Math.max(edge.coord, insetCoord) : edge.end;
  const stripY1 = isV ? mid : Math.min(edge.coord, insetCoord);
  const stripY2 = isV ? edge.end : Math.max(edge.coord, insetCoord);

  const xSet = new Set([0, buildW, stripX1, stripX2]);
  const ySet = new Set([0, buildH, stripY1, stripY2]);
  poly.forEach((p) => { xSet.add(roundHalf(p.x)); ySet.add(roundHalf(p.y)); });
  const sortUniq = (s) => Array.from(s).sort((a, b) => a - b).filter((v, i, a) => i === 0 || Math.abs(v - a[i - 1]) > EPS);
  const xs = sortUniq(xSet);
  const ys = sortUniq(ySet);
  const nx = xs.length - 1;
  const ny = ys.length - 1;
  if (nx <= 0 || ny <= 0) return null;

  const mask = Array.from({ length: nx }, () => new Array(ny).fill(false));
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      if (pointInPoly(mx, my, poly)) {
        const inCut = mx > stripX1 && mx < stripX2 && my > stripY1 && my < stripY2;
        mask[i][j] = !inCut;
      }
    }
  }
  const nextPoly = cellsToPolygon((i, j) => i >= 0 && i < nx && j >= 0 && j < ny && mask[i][j], xs, ys);
  if (!nextPoly || getPolyArea(nextPoly) < 6) return null;
  return nextPoly;
}

/**
 * Auto-splits each wall edge of `targetPoly` wherever any adjacent neighbor room's corner/wall
 * meets that edge — so e.g. Living Hall's top wall automatically gets a separate draggable handle
 * directly under empty space (next to Puja Room) for instant 1-drag L-shape / T-shape extension!
 */
export function getRoomSubEdges(targetPoly, otherPolys = []) {
  const edges = getPolyEdges(targetPoly);
  const out = [];
  edges.forEach((ed) => {
    const isV = ed.orientation === 'V';
    const splitSet = new Set([roundHalf(ed.start), roundHalf(ed.end)]);

    otherPolys.forEach((oPoly) => {
      if (!Array.isArray(oPoly)) return;
      oPoly.forEach((pt) => {
        const perpDist = isV ? Math.abs(pt.x - ed.coord) : Math.abs(pt.y - ed.coord);
        if (perpDist <= 0.6) {
          const along = roundHalf(isV ? pt.y : pt.x);
          if (along > ed.start + 1.0 && along < ed.end - 1.0) {
            splitSet.add(along);
          }
        }
      });
    });

    const pts = Array.from(splitSet).sort((a, b) => a - b);
    const isSub = pts.length > 2;
    for (let s = 0; s < pts.length - 1; s++) {
      const a = pts[s];
      const b = pts[s + 1];
      if (b - a < 1.0) continue;
      out.push({
        ...ed,
        subKey: `e${ed.idx}_s${s}`,
        start: a,
        end: b,
        len: roundHalf(b - a),
        isSubSegment: isSub,
        p1: isV ? { x: ed.coord, y: a } : { x: a, y: ed.coord },
        p2: isV ? { x: ed.coord, y: b } : { x: b, y: ed.coord },
      });
    }
  });
  return out;
}

/**
 * Direct Boolean Shape Sculpting (`+ Extend` / `- Cut`):
 * Drag ANY rectangle on the canvas to UNION onto or SUBTRACT from the selected room's polygon!
 * Effortlessly creates L-shapes, T-shapes, U-shapes, Plus (+), Z-shapes, alcoves, or any orthogonal shape.
 */
export function sculptRoomWithRect({
  rooms,
  roomId,
  rect,
  op = 'add',
  buildW,
  buildH,
  mode = 'carve',
  lockedIds = [],
}) {
  const lockedSet = new Set(lockedIds || []);
  if (lockedSet.has(roomId)) return null;
  const targetRoom = rooms.find((r) => r.id === roomId);
  if (!targetRoom || !rect) return null;

  const rx1 = Math.max(0, Math.min(buildW, roundHalf(Math.min(rect.x1, rect.x2))));
  const rx2 = Math.max(0, Math.min(buildW, roundHalf(Math.max(rect.x1, rect.x2))));
  const ry1 = Math.max(0, Math.min(buildH, roundHalf(Math.min(rect.y1, rect.y2))));
  const ry2 = Math.max(0, Math.min(buildH, roundHalf(Math.max(rect.y1, rect.y2))));
  if (rx2 - rx1 < 1 || ry2 - ry1 < 1) return null;

  const activeRooms = mode === 'independent' ? [targetRoom] : rooms;
  const xSet = new Set([0, buildW, rx1, rx2]);
  const ySet = new Set([0, buildH, ry1, ry2]);
  activeRooms.forEach((rm) => {
    (rm.poly || []).forEach((p) => {
      xSet.add(roundHalf(p.x));
      ySet.add(roundHalf(p.y));
    });
  });
  const dedupe = (s) => Array.from(s).sort((a, b) => a - b).filter((v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > EPS);
  const xs = dedupe(xSet);
  const ys = dedupe(ySet);
  const nx = xs.length - 1;
  const ny = ys.length - 1;
  if (nx <= 0 || ny <= 0) return null;

  const owner = Array.from({ length: nx }, () => new Array(ny).fill(null));
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      for (const rm of activeRooms) {
        if (rm.id !== roomId && pointInPoly(mx, my, rm.poly)) owner[i][j] = rm.id;
      }
      if (pointInPoly(mx, my, targetRoom.poly)) owner[i][j] = roomId;
    }
  }

  const touchedIds = new Set([roomId]);
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    if (mx <= rx1 || mx >= rx2) continue;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      if (my <= ry1 || my >= ry2) continue;
      const prev = owner[i][j];
      if (op === 'add') {
        if (prev && prev !== roomId) {
          if (lockedSet.has(prev)) continue; // Automatically wraps around locked rooms!
          touchedIds.add(prev);
        }
        owner[i][j] = roomId;
      } else {
        if (prev === roomId) owner[i][j] = null;
      }
    }
  }

  const result = {};
  for (const rId of touchedIds) {
    const hasFn = (i, j) => i >= 0 && i < nx && j >= 0 && j < ny && owner[i][j] === rId;
    const nextPoly = cellsToPolygon(hasFn, xs, ys);
    if (!nextPoly) return null; // Must stay connected with no holes
    const area = getPolyArea(nextPoly);
    const bounds = getPolyBounds(nextPoly);
    if (area < 6 || bounds.w < 2.5 || bounds.h < 2.5) return null;
    result[rId] = { poly: nextPoly, bounds, area: Math.round(area) };
  }
  return result;
}

/**
 * Carves an L-shape notch out of a selected corner ('NW' | 'NE' | 'SW' | 'SE') of a rectangular room
 * so users can start sculpting custom L/T/U shapes on standalone rooms in 1 click!
 */
export function createCornerNotchPolygon(poly, corner = 'NE') {
  const b = getPolyBounds(poly);
  if (b.w < 6 || b.h < 6) return poly;
  const nw = roundHalf(Math.max(2.5, b.w * 0.35));
  const nh = roundHalf(Math.max(2.5, b.h * 0.35));
  const x1 = b.x, x2 = b.maxX, y1 = b.y, y2 = b.maxY;
  if (corner === 'NE') {
    return [
      { x: x1, y: y1 },
      { x: roundHalf(x2 - nw), y: y1 },
      { x: roundHalf(x2 - nw), y: roundHalf(y1 + nh) },
      { x: x2, y: roundHalf(y1 + nh) },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
    ];
  }
  if (corner === 'NW') {
    return [
      { x: roundHalf(x1 + nw), y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
      { x: x1, y: roundHalf(y1 + nh) },
      { x: roundHalf(x1 + nw), y: roundHalf(y1 + nh) },
    ];
  }
  if (corner === 'SE') {
    return [
      { x: x1, y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: roundHalf(y2 - nh) },
      { x: roundHalf(x2 - nw), y: roundHalf(y2 - nh) },
      { x: roundHalf(x2 - nw), y: y2 },
      { x: x1, y: y2 },
    ];
  }
  // SW
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: roundHalf(x1 + nw), y: y2 },
    { x: roundHalf(x1 + nw), y: roundHalf(y2 - nh) },
    { x: x1, y: roundHalf(y2 - nh) },
  ];
}

/**
 * Generates smart, structurally-sound default RCC Columns (9"×9")
 * Placed ONLY on outer wall corners & major wall-junction perimeter grids (never randomly in open Living Hall or Brahmasthanam!).
 * Returned in building-local percentages `{ id, label, xPct, yPct, size }` so every column is individually movable & removable.
 */
export function generateSmartDefaultColumns(buildW, buildH, resolvedRooms = []) {
  const bW = Math.max(10, Number(buildW) || 30);
  const bH = Math.max(10, Number(buildH) || 22);

  // Find clean structural X & Y grid lines snapped to actual room walls where possible
  const pickGridLines = (span, roomCoords) => {
    const segments = Math.max(2, Math.min(4, Math.round(span / 12)));
    const lines = [0];
    for (let s = 1; s < segments; s++) {
      const ideal = (span * s) / segments;
      // Snap to nearest interior room wall within ±3.5 ft so columns sit ON walls, not mid-room!
      let best = ideal;
      let bestDist = 3.5;
      for (const rc of roomCoords) {
        if (rc <= 2 || rc >= span - 2) continue;
        const d = Math.abs(rc - ideal);
        if (d < bestDist) {
          bestDist = d;
          best = rc;
        }
      }
      lines.push(roundHalf(best));
    }
    lines.push(span);
    return lines;
  };

  const roomXs = [];
  const roomYs = [];
  resolvedRooms.forEach((rm) => {
    const pts = ensureRoomPoly(rm, bW, bH);
    pts.forEach((p) => {
      roomXs.push(p.x);
      roomYs.push(p.y);
    });
  });

  const gridXs = pickGridLines(bW, roomXs);
  const gridYs = pickGridLines(bH, roomYs);

  const cols = [];
  let idx = 1;
  gridYs.forEach((cy, iy) => {
    gridXs.forEach((cx, ix) => {
      const isOuter = ix === 0 || ix === gridXs.length - 1 || iy === 0 || iy === gridYs.length - 1;
      // Keep central Brahmasthanam completely column-free!
      const distCenter = Math.hypot((cx - bW / 2) / bW, (cy - bH / 2) / bH);
      if (!isOuter && distCenter < 0.22) return;
      // For interior points, only place a column if an actual room wall corner/edge passes within 1.5 ft!
      if (!isOuter) {
        const nearWall = resolvedRooms.some((rm) => {
          const pts = ensureRoomPoly(rm, bW, bH);
          return pts.some((p) => Math.hypot(p.x - cx, p.y - cy) <= 1.6);
        });
        if (!nearWall) return;
      }
      cols.push({
        id: `col_${idx}`,
        label: `C${idx}`,
        xPct: Number(((cx / bW) * 100).toFixed(2)),
        yPct: Number(((cy / bH) * 100).toFixed(2)),
        size: '9"×9"',
      });
      idx += 1;
    });
  });
  return cols;
}

/**
 * Rotate a 2D point around center (cx, cy) by angleDeg (positive = clockwise in SVG Y-down coords).
 */
export function rotatePointAround(pt, cx, cy, angleDeg) {
  if (!angleDeg) return { x: pt.x, y: pt.y };
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  return {
    x: cx + dx * cos - dy * sin,
    y: cy + dx * sin + dy * cos,
  };
}

function zoneFromUnitPct(xPct, yPct) {
  const col = xPct < 33.3 ? 0 : xPct > 66.6 ? 2 : 1;
  const row = yPct < 33.3 ? 0 : yPct > 66.6 ? 2 : 1;
  const grid = [['NW', 'N', 'NE'], ['W', 'C', 'E'], ['SW', 'S', 'SE']];
  return grid[row][col];
}

function clampPolyToBox(poly, buildW, buildH) {
  const b = getPolyBounds(poly);
  let shiftX = 0;
  let shiftY = 0;
  if (b.x < 0) shiftX = -b.x;
  else if (b.maxX > buildW) shiftX = buildW - b.maxX;
  if (b.y < 0) shiftY = -b.y;
  else if (b.maxY > buildH) shiftY = buildH - b.maxY;
  return normalizePolyOrientation(
    poly.map((p) => ({
      x: Math.max(0, Math.min(buildW, roundHalf(p.x + shiftX))),
      y: Math.max(0, Math.min(buildH, roundHalf(p.y + shiftY))),
    }))
  );
}

/**
 * Rotate or Mirror an individual room polygon around its own center (or a supplied pivot).
 * action: 'cw' (+90°), 'ccw' (-90°), '180', 'flipH', 'flipV'
 */
export function transformRoomPoly(poly, action, buildW, buildH, pivot = null) {
  if (!Array.isArray(poly) || poly.length < 4) return poly;
  const b = getPolyBounds(poly);
  const cx = pivot ? pivot.x : b.x + b.w / 2;
  const cy = pivot ? pivot.y : b.y + b.h / 2;
  const mapped = poly.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    if (action === 'cw') return { x: roundHalf(cx - dy), y: roundHalf(cy + dx) };
    if (action === 'ccw') return { x: roundHalf(cx + dy), y: roundHalf(cy - dx) };
    if (action === '180') return { x: roundHalf(cx - dx), y: roundHalf(cy - dy) };
    if (action === 'flipH') return { x: roundHalf(cx - dx), y: roundHalf(p.y) };
    if (action === 'flipV') return { x: roundHalf(p.x), y: roundHalf(cy - dy) };
    return { x: p.x, y: p.y };
  });
  return clampPolyToBox(mapped, buildW, buildH);
}

/**
 * Computes combined bounding box of a set of rooms (in building-local feet).
 */
export function getRoomsGroupBounds(rooms) {
  if (!Array.isArray(rooms) || rooms.length === 0) {
    return { x: 0, y: 0, w: 0, h: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  rooms.forEach((rm) => {
    const b = Array.isArray(rm.poly) ? getPolyBounds(rm.poly) : { x: rm.xFt || 0, y: rm.yFt || 0, maxX: (rm.xFt || 0) + (rm.wFt || 4), maxY: (rm.yFt || 0) + (rm.hFt || 4) };
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  });
  return {
    x: roundHalf(minX),
    y: roundHalf(minY),
    w: roundHalf(Math.max(0, maxX - minX)),
    h: roundHalf(Math.max(0, maxY - minY)),
    maxX: roundHalf(maxX),
    maxY: roundHalf(maxY),
  };
}

/**
 * Rotate, Flip, Scale, or Align a multi-selected group of rooms together!
 * Returns patch map `{ [roomId]: { poly, customX, customY, customW, customH, length, breadth, area, zone } }`.
 */
export function transformGroupRooms({ rooms, roomIds, action, buildW, buildH, scaleX = 1, scaleY = 1 }) {
  const idSet = new Set(roomIds || []);
  const selected = (rooms || []).filter((r) => idSet.has(r.id));
  if (selected.length === 0) return {};

  const gb = getRoomsGroupBounds(selected);
  const cx = gb.x + gb.w / 2;
  const cy = gb.y + gb.h / 2;

  // First transform raw polygons around group center
  const rawPolys = {};
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  selected.forEach((rm) => {
    const srcPoly = ensureRoomPoly(rm, buildW, buildH);
    const rb = getPolyBounds(srcPoly);
    let nextPts;

    if (action === 'scale') {
      nextPts = srcPoly.map((p) => ({
        x: roundHalf(gb.x + (p.x - gb.x) * scaleX),
        y: roundHalf(gb.y + (p.y - gb.y) * scaleY),
      }));
    } else if (action === 'align-left') {
      const dx = gb.x - rb.x;
      nextPts = srcPoly.map((p) => ({ x: roundHalf(p.x + dx), y: p.y }));
    } else if (action === 'align-right') {
      const dx = gb.maxX - rb.maxX;
      nextPts = srcPoly.map((p) => ({ x: roundHalf(p.x + dx), y: p.y }));
    } else if (action === 'align-centerX') {
      const dx = roundHalf(cx - (rb.x + rb.w / 2));
      nextPts = srcPoly.map((p) => ({ x: roundHalf(p.x + dx), y: p.y }));
    } else if (action === 'align-top') {
      const dy = gb.y - rb.y;
      nextPts = srcPoly.map((p) => ({ x: p.x, y: roundHalf(p.y + dy) }));
    } else if (action === 'align-bottom') {
      const dy = gb.maxY - rb.maxY;
      nextPts = srcPoly.map((p) => ({ x: p.x, y: roundHalf(p.y + dy) }));
    } else if (action === 'align-centerY') {
      const dy = roundHalf(cy - (rb.y + rb.h / 2));
      nextPts = srcPoly.map((p) => ({ x: p.x, y: roundHalf(p.y + dy) }));
    } else {
      // cw | ccw | 180 | flipH | flipV around group center
      nextPts = srcPoly.map((p) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        if (action === 'cw') return { x: roundHalf(cx - dy), y: roundHalf(cy + dx) };
        if (action === 'ccw') return { x: roundHalf(cx + dy), y: roundHalf(cy - dx) };
        if (action === '180') return { x: roundHalf(cx - dx), y: roundHalf(cy - dy) };
        if (action === 'flipH') return { x: roundHalf(cx - dx), y: roundHalf(p.y) };
        if (action === 'flipV') return { x: roundHalf(p.x), y: roundHalf(cy - dy) };
        return { x: p.x, y: p.y };
      });
    }

    nextPts.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });
    rawPolys[rm.id] = nextPts;
  });

  // Keep entire group cleanly inside building bounds by shifting as one rigid unit
  let groupShiftX = 0;
  let groupShiftY = 0;
  if (minX < 0) groupShiftX = -minX;
  else if (maxX > buildW) groupShiftX = buildW - maxX;
  if (minY < 0) groupShiftY = -minY;
  else if (maxY > buildH) groupShiftY = buildH - maxY;

  const patchMap = {};
  selected.forEach((rm) => {
    const finalPoly = normalizePolyOrientation(
      rawPolys[rm.id].map((p) => ({
        x: Math.max(0, Math.min(buildW, roundHalf(p.x + groupShiftX))),
        y: Math.max(0, Math.min(buildH, roundHalf(p.y + groupShiftY))),
      }))
    );
    const nb = getPolyBounds(finalPoly);
    const area = Math.round(getPolyArea(finalPoly));
    if (nb.w < 2 || nb.h < 2 || area < 4) return;
    const lp = getPolyLabelPoint(finalPoly);
    patchMap[rm.id] = {
      poly: finalPoly,
      customX: nb.x,
      customY: nb.y,
      customW: nb.w,
      customH: nb.h,
      length: nb.w,
      breadth: nb.h,
      area,
      zone: zoneFromUnitPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100),
    };
  });
  return patchMap;
}

/**
 * True Geometric Whole-Building Rotation & Mirroring ('cw' | 'ccw' | '180' | 'flipH' | 'flipV').
 * Atomically rotates/mirrors ALL rooms (preserving arbitrary polygon shapes), RCC pillars, doors/windows/vents,
 * electrical DB/node, OHT, building L×B, setbacks, and facing direction!
 */
export function transformWholePlanGeometry({
  action,
  buildW,
  buildH,
  plotW,
  plotH,
  facingDir = 'E',
  rooms = [],
  columns = [],
  openings = [],
  wiringNodes = {},
  ohtPos = null,
}) {
  const is90 = action === 'cw' || action === 'ccw';
  const rawNextW = is90 ? buildH : buildW;
  const rawNextH = is90 ? buildW : buildH;
  // Ensure rotated building fits comfortably inside plot
  const fitScaleX = rawNextW > plotW - 1 ? (plotW - 1) / rawNextW : 1;
  const fitScaleY = rawNextH > plotH - 1 ? (plotH - 1) / rawNextH : 1;
  const nextBuildW = Math.max(10, roundHalf(rawNextW * fitScaleX));
  const nextBuildH = Math.max(10, roundHalf(rawNextH * fitScaleY));

  const mapPtFt = (x, y) => {
    let nx = x, ny = y;
    if (action === 'cw') { nx = buildH - y; ny = x; }
    else if (action === 'ccw') { nx = y; ny = buildW - x; }
    else if (action === '180') { nx = buildW - x; ny = buildH - y; }
    else if (action === 'flipH') { nx = buildW - x; ny = y; }
    else if (action === 'flipV') { nx = x; ny = buildH - y; }
    return {
      x: Math.max(0, Math.min(nextBuildW, roundHalf(nx * fitScaleX))),
      y: Math.max(0, Math.min(nextBuildH, roundHalf(ny * fitScaleY))),
    };
  };

  const mapPct = (xPct, yPct) => {
    if (action === 'cw') return { xPct: Number((100 - yPct).toFixed(2)), yPct: Number(xPct.toFixed(2)) };
    if (action === 'ccw') return { xPct: Number(yPct.toFixed(2)), yPct: Number((100 - xPct).toFixed(2)) };
    if (action === '180') return { xPct: Number((100 - xPct).toFixed(2)), yPct: Number((100 - yPct).toFixed(2)) };
    if (action === 'flipH') return { xPct: Number((100 - xPct).toFixed(2)), yPct: Number(yPct.toFixed(2)) };
    if (action === 'flipV') return { xPct: Number(xPct.toFixed(2)), yPct: Number((100 - yPct).toFixed(2)) };
    return { xPct, yPct };
  };

  // Transform all rooms
  const roomPatches = {};
  rooms.forEach((rm) => {
    const srcPoly = ensureRoomPoly(rm, buildW, buildH);
    const nextPoly = normalizePolyOrientation(srcPoly.map((p) => mapPtFt(p.x, p.y)));
    const nb = getPolyBounds(nextPoly);
    const area = Math.round(getPolyArea(nextPoly));
    const lp = getPolyLabelPoint(nextPoly);
    roomPatches[rm.id] = {
      poly: nextPoly,
      customX: nb.x,
      customY: nb.y,
      customW: Math.max(2, nb.w),
      customH: Math.max(2, nb.h),
      length: Math.max(2, nb.w),
      breadth: Math.max(2, nb.h),
      area: Math.max(4, area),
      zone: zoneFromUnitPct((lp.x / Math.max(1, nextBuildW)) * 100, (lp.y / Math.max(1, nextBuildH)) * 100),
    };
  });

  // Transform RCC Columns
  const nextColumns = (columns || []).map((c) => {
    const p = mapPct(c.xPct ?? 0, c.yPct ?? 0);
    return { ...c, xPct: p.xPct, yPct: p.yPct };
  });

  // Transform Doors, Windows & Ventilators
  const nextOpenings = (openings || []).map((o) => {
    const p = mapPct(o.xPct ?? 50, o.yPct ?? 50);
    const curDir = typeof o.dir === 'number' ? o.dir : (o.orient === 'V' ? 1 : 0);
    let nextDir = curDir;
    if (action === 'cw') nextDir = (curDir + 1) % 4;
    else if (action === 'ccw') nextDir = (curDir + 3) % 4;
    else if (action === '180') nextDir = (curDir + 2) % 4;
    else if (action === 'flipH') nextDir = curDir === 1 ? 3 : curDir === 3 ? 1 : curDir;
    else if (action === 'flipV') nextDir = curDir === 0 ? 2 : curDir === 2 ? 0 : curDir;
    const nextOrient = is90 ? (o.orient === 'V' ? 'H' : 'V') : (o.orient || 'H');
    return { ...o, xPct: p.xPct, yPct: p.yPct, orient: nextOrient, dir: nextDir };
  });

  // Transform building-local wiring nodes (db, elecNode)
  const nextWiringNodes = { ...(wiringNodes || {}) };
  if (nextWiringNodes.db) {
    nextWiringNodes.db = mapPct(nextWiringNodes.db.xPct, nextWiringNodes.db.yPct);
  }
  if (nextWiringNodes.elecNode) {
    nextWiringNodes.elecNode = mapPct(nextWiringNodes.elecNode.xPct, nextWiringNodes.elecNode.yPct);
  }

  // Transform OHT building-local position
  const nextOht = ohtPos && typeof ohtPos.xPct === 'number' ? mapPct(ohtPos.xPct, ohtPos.yPct) : ohtPos;

  // Rotate Facing Direction (8-direction aware!)
  const ring = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const fIdx = ring.indexOf(facingDir);
  let nextFacingDir = facingDir;
  if (fIdx >= 0) {
    if (action === 'cw') nextFacingDir = ring[(fIdx + 2) % 8];
    else if (action === 'ccw') nextFacingDir = ring[(fIdx + 6) % 8];
    else if (action === '180') nextFacingDir = ring[(fIdx + 4) % 8];
    else if (action === 'flipH') {
      const fh = { N: 'N', S: 'S', E: 'W', W: 'E', NE: 'NW', NW: 'NE', SE: 'SW', SW: 'SE' };
      nextFacingDir = fh[facingDir] || facingDir;
    } else if (action === 'flipV') {
      const fv = { N: 'S', S: 'N', E: 'E', W: 'W', NE: 'SE', SE: 'NE', NW: 'SW', SW: 'NW' };
      nextFacingDir = fv[facingDir] || facingDir;
    }
  }

  return {
    nextBuildW,
    nextBuildH,
    nextFacingDir,
    roomPatches,
    nextColumns,
    nextOpenings,
    nextWiringNodes,
    nextOht,
  };
}

/**
 * TRUE ORTHOGONAL POLYGON ROOM MERGE:
 * Fuses 2 or more selected/adjacent rooms into ONE SINGLE UNIFIED ROOM (Rectangle, L-Shape, T-Shape, U-Shape, etc.)
 * Automatically bridges any narrow dividing wall strip (<= 1.35 ft) between them so they become ONE room
 * with ONE label, ONE continuous floor, and ZERO interior dividing wall!
 */
export function mergeRoomsIntoSingleRoom({ rooms, roomIds, buildW, buildH }) {
  if (!Array.isArray(roomIds) || roomIds.length < 2) return { error: 'Select at least 2 rooms to merge.' };
  const targetRooms = (rooms || []).filter((r) => roomIds.includes(r.id));
  if (targetRooms.length < 2) return { error: 'Select at least 2 valid rooms to merge.' };

  const clean3 = (v) => Number(Number(v).toFixed(3));
  const polys = targetRooms.map((r) => ensureRoomPoly(r, buildW, buildH));

  const xSet = new Set();
  const ySet = new Set();
  polys.forEach((poly) => {
    poly.forEach((p) => {
      xSet.add(clean3(Math.max(0, Math.min(buildW, p.x))));
      ySet.add(clean3(Math.max(0, Math.min(buildH, p.y))));
    });
  });

  const dedupe = (s) =>
    Array.from(s)
      .sort((a, b) => a - b)
      .filter((v, i, arr) => i === 0 || Math.abs(v - arr[i - 1]) > 0.02);

  const xs = dedupe(xSet);
  const ys = dedupe(ySet);
  const nx = xs.length - 1;
  const ny = ys.length - 1;
  if (nx <= 0 || ny <= 0) return { error: 'Could not form a valid merged polygon.' };

  // Mark cells covered by ANY of the selected rooms
  const grid = Array.from({ length: nx }, () => new Array(ny).fill(false));
  for (let i = 0; i < nx; i++) {
    const mx = (xs[i] + xs[i + 1]) / 2;
    for (let j = 0; j < ny; j++) {
      const my = (ys[j] + ys[j + 1]) / 2;
      for (const poly of polys) {
        if (pointInPoly(mx, my, poly)) {
          grid[i][j] = true;
          break;
        }
      }
    }
  }

  // Bridge narrow shared-wall strips (<= 1.35 ft) sandwiched directly between two selected rooms
  const bridgePass = () => {
    let changed = false;
    for (let i = 0; i < nx; i++) {
      const cw = xs[i + 1] - xs[i];
      for (let j = 0; j < ny; j++) {
        if (grid[i][j]) continue;
        const ch = ys[j + 1] - ys[j];
        const bridgeH = cw <= 1.35 && i > 0 && i < nx - 1 && grid[i - 1][j] && grid[i + 1][j];
        const bridgeV = ch <= 1.35 && j > 0 && j < ny - 1 && grid[i][j - 1] && grid[i][j + 1];
        const bridgeCorner =
          cw <= 1.35 &&
          ch <= 1.35 &&
          ((i > 0 && grid[i - 1][j]) || (i < nx - 1 && grid[i + 1][j])) &&
          ((j > 0 && grid[i][j - 1]) || (j < ny - 1 && grid[i][j + 1]));
        if (bridgeH || bridgeV || bridgeCorner) {
          grid[i][j] = true;
          changed = true;
        }
      }
    }
    return changed;
  };
  for (let pass = 0; pass < 3; pass++) {
    if (!bridgePass()) break;
  }

  const hasFn = (i, j) => i >= 0 && i < nx && j >= 0 && j < ny && grid[i][j];
  const mergedPoly = cellsToPolygon(hasFn, xs, ys);
  if (!mergedPoly || mergedPoly.length < 4) {
    return {
      error: 'Selected rooms must touch or share a wall (within 1.3 ft) to merge into a single room.',
    };
  }

  const area = Math.round(getPolyArea(mergedPoly));
  const bounds = getPolyBounds(mergedPoly);
  const keepRoom = targetRooms[0];
  const removedIds = targetRooms.slice(1).map((r) => r.id);

  return {
    keepId: keepRoom.id,
    removedIds,
    mergedPoly,
    bounds,
    area,
    mergedRoomPatch: {
      poly: mergedPoly,
      customX: clean3(bounds.x),
      customY: clean3(bounds.y),
      customW: clean3(bounds.w),
      customH: clean3(bounds.h),
      length: clean3(bounds.w),
      breadth: clean3(bounds.h),
      area,
    },
  };
}

/**
 * STRAIGHT WALL ALIGNMENT ENGINE:
 * Aligns selected rooms (or ALL rooms on the floor) cleanly onto straight continuous wall axes.
 * Supports: 'align-left' | 'align-right' | 'align-top' | 'align-bottom' | 'match-width' | 'match-height' | 'straighten-all'
 */
export function alignRoomsToStraightGrid({
  rooms,
  roomIds = null,
  action = 'straighten-all',
  buildW,
  buildH,
  innerBounds = null,
}) {
  const list = Array.isArray(rooms) ? rooms : [];
  if (list.length === 0) return {};

  const minX = innerBounds?.innerMinX ?? 0;
  const maxX = innerBounds?.innerMaxX ?? buildW;
  const minY = innerBounds?.innerMinY ?? 0;
  const maxY = innerBounds?.innerMaxY ?? buildH;
  const clean3 = (v) => Number(Number(v).toFixed(3));

  const targetList = Array.isArray(roomIds) && roomIds.length > 0
    ? list.filter((r) => roomIds.includes(r.id))
    : list;
  if (targetList.length === 0) return {};

  const items = targetList.map((r) => {
    const poly = ensureRoomPoly(r, buildW, buildH);
    const b = getPolyBounds(poly);
    return { room: r, poly, x: b.x, y: b.y, w: b.w, h: b.h, isRect: isRectPoly(poly) };
  });

  const shiftItem = (it, newX, newY, newW = it.w, newH = it.h) => {
    const cx = clean3(Math.max(minX, Math.min(Math.max(minX, maxX - newW), newX)));
    const cy = clean3(Math.max(minY, Math.min(Math.max(minY, maxY - newH), newY)));
    const cw = clean3(Math.max(2, Math.min(maxX - cx, newW)));
    const ch = clean3(Math.max(2, Math.min(maxY - cy, newH)));
    let nextPoly;
    if (it.isRect) {
      nextPoly = rectToPoly(cx, cy, cw, ch);
    } else {
      const sx = cw / Math.max(0.5, it.w);
      const sy = ch / Math.max(0.5, it.h);
      nextPoly = it.poly.map((pt) => ({
        x: clean3(Math.max(minX, Math.min(maxX, cx + (pt.x - it.x) * sx))),
        y: clean3(Math.max(minY, Math.min(maxY, cy + (pt.y - it.y) * sy))),
      }));
    }
    return {
      poly: nextPoly,
      customX: cx,
      customY: cy,
      customW: cw,
      customH: ch,
      length: cw,
      breadth: ch,
      area: Math.round(getPolyArea(nextPoly)),
    };
  };

  const patch = {};

  if (action === 'align-left') {
    const refX = Math.min(...items.map((it) => it.x));
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, refX, it.y); });
    return patch;
  }
  if (action === 'align-right') {
    const refR = Math.max(...items.map((it) => it.x + it.w));
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, refR - it.w, it.y); });
    return patch;
  }
  if (action === 'align-top') {
    const refY = Math.min(...items.map((it) => it.y));
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, it.x, refY); });
    return patch;
  }
  if (action === 'align-bottom') {
    const refB = Math.max(...items.map((it) => it.y + it.h));
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, it.x, refB - it.h); });
    return patch;
  }
  if (action === 'match-width') {
    const refW = items[0].w;
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, it.x, it.y, refW, it.h); });
    return patch;
  }
  if (action === 'match-height') {
    const refH = items[0].h;
    items.forEach((it) => { patch[it.room.id] = shiftItem(it, it.x, it.y, it.w, refH); });
    return patch;
  }

  // 'straighten-all': cluster near-aligned X & Y edges (within 1.5 ft) onto clean continuous straight axes!
  const clusterSnap = (vals, minBound, maxBound, tol = 1.5) => {
    const sorted = [...vals].sort((a, b) => a - b);
    const clusters = [];
    sorted.forEach((v) => {
      const last = clusters[clusters.length - 1];
      if (last && v - last[last.length - 1] <= tol) last.push(v);
      else clusters.push([v]);
    });
    const targets = clusters.map((c) => {
      const avg = c.reduce((s, v) => s + v, 0) / c.length;
      if (Math.abs(avg - minBound) <= tol) return minBound;
      if (Math.abs(avg - maxBound) <= tol) return maxBound;
      return Math.round(avg * 2) / 2;
    });
    return (val) => {
      let best = val;
      let bestD = tol + 0.01;
      for (const t of targets) {
        const d = Math.abs(val - t);
        if (d < bestD) { bestD = d; best = t; }
      }
      return best;
    };
  };

  const allXs = [];
  const allYs = [];
  items.forEach((it) => {
    allXs.push(it.x, it.x + it.w);
    allYs.push(it.y, it.y + it.h);
  });
  const snapX = clusterSnap(allXs, minX, maxX, 1.5);
  const snapY = clusterSnap(allYs, minY, maxY, 1.5);

  items.forEach((it) => {
    const nx1 = snapX(it.x);
    const nx2 = snapX(it.x + it.w);
    const ny1 = snapY(it.y);
    const ny2 = snapY(it.y + it.h);
    const nw = Math.max(2.5, nx2 - nx1);
    const nh = Math.max(2.5, ny2 - ny1);
    patch[it.room.id] = shiftItem(it, nx1, ny1, nw, nh);
  });

  return patch;
}
