import React, { useRef, useState, useCallback, useEffect, useMemo, Suspense } from 'react';
import { createPortal } from 'react-dom';
import {
  Download, Compass, CheckCircle2, AlertTriangle, Zap, LayoutGrid,
  DoorOpen, Square, RotateCw, RotateCcw, Trash2, Wind, Undo2, Redo2, Plus,
  Car, Bike, Droplets, Tag, Home, Bath, Layers, Upload, Image as ImageIcon,
  Printer, Copy, GitCompare, ZoomIn, ZoomOut, Maximize2, Minimize2,
  Sliders, Sofa, Wrench, Ruler, Columns3, Move, CheckSquare, FlipHorizontal2, FlipVertical2,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Lock, Unlock, Scissors,
  ClipboardPaste, Pencil, Minus, MoveUpRight, Circle, Triangle, Diamond, Star, Type, Shapes, MousePointer2, CornerDownRight, ArrowLeftRight,
  Eraser, Highlighter, Cloud, MessageSquare, Pentagon, Hexagon, Octagon, Lightbulb, Fan, Plug, Tv, Camera, Wifi, Bell, Flame, Utensils, ArrowUpDown, Spline, Grid2X2, XSquare, CornerUpLeft, TrendingUp
} from 'lucide-react';
import {
  PAINT_DRAW_TOOLS,
  PAINT_STAMP_SYMBOLS,
  PAINT_STROKE_COLORS,
  PAINT_FILL_COLORS,
  PAINT_STROKE_WIDTHS,
  isLineLikeShape,
  isFreehandShape,
  getPaintShapeBoundsPct,
  shiftPaintShapePct,
  snapLineAngle,
} from '../utils/vastuPaintShapes';
import VastuPaintShapesLayer from './VastuPaintShapesLayer';
import { MAHAVASTU_16_ZONES, FLOOR_PRESETS } from '../utils/vastuManaiyadiEngine';
import { useAuth } from '../context/AuthContext';
import { buildPrintLetterheadHtml } from './LetterheadBrandingModal';
import {
  roundHalf,
  rectToPoly,
  ensureRoomPoly,
  getPolyBounds,
  getPolyArea,
  isRectPoly,
  getPolyEdges,
  getPolyLabelPoint,
  formatFtDim,
  dragRoomEdgePolygon,
  splitRoomEdgePolygon,
  getRoomSubEdges,
  sculptRoomWithRect,
  createCornerNotchPolygon,
  generateSmartDefaultColumns,
  rotatePointAround,
  transformRoomPoly,
  getRoomsGroupBounds,
  transformGroupRooms,
  transformWholePlanGeometry,
  mergeRoomsIntoSingleRoom,
  alignRoomsToStraightGrid,
} from '../utils/vastuPolygonEngine';
import { generateElectricalMep, generatePlumbingMep } from '../utils/vastuMepEngine';
import {
  DEFAULT_WALL_SPECS,
  GATE_TYPES,
  GATE_LIGHT_TYPES,
  GATE_LIGHT_PLACEMENTS,
  GATE_LIGHT_COLORS,
  normalizeWallSpecs,
  createCompoundGate,
  evaluateCompoundGateVastu,
  getCompoundGateLights,
  getRoomFourSideWallsIn,
  detectSharedRoomWalls,
  getEdgeWallThicknessIn,
  getRoomClearCarpetDims,
  getSharedWallPairKey,
  formatFeetInches,
  computeOuterWallDesignDims,
  computeCompoundWallSummary,
  computeWallChainAudit,
  computeWallSpacedRoomsPatch,
  computeBuildWallBreakdown,
} from '../utils/vastuWallEngine';
import { lazyWithRetry } from '../utils/lazyWithRetry';
const Vastu3DViewer = lazyWithRetry(() => import('./Vastu3DViewer'));

const ROOM_COLOR_SWATCHES = [
  // Warm & Vastu Fire / Earth Tones
  { color: '#FFFFFF', border: '#64748B', name: 'Pure White' },
  { color: '#FFFBEB', border: '#B45309', name: 'Ivory Cream' },
  { color: '#FEF9C3', border: '#CA8A04', name: 'Lemon Yellow' },
  { color: '#FEF3C7', border: '#D97706', name: 'Amber Gold' },
  { color: '#FFEDD5', border: '#EA580C', name: 'Saffron Peach' },
  { color: '#FED7AA', border: '#C2410C', name: 'Warm Apricot' },
  { color: '#FEE2E2', border: '#DC2626', name: 'Coral Red' },
  { color: '#FFE4E6', border: '#E11D48', name: 'Rose Blush' },
  { color: '#FCE7F3', border: '#DB2777', name: 'Pink' },
  { color: '#FAE8FF', border: '#C026D3', name: 'Fuchsia' },
  // Cool & Vastu Water / Air / Space Tones
  { color: '#F3E8FF', border: '#9333EA', name: 'Purple' },
  { color: '#EDE9FE', border: '#7C3AED', name: 'Lavender Violet' },
  { color: '#E0E7FF', border: '#4F46E5', name: 'Indigo' },
  { color: '#DBEAFE', border: '#2563EB', name: 'Royal Sky' },
  { color: '#E0F2FE', border: '#0284C7', name: 'Light Blue' },
  { color: '#CFFAFE', border: '#0891B2', name: 'Cyan Aqua' },
  { color: '#CCFBF1', border: '#0D9488', name: 'Teal Mint' },
  { color: '#D1FAE5', border: '#059669', name: 'Emerald' },
  { color: '#DCFCE7', border: '#16A34A', name: 'Fresh Green' },
  { color: '#ECFCCB', border: '#65A30D', name: 'Lime Olive' },
  // Earthy, Wood & Neutral Architectural Tones
  { color: '#F5F5DC', border: '#854D0E', name: 'Sand Beige' },
  { color: '#F3E5D8', border: '#92400E', name: 'Terracotta Wood' },
  { color: '#F1F5F9', border: '#475569', name: 'Cool Slate' },
  { color: '#E2E8F0', border: '#1E293B', name: 'Charcoal Gray' },
];

function darkenHexColor(hex, factor = 0.58) {
  const clean = String(hex || '#FEF3C7').replace('#', '');
  if (clean.length !== 6) return '#475569';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function zoneFromCenterPct(cxPct, cyPct) {
  const col = cxPct < 33.3 ? 0 : cxPct > 66.6 ? 2 : 1;
  const row = cyPct < 33.3 ? 0 : cyPct > 66.6 ? 2 : 1;
  const grid = [
    ['NW', 'N', 'NE'],
    ['W',  'C', 'E'],
    ['SW', 'S', 'SE'],
  ];
  return grid[row][col];
}

function cardinalSideFromPct(cxPct, cyPct) {
  const dN = cyPct;
  const dS = 100 - cyPct;
  const dW = cxPct;
  const dE = 100 - cxPct;
  const min = Math.min(dN, dS, dW, dE);
  if (min === dN) return 'N';
  if (min === dS) return 'S';
  if (min === dW) return 'W';
  return 'E';
}

function calcOverlapArea(a, b) {
  const xOverlap = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const yOverlap = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return xOverlap * yOverlap;
}

function isVastuEvenCountGood(n) {
  return n > 0 && n % 2 === 0 && n !== 10 && n !== 18 && n !== 20;
}

/**
 * Complete Interactive True-Scale Vastu CAD Studio
 * - Add/Rename/Delete Rooms, Bathrooms & Custom Spaces + 4-wall independent resize + drag/swap
 * - 4-Side Adjustable Portico, Parking & External Stairs with live Direction & Header sync
 * - Full Tool Palette: Rooms, Baths, 4-Way Doors, Windows, Ventilators, Sub-Wiring, Sub-Plumbing (Water & Drain), Cars, Bikes & Custom Labels
 * - Draggable Borewell (BORE), Underground Sump (SUMP), Septic Tank & OHT
 * - Undo/Redo history & SVG Export
 */
export default function VastuFloorPlanDrawing({
  plan,
  facingDir = 'E',
  isTa = false,
  clientName = '',
  onUpdatePlotSize,
  onUpdateBuildSize,
  onUpdateRooms,
  onAddCustomRoom,
  onDuplicateRoom,
  onDuplicateRooms,
  onPasteRooms,
  onDeleteRoom,
  onDeleteRooms,
  onMergeRooms,
  onUpdateSetbacks,
  onTransformWholePlan,
  onApplyQuickTemplate,
  onResetRoomLayout,
  onUpdateUtilityDir,
  cadExtras = {},
  onUpdateCadExtras,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onBeforeCommit,
  porticoSide = 'E',
  parkingSide = 'SE',
  extStairSide = 'S',
  extStairSize = { length: 10, breadth: 4 },
  onUpdateSiteBox,
  buildingStatus = 'new',
  propertyTypeLabel = '',
  compassDeg = 0,
  floors = [],
  activeFloorId = 'ground',
  onSelectFloor,
  onAddFloor,
  onDuplicateFloor,
  onDeleteFloor,
  hasBeforeSnapshot = false,
  onSaveBeforeSnapshot,
  onClearBeforeSnapshot,
  viewMode = 'proposed',
  onToggleViewMode,
  activeFloorLabel = 'Ground Floor',
  activeFloorPreset = 'ground',
  floorHeight = 10.5,
  onUpdateFloorHeight,
  wallSpecs = DEFAULT_WALL_SPECS,
  onUpdateWallSpecs,
  balconies = { north: 0, south: 0, east: 0, west: 0 },
  onUpdateBalcony,
  belowFloorPlan = null,
  compactPrintOnly = false,
}) {
  const { user } = useAuth();
  const svgRef = useRef(null);
  const traceFileRef = useRef(null);
  const moveHandlerRef = useRef(null);
  const endHandlerRef = useRef(null);
  const [showWiring, setShowWiring] = useState(true);
  const [viewDim, setViewDim] = useState('2d'); // '2d' | '3d'
  const [sheetMode, setSheetMode] = useState('all'); // 'all' | 'civil' | 'electrical' | 'plumbing'
  const [layers, setLayers] = useState({
    masonryWalls: true,
    wallDims: true,
    columns: true,
    dimensions: true,
    doorsWin: true,
    furniture: true,
    electrical: true,
    plumbing: true,
    shapes: true,
  });
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePts, setMeasurePts] = useState([]); // [{x,y}, {x,y}] in SVG coords
  const [show16ZoneOverlay, setShow16ZoneOverlay] = useState(false);
  const [toolTab, setToolTab] = useState('build'); // 'build' | 'walls' | 'draw' | 'furniture' | 'mep'
  // Paint-Style Drawing Tools & Clipboard (Copy / Cut / Paste across all CAD items & floors!)
  const [paintTool, setPaintTool] = useState(null); // null | 'line'|'dashed'|'arrow'|'double_arrow'|'elbow_arrow'|'rect'|'round_rect'|'ellipse'|'triangle'|'diamond'|'star'|'freehand'|'textbox'
  const [paintStyle, setPaintStyle] = useState({
    stroke: '#B91C1C',
    fill: 'none',
    fillOpacity: 0.25,
    strokeWidth: 2.2,
    lineStyle: 'solid',
    fontSize: 9,
  });
  const [draftShape, setDraftShape] = useState(null);
  const [clipboard, setClipboard] = useState(null);
  const [clipboardMsg, setClipboardMsg] = useState('');
  const clipTimerRef = useRef(null);
  const flashClipboardMsg = useCallback((msg) => {
    setClipboardMsg(msg);
    if (clipTimerRef.current) clearTimeout(clipTimerRef.current);
    clipTimerRef.current = setTimeout(() => setClipboardMsg(''), 2400);
  }, []);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [traceOpacity, setTraceOpacity] = useState(0.42);
  const [newFloorPreset, setNewFloorPreset] = useState('upper');
  const [showGhostBelow, setShowGhostBelow] = useState(true);
  // Unified Multi-Selection: array of { kind: 'room'|'column'|'opening'|'sitebox'|'prop'|'subline', id: string }
  const [selectedItems, setSelectedItems] = useState([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [wholePlanMode, setWholePlanMode] = useState(false);
  const [wallDragMode, setWallDragMode] = useState('carve'); // 'carve' | 'independent' | 'linked'
  const [allowRoomSwap, setAllowRoomSwap] = useState(false); // OFF by default so dragging a room never swaps neighbors unexpectedly!
  const [shapeSculptTool, setShapeSculptTool] = useState(null); // null | 'add' | 'subtract' (drag any rect to form L/T/U/Any shape!)
  const [sculptRect, setSculptRect] = useState(null); // { x1, y1, x2, y2 } in building-local ft
  const [marqueeBox, setMarqueeBox] = useState(null); // { x, y, w, h } in SVG coords
  const [hoverId, setHoverId] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [snapGuides, setSnapGuides] = useState({ v: [], h: [] });
  const [swapTargetId, setSwapTargetId] = useState(null);
  const keyActionRef = useRef({});

  const selection = selectedItems.length === 1 ? selectedItems[0] : null;
  const isMultiSelected = selectedItems.length > 1;
  const setSelection = useCallback((itemOrNull) => {
    setSelectedItems(itemOrNull ? [itemOrNull] : []);
  }, []);

  useEffect(() => {
    const onKey = (ev) => {
      const tag = (ev.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'a' || ev.key === 'A')) {
        if (keyActionRef.current.selectAll) {
          ev.preventDefault();
          keyActionRef.current.selectAll();
        }
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'c' || ev.key === 'C')) {
        if (keyActionRef.current.copy) {
          ev.preventDefault();
          keyActionRef.current.copy();
        }
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'x' || ev.key === 'X')) {
        if (keyActionRef.current.cut) {
          ev.preventDefault();
          keyActionRef.current.cut();
        }
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'v' || ev.key === 'V')) {
        if (keyActionRef.current.paste) {
          ev.preventDefault();
          keyActionRef.current.paste();
        }
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'd' || ev.key === 'D')) {
        if (keyActionRef.current.dup) {
          ev.preventDefault();
          keyActionRef.current.dup();
        }
        return;
      }
      if (ev.key === 'Escape') {
        if (paintTool) setPaintTool(null);
        else if (shapeSculptTool) setShapeSculptTool(null);
        else if (selectedItems.length > 0) setSelectedItems([]);
        else if (wholePlanMode) setWholePlanMode(false);
        else if (multiSelectMode) setMultiSelectMode(false);
        else if (isFullscreen) setIsFullscreen(false);
      } else if ((ev.key === 'r' || ev.key === 'R') && !ev.ctrlKey && !ev.metaKey) {
        keyActionRef.current.rotate?.();
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (selectedItems.length > 0) {
          ev.preventDefault();
          keyActionRef.current.del?.();
        }
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(ev.key)) {
        if (selectedItems.length > 0 || wholePlanMode) {
          ev.preventDefault();
          const step = ev.shiftKey ? 2 : 0.5;
          const dx = ev.key === 'ArrowLeft' ? -step : ev.key === 'ArrowRight' ? step : 0;
          const dy = ev.key === 'ArrowUp' ? -step : ev.key === 'ArrowDown' ? step : 0;
          keyActionRef.current.nudge?.(dx, dy);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedItems, wholePlanMode, multiSelectMode, isFullscreen, paintTool, shapeSculptTool]);

  useEffect(() => {
    if (!dragState) return undefined;
    const onMove = (ev) => moveHandlerRef.current?.(ev);
    const onUp = (ev) => endHandlerRef.current?.(ev);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [Boolean(dragState)]);

  const clientToSvg = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const res = pt.matrixTransform(ctm.inverse());
    return { x: res.x, y: res.y };
  }, []);

  if (!plan) return null;

  const { plotW, plotH, plotSides, plotShape, buildW, buildH, buildArea, setbacks, layoutBoxes, entrance, stairLocation, portico, parking } = plan;
  const nFt = plotSides?.north ?? plotW;
  const sFt = plotSides?.south ?? plotW;
  const eFt = plotSides?.east ?? plotH;
  const wFt = plotSides?.west ?? plotH;

  const maxCanvasW = 540;
  const maxCanvasH = 440;
  const pxPerFt = Math.min(maxCanvasW / Math.max(plotW, 10), maxCanvasH / Math.max(plotH, 10));
  const plotRectW = Math.max(160, plotW * pxPerFt);
  const plotRectH = Math.max(150, plotH * pxPerFt);

  const padL = 60;
  const padR = 100;
  const padT = 84;
  const padB = 68;
  const svgW = Math.max(640, Math.round(plotRectW + padL + padR));
  const svgH = Math.max(380, Math.round(plotRectH + padT + padB));

  const plotX = Math.round((svgW - plotRectW - (padR - padL)) / 2);
  const plotY = padT;

  const polyTL = { x: plotX, y: plotY };
  const polyTR = { x: plotX + nFt * pxPerFt, y: plotY };
  const polyBL = { x: plotX, y: plotY + wFt * pxPerFt };
  const polyBR = { x: plotX + sFt * pxPerFt, y: plotY + eFt * pxPerFt };
  const plotPolygonPoints = `${polyTL.x},${polyTL.y} ${polyTR.x},${polyTR.y} ${polyBR.x},${polyBR.y} ${polyBL.x},${polyBL.y}`;

  const bRectW = Math.max(110, buildW * pxPerFt);
  const bRectH = Math.max(100, buildH * pxPerFt);
  const wallDims = computeOuterWallDesignDims(buildW, buildH, wallSpecs);
  const wallWPx = wallDims.outerWIn > 0 ? Math.max(2.4, wallDims.outerWFt * pxPerFt) : 0;
  const wallEPx = wallDims.outerEIn > 0 ? Math.max(2.4, wallDims.outerEFt * pxPerFt) : 0;
  const wallNPx = wallDims.outerNIn > 0 ? Math.max(2.4, wallDims.outerNFt * pxPerFt) : 0;
  const wallSPx = wallDims.outerSIn > 0 ? Math.max(2.4, wallDims.outerSFt * pxPerFt) : 0;
  const bX = Math.max(plotX + 2, Math.min(plotX + plotRectW - bRectW - 2, plotX + setbacks.west * pxPerFt));
  const bY = Math.max(plotY + 2, Math.min(plotY + plotRectH - bRectH - 2, plotY + setbacks.north * pxPerFt));
  const bCx = bX + bRectW / 2;
  const bCy = bY + bRectH / 2;
  const planRotation = ((Number(cadExtras?.planRotation) || 0) % 360 + 360) % 360;
  const toBuildLocalSvg = (pt) => (planRotation ? rotatePointAround(pt, bCx, bCy, -planRotation) : pt);

  // Resolve interior rooms (supports arbitrary orthogonal polygons: Rect, L-Shape, T-Shape, U-Shape, Stepped!)
  const resolvedRooms = layoutBoxes.map((rm) => {
    const poly = ensureRoomPoly(rm, buildW, buildH);
    const bounds = getPolyBounds(poly);
    const isPolyShape = !isRectPoly(poly);
    const isCustom =
      isPolyShape ||
      (typeof rm.customX === 'number' &&
        typeof rm.customY === 'number' &&
        typeof rm.customW === 'number' &&
        typeof rm.customH === 'number');

    const xFtR = bounds.x;
    const yFtR = bounds.y;
    const wFtR = Math.max(2, bounds.w);
    const hFtR = Math.max(2, bounds.h);
    const exactArea = Math.round(getPolyArea(poly));
    const labelPt = getPolyLabelPoint(poly);
    const edges = getPolyEdges(poly);

    const rx = bX + xFtR * pxPerFt;
    const ry = bY + yFtR * pxPerFt;
    const rw = Math.max(20, wFtR * pxPerFt);
    const rh = Math.max(18, hFtR * pxPerFt);
    const polySvgPoints = poly.map((pt) => `${(bX + pt.x * pxPerFt).toFixed(1)},${(bY + pt.y * pxPerFt).toFixed(1)}`).join(' ');

    const cxPct = (labelPt.x / Math.max(1, buildW)) * 100;
    const cyPct = (labelPt.y / Math.max(1, buildH)) * 100;
    const liveZone = isCustom ? zoneFromCenterPct(cxPct, cyPct) : rm.zone;

    return {
      ...rm,
      poly,
      edges,
      isPolyShape,
      isCustom,
      xFt: xFtR,
      yFt: yFtR,
      wFt: wFtR,
      hFt: hFtR,
      length: wFtR,
      breadth: hFtR,
      area: exactArea,
      labelX: bX + labelPt.x * pxPerFt,
      labelY: bY + labelPt.y * pxPerFt,
      labelBoxW: labelPt.boxW * pxPerFt,
      labelBoxH: labelPt.boxH * pxPerFt,
      rx,
      ry,
      rw,
      rh,
      polySvgPoints,
      liveZone,
    };
  });

  // Auto-split each room's walls wherever neighbor rooms meet it (enables instant 1-drag L-shape / T-shape extension into empty space!)
  resolvedRooms.forEach((rm) => {
    const otherPolys = resolvedRooms.filter((o) => o.id !== rm.id).map((o) => o.poly);
    rm.subEdges = getRoomSubEdges(rm.poly, otherPolys);
  });

  // Editable RCC Structural Columns (Movable, Selectable, Resizable & Deletable!)
  const activeColumns = Array.isArray(cadExtras?.columns)
    ? cadExtras.columns
    : generateSmartDefaultColumns(buildW, buildH, resolvedRooms);
  const lockedRoomIds = Array.isArray(cadExtras?.lockedRooms) ? cadExtras.lockedRooms : [];
  const isRoomLocked = (id) => lockedRoomIds.includes(id);
  const toggleLockRoom = (id) => {
    onBeforeCommit?.();
    patchExtras((prev) => {
      const cur = Array.isArray(prev.lockedRooms) ? prev.lockedRooms : [];
      return { ...prev, lockedRooms: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
    });
  };

  const isItemSelected = (kind, id) => selectedItems.some((s) => s.kind === kind && s.id === id);
  const selectedRoomIds = selectedItems.filter((s) => s.kind === 'room').map((s) => s.id);
  const selectedColumnIds = selectedItems.filter((s) => s.kind === 'column').map((s) => s.id);
  const selectedOpeningIds = selectedItems.filter((s) => s.kind === 'opening').map((s) => s.id);
  const selectedPropIds = selectedItems.filter((s) => s.kind === 'prop').map((s) => s.id);
  const selectedSubLineIds = selectedItems.filter((s) => s.kind === 'subline').map((s) => s.id);
  const selectedShapeIds = selectedItems.filter((s) => s.kind === 'shape').map((s) => s.id);
  const selectedSiteBoxIds = selectedItems.filter((s) => s.kind === 'sitebox').map((s) => s.id);
  const selectedUtilityIds = selectedItems.filter((s) => s.kind === 'utility').map((s) => s.id);

  const selectedRoomId = selection?.kind === 'room' ? selection.id : null;
  const selectedOpeningId = selection?.kind === 'opening' ? selection.id : null;
  const selectedSiteBoxKey = selection?.kind === 'sitebox' ? selection.id : null;
  const selectedUtilityKey = selection?.kind === 'utility' ? selection.id : null;
  const selectedPropId = selection?.kind === 'prop' ? selection.id : null;
  const selectedSubLineId = selection?.kind === 'subline' ? selection.id : null;
  const selectedShapeId = selection?.kind === 'shape' ? selection.id : null;
  const selectedColumnId = selection?.kind === 'column' ? selection.id : null;
  const selectedCompoundGateId = selection?.kind === 'compound_gate' ? selection.id : null;
  const normalizedWallSpecs = normalizeWallSpecs(wallSpecs);
  const compoundGates = normalizedWallSpecs.compoundGates || [];
  const selectedCompoundGateObj = selectedCompoundGateId
    ? compoundGates.find((g) => g.id === selectedCompoundGateId) || null
    : null;

  const getCompoundSideLen = (sKey) => {
    const s = String(sKey || 'E').toUpperCase();
    if (s === 'N') return nFt;
    if (s === 'S') return sFt;
    if (s === 'W') return wFt;
    return eFt;
  };

  const addCompoundGate = (overrides = {}) => {
    if (!onUpdateWallSpecs) return null;
    onBeforeCommit?.();
    const targetSide = overrides.side || side || 'E';
    const nextGate = createCompoundGate(targetSide, nFt, sFt, eFt, wFt, overrides);
    onUpdateWallSpecs((prev) => {
      const base = normalizeWallSpecs(prev);
      const nextGates = [...(base.compoundGates || []), nextGate];
      return {
        ...base,
        compoundGates: nextGates,
        compoundGateWidthFt: nextGates.reduce((sum, g) => sum + (Number(g.widthFt) || 0), 0),
      };
    });
    setSelection({ kind: 'compound_gate', id: nextGate.id });
    return nextGate.id;
  };

  const updateCompoundGate = (gateId, patch, commitHistory = false) => {
    if (!onUpdateWallSpecs) return;
    if (commitHistory) onBeforeCommit?.();
    onUpdateWallSpecs((prev) => {
      const base = normalizeWallSpecs(prev);
      const nextGates = (base.compoundGates || []).map((g) => {
        if (g.id !== gateId) return g;
        const merged = { ...g, ...patch };
        const sLen = getCompoundSideLen(merged.side);
        const w = Math.max(2.5, Math.min(Math.max(2.5, sLen - 1), Number(merged.widthFt) || 10));
        const off = Math.max(0.5, Math.min(Math.max(0.5, sLen - w - 0.5), Number(merged.offsetFt) || 1));
        return { ...merged, widthFt: w, offsetFt: Number(off.toFixed(1)) };
      });
      return {
        ...base,
        compoundGates: nextGates,
        compoundGateWidthFt: nextGates.length > 0
          ? nextGates.reduce((sum, g) => sum + (Number(g.widthFt) || 0), 0)
          : base.compoundGateWidthFt,
      };
    });
  };

  const deleteCompoundGate = (gateId) => {
    if (!onUpdateWallSpecs) return;
    onBeforeCommit?.();
    onUpdateWallSpecs((prev) => {
      const base = normalizeWallSpecs(prev);
      const nextGates = (base.compoundGates || []).filter((g) => g.id !== gateId);
      return {
        ...base,
        compoundGates: nextGates,
        compoundGateWidthFt: nextGates.length > 0
          ? nextGates.reduce((sum, g) => sum + (Number(g.widthFt) || 0), 0)
          : 10,
      };
    });
    if (selection?.kind === 'compound_gate' && selection.id === gateId) setSelection(null);
  };

  const duplicateCompoundGate = (gate) => {
    if (!gate) return;
    const sLen = getCompoundSideLen(gate.side);
    const nextOff = Math.min(Math.max(0.5, sLen - gate.widthFt - 0.5), (Number(gate.offsetFt) || 2) + gate.widthFt + 2);
    addCompoundGate({
      ...gate,
      id: undefined,
      label: `${gate.label || 'Gate'} 2`,
      offsetFt: Number(nextOff.toFixed(1)),
    });
  };

  const selectedRoomObjs = resolvedRooms.filter((r) => selectedRoomIds.includes(r.id));
  const multiGroupBounds = isMultiSelected && selectedRoomObjs.length > 0
    ? getRoomsGroupBounds(selectedRoomObjs)
    : null;

  const orderedRooms = [...resolvedRooms].sort((a, b) => {
    const aHot = dragState?.roomId === a.id || isItemSelected('room', a.id);
    const bHot = dragState?.roomId === b.id || isItemSelected('room', b.id);
    if (aHot && !bHot) return 1;
    if (!aHot && bHot) return -1;
    return 0;
  });

  // External & Roof Utility Positions
  const dirToPlotPct = (dir) => {
    switch (dir) {
      case 'NE': return { xPct: 92, yPct: 8 };
      case 'N':  return { xPct: 50, yPct: 8 };
      case 'NW': return { xPct: 8,  yPct: 8 };
      case 'E':  return { xPct: 92, yPct: 50 };
      case 'W':  return { xPct: 8,  yPct: 50 };
      case 'SE': return { xPct: 92, yPct: 92 };
      case 'S':  return { xPct: 50, yPct: 92 };
      case 'SW': return { xPct: 8,  yPct: 92 };
      default:   return { xPct: 50, yPct: 50 };
    }
  };

  const boreDir = plan.utilities?.borewell || 'NE';
  const septicDir = plan.utilities?.septic || 'NW';
  const ohtDir = plan.utilities?.oht || 'SW';
  const hasBorewell = !cadExtras?.utilitiesHidden?.borewell;
  const hasSump = !cadExtras?.utilitiesHidden?.sump;
  const hasSeptic = !cadExtras?.utilitiesHidden?.septic;
  const hasOht = !cadExtras?.utilitiesHidden?.oht;
  const hasDb = !cadExtras?.utilitiesHidden?.db;
  const hasWaterNode = !cadExtras?.utilitiesHidden?.waterNode;
  const hasDrainNode = !cadExtras?.utilitiesHidden?.drainNode;
  const hasPortico = Boolean(portico) && !cadExtras?.utilitiesHidden?.portico;
  const hasParking = Boolean(parking) && !cadExtras?.utilitiesHidden?.parking;
  const hasExtStair = stairLocation === 'outside' && !cadExtras?.utilitiesHidden?.extStair;
  const setUtilityVisible = (utilKey, visible) => {
    onBeforeCommit?.();
    patchExtras((prev) => ({
      ...prev,
      utilitiesHidden: { ...(prev.utilitiesHidden || {}), [utilKey]: !visible },
    }));
    if (utilKey === 'portico' || utilKey === 'parking') {
      onUpdateSiteBox?.(utilKey, { visible });
    }
    if (!visible) {
      setSelectedItems((prev) => prev.filter((s) => !(
        (s.kind === 'utility' && s.id === utilKey) ||
        (s.kind === 'sitebox' && s.id === utilKey)
      )));
      setHoverId((cur) => (cur === `util-${utilKey}` || cur === `sb-${utilKey}` ? null : cur));
    }
  };

  const borePct = cadExtras?.utilitiesPos?.borewell || dirToPlotPct(boreDir);
  const sumpPct = cadExtras?.utilitiesPos?.sump || { xPct: 76, yPct: 6 };
  const sumpDir = zoneFromCenterPct(sumpPct.xPct, sumpPct.yPct);
  const septicPct = cadExtras?.utilitiesPos?.septic || dirToPlotPct(septicDir);
  const ohtPct = cadExtras?.utilitiesPos?.oht || dirToPlotPct(ohtDir);

  const borePos = { x: plotX + (borePct.xPct / 100) * plotRectW, y: plotY + (borePct.yPct / 100) * plotRectH };
  const sumpPos = { x: plotX + (sumpPct.xPct / 100) * plotRectW, y: plotY + (sumpPct.yPct / 100) * plotRectH };
  const septicPos = { x: plotX + (septicPct.xPct / 100) * plotRectW, y: plotY + (septicPct.yPct / 100) * plotRectH };
  const ohtPos = { x: bX + (ohtPct.xPct / 100) * bRectW, y: bY + (ohtPct.yPct / 100) * bRectH };

  const boreGood = ['NE', 'N', 'E', 'NW'].includes(boreDir);
  const sumpGood = ['NE', 'N', 'E'].includes(sumpDir);
  const septicGood = ['NW', 'W', 'S', 'SE'].includes(septicDir);
  const ohtGood = ['SW', 'W', 'S', 'NW'].includes(ohtDir);

  // Main Entrance
  const side = entrance?.side || 'E';
  const livingRm = resolvedRooms.find((b) => b.id === 'living');
  const livRx = livingRm ? livingRm.rx : bX + bRectW * 0.5;
  const livRy = livingRm ? livingRm.ry : bY + bRectH * 0.35;
  const livRw = livingRm ? livingRm.rw : bRectW * 0.4;
  const livRh = livingRm ? livingRm.rh : bRectH * 0.35;

  let entX = bX + bRectW - 4;
  let entY = Math.max(bY + 6, Math.min(bY + bRectH - 36, livRy + livRh * 0.35));
  let entW = 8;
  let entH = 26;
  let arrowD = `M ${bX + bRectW + 14} ${entY + 13} L ${bX + bRectW + 4} ${entY + 13}`;
  if (side === 'N') {
    entX = Math.max(bX + 6, Math.min(bX + bRectW - 34, livRx + livRw * 0.45));
    entY = bY - 4; entW = 26; entH = 8;
    arrowD = `M ${entX + 13} ${bY - 14} L ${entX + 13} ${bY - 4}`;
  } else if (side === 'W') {
    entX = bX - 4;
    entY = Math.max(bY + 6, Math.min(bY + bRectH - 36, livRy + livRh * 0.35));
    entW = 8; entH = 26;
    arrowD = `M ${bX - 14} ${entY + 13} L ${bX - 4} ${entY + 13}`;
  } else if (side === 'S') {
    entX = Math.max(bX + 6, Math.min(bX + bRectW - 34, livRx + livRw * 0.45));
    entY = bY + bRectH - 4; entW = 26; entH = 8;
    arrowD = `M ${entX + 13} ${bY + bRectH + 14} L ${entX + 13} ${bY + bRectH + 4}`;
  }

  // Site Boxes (Portico, Parking, Outside Stairs) — Full Polygon CAD (L/T/U/Any Shape, Rotate, Flip, Multi-Select & Lock!)
  const pSide = porticoSide || side;
  const porticoIsHoriz = pSide === 'N' || pSide === 'S';
  const availPortDepth =
    pSide === 'E' ? Math.max(2, setbacks.east - 0.5)
    : pSide === 'W' ? Math.max(2, setbacks.west - 0.5)
    : pSide === 'N' ? Math.max(2, setbacks.north - 0.5)
    : Math.max(2, setbacks.south - 0.5);
  const defPortW = portico ? (porticoIsHoriz ? Math.min(buildW * 0.42, portico.length) : Math.min(availPortDepth, portico.breadth)) : 0;
  const defPortH = portico ? (porticoIsHoriz ? Math.min(availPortDepth, portico.breadth) : Math.min(buildH * 0.45, portico.length)) : 0;
  const defPortPos = (() => {
    if (pSide === 'N') return { x: setbacks.west + buildW * 0.48, y: Math.max(0.25, setbacks.north - defPortH - 0.15) };
    if (pSide === 'W') return { x: Math.max(0.25, setbacks.west - defPortW - 0.15), y: setbacks.north + buildH * 0.28 };
    if (pSide === 'S') return { x: setbacks.west + buildW * 0.42, y: Math.min(plotH - defPortH - 0.25, setbacks.north + buildH + 0.2) };
    return { x: Math.min(plotW - defPortW - 0.25, setbacks.west + buildW + 0.2), y: setbacks.north + buildH * 0.26 };
  })();

  const pkSide = parkingSide || 'SE';
  const availEast = Math.max(2.5, setbacks.east - 0.5);
  const availNorth = Math.max(2.2, setbacks.north - 0.5);
  const defParkW = parking ? ((pkSide === 'SE' || pkSide === 'E' || pkSide === 'NE') ? Math.min(availEast, parking.breadth) : Math.min(buildW * 0.42, parking.length)) : 0;
  const defParkH = parking ? ((pkSide === 'SE' || pkSide === 'E' || pkSide === 'NE') ? Math.min(buildH * 0.38, parking.length) : Math.min(availNorth, parking.breadth)) : 0;
  const defParkPos = (() => {
    if (pkSide === 'NW') return { x: setbacks.west + 4.5, y: Math.max(0.25, setbacks.north - defParkH - 0.15) };
    if (pkSide === 'N')  return { x: setbacks.west + buildW * 0.28, y: Math.max(0.25, setbacks.north - defParkH - 0.15) };
    if (pkSide === 'NE') return { x: Math.min(plotW - defParkW - 0.2, setbacks.west + buildW + 0.2), y: Math.max(0.3, setbacks.north + 0.5) };
    if (pkSide === 'E')  return { x: Math.min(plotW - defParkW - 0.2, setbacks.west + buildW + 0.2), y: setbacks.north + buildH * 0.62 };
    return { x: Math.min(plotW - defParkW - 0.2, setbacks.west + buildW + 0.2), y: Math.max(setbacks.north + buildH * 0.72, plotH - defParkH - 0.35) };
  })();

  const stSide = extStairSide || 'S';
  const stIsVert = stSide === 'W' || stSide === 'NW';
  const defStW = stIsVert ? Math.max(1.8, Math.min(Math.max(1.8, setbacks.west - 0.45), Number(extStairSize?.breadth) || 3)) : Math.min(buildW * 0.38, Number(extStairSize?.length) || 10);
  const defStH = stIsVert ? Math.min(buildH * 0.42, Number(extStairSize?.length) || 10) : Math.max(1.6, Math.min(Math.max(1.6, setbacks.south - 0.4), Number(extStairSize?.breadth) || 3));
  const defStPos = (() => {
    if (stSide === 'W')  return { x: Math.max(0.2, setbacks.west - defStW - 0.2), y: setbacks.north + buildH * 0.44 };
    if (stSide === 'NW') return { x: Math.max(0.2, setbacks.west - defStW - 0.2), y: setbacks.north + 0.8 };
    if (stSide === 'SW') return { x: setbacks.west + 0.3, y: Math.min(plotH - defStH - 0.2, setbacks.north + buildH + 0.2) };
    return { x: setbacks.west + buildW * 0.14, y: Math.min(plotH - defStH - 0.2, setbacks.north + buildH + 0.2) };
  })();

  const buildSiteBoxObj = (key, defPos, defW, defH, defLabel, defDir, defFill, defBorder) => {
    const saved = cadExtras?.siteBoxes?.[key];
    const hasPoly = Array.isArray(saved?.poly) && saved.poly.length >= 4;
    const rawX = saved?.x ?? defPos.x;
    const rawY = saved?.y ?? defPos.y;
    const rawW = saved?.w ?? defW;
    const rawH = saved?.h ?? defH;
    const poly = hasPoly
      ? saved.poly.map((pt) => ({ x: Math.max(0, Math.min(plotW, roundHalf(pt.x))), y: Math.max(0, Math.min(plotH, roundHalf(pt.y))) }))
      : rectToPoly(
          Math.max(0, Math.min(plotW - Math.max(2, rawW), rawX)),
          Math.max(0, Math.min(plotH - Math.max(2, rawH), rawY)),
          Math.max(2, Math.min(plotW, rawW)),
          Math.max(2, Math.min(plotH, rawH))
        );
    const bounds = getPolyBounds(poly);
    const area = Math.round(getPolyArea(poly));
    const isPolyShape = !isRectPoly(poly);
    const lblPt = getPolyLabelPoint(poly);
    const edges = getPolyEdges(poly);
    const polySvgPoints = poly.map((pt) => `${(plotX + pt.x * pxPerFt).toFixed(1)},${(plotY + pt.y * pxPerFt).toFixed(1)}`).join(' ');
    const xFt = bounds.x;
    const yFt = bounds.y;
    const wFt = Math.max(2, bounds.w);
    const hFt = Math.max(2, bounds.h);
    return {
      key,
      poly,
      edges,
      isPolyShape,
      area,
      x: plotX + xFt * pxPerFt,
      y: plotY + yFt * pxPerFt,
      w: Math.max(22, wFt * pxPerFt),
      h: Math.max(18, hFt * pxPerFt),
      xFt,
      yFt,
      wFt,
      hFt,
      labelX: plotX + lblPt.x * pxPerFt,
      labelY: plotY + lblPt.y * pxPerFt,
      polySvgPoints,
      isVert: hFt > wFt,
      label: saved?.label || defLabel,
      dir: defDir,
      color: saved?.color || defFill,
      border: saved?.border || defBorder,
      locked: Boolean(saved?.locked),
      dimText: isPolyShape ? `${area} sq.ft (${formatFtDim(wFt)}×${formatFtDim(hFt)})` : `${formatFtDim(wFt)}×${formatFtDim(hFt)}`,
    };
  };

  const porticoRect = hasPortico ? buildSiteBoxObj('portico', defPortPos, defPortW, defPortH, isTa ? 'போர்டிகோ' : 'PORTICO', pSide, '#FEF9C3', '#B45309') : null;
  const parkingRect = hasParking ? buildSiteBoxObj('parking', defParkPos, defParkW, defParkH, isTa ? 'பார்க்கிங்' : 'PARKING', pkSide, '#E2E8F0', '#475569') : null;
  const extStairRect = hasExtStair ? buildSiteBoxObj('extStair', defStPos, defStW, defStH, isTa ? 'வெளிப் படி' : 'STAIRS', stSide, '#F1F5F9', '#1E293B') : null;

  // Auto-split Portico, Parking & Stairs AND interior rooms mutually wherever they meet each other!
  const allSiteBoxes = [porticoRect, parkingRect, extStairRect].filter(Boolean);
  const buildFootprintPoly = rectToPoly(setbacks.west, setbacks.north, buildW, buildH);
  const roomPlotPolys = resolvedRooms.map((r) =>
    r.poly.map((pt) => ({ x: roundHalf(pt.x + setbacks.west), y: roundHalf(pt.y + setbacks.north) }))
  );
  allSiteBoxes.forEach((sb) => {
    const otherPolys = [buildFootprintPoly, ...roomPlotPolys, ...allSiteBoxes.filter((o) => o.key !== sb.key).map((o) => o.poly)];
    sb.subEdges = getRoomSubEdges(sb.poly, otherPolys);
  });
  if (allSiteBoxes.length > 0) {
    const siteBoxBuildPolys = allSiteBoxes.map((sb) =>
      sb.poly.map((pt) => ({ x: roundHalf(pt.x - setbacks.west), y: roundHalf(pt.y - setbacks.north) }))
    );
    resolvedRooms.forEach((rm) => {
      const otherPolys = [...resolvedRooms.filter((o) => o.id !== rm.id).map((o) => o.poly), ...siteBoxBuildPolys];
      rm.subEdges = getRoomSubEdges(rm.poly, otherPolys);
    });
  }
  const getSiteBoxByKey = (k) => (k === 'portico' ? porticoRect : k === 'parking' ? parkingRect : k === 'extStair' ? extStairRect : null);

  // Main Perimeter Wiring & Plumbing Nodes
  const toiletRm = resolvedRooms.find((b) => b.id === 'toilet1');
  const kitchenRm = resolvedRooms.find((b) => b.id === 'kitchen');
  const tCy = toiletRm ? toiletRm.ry + toiletRm.rh / 2 : bY + bRectH * 0.4;
  const kCx = kitchenRm ? kitchenRm.rx + kitchenRm.rw / 2 : bX + bRectW - 40;

  const wiringNodes = cadExtras?.wiringNodes || {};
  const dbPt = wiringNodes.db
    ? { x: bX + (wiringNodes.db.xPct / 100) * bRectW, y: bY + (wiringNodes.db.yPct / 100) * bRectH }
    : { x: bX + bRectW - 24, y: bY + bRectH - 12 };
  const elecNodePt = wiringNodes.elecNode
    ? { x: bX + (wiringNodes.elecNode.xPct / 100) * bRectW, y: bY + (wiringNodes.elecNode.yPct / 100) * bRectH }
    : { x: bX + bRectW - 8, y: bY + 8 };
  const waterNodePt = wiringNodes.waterNode
    ? { x: plotX + (wiringNodes.waterNode.xPct / 100) * plotRectW, y: plotY + (wiringNodes.waterNode.yPct / 100) * plotRectH }
    : { x: plotX + 14, y: plotY + Math.max(24, (bY - plotY) * 0.72) };
  const drainNodePt = wiringNodes.drainNode
    ? { x: plotX + (wiringNodes.drainNode.xPct / 100) * plotRectW, y: plotY + (wiringNodes.drainNode.yPct / 100) * plotRectH }
    : { x: plotX + Math.max(12, (bX - plotX) * 0.45), y: tCy };

  // Wall-Chased Hierarchical Electrical (DB -> JB -> SB -> Wall Lights/Fan/16A) & Plumbing (OHT -> Wet Walls -> IC -> Septic)
  const dbFt = {
    x: Math.max(0.5, Math.min(buildW - 0.5, (dbPt.x - bX) / pxPerFt)),
    y: Math.max(0.5, Math.min(buildH - 0.5, (dbPt.y - bY) / pxPerFt)),
  };
  const ohtFt = {
    x: Math.max(0.5, Math.min(buildW - 0.5, (ohtPos.x - bX) / pxPerFt)),
    y: Math.max(0.5, Math.min(buildH - 0.5, (ohtPos.y - bY) / pxPerFt)),
  };
  const septicFt = {
    x: (septicPos.x - bX) / pxPerFt,
    y: (septicPos.y - bY) / pxPerFt,
  };
  const hiddenMepIds = Array.isArray(cadExtras?.hiddenMepIds) ? cadExtras.hiddenMepIds : [];
  const elecMep = generateElectricalMep({
    rooms: resolvedRooms,
    dbFt,
    buildW,
    buildH,
    mepOverrides: cadExtras?.mepOverrides || {},
    hiddenMepIds,
  });
  const plumbMep = generatePlumbingMep({
    rooms: resolvedRooms,
    ohtFt,
    septicFt,
    buildW,
    buildH,
    mepOverrides: cadExtras?.mepOverrides || {},
    hiddenMepIds,
  });
  const allMepNodes = [];
  elecMep.circuits.forEach((ckt) => {
    if (!ckt.jb.hidden) allMepNodes.push({ id: ckt.jb.id, category: 'electrical', kindLabel: 'Junction Box (JB)', roomName: ckt.roomName, label: ckt.jb.label, x: ckt.jb.x, y: ckt.jb.y, isOutside: false });
    if (!ckt.sb.hidden) allMepNodes.push({ id: ckt.sb.id, category: 'electrical', kindLabel: `Switch Board (${ckt.sb.modules})`, roomName: ckt.roomName, label: ckt.sb.label, x: ckt.sb.x, y: ckt.sb.y, isOutside: false });
    ckt.lights.forEach((lt) => allMepNodes.push({ id: lt.id, category: 'electrical', kindLabel: 'Wall Light (1.5mm²)', roomName: ckt.roomName, label: lt.label, x: lt.x, y: lt.y, isOutside: false }));
    if (ckt.fan) allMepNodes.push({ id: ckt.fan.id, category: 'electrical', kindLabel: 'Ceiling Fan', roomName: ckt.roomName, label: ckt.fan.label, x: ckt.fan.x, y: ckt.fan.y, isOutside: false });
    if (ckt.power16A) allMepNodes.push({ id: ckt.power16A.id, category: 'electrical', kindLabel: '16A Power (4mm²)', roomName: ckt.roomName, label: ckt.power16A.label, x: ckt.power16A.x, y: ckt.power16A.y, isOutside: false });
  });
  plumbMep.wetRooms.forEach((wr) => {
    wr.fixtures.forEach((fx) => allMepNodes.push({ id: fx.id, category: 'plumbing', kindLabel: `Plumbing (${fx.type})`, roomName: wr.roomName, label: fx.label, x: fx.x, y: fx.y, isOutside: false }));
  });
  plumbMep.inspectionChambers.forEach((ic) => {
    allMepNodes.push({ id: ic.id, category: 'plumbing', kindLabel: 'Inspection Chamber (IC)', roomName: 'Exterior Drain', label: ic.label, x: ic.x, y: ic.y, isOutside: true });
  });
  const ftPtsToSvgD = (pts) => {
    if (!Array.isArray(pts) || pts.length < 2) return '';
    return pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(bX + pt.x * pxPerFt).toFixed(1)} ${(bY + pt.y * pxPerFt).toFixed(1)}`).join(' ');
  };

  // Dynamic User-Added Elements: Openings, Sub-Wiring/Plumbing Lines, Props (Cars, Bikes, Custom Labels) & Paint Shapes/Symbols
  const openings = Array.isArray(cadExtras?.openings) ? cadExtras.openings : [];
  const subLines = Array.isArray(cadExtras?.subLines) ? cadExtras.subLines : [];
  const propsList = Array.isArray(cadExtras?.props) ? cadExtras.props : [];
  const shapesList = Array.isArray(cadExtras?.shapes) ? cadExtras.shapes : [];

  const doorCount = openings.filter((o) => o.kind === 'door' || o.kind === 'double_door' || o.kind === 'sliding_door').length + 1;
  const windowCount = openings.filter((o) => o.kind === 'window').length;

  const patchExtras = (patchOrFn) => {
    if (!onUpdateCadExtras) return;
    onUpdateCadExtras((prev) => {
      const base = prev || {};
      return typeof patchOrFn === 'function' ? patchOrFn(base) : { ...base, ...patchOrFn };
    });
  };

  // Tool Actions
  const addOpening = (kind) => {
    onBeforeCommit?.();
    const id = `${kind}_${Date.now()}`;
    const offset = (openings.length % 5) * 6;
    patchExtras((prev) => ({
      ...prev,
      openings: [
        ...(Array.isArray(prev.openings) ? prev.openings : []),
        { id, kind, xPct: Math.min(88, 25 + offset), yPct: kind === 'window' ? 2 : 50, orient: 'H', dir: 0 },
      ],
    }));
    setSelection({ kind: 'opening', id });
  };

  const addSubLine = (lineType) => {
    onBeforeCommit?.();
    setShowWiring(true);
    const id = `sub_${lineType}_${Date.now()}`;
    const off = (subLines.length % 5) * 5;
    const defaultLabel =
      lineType === 'elec' ? (isTa ? 'துணை வயரிங்' : 'Sub-Wiring')
      : lineType === 'water' ? (isTa ? 'தண்ணீர் குழாய்' : 'Water Pipe')
      : lineType === 'wall' ? (isTa ? 'பிரிவு சுவர் (4.5")' : 'Partition Wall 4.5"')
      : lineType === 'wall9' ? (isTa ? 'முதன்மை சுவர் (9")' : 'Main Wall 9"')
      : lineType === 'beam' ? (isTa ? 'RCC பீம் (Beam)' : 'RCC Beam / Lintel')
      : (isTa ? 'கழிவு குழாய்' : 'Drain Pipe');
    patchExtras((prev) => ({
      ...prev,
      subLines: [
        ...(Array.isArray(prev.subLines) ? prev.subLines : []),
        { id, lineType, label: defaultLabel, x1Pct: 20 + off, y1Pct: 30 + off, x2Pct: 60 + off, y2Pct: 30 + off },
      ],
    }));
    setSelection({ kind: 'subline', id });
  };

  const addColumn = () => {
    onBeforeCommit?.();
    const id = `col_${Date.now().toString(36).slice(-5)}`;
    const nextNum = activeColumns.length + 1;
    const off = (activeColumns.length % 5) * 6;
    const nextList = [
      ...activeColumns,
      { id, label: `C${nextNum}`, xPct: Math.min(92, 20 + off), yPct: Math.min(92, 20 + off), size: '9"×9"' },
    ];
    patchExtras((prev) => ({ ...prev, columns: nextList }));
    setLayers((prev) => ({ ...prev, columns: true }));
    setSelection({ kind: 'column', id });
  };

  const resetAutoColumns = () => {
    onBeforeCommit?.();
    const fresh = generateSmartDefaultColumns(buildW, buildH, resolvedRooms);
    patchExtras((prev) => ({ ...prev, columns: fresh }));
    setSelection(null);
  };

  const clearAllColumns = () => {
    onBeforeCommit?.();
    patchExtras((prev) => ({ ...prev, columns: [] }));
    setSelection(null);
  };

  const deleteColumnById = (colId) => {
    onBeforeCommit?.();
    const nextList = activeColumns.filter((c) => c.id !== colId);
    patchExtras((prev) => ({ ...prev, columns: nextList }));
    if (selection?.kind === 'column' && selection.id === colId) setSelection(null);
  };

  const addProp = (propType) => {
    if (propType === 'pillar') {
      addColumn();
      return;
    }
    onBeforeCommit?.();
    const id = `prop_${propType}_${Date.now()}`;
    const off = (propsList.length % 6) * 4;
    const labelMap = {
      car: isTa ? 'கார்' : 'Car',
      bike: isTa ? 'பைக்' : 'Bike',
      label: isTa ? 'குறிப்பு' : 'EB / Item',
      bed: isTa ? 'படுக்கை (S)' : 'Bed (Head S)',
      stove: isTa ? 'அடுப்பு (E)' : 'Stove (Face E)',
      sink: isTa ? 'சிங்க் (NE)' : 'Sink (NE)',
      safe: isTa ? 'பீரோ (N)' : 'Safe (Face N)',
      puja_idol: isTa ? 'பூஜை' : 'Puja Idol',
      wc: isTa ? 'WC (N-S)' : 'WC (N-S)',
      ac: isTa ? 'AC/இன்வெர்ட்டர்' : 'AC / Inv',
      solar: isTa ? 'சோலார்' : 'Solar Panel',
      rwh: isTa ? 'மழைநீர் (RWH)' : 'RWH Pit',
      pillar: isTa ? 'தூண் (9"×9")' : 'RCC Pillar',
      sofa: isTa ? 'சோபா' : 'L-Sofa',
      dining_table: isTa ? 'உணவு மேசை' : 'Dining 6P',
      kitchen_counter: isTa ? 'சமையல் மேடை' : 'Kitchen Slab',
      wardrobe: isTa ? 'அலமாரி' : 'Wardrobe',
      study_desk: isTa ? 'படிப்பு மேசை' : 'Study Desk',
      wash_basin: isTa ? 'வாஷ் பேசின்' : 'Wash Basin',
      tulsi: isTa ? 'துளசி மாடம்' : 'Tulsi (NE)',
      gate: isTa ? 'மெயின் கேட்' : 'Main Gate',
      tree: isTa ? 'மரம் / செடி' : 'Tree (S/W)',
      // Lighting & Electricals
      ceiling_light: isTa ? 'சீலிங் விளக்கு' : 'Ceiling LED',
      wall_light: isTa ? 'சுவர் விளக்கு' : 'Wall Light',
      tube_light: isTa ? 'டியூப் லைட்' : 'Tube Light',
      chandelier: isTa ? 'சரவிளக்கு' : 'Chandelier',
      spot_light: isTa ? 'ஃபோகஸ் விளக்கு' : 'Spot Light',
      gate_lamp: isTa ? 'கேட் விளக்கு' : 'Gate Lamp',
      ceiling_fan: isTa ? 'சீலிங் ஃபேன்' : 'Ceiling Fan',
      exhaust_fan: isTa ? 'எக்ஸாஸ்ட் ஃபேன்' : 'Exhaust Fan',
      switch_board: isTa ? 'சுவிட்ச் போர்டு' : 'Switch Board',
      db_box: isTa ? 'மெயின் DB பாக்ஸ்' : 'Main DB Box',
      socket_16a: isTa ? '16A பவர்' : '16A Power',
      socket_6a: isTa ? '6A சாக்கெட்' : '6A Socket',
      eb_meter: isTa ? 'EB மீட்டர்' : 'EB Meter',
      inverter: isTa ? 'இன்வெர்ட்டர்' : 'Inverter/UPS',
      geyser: isTa ? 'கீசர் (Heater)' : 'Geyser',
      tv_unit: isTa ? 'TV யூனிட்' : 'TV Unit',
      fridge: isTa ? 'ஃபிரிட்ஜ்' : 'Fridge',
      washing_machine: isTa ? 'வாஷிங் மெஷின்' : 'Wash M/c',
      water_pump: isTa ? 'நீர் மோட்டார்' : 'Water Motor',
      cctv: isTa ? 'CCTV கேமரா' : 'CCTV Cam',
      wifi_router: isTa ? 'வைஃபை ரூட்டர்' : 'Wi-Fi',
      door_bell: isTa ? 'அழைப்பு மணி' : 'Door Bell',
    };
    const isIndoor = [
      'bed', 'stove', 'sink', 'safe', 'puja_idol', 'wc', 'ac', 'pillar', 'sofa', 'dining_table',
      'kitchen_counter', 'wardrobe', 'study_desk', 'wash_basin',
      'ceiling_light', 'wall_light', 'tube_light', 'chandelier', 'spot_light',
      'ceiling_fan', 'exhaust_fan', 'switch_board', 'db_box', 'socket_16a', 'socket_6a',
      'inverter', 'geyser', 'tv_unit', 'fridge', 'washing_machine', 'wifi_router', 'door_bell',
    ].includes(propType);
    patchExtras((prev) => ({
      ...prev,
      props: [
        ...(Array.isArray(prev.props) ? prev.props : []),
        {
          id,
          propType,
          label: labelMap[propType] || 'Item',
          xPct: isIndoor ? Math.min(80, 32 + off) : Math.min(90, 82 - off),
          yPct: isIndoor ? Math.min(80, 32 + off) : Math.min(90, 75 - off),
          rot: 0,
        },
      ],
    }));
    setSelection({ kind: 'prop', id });
  };

  const handleUploadTraceBg = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onBeforeCommit?.();
      patchExtras((prev) => ({ ...prev, traceBg: reader.result }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleClearTraceBg = () => {
    onBeforeCommit?.();
    patchExtras((prev) => {
      const next = { ...prev };
      delete next.traceBg;
      return next;
    });
  };

  const addPaintSymbol = (symDef) => {
    if (!symDef) return;
    onBeforeCommit?.();
    const id = `shape_${symDef.id}_${Date.now().toString(36).slice(-5)}`;
    const off = (shapesList.length % 6) * 3.5;
    const isWide = symDef.id === 'sym_entry' || symDef.id === 'sym_slope' || symDef.id === 'sym_wind';
    const wPct = isWide ? 11 : 7.5;
    const hPct = isWide ? 6.5 : 7.5;
    const x1Pct = Math.min(86, 44 + off);
    const y1Pct = Math.min(86, 44 + off);
    const newShape = {
      id,
      shapeType: symDef.id,
      x1Pct,
      y1Pct,
      x2Pct: Number((x1Pct + wPct).toFixed(2)),
      y2Pct: Number((y1Pct + hPct).toFixed(2)),
      stroke: symDef.color || paintStyle.stroke,
      fill: symDef.fill || '#FEF3C7',
      fillOpacity: 0.9,
      strokeWidth: 2,
      lineStyle: 'solid',
      rot: 0,
      label: symDef.label || '',
      fontSize: 9,
    };
    patchExtras((prev) => ({
      ...prev,
      shapes: [...(Array.isArray(prev.shapes) ? prev.shapes : []), newShape],
    }));
    setLayers((prev) => ({ ...prev, shapes: true }));
    setPaintTool(null);
    setSelection({ kind: 'shape', id });
  };

  const updateShapeById = (shapeId, patch) => {
    patchExtras((prev) => ({
      ...prev,
      shapes: (Array.isArray(prev.shapes) ? prev.shapes : []).map((sh) =>
        sh.id === shapeId ? { ...sh, ...patch } : sh
      ),
    }));
  };

  const reorderShape = (shapeId, dir) => {
    onBeforeCommit?.();
    patchExtras((prev) => {
      const list = Array.isArray(prev.shapes) ? [...prev.shapes] : [];
      const idx = list.findIndex((sh) => sh.id === shapeId);
      if (idx < 0) return prev;
      const [item] = list.splice(idx, 1);
      if (dir === 'front') list.push(item);
      else list.unshift(item);
      return { ...prev, shapes: list };
    });
  };

  const selectAllItems = () => {
    const isGroundOrStilt = activeFloorPreset === 'ground' || activeFloorPreset === 'stilt';
    const isElecVisible = showWiring && layers.electrical && (sheetMode === 'all' || sheetMode === 'electrical');
    const isPlumbVisible = showWiring && layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing');
    const visibleUtilities = [];
    if (isGroundOrStilt && hasBorewell) visibleUtilities.push({ kind: 'utility', id: 'borewell' });
    if (isGroundOrStilt && hasSump) visibleUtilities.push({ kind: 'utility', id: 'sump' });
    if (isGroundOrStilt && hasSeptic) visibleUtilities.push({ kind: 'utility', id: 'septic' });
    if ((activeFloorPreset === 'ground' || activeFloorPreset === 'terrace') && hasOht) visibleUtilities.push({ kind: 'utility', id: 'oht' });
    if (isElecVisible && hasDb) visibleUtilities.push({ kind: 'utility', id: 'db' });
    if (isPlumbVisible && hasWaterNode) visibleUtilities.push({ kind: 'utility', id: 'waterNode' });
    if (isPlumbVisible && hasDrainNode) visibleUtilities.push({ kind: 'utility', id: 'drainNode' });
    const next = [
      ...resolvedRooms.map((r) => ({ kind: 'room', id: r.id })),
      ...activeColumns.map((c) => ({ kind: 'column', id: c.id })),
      ...openings.map((o) => ({ kind: 'opening', id: o.id })),
      ...propsList.map((pr) => ({ kind: 'prop', id: pr.id })),
      ...shapesList.map((sh) => ({ kind: 'shape', id: sh.id })),
      ...allSiteBoxes.map((sb) => ({ kind: 'sitebox', id: sb.key })),
      ...visibleUtilities,
    ];
    setWholePlanMode(false);
    setPaintTool(null);
    setSelectedItems(next);
  };

  const commitSiteBoxPoly = (boxKey, nextPoly, extraPatch = {}) => {
    if (!Array.isArray(nextPoly) || nextPoly.length < 4) return;
    const nb = getPolyBounds(nextPoly);
    const lp = getPolyLabelPoint(nextPoly);
    const cxPct = (lp.x / Math.max(1, plotW)) * 100;
    const cyPct = (lp.y / Math.max(1, plotH)) * 100;
    const liveDir = boxKey === 'portico'
      ? cardinalSideFromPct(cxPct, cyPct)
      : (zoneFromCenterPct(cxPct, cyPct) === 'C' ? cardinalSideFromPct(cxPct, cyPct) : zoneFromCenterPct(cxPct, cyPct));
    patchExtras((prev) => ({
      ...prev,
      siteBoxes: {
        ...(prev.siteBoxes || {}),
        [boxKey]: {
          ...(prev.siteBoxes?.[boxKey] || {}),
          ...extraPatch,
          poly: nextPoly,
          x: roundHalf(nb.x),
          y: roundHalf(nb.y),
          w: roundHalf(nb.w),
          h: roundHalf(nb.h),
        },
      },
    }));
    if (onUpdateSiteBox) {
      onUpdateSiteBox(boxKey, {
        length: Math.max(3, Math.round(Math.max(nb.w, nb.h))),
        breadth: Math.max(3, Math.round(Math.min(nb.w, nb.h))),
        side: liveDir,
      });
    }
  };

  const transformSiteBox = (boxKey, action) => {
    const sb = getSiteBoxByKey(boxKey);
    if (!sb || sb.locked) return;
    onBeforeCommit?.();
    const nextPoly = transformRoomPoly(sb.poly, action, plotW, plotH);
    commitSiteBoxPoly(boxKey, nextPoly);
  };

  const nudgeSiteBox = (boxKey, dxFt, dyFt) => {
    const sb = getSiteBoxByKey(boxKey);
    if (!sb || sb.locked) return;
    onBeforeCommit?.();
    const cdx = Math.max(-sb.xFt, Math.min(plotW - (sb.xFt + sb.wFt), roundHalf(dxFt)));
    const cdy = Math.max(-sb.yFt, Math.min(plotH - (sb.yFt + sb.hFt), roundHalf(dyFt)));
    const movedPoly = sb.poly.map((pt) => ({
      x: Math.max(0, Math.min(plotW, roundHalf(pt.x + cdx))),
      y: Math.max(0, Math.min(plotH, roundHalf(pt.y + cdy))),
    }));
    commitSiteBoxPoly(boxKey, movedPoly);
  };

  const applyWholePlanTransform = (action) => {
    if (!onTransformWholePlan) return;
    const res = transformWholePlanGeometry({
      action,
      buildW,
      buildH,
      plotW,
      plotH,
      facingDir,
      rooms: resolvedRooms,
      columns: activeColumns,
      openings,
      wiringNodes: cadExtras?.wiringNodes || {},
      ohtPos: cadExtras?.utilitiesPos?.oht || null,
    });
    onTransformWholePlan(res);
    if (planRotation !== 0) {
      patchExtras((prev) => ({ ...prev, planRotation: 0 }));
    }
  };

  const setPlanRotationDeg = (deg) => {
    const norm = ((Math.round(Number(deg) || 0) % 360) + 360) % 360;
    patchExtras((prev) => ({ ...prev, planRotation: norm }));
  };

  const nudgeWholeBuilding = (dxFt, dyFt) => {
    if (!onUpdateSetbacks) return;
    onBeforeCommit?.();
    const maxW = Math.max(0, plotW - buildW);
    const maxN = Math.max(0, plotH - buildH);
    const nextWest = Math.max(0, Math.min(maxW, roundHalf((Number(setbacks.west) || 0) + dxFt)));
    const nextNorth = Math.max(0, Math.min(maxN, roundHalf((Number(setbacks.north) || 0) + dyFt)));
    onUpdateSetbacks({
      enabled: true,
      west: nextWest,
      east: roundHalf(Math.max(0, maxW - nextWest)),
      north: nextNorth,
      south: roundHalf(Math.max(0, maxN - nextNorth)),
    });
  };

  const centerWholeBuilding = () => {
    if (!onUpdateSetbacks) return;
    onBeforeCommit?.();
    const remX = Math.max(0, plotW - buildW);
    const remY = Math.max(0, plotH - buildH);
    const wSb = roundHalf(remX / 2);
    const nSb = roundHalf(remY / 2);
    onUpdateSetbacks({
      enabled: true,
      west: wSb,
      east: roundHalf(Math.max(0, remX - wSb)),
      north: nSb,
      south: roundHalf(Math.max(0, remY - nSb)),
    });
  };

  const applyVastuIdealSetbacks = () => {
    if (!onUpdateSetbacks) return;
    onBeforeCommit?.();
    const remX = Math.max(0, plotW - buildW);
    const remY = Math.max(0, plotH - buildH);
    const wSb = roundHalf(remX * 0.35);
    const nSb = roundHalf(remY * 0.65);
    onUpdateSetbacks({
      enabled: true,
      west: wSb,
      east: roundHalf(Math.max(0, remX - wSb)),
      north: nSb,
      south: roundHalf(Math.max(0, remY - nSb)),
    });
  };

  const rotateOrFlipSingleRoom = (roomId, action = 'cw') => {
    const rm = resolvedRooms.find((r) => r.id === roomId);
    if (!rm || !onUpdateRooms) return;
    onBeforeCommit?.();
    const nextPoly = transformRoomPoly(rm.poly, action, buildW, buildH);
    const nb = getPolyBounds(nextPoly);
    const lp = getPolyLabelPoint(nextPoly);
    const z = zoneFromCenterPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100);
    onUpdateRooms({
      ...buildAllFreezeMap(roomId),
      [roomId]: {
        poly: nextPoly,
        customX: nb.x,
        customY: nb.y,
        customW: nb.w,
        customH: nb.h,
        length: nb.w,
        breadth: nb.h,
        area: Math.round(getPolyArea(nextPoly)),
        zone: z,
      },
    });
  };

  const applyGroupTransform = (action, opts = {}) => {
    if (selectedItems.length === 0) return;
    onBeforeCommit?.();
    if (selectedRoomIds.length > 0 && onUpdateRooms) {
      const patches = transformGroupRooms({
        rooms: resolvedRooms,
        roomIds: selectedRoomIds,
        action,
        buildW,
        buildH,
        scaleX: opts.scaleX || 1,
        scaleY: opts.scaleY || 1,
      });
      if (Object.keys(patches).length > 0) {
        onUpdateRooms({ ...buildAllFreezeMap(null), ...patches });
      }
    }
    // Also rotate/flip selected columns & openings around the selected rooms group center (or building center)
    const isRotOrFlip = ['cw', 'ccw', '180', 'flipH', 'flipV'].includes(action);
    if (isRotOrFlip && (selectedColumnIds.length > 0 || selectedOpeningIds.length > 0 || selectedPropIds.length > 0)) {
      const pivotX = multiGroupBounds ? multiGroupBounds.x + multiGroupBounds.w / 2 : buildW / 2;
      const pivotY = multiGroupBounds ? multiGroupBounds.y + multiGroupBounds.h / 2 : buildH / 2;
      const mapLocalFt = (xFt, yFt) => {
        const dx = xFt - pivotX;
        const dy = yFt - pivotY;
        let nx = xFt, ny = yFt;
        if (action === 'cw') { nx = pivotX - dy; ny = pivotY + dx; }
        else if (action === 'ccw') { nx = pivotX + dy; ny = pivotY - dx; }
        else if (action === '180') { nx = pivotX - dx; ny = pivotY - dy; }
        else if (action === 'flipH') { nx = pivotX - dx; ny = yFt; }
        else if (action === 'flipV') { nx = xFt; ny = pivotY - dy; }
        return { x: Math.max(0, Math.min(buildW, roundHalf(nx))), y: Math.max(0, Math.min(buildH, roundHalf(ny))) };
      };
      patchExtras((prev) => {
        const next = { ...prev };
        if (selectedColumnIds.length > 0) {
          const idSet = new Set(selectedColumnIds);
          next.columns = activeColumns.map((c) => {
            if (!idSet.has(c.id)) return c;
            const m = mapLocalFt(((c.xPct ?? 0) / 100) * buildW, ((c.yPct ?? 0) / 100) * buildH);
            return { ...c, xPct: Number(((m.x / Math.max(1, buildW)) * 100).toFixed(2)), yPct: Number(((m.y / Math.max(1, buildH)) * 100).toFixed(2)) };
          });
        }
        if (selectedOpeningIds.length > 0) {
          const idSet = new Set(selectedOpeningIds);
          next.openings = (prev.openings || []).map((o) => {
            if (!idSet.has(o.id)) return o;
            const m = mapLocalFt(((o.xPct ?? 50) / 100) * buildW, ((o.yPct ?? 50) / 100) * buildH);
            const curDir = typeof o.dir === 'number' ? o.dir : (o.orient === 'V' ? 1 : 0);
            const nextDir = action === 'cw' ? (curDir + 1) % 4 : action === 'ccw' ? (curDir + 3) % 4 : action === '180' ? (curDir + 2) % 4 : curDir;
            const nextOrient = (action === 'cw' || action === 'ccw') ? (o.orient === 'V' ? 'H' : 'V') : o.orient;
            return { ...o, xPct: Number(((m.x / Math.max(1, buildW)) * 100).toFixed(1)), yPct: Number(((m.y / Math.max(1, buildH)) * 100).toFixed(1)), dir: nextDir, orient: nextOrient };
          });
        }
        if (selectedPropIds.length > 0) {
          const idSet = new Set(selectedPropIds);
          const deltaDeg = action === 'cw' ? 90 : action === 'ccw' ? 270 : action === '180' ? 180 : 0;
          next.props = (prev.props || []).map((pr) => (idSet.has(pr.id) ? { ...pr, rot: ((pr.rot || 0) + deltaDeg) % 360 } : pr));
        }
        return next;
      });
    }
  };

  const adjustSelectedRoomsDimensions = (dwFt, dhFt) => {
    if (selectedRoomIds.length === 0 || !onUpdateRooms) return;
    onBeforeCommit?.();
    const patches = { ...buildAllFreezeMap(null) };
    selectedRoomObjs.forEach((rm) => {
      const nw = Math.max(2.5, Math.min(buildW - rm.xFt, roundHalf(rm.wFt + dwFt)));
      const nh = Math.max(2.5, Math.min(buildH - rm.yFt, roundHalf(rm.hFt + dhFt)));
      const sx = nw / Math.max(0.5, rm.wFt);
      const sy = nh / Math.max(0.5, rm.hFt);
      const nextPoly = rm.poly.map((p) => ({
        x: Math.max(0, Math.min(buildW, roundHalf(rm.xFt + (p.x - rm.xFt) * sx))),
        y: Math.max(0, Math.min(buildH, roundHalf(rm.yFt + (p.y - rm.yFt) * sy))),
      }));
      const nb = getPolyBounds(nextPoly);
      patches[rm.id] = {
        poly: nextPoly,
        customX: nb.x,
        customY: nb.y,
        customW: nb.w,
        customH: nb.h,
        length: nb.w,
        breadth: nb.h,
        area: Math.round(getPolyArea(nextPoly)),
      };
    });
    onUpdateRooms(patches);
  };

  const nudgeSelectedItems = (dxFt, dyFt) => {
    if (wholePlanMode && selectedItems.length === 0) {
      nudgeWholeBuilding(dxFt, dyFt);
      return;
    }
    if (selectedItems.length === 0) return;
    onBeforeCommit?.();
    if (selectedRoomIds.length > 0 && onUpdateRooms) {
      // Clamp shift so the whole selected rooms block stays inside buildW × buildH
      const gb = getRoomsGroupBounds(selectedRoomObjs);
      const cdx = Math.max(-gb.x, Math.min(buildW - gb.maxX, roundHalf(dxFt)));
      const cdy = Math.max(-gb.y, Math.min(buildH - gb.maxY, roundHalf(dyFt)));
      const patches = { ...buildAllFreezeMap(null) };
      selectedRoomObjs.forEach((rm) => {
        const movedPoly = rm.poly.map((pt) => ({
          x: Math.max(0, Math.min(buildW, roundHalf(pt.x + cdx))),
          y: Math.max(0, Math.min(buildH, roundHalf(pt.y + cdy))),
        }));
        const nb = getPolyBounds(movedPoly);
        const lp = getPolyLabelPoint(movedPoly);
        patches[rm.id] = {
          poly: movedPoly,
          customX: nb.x,
          customY: nb.y,
          customW: nb.w,
          customH: nb.h,
          length: nb.w,
          breadth: nb.h,
          area: Math.round(getPolyArea(movedPoly)),
          zone: zoneFromCenterPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100),
        };
      });
      onUpdateRooms(patches);
    }
    if (selectedSiteBoxIds.length > 0) {
      selectedSiteBoxIds.forEach((bk) => nudgeSiteBox(bk, dxFt, dyFt));
    }
    if (selectedColumnIds.length > 0 || selectedOpeningIds.length > 0 || selectedPropIds.length > 0 || selectedSubLineIds.length > 0 || selectedShapeIds.length > 0) {
      const dxBuildPct = (dxFt / Math.max(1, buildW)) * 100;
      const dyBuildPct = (dyFt / Math.max(1, buildH)) * 100;
      const dxPlotPct = (dxFt / Math.max(1, plotW)) * 100;
      const dyPlotPct = (dyFt / Math.max(1, plotH)) * 100;
      patchExtras((prev) => {
        const next = { ...prev };
        if (selectedColumnIds.length > 0) {
          const s = new Set(selectedColumnIds);
          next.columns = activeColumns.map((c) =>
            s.has(c.id) ? { ...c, xPct: Math.max(0, Math.min(100, Number(((c.xPct ?? 0) + dxBuildPct).toFixed(2)))), yPct: Math.max(0, Math.min(100, Number(((c.yPct ?? 0) + dyBuildPct).toFixed(2)))) } : c
          );
        }
        if (selectedOpeningIds.length > 0) {
          const s = new Set(selectedOpeningIds);
          next.openings = (prev.openings || []).map((o) =>
            s.has(o.id) ? { ...o, xPct: Math.max(0, Math.min(100, Number(((o.xPct ?? 50) + dxBuildPct).toFixed(1)))), yPct: Math.max(0, Math.min(100, Number(((o.yPct ?? 50) + dyBuildPct).toFixed(1)))) } : o
          );
        }
        if (selectedPropIds.length > 0) {
          const s = new Set(selectedPropIds);
          next.props = (prev.props || []).map((pr) =>
            s.has(pr.id) ? { ...pr, xPct: Math.max(2, Math.min(98, Number(((pr.xPct ?? 50) + dxPlotPct).toFixed(1)))), yPct: Math.max(2, Math.min(98, Number(((pr.yPct ?? 50) + dyPlotPct).toFixed(1)))) } : pr
          );
        }
        if (selectedSubLineIds.length > 0) {
          const s = new Set(selectedSubLineIds);
          next.subLines = (prev.subLines || []).map((sl) =>
            s.has(sl.id)
              ? {
                  ...sl,
                  x1Pct: Math.max(1, Math.min(99, Number((sl.x1Pct + dxPlotPct).toFixed(1)))),
                  y1Pct: Math.max(1, Math.min(99, Number((sl.y1Pct + dyPlotPct).toFixed(1)))),
                  x2Pct: Math.max(1, Math.min(99, Number((sl.x2Pct + dxPlotPct).toFixed(1)))),
                  y2Pct: Math.max(1, Math.min(99, Number((sl.y2Pct + dyPlotPct).toFixed(1)))),
                }
              : sl
          );
        }
        if (selectedShapeIds.length > 0) {
          const s = new Set(selectedShapeIds);
          next.shapes = (prev.shapes || []).map((sh) => (s.has(sh.id) ? shiftPaintShapePct(sh, dxPlotPct, dyPlotPct) : sh));
        }
        return next;
      });
    }
  };

  const rotateSelected = () => {
    if (wholePlanMode && selectedItems.length === 0) {
      applyWholePlanTransform('cw');
      return;
    }
    if (selectedItems.length === 0) return;
    if (isMultiSelected) {
      applyGroupTransform('cw');
      return;
    }
    if (selection.kind === 'room') {
      rotateOrFlipSingleRoom(selection.id, 'cw');
      return;
    }
    if (selection.kind === 'sitebox') {
      transformSiteBox(selection.id, 'cw');
      return;
    }
    onBeforeCommit?.();
    if (selection.kind === 'opening') {
      patchExtras((prev) => ({
        ...prev,
        openings: (prev.openings || []).map((o) => {
          if (o.id !== selection.id) return o;
          if (o.kind === 'door' || o.kind === 'double_door') {
            const nextDir = ((typeof o.dir === 'number' ? o.dir : 0) + 1) % 4;
            return { ...o, dir: nextDir, orient: nextDir % 2 === 0 ? 'H' : 'V' };
          }
          return { ...o, orient: o.orient === 'H' ? 'V' : 'H' };
        }),
      }));
    } else if (selection.kind === 'prop') {
      patchExtras((prev) => ({
        ...prev,
        props: (prev.props || []).map((pr) => (pr.id === selection.id ? { ...pr, rot: ((pr.rot || 0) + 90) % 360 } : pr)),
      }));
    } else if (selection.kind === 'shape') {
      patchExtras((prev) => ({
        ...prev,
        shapes: (prev.shapes || []).map((sh) => (sh.id === selection.id ? { ...sh, rot: ((sh.rot || 0) + 45) % 360 } : sh)),
      }));
    }
  };

  // Full CAD Clipboard: Copy (Ctrl+C), Cut (Ctrl+X) & Paste (Ctrl+V) — works for Rooms, Shapes, Symbols, Pillars, Openings, Props & Sub-Lines (even across floors!)
  const copySelectedItems = () => {
    if (selectedItems.length === 0) return false;
    const snapRooms = selectedRoomObjs.map((rm) => ({
      id: rm.id,
      en: rm.en,
      ta: rm.ta,
      zone: rm.liveZone || rm.zone || 'C',
      length: rm.wFt,
      breadth: rm.hFt,
      customX: rm.xFt,
      customY: rm.yFt,
      customW: rm.wFt,
      customH: rm.hFt,
      area: rm.area,
      color: rm.color,
      border: rm.border,
      walls: rm.walls ? { ...rm.walls } : undefined,
      poly: Array.isArray(rm.poly) ? rm.poly.map((pt) => ({ x: pt.x, y: pt.y })) : undefined,
    }));
    const snapColumns = activeColumns.filter((c) => selectedColumnIds.includes(c.id)).map((c) => ({ ...c }));
    const snapOpenings = openings.filter((o) => selectedOpeningIds.includes(o.id)).map((o) => ({ ...o }));
    const snapProps = propsList.filter((pr) => selectedPropIds.includes(pr.id)).map((pr) => ({ ...pr }));
    const snapSubLines = subLines.filter((sl) => selectedSubLineIds.includes(sl.id)).map((sl) => ({ ...sl }));
    const snapShapes = shapesList
      .filter((sh) => selectedShapeIds.includes(sh.id))
      .map((sh) => ({
        ...sh,
        ...(Array.isArray(sh.points) ? { points: sh.points.map((pt) => ({ ...pt })) } : {}),
      }));
    const totalCount =
      snapRooms.length + snapColumns.length + snapOpenings.length + snapProps.length + snapSubLines.length + snapShapes.length;
    if (totalCount === 0) return false;
    setClipboard({
      rooms: snapRooms,
      columns: snapColumns,
      openings: snapOpenings,
      props: snapProps,
      subLines: snapSubLines,
      shapes: snapShapes,
      totalCount,
      pasteCount: 0,
    });
    flashClipboardMsg(
      isTa
        ? `${totalCount} உருப்படி நகலெடுக்கப்பட்டது — Ctrl+V ஒட்டவும்`
        : `Copied ${totalCount} ${totalCount === 1 ? 'item' : 'items'} — Ctrl+V to Paste`
    );
    return true;
  };

  const pasteClipboardItems = () => {
    if (!clipboard || clipboard.totalCount === 0) return;
    const nextPasteStep = (clipboard.pasteCount || 0) + 1;
    const pctOff = Math.min(18, nextPasteStep * 3);
    const stamp = `${Date.now().toString(36).slice(-5)}${nextPasteStep}`;
    const nextSel = [];

    if (clipboard.rooms.length > 0) {
      if (onPasteRooms) {
        const newIds = onPasteRooms(clipboard.rooms, nextPasteStep);
        (newIds || []).forEach((id) => nextSel.push({ kind: 'room', id }));
      } else if (onDuplicateRooms) {
        const newIds = onDuplicateRooms(clipboard.rooms.map((r) => r.id));
        (newIds || []).forEach((id) => nextSel.push({ kind: 'room', id }));
      }
    }

    const hasExtras =
      clipboard.columns.length > 0 ||
      clipboard.openings.length > 0 ||
      clipboard.props.length > 0 ||
      clipboard.subLines.length > 0 ||
      clipboard.shapes.length > 0;

    if (hasExtras) {
      if (clipboard.rooms.length === 0) onBeforeCommit?.();
      patchExtras((prev) => {
        const next = { ...prev };
        if (clipboard.columns.length > 0) {
          const baseCols = Array.isArray(prev.columns) ? prev.columns : activeColumns;
          const addedCols = clipboard.columns.map((c, idx) => {
            const id = `col_p_${stamp}_${idx}`;
            nextSel.push({ kind: 'column', id });
            return {
              ...c,
              id,
              label: `C${baseCols.length + idx + 1}`,
              xPct: Math.min(96, Number(((c.xPct ?? 20) + pctOff).toFixed(2))),
              yPct: Math.min(96, Number(((c.yPct ?? 20) + pctOff).toFixed(2))),
            };
          });
          next.columns = [...baseCols, ...addedCols];
        }
        if (clipboard.openings.length > 0) {
          const addedOps = clipboard.openings.map((o, idx) => {
            const id = `${o.kind}_p_${stamp}_${idx}`;
            nextSel.push({ kind: 'opening', id });
            return {
              ...o,
              id,
              xPct: Math.min(96, Number(((o.xPct ?? 50) + pctOff).toFixed(1))),
              yPct: Math.min(96, Number(((o.yPct ?? 50) + pctOff).toFixed(1))),
            };
          });
          next.openings = [...(prev.openings || []), ...addedOps];
        }
        if (clipboard.props.length > 0) {
          const addedProps = clipboard.props.map((pr, idx) => {
            const id = `prop_${pr.propType}_p_${stamp}_${idx}`;
            nextSel.push({ kind: 'prop', id });
            return {
              ...pr,
              id,
              xPct: Math.min(95, Number(((pr.xPct ?? 50) + pctOff).toFixed(1))),
              yPct: Math.min(95, Number(((pr.yPct ?? 50) + pctOff).toFixed(1))),
            };
          });
          next.props = [...(prev.props || []), ...addedProps];
        }
        if (clipboard.subLines.length > 0) {
          const addedSub = clipboard.subLines.map((sl, idx) => {
            const id = `sub_${sl.lineType}_p_${stamp}_${idx}`;
            nextSel.push({ kind: 'subline', id });
            return {
              ...sl,
              id,
              x1Pct: Math.min(98, Number(((sl.x1Pct ?? 20) + pctOff).toFixed(1))),
              y1Pct: Math.min(98, Number(((sl.y1Pct ?? 30) + pctOff).toFixed(1))),
              x2Pct: Math.min(98, Number(((sl.x2Pct ?? 60) + pctOff).toFixed(1))),
              y2Pct: Math.min(98, Number(((sl.y2Pct ?? 30) + pctOff).toFixed(1))),
            };
          });
          next.subLines = [...(prev.subLines || []), ...addedSub];
        }
        if (clipboard.shapes.length > 0) {
          const addedShapes = clipboard.shapes.map((sh, idx) => {
            const id = `shape_p_${stamp}_${idx}`;
            nextSel.push({ kind: 'shape', id });
            return shiftPaintShapePct({ ...sh, id }, pctOff, pctOff);
          });
          next.shapes = [...(prev.shapes || []), ...addedShapes];
        }
        return next;
      });
    }

    setClipboard((prev) => (prev ? { ...prev, pasteCount: nextPasteStep } : prev));
    if (clipboard.shapes.length > 0) setLayers((prev) => ({ ...prev, shapes: true }));
    setPaintTool(null);
    if (nextSel.length > 0) setSelectedItems(nextSel);
    flashClipboardMsg(
      isTa
        ? `${nextSel.length} உருப்படி ஒட்டப்பட்டது ✓`
        : `Pasted ${nextSel.length} ${nextSel.length === 1 ? 'item' : 'items'} ✓`
    );
  };

  const cutSelectedItems = () => {
    const ok = copySelectedItems();
    if (!ok) return;
    deleteSelected();
    flashClipboardMsg(
      isTa ? 'வெட்டப்பட்டது — Ctrl+V மூலம் ஒட்டவும்' : 'Cut to Clipboard — Ctrl+V to Paste'
    );
  };

  const duplicateSelectedItems = () => {
    if (selectedItems.length === 0) return;
    const nextSel = [];
    if (selectedRoomIds.length > 0) {
      if (onDuplicateRooms) {
        const newIds = onDuplicateRooms(selectedRoomIds);
        (newIds || []).forEach((id) => nextSel.push({ kind: 'room', id }));
      } else if (onDuplicateRoom) {
        selectedRoomIds.forEach((rid) => {
          const nid = onDuplicateRoom(rid);
          if (nid) nextSel.push({ kind: 'room', id: nid });
        });
      }
    }
    if (selectedColumnIds.length > 0 || selectedOpeningIds.length > 0 || selectedPropIds.length > 0 || selectedSubLineIds.length > 0 || selectedShapeIds.length > 0) {
      onBeforeCommit?.();
      const stamp = Date.now().toString(36).slice(-4);
      patchExtras((prev) => {
        const next = { ...prev };
        if (selectedColumnIds.length > 0) {
          const newCols = activeColumns
            .filter((c) => selectedColumnIds.includes(c.id))
            .map((c, idx) => {
              const id = `col_${stamp}_${idx}`;
              nextSel.push({ kind: 'column', id });
              return { ...c, id, label: `C${activeColumns.length + idx + 1}`, xPct: Math.min(96, (c.xPct ?? 20) + 5), yPct: Math.min(96, (c.yPct ?? 20) + 5) };
            });
          next.columns = [...activeColumns, ...newCols];
        }
        if (selectedOpeningIds.length > 0) {
          const newOps = (prev.openings || [])
            .filter((o) => selectedOpeningIds.includes(o.id))
            .map((o, idx) => {
              const id = `${o.kind}_${stamp}_${idx}`;
              nextSel.push({ kind: 'opening', id });
              return { ...o, id, xPct: Math.min(96, (o.xPct ?? 50) + 5), yPct: Math.min(96, (o.yPct ?? 50) + 5) };
            });
          next.openings = [...(prev.openings || []), ...newOps];
        }
        if (selectedPropIds.length > 0) {
          const newProps = (prev.props || [])
            .filter((pr) => selectedPropIds.includes(pr.id))
            .map((pr, idx) => {
              const id = `prop_${pr.propType}_${stamp}_${idx}`;
              nextSel.push({ kind: 'prop', id });
              return { ...pr, id, xPct: Math.min(95, (pr.xPct ?? 50) + 4), yPct: Math.min(95, (pr.yPct ?? 50) + 4) };
            });
          next.props = [...(prev.props || []), ...newProps];
        }
        if (selectedSubLineIds.length > 0) {
          const newSub = (prev.subLines || [])
            .filter((sl) => selectedSubLineIds.includes(sl.id))
            .map((sl, idx) => {
              const id = `sub_${sl.lineType}_${stamp}_${idx}`;
              nextSel.push({ kind: 'subline', id });
              return { ...sl, id, x1Pct: Math.min(98, sl.x1Pct + 4), y1Pct: Math.min(98, sl.y1Pct + 4), x2Pct: Math.min(98, sl.x2Pct + 4), y2Pct: Math.min(98, sl.y2Pct + 4) };
            });
          next.subLines = [...(prev.subLines || []), ...newSub];
        }
        if (selectedShapeIds.length > 0) {
          const newShapes = (prev.shapes || [])
            .filter((sh) => selectedShapeIds.includes(sh.id))
            .map((sh, idx) => {
              const id = `shape_d_${stamp}_${idx}`;
              nextSel.push({ kind: 'shape', id });
              return shiftPaintShapePct({ ...sh, id }, 4, 4);
            });
          next.shapes = [...(prev.shapes || []), ...newShapes];
        }
        return next;
      });
    }
    if (nextSel.length > 0) setSelectedItems(nextSel);
  };

  const deleteSelected = () => {
    if (selectedItems.length === 0) return;
    onBeforeCommit?.();
    if (selectedRoomIds.length > 0) {
      if (onDeleteRooms) onDeleteRooms(selectedRoomIds);
      else if (onDeleteRoom) selectedRoomIds.forEach((id) => onDeleteRoom(id));
    }
    const selectedGateIds = selectedItems.filter((s) => s.kind === 'compound_gate').map((s) => s.id);
    if (selectedGateIds.length > 0 && onUpdateWallSpecs) {
      const gateSet = new Set(selectedGateIds);
      onUpdateWallSpecs((prev) => {
        const base = normalizeWallSpecs(prev);
        const nextGates = (base.compoundGates || []).filter((g) => !gateSet.has(g.id));
        return {
          ...base,
          compoundGates: nextGates,
          compoundGateWidthFt: nextGates.length > 0
            ? nextGates.reduce((sum, g) => sum + (Number(g.widthFt) || 0), 0)
            : 10,
        };
      });
    }
    const hideUtilKeys = [...new Set([...selectedSiteBoxIds, ...selectedUtilityIds])];
    if (selectedColumnIds.length > 0 || selectedOpeningIds.length > 0 || selectedPropIds.length > 0 || selectedSubLineIds.length > 0 || selectedShapeIds.length > 0 || hideUtilKeys.length > 0) {
      const colSet = new Set(selectedColumnIds);
      const opSet = new Set(selectedOpeningIds);
      const prSet = new Set(selectedPropIds);
      const slSet = new Set(selectedSubLineIds);
      const shSet = new Set(selectedShapeIds);
      patchExtras((prev) => ({
        ...prev,
        ...(colSet.size > 0 ? { columns: activeColumns.filter((c) => !colSet.has(c.id)) } : {}),
        ...(opSet.size > 0 ? { openings: (prev.openings || []).filter((o) => !opSet.has(o.id)) } : {}),
        ...(prSet.size > 0 ? { props: (prev.props || []).filter((pr) => !prSet.has(pr.id)) } : {}),
        ...(slSet.size > 0 ? { subLines: (prev.subLines || []).filter((sl) => !slSet.has(sl.id)) } : {}),
        ...(shSet.size > 0 ? { shapes: (prev.shapes || []).filter((sh) => !shSet.has(sh.id)) } : {}),
        ...(hideUtilKeys.length > 0
          ? {
              utilitiesHidden: {
                ...(prev.utilitiesHidden || {}),
                ...Object.fromEntries(hideUtilKeys.map((k) => [k, true])),
              },
            }
          : {}),
      }));
      if (selectedSiteBoxIds.includes('portico')) onUpdateSiteBox?.('portico', { visible: false });
      if (selectedSiteBoxIds.includes('parking')) onUpdateSiteBox?.('parking', { visible: false });
    }
    setSelectedItems([]);
  };

  const handleUtilityPointerDown = (e, utilKey, dragPayload) => {
    if (measureMode) return;
    if (paintTool === 'eraser') {
      e.preventDefault();
      e.stopPropagation();
      setUtilityVisible(utilKey, false);
      return;
    }
    if (paintTool) {
      startDrag(e, { type: 'paint-draw', shapeType: paintTool });
      return;
    }
    const additive = e.shiftKey || multiSelectMode;
    const alreadyIn = isItemSelected('utility', utilKey);
    if (additive) {
      e.preventDefault();
      e.stopPropagation();
      if (alreadyIn) {
        setSelectedItems((prev) => prev.filter((s) => !(s.kind === 'utility' && s.id === utilKey)));
      } else {
        setSelectedItems((prev) => [...prev, { kind: 'utility', id: utilKey }]);
      }
      return;
    }
    setSelection({ kind: 'utility', id: utilKey });
    if (dragPayload) startDrag(e, dragPayload);
    else e.stopPropagation();
  };

  const handleItemPointerDown = (e, kind, id, singleDragPayload) => {
    if (measureMode) return;
    if (paintTool === 'eraser') {
      if (kind === 'sitebox') {
        e.preventDefault();
        e.stopPropagation();
        setUtilityVisible(id, false);
      }
      return;
    }
    if (paintTool) {
      startDrag(e, { type: 'paint-draw', shapeType: paintTool });
      return;
    }
    if (shapeSculptTool && selectedRoomId) {
      startDrag(e, { type: 'room-sculpt', roomId: selectedRoomId, sculptOp: shapeSculptTool });
      return;
    }
    if (shapeSculptTool && selectedSiteBoxKey) {
      startDrag(e, { type: 'sitebox-sculpt', boxKey: selectedSiteBoxKey, sculptOp: shapeSculptTool });
      return;
    }
    if (wholePlanMode) {
      startDrag(e, { type: 'whole-build-move' });
      return;
    }
    const additive = e.shiftKey || multiSelectMode;
    const alreadyIn = isItemSelected(kind, id);
    if (additive) {
      e.preventDefault();
      e.stopPropagation();
      if (alreadyIn) {
        setSelectedItems((prev) => prev.filter((s) => !(s.kind === kind && s.id === id)));
      } else {
        setSelectedItems((prev) => [...prev, { kind, id }]);
      }
      return;
    }
    if (alreadyIn && selectedItems.length > 1) {
      startDrag(e, { type: 'group-move', groupItems: selectedItems });
      return;
    }
    setSelectedItems([{ kind, id }]);
    if (singleDragPayload) {
      startDrag(e, singleDragPayload);
    }
  };

  const buildAllFreezeMap = (excludeId) => {
    const map = {};
    resolvedRooms.forEach((r) => {
      if (r.id === excludeId) return;
      if (!r.isCustom || !Array.isArray(r.poly)) {
        map[r.id] = {
          poly: r.poly,
          customX: roundHalf(r.xFt),
          customY: roundHalf(r.yFt),
          customW: roundHalf(r.wFt),
          customH: roundHalf(r.hFt),
        };
      }
    });
    return map;
  };

  const startDrag = (e, payload) => {
    e.preventDefault();
    e.stopPropagation();
    if (payload.type !== 'marquee' && payload.type !== 'paint-draw') onBeforeCommit?.();
    const pRaw = clientToSvg(e.clientX, e.clientY);
    const pBuild = toBuildLocalSvg(pRaw);

    if (payload.type === 'paint-draw') {
      const startXPct = Math.max(1, Math.min(99, Number((((pRaw.x - plotX) / plotRectW) * 100).toFixed(2))));
      const startYPct = Math.max(1, Math.min(99, Number((((pRaw.y - plotY) / plotRectH) * 100).toFixed(2))));
      const st = payload.shapeType || paintTool || 'line';
      const baseDraft = {
        id: `draft_${Date.now()}`,
        shapeType: st,
        x1Pct: startXPct,
        y1Pct: startYPct,
        x2Pct: startXPct,
        y2Pct: startYPct,
        stroke: paintStyle.stroke,
        fill: (st === 'textbox' || st === 'callout') && paintStyle.fill === 'none' ? '#FFFBEB' : paintStyle.fill,
        fillOpacity: paintStyle.fillOpacity,
        strokeWidth: paintStyle.strokeWidth,
        lineStyle: st === 'dashed' ? 'dashed' : paintStyle.lineStyle,
        rot: 0,
        label: (st === 'textbox' || st === 'callout') ? (isTa ? 'குறிப்பு' : 'Note') : '',
        fontSize: paintStyle.fontSize || 9,
        ...(isFreehandShape(st) ? { points: [{ xPct: startXPct, yPct: startYPct }] } : {}),
      };
      setDraftShape(baseDraft);
    }

    const snapAll = {};
    const allPolys = [];
    resolvedRooms.forEach((r) => {
      snapAll[r.id] = {
        x: roundHalf(r.xFt),
        y: roundHalf(r.yFt),
        w: roundHalf(r.wFt),
        h: roundHalf(r.hFt),
        area: r.area,
        poly: r.poly.map((pt) => ({ x: pt.x, y: pt.y })),
        zone: r.liveZone,
      };
      allPolys.push({
        id: r.id,
        poly: r.poly.map((pt) => ({ x: pt.x, y: pt.y })),
      });
    });

    setSnapGuides({ v: [], h: [] });
    setSwapTargetId(null);
    setDragState({
      ...payload,
      startSvgX: pRaw.x,
      startSvgY: pRaw.y,
      startBuildSvgX: pBuild.x,
      startBuildSvgY: pBuild.y,
      startPlanRot: planRotation,
      startRotateAngle: Math.atan2(pRaw.y - bCy, pRaw.x - bCx) * (180 / Math.PI),
      startSetbacks: { ...setbacks },
      pxPerFtSnapshot: pxPerFt,
      startPlotW: plotW,
      startPlotH: plotH,
      startBuildW: buildW,
      startBuildH: buildH,
      allSnap: snapAll,
      allPolys,
      startColumns: activeColumns.map((c) => ({ ...c })),
      startOpenings: openings.map((o) => ({ ...o })),
      startProps: propsList.map((pr) => ({ ...pr })),
      startSubLines: subLines.map((sl) => ({ ...sl })),
      startShapes: shapesList.map((sh) => ({
        ...sh,
        ...(Array.isArray(sh.points) ? { points: sh.points.map((pt) => ({ ...pt })) } : {}),
      })),
      startSiteBoxes: Object.fromEntries(
        allSiteBoxes.map((sb) => [
          sb.key,
          { x: sb.xFt, y: sb.yFt, w: sb.wFt, h: sb.hFt, poly: sb.poly.map((pt) => ({ x: pt.x, y: pt.y })) },
        ])
      ),
      freezeMap: payload.roomId ? buildAllFreezeMap(payload.roomId) : buildAllFreezeMap(null),
    });
  };

  const getSnapTargets = (excludeRoomId, allSnap, bW, bH) => {
    const xs = [0, bW];
    const ys = [0, bH];
    Object.entries(allSnap || {}).forEach(([id, box]) => {
      if (id === excludeRoomId) return;
      if (Array.isArray(box.poly) && box.poly.length >= 4) {
        box.poly.forEach((pt) => {
          xs.push(pt.x);
          ys.push(pt.y);
        });
      } else {
        xs.push(box.x, box.x + box.w);
        ys.push(box.y, box.y + box.h);
      }
    });
    return { xs, ys };
  };

  const handlePointerMove = (e) => {
    if (!dragState) return;
    e.preventDefault();
    const p = clientToSvg(e.clientX, e.clientY);
    const pBuild = dragState.startPlanRot ? rotatePointAround(p, bCx, bCy, -dragState.startPlanRot) : p;
    const rawDxFt = (p.x - dragState.startSvgX) / dragState.pxPerFtSnapshot;
    const rawDyFt = (p.y - dragState.startSvgY) / dragState.pxPerFtSnapshot;
    const rawBuildDxFt = (pBuild.x - (dragState.startBuildSvgX ?? dragState.startSvgX)) / dragState.pxPerFtSnapshot;
    const rawBuildDyFt = (pBuild.y - (dragState.startBuildSvgY ?? dragState.startSvgY)) / dragState.pxPerFtSnapshot;
    const dxFtInt = Math.round(rawDxFt);
    const dyFtInt = Math.round(rawDyFt);

    // 0A. Marquee Drag-Box Multi-Selection
    if (dragState.type === 'marquee') {
      const mx = Math.min(dragState.startSvgX, p.x);
      const my = Math.min(dragState.startSvgY, p.y);
      const mw = Math.abs(p.x - dragState.startSvgX);
      const mh = Math.abs(p.y - dragState.startSvgY);
      setMarqueeBox({ x: mx, y: my, w: mw, h: mh });
      return;
    }

    // 0A1. Live MS Paint Shape / Arrow / Freehand Pencil Draw
    if (dragState.type === 'paint-draw') {
      const st = dragState.shapeType || 'line';
      let curX = p.x;
      let curY = p.y;
      if (isLineLikeShape(st) && e.shiftKey) {
        const sn = snapLineAngle(dragState.startSvgX, dragState.startSvgY, p.x, p.y);
        curX = sn.x;
        curY = sn.y;
      } else if (!isLineLikeShape(st) && !isFreehandShape(st) && e.shiftKey) {
        const dx = p.x - dragState.startSvgX;
        const dy = p.y - dragState.startSvgY;
        const side = Math.max(Math.abs(dx), Math.abs(dy));
        curX = dragState.startSvgX + Math.sign(dx || 1) * side;
        curY = dragState.startSvgY + Math.sign(dy || 1) * side;
      }
      const xPct = Math.max(1, Math.min(99, Number((((curX - plotX) / plotRectW) * 100).toFixed(2))));
      const yPct = Math.max(1, Math.min(99, Number((((curY - plotY) / plotRectH) * 100).toFixed(2))));
      setDraftShape((prev) => {
        if (!prev) return prev;
        if (isFreehandShape(st)) {
          const pts = Array.isArray(prev.points) ? prev.points : [];
          const last = pts[pts.length - 1];
          if (last && Math.hypot(xPct - last.xPct, yPct - last.yPct) < 0.35) return prev;
          return { ...prev, points: [...pts, { xPct, yPct }] };
        }
        return { ...prev, x2Pct: xPct, y2Pct: yPct };
      });
      return;
    }

    // 0A1b. Move Existing Paint Shape / Symbol
    if (dragState.type === 'shape-move') {
      const dPlotXPct = (rawDxFt / Math.max(1, dragState.startPlotW)) * 100;
      const dPlotYPct = (rawDyFt / Math.max(1, dragState.startPlotH)) * 100;
      const baseShapes = Array.isArray(dragState.startShapes) ? dragState.startShapes : shapesList;
      patchExtras((prev) => ({
        ...prev,
        shapes: baseShapes.map((sh) => (sh.id === dragState.shapeId ? shiftPaintShapePct(sh, dPlotXPct, dPlotYPct) : sh)),
      }));
      return;
    }

    // 0A1c. Resize / Endpoint Handle Drag for Paint Shape or Symbol
    if (dragState.type === 'shape-handle') {
      const baseShapes = Array.isArray(dragState.startShapes) ? dragState.startShapes : shapesList;
      const orig = baseShapes.find((sh) => sh.id === dragState.shapeId);
      if (!orig) return;
      const hType = dragState.handle;
      let curX = p.x;
      let curY = p.y;
      if ((hType === 'p1' || hType === 'p2') && e.shiftKey) {
        const anchorXPct = hType === 'p1' ? orig.x2Pct : orig.x1Pct;
        const anchorYPct = hType === 'p1' ? orig.y2Pct : orig.y1Pct;
        const ax = plotX + (anchorXPct / 100) * plotRectW;
        const ay = plotY + (anchorYPct / 100) * plotRectH;
        const sn = snapLineAngle(ax, ay, p.x, p.y);
        curX = sn.x;
        curY = sn.y;
      }
      const xPct = Math.max(1, Math.min(99, Number((((curX - plotX) / plotRectW) * 100).toFixed(2))));
      const yPct = Math.max(1, Math.min(99, Number((((curY - plotY) / plotRectH) * 100).toFixed(2))));
      patchExtras((prev) => ({
        ...prev,
        shapes: baseShapes.map((sh) => {
          if (sh.id !== dragState.shapeId) return sh;
          if (hType === 'p1') return { ...sh, x1Pct: xPct, y1Pct: yPct };
          if (hType === 'p2') return { ...sh, x2Pct: xPct, y2Pct: yPct };
          const b = getPaintShapeBoundsPct(sh);
          let nx1 = b.x1, ny1 = b.y1, nx2 = b.x2, ny2 = b.y2;
          if (hType === 'NW' || hType === 'SW') nx1 = Math.min(nx2 - 1.5, xPct);
          if (hType === 'NE' || hType === 'SE') nx2 = Math.max(nx1 + 1.5, xPct);
          if (hType === 'NW' || hType === 'NE') ny1 = Math.min(ny2 - 1.5, yPct);
          if (hType === 'SW' || hType === 'SE') ny2 = Math.max(ny1 + 1.5, yPct);
          return { ...sh, x1Pct: nx1, y1Pct: ny1, x2Pct: nx2, y2Pct: ny2 };
        }),
      }));
      return;
    }

    // 0A2. Direct Shape Sculpt (+ Extend / - Cut Rectangle Boolean Drag for L, T, U, Any Shape!)
    if (dragState.type === 'room-sculpt') {
      const x1 = Math.max(0, Math.min(dragState.startBuildW, roundHalf((dragState.startBuildSvgX - bX) / dragState.pxPerFtSnapshot)));
      const y1 = Math.max(0, Math.min(dragState.startBuildH, roundHalf((dragState.startBuildSvgY - bY) / dragState.pxPerFtSnapshot)));
      const x2 = Math.max(0, Math.min(dragState.startBuildW, roundHalf((pBuild.x - bX) / dragState.pxPerFtSnapshot)));
      const y2 = Math.max(0, Math.min(dragState.startBuildH, roundHalf((pBuild.y - bY) / dragState.pxPerFtSnapshot)));
      setSculptRect({ x1, y1, x2, y2, space: 'build' });
      return;
    }
    if (dragState.type === 'sitebox-sculpt') {
      const x1 = Math.max(0, Math.min(dragState.startPlotW, roundHalf((dragState.startSvgX - plotX) / dragState.pxPerFtSnapshot)));
      const y1 = Math.max(0, Math.min(dragState.startPlotH, roundHalf((dragState.startSvgY - plotY) / dragState.pxPerFtSnapshot)));
      const x2 = Math.max(0, Math.min(dragState.startPlotW, roundHalf((p.x - plotX) / dragState.pxPerFtSnapshot)));
      const y2 = Math.max(0, Math.min(dragState.startPlotH, roundHalf((p.y - plotY) / dragState.pxPerFtSnapshot)));
      setSculptRect({ x1, y1, x2, y2, space: 'plot' });
      return;
    }

    // 0B. Whole Building Move Inside Plot (Updates all 4 Setbacks live!)
    if (dragState.type === 'whole-build-move' && onUpdateSetbacks) {
      const maxW = Math.max(0, dragState.startPlotW - dragState.startBuildW);
      const maxN = Math.max(0, dragState.startPlotH - dragState.startBuildH);
      const nextWest = Math.max(0, Math.min(maxW, roundHalf((Number(dragState.startSetbacks?.west) || 0) + rawDxFt)));
      const nextNorth = Math.max(0, Math.min(maxN, roundHalf((Number(dragState.startSetbacks?.north) || 0) + rawDyFt)));
      onUpdateSetbacks({
        enabled: true,
        west: nextWest,
        east: roundHalf(Math.max(0, maxW - nextWest)),
        north: nextNorth,
        south: roundHalf(Math.max(0, maxN - nextNorth)),
      });
      return;
    }

    // 0C. Whole Building Free-Angle Rotate Handle Drag (Shift snaps to 15° increments!)
    if (dragState.type === 'whole-build-rotate') {
      const curAngle = Math.atan2(p.y - bCy, p.x - bCx) * (180 / Math.PI);
      let nextDeg = (dragState.startPlanRot || 0) + (curAngle - dragState.startRotateAngle);
      if (e.shiftKey) nextDeg = Math.round(nextDeg / 15) * 15;
      else nextDeg = Math.round(nextDeg);
      const norm = ((nextDeg % 360) + 360) % 360;
      patchExtras((prev) => ({ ...prev, planRotation: norm }));
      return;
    }

    // 0D. Multi-Select Group Move (Moves ALL selected rooms, pillars, openings, props & sublines together!)
    if (dragState.type === 'group-move') {
      const gItems = dragState.groupItems || [];
      const gRoomIds = gItems.filter((s) => s.kind === 'room').map((s) => s.id);
      const gColIds = new Set(gItems.filter((s) => s.kind === 'column').map((s) => s.id));
      const gOpIds = new Set(gItems.filter((s) => s.kind === 'opening').map((s) => s.id));
      const gPropIds = new Set(gItems.filter((s) => s.kind === 'prop').map((s) => s.id));
      const gSubIds = new Set(gItems.filter((s) => s.kind === 'subline').map((s) => s.id));
      const gShapeIds = new Set(gItems.filter((s) => s.kind === 'shape').map((s) => s.id));
      const gSiteBoxIds = gItems.filter((s) => s.kind === 'sitebox').map((s) => s.id);

      if (gSiteBoxIds.length > 0 && dragState.startSiteBoxes) {
        gSiteBoxIds.forEach((bk) => {
          const snap = dragState.startSiteBoxes[bk];
          if (!snap) return;
          const sdx = Math.max(-snap.x, Math.min(dragState.startPlotW - (snap.x + snap.w), roundHalf(rawDxFt)));
          const sdy = Math.max(-snap.y, Math.min(dragState.startPlotH - (snap.y + snap.h), roundHalf(rawDyFt)));
          const movedPoly = snap.poly.map((pt) => ({
            x: Math.max(0, Math.min(dragState.startPlotW, roundHalf(pt.x + sdx))),
            y: Math.max(0, Math.min(dragState.startPlotH, roundHalf(pt.y + sdy))),
          }));
          commitSiteBoxPoly(bk, movedPoly);
        });
      }

      let shiftBuildX = roundHalf(rawBuildDxFt);
      let shiftBuildY = roundHalf(rawBuildDyFt);

      if (gRoomIds.length > 0 && onUpdateRooms) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        gRoomIds.forEach((rid) => {
          const snap = dragState.allSnap[rid];
          if (!snap) return;
          if (snap.x < minX) minX = snap.x;
          if (snap.y < minY) minY = snap.y;
          if (snap.x + snap.w > maxX) maxX = snap.x + snap.w;
          if (snap.y + snap.h > maxY) maxY = snap.y + snap.h;
        });
        shiftBuildX = Math.max(-minX, Math.min(dragState.startBuildW - maxX, shiftBuildX));
        shiftBuildY = Math.max(-minY, Math.min(dragState.startBuildH - maxY, shiftBuildY));

        const patches = { ...dragState.freezeMap };
        gRoomIds.forEach((rid) => {
          const snap = dragState.allSnap[rid];
          if (!snap) return;
          const basePoly = snap.poly || rectToPoly(snap.x, snap.y, snap.w, snap.h);
          const movedPoly = basePoly.map((pt) => ({
            x: Math.max(0, Math.min(dragState.startBuildW, roundHalf(pt.x + shiftBuildX))),
            y: Math.max(0, Math.min(dragState.startBuildH, roundHalf(pt.y + shiftBuildY))),
          }));
          const nb = getPolyBounds(movedPoly);
          const lp = getPolyLabelPoint(movedPoly);
          patches[rid] = {
            poly: movedPoly,
            customX: nb.x,
            customY: nb.y,
            customW: nb.w,
            customH: nb.h,
            length: nb.w,
            breadth: nb.h,
            area: Math.round(getPolyArea(movedPoly)),
            zone: zoneFromCenterPct((lp.x / Math.max(1, dragState.startBuildW)) * 100, (lp.y / Math.max(1, dragState.startBuildH)) * 100),
          };
        });
        onUpdateRooms(patches);
      }

      if (gColIds.size > 0 || gOpIds.size > 0 || gPropIds.size > 0 || gSubIds.size > 0 || gShapeIds.size > 0) {
        const dBuildXPct = (shiftBuildX / Math.max(1, dragState.startBuildW)) * 100;
        const dBuildYPct = (shiftBuildY / Math.max(1, dragState.startBuildH)) * 100;
        const dPlotXPct = (rawDxFt / Math.max(1, dragState.startPlotW)) * 100;
        const dPlotYPct = (rawDyFt / Math.max(1, dragState.startPlotH)) * 100;
        patchExtras((prev) => ({
          ...prev,
          ...(gColIds.size > 0
            ? {
                columns: (dragState.startColumns || activeColumns).map((c) =>
                  gColIds.has(c.id)
                    ? {
                        ...c,
                        xPct: Math.max(0, Math.min(100, Number(((c.xPct ?? 0) + dBuildXPct).toFixed(2)))),
                        yPct: Math.max(0, Math.min(100, Number(((c.yPct ?? 0) + dBuildYPct).toFixed(2)))),
                      }
                    : c
                ),
              }
            : {}),
          ...(gOpIds.size > 0
            ? {
                openings: (dragState.startOpenings || openings).map((o) =>
                  gOpIds.has(o.id)
                    ? {
                        ...o,
                        xPct: Math.max(0, Math.min(100, Number(((o.xPct ?? 50) + dBuildXPct).toFixed(1)))),
                        yPct: Math.max(0, Math.min(100, Number(((o.yPct ?? 50) + dBuildYPct).toFixed(1)))),
                      }
                    : o
                ),
              }
            : {}),
          ...(gPropIds.size > 0
            ? {
                props: (dragState.startProps || propsList).map((pr) =>
                  gPropIds.has(pr.id)
                    ? {
                        ...pr,
                        xPct: Math.max(2, Math.min(98, Number(((pr.xPct ?? 50) + dPlotXPct).toFixed(1)))),
                        yPct: Math.max(2, Math.min(98, Number(((pr.yPct ?? 50) + dPlotYPct).toFixed(1)))),
                      }
                    : pr
                ),
              }
            : {}),
          ...(gSubIds.size > 0
            ? {
                subLines: (dragState.startSubLines || subLines).map((sl) =>
                  gSubIds.has(sl.id)
                    ? {
                        ...sl,
                        x1Pct: Math.max(1, Math.min(99, Number((sl.x1Pct + dPlotXPct).toFixed(1)))),
                        y1Pct: Math.max(1, Math.min(99, Number((sl.y1Pct + dPlotYPct).toFixed(1)))),
                        x2Pct: Math.max(1, Math.min(99, Number((sl.x2Pct + dPlotXPct).toFixed(1)))),
                        y2Pct: Math.max(1, Math.min(99, Number((sl.y2Pct + dPlotYPct).toFixed(1)))),
                      }
                    : sl
                ),
              }
            : {}),
          ...(gShapeIds.size > 0
            ? {
                shapes: (dragState.startShapes || shapesList).map((sh) =>
                  gShapeIds.has(sh.id) ? shiftPaintShapePct(sh, dPlotXPct, dPlotYPct) : sh
                ),
              }
            : {}),
        }));
      }
      return;
    }

    // 1. Plot & Build Outer Walls
    if (dragState.type === 'plot-east' && onUpdatePlotSize) {
      onUpdatePlotSize(Math.max(Math.max(15, dragState.startBuildW + 2), Math.min(300, dragState.startPlotW + dxFtInt)), dragState.startPlotH);
      return;
    }
    if (dragState.type === 'plot-south' && onUpdatePlotSize) {
      onUpdatePlotSize(dragState.startPlotW, Math.max(Math.max(15, dragState.startBuildH + 2), Math.min(300, dragState.startPlotH + dyFtInt)));
      return;
    }
    if (dragState.type === 'build-east' && onUpdateBuildSize) {
      onUpdateBuildSize(Math.max(12, Math.min(dragState.startPlotW - 2, dragState.startBuildW + Math.round(rawBuildDxFt))), dragState.startBuildH);
      return;
    }
    if (dragState.type === 'build-west' && onUpdateBuildSize) {
      onUpdateBuildSize(Math.max(12, Math.min(dragState.startPlotW - 2, dragState.startBuildW - Math.round(rawBuildDxFt))), dragState.startBuildH);
      return;
    }
    if (dragState.type === 'build-south' && onUpdateBuildSize) {
      onUpdateBuildSize(dragState.startBuildW, Math.max(12, Math.min(dragState.startPlotH - 2, dragState.startBuildH + Math.round(rawBuildDyFt))));
      return;
    }
    if (dragState.type === 'build-north' && onUpdateBuildSize) {
      onUpdateBuildSize(dragState.startBuildW, Math.max(12, Math.min(dragState.startPlotH - 2, dragState.startBuildH - Math.round(rawBuildDyFt))));
      return;
    }

    // 1b. Compound Gate sliding smoothly along its plot boundary wall
    if (dragState.type === 'compound-gate-drag') {
      const isHoriz = dragState.gateSide === 'N' || dragState.gateSide === 'S';
      const deltaFt = isHoriz ? dxFt : dyFt;
      const sideLen = getCompoundSideLen(dragState.gateSide);
      const maxOff = Math.max(0.5, sideLen - (Number(dragState.gateWidthFt) || 10) - 0.5);
      const nextOff = Math.max(0.5, Math.min(maxOff, Math.round((dragState.startOffsetFt + deltaFt) * 2) / 2));
      updateCompoundGate(dragState.gateId, { offsetFt: nextOff }, false);
      return;
    }

    // 2. Utility Markers (BORE / SUMP / SEPTIC / OHT)
    if (dragState.type === 'utility-drag') {
      const isOht = dragState.utilKey === 'oht';
      const refPt = isOht ? pBuild : p;
      const refX = isOht ? bX : plotX;
      const refY = isOht ? bY : plotY;
      const refW = isOht ? bRectW : plotRectW;
      const refH = isOht ? bRectH : plotRectH;
      const xPct = Math.max(3, Math.min(97, Number((((refPt.x - refX) / refW) * 100).toFixed(1))));
      const yPct = Math.max(3, Math.min(97, Number((((refPt.y - refY) / refH) * 100).toFixed(1))));
      patchExtras((prev) => ({
        ...prev,
        utilitiesPos: { ...(prev.utilitiesPos || {}), [dragState.utilKey]: { xPct, yPct } },
      }));
      if (onUpdateUtilityDir && dragState.utilKey !== 'sump') {
        const newDir = zoneFromCenterPct(xPct, yPct);
        const mapKey = dragState.utilKey === 'borewell' ? 'borewell' : dragState.utilKey === 'septic' ? 'toilet' : 'overhead_tank';
        if (newDir !== 'C') onUpdateUtilityDir(mapKey, newDir);
      }
      return;
    }

    // 3. Site Boxes (Portico, Parking, External Stairs) — Polygon Move, Sub-Edge L/T/U Drag & 4-Corner Resize + Live Header Sync!
    if (dragState.type === 'sitebox-drag' || dragState.type === 'sitebox-edge' || dragState.type === 'sitebox-corner') {
      const snap = dragState.startSiteBoxes?.[dragState.boxKey];
      if (!snap) return;

      if (dragState.type === 'sitebox-drag') {
        const sdx = Math.max(-snap.x, Math.min(dragState.startPlotW - (snap.x + snap.w), roundHalf(rawDxFt)));
        const sdy = Math.max(-snap.y, Math.min(dragState.startPlotH - (snap.y + snap.h), roundHalf(rawDyFt)));
        const movedPoly = snap.poly.map((pt) => ({
          x: Math.max(0, Math.min(dragState.startPlotW, roundHalf(pt.x + sdx))),
          y: Math.max(0, Math.min(dragState.startPlotH, roundHalf(pt.y + sdy))),
        }));
        commitSiteBoxPoly(dragState.boxKey, movedPoly);
        return;
      }

      if (dragState.type === 'sitebox-corner') {
        let x1 = snap.x;
        let y1 = snap.y;
        let x2 = snap.x + snap.w;
        let y2 = snap.y + snap.h;
        const c = dragState.corner;
        if (c === 'NW' || c === 'SW') x1 = Math.max(0, Math.min(x2 - 2.5, roundHalf(snap.x + rawDxFt)));
        if (c === 'NE' || c === 'SE') x2 = Math.max(x1 + 2.5, Math.min(dragState.startPlotW, roundHalf(snap.x + snap.w + rawDxFt)));
        if (c === 'NW' || c === 'NE') y1 = Math.max(0, Math.min(y2 - 2.5, roundHalf(snap.y + rawDyFt)));
        if (c === 'SW' || c === 'SE') y2 = Math.max(y1 + 2.5, Math.min(dragState.startPlotH, roundHalf(snap.y + snap.h + rawDyFt)));
        const scaleX = (x2 - x1) / Math.max(0.5, snap.w);
        const scaleY = (y2 - y1) / Math.max(0.5, snap.h);
        const scaledPoly = snap.poly.map((pt) => ({
          x: Math.max(0, Math.min(dragState.startPlotW, roundHalf(x1 + (pt.x - snap.x) * scaleX))),
          y: Math.max(0, Math.min(dragState.startPlotH, roundHalf(y1 + (pt.y - snap.y) * scaleY))),
        }));
        commitSiteBoxPoly(dragState.boxKey, scaledPoly);
        return;
      }

      // sitebox-edge: supports partial-wall L/T/U dragging using dragRoomEdgePolygon in plot coordinates!
      const isV = dragState.orientation === 'V';
      const targetCoord = isV
        ? Math.max(0, Math.min(dragState.startPlotW, roundHalf(dragState.startCoord + rawDxFt)))
        : Math.max(0, Math.min(dragState.startPlotH, roundHalf(dragState.startCoord + rawDyFt)));

      if (Math.abs(targetCoord - dragState.startCoord) < 0.25) {
        commitSiteBoxPoly(dragState.boxKey, snap.poly);
        return;
      }

      const sbPolyUpdates = dragRoomEdgePolygon({
        rooms: [{ id: dragState.boxKey, poly: snap.poly }],
        roomId: dragState.boxKey,
        edgeIdx: dragState.edgeIdx,
        targetCoord,
        buildW: dragState.startPlotW,
        buildH: dragState.startPlotH,
        mode: 'independent',
        spanStart: dragState.spanStart,
        spanEnd: dragState.spanEnd,
      });
      if (sbPolyUpdates?.[dragState.boxKey]?.poly) {
        commitSiteBoxPoly(dragState.boxKey, sbPolyUpdates[dragState.boxKey].poly);
      }
      return;
    }

    // 4. Main Wiring/Plumbing Nodes & Draggable Electrical (JB, SB, Lights, Fan, 16A) + Plumbing (WC, SH, WB, GY, SINK, RO, IC) Nodes
    if (dragState.type === 'mep-node') {
      const minP = dragState.isOutside ? -14 : 0.5;
      const maxP = dragState.isOutside ? 114 : 99.5;
      const xPct = Math.max(minP, Math.min(maxP, Number((((pBuild.x - bX) / bRectW) * 100).toFixed(1))));
      const yPct = Math.max(minP, Math.min(maxP, Number((((pBuild.y - bY) / bRectH) * 100).toFixed(1))));
      patchExtras((prev) => ({
        ...prev,
        mepOverrides: {
          ...(prev.mepOverrides || {}),
          [dragState.mepKey]: { ...(prev.mepOverrides?.[dragState.mepKey] || {}), xPct, yPct },
        },
      }));
      return;
    }

    if (dragState.type === 'wiring-node') {
      const inBuild = dragState.nodeKey === 'db' || dragState.nodeKey === 'elecNode';
      const refPt = inBuild ? pBuild : p;
      const refX = inBuild ? bX : plotX;
      const refY = inBuild ? bY : plotY;
      const refW = inBuild ? bRectW : plotRectW;
      const refH = inBuild ? bRectH : plotRectH;
      const xPct = Math.max(2, Math.min(98, Number((((refPt.x - refX) / refW) * 100).toFixed(1))));
      const yPct = Math.max(2, Math.min(98, Number((((refPt.y - refY) / refH) * 100).toFixed(1))));
      patchExtras((prev) => ({
        ...prev,
        wiringNodes: { ...(prev.wiringNodes || {}), [dragState.nodeKey]: { xPct, yPct } },
      }));
      return;
    }

    // 5. Sub-Wiring / Sub-Plumbing Endpoint Drag
    if (dragState.type === 'subline-end') {
      const xPct = Math.max(1, Math.min(99, Number((((p.x - plotX) / plotRectW) * 100).toFixed(1))));
      const yPct = Math.max(1, Math.min(99, Number((((p.y - plotY) / plotRectH) * 100).toFixed(1))));
      patchExtras((prev) => ({
        ...prev,
        subLines: (prev.subLines || []).map((sl) =>
          sl.id === dragState.lineId
            ? (dragState.end === 1 ? { ...sl, x1Pct: xPct, y1Pct: yPct } : { ...sl, x2Pct: xPct, y2Pct: yPct })
            : sl
        ),
      }));
      return;
    }

    // 6. Openings (Doors / Windows / Vents)
    if (dragState.type === 'opening-drag') {
      const xPct = Math.max(0, Math.min(100, Number((((pBuild.x - bX) / bRectW) * 100).toFixed(1))));
      const yPct = Math.max(0, Math.min(100, Number((((pBuild.y - bY) / bRectH) * 100).toFixed(1))));
      const sx = xPct < 3 ? 0 : xPct > 97 ? 100 : xPct;
      const sy = yPct < 3 ? 0 : yPct > 97 ? 100 : yPct;
      patchExtras((prev) => ({
        ...prev,
        openings: (prev.openings || []).map((o) => (o.id === dragState.openingId ? { ...o, xPct: sx, yPct: sy } : o)),
      }));
      return;
    }

    // 7. Props (Cars, Bikes, Custom Labels)
    if (dragState.type === 'prop-drag') {
      const xPct = Math.max(2, Math.min(98, Number((((p.x - plotX) / plotRectW) * 100).toFixed(1))));
      const yPct = Math.max(2, Math.min(98, Number((((p.y - plotY) / plotRectH) * 100).toFixed(1))));
      patchExtras((prev) => ({
        ...prev,
        props: (prev.props || []).map((pr) => (pr.id === dragState.propId ? { ...pr, xPct, yPct } : pr)),
      }));
      return;
    }

    // 7B. Movable RCC Structural Pillar Drag (snaps gently to perimeter & room walls!)
    if (dragState.type === 'column-drag') {
      let colXFt = Math.max(0, Math.min(dragState.startBuildW, roundHalf((pBuild.x - bX) / dragState.pxPerFtSnapshot)));
      let colYFt = Math.max(0, Math.min(dragState.startBuildH, roundHalf((pBuild.y - bY) / dragState.pxPerFtSnapshot)));
      const { xs: colSnapXs, ys: colSnapYs } = getSnapTargets(null, dragState.allSnap, dragState.startBuildW, dragState.startBuildH);
      const vGuides = [];
      const hGuides = [];
      for (const tx of colSnapXs) {
        if (Math.abs(colXFt - tx) <= 0.65) { colXFt = tx; vGuides.push(tx); break; }
      }
      for (const ty of colSnapYs) {
        if (Math.abs(colYFt - ty) <= 0.65) { colYFt = ty; hGuides.push(ty); break; }
      }
      setSnapGuides({ v: vGuides, h: hGuides });
      const xPct = Number(((colXFt / Math.max(1, dragState.startBuildW)) * 100).toFixed(2));
      const yPct = Number(((colYFt / Math.max(1, dragState.startBuildH)) * 100).toFixed(2));
      const baseCols = Array.isArray(dragState.startColumns) ? dragState.startColumns : activeColumns;
      patchExtras((prev) => ({
        ...prev,
        columns: baseCols.map((c) => (c.id === dragState.colId ? { ...c, xPct, yPct } : c)),
      }));
      return;
    }

    // 8. Interior Room Move (preserves arbitrary L/T/U polygon shape!), Corner Resize & Partial-Wall Boolean Polygon Edge Drag
    const SNAP_TOL = 0.75;
    const { xs, ys } = getSnapTargets(dragState.roomId, dragState.allSnap, dragState.startBuildW, dragState.startBuildH);

    if (dragState.type === 'room-corner' && onUpdateRooms) {
      const snap = dragState.allSnap[dragState.roomId];
      if (!snap) return;
      let x1 = snap.x;
      let y1 = snap.y;
      let x2 = snap.x + snap.w;
      let y2 = snap.y + snap.h;
      const c = dragState.corner;
      if (c === 'NW' || c === 'SW') x1 = Math.max(0, Math.min(x2 - 2.5, roundHalf(snap.x + rawBuildDxFt)));
      if (c === 'NE' || c === 'SE') x2 = Math.max(x1 + 2.5, Math.min(dragState.startBuildW, roundHalf(snap.x + snap.w + rawBuildDxFt)));
      if (c === 'NW' || c === 'NE') y1 = Math.max(0, Math.min(y2 - 2.5, roundHalf(snap.y + rawBuildDyFt)));
      if (c === 'SW' || c === 'SE') y2 = Math.max(y1 + 2.5, Math.min(dragState.startBuildH, roundHalf(snap.y + snap.h + rawBuildDyFt)));
      const nw = roundHalf(x2 - x1);
      const nh = roundHalf(y2 - y1);
      const scaleX = nw / Math.max(0.5, snap.w);
      const scaleY = nh / Math.max(0.5, snap.h);
      const basePoly = snap.poly || rectToPoly(snap.x, snap.y, snap.w, snap.h);
      const scaledPoly = basePoly.map((pt) => ({
        x: Math.max(0, Math.min(dragState.startBuildW, roundHalf(x1 + (pt.x - snap.x) * scaleX))),
        y: Math.max(0, Math.min(dragState.startBuildH, roundHalf(y1 + (pt.y - snap.y) * scaleY))),
      }));
      const lp = getPolyLabelPoint(scaledPoly);
      const z = zoneFromCenterPct((lp.x / Math.max(1, dragState.startBuildW)) * 100, (lp.y / Math.max(1, dragState.startBuildH)) * 100);
      onUpdateRooms({
        ...dragState.freezeMap,
        [dragState.roomId]: {
          poly: scaledPoly,
          customX: roundHalf(x1),
          customY: roundHalf(y1),
          customW: nw,
          customH: nh,
          length: nw,
          breadth: nh,
          area: Math.round(getPolyArea(scaledPoly)),
          zone: z,
        },
      });
      return;
    }

    if (dragState.type === 'room-move' && onUpdateRooms) {
      const w = dragState.startWFt;
      const h = dragState.startHFt;
      const dWs = normalizeWallSpecs(wallSpecs);
      const dDims = computeOuterWallDesignDims(dragState.startBuildW, dragState.startBuildH, dWs);
      const minX = dDims.innerMinX;
      const maxX = Math.max(minX, dDims.innerMaxX - w);
      const minY = dDims.innerMinY;
      const maxY = Math.max(minY, dDims.innerMaxY - h);
      const defWallFt = (Number(dWs.defaultInnerIn) || 4.5) / 12;

      let nextX = Math.max(minX, Math.min(maxX, roundHalf(dragState.startXFt + rawBuildDxFt)));
      let nextY = Math.max(minY, Math.min(maxY, roundHalf(dragState.startYFt + rawBuildDyFt)));

      // Wall-aware snapping: snaps to inner face of outer walls AND to neighbor room ± exact partition wall thickness (4.5" / 9")
      const vGuides = [];
      const hGuides = [];
      let bestDx = SNAP_TOL + 1, snappedX = nextX, guideX = null;
      const snapToOuterX = [minX, dDims.innerMaxX];
      for (const tx of snapToOuterX) {
        if (Math.abs(nextX - tx) < bestDx) { bestDx = Math.abs(nextX - tx); snappedX = tx; guideX = tx; }
        if (Math.abs(nextX + w - tx) < bestDx) { bestDx = Math.abs(nextX + w - tx); snappedX = tx - w; guideX = tx; }
      }
      Object.entries(dragState.allSnap || {}).forEach(([otherId, ob]) => {
        if (otherId === dragState.roomId) return;
        const pKey = getSharedWallPairKey(dragState.roomId, otherId);
        const wFt = dWs.sharedWalls[pKey] !== undefined ? Number(dWs.sharedWalls[pKey]) / 12 : defWallFt;
        // Moving room West edge placed East of other room (+ wFt wall gap)
        const txRight = Number((ob.x + ob.w + wFt).toFixed(4));
        if (Math.abs(nextX - txRight) < bestDx) { bestDx = Math.abs(nextX - txRight); snappedX = txRight; guideX = txRight; }
        // Moving room East edge placed West of other room (- wFt wall gap)
        const txLeft = Number((ob.x - wFt - w).toFixed(4));
        if (Math.abs(nextX - txLeft) < bestDx) { bestDx = Math.abs(nextX - txLeft); snappedX = txLeft; guideX = Number((ob.x - wFt).toFixed(4)); }
        // Flush alignment with other room's X edge (same column stack)
        if (Math.abs(nextX - ob.x) < bestDx) { bestDx = Math.abs(nextX - ob.x); snappedX = ob.x; guideX = ob.x; }
      });
      if (bestDx <= SNAP_TOL) { nextX = Math.max(minX, Math.min(maxX, snappedX)); if (guideX !== null) vGuides.push(guideX); }

      let bestDy = SNAP_TOL + 1, snappedY = nextY, guideY = null;
      const snapToOuterY = [minY, dDims.innerMaxY];
      for (const ty of snapToOuterY) {
        if (Math.abs(nextY - ty) < bestDy) { bestDy = Math.abs(nextY - ty); snappedY = ty; guideY = ty; }
        if (Math.abs(nextY + h - ty) < bestDy) { bestDy = Math.abs(nextY + h - ty); snappedY = ty - h; guideY = ty; }
      }
      Object.entries(dragState.allSnap || {}).forEach(([otherId, ob]) => {
        if (otherId === dragState.roomId) return;
        const pKey = getSharedWallPairKey(dragState.roomId, otherId);
        const wFt = dWs.sharedWalls[pKey] !== undefined ? Number(dWs.sharedWalls[pKey]) / 12 : defWallFt;
        // Moving room North edge placed South of other room (+ wFt wall gap)
        const tyBelow = Number((ob.y + ob.h + wFt).toFixed(4));
        if (Math.abs(nextY - tyBelow) < bestDy) { bestDy = Math.abs(nextY - tyBelow); snappedY = tyBelow; guideY = tyBelow; }
        // Moving room South edge placed North of other room (- wFt wall gap)
        const tyAbove = Number((ob.y - wFt - h).toFixed(4));
        if (Math.abs(nextY - tyAbove) < bestDy) { bestDy = Math.abs(nextY - tyAbove); snappedY = tyAbove; guideY = Number((ob.y - wFt).toFixed(4)); }
        // Flush alignment with other room's Y edge (same row)
        if (Math.abs(nextY - ob.y) < bestDy) { bestDy = Math.abs(nextY - ob.y); snappedY = ob.y; guideY = ob.y; }
      });
      if (bestDy <= SNAP_TOL) { nextY = Math.max(minY, Math.min(maxY, snappedY)); if (guideY !== null) hGuides.push(guideY); }

      setSnapGuides({ v: vGuides, h: hGuides });

      const cleanCoord = (v) => Number(v.toFixed(4));
      const shiftX = cleanCoord(nextX - dragState.startXFt);
      const shiftY = cleanCoord(nextY - dragState.startYFt);
      const startPoly = dragState.allSnap[dragState.roomId]?.poly || rectToPoly(dragState.startXFt, dragState.startYFt, w, h);
      const movedPoly = startPoly.map((pt) => ({
        x: cleanCoord(Math.max(minX, Math.min(dDims.innerMaxX, pt.x + shiftX))),
        y: cleanCoord(Math.max(minY, Math.min(dDims.innerMaxY, pt.y + shiftY))),
      }));

      const movingBox = { x: nextX, y: nextY, w, h };
      let bestSwap = null, bestRatio = 0.48;
      if (allowRoomSwap) {
        Object.entries(dragState.allSnap).forEach(([otherId, otherBox]) => {
          if (otherId === dragState.roomId || isRoomLocked(otherId)) return;
          const ov = calcOverlapArea(movingBox, otherBox);
          const minArea = Math.min(w * h, otherBox.w * otherBox.h);
          const ratio = minArea > 0 ? ov / minArea : 0;
          if (ratio > bestRatio) { bestRatio = ratio; bestSwap = otherId; }
        });
      }
      setSwapTargetId(bestSwap);

      const lblPt = getPolyLabelPoint(movedPoly);
      const liveZone = zoneFromCenterPct((lblPt.x / dragState.startBuildW) * 100, (lblPt.y / dragState.startBuildH) * 100);
      onUpdateRooms({
        ...dragState.freezeMap,
        [dragState.roomId]: {
          poly: movedPoly,
          customX: cleanCoord(nextX), customY: cleanCoord(nextY), customW: cleanCoord(w), customH: cleanCoord(h),
          length: cleanCoord(w), breadth: cleanCoord(h), zone: liveZone,
        },
      });
      return;
    }

    if (dragState.type === 'room-edge' && onUpdateRooms) {
      const isV = dragState.orientation === 'V';
      let targetCoord = isV
        ? Math.max(0, Math.min(dragState.startBuildW, roundHalf(dragState.startCoord + rawBuildDxFt)))
        : Math.max(0, Math.min(dragState.startBuildH, roundHalf(dragState.startCoord + rawBuildDyFt)));

      const vGuides = [];
      const hGuides = [];
      if (isV) {
        for (const tx of xs) {
          if (Math.abs(targetCoord - tx) <= SNAP_TOL) { targetCoord = tx; vGuides.push(tx); break; }
        }
      } else {
        for (const ty of ys) {
          if (Math.abs(targetCoord - ty) <= SNAP_TOL) { targetCoord = ty; hGuides.push(ty); break; }
        }
      }
      setSnapGuides({ v: vGuides, h: hGuides });

      const buildBaseRestoreMap = () => {
        const map = { ...dragState.freezeMap };
        Object.entries(dragState.allSnap || {}).forEach(([rId, snap]) => {
          map[rId] = {
            poly: snap.poly,
            customX: snap.x,
            customY: snap.y,
            customW: snap.w,
            customH: snap.h,
            length: snap.w,
            breadth: snap.h,
            area: snap.area,
            zone: snap.zone,
          };
        });
        return map;
      };

      if (Math.abs(targetCoord - dragState.startCoord) < 0.25) {
        onUpdateRooms(buildBaseRestoreMap());
        return;
      }

      const polyUpdates = dragRoomEdgePolygon({
        rooms: dragState.allPolys,
        roomId: dragState.roomId,
        edgeIdx: dragState.edgeIdx,
        targetCoord,
        buildW: dragState.startBuildW,
        buildH: dragState.startBuildH,
        mode: wallDragMode,
        lockedIds: lockedRoomIds,
        spanStart: dragState.spanStart,
        spanEnd: dragState.spanEnd,
      });

      if (polyUpdates) {
        const patchMap = buildBaseRestoreMap();
        Object.entries(polyUpdates).forEach(([rId, info]) => {
          const lp = getPolyLabelPoint(info.poly);
          const z = zoneFromCenterPct((lp.x / dragState.startBuildW) * 100, (lp.y / dragState.startBuildH) * 100);
          patchMap[rId] = {
            poly: info.poly,
            customX: info.bounds.x,
            customY: info.bounds.y,
            customW: info.bounds.w,
            customH: info.bounds.h,
            length: info.bounds.w,
            breadth: info.bounds.h,
            area: info.area,
            zone: z,
          };
        });
        onUpdateRooms(patchMap);
      }
    }
  };

  const endDrag = () => {
    if (dragState && dragState.type === 'paint-draw') {
      if (draftShape) {
        const st = draftShape.shapeType;
        let finalShape = null;
        if (isFreehandShape(st)) {
          if (Array.isArray(draftShape.points) && draftShape.points.length >= 2) {
            finalShape = { ...draftShape, id: `shape_fh_${Date.now().toString(36).slice(-5)}` };
          }
        } else {
          const spanX = Math.abs((draftShape.x2Pct ?? 0) - (draftShape.x1Pct ?? 0));
          const spanY = Math.abs((draftShape.y2Pct ?? 0) - (draftShape.y1Pct ?? 0));
          if (Math.hypot(spanX, spanY) >= 1.2) {
            finalShape = { ...draftShape, id: `shape_${st}_${Date.now().toString(36).slice(-5)}` };
          } else if (st === 'textbox' || st === 'callout') {
            finalShape = {
              ...draftShape,
              id: `shape_${st}_${Date.now().toString(36).slice(-5)}`,
              x2Pct: Math.min(98, Number(((draftShape.x1Pct ?? 30) + 16).toFixed(2))),
              y2Pct: Math.min(98, Number(((draftShape.y1Pct ?? 30) + (st === 'callout' ? 9 : 6)).toFixed(2))),
            };
          }
        }
        if (finalShape) {
          onBeforeCommit?.();
          patchExtras((prev) => ({
            ...prev,
            shapes: [...(Array.isArray(prev.shapes) ? prev.shapes : []), finalShape],
          }));
          setLayers((prev) => ({ ...prev, shapes: true }));
          setSelection({ kind: 'shape', id: finalShape.id });
          if (st === 'textbox' || st === 'callout') setPaintTool(null);
        }
      }
      setDraftShape(null);
      setDragState(null);
      return;
    }

    if (dragState && dragState.type === 'room-sculpt') {
      if (sculptRect && onUpdateRooms) {
        const res = sculptRoomWithRect({
          rooms: dragState.allPolys,
          roomId: dragState.roomId,
          rect: sculptRect,
          op: dragState.sculptOp || 'add',
          buildW: dragState.startBuildW,
          buildH: dragState.startBuildH,
          mode: wallDragMode,
          lockedIds: lockedRoomIds,
        });
        if (res) {
          onBeforeCommit?.();
          const patchMap = { ...dragState.freezeMap };
          Object.entries(res).forEach(([rId, info]) => {
            const lp = getPolyLabelPoint(info.poly);
            const z = zoneFromCenterPct((lp.x / dragState.startBuildW) * 100, (lp.y / dragState.startBuildH) * 100);
            patchMap[rId] = {
              poly: info.poly,
              customX: info.bounds.x,
              customY: info.bounds.y,
              customW: info.bounds.w,
              customH: info.bounds.h,
              length: info.bounds.w,
              breadth: info.bounds.h,
              area: info.area,
              zone: z,
            };
          });
          onUpdateRooms(patchMap);
        }
      }
      setSculptRect(null);
      setDragState(null);
      return;
    }

    if (dragState && dragState.type === 'sitebox-sculpt') {
      const snap = dragState.startSiteBoxes?.[dragState.boxKey];
      if (sculptRect && snap) {
        const res = sculptRoomWithRect({
          rooms: [{ id: dragState.boxKey, poly: snap.poly }],
          roomId: dragState.boxKey,
          rect: sculptRect,
          op: dragState.sculptOp || 'add',
          buildW: dragState.startPlotW,
          buildH: dragState.startPlotH,
          mode: 'independent',
        });
        if (res?.[dragState.boxKey]?.poly) {
          onBeforeCommit?.();
          commitSiteBoxPoly(dragState.boxKey, res[dragState.boxKey].poly);
        }
      }
      setSculptRect(null);
      setDragState(null);
      return;
    }

    if (dragState && dragState.type === 'marquee') {
      if (marqueeBox && (marqueeBox.w > 6 || marqueeBox.h > 6)) {
        const mx1 = marqueeBox.x;
        const my1 = marqueeBox.y;
        const mx2 = marqueeBox.x + marqueeBox.w;
        const my2 = marqueeBox.y + marqueeBox.h;
        const hits = [];
        const ptInBox = (px, py) => px >= mx1 && px <= mx2 && py >= my1 && py <= my2;
        const toCanvasPt = (pt) => (planRotation ? rotatePointAround(pt, bCx, bCy, planRotation) : pt);

        resolvedRooms.forEach((rm) => {
          const cPt = toCanvasPt({ x: rm.labelX, y: rm.labelY });
          const rPts = (rm.poly || []).map((pt) => toCanvasPt({ x: bX + pt.x * pxPerFt, y: bY + pt.y * pxPerFt }));
          const rMinX = Math.min(...rPts.map((p) => p.x));
          const rMaxX = Math.max(...rPts.map((p) => p.x));
          const rMinY = Math.min(...rPts.map((p) => p.y));
          const rMaxY = Math.max(...rPts.map((p) => p.y));
          const overlaps = rMaxX >= mx1 && rMinX <= mx2 && rMaxY >= my1 && rMinY <= my2;
          if (overlaps || ptInBox(cPt.x, cPt.y)) hits.push({ kind: 'room', id: rm.id });
        });
        if (layers.columns) {
          activeColumns.forEach((col) => {
            const pt = toCanvasPt({ x: bX + ((col.xPct ?? 0) / 100) * bRectW, y: bY + ((col.yPct ?? 0) / 100) * bRectH });
            if (ptInBox(pt.x, pt.y)) hits.push({ kind: 'column', id: col.id });
          });
        }
        openings.forEach((op) => {
          const pt = toCanvasPt({ x: bX + ((op.xPct ?? 50) / 100) * bRectW, y: bY + ((op.yPct ?? 50) / 100) * bRectH });
          if (ptInBox(pt.x, pt.y)) hits.push({ kind: 'opening', id: op.id });
        });
        if (layers.furniture) {
          propsList.forEach((pr) => {
            const px = plotX + ((pr.xPct ?? 50) / 100) * plotRectW;
            const py = plotY + ((pr.yPct ?? 50) / 100) * plotRectH;
            if (ptInBox(px, py)) hits.push({ kind: 'prop', id: pr.id });
          });
        }
        if (layers.shapes) {
          shapesList.forEach((sh) => {
            const bPct = getPaintShapeBoundsPct(sh);
            const sx1 = plotX + (bPct.x1 / 100) * plotRectW;
            const sy1 = plotY + (bPct.y1 / 100) * plotRectH;
            const sx2 = plotX + (bPct.x2 / 100) * plotRectW;
            const sy2 = plotY + (bPct.y2 / 100) * plotRectH;
            if (sx2 >= mx1 && sx1 <= mx2 && sy2 >= my1 && sy1 <= my2) {
              hits.push({ kind: 'shape', id: sh.id });
            }
          });
        }
        allSiteBoxes.forEach((sb) => {
          const overlaps = (sb.x + sb.w) >= mx1 && sb.x <= mx2 && (sb.y + sb.h) >= my1 && sb.y <= my2;
          if (overlaps || ptInBox(sb.labelX, sb.labelY)) hits.push({ kind: 'sitebox', id: sb.key });
        });
        const isGroundOrStiltMarq = activeFloorPreset === 'ground' || activeFloorPreset === 'stilt';
        if (isGroundOrStiltMarq && hasBorewell && ptInBox(borePos.x, borePos.y)) hits.push({ kind: 'utility', id: 'borewell' });
        if (isGroundOrStiltMarq && hasSump && ptInBox(sumpPos.x, sumpPos.y)) hits.push({ kind: 'utility', id: 'sump' });
        if (isGroundOrStiltMarq && hasSeptic && ptInBox(septicPos.x, septicPos.y)) hits.push({ kind: 'utility', id: 'septic' });
        if ((activeFloorPreset === 'ground' || activeFloorPreset === 'terrace') && hasOht) {
          const oPt = toCanvasPt(ohtPos);
          if (ptInBox(oPt.x, oPt.y)) hits.push({ kind: 'utility', id: 'oht' });
        }
        if (showWiring && layers.electrical && (sheetMode === 'all' || sheetMode === 'electrical') && hasDb) {
          const dPt = toCanvasPt(dbPt);
          if (ptInBox(dPt.x, dPt.y)) hits.push({ kind: 'utility', id: 'db' });
        }
        if (showWiring && layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing')) {
          if (hasWaterNode && ptInBox(waterNodePt.x, waterNodePt.y)) hits.push({ kind: 'utility', id: 'waterNode' });
          if (hasDrainNode && ptInBox(drainNodePt.x, drainNodePt.y)) hits.push({ kind: 'utility', id: 'drainNode' });
        }
        if (dragState.additive && Array.isArray(dragState.prevSelected)) {
          const merged = [...dragState.prevSelected];
          hits.forEach((h) => {
            if (!merged.some((m) => m.kind === h.kind && m.id === h.id)) merged.push(h);
          });
          setSelectedItems(merged);
        } else {
          setSelectedItems(hits);
        }
      } else if (!dragState.additive) {
        setSelectedItems([]);
      }
      setMarqueeBox(null);
      setDragState(null);
      return;
    }

    if (dragState && dragState.type === 'room-move' && swapTargetId && onUpdateRooms) {
      const origA = dragState.allSnap[dragState.roomId];
      const origB = dragState.allSnap[swapTargetId];
      if (origA && origB) {
        const lpA = getPolyLabelPoint(origB.poly || rectToPoly(origB.x, origB.y, origB.w, origB.h));
        const lpB = getPolyLabelPoint(origA.poly || rectToPoly(origA.x, origA.y, origA.w, origA.h));
        const zoneA = zoneFromCenterPct((lpA.x / dragState.startBuildW) * 100, (lpA.y / dragState.startBuildH) * 100);
        const zoneB = zoneFromCenterPct((lpB.x / dragState.startBuildW) * 100, (lpB.y / dragState.startBuildH) * 100);
        onUpdateRooms({
          ...dragState.freezeMap,
          [dragState.roomId]: { poly: origB.poly, customX: origB.x, customY: origB.y, customW: origB.w, customH: origB.h, length: roundHalf(origB.w), breadth: roundHalf(origB.h), zone: zoneA },
          [swapTargetId]: { poly: origA.poly, customX: origA.x, customY: origA.y, customW: origA.w, customH: origA.h, length: roundHalf(origA.w), breadth: roundHalf(origA.h), zone: zoneB },
        });
      }
    }
    setSnapGuides({ v: [], h: [] });
    setSwapTargetId(null);
    if (dragState) setDragState(null);
  };

  moveHandlerRef.current = handlePointerMove;
  endHandlerRef.current = endDrag;
  keyActionRef.current = {
    rotate: rotateSelected,
    del: deleteSelected,
    nudge: nudgeSelectedItems,
    selectAll: selectAllItems,
    copy: copySelectedItems,
    cut: cutSelectedItems,
    paste: pasteClipboardItems,
    dup: duplicateSelectedItems,
  };

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(clientName || 'Astrojit').replace(/\s+/g, '_')}_Vastu_CAD_${nFt}x${eFt}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      // Cap canvas pixel area <= 12M pixels so iOS Safari (16.7M limit) and Android Chrome never return blank PNGs or OOM
      const maxPixels = 12_000_000;
      const safeScale = Math.min(2.5, Math.sqrt(maxPixels / Math.max(1, svgW * svgH)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(svgW * safeScale);
      canvas.height = Math.round(svgH * safeScale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL('image/png');
      canvas.width = 0;
      canvas.height = 0;
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${String(clientName || 'Astrojit').replace(/\s+/g, '_')}_Vastu_Blueprint_${nFt}x${eFt}.png`;
      a.click();
    };
    img.src = url;
  };

  const handlePrintA3Landscape = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const letterheadHtml = buildPrintLetterheadHtml(user, isTa, window.location.origin);
    const win = window.open('', '_blank', 'width=1200,height=850');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Astrojit Vastu Blueprint — A3 Landscape</title>
      <style>
        @page { size: A3 landscape; margin: 7mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        html, body { margin: 0; padding: 0; width: 100%; height: 281mm; max-height: 281mm; overflow: hidden; background: #FFFDF8; font-family: 'Segoe UI', 'Nirmala UI', sans-serif; display: flex; flex-direction: column; align-items: center; }
        .blueprint-wrap { flex: 1; min-height: 0; width: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
        svg { max-width: 404mm; max-height: 252mm; width: auto; height: auto; }
        .no-print { display: none !important; }
      </style></head><body>${letterheadHtml}<div class="blueprint-wrap">${svgStr}</div><script>setTimeout(()=>{window.print();}, 350);</script></body></html>`);
    win.document.close();
  };

  // Helper to render polygon sub-edge handles + 4 corner handles + floating 90° Rotate button on Portico / Parking / External Stairs!
  const renderSiteBoxEdgeHandles = (box) => {
    if (wholePlanMode || box.locked || shapeSculptTool || paintTool) return null;
    const isSel = selectedSiteBoxKey === box.key;
    return (
      <g className="no-print">
        {(box.subEdges || box.edges || []).map((ed) => {
          const ex1 = plotX + ed.p1.x * pxPerFt;
          const ey1 = plotY + ed.p1.y * pxPerFt;
          const ex2 = plotX + ed.p2.x * pxPerFt;
          const ey2 = plotY + ed.p2.y * pxPerFt;
          const hx = (ex1 + ex2) / 2;
          const hy = (ey1 + ey2) / 2;
          const ek = `sb-${box.key}-${ed.subKey || `e${ed.idx}`}`;
          const isHot = hoverId === ek || (dragState?.boxKey === box.key && dragState?.edgeKey === ek);
          const cursor = ed.orientation === 'V' ? 'ew-resize' : 'ns-resize';
          return (
            <g key={ek}>
              <line
                x1={ex1} y1={ey1} x2={ex2} y2={ey2}
                stroke={isHot ? (ed.isSubSegment ? '#059669' : '#F59E0B') : 'transparent'}
                strokeWidth="7.5" opacity={isHot ? 0.85 : 1}
                style={{ cursor }}
                onMouseEnter={() => setHoverId(ek)} onMouseLeave={() => setHoverId(null)}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: box.key });
                  startDrag(e, {
                    type: 'sitebox-edge',
                    boxKey: box.key,
                    edgeIdx: ed.idx,
                    edgeKey: ek,
                    orientation: ed.orientation,
                    startCoord: ed.coord,
                    spanStart: ed.isSubSegment ? ed.start : null,
                    spanEnd: ed.isSubSegment ? ed.end : null,
                  });
                }}
              />
              {(isSel || isHot) && (
                <circle
                  cx={hx} cy={hy}
                  r={isHot ? 5 : ed.isSubSegment ? 4.2 : 3.4}
                  fill={ed.isSubSegment ? '#059669' : '#D97706'}
                  stroke="#FFFFFF" strokeWidth="1.2" pointerEvents="none"
                />
              )}
              {isSel && ed.isSubSegment && ed.len >= 2.5 && (
                <text x={hx - ed.nx * 9} y={hy - ed.ny * 7 + 2} textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#047857" pointerEvents="none">
                  {formatFtDim(ed.len)}
                </text>
              )}
            </g>
          );
        })}

        {/* 4 Corner Simultaneous W×H Resize Handles + Floating 90° Rotate & Red Delete Buttons */}
        {isSel && (
          <>
            {[
              { c: 'NW', x: box.x,         y: box.y,         cur: 'nwse-resize' },
              { c: 'NE', x: box.x + box.w, y: box.y,         cur: 'nesw-resize' },
              { c: 'SW', x: box.x,         y: box.y + box.h, cur: 'nesw-resize' },
              { c: 'SE', x: box.x + box.w, y: box.y + box.h, cur: 'nwse-resize' },
            ].map((cn) => (
              <rect
                key={`sbcn-${box.key}-${cn.c}`}
                x={cn.x - 4} y={cn.y - 4} width="8" height="8" rx="1.5"
                fill="#FFFFFF" stroke="#D97706" strokeWidth="1.7"
                style={{ cursor: cn.cur }}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: box.key });
                  startDrag(e, { type: 'sitebox-corner', boxKey: box.key, corner: cn.c });
                }}
              />
            ))}
            <g
              transform={`translate(${box.x + box.w / 2 - 9}, ${box.y - 11})`}
              style={{ cursor: 'pointer' }}
              onPointerDown={(e) => { e.stopPropagation(); transformSiteBox(box.key, 'cw'); }}
              onClick={(e) => e.stopPropagation()}
            >
              <title>{isTa ? '90° திருப்பு' : 'Rotate 90° CW'}</title>
              <circle cx="0" cy="0" r="6.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.2" />
              <text x="0" y="2.3" textAnchor="middle" fontSize="7.2" fontWeight="900" fill="#FFFFFF" pointerEvents="none">↻</text>
            </g>
            <g
              transform={`translate(${box.x + box.w / 2 + 9}, ${box.y - 11})`}
              style={{ cursor: 'pointer' }}
              onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible(box.key, false); }}
              onClick={(e) => e.stopPropagation()}
            >
              <title>{isTa ? `${box.label} நீக்கு (Tools → MEP-ல் மீண்டும் சேர்க்கலாம்)` : `Delete ${box.label} (re-add anytime from Tools → MEP)`}</title>
              <circle cx="0" cy="0" r="6.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
              <text x="0" y="2.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
            </g>
          </>
        )}
        {!isSel && hoverId === `sb-${box.key}` && (
          <g
            transform={`translate(${box.x + box.w - 4}, ${box.y + 4})`}
            style={{ cursor: 'pointer' }}
            onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible(box.key, false); }}
            onClick={(e) => e.stopPropagation()}
          >
            <title>{isTa ? `${box.label} நீக்கு` : `Delete ${box.label} (re-add anytime from Tools → MEP)`}</title>
            <circle cx="0" cy="0" r="6.2" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
            <text x="0" y="2.4" textAnchor="middle" fontSize="7.8" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
          </g>
        )}
      </g>
    );
  };

  // Resolve Selected Item for Inspector Bar
  const selectedRoomObj = selectedRoomId ? resolvedRooms.find((r) => r.id === selectedRoomId) : null;
  const sharedWallPairs = detectSharedRoomWalls(resolvedRooms, wallSpecs);
  const wallAudit = computeWallChainAudit(resolvedRooms, buildW, buildH, wallSpecs);
  const wallBreakdown = computeBuildWallBreakdown(resolvedRooms, sharedWallPairs, buildW, buildH, wallSpecs);

  const handleApplyExactWallSpacing = (overrideWallSpecs = null) => {
    if (!onUpdateRooms || resolvedRooms.length === 0) return;
    onBeforeCommit?.();
    const patch = computeWallSpacedRoomsPatch(resolvedRooms, buildW, buildH, overrideWallSpecs || wallSpecs);
    onUpdateRooms(patch);
  };

  // True Polygon Merge: fuses 2+ rooms into ONE single unified room (not two separate blocks!)
  const handleMergeRoomIds = (roomIds) => {
    if (!onMergeRooms || !Array.isArray(roomIds) || roomIds.length < 2) return;
    const res = mergeRoomsIntoSingleRoom({ rooms: resolvedRooms, roomIds, buildW, buildH });
    if (res?.error) {
      window.alert(res.error);
      return;
    }
    if (res?.keepId && res?.removedIds?.length) {
      onMergeRooms(res.keepId, res.removedIds, res.mergedRoomPatch);
      setSelection({ kind: 'room', id: res.keepId });
    }
  };

  // Straight Wall Alignment (Align Left/Right/Top/Bottom, Match Width/Height, or Straighten All Walls)
  const handleStraightAlign = (action, roomIds = null) => {
    if (!onUpdateRooms || resolvedRooms.length === 0) return;
    onBeforeCommit?.();
    const patch = alignRoomsToStraightGrid({
      rooms: resolvedRooms,
      roomIds,
      action,
      buildW,
      buildH,
      innerBounds: wallDims,
    });
    if (patch && Object.keys(patch).length > 0) {
      onUpdateRooms(patch);
    }
  };

  const applySharedWallThickness = (pair, thicknessIn) => {
    if (!pair) return;
    onBeforeCommit?.();
    const val = Number(thicknessIn);
    const nextWs = {
      ...normalizeWallSpecs(wallSpecs),
      sharedWalls: { ...normalizeWallSpecs(wallSpecs).sharedWalls, [pair.pairKey]: val },
    };
    if (onUpdateWallSpecs) {
      onUpdateWallSpecs(nextWs);
    }
    if (onUpdateRooms && pair.roomA && pair.roomB) {
      const wA = getRoomFourSideWallsIn(pair.roomA, buildW, buildH, nextWs);
      const wB = getRoomFourSideWallsIn(pair.roomB, buildW, buildH, nextWs);
      const spacingPatch = computeWallSpacedRoomsPatch(resolvedRooms, buildW, buildH, nextWs);
      onUpdateRooms({
        ...spacingPatch,
        [pair.roomA.id]: {
          ...(spacingPatch[pair.roomA.id] || {}),
          walls: { north: wA.north, south: wA.south, east: wA.east, west: wA.west, [pair.sideOnA]: val },
        },
        [pair.roomB.id]: {
          ...(spacingPatch[pair.roomB.id] || {}),
          walls: { north: wB.north, south: wB.south, east: wB.east, west: wB.west, [pair.sideOnB]: val },
        },
      });
    }
  };
  const selectedOpeningObj = selectedOpeningId ? openings.find((o) => o.id === selectedOpeningId) : null;
  const selectedPropObj = selectedPropId ? propsList.find((pr) => pr.id === selectedPropId) : null;
  const selectedSubLineObj = selectedSubLineId ? subLines.find((sl) => sl.id === selectedSubLineId) : null;
  const selectedShapeObj = selectedShapeId ? shapesList.find((sh) => sh.id === selectedShapeId) : null;
  const selectedColumnObj = selectedColumnId ? activeColumns.find((c) => c.id === selectedColumnId) : null;
  const selectedSiteBoxObj =
    selectedSiteBoxKey === 'portico' ? porticoRect
    : selectedSiteBoxKey === 'parking' ? parkingRect
    : selectedSiteBoxKey === 'extStair' ? extStairRect
    : null;
  const selectedMepId = selection?.kind === 'mep' ? selection.id : null;
  const selectedMepObj = selectedMepId ? allMepNodes.find((n) => n.id === selectedMepId) || null : null;
  const UTILITY_META = {
    borewell: { en: 'Borewell', ta: 'போர்வெல்', descEn: 'Water source marker (Ground/Stilt & 3D)', descTa: 'நிலத்தடி போர்வெல் குறியீடு', badge: boreDir, accent: 'bg-blue-50 border-blue-300 text-blue-900' },
    sump: { en: 'Underground Sump', ta: 'தரைக்கீழ் சம்ப்', descEn: 'Underground water storage tank (2D & 3D)', descTa: 'தரைக்கீழ் நீர்த்தொட்டி (2D & 3D)', badge: sumpDir, accent: 'bg-sky-50 border-sky-300 text-sky-900' },
    septic: { en: 'Septic Tank', ta: 'செப்டிக் டேங்க்', descEn: 'Underground septic tank (2D & 3D)', descTa: 'கழிவுநீர் தொட்டி (2D & 3D)', badge: septicDir, accent: 'bg-pink-50 border-pink-300 text-pink-900' },
    oht: { en: 'Overhead Tank (OHT)', ta: 'மேல்நிலை நீர்த்தொட்டி (OHT)', descEn: 'Rooftop overhead water tank (2D & 3D)', descTa: 'மொட்டை மாடி நீர்த்தொட்டி (2D & 3D)', badge: ohtDir, accent: 'bg-violet-50 border-violet-300 text-violet-900' },
    db: { en: 'Main Distribution Board (DB)', ta: 'மின் விநியோகப் பலகை (DB)', descEn: 'Main electrical panel & earthing point (⏚ E)', descTa: 'முதன்மை மின் பலகை மற்றும் எர்த்திங் (⏚ E)', badge: 'DB ⚡', accent: 'bg-orange-50 border-orange-300 text-orange-900' },
    waterNode: { en: 'Water Routing Dot', ta: 'நீர் குழாய் முனை (நீலப் புள்ளி)', descEn: 'External water pipe routing waypoint (blue dot)', descTa: 'வெளிப்புற நீர் குழாய் வழித்தடப் புள்ளி', badge: 'Water', accent: 'bg-sky-50 border-sky-300 text-sky-900' },
    drainNode: { en: 'Drain Routing Dot', ta: 'கழிவுநீர் முனை (பிங்க் புள்ளி)', descEn: 'External drain pipe routing waypoint (pink dot)', descTa: 'வெளிப்புற கழிவுநீர் வழித்தடப் புள்ளி', badge: 'Drain', accent: 'bg-fuchsia-50 border-fuchsia-300 text-fuchsia-900' },
  };
  const selectedUtilityObj = selectedUtilityKey && UTILITY_META[selectedUtilityKey]
    ? { key: selectedUtilityKey, ...UTILITY_META[selectedUtilityKey] }
    : null;

  const roadLabel = isTa ? 'சாலை (ROAD)' : 'ACCESS ROAD';
  const hasAnyCustom = resolvedRooms.some((r) => r.isCustom) || Object.keys(cadExtras?.siteBoxes || {}).length > 0 || Object.keys(cadExtras?.utilitiesPos || {}).length > 0 || Object.keys(cadExtras?.wiringNodes || {}).length > 0;

  const studioContent = (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[9999] bg-[#F8F5EE] dark:bg-[#14100E] p-3 flex flex-col gap-2 overflow-hidden'
          : 'vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-300/80 dark:border-amber-800/40 rounded-2xl p-3 sm:p-4 print:p-3 space-y-2.5 shadow-xs'
      }
    >
      {/* Hidden file input for Trace Plan */}
      <input ref={traceFileRef} type="file" accept="image/*" onChange={handleUploadTraceBg} className="hidden" />

      {/* 1. COMPACT TOP STUDIO HEADER BAR */}
      {!compactPrintOnly && (
        <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shadow-xs shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm truncate">
                  {isTa ? `வாஸ்து CAD வடிவமைப்பு ஸ்டுடியோ` : `Vastu CAD Design Studio`}
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[10px] font-black">
                  {activeFloorLabel} • {buildW}'×{buildH}'
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-stone-400 truncate">
                {`Plot N:${nFt}' S:${sFt}' E:${eFt}' W:${wFt}'${porticoRect ? ` • Portico ${porticoRect.dir} ${porticoRect.dimText}` : ''}${parkingRect ? ` • Parking ${parkingRect.dir} ${parkingRect.dimText}` : ''}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            {/* 2D Plan / 3D Architectural View Toggle */}
            <div className="inline-flex rounded-xl border border-indigo-400 dark:border-indigo-700 overflow-hidden bg-white dark:bg-stone-900 shadow-2xs">
              <button type="button" onClick={() => setViewDim('2d')}
                className={`px-2.5 py-1.5 text-[10.5px] font-black cursor-pointer transition ${viewDim === '2d' ? 'bg-indigo-600 text-white' : 'text-indigo-900 dark:text-indigo-200 hover:bg-indigo-50'}`}>
                2D Plan
              </button>
              <button type="button" onClick={() => setViewDim('3d')}
                className={`px-2.5 py-1.5 text-[10.5px] font-black cursor-pointer transition ${viewDim === '3d' ? 'bg-indigo-600 text-white' : 'text-indigo-900 dark:text-indigo-200 hover:bg-indigo-50'}`}>
                3D View
              </button>
            </div>

            {/* Undo / Redo Pill */}
            {(onUndo || onRedo) && (
              <div className="inline-flex rounded-xl border border-stone-300 dark:border-stone-700 overflow-hidden bg-white dark:bg-stone-900">
                {onUndo && (
                  <button type="button" disabled={!canUndo} onClick={onUndo} title="Undo (Ctrl+Z)"
                    className={`px-2 py-1.5 text-[11px] font-bold inline-flex items-center ${canUndo ? 'text-slate-800 dark:text-stone-100 hover:bg-amber-50 cursor-pointer' : 'text-stone-300 cursor-not-allowed'}`}>
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                )}
                {onRedo && (
                  <button type="button" disabled={!canRedo} onClick={onRedo} title="Redo (Ctrl+Y)"
                    className={`px-2 py-1.5 text-[11px] font-bold inline-flex items-center border-l border-stone-200 dark:border-stone-700 ${canRedo ? 'text-slate-800 dark:text-stone-100 hover:bg-amber-50 cursor-pointer' : 'text-stone-300 cursor-not-allowed'}`}>
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Copy / Cut / Paste Clipboard Pill (Ctrl+C / Ctrl+X / Ctrl+V) */}
            <div className="inline-flex items-center rounded-xl border border-sky-300 dark:border-sky-700 overflow-hidden bg-white dark:bg-stone-900">
              <button
                type="button"
                disabled={selectedItems.length === 0 || selectedItems.every((s) => s.kind === 'sitebox')}
                onClick={copySelectedItems}
                title={isTa ? 'நகலெடு (Ctrl+C)' : 'Copy Selected (Ctrl+C)'}
                className={`px-2 py-1.5 text-[10.5px] font-bold inline-flex items-center gap-1 transition ${
                  selectedItems.some((s) => s.kind !== 'sitebox')
                    ? 'text-sky-900 dark:text-sky-200 hover:bg-sky-50 cursor-pointer'
                    : 'text-stone-300 dark:text-stone-600 cursor-not-allowed'
                }`}
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isTa ? 'நகல்' : 'Copy'}</span>
              </button>
              <button
                type="button"
                disabled={selectedItems.length === 0 || selectedItems.every((s) => s.kind === 'sitebox')}
                onClick={cutSelectedItems}
                title={isTa ? 'வெட்டு (Ctrl+X)' : 'Cut Selected (Ctrl+X)'}
                className={`px-1.5 py-1.5 text-[10.5px] font-bold inline-flex items-center border-l border-stone-200 dark:border-stone-700 transition ${
                  selectedItems.some((s) => s.kind !== 'sitebox')
                    ? 'text-rose-700 dark:text-rose-300 hover:bg-rose-50 cursor-pointer'
                    : 'text-stone-300 dark:text-stone-600 cursor-not-allowed'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!clipboard || !clipboard.totalCount}
                onClick={pasteClipboardItems}
                title={isTa ? 'ஒட்டு (Ctrl+V)' : 'Paste Clipboard (Ctrl+V)'}
                className={`px-2 py-1.5 text-[10.5px] font-bold inline-flex items-center gap-1 border-l border-stone-200 dark:border-stone-700 transition ${
                  clipboard?.totalCount
                    ? 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                    : 'text-stone-300 dark:text-stone-600 cursor-not-allowed'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{clipboard?.totalCount ? `${isTa ? 'ஒட்டு' : 'Paste'} (${clipboard.totalCount})` : (isTa ? 'ஒட்டு' : 'Paste')}</span>
              </button>
            </div>

            {clipboardMsg && (
              <span className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black shadow-xs">
                {clipboardMsg}
              </span>
            )}

            {/* Active Paint Draw Tool Quick Indicator / Exit Button */}
            {paintTool && (
              <button
                type="button"
                onClick={() => setPaintTool(null)}
                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-black inline-flex items-center gap-1 cursor-pointer shadow-xs"
                title="Press Esc or click to return to Select tool"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>
                  {isTa
                    ? `வரைவு: ${PAINT_DRAW_TOOLS.find((t) => t.id === paintTool)?.ta || paintTool} ×`
                    : `Draw: ${PAINT_DRAW_TOOLS.find((t) => t.id === paintTool)?.en || paintTool} (Esc)`}
                </span>
              </button>
            )}

            {/* Zoom Controls */}
            <div className="inline-flex items-center rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 overflow-hidden">
              <button type="button" onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))} title="Zoom Out"
                className="px-2 py-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 cursor-pointer">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setZoom(1)} title="Reset Zoom to 100%"
                className="px-2 py-1 text-[10.5px] font-black text-slate-800 dark:text-stone-100 border-x border-stone-200 dark:border-stone-700 hover:bg-amber-50 cursor-pointer">
                {Math.round(zoom * 100)}%
              </button>
              <button type="button" onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))} title="Zoom In"
                className="px-2 py-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 cursor-pointer">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 3-Sheet Blueprint Mode (All / Civil / Electrical / Plumbing) */}
            <div className="inline-flex rounded-xl border border-stone-300 dark:border-stone-700 overflow-hidden bg-white dark:bg-stone-900 text-[10px] font-bold">
              {[
                { id: 'all',        lbl: 'All' },
                { id: 'civil',      lbl: 'S1:Civil' },
                { id: 'electrical', lbl: 'S2:Elec' },
                { id: 'plumbing',   lbl: 'S3:Plumb' },
              ].map((sh) => (
                <button key={sh.id} type="button" onClick={() => setSheetMode(sh.id)}
                  className={`px-2 py-1.5 cursor-pointer border-r last:border-r-0 border-stone-200 dark:border-stone-700 ${sheetMode === sh.id ? 'bg-amber-600 text-white' : 'text-slate-700 dark:text-stone-300 hover:bg-amber-50'}`}
                  title={`Switch blueprint sheet to ${sh.lbl}`}>
                  {sh.lbl}
                </button>
              ))}
            </div>

            {/* Whole Plan Move & Rotate + Multi-Select (Shift+Click / Box Drag) Controls */}
            <div className="inline-flex items-center rounded-xl border border-indigo-300 dark:border-indigo-700 overflow-hidden bg-white dark:bg-stone-900">
              <button
                type="button"
                onClick={() => { setWholePlanMode((v) => !v); setMultiSelectMode(false); setSelectedItems([]); }}
                className={`px-2 py-1.5 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 transition ${wholePlanMode ? 'bg-amber-600 text-white' : 'text-slate-700 dark:text-stone-200 hover:bg-amber-50'}`}
                title="Move entire house inside plot (auto-updates setbacks) & rotate whole design"
              >
                <Move className="w-3.5 h-3.5" /><span>{isTa ? 'முழு திட்டம்' : 'Move Plan'}</span>
              </button>
              <button
                type="button"
                onClick={() => applyWholePlanTransform('ccw')}
                className="px-1.5 py-1.5 text-slate-700 dark:text-stone-200 hover:bg-indigo-50 border-l border-stone-200 dark:border-stone-700 cursor-pointer"
                title={isTa ? 'முழு வடிவமைப்பை -90° திருப்பு' : 'Rotate Whole Design -90° CCW'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyWholePlanTransform('cw')}
                className="px-1.5 py-1.5 text-slate-700 dark:text-stone-200 hover:bg-indigo-50 border-l border-stone-200 dark:border-stone-700 cursor-pointer"
                title={isTa ? 'முழு வடிவமைப்பை +90° திருப்பு' : 'Rotate Whole Design +90° CW'}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setMultiSelectMode((v) => !v); setWholePlanMode(false); }}
              className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 transition ${multiSelectMode || isMultiSelected ? 'bg-violet-600 border-violet-700 text-white shadow-xs' : 'bg-white dark:bg-stone-900 border-violet-300 text-violet-900 dark:text-violet-200 hover:bg-violet-50'}`}
              title="Toggle Multi-Select mode (or hold Shift + Click / drag empty box on canvas to select multiple rooms & pillars)"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{isMultiSelected ? `${selectedItems.length} ${isTa ? 'தேர்வு' : 'Selected'}` : (isTa ? 'பல தேர்வு (Shift)' : 'Multi-Select')}</span>
            </button>

            {/* Wall Drag Mode: Carve (Auto L-Shape without pulling neighbors) | Free (100% Independent) | Linked */}
            <div className="inline-flex rounded-xl border border-emerald-300 dark:border-emerald-700 overflow-hidden bg-white dark:bg-stone-900 text-[10px] font-bold">
              {[
                { id: 'carve',       lbl: isTa ? 'வடிவமை' : 'Carve',  tip: 'Expand carves neighbor into L-shape; shrink NEVER stretches Puja/neighbor rooms!' },
                { id: 'independent', lbl: isTa ? 'தனி' : 'Free',       tip: '100% Independent: dragging any wall edits ONLY that room without touching any neighbor!' },
                { id: 'linked',      lbl: isTa ? 'இணை' : 'Linked',     tip: 'Linked Walls: dragging a shared wall moves both rooms together' },
              ].map((wm) => (
                <button
                  key={wm.id}
                  type="button"
                  onClick={() => setWallDragMode(wm.id)}
                  title={wm.tip}
                  className={`px-2 py-1.5 cursor-pointer border-r last:border-r-0 border-stone-200 dark:border-stone-700 ${wallDragMode === wm.id ? 'bg-emerald-600 text-white' : 'text-slate-700 dark:text-stone-300 hover:bg-emerald-50'}`}
                >
                  {wm.lbl}
                </button>
              ))}
            </div>

            {/* Quick +Extend (L/T) & -Cut (U) Sculpting Buttons (Works for Selected Room, Portico, Parking & Stairs!) */}
            {(selectedRoomId || selectedSiteBoxKey) && !isMultiSelected && (
              <div className="inline-flex rounded-xl border border-emerald-400 dark:border-emerald-700 overflow-hidden bg-white dark:bg-stone-900 text-[10px] font-black shadow-2xs">
                <button
                  type="button"
                  onClick={() => setShapeSculptTool((t) => (t === 'add' ? null : 'add'))}
                  title="Drag any box on the canvas to extend the selected Room / Portico / Parking into an L, T, or any shape"
                  className={`px-2 py-1.5 cursor-pointer inline-flex items-center gap-0.5 border-r border-emerald-200 dark:border-emerald-800 transition ${shapeSculptTool === 'add' ? 'bg-emerald-600 text-white' : 'text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50'}`}
                >
                  <Plus className="w-3 h-3" /><span>{isTa ? 'விரிவாக்கு (L/T)' : 'Extend (L/T)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShapeSculptTool((t) => (t === 'subtract' ? null : 'subtract'))}
                  title="Drag any box over the selected Room / Portico / Parking to cut a U-shape or corner notch"
                  className={`px-2 py-1.5 cursor-pointer inline-flex items-center gap-0.5 transition ${shapeSculptTool === 'subtract' ? 'bg-rose-600 text-white' : 'text-rose-700 dark:text-rose-300 hover:bg-rose-50'}`}
                >
                  <Scissors className="w-3 h-3" /><span>{isTa ? 'வெட்டு (U)' : 'Cut (U)'}</span>
                </button>
              </div>
            )}

            {/* Room Swap Toggle (OFF by default so dragging Open Center/Dining never swaps Puja Room!) */}
            <button
              type="button"
              onClick={() => setAllowRoomSwap((v) => !v)}
              className={`px-2 py-1.5 rounded-xl border text-[10px] font-bold cursor-pointer transition ${allowRoomSwap ? 'bg-teal-600 border-teal-700 text-white' : 'bg-white dark:bg-stone-900 border-stone-300 text-slate-600 dark:text-stone-300 hover:bg-stone-100'}`}
              title={allowRoomSwap ? 'Swap Rooms ON: dropping one room onto another swaps them' : 'Swap Rooms OFF: drag any room freely without accidentally swapping with neighbor rooms'}
            >
              {allowRoomSwap ? (isTa ? '⇄ இடமாற்று: ON' : '⇄ Swap: ON') : (isTa ? '⇄ இடமாற்று: OFF' : '⇄ Swap: OFF')}
            </button>

            {/* Ruler / Measure Distance Tool */}
            <button type="button" onClick={() => { setMeasureMode((v) => !v); setMeasurePts([]); }}
              className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 ${measureMode ? 'bg-blue-600 border-blue-700 text-white shadow-xs' : 'bg-white dark:bg-stone-900 border-stone-300 text-slate-700 dark:text-stone-200'}`}
              title="Click any 2 points on blueprint to measure exact distance in ft & inches">
              <Ruler className="w-3.5 h-3.5" /><span>{isTa ? 'அளவிடு' : 'Measure'}</span>
            </button>

            {/* Layer Visibility Popover Toggle */}
            <div className="relative">
              <button type="button" onClick={() => setShowLayersPanel((v) => !v)}
                className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 ${showLayersPanel ? 'bg-slate-800 border-slate-900 text-white' : 'bg-white dark:bg-stone-900 border-stone-300 text-slate-700 dark:text-stone-200'}`}>
                <Layers className="w-3.5 h-3.5" /><span>Layers ▾</span>
              </button>
              {showLayersPanel && (
                <div className="absolute right-0 top-full mt-1.5 z-50 w-44 p-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 shadow-xl space-y-1 text-[10.5px]">
                  <div className="font-black text-[9.5px] uppercase text-slate-400 pb-1 border-b border-stone-200">Toggle CAD Layers</div>
                  {[
                    { k: 'masonryWalls', lbl: '9"/4.5" Masonry Walls' },
                    { k: 'wallDims',     lbl: 'Wall Size Badges (9"/4.5")' },
                    { k: 'columns',      lbl: 'RCC Columns (9"×9")' },
                    { k: 'dimensions',   lbl: 'Outer Dimension Lines' },
                    { k: 'doorsWin',     lbl: 'Doors & Windows' },
                    { k: 'furniture',    lbl: 'Furniture & Landscape' },
                    { k: 'electrical',   lbl: 'Electrical Wiring' },
                    { k: 'plumbing',     lbl: 'Plumbing & Drainage' },
                    { k: 'shapes',       lbl: 'Shapes, Arrows & Symbols' },
                  ].map((ly) => (
                    <label key={ly.k} className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-stone-200 cursor-pointer py-0.5">
                      <input type="checkbox" checked={layers[ly.k]} onChange={(e) => setLayers((prev) => ({ ...prev, [ly.k]: e.target.checked }))} className="accent-amber-600" />
                      <span>{ly.lbl}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Layer Toggles */}
            <button type="button" onClick={() => setShow16ZoneOverlay((v) => !v)}
              className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 ${show16ZoneOverlay ? 'bg-violet-600 border-violet-700 text-white shadow-xs' : 'bg-white dark:bg-stone-900 border-violet-300 text-violet-800 dark:text-violet-200'}`}>
              <Compass className="w-3.5 h-3.5" /><span>16-Zone</span>
            </button>
            {belowFloorPlan && (
              <button type="button" onClick={() => setShowGhostBelow((v) => !v)}
                className={`px-2 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer ${showGhostBelow ? 'bg-indigo-600 border-indigo-700 text-white' : 'bg-white dark:bg-stone-900 border-stone-300 text-slate-700'}`}>
                {isTa ? 'கீழ் தளம்' : 'Ghost'}
              </button>
            )}

            {/* Exports */}
            <div className="inline-flex rounded-xl border border-amber-300 dark:border-amber-700 overflow-hidden bg-amber-50/70 dark:bg-amber-950/40">
              <button type="button" onClick={handleDownloadPng} title="Export High-Res PNG"
                className="px-2 py-1.5 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1">
                <ImageIcon className="w-3 h-3" /><span>PNG</span>
              </button>
              <button type="button" onClick={handleDownloadSvg} title="Export Vector SVG"
                className="px-2 py-1.5 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-[10.5px] font-bold cursor-pointer border-l border-amber-300 inline-flex items-center gap-1">
                <Download className="w-3 h-3" /><span>SVG</span>
              </button>
              <button type="button" onClick={handlePrintA3Landscape} title="Print Dedicated A3 Landscape Sheet"
                className="px-2 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1">
                <Printer className="w-3 h-3" /><span>A3</span>
              </button>
            </div>

            {/* Fullscreen Studio Toggle */}
            <button type="button" onClick={() => setIsFullscreen((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1 ${isFullscreen ? 'bg-rose-600 border-rose-700 text-white' : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white'}`}
              title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Open Fullscreen Design Studio'}>
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? (isTa ? 'வெளியேறு' : 'Exit') : (isTa ? 'முழுத்திரை' : 'Studio')}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. CLEAN FLOOR SWITCHER & BEFORE/AFTER RIBBON */}
      {!compactPrintOnly && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800 text-[10.5px]">
          <div className="flex flex-wrap items-center gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-slate-500 mr-1">
              <Layers className="w-3.5 h-3.5 text-amber-600" />
              <span>{isTa ? 'தளங்கள்:' : 'Floors:'}</span>
            </span>
            {floors.map((fl) => (
              <div key={fl.id} className="inline-flex items-center">
                <button type="button" onClick={() => { setSelection(null); onSelectFloor?.(fl.id); }}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition ${activeFloorId === fl.id ? 'bg-amber-600 text-white shadow-xs' : 'bg-white dark:bg-stone-950 text-slate-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-amber-50'}`}>
                  {isTa ? (fl.ta || fl.en) : fl.en}
                </button>
                {floors.length > 1 && fl.id !== 'ground' && activeFloorId === fl.id && onDeleteFloor && (
                  <button type="button" onClick={() => onDeleteFloor(fl.id)} title="Remove floor"
                    className="ml-0.5 w-5 h-5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 font-black text-xs flex items-center justify-center cursor-pointer">×</button>
                )}
              </div>
            ))}
            {onAddFloor && (
              <div className="inline-flex items-center gap-1 ml-1">
                <select value={newFloorPreset} onChange={(e) => setNewFloorPreset(e.target.value)}
                  className="px-1.5 py-1 rounded-lg border border-emerald-300 bg-white dark:bg-stone-950 text-[10px] font-bold text-slate-800 dark:text-stone-100">
                  {FLOOR_PRESETS.map((fp) => (
                    <option key={fp.id} value={fp.id}>{isTa ? fp.ta : fp.en}</option>
                  ))}
                </select>
                <button type="button" onClick={() => onAddFloor(newFloorPreset)}
                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-0.5 cursor-pointer">
                  <Plus className="w-3 h-3" /><span>{isTa ? 'சேர்' : 'Add'}</span>
                </button>
              </div>
            )}
            {onDuplicateFloor && (
              <button type="button" onClick={onDuplicateFloor}
                className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 hover:bg-stone-100 border border-stone-300 text-slate-700 dark:text-stone-300 font-bold inline-flex items-center gap-0.5 cursor-pointer">
                <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Copy'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onApplyQuickTemplate && (
              <div className="inline-flex items-center gap-1 mr-1">
                <span className="text-[9.5px] font-black uppercase text-slate-400">{isTa ? 'மாதிரி:' : 'Start:'}</span>
                {[
                  { k: '2bhk', lbl: '2 BHK' },
                  { k: '3bhk', lbl: '3 BHK' },
                  { k: 'blank', lbl: isTa ? 'காலி தளம்' : 'Blank' },
                ].map((tpl) => (
                  <button key={tpl.k} type="button" onClick={() => { setSelection(null); onApplyQuickTemplate(tpl.k); }}
                    className="px-2 py-0.5 rounded-md bg-white dark:bg-stone-950 hover:bg-amber-50 border border-stone-300 dark:border-stone-700 text-[9.5px] font-bold text-slate-700 dark:text-stone-200 cursor-pointer">
                    {tpl.lbl}
                  </button>
                ))}
              </div>
            )}
            {onSaveBeforeSnapshot && (
              <button type="button" onClick={onSaveBeforeSnapshot}
                className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-bold inline-flex items-center gap-1 cursor-pointer">
                <GitCompare className="w-3 h-3" /><span>{hasBeforeSnapshot ? (isTa ? 'முன்பு புதுப்பி' : 'Update Before') : (isTa ? 'முன்பு சேமி' : 'Save Before')}</span>
              </button>
            )}
            {hasBeforeSnapshot && onToggleViewMode && (
              <div className="inline-flex rounded-lg border border-indigo-300 overflow-hidden bg-white">
                <button type="button" onClick={() => onToggleViewMode('before')}
                  className={`px-2 py-1 font-bold text-[10px] cursor-pointer ${viewMode === 'before' ? 'bg-rose-600 text-white' : 'text-slate-700 hover:bg-rose-50'}`}>Before</button>
                <button type="button" onClick={() => onToggleViewMode('proposed')}
                  className={`px-2 py-1 font-bold text-[10px] cursor-pointer ${viewMode === 'proposed' ? 'bg-emerald-600 text-white' : 'text-slate-700 hover:bg-emerald-50'}`}>After ✓</button>
                {onClearBeforeSnapshot && (
                  <button type="button" onClick={onClearBeforeSnapshot} className="px-1.5 py-1 text-rose-500 hover:bg-rose-50 font-black cursor-pointer">×</button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MAIN 3-PANE CAD DESIGN STUDIO (Left Tool Dock | Center Zoomable Canvas | Right Live Properties Inspector) */}
      <div className={compactPrintOnly ? 'block' : `grid grid-cols-1 lg:grid-cols-[185px_minmax(0,1fr)_225px] gap-2.5 ${isFullscreen ? 'flex-1 min-h-0' : ''}`}>

        {/* LEFT PANE: CATEGORIZED VISUAL TOOL DOCK */}
        {!compactPrintOnly && (
          <div className="no-print bg-stone-50/90 dark:bg-stone-900/70 border border-stone-200/90 dark:border-stone-800 rounded-xl p-2 flex flex-col gap-2 overflow-y-auto">
            {/* Category Tabs */}
            <div className="grid grid-cols-5 gap-0.5 bg-white dark:bg-stone-950 p-1 rounded-lg border border-stone-200 dark:border-stone-800">
              {[
                { id: 'build', label: isTa ? 'அமை' : 'Build', Icon: Home },
                { id: 'walls', label: isTa ? 'சுவர்' : 'Walls', Icon: Columns3 },
                { id: 'draw',  label: isTa ? 'வரை' : 'Draw',  Icon: Shapes },
                { id: 'furniture', label: isTa ? 'வாஸ்து' : 'Vastu', Icon: Sofa },
                { id: 'mep', label: isTa ? 'குழாய்' : 'MEP', Icon: Wrench },
              ].map((t) => (
                <button key={t.id} type="button" onClick={() => setToolTab(t.id)}
                  className={`py-1 px-0.5 rounded-md text-[8px] font-black flex flex-col items-center gap-0.5 cursor-pointer transition ${toolTab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 dark:text-stone-400 hover:bg-amber-50'}`}>
                  <t.Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Tool Tiles — BUILD TAB (Spaces, Stairs, Rooms, Openings, Walls & Structure) */}
            {toolTab === 'build' && (
              <div className="space-y-2">
                {onAddCustomRoom && (
                  <div className="space-y-1">
                    <div className="text-[8.5px] font-black uppercase text-slate-500 px-0.5">
                      {isTa ? 'அறைகள் & பகுதிகள்' : 'Spaces & Rooms'}
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-2 gap-1">
                      {[
                        { k: 'room',    en: '+ Room',    ta: '+ அறை',        Icon: Home,        cls: 'border-amber-300/80 hover:bg-amber-50 text-amber-900 dark:text-amber-200', iconCls: 'text-amber-600' },
                        { k: 'bath',    en: '+ Bath',    ta: '+ பாத்',       Icon: Bath,        cls: 'border-pink-300/80 hover:bg-pink-50 text-pink-900 dark:text-pink-200', iconCls: 'text-pink-600' },
                        { k: 'stair',   en: '+ Stairs',  ta: '+ படிக்கட்டு', Icon: ArrowUpDown, cls: 'border-slate-400 hover:bg-slate-100 text-slate-900 dark:text-stone-200', iconCls: 'text-slate-700' },
                        { k: 'puja',    en: '+ Puja',    ta: '+ பூஜை',       Icon: Flame,       cls: 'border-orange-300/90 hover:bg-orange-50 text-orange-900 dark:text-orange-200', iconCls: 'text-orange-600' },
                        { k: 'kitchen', en: '+ Kitchen', ta: '+ சமையல்',     Icon: Utensils,    cls: 'border-rose-300/90 hover:bg-rose-50 text-rose-900 dark:text-rose-200', iconCls: 'text-rose-600' },
                        { k: 'balcony', en: '+ Balcony', ta: '+ பால்கனி',    Icon: Wind,        cls: 'border-sky-300/90 hover:bg-sky-50 text-sky-900 dark:text-sky-200', iconCls: 'text-sky-600' },
                        { k: 'utility', en: '+ Utility', ta: '+ ஸ்டோர்',     Icon: LayoutGrid,  cls: 'border-violet-300/90 hover:bg-violet-50 text-violet-900 dark:text-violet-200', iconCls: 'text-violet-600' },
                        { k: 'lift',    en: '+ Lift',    ta: '+ லிஃப்ட்',    Icon: XSquare,     cls: 'border-indigo-300/90 hover:bg-indigo-50 text-indigo-900 dark:text-indigo-200', iconCls: 'text-indigo-600' },
                        { k: 'portico', en: '+ Portico', ta: '+ போர்டிகோ',   Icon: Home,        cls: 'border-yellow-400/90 hover:bg-yellow-50 text-amber-900 dark:text-amber-200', iconCls: 'text-yellow-700' },
                        { k: 'parking', en: '+ Parking', ta: '+ பார்க்கிங்', Icon: Car,         cls: 'border-slate-300 hover:bg-slate-100 text-slate-800 dark:text-stone-200', iconCls: 'text-slate-600' },
                      ].map((rmBtn) => (
                        <button
                          key={rmBtn.k}
                          type="button"
                          onClick={() => {
                            onBeforeCommit?.();
                            const id = onAddCustomRoom(rmBtn.k);
                            if (id) setSelection({ kind: 'room', id });
                          }}
                          className={`p-1.5 rounded-xl bg-white dark:bg-stone-950 border flex flex-col items-center gap-0.5 text-[9px] font-bold cursor-pointer transition shadow-2xs ${rmBtn.cls}`}
                        >
                          <rmBtn.Icon className={`w-3.5 h-3.5 ${rmBtn.iconCls}`} />
                          <span className="leading-tight text-center">{isTa ? rmBtn.ta : rmBtn.en}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <div className="text-[8.5px] font-black uppercase text-slate-500 px-0.5">
                    {isTa ? 'கதவு, சுவர் & தூண்' : 'Doors, Walls & Structure'}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-2 gap-1">
                    <button type="button" onClick={() => addOpening('door')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-rose-50 border border-rose-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-rose-900 dark:text-rose-200 cursor-pointer transition shadow-2xs">
                      <DoorOpen className="w-3.5 h-3.5 text-rose-600" /><span>{isTa ? '+ கதவு' : '+ Door'}</span>
                    </button>
                    <button type="button" onClick={() => addOpening('double_door')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-red-50 border border-red-400/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-red-900 dark:text-red-200 cursor-pointer transition shadow-2xs">
                      <DoorOpen className="w-3.5 h-3.5 text-red-700" /><span>{isTa ? '+ இரட்டை கதவு' : '+ Dbl Door'}</span>
                    </button>
                    <button type="button" onClick={() => addOpening('sliding_door')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-cyan-50 border border-cyan-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-cyan-900 dark:text-cyan-200 cursor-pointer transition shadow-2xs">
                      <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-600" /><span>{isTa ? '+ ஸ்லைடு' : '+ Slide Dr'}</span>
                    </button>
                    <button type="button" onClick={() => addOpening('arch')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-amber-50 border border-amber-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer transition shadow-2xs">
                      <Spline className="w-3.5 h-3.5 text-amber-700" /><span>{isTa ? '+ ஆர்ச்' : '+ Archway'}</span>
                    </button>
                    <button type="button" onClick={() => addOpening('window')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-sky-50 border border-sky-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-sky-900 dark:text-sky-200 cursor-pointer transition shadow-2xs">
                      <Square className="w-3.5 h-3.5 text-sky-600" /><span>{isTa ? '+ ஜன்னல்' : '+ Window'}</span>
                    </button>
                    <button type="button" onClick={() => addOpening('ventilator')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-teal-50 border border-teal-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-teal-900 dark:text-teal-200 cursor-pointer transition shadow-2xs">
                      <Wind className="w-3.5 h-3.5 text-teal-600" /><span>{isTa ? '+ வென்ட்' : '+ Vent'}</span>
                    </button>
                    <button type="button" onClick={() => addSubLine('wall')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-stone-100 border border-slate-400 flex flex-col items-center gap-0.5 text-[9px] font-bold text-slate-800 dark:text-stone-200 cursor-pointer transition shadow-2xs">
                      <Columns3 className="w-3.5 h-3.5 text-slate-700" /><span>{isTa ? '+ சுவர் 4.5"' : '+ Wall 4.5"'}</span>
                    </button>
                    <button type="button" onClick={() => addSubLine('wall9')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-stone-100 border border-slate-700 flex flex-col items-center gap-0.5 text-[9px] font-bold text-slate-900 dark:text-stone-100 cursor-pointer transition shadow-2xs">
                      <Columns3 className="w-3.5 h-3.5 text-slate-900" /><span>{isTa ? '+ சுவர் 9"' : '+ Wall 9"'}</span>
                    </button>
                    <button type="button" onClick={() => addSubLine('beam')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-indigo-50 border border-indigo-300 flex flex-col items-center gap-0.5 text-[9px] font-bold text-indigo-900 dark:text-indigo-200 cursor-pointer transition shadow-2xs">
                      <Minus className="w-3.5 h-3.5 text-indigo-600" /><span>{isTa ? '+ பீம் (Beam)' : '+ RCC Beam'}</span>
                    </button>
                    <button type="button" onClick={() => addProp('pillar')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-stone-100 border border-slate-500 flex flex-col items-center gap-0.5 text-[9px] font-bold text-slate-900 dark:text-stone-200 cursor-pointer transition shadow-2xs">
                      <Square className="w-3.5 h-3.5 text-slate-900 fill-slate-700" /><span>{isTa ? '+ தூண் 9"' : '+ Pillar 9"'}</span>
                    </button>
                    <button type="button" onClick={() => addCompoundGate({ gateType: 'double_swing', label: isTa ? 'மெயின் கேட்' : 'Main Gate' })}
                      className="p-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-500 flex flex-col items-center gap-0.5 text-[9px] font-black text-amber-950 dark:text-amber-200 cursor-pointer transition shadow-2xs">
                      <DoorOpen className="w-3.5 h-3.5 text-amber-700" /><span>{isTa ? '+ சுற்றுச்சுவர் கேட்' : '+ Comp. Gate'}</span>
                    </button>
                    <button type="button" onClick={() => addCompoundGate({ gateType: 'wicket', widthFt: 4, label: isTa ? 'சிறிய கேட்' : 'Wicket Gate' })}
                      className="p-1.5 rounded-xl bg-yellow-50/70 dark:bg-yellow-950/30 hover:bg-yellow-100 border border-yellow-500 flex flex-col items-center gap-0.5 text-[9px] font-bold text-yellow-950 dark:text-yellow-200 cursor-pointer transition shadow-2xs">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-600" /><span>{isTa ? '+ நடை கேட்' : '+ Wicket Gate'}</span>
                    </button>
                    <button type="button" onClick={() => addProp('label')}
                      className="p-1.5 rounded-xl bg-white dark:bg-stone-950 hover:bg-emerald-50 border border-emerald-300/80 flex flex-col items-center gap-0.5 text-[9px] font-bold text-emerald-900 dark:text-emerald-200 cursor-pointer transition shadow-2xs col-span-2">
                      <Tag className="w-3.5 h-3.5 text-emerald-600" /><span>{isTa ? '+ குறிப்பு (Label)' : '+ Custom Label'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* WALLS SIDEBAR TAB: Define Outer Wall (Uniform/4-Side), Inner Wall, Design Length Wall Inclusion, Wall Height, Compound Wall & Shared Walls directly in Sidebar */}
            {toolTab === 'walls' && (() => {
              const ws = normalizeWallSpecs(wallSpecs);
              const cw = computeCompoundWallSummary(nFt, sFt, eFt, wFt, ws);
              const updateWs = (patch) => {
                if (!onUpdateWallSpecs) return;
                onBeforeCommit?.();
                onUpdateWallSpecs((prev) => ({ ...normalizeWallSpecs(prev), ...patch }));
              };
              return (
                <div className="space-y-2 text-[10px]">
                  {/* Live Wall-Inclusive Design Dimensions Summary */}
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-800 space-y-1">
                    <div className="text-[9px] font-black uppercase text-amber-900 dark:text-amber-300">
                      {isTa ? 'சுவர் சேர்த்த வடிவமைப்பு அளவு' : 'Design Length (incl. Outer Walls)'}
                    </div>
                    <div className="text-[11px] font-black text-slate-900 dark:text-stone-100 leading-tight">
                      {wallDims.labelOuterW} × {wallDims.labelOuterH}
                    </div>
                    <div className="text-[8.5px] font-bold text-amber-800 dark:text-amber-200 leading-tight">
                      {isTa ? `உள் அளவு: ${wallDims.labelInnerW} × ${wallDims.labelInnerH}` : `Inner Span: ${wallDims.labelInnerW} × ${wallDims.labelInnerH}`}
                      {' • '}
                      {wallBreakdown.totalOuterAreaSqFt} sq.ft
                    </div>
                    <div className="text-[8px] font-bold text-slate-600 dark:text-stone-300 leading-tight">
                      {isTa
                        ? `வெளி சுவர்: ${wallBreakdown.outerWallAreaSqFt} sf • உள் சுவர்: ${wallBreakdown.innerWallAreaSqFt} sf (மொத்தம்: ${wallBreakdown.totalWallAreaSqFt} sf)`
                        : `Outer Walls: ${wallBreakdown.outerWallAreaSqFt} sf • Inner Walls: ${wallBreakdown.innerWallAreaSqFt} sf (Total Walls: ${wallBreakdown.totalWallAreaSqFt} sf)`}
                    </div>
                    <label className="flex items-center gap-1.5 pt-1 border-t border-amber-200/80 dark:border-amber-800/50 cursor-pointer text-[9px] font-bold text-slate-700 dark:text-stone-200">
                      <input
                        type="checkbox"
                        checked={wallDims.includeOuterInLength}
                        onChange={(e) => updateWs({ includeOuterInLength: e.target.checked })}
                        className="accent-amber-600 rounded"
                      />
                      <span>{isTa ? 'வெளிச் சுவரை வெளியே சேர்' : 'Add Outer Wall Outside L×B'}</span>
                    </label>
                  </div>

                  {/* Live Civil Wall-Stack Consumed vs Remaining Clear Free Space Audit */}
                  <div className="p-2 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
                    <div className="text-[9px] font-black uppercase text-emerald-900 dark:text-emerald-300">
                      {isTa ? 'சுவர் + அறை கணக்கு (மீதமுள்ள இடம்)' : 'Consumed vs Remaining Space'}
                    </div>
                    <div className="space-y-1 text-[8.5px] leading-snug">
                      <div className="p-1 rounded bg-white/90 dark:bg-stone-900/70 border border-emerald-200">
                        <div className="flex justify-between font-black text-slate-800 dark:text-stone-100">
                          <span>N–S ({formatFeetInches(wallAudit.ns.totalOuterSpan)})</span>
                          <span className={wallAudit.ns.remainingFreeFt >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                            Free: {formatFeetInches(Math.max(0, wallAudit.ns.remainingFreeFt))}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-stone-300">
                          Used: <strong>{formatFeetInches(wallAudit.ns.totalConsumedFt)}</strong> (Rooms {formatFeetInches(wallAudit.ns.roomsClearFt)} + Out {formatFeetInches(wallAudit.ns.outerWallsFt)} + {wallAudit.ns.innerWallCount}W {formatFeetInches(wallAudit.ns.innerWallsFt)})
                        </div>
                      </div>
                      <div className="p-1 rounded bg-white/90 dark:bg-stone-900/70 border border-emerald-200">
                        <div className="flex justify-between font-black text-slate-800 dark:text-stone-100">
                          <span>W–E ({formatFeetInches(wallAudit.ew.totalOuterSpan)})</span>
                          <span className={wallAudit.ew.remainingFreeFt >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
                            Free: {formatFeetInches(Math.max(0, wallAudit.ew.remainingFreeFt))}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-stone-300">
                          Used: <strong>{formatFeetInches(wallAudit.ew.totalConsumedFt)}</strong> (Rooms {formatFeetInches(wallAudit.ew.roomsClearFt)} + Out {formatFeetInches(wallAudit.ew.outerWallsFt)} + {wallAudit.ew.innerWallCount}W {formatFeetInches(wallAudit.ew.innerWallsFt)})
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyExactWallSpacing()}
                      className="w-full py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-black cursor-pointer shadow-2xs"
                    >
                      {isTa ? 'சரியான சுவர் இடைவெளி பொருத்து (9" & 4.5")' : 'Apply Exact Wall Spacing (9" & 4.5")'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStraightAlign('straighten-all')}
                      className="w-full py-1 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-black cursor-pointer shadow-2xs"
                    >
                      {isTa ? 'அனைத்து சுவர்களையும் நேராக சீரமை' : 'Straighten & Align All Walls'}
                    </button>
                  </div>

                  {/* Outer Wall Thickness (Uniform or 4-Side N/S/E/W) */}
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-black text-slate-800 dark:text-stone-100 text-[9.5px]">{isTa ? 'வெளிச் சுவர் (Outer)' : 'Outer Wall (in)'}</span>
                      <button
                        type="button"
                        onClick={() => updateWs({
                          outerUniform: !ws.outerUniform,
                          outerNorthIn: ws.outerNorthIn || ws.outerIn || 9,
                          outerSouthIn: ws.outerSouthIn || ws.outerIn || 9,
                          outerEastIn: ws.outerEastIn || ws.outerIn || 9,
                          outerWestIn: ws.outerWestIn || ws.outerIn || 9,
                        })}
                        className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-[8.5px] font-black cursor-pointer"
                      >
                        {ws.outerUniform ? 'N/S/E/W' : 'Uniform'}
                      </button>
                    </div>
                    {ws.outerUniform ? (
                      <div className="space-y-1">
                        <div className="grid grid-cols-4 gap-1">
                          {[4.5, 6, 9, 11.5].map((v) => (
                            <button key={v} type="button"
                              onClick={() => updateWs({ outerIn: v, outerNorthIn: v, outerSouthIn: v, outerEastIn: v, outerWestIn: v })}
                              className={`py-1 rounded border text-[9px] font-black cursor-pointer ${Number(ws.outerIn) === v ? 'bg-amber-600 border-amber-600 text-white' : 'bg-stone-50 dark:bg-stone-900 border-stone-300 text-slate-700 dark:text-stone-200'}`}>
                              {v}&quot;
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-[8.5px] font-bold text-slate-500">{isTa ? 'தனி (in):' : 'Custom (in):'}</span>
                          <input
                            type="number" min="0" max="36" step="0.5"
                            value={ws.outerIn}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value) || 0);
                              updateWs({ outerIn: v, outerNorthIn: v, outerSouthIn: v, outerEastIn: v, outerWestIn: v });
                            }}
                            className="w-full px-1.5 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-black text-center"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1">
                        {[
                          { k: 'outerNorthIn', l: 'North"' },
                          { k: 'outerSouthIn', l: 'South"' },
                          { k: 'outerEastIn',  l: 'East"' },
                          { k: 'outerWestIn',  l: 'West"' },
                        ].map((sd) => (
                          <div key={sd.k}>
                            <label className="block text-[8px] font-bold text-slate-500">{sd.l}</label>
                            <input
                              type="number" min="0" max="36" step="0.5"
                              value={ws[sd.k]}
                              onChange={(e) => updateWs({ [sd.k]: Math.max(0, Number(e.target.value) || 0) })}
                              className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-black text-center"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inner Partition Wall & Building Wall Height */}
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                    <div className="font-black text-slate-800 dark:text-stone-100 text-[9.5px]">
                      {isTa ? 'உள் சுவர் & சுவர் உயரம்' : 'Inner Wall & Wall Height'}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[4.5, 6, 9].map((v) => (
                        <button key={v} type="button"
                          onClick={() => updateWs({ defaultInnerIn: v })}
                          className={`py-1 rounded border text-[9px] font-black cursor-pointer ${Number(ws.defaultInnerIn) === v ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-stone-50 dark:bg-stone-900 border-stone-300 text-slate-700 dark:text-stone-200'}`}>
                          {v}&quot;
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 pt-1">
                      <span className="text-[8.5px] font-bold text-slate-500 shrink-0">{isTa ? 'உயரம் (ft):' : 'Wall Ht (ft):'}</span>
                      <input
                        type="number" min="7" max="24" step="0.5"
                        value={floorHeight}
                        onChange={(e) => {
                          const h = Math.max(7, Number(e.target.value) || 10);
                          onUpdateFloorHeight?.(h);
                          updateWs({ wallHeightFt: h });
                        }}
                        className="w-full px-1.5 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-black text-center"
                      />
                    </div>
                  </div>

                  {/* Compound Wall (Thickness + 4-Side Heights) */}
                  <div className="p-2 rounded-xl bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-800 dark:text-stone-100 text-[9.5px]">{isTa ? 'சுற்றுச்சுவர்' : 'Compound Wall'}</span>
                      <span className="text-[8.5px] font-bold text-emerald-700">{cw.totalPerimeterFt} Rft</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[4.5, 6, 9].map((v) => (
                        <button key={v} type="button"
                          onClick={() => updateWs({ compoundThicknessIn: v })}
                          className={`py-0.5 rounded border text-[9px] font-black cursor-pointer ${Number(ws.compoundThicknessIn) === v ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-stone-50 dark:bg-stone-900 border-stone-300 text-slate-700 dark:text-stone-200'}`}>
                          {v}&quot;
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      {[
                        { k: 'compoundNorthH', l: `N Ht (${cw.northLen}')` },
                        { k: 'compoundSouthH', l: `S Ht (${cw.southLen}')` },
                        { k: 'compoundEastH',  l: `E Ht (${cw.eastLen}')` },
                        { k: 'compoundWestH',  l: `W Ht (${cw.westLen}')` },
                      ].map((sd) => (
                        <div key={sd.k}>
                          <label className="block text-[7.5px] font-bold text-slate-500">{sd.l}</label>
                          <input
                            type="number" min="2" max="15" step="0.5"
                            value={ws[sd.k]}
                            onChange={(e) => updateWs({ compoundUniformHeight: false, [sd.k]: Math.max(2, Number(e.target.value) || 5) })}
                            className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[9.5px] font-black text-center"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Compound Gates & Gate Pillar Lights Manager */}
                    <div className="pt-1.5 mt-1 border-t border-stone-200 dark:border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-amber-900 dark:text-amber-300 text-[9px] inline-flex items-center gap-1">
                          <Lightbulb className="w-3 h-3 text-amber-500" />
                          <span>{isTa ? 'கேட் & தூண் விளக்குகள்' : 'Compound Gates & Lights'}</span>
                        </span>
                        {cw.totalGateLights > 0 && (
                          <span className="text-[8px] font-black px-1 py-0.5 rounded bg-amber-100 text-amber-900">
                            💡{cw.totalGateLights} ({cw.totalGateLightWatts}W)
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <button type="button"
                          onClick={() => addCompoundGate({ gateType: 'double_swing', label: isTa ? 'மெயின் கேட்' : 'Main Gate' })}
                          className="py-1 px-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[8.5px] font-black cursor-pointer shadow-2xs">
                          {isTa ? '+ மெயின் கேட்' : '+ Main Gate'}
                        </button>
                        <button type="button"
                          onClick={() => addCompoundGate({ gateType: 'wicket', widthFt: 4, label: isTa ? 'நடை கேட்' : 'Wicket Gate' })}
                          className="py-1 px-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-400 text-amber-900 text-[8.5px] font-black cursor-pointer">
                          {isTa ? '+ நடை கேட்' : '+ Wicket 4\''}
                        </button>
                      </div>
                      {compoundGates.length > 0 ? (
                        <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                          {compoundGates.map((g) => {
                            const isSelG = selection?.kind === 'compound_gate' && selection.id === g.id;
                            const lCnt = g.lightsEnabled
                              ? (GATE_LIGHT_PLACEMENTS.find((p) => p.id === g.lightPlacement)?.count || 2)
                              : 0;
                            return (
                              <div
                                key={g.id}
                                onClick={() => setSelection({ kind: 'compound_gate', id: g.id })}
                                className={`p-1 rounded-lg border cursor-pointer transition flex items-center justify-between gap-1 ${
                                  isSelG
                                    ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400'
                                    : 'bg-stone-50 dark:bg-stone-900 border-stone-200 dark:border-stone-700 hover:border-amber-300'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="text-[8.5px] font-black text-slate-800 dark:text-stone-100 truncate">
                                    {g.label} ({g.side})
                                  </div>
                                  <div className="text-[7.5px] font-bold text-slate-500">
                                    {g.widthFt}'×{g.heightFt}' • {lCnt > 0 ? `💡${lCnt}×${g.lightWatts}W` : 'Lights Off'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  title={g.lightsEnabled ? 'Turn Gate Lights Off' : 'Turn Gate Lights On'}
                                  onClick={(e) => { e.stopPropagation(); updateCompoundGate(g.id, { lightsEnabled: !g.lightsEnabled }, true); }}
                                  className={`p-0.5 rounded border cursor-pointer ${g.lightsEnabled ? 'bg-amber-400 border-amber-500 text-white' : 'bg-white border-stone-300 text-slate-400'}`}
                                >
                                  <Lightbulb className="w-2.5 h-2.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Gate"
                                  onClick={(e) => { e.stopPropagation(); deleteCompoundGate(g.id); }}
                                  className="px-1 py-0.5 rounded text-[9px] font-black text-rose-600 hover:bg-rose-100 cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-[8px] text-slate-500 leading-tight">
                          {isTa ? 'கேட் சேர்க்க கிளிக் செய்யவும் (தூண் விளக்குகளுடன்).' : 'Add a compound gate with customizable pillar lights on N/S/E/W wall.'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick List of Merged / Shared Room Walls */}
                  {sharedWallPairs.length > 0 && (
                    <div className="p-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-1.5">
                      <div className="font-black text-indigo-900 dark:text-indigo-200 text-[9px]">
                        {isTa ? `இணைந்த சுவர்கள் (${sharedWallPairs.length})` : `Merged / Shared Walls (${sharedWallPairs.length})`}
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                        {sharedWallPairs.map((pair) => (
                          <div key={pair.pairKey} className="p-1 rounded bg-white dark:bg-stone-900 border border-indigo-200/70 space-y-1">
                            <div className="text-[8.5px] font-bold text-slate-700 dark:text-stone-200 truncate">
                              {(isTa ? pair.roomA.ta : pair.roomA.en)} ↔ {(isTa ? pair.roomB.ta : pair.roomB.en)}
                            </div>
                            <div className="grid grid-cols-3 gap-0.5">
                              {[9, 4.5].map((val) => (
                                <button key={val} type="button"
                                  onClick={() => applySharedWallThickness(pair, val)}
                                  className={`py-0.5 rounded text-[8.5px] font-black border cursor-pointer ${Number(pair.thicknessIn) === val ? 'bg-amber-600 border-amber-600 text-white' : 'bg-stone-50 border-stone-300 text-slate-700'}`}>
                                  {`${val}"`}
                                </button>
                              ))}
                              <button type="button"
                                onClick={() => handleMergeRoomIds([pair.roomA.id, pair.roomB.id])}
                                className="py-0.5 rounded text-[8px] font-black border bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white cursor-pointer"
                                title="Fuse both rooms into 1 single unified room">
                                {isTa ? 'இணை' : 'Merge 1'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* DRAW TAB: MS Paint-Style Shapes, Lines, Arrows, Pencil, TextBox & Architectural/Vastu Symbols */}
            {toolTab === 'draw' && (() => {
              const toolIconMap = {
                line: Minus,
                dashed: Minus,
                arrow: MoveUpRight,
                double_arrow: ArrowLeftRight,
                elbow_arrow: CornerDownRight,
                curve: Spline,
                curved_arrow: TrendingUp,
                u_arrow: CornerUpLeft,
                rect: Square,
                round_rect: Square,
                ellipse: Circle,
                triangle: Triangle,
                right_triangle: Triangle,
                diamond: Diamond,
                pentagon: Pentagon,
                hexagon: Hexagon,
                octagon: Octagon,
                trapezoid: Square,
                star: Star,
                hatch_rect: Grid2X2,
                cross_box: XSquare,
                callout: MessageSquare,
                cloud: Cloud,
                textbox: Type,
                freehand: Pencil,
                highlighter: Highlighter,
                eraser: Eraser,
              };
              const applyStyleUpdate = (patch) => {
                setPaintStyle((prev) => ({ ...prev, ...patch }));
                if (selectedShapeObj) {
                  onBeforeCommit?.();
                  updateShapeById(selectedShapeObj.id, patch);
                }
              };
              return (
                <div className="space-y-2 text-[9.5px]">
                  {/* Mode Header + Select Pointer Reset */}
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-black text-slate-700 dark:text-stone-200 uppercase text-[8.5px]">
                      {isTa ? 'வடிவங்கள் & அம்புகள்' : 'Paint Shapes & Lines'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaintTool(null)}
                      className={`px-1.5 py-0.5 rounded-md border text-[8.5px] font-black inline-flex items-center gap-0.5 cursor-pointer ${
                        !paintTool ? 'bg-slate-800 border-slate-900 text-white' : 'bg-white border-stone-300 text-slate-700 hover:bg-stone-100'
                      }`}
                      title="Pointer / Select Mode (Esc)"
                    >
                      <MousePointer2 className="w-3 h-3" /><span>{isTa ? 'தேர்வு' : 'Select'}</span>
                    </button>
                  </div>

                  {/* 13 Paint Draw Tools (Click & Drag on Canvas) */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-2 gap-1">
                    {PAINT_DRAW_TOOLS.map((tool) => {
                      const TIcon = toolIconMap[tool.id] || Shapes;
                      const active = paintTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          title={tool.desc}
                          onClick={() => {
                            setPaintTool((cur) => (cur === tool.id ? null : tool.id));
                            setMeasureMode(false);
                            setShapeSculptTool(null);
                            setWholePlanMode(false);
                            setLayers((prev) => ({ ...prev, shapes: true }));
                          }}
                          className={`p-1.5 rounded-lg border flex flex-col items-center gap-0.5 text-[8.5px] font-bold cursor-pointer transition ${
                            active
                              ? 'bg-rose-600 border-rose-700 text-white shadow-xs'
                              : 'bg-white dark:bg-stone-950 hover:bg-amber-50 border-stone-200 dark:border-stone-700 text-slate-700 dark:text-stone-200'
                          }`}
                        >
                          <TIcon className={`w-3.5 h-3.5 ${tool.id === 'dashed' ? 'opacity-70' : ''}`} />
                          <span className="leading-tight text-center">{isTa ? tool.ta : tool.en}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Paint Color, Fill, Width & Dash Controls */}
                  <div className="p-1.5 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[8.5px] font-black text-slate-600 dark:text-stone-300">{isTa ? 'கோட்டு நிறம்' : 'Stroke Color'}</span>
                      <input
                        type="color"
                        value={paintStyle.stroke}
                        onChange={(e) => applyStyleUpdate({ stroke: e.target.value })}
                        className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        title="Custom Stroke Color"
                      />
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {PAINT_STROKE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => applyStyleUpdate({ stroke: c })}
                          style={{ backgroundColor: c }}
                          className={`h-4 rounded border cursor-pointer ${paintStyle.stroke === c ? 'ring-2 ring-amber-500 border-white' : 'border-stone-300'}`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-stone-100 dark:border-stone-800">
                      <span className="text-[8.5px] font-black text-slate-600 dark:text-stone-300">{isTa ? 'உள் நிறம்' : 'Fill Color'}</span>
                      <input
                        type="color"
                        value={paintStyle.fill === 'none' ? '#FEF3C7' : paintStyle.fill}
                        onChange={(e) => applyStyleUpdate({ fill: e.target.value })}
                        className="w-5 h-4 p-0 border-0 bg-transparent cursor-pointer"
                        title="Custom Fill Color"
                      />
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {PAINT_FILL_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => applyStyleUpdate({ fill: c })}
                          title={c === 'none' ? 'No Fill (Transparent)' : c}
                          style={{ backgroundColor: c === 'none' ? '#FFFFFF' : c }}
                          className={`h-4 rounded border cursor-pointer relative overflow-hidden ${paintStyle.fill === c ? 'ring-2 ring-amber-500 border-amber-600' : 'border-stone-300'}`}
                        >
                          {c === 'none' && <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-rose-500">/</span>}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-5 gap-0.5 pt-1 border-t border-stone-100 dark:border-stone-800">
                      {PAINT_STROKE_WIDTHS.map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => applyStyleUpdate({ strokeWidth: w })}
                          className={`py-0.5 rounded border text-[8px] font-black cursor-pointer ${
                            Number(paintStyle.strokeWidth) === w
                              ? 'bg-amber-600 border-amber-700 text-white'
                              : 'bg-stone-50 border-stone-200 text-slate-700'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { id: 'solid',  lbl: '───' },
                        { id: 'dashed', lbl: '- - -' },
                        { id: 'dotted', lbl: '• • •' },
                      ].map((ls) => (
                        <button
                          key={ls.id}
                          type="button"
                          onClick={() => applyStyleUpdate({ lineStyle: ls.id })}
                          className={`py-0.5 rounded border text-[8.5px] font-black cursor-pointer ${
                            paintStyle.lineStyle === ls.id
                              ? 'bg-indigo-600 border-indigo-700 text-white'
                              : 'bg-stone-50 border-stone-200 text-slate-700'
                          }`}
                        >
                          {ls.lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1-Click Architectural & Vastu Design Symbols */}
                  <div className="space-y-1">
                    <div className="font-black text-slate-700 dark:text-stone-200 uppercase text-[8.5px]">
                      {isTa ? 'வடிவமைப்பு & வாஸ்து குறியீடுகள்' : 'Design & Vastu Symbols'}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {PAINT_STAMP_SYMBOLS.map((sym) => (
                        <button
                          key={sym.id}
                          type="button"
                          onClick={() => addPaintSymbol(sym)}
                          className={`px-1.5 py-1 rounded-lg border text-[8.5px] font-bold text-left truncate cursor-pointer transition hover:brightness-95 ${
                            sym.category === 'vastu'
                              ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300/80 text-amber-950 dark:text-amber-200'
                              : 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-300/80 text-sky-950 dark:text-sky-200'
                          }`}
                        >
                          + {isTa ? sym.ta : sym.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  {shapesList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onBeforeCommit?.();
                        patchExtras((prev) => ({ ...prev, shapes: [] }));
                        setSelectedItems((prev) => prev.filter((s) => s.kind !== 'shape'));
                      }}
                      className="w-full py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[8.5px] font-black cursor-pointer"
                    >
                      {isTa ? `அனைத்து வடிவங்களையும் அழி (${shapesList.length})` : `Clear All Drawings (${shapesList.length})`}
                    </button>
                  )}
                </div>
              );
            })()}

            {toolTab === 'furniture' && (
              <div className="space-y-2.5">
                <div className="space-y-1">
                  <div className="text-[8.5px] font-black uppercase text-amber-800 dark:text-amber-300 px-0.5 flex items-center gap-1">
                    <Lightbulb className="w-3 h-3 text-amber-500" />
                    <span>{isTa ? 'விளக்குகள் & மின் சாதனங்கள்' : 'Lights & Electricals'}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-2 gap-1">
                    {[
                      { k: 'ceiling_light',   en: 'Ceiling LED', ta: 'சீலிங் LED',   col: 'border-amber-300 text-amber-900 bg-amber-50/60' },
                      { k: 'wall_light',      en: 'Wall Light',  ta: 'சுவர் விளக்கு', col: 'border-yellow-400 text-yellow-900 bg-yellow-50/60' },
                      { k: 'tube_light',      en: 'Tube Light',  ta: 'டியூப் லைட்',   col: 'border-amber-200 text-amber-950 bg-amber-50/40' },
                      { k: 'chandelier',      en: 'Chandelier',  ta: 'சரவிளக்கு',     col: 'border-orange-300 text-orange-900 bg-orange-50/50' },
                      { k: 'spot_light',      en: 'Spot Light',  ta: 'ஃபோகஸ் லைட்',   col: 'border-yellow-300 text-amber-900 bg-yellow-50/40' },
                      { k: 'gate_lamp',       en: 'Gate Lamp',   ta: 'கேட் விளக்கு',  col: 'border-amber-400 text-amber-950 bg-amber-50/60' },
                      { k: 'ceiling_fan',     en: 'Ceiling Fan', ta: 'சீலிங் ஃபேன்',  col: 'border-sky-300 text-sky-900 bg-sky-50/50' },
                      { k: 'exhaust_fan',     en: 'Exhaust Fan', ta: 'எக்ஸாஸ்ட்',     col: 'border-teal-300 text-teal-900 bg-teal-50/50' },
                      { k: 'switch_board',    en: 'Switch Brd',  ta: 'சுவிட்ச் போர்டு', col: 'border-slate-400 text-slate-900 bg-slate-100/70' },
                      { k: 'db_box',          en: 'Main DB',     ta: 'மெயின் DB',     col: 'border-orange-400 text-orange-950 bg-orange-50/70' },
                      { k: 'socket_16a',      en: 'Power 16A',   ta: '16A பவர்',      col: 'border-red-300 text-red-900 bg-red-50/60' },
                      { k: 'socket_6a',       en: 'Socket 6A',   ta: '6A சாக்கெட்',   col: 'border-indigo-300 text-indigo-900 bg-indigo-50/50' },
                      { k: 'eb_meter',        en: 'EB Meter',    ta: 'EB மீட்டர்',    col: 'border-slate-500 text-slate-900 bg-slate-100/80' },
                      { k: 'inverter',        en: 'Inverter',    ta: 'இன்வெர்ட்டர்',   col: 'border-emerald-300 text-emerald-900 bg-emerald-50/50' },
                      { k: 'geyser',          en: 'Geyser',      ta: 'கீசர்',         col: 'border-rose-300 text-rose-900 bg-rose-50/50' },
                      { k: 'tv_unit',         en: 'TV Unit',     ta: 'TV யூனிட்',     col: 'border-indigo-300 text-indigo-950 bg-indigo-50/50' },
                      { k: 'fridge',          en: 'Fridge',      ta: 'ஃபிரிட்ஜ்',     col: 'border-cyan-300 text-cyan-900 bg-cyan-50/50' },
                      { k: 'washing_machine', en: 'Wash M/c',    ta: 'வாஷிங் M/c',    col: 'border-blue-300 text-blue-900 bg-blue-50/50' },
                      { k: 'water_pump',      en: 'Motor Pump',  ta: 'நீர் மோட்டார்', col: 'border-sky-400 text-sky-950 bg-sky-50/60' },
                      { k: 'cctv',            en: 'CCTV Cam',    ta: 'CCTV கேமரா',    col: 'border-blue-400 text-blue-950 bg-blue-50/60' },
                      { k: 'wifi_router',     en: 'Wi-Fi',       ta: 'வைஃபை',         col: 'border-cyan-400 text-cyan-950 bg-cyan-50/50' },
                      { k: 'door_bell',       en: 'Door Bell',   ta: 'அழைப்பு மணி',   col: 'border-violet-300 text-violet-900 bg-violet-50/50' },
                    ].map((item) => (
                      <button key={item.k} type="button" onClick={() => (item.k === 'gate' ? addCompoundGate({ gateType: 'double_swing', label: isTa ? 'மெயின் கேட்' : 'Main Gate' }) : addProp(item.k))}
                        className={`p-1.5 rounded-xl border text-[9px] font-bold hover:brightness-95 cursor-pointer transition text-center ${item.col}`}>
                        + {isTa ? item.ta : item.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 pt-1 border-t border-stone-200 dark:border-stone-800">
                  <div className="text-[8.5px] font-black uppercase text-slate-600 dark:text-stone-300 px-0.5">
                    {isTa ? 'மரச்சாமான்கள் & வாஸ்து' : 'Furniture & Vastu Items'}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-2 gap-1">
                    {[
                      { k: 'bed', en: 'Bed (S)', ta: 'படுக்கை', col: 'border-violet-300 text-violet-900 bg-violet-50/40' },
                      { k: 'sofa', en: 'L-Sofa', ta: 'சோபா', col: 'border-amber-300 text-amber-900 bg-amber-50/40' },
                      { k: 'dining_table', en: 'Dining 6P', ta: 'உணவு மேசை', col: 'border-emerald-300 text-emerald-900 bg-emerald-50/40' },
                      { k: 'kitchen_counter', en: 'Kitchen Slab', ta: 'சமையல் மேடை', col: 'border-rose-300 text-rose-900 bg-rose-50/40' },
                      { k: 'stove', en: 'Stove (E)', ta: 'அடுப்பு', col: 'border-red-300 text-red-900 bg-red-50/40' },
                      { k: 'sink', en: 'Sink (NE)', ta: 'சிங்க்', col: 'border-sky-300 text-sky-900 bg-sky-50/40' },
                      { k: 'wardrobe', en: 'Wardrobe', ta: 'அலமாரி', col: 'border-stone-400 text-stone-800 bg-stone-100/60' },
                      { k: 'study_desk', en: 'Study Desk', ta: 'படிப்பு மேசை', col: 'border-indigo-300 text-indigo-900 bg-indigo-50/40' },
                      { k: 'safe', en: 'Safe (N)', ta: 'பீரோ', col: 'border-amber-400 text-amber-900 bg-amber-50/50' },
                      { k: 'puja_idol', en: 'Puja Idol', ta: 'பூஜை', col: 'border-orange-300 text-orange-900 bg-orange-50/40' },
                      { k: 'wc', en: 'WC (N-S)', ta: 'WC', col: 'border-pink-300 text-pink-900 bg-pink-50/40' },
                      { k: 'wash_basin', en: 'Basin', ta: 'பேசின்', col: 'border-cyan-300 text-cyan-900 bg-cyan-50/40' },
                      { k: 'ac', en: 'AC / Inv', ta: 'AC/Inv', col: 'border-cyan-400 text-cyan-900 bg-cyan-50/50' },
                      { k: 'solar', en: 'Solar', ta: 'சோலார்', col: 'border-yellow-400 text-yellow-900 bg-yellow-50/50' },
                      { k: 'rwh', en: 'RWH Pit', ta: 'மழைநீர்', col: 'border-emerald-400 text-emerald-900 bg-emerald-50/50' },
                      { k: 'tulsi', en: 'Tulsi (NE)', ta: 'துளசி மாடம்', col: 'border-lime-400 text-lime-900 bg-lime-50/50' },
                      { k: 'gate', en: 'Main Gate', ta: 'மெயின் கேட்', col: 'border-slate-400 text-slate-900 bg-slate-100/60' },
                      { k: 'tree', en: 'Tree (S/W)', ta: 'மரம்', col: 'border-green-400 text-green-900 bg-green-50/50' },
                    ].map((item) => (
                      <button key={item.k} type="button" onClick={() => (item.k === 'gate' ? addCompoundGate({ gateType: 'double_swing', label: isTa ? 'மெயின் கேட்' : 'Main Gate' }) : addProp(item.k))}
                        className={`p-1.5 rounded-xl border text-[9px] font-bold hover:brightness-95 cursor-pointer transition text-center ${item.col}`}>
                        + {isTa ? item.ta : item.en}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {toolTab === 'mep' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-2 gap-1.5">
                  <button type="button" onClick={() => addSubLine('elec')}
                    className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-orange-50 border border-orange-300 flex flex-col items-center gap-1 text-[10px] font-bold text-orange-900 cursor-pointer">
                    <Zap className="w-4 h-4 text-orange-600" /><span>{isTa ? '+ வயர்' : '+ Sub-Wire'}</span>
                  </button>
                  <button type="button" onClick={() => addSubLine('water')}
                    className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-blue-50 border border-blue-300 flex flex-col items-center gap-1 text-[10px] font-bold text-blue-900 cursor-pointer">
                    <Droplets className="w-4 h-4 text-blue-600" /><span>{isTa ? '+ நீர்' : '+ Water'}</span>
                  </button>
                  <button type="button" onClick={() => addSubLine('drain')}
                    className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-fuchsia-50 border border-fuchsia-300 flex flex-col items-center gap-1 text-[10px] font-bold text-fuchsia-900 cursor-pointer">
                    <Plus className="w-4 h-4 text-fuchsia-700" /><span>{isTa ? '+ கழிவு' : '+ Drain'}</span>
                  </button>
                  <button type="button" onClick={() => addProp('car')}
                    className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-slate-100 border border-slate-300 flex flex-col items-center gap-1 text-[10px] font-bold text-slate-800 cursor-pointer">
                    <Car className="w-4 h-4 text-slate-700" /><span>{isTa ? '+ கார்' : '+ Car'}</span>
                  </button>
                  <button type="button" onClick={() => addProp('bike')}
                    className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-slate-100 border border-slate-300 flex flex-col items-center gap-1 text-[10px] font-bold text-slate-800 cursor-pointer">
                    <Bike className="w-4 h-4 text-slate-600" /><span>{isTa ? '+ பைக்' : '+ Bike'}</span>
                  </button>
                  <button type="button" onClick={() => traceFileRef.current?.click()}
                    className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-300 flex flex-col items-center gap-1 text-[10px] font-bold text-sky-900 cursor-pointer">
                    <Upload className="w-4 h-4 text-sky-600" /><span>{isTa ? 'வரைபடம்' : 'Trace Plan'}</span>
                  </button>
                </div>

                {/* Toggle / Delete / Restore Site Utilities, Routing Dots & Site Boxes */}
                <div className="pt-1.5 border-t border-stone-200 dark:border-stone-800 space-y-1">
                  <div className="text-[8.5px] font-black uppercase text-slate-500 px-0.5">
                    {isTa ? 'வசதிகள் & வெளிப்புற அமைப்பு (✓=நீக்கு / +=சேர்)' : 'Site Utilities & Boxes (Click to Toggle)'}
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-2 gap-1">
                    {[
                      { k: 'borewell', active: hasBorewell, en: 'Borewell', ta: 'போர்வெல்', onCls: 'bg-blue-50 hover:bg-rose-50 border-blue-400 text-blue-900', offCls: 'border-blue-300 text-slate-600' },
                      { k: 'sump', active: hasSump, en: 'Sump', ta: 'சம்ப்', onCls: 'bg-sky-50 hover:bg-rose-50 border-sky-400 text-sky-900', offCls: 'border-sky-300 text-slate-600' },
                      { k: 'septic', active: hasSeptic, en: 'Septic', ta: 'செப்டிக்', onCls: 'bg-pink-50 hover:bg-rose-50 border-pink-400 text-pink-900', offCls: 'border-pink-300 text-slate-600' },
                      { k: 'oht', active: hasOht, en: 'OHT', ta: 'OHT', onCls: 'bg-violet-50 hover:bg-rose-50 border-violet-400 text-violet-900', offCls: 'border-violet-300 text-slate-600' },
                      { k: 'db', active: hasDb, en: 'DB ⚡', ta: 'DB ⚡', onCls: 'bg-orange-50 hover:bg-rose-50 border-orange-400 text-orange-900', offCls: 'border-orange-300 text-slate-600' },
                      { k: 'portico', active: hasPortico, en: 'Portico', ta: 'போர்டிகோ', onCls: 'bg-yellow-50 hover:bg-rose-50 border-amber-400 text-amber-900', offCls: 'border-amber-300 text-slate-600' },
                      { k: 'parking', active: hasParking, en: 'Parking', ta: 'பார்க்கிங்', onCls: 'bg-slate-100 hover:bg-rose-50 border-slate-400 text-slate-900', offCls: 'border-slate-300 text-slate-600' },
                      ...(stairLocation === 'outside'
                        ? [{ k: 'extStair', active: hasExtStair, en: 'Ext Stairs', ta: 'வெளிப் படி', onCls: 'bg-slate-100 hover:bg-rose-50 border-slate-500 text-slate-900', offCls: 'border-slate-300 text-slate-600' }]
                        : []),
                      { k: 'waterNode', active: hasWaterNode, en: 'Water Dot', ta: 'நீர் புள்ளி', onCls: 'bg-sky-50 hover:bg-rose-50 border-sky-400 text-sky-900', offCls: 'border-sky-300 text-slate-600' },
                      { k: 'drainNode', active: hasDrainNode, en: 'Drain Dot', ta: 'கழிவு புள்ளி', onCls: 'bg-fuchsia-50 hover:bg-rose-50 border-fuchsia-400 text-fuchsia-900', offCls: 'border-fuchsia-300 text-slate-600' },
                    ].map((u) => (
                      <button
                        key={u.k}
                        type="button"
                        onClick={() => setUtilityVisible(u.k, !u.active)}
                        className={`px-1.5 py-1.5 rounded-lg border text-[9px] font-bold cursor-pointer transition text-center truncate ${u.active ? u.onCls : `bg-white dark:bg-stone-950 border-dashed hover:bg-stone-50 ${u.offCls}`}`}
                        title={u.active ? `Click to delete ${u.en} from blueprint & 3D` : `Click to add ${u.en} back to blueprint & 3D`}
                      >
                        {u.active ? `✓ ${isTa ? u.ta : u.en} ×` : `+ ${isTa ? u.ta : u.en}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Live Vastu Openings Counter */}
            <div className="mt-auto pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-[10px] font-bold px-1">
              <span className={isVastuEvenCountGood(doorCount) ? 'text-emerald-700' : 'text-amber-700'}>
                Doors: {doorCount} {isVastuEvenCountGood(doorCount) ? '✓' : ''}
              </span>
              <span className={windowCount === 0 || isVastuEvenCountGood(windowCount) ? 'text-emerald-700' : 'text-amber-700'}>
                Win: {windowCount} {windowCount > 0 && isVastuEvenCountGood(windowCount) ? '✓' : ''}
              </span>
            </div>
          </div>
        )}

        {/* CENTER PANE: LARGE ZOOMABLE 2D ARCHITECTURAL CANVAS OR LIVE 3D VIEW */}
        <div className="flex flex-col min-w-0 min-h-0">
          {viewDim === '3d' && !compactPrintOnly ? (
            <Suspense fallback={<div className="min-h-[420px] flex items-center justify-center rounded-xl bg-slate-900 text-amber-300 text-xs font-bold">Loading 3D Architectural Studio...</div>}>
            <Vastu3DViewer
              plan={plan}
              floors={floors}
              activeFloorId={activeFloorId}
              facingDir={facingDir}
              isTa={isTa}
              porticoSide={porticoSide}
              parkingSide={parkingSide}
              balconies={balconies}
              floorHeight={floorHeight}
              wallSpecs={wallSpecs}
              showMep={showWiring}
              show2DElec={showWiring && layers.electrical && (sheetMode === 'all' || sheetMode === 'electrical')}
              show2DPlumb={showWiring && layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing')}
              show2DColumns={layers.columns}
              show2DOpenings={layers.doorsWin}
              show2DFurniture={layers.furniture}
              clientName={clientName}
              cadExtras={cadExtras}
              onUpdateCadExtras={onUpdateCadExtras}
              onUpdateRooms={onUpdateRooms}
              onAddCustomRoom={onAddCustomRoom}
              onDuplicateRoom={onDuplicateRoom}
              onDuplicateRooms={onDuplicateRooms}
              onDeleteRoom={onDeleteRoom}
              onDeleteRooms={onDeleteRooms}
              onMergeRooms={onMergeRooms}
              onUpdateSetbacks={onUpdateSetbacks}
              onTransformWholePlan={onTransformWholePlan}
              onBeforeCommit={onBeforeCommit}
            />
            </Suspense>
          ) : (
          <div
            onWheel={(e) => {
              if (!e.ctrlKey && !e.metaKey) return;
              e.preventDefault();
              setZoom((z) => Math.max(0.7, Math.min(1.8, Number((z + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2)))));
            }}
            className={`w-full overflow-auto bg-[#F5EFE2] dark:bg-[#14100E] rounded-xl border border-amber-200/90 dark:border-amber-900/40 p-2 sm:p-3 select-none flex items-center justify-center ${isFullscreen ? 'flex-1 min-h-0' : ''}`}
          >
            <svg
              ref={svgRef}
              viewBox={`0 0 ${svgW} ${svgH}`}
              style={
                !compactPrintOnly
                  ? isFullscreen && zoom === 1
                    ? { width: 'auto', height: '100%', maxHeight: '100%', maxWidth: '100%', cursor: paintTool === 'eraser' ? 'not-allowed' : (measureMode || shapeSculptTool || paintTool) ? 'crosshair' : wholePlanMode ? 'grab' : undefined }
                    : { width: `${Math.round(zoom * 100)}%`, maxWidth: zoom <= 1 ? '100%' : 'none', cursor: paintTool === 'eraser' ? 'not-allowed' : (measureMode || shapeSculptTool || paintTool) ? 'crosshair' : wholePlanMode ? 'grab' : undefined }
                  : undefined
              }
              className="mx-auto block touch-none rounded-lg shadow-sm"
              xmlns="http://www.w3.org/2000/svg"
              onPointerDown={(e) => {
                if (measureMode || compactPrintOnly) return;
                if (paintTool === 'eraser') return;
                if (paintTool) {
                  startDrag(e, { type: 'paint-draw', shapeType: paintTool });
                  return;
                }
                if (shapeSculptTool && selectedRoomId) {
                  startDrag(e, { type: 'room-sculpt', roomId: selectedRoomId, sculptOp: shapeSculptTool });
                  return;
                }
                if (wholePlanMode) {
                  startDrag(e, { type: 'whole-build-move' });
                  return;
                }
                const pt = clientToSvg(e.clientX, e.clientY);
                setMarqueeBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
                startDrag(e, {
                  type: 'marquee',
                  additive: e.shiftKey || multiSelectMode,
                  prevSelected: selectedItems,
                });
              }}
              onClick={(e) => {
                if (measureMode) {
                  const pt = clientToSvg(e.clientX, e.clientY);
                  setMeasurePts((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
                  return;
                }
              }}
            >
          <defs>
            <pattern id="vastuCadGrid" width={Math.max(10, pxPerFt * 2)} height={Math.max(10, pxPerFt * 2)} patternUnits="userSpaceOnUse">
              <path d={`M ${Math.max(10, pxPerFt * 2)} 0 L 0 0 0 ${Math.max(10, pxPerFt * 2)}`} fill="none" stroke="#F1E5C9" strokeWidth="0.7" />
            </pattern>
            <marker id="entArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#B91C1C" />
            </marker>
          </defs>

          <rect x="0" y="0" width={svgW} height={svgH} fill="#FFFDF8" />

          {/* Dynamic Blueprint Header (Auto-Updates with Floor Name, Plot, Build, Portico & Parking Directions/Sizes!) */}
          <text x="20" y="21" fontSize="11.5" fontWeight="900" fill="#0F2340" fontFamily="Segoe UI, Nirmala UI, sans-serif">
            {isTa
              ? `ஆஸ்ட்ரோஜித் — ${activeFloorLabel} வாஸ்து CAD & வயரிங் வரைபடம்`
              : `ASTROJIT — ${String(activeFloorLabel || 'GROUND FLOOR').toUpperCase()} VASTU CAD & WIRING BLUEPRINT`}
          </text>
          <text x="20" y="35" fontSize="8.3" fontWeight="700" fill="#475569" fontFamily="Segoe UI, Nirmala UI, sans-serif">
            {`${buildingStatus === 'old' ? (isTa ? 'பழைய கட்டிடம்' : 'Old') : (isTa ? 'புதிய கட்டிடம்' : 'New')}${propertyTypeLabel ? ` (${propertyTypeLabel})` : ''} • Plot ${nFt}'×${eFt}' • Build (incl. Walls) ${wallBreakdown.labelOuterW}×${wallBreakdown.labelOuterH} (${wallBreakdown.totalOuterAreaSqFt} sf | Inner ${wallBreakdown.innerAreaSqFt} sf | Walls ${wallBreakdown.totalWallAreaSqFt} sf) • H:${floorHeight}' • ${facingDir}`}
          </text>

          {/* Compass Rose (Rotated Live by Compass Degree 0°–360°) */}
          <g transform={`translate(${svgW - 44}, 30)`}>
            <circle cx="0" cy="0" r="20" fill="#0F2340" stroke="#D97706" strokeWidth="1.5" />
            <g transform={`rotate(${Number(compassDeg) || 0})`}>
              <polygon points="0,-15 4,0 0,3 -4,0" fill="#F59E0B" />
              <polygon points="0,15 4,0 0,-3 -4,0" fill="#94A3B8" />
              <text x="0" y="-17.5" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#D97706">N</text>
            </g>
            <text x="0" y="3" textAnchor="middle" fontSize="6" fontWeight="900" fill="#FFFFFF">{`${Math.round(Number(compassDeg) || 0)}°`}</text>
          </g>

          {/* 4-Side Plot Boundary */}
          <polygon points={plotPolygonPoints} fill="url(#vastuCadGrid)" stroke="#0F2340" strokeWidth="2.2" strokeDasharray="8 4" />

          {/* User-Defined Compound Gates & Gate Pillar Lights (Interactive — Click to Define / Drag along Compound Wall) */}
          {compoundGates.map((g) => {
            const gSide = String(g.side || 'E').toUpperCase();
            const isHoriz = gSide === 'N' || gSide === 'S';
            const sideLen = getCompoundSideLen(gSide);
            const gW = Math.min(Math.max(2.5, Number(g.widthFt) || 10), Math.max(2.5, sideLen - 1));
            const gOff = Math.max(0.5, Math.min(Math.max(0.5, sideLen - gW - 0.5), Number(g.offsetFt) || 2));
            const gLenPx = gW * pxPerFt;
            const pSizePx = Math.max(6, Math.min(13, ((Number(g.pillarSizeIn) || 15) / 12) * pxPerFt));
            const isSelG = selection?.kind === 'compound_gate' && selection.id === g.id;
            const vastuEval = evaluateCompoundGateVastu(g, sideLen);
            const lightColorDef = GATE_LIGHT_COLORS.find((c) => c.id === g.lightColor) || GATE_LIGHT_COLORS[0];
            const gateLights = getCompoundGateLights(g, Math.max(nFt, sFt), Math.max(eFt, wFt));

            // Compute start/end pixel coordinates along the exact plot boundary wall
            let x1, y1, x2, y2, inSign;
            if (gSide === 'N') {
              x1 = plotX + gOff * pxPerFt;
              y1 = plotY;
              x2 = x1 + gLenPx;
              y2 = plotY;
              inSign = 1; // inward is +Y (South)
            } else if (gSide === 'S') {
              x1 = plotX + gOff * pxPerFt;
              y1 = plotY + plotRectH;
              x2 = x1 + gLenPx;
              y2 = y1;
              inSign = -1; // inward is -Y (North)
            } else if (gSide === 'E') {
              x1 = plotX + plotRectW;
              y1 = plotY + gOff * pxPerFt;
              x2 = x1;
              y2 = y1 + gLenPx;
              inSign = -1; // inward is -X (West)
            } else {
              x1 = plotX;
              y1 = plotY + gOff * pxPerFt;
              x2 = x1;
              y2 = y1 + gLenPx;
              inSign = 1; // inward is +X (East)
            }
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const swingR = Math.min(gLenPx / (g.gateType === 'single_swing' || g.gateType === 'wicket' ? 1.15 : 2.05), 34);
            const lightBadgeTxt = gateLights.length > 0 ? ` • 💡${gateLights.length}×${g.lightWatts}W` : '';

            return (
              <g
                key={g.id}
                style={{ cursor: isHoriz ? 'ew-resize' : 'ns-resize' }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSelection({ kind: 'compound_gate', id: g.id });
                  startDrag(e, {
                    type: 'compound-gate-drag',
                    gateId: g.id,
                    gateSide: gSide,
                    gateWidthFt: gW,
                    startOffsetFt: gOff,
                  });
                }}
              >
                {/* Underground Armoured Supply Cable to Gate Lights (shown on Electrical / MEP sheet) */}
                {showElectrical && gateLights.length > 0 && (
                  <path
                    d={`M ${(bX + dbFt.x * pxPerFt).toFixed(1)} ${(bY + dbFt.y * pxPerFt).toFixed(1)} L ${midX.toFixed(1)} ${(bY + dbFt.y * pxPerFt).toFixed(1)} L ${midX.toFixed(1)} ${midY.toFixed(1)}`}
                    fill="none"
                    stroke="#D97706"
                    strokeWidth="1.3"
                    strokeDasharray="4 2.5"
                    opacity="0.78"
                    pointerEvents="none"
                  />
                )}

                {/* Clear architectural opening cutting the dashed compound wall */}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#FFFDF7" strokeWidth="6" />

                {/* Selection Glow Halo */}
                {isSelG && (
                  <rect
                    x={isHoriz ? x1 - pSizePx - 3 : x1 - 12}
                    y={isHoriz ? y1 - 12 : y1 - pSizePx - 3}
                    width={isHoriz ? gLenPx + pSizePx * 2 + 6 : 24}
                    height={isHoriz ? 24 : gLenPx + pSizePx * 2 + 6}
                    rx="5"
                    fill="#F59E0B"
                    fillOpacity="0.14"
                    stroke="#D97706"
                    strokeWidth="1.8"
                    strokeDasharray="4 2"
                    className="no-print"
                  />
                )}

                {/* Gate Leaf Architectural Symbol by Type */}
                {g.gateType === 'sliding' ? (
                  <g>
                    {/* Track rail */}
                    <line
                      x1={isHoriz ? x1 - 4 : x1 + inSign * 2}
                      y1={isHoriz ? y1 + inSign * 2 : y1 - 4}
                      x2={isHoriz ? x2 + gLenPx * 0.25 : x2 + inSign * 2}
                      y2={isHoriz ? y2 + inSign * 2 : y2 + gLenPx * 0.25}
                      stroke="#475569"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                    {/* Sliding Iron Leaf */}
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1E293B" strokeWidth="4.2" strokeLinecap="round" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="4 3" />
                  </g>
                ) : (g.gateType === 'single_swing' || g.gateType === 'wicket') ? (
                  <g>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1E293B" strokeWidth={g.gateType === 'wicket' ? 2.6 : 3.6} strokeLinecap="round" />
                    {isHoriz ? (
                      <>
                        <line x1={x1} y1={y1} x2={x1} y2={y1 + inSign * swingR} stroke="#334155" strokeWidth="1.5" />
                        <path d={`M ${x1} ${y1 + inSign * swingR} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 0 : 1} ${x1 + swingR} ${y1}`} fill="none" stroke="#92400E" strokeWidth="1.1" strokeDasharray="2.5 2" />
                      </>
                    ) : (
                      <>
                        <line x1={x1} y1={y1} x2={x1 + inSign * swingR} y2={y1} stroke="#334155" strokeWidth="1.5" />
                        <path d={`M ${x1 + inSign * swingR} ${y1} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 1 : 0} ${x1} ${y1 + swingR}`} fill="none" stroke="#92400E" strokeWidth="1.1" strokeDasharray="2.5 2" />
                      </>
                    )}
                  </g>
                ) : (
                  /* Double Swing & Arch + Double */
                  <g>
                    {/* Dual Gate Leaves with center seam */}
                    <line x1={x1} y1={y1} x2={isHoriz ? midX - 1.5 : midX} y2={isHoriz ? midY : midY - 1.5} stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
                    <line x1={isHoriz ? midX + 1.5 : midX} y1={isHoriz ? midY : midY + 1.5} x2={x2} y2={y2} stroke="#1E293B" strokeWidth="3.8" strokeLinecap="round" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D97706" strokeWidth="1" strokeDasharray="3 3" opacity="0.85" />
                    {/* Dual Inward Swing Arcs */}
                    {isHoriz ? (
                      <>
                        <path d={`M ${x1} ${y1 + inSign * swingR} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 0 : 1} ${x1 + swingR} ${y1}`} fill="none" stroke="#92400E" strokeWidth="1" strokeDasharray="2.2 2" />
                        <path d={`M ${x2} ${y2 + inSign * swingR} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 1 : 0} ${x2 - swingR} ${y2}`} fill="none" stroke="#92400E" strokeWidth="1" strokeDasharray="2.2 2" />
                      </>
                    ) : (
                      <>
                        <path d={`M ${x1 + inSign * swingR} ${y1} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 1 : 0} ${x1} ${y1 + swingR}`} fill="none" stroke="#92400E" strokeWidth="1" strokeDasharray="2.2 2" />
                        <path d={`M ${x2 + inSign * swingR} ${y2} A ${swingR} ${swingR} 0 0 ${inSign > 0 ? 0 : 1} ${x2} ${y2 - swingR}`} fill="none" stroke="#92400E" strokeWidth="1" strokeDasharray="2.2 2" />
                      </>
                    )}
                    {/* Overhead Decorative Arch indicator for arch_double */}
                    {g.gateType === 'arch_double' && (
                      <line
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#B45309"
                        strokeWidth="6.5"
                        opacity="0.22"
                      />
                    )}
                  </g>
                )}

                {/* Solid RCC Gate Pillars (Left & Right) */}
                {g.hasPillars && (
                  <>
                    <rect
                      x={x1 - pSizePx / 2}
                      y={y1 - pSizePx / 2}
                      width={pSizePx}
                      height={pSizePx}
                      rx="1.5"
                      fill="#0F2340"
                      stroke="#F59E0B"
                      strokeWidth="1.1"
                    />
                    <rect
                      x={x2 - pSizePx / 2}
                      y={y2 - pSizePx / 2}
                      width={pSizePx}
                      height={pSizePx}
                      rx="1.5"
                      fill="#0F2340"
                      stroke="#F59E0B"
                      strokeWidth="1.1"
                    />
                  </>
                )}

                {/* Glowing Lights Mounted on Gate Pillars / Center Arch */}
                {gateLights.map((lt, li) => {
                  const lx = plotX + lt.xFt * pxPerFt;
                  const ly = plotY + lt.yFt * pxPerFt;
                  return (
                    <g key={`${g.id}-lt-${li}`} pointerEvents="none">
                      {/* Soft Outer Warm/Daylight/Cool Glow Halo */}
                      <circle cx={lx} cy={ly} r={lt.slot === 'arch' ? 9.5 : 8.5} fill={lightColorDef.glow} fillOpacity="0.58" />
                      <circle cx={lx} cy={ly} r={lt.slot === 'arch' ? 6 : 5.2} fill={lightColorDef.hex} fillOpacity="0.55" />
                      {/* Fixture Shape by Light Type */}
                      {g.lightType === 'lantern' ? (
                        <polygon
                          points={`${lx},${ly - 4} ${lx + 3.6},${ly} ${lx},${ly + 4} ${lx - 3.6},${ly}`}
                          fill="#FFFFFF"
                          stroke="#B45309"
                          strokeWidth="1.1"
                        />
                      ) : g.lightType === 'bollard' || g.lightType === 'solar_led' ? (
                        <rect
                          x={lx - 3.2}
                          y={ly - 3.2}
                          width="6.4"
                          height="6.4"
                          rx="1.2"
                          fill="#FFFFFF"
                          stroke={g.lightType === 'solar_led' ? '#0284C7' : '#B45309'}
                          strokeWidth="1.1"
                        />
                      ) : (
                        <circle cx={lx} cy={ly} r="3.4" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.1" />
                      )}
                      {/* Radiant rays for Flood / Spot */}
                      {g.lightType === 'flood' && (
                        <circle cx={lx} cy={ly} r="6.5" fill="none" stroke="#D97706" strokeWidth="0.9" strokeDasharray="2 2" />
                      )}
                    </g>
                  );
                })}

                {/* Gate Specification & Vastu Zone Label Badge */}
                {(() => {
                  const lblW = Math.max(66, Math.min(130, ((g.label || 'GATE').length + lightBadgeTxt.length + 8) * 4.4));
                  const lblX = isHoriz ? midX : (gSide === 'E' ? midX - 28 : midX + 28);
                  const lblY = isHoriz ? (gSide === 'N' ? midY + 17 : midY - 17) : midY;
                  return (
                    <g transform={`translate(${lblX}, ${lblY})`}>
                      <rect
                        x={-lblW / 2}
                        y="-9"
                        width={lblW}
                        height="18"
                        rx="4"
                        fill={isSelG ? '#78350F' : '#0F2340'}
                        fillOpacity="0.92"
                        stroke={vastuEval.good ? '#10B981' : '#F59E0B'}
                        strokeWidth={isSelG ? 1.5 : 1}
                      />
                      <text x="0" y="-1" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#FEF3C7">
                        {`${(g.label || 'GATE').toUpperCase()} ${gW}'×${g.heightFt}'`}
                      </text>
                      <text x="0" y="6.2" textAnchor="middle" fontSize="5.5" fontWeight="800" fill={vastuEval.good ? '#6EE7B7' : '#FCD34D'}>
                        {`${vastuEval.good ? '✓' : '!'} ${vastuEval.zone}${lightBadgeTxt}`}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })}

          {/* Optional Uploaded Client Blueprint / Site Plan Tracing Background */}
          {cadExtras?.traceBg && (
            <image
              href={cadExtras.traceBg}
              x={plotX}
              y={plotY}
              width={plotRectW}
              height={plotRectH}
              preserveAspectRatio="xMidYMid meet"
              opacity={traceOpacity}
              pointerEvents="none"
            />
          )}

          {/* Draggable Plot Outer Edges */}
          <line x1={polyTR.x} y1={polyTR.y} x2={polyBR.x} y2={polyBR.y} stroke={hoverId === 'plot-east' || dragState?.type === 'plot-east' ? '#D97706' : 'transparent'} strokeWidth="10" opacity="0.45" className="no-print" style={{ cursor: 'ew-resize' }} onMouseEnter={() => setHoverId('plot-east')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'plot-east' })} />
          <line x1={polyBL.x} y1={polyBL.y} x2={polyBR.x} y2={polyBR.y} stroke={hoverId === 'plot-south' || dragState?.type === 'plot-south' ? '#D97706' : 'transparent'} strokeWidth="10" opacity="0.45" className="no-print" style={{ cursor: 'ns-resize' }} onMouseEnter={() => setHoverId('plot-south')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'plot-south' })} />

          {/* Access Road */}
          {side === 'E' && (
            <g>
              <rect x={plotX + plotRectW + 10} y={plotY} width="26" height={plotRectH} fill="#334155" rx="3" />
              <line x1={plotX + plotRectW + 23} y1={plotY + 8} x2={plotX + plotRectW + 23} y2={plotY + plotRectH - 8} stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 5" />
              <text x={plotX + plotRectW + 23} y={plotY + plotRectH / 2} textAnchor="middle" fontSize="8" fontWeight="900" fill="#FDE68A" transform={`rotate(-90 ${plotX + plotRectW + 23} ${plotY + plotRectH / 2})`}>{roadLabel}</text>
            </g>
          )}
          {side === 'W' && (
            <g>
              <rect x={plotX - 36} y={plotY} width="26" height={plotRectH} fill="#334155" rx="3" />
              <line x1={plotX - 23} y1={plotY + 8} x2={plotX - 23} y2={plotY + plotRectH - 8} stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 5" />
              <text x={plotX - 23} y={plotY + plotRectH / 2} textAnchor="middle" fontSize="8" fontWeight="900" fill="#FDE68A" transform={`rotate(-90 ${plotX - 23} ${plotY + plotRectH / 2})`}>{roadLabel}</text>
            </g>
          )}
          {side === 'N' && (
            <g>
              <rect x={plotX} y={plotY - 30} width={plotRectW} height="22" fill="#334155" rx="3" />
              <line x1={plotX + 8} y1={plotY - 19} x2={plotX + plotRectW - 8} y2={plotY - 19} stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 5" />
              <text x={plotX + plotRectW / 2} y={plotY - 16} textAnchor="middle" fontSize="8" fontWeight="900" fill="#FDE68A">{roadLabel}</text>
            </g>
          )}
          {side === 'S' && (
            <g>
              <rect x={plotX} y={plotY + plotRectH + 10} width={plotRectW} height="22" fill="#334155" rx="3" />
              <line x1={plotX + 8} y1={plotY + plotRectH + 21} x2={plotX + plotRectW - 8} y2={plotY + plotRectH + 21} stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="7 5" />
              <text x={plotX + plotRectW / 2} y={plotY + plotRectH + 24} textAnchor="middle" fontSize="8" fontWeight="900" fill="#FDE68A">{roadLabel}</text>
            </g>
          )}

          {/* 4-Side Cardinal Labels */}
          <text x={(polyTL.x + polyTR.x) / 2} y={side === 'N' ? plotY - 36 : plotY - 8} textAnchor="middle" fontSize="9.8" fontWeight="900" fill="#0F2340">{isTa ? `வடக்கு (N) — ${nFt} அடி` : `NORTH — ${nFt} ft`}</text>
          <text x={(polyBL.x + polyBR.x) / 2} y={side === 'S' ? plotY + plotRectH + 45 : plotY + plotRectH + 17} textAnchor="middle" fontSize="9.8" fontWeight="900" fill="#0F2340">{isTa ? `தெற்கு (S) — ${sFt} அடி` : `SOUTH — ${sFt} ft`}</text>
          <text x={side === 'W' ? plotX - 46 : plotX - 18} y={(polyTL.y + polyBL.y) / 2} textAnchor="middle" fontSize="9.8" fontWeight="900" fill="#0F2340" transform={`rotate(-90 ${side === 'W' ? plotX - 46 : plotX - 18} ${(polyTL.y + polyBL.y) / 2})`}>{isTa ? `மேற்கு (W) — ${wFt} அடி` : `WEST — ${wFt} ft`}</text>
          <text x={side === 'E' ? plotX + plotRectW + 50 : plotX + plotRectW + 18} y={(polyTR.y + polyBR.y) / 2} textAnchor="middle" fontSize="9.8" fontWeight="900" fill="#0F2340" transform={`rotate(90 ${side === 'E' ? plotX + plotRectW + 50 : plotX + plotRectW + 18} ${(polyTR.y + polyBR.y) / 2})`}>{isTa ? `கிழக்கு (E) — ${eFt} அடி` : `EAST — ${eFt} ft`}</text>

          {/* 4-Side Setback Annotations */}
          <text x={bX + bRectW / 2} y={plotY + Math.max(11, (bY - plotY) / 2 + 3)} textAnchor="middle" fontSize="7.6" fontWeight="800" fill={setbacks.north >= setbacks.south ? '#047857' : '#B45309'}>{`N: ${setbacks.north}'`}</text>
          <text x={bX + bRectW / 2} y={bY + bRectH + Math.min(18, Math.max(10, (plotY + plotRectH - (bY + bRectH)) / 2 + 3))} textAnchor="middle" fontSize="7.4" fontWeight="700" fill="#64748B">{`S: ${setbacks.south}'`}</text>
          <text x={bX + bRectW + Math.max(10, (plotX + plotRectW - (bX + bRectW)) / 2)} y={bY + 14} textAnchor="middle" fontSize="7.3" fontWeight="800" fill={setbacks.east >= setbacks.west ? '#047857' : '#B45309'}>{`E:${setbacks.east}'`}</text>
          <text x={plotX + Math.max(10, (bX - plotX) / 2)} y={bY + bRectH / 2} textAnchor="middle" fontSize="7.3" fontWeight="700" fill="#64748B" transform={`rotate(-90 ${plotX + Math.max(10, (bX - plotX) / 2)} ${bY + bRectH / 2})`}>{`W: ${setbacks.west}'`}</text>

          {/* ROTATABLE & MOVABLE WHOLE BUILDING GROUP */}
          <g transform={planRotation ? `rotate(${planRotation} ${bCx} ${bCy})` : undefined}>

          {/* Built-Up House Footprint Shell (True Outer-to-Outer when includeOuterInLength=false, or expanded outside when true) */}
          {layers.masonryWalls ? (
            wallDims.includeOuterInLength ? (
              <g pointerEvents="none">
                <rect
                  x={bX - wallWPx}
                  y={bY - wallNPx}
                  width={bRectW + wallWPx + wallEPx}
                  height={bRectH + wallNPx + wallSPx}
                  fill={wholePlanMode ? '#D97706' : '#1E293B'}
                />
                <rect x={bX} y={bY} width={bRectW} height={bRectH} fill="#FFFFFF" stroke={wholePlanMode ? '#B45309' : '#0F2340'} strokeWidth={wholePlanMode ? '2' : '1.1'} />
              </g>
            ) : (
              <g pointerEvents="none">
                <rect x={bX} y={bY} width={bRectW} height={bRectH} fill={wholePlanMode ? '#D97706' : '#1E293B'} />
                <rect
                  x={bX + wallWPx}
                  y={bY + wallNPx}
                  width={Math.max(20, bRectW - wallWPx - wallEPx)}
                  height={Math.max(20, bRectH - wallNPx - wallSPx)}
                  fill="#FFFFFF"
                  stroke={wholePlanMode ? '#B45309' : '#0F2340'}
                  strokeWidth={wholePlanMode ? '1.8' : '0.9'}
                />
              </g>
            )
          ) : (
            <rect x={bX} y={bY} width={bRectW} height={bRectH} fill="#FFFFFF" stroke={wholePlanMode ? '#D97706' : '#0F2340'} strokeWidth="2.4" />
          )}

          {/* Whole-Plan Floating Move Grip & Circular Free-Angle Rotate Handle (No-Print) */}
          {!compactPrintOnly && (
            <g className="no-print">
              {/* Thin stem + circular free-rotate handle right above building roof */}
              <line x1={bCx} y1={bY - 14} x2={bCx} y2={bY - 30} stroke={wholePlanMode || dragState?.type === 'whole-build-rotate' ? '#D97706' : '#64748B'} strokeWidth="1.2" strokeDasharray="2 1.5" />
              <g
                transform={`translate(${bCx}, ${bY - 34})`}
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => {
                  setWholePlanMode(true);
                  setSelectedItems([]);
                  startDrag(e, { type: 'whole-build-rotate' });
                }}
              >
                <circle cx="0" cy="0" r="8.5" fill={dragState?.type === 'whole-build-rotate' ? '#D97706' : '#0F2340'} stroke="#F59E0B" strokeWidth="1.4" />
                <text x="0" y="2.8" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#FDE68A" pointerEvents="none">↻</text>
                {planRotation !== 0 && (
                  <g transform="translate(19, 0)">
                    <rect x="-12" y="-6.5" width="24" height="13" rx="3" fill="#0F2340" stroke="#F59E0B" strokeWidth="0.8" />
                    <text x="0" y="2.2" textAnchor="middle" fontSize="6" fontWeight="900" fill="#FDE68A" pointerEvents="none">{`${planRotation}°`}</text>
                  </g>
                )}
              </g>
              {/* Whole-Building Drag-to-Move Pill on Top-Left of Roof */}
              <g
                transform={`translate(${bX + 34}, ${bY - 16})`}
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => {
                  setWholePlanMode(true);
                  setSelectedItems([]);
                  startDrag(e, { type: 'whole-build-move' });
                }}
              >
                <rect x="-32" y="-7" width="64" height="13" rx="4" fill={wholePlanMode || dragState?.type === 'whole-build-move' ? '#D97706' : '#0F2340'} fillOpacity="0.9" stroke="#FDE68A" strokeWidth="0.8" />
                <text x="0" y="2" textAnchor="middle" fontSize="5.8" fontWeight="900" fill="#FFFFFF" pointerEvents="none">
                  {isTa ? '✥ முழு திட்டம்' : '✥ Move Plan'}
                </text>
              </g>
            </g>
          )}

          {/* Outer Engineering Dimension Chains (Outer-to-Outer Build Area INCLUDING Outer Walls + Inner Span + 4-Side Wall Thickness Badges!) */}
          {layers.dimensions && (() => {
            const dimX1 = wallDims.includeOuterInLength ? bX - wallWPx : bX;
            const dimX2 = wallDims.includeOuterInLength ? bX + bRectW + wallEPx : bX + bRectW;
            const outerTopY = wallDims.includeOuterInLength ? bY - wallNPx : bY;
            const outerBotY = wallDims.includeOuterInLength ? bY + bRectH + wallSPx : bY + bRectH;
            const dimYTop = outerTopY - 12;
            const dimXLeft = dimX1 - 13;
            const topText = `BUILD AREA (incl. ${wallDims.wallNoteW}): ${wallDims.labelOuterW} × ${wallDims.labelOuterH} = ${wallBreakdown.totalOuterAreaSqFt} sq.ft • Inner: ${wallDims.labelInnerW}`;
            const leftText = `${wallDims.labelOuterH} (${wallDims.wallNoteH} • Inner ${wallDims.labelInnerH})`;
            const topPillW = Math.min(dimX2 - dimX1 + 30, Math.max(185, topText.length * 3.55));
            const leftPillW = Math.min(outerBotY - outerTopY + 12, Math.max(125, leftText.length * 3.4));
            const leftMidY = (outerTopY + outerBotY) / 2;
            return (
              <g pointerEvents="none">
                {/* Top Horizontal Built-Up Dimension Chain (incl. West & East Outer Wall Inches + Build Area sq.ft) */}
                <line x1={dimX1} y1={dimYTop} x2={dimX2} y2={dimYTop} stroke="#0F2340" strokeWidth="1" />
                <line x1={dimX1} y1={dimYTop - 3.2} x2={dimX1} y2={dimYTop + 3.2} stroke="#0F2340" strokeWidth="1.2" />
                <line x1={dimX2} y1={dimYTop - 3.2} x2={dimX2} y2={dimYTop + 3.2} stroke="#0F2340" strokeWidth="1.2" />
                <rect x={(dimX1 + dimX2) / 2 - topPillW / 2} y={dimYTop - 6.2} width={topPillW} height="12" rx="3" fill="#FFFDF8" stroke="#CBD5E1" strokeWidth="0.7" />
                <text x={(dimX1 + dimX2) / 2} y={dimYTop + 2.1} textAnchor="middle" fontSize="6.1" fontWeight="900" fill="#0F2340">{topText}</text>

                {/* Left Vertical Built-Up Dimension Chain (incl. North & South Outer Wall Inches — clean white pill so zero collision with W setback!) */}
                <line x1={dimXLeft} y1={outerTopY} x2={dimXLeft} y2={outerBotY} stroke="#0F2340" strokeWidth="1" />
                <line x1={dimXLeft - 3.2} y1={outerTopY} x2={dimXLeft + 3.2} y2={outerTopY} stroke="#0F2340" strokeWidth="1.2" />
                <line x1={dimXLeft - 3.2} y1={outerBotY} x2={dimXLeft + 3.2} y2={outerBotY} stroke="#0F2340" strokeWidth="1.2" />
                <g transform={`translate(${dimXLeft - 5}, ${leftMidY}) rotate(-90)`}>
                  <rect x={-leftPillW / 2} y="-5.6" width={leftPillW} height="11" rx="2.5" fill="#FFFDF8" stroke="#CBD5E1" strokeWidth="0.65" />
                  <text x="0" y="2.2" textAnchor="middle" fontSize="6" fontWeight="900" fill="#0F2340">{leftText}</text>
                </g>

                {/* 4 Outer Wall Thickness Micro-Badges directly on the Outer Masonry Walls inside Build Area */}
                {layers.wallDims && layers.masonryWalls && (
                  <g>
                    {/* North Outer Wall Badge */}
                    <rect x={bX + bRectW * 0.72 - 14} y={outerTopY + Math.max(0.5, wallNPx / 2) - 4.5} width="28" height="9" rx="2" fill="#0F172A" stroke="#FDE68A" strokeWidth="0.6" />
                    <text x={bX + bRectW * 0.72} y={outerTopY + Math.max(0.5, wallNPx / 2) + 2} textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FDE68A">{`${wallDims.outerNIn}" N`}</text>
                    {/* South Outer Wall Badge */}
                    <rect x={bX + bRectW * 0.5 - 14} y={outerBotY - Math.max(0.5, wallSPx / 2) - 4.5} width="28" height="9" rx="2" fill="#0F172A" stroke="#FDE68A" strokeWidth="0.6" />
                    <text x={bX + bRectW * 0.5} y={outerBotY - Math.max(0.5, wallSPx / 2) + 2} textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FDE68A">{`${wallDims.outerSIn}" S`}</text>
                    {/* West Outer Wall Badge */}
                    <g transform={`translate(${dimX1 + Math.max(0.5, wallWPx / 2)}, ${bY + bRectH * 0.82}) rotate(-90)`}>
                      <rect x="-14" y="-4.5" width="28" height="9" rx="2" fill="#0F172A" stroke="#FDE68A" strokeWidth="0.6" />
                      <text x="0" y="2" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FDE68A">{`${wallDims.outerWIn}" W`}</text>
                    </g>
                    {/* East Outer Wall Badge */}
                    <g transform={`translate(${dimX2 - Math.max(0.5, wallEPx / 2)}, ${bY + bRectH * 0.22}) rotate(-90)`}>
                      <rect x="-14" y="-4.5" width="28" height="9" rx="2" fill="#0F172A" stroke="#FDE68A" strokeWidth="0.6" />
                      <text x="0" y="2" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FDE68A">{`${wallDims.outerEIn}" E`}</text>
                    </g>
                  </g>
                )}

                {/* Live N-S Remaining Clear Free Space Callout inside Open Space (accounting for outer + deduplicated inner walls!) */}
                {wallAudit.ns.chainRooms.length > 0 && wallAudit.ns.remainingFreeFt > 0.25 && wallAudit.ns.freeGapEndFt > wallAudit.ns.freeGapStartFt + 0.5 && (() => {
                  const gx = bX + Math.min(buildW - 2, Math.max(2, wallAudit.ns.samplePos || 3)) * pxPerFt;
                  const gy1 = bY + wallAudit.ns.freeGapStartFt * pxPerFt;
                  const gy2 = bY + wallAudit.ns.freeGapEndFt * pxPerFt;
                  const gMidY = (gy1 + gy2) / 2;
                  return (
                    <g>
                      <line x1={gx} y1={gy1 + 2} x2={gx} y2={gy2 - 2} stroke="#059669" strokeWidth="1.1" strokeDasharray="2.5 2" />
                      <line x1={gx - 3} y1={gy1 + 2} x2={gx + 3} y2={gy1 + 2} stroke="#059669" strokeWidth="1.1" />
                      <line x1={gx - 3} y1={gy2 - 2} x2={gx + 3} y2={gy2 - 2} stroke="#059669" strokeWidth="1.1" />
                      <rect x={gx - 28} y={gMidY - 6} width="56" height="12" rx="3" fill="#ECFDF5" stroke="#059669" strokeWidth="0.8" />
                      <text x={gx} y={gMidY + 2.2} textAnchor="middle" fontSize="5.8" fontWeight="900" fill="#047857">
                        {`Free: ${formatFeetInches(wallAudit.ns.remainingFreeFt)}`}
                      </text>
                    </g>
                  );
                })()}
              </g>
            );
          })()}

          {/* 4-Side Balcony Projections (Upper / Duplex Floors) */}
          {balconies && (
            <g pointerEvents="none">
              {Number(balconies.north) > 0 && (() => {
                const bh = Math.min(bY - plotY - 2, Number(balconies.north) * pxPerFt);
                return bh > 3 ? (
                  <g>
                    <rect x={bX} y={bY - bh} width={bRectW} height={bh} fill="#CCFBF1" fillOpacity="0.65" stroke="#0D9488" strokeWidth="1.3" strokeDasharray="4 2" />
                    <text x={bX + bRectW / 2} y={bY - bh / 2 + 2.5} textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#0F766E">{`NORTH BALCONY ${balconies.north}' ✓`}</text>
                  </g>
                ) : null;
              })()}
              {Number(balconies.east) > 0 && (() => {
                const bw = Math.min(plotX + plotRectW - (bX + bRectW) - 2, Number(balconies.east) * pxPerFt);
                return bw > 3 ? (
                  <g>
                    <rect x={bX + bRectW} y={bY} width={bw} height={bRectH} fill="#CCFBF1" fillOpacity="0.65" stroke="#0D9488" strokeWidth="1.3" strokeDasharray="4 2" />
                    <text x={bX + bRectW + bw / 2} y={bY + bRectH / 2} textAnchor="middle" fontSize="6.2" fontWeight="900" fill="#0F766E" transform={`rotate(90 ${bX + bRectW + bw / 2} ${bY + bRectH / 2})`}>{`EAST BALCONY ${balconies.east}' ✓`}</text>
                  </g>
                ) : null;
              })()}
              {Number(balconies.south) > 0 && (() => {
                const bh = Math.min(plotY + plotRectH - (bY + bRectH) - 2, Number(balconies.south) * pxPerFt);
                return bh > 3 ? (
                  <g>
                    <rect x={bX} y={bY + bRectH} width={bRectW} height={bh} fill="#FEF3C7" fillOpacity="0.7" stroke="#D97706" strokeWidth="1.3" strokeDasharray="4 2" />
                    <text x={bX + bRectW / 2} y={bY + bRectH + bh / 2 + 2.5} textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#B45309">{`SOUTH BALCONY ${balconies.south}'`}</text>
                  </g>
                ) : null;
              })()}
              {Number(balconies.west) > 0 && (() => {
                const bw = Math.min(bX - plotX - 2, Number(balconies.west) * pxPerFt);
                return bw > 3 ? (
                  <g>
                    <rect x={bX - bw} y={bY} width={bw} height={bRectH} fill="#FEF3C7" fillOpacity="0.7" stroke="#D97706" strokeWidth="1.3" strokeDasharray="4 2" />
                    <text x={bX - bw / 2} y={bY + bRectH / 2} textAnchor="middle" fontSize="6.2" fontWeight="900" fill="#B45309" transform={`rotate(-90 ${bX - bw / 2} ${bY + bRectH / 2})`}>{`WEST BALCONY ${balconies.west}'`}</text>
                  </g>
                ) : null;
              })()}
            </g>
          )}

          {/* Ghost Underlay of Floor Below (For Vertical Wall, Staircase & Plumbing Shaft Alignment) */}
          {showGhostBelow && belowFloorPlan?.layoutBoxes?.length > 0 && (
            <g pointerEvents="none" opacity="0.28">
              {belowFloorPlan.layoutBoxes.map((gb) => {
                const gPoly = ensureRoomPoly(gb, buildW, buildH);
                const gPts = gPoly.map((pt) => `${bX + pt.x * pxPerFt},${bY + pt.y * pxPerFt}`).join(' ');
                const gLbl = getPolyLabelPoint(gPoly);
                return (
                  <g key={`ghost-${gb.id}`}>
                    <polygon points={gPts} fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="4 3" />
                    <text x={bX + gLbl.x * pxPerFt} y={bY + gLbl.y * pxPerFt + 8} textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#4338CA">
                      {`↓ ${isTa ? gb.ta : gb.en}`}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Draggable Built-Up Outer Walls */}
          {[
            { id: 'build-east',  x1: bX + bRectW + 4, y1: bY, x2: bX + bRectW + 4, y2: bY + bRectH, cursor: 'ew-resize' },
            { id: 'build-west',  x1: bX - 4,          y1: bY, x2: bX - 4,          y2: bY + bRectH, cursor: 'ew-resize' },
            { id: 'build-south', x1: bX, y1: bY + bRectH + 4, x2: bX + bRectW, y2: bY + bRectH + 4, cursor: 'ns-resize' },
            { id: 'build-north', x1: bX, y1: bY - 4,          x2: bX + bRectW, y2: bY - 4,          cursor: 'ns-resize' },
          ].map((wall) => (
            <line key={wall.id} x1={wall.x1} y1={wall.y1} x2={wall.x2} y2={wall.y2} stroke={hoverId === wall.id || dragState?.type === wall.id ? '#0284C7' : 'transparent'} strokeWidth="7" opacity="0.5" className="no-print" style={{ cursor: wall.cursor }} onMouseEnter={() => setHoverId(wall.id)} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: wall.id })} />
          ))}

          {/* Interior Rooms (Arbitrary Orthogonal Polygons: Rect, L-Shape, T-Shape, U-Shape, Stepped!) */}
          {orderedRooms.map((rm) => {
            const { rx, ry, rw, rh, labelX, labelY, labelBoxW, labelBoxH, isPolyShape } = rm;
            const cx = labelX;
            const cy = labelY;
            const label = isTa ? rm.ta : rm.en;
            const isSelected = isItemSelected('room', rm.id);
            const isSingleSelected = selectedRoomId === rm.id;
            const isLocked = isRoomLocked(rm.id);
            const isDraggingThis = dragState?.roomId === rm.id || (dragState?.type === 'group-move' && isSelected);
            const isSwapTarget = swapTargetId === rm.id;
            const effW = Math.min(rw, Math.max(42, labelBoxW || rw));
            const effH = Math.min(rh, Math.max(28, labelBoxH || rh));
            const isShortBox = effH < 46;
            const isNarrowBox = effW < 86;
            const titleY = isShortBox ? cy - 2 : cy - 3.5;
            const dimY = isShortBox ? cy + 8 : cy + 9;
            const dimText = isPolyShape
              ? `${rm.area} sq.ft (${formatFtDim(rm.wFt)}×${formatFtDim(rm.hFt)})`
              : `${formatFtDim(rm.wFt)} × ${formatFtDim(rm.hFt)}`;
            const selStroke = isMultiSelected && isSelected ? '#7C3AED' : '#D97706';

            return (
              <g key={rm.id} onClick={(e) => e.stopPropagation()}>
                <polygon
                  points={rm.polySvgPoints}
                  fill={rm.color || '#F8FAFC'}
                  fillOpacity={isDraggingThis ? 0.85 : isSelected ? 0.96 : 0.92}
                  stroke={isSwapTarget ? '#059669' : isSelected || isDraggingThis ? selStroke : (rm.border || '#334155')}
                  strokeWidth={isSwapTarget ? 3 : isSelected || isDraggingThis ? 2.6 : 1.5}
                  strokeLinejoin="miter"
                  strokeDasharray={isSwapTarget ? '5 3' : isMultiSelected && isSelected ? '6 2.5' : undefined}
                  style={{ cursor: wholePlanMode ? 'grab' : isLocked ? 'not-allowed' : 'move' }}
                  onPointerDown={(e) => {
                    handleItemPointerDown(
                      e,
                      'room',
                      rm.id,
                      isLocked
                        ? null
                        : {
                            type: 'room-move',
                            roomId: rm.id,
                            startXFt: rm.xFt,
                            startYFt: rm.yFt,
                            startWFt: rm.wFt,
                            startHFt: rm.hFt,
                          }
                    );
                  }}
                />
                {/* Proportional 2D Wall Thickness Overlay (9" thick vs 4.5" thin vs 0" open/merged) */}
                {!isSelected && !isDraggingThis && !isSwapTarget && getPolyEdges(rm.poly).map((ed, eIdx) => {
                  const tIn = getEdgeWallThicknessIn(ed, rm, resolvedRooms, buildW, buildH, wallSpecs);
                  const x1 = bX + ed.p1.x * pxPerFt;
                  const y1 = bY + ed.p1.y * pxPerFt;
                  const x2 = bX + ed.p2.x * pxPerFt;
                  const y2 = bY + ed.p2.y * pxPerFt;
                  if (tIn <= 0) {
                    return (
                      <line
                        key={`w-${rm.id}-${eIdx}`}
                        x1={x1} y1={y1} x2={x2} y2={y2}
                        stroke={rm.color || '#F8FAFC'}
                        strokeWidth={2.4}
                        strokeDasharray="3 3"
                        pointerEvents="none"
                      />
                    );
                  }
                  const sw = tIn >= 11 ? 4.4 : tIn >= 8.5 ? 3.5 : tIn >= 5.5 ? 2.5 : 1.7;
                  return (
                    <line
                      key={`w-${rm.id}-${eIdx}`}
                      x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke={tIn >= 8.5 ? '#1E293B' : (rm.border || '#475569')}
                      strokeWidth={sw}
                      strokeLinecap="square"
                      pointerEvents="none"
                    />
                  );
                })}
                {isLocked && (
                  <text x={cx + Math.min(effW / 2 - 8, 28)} y={cy + Math.min(effH / 2 - 4, 18)} textAnchor="middle" fontSize="7.5" pointerEvents="none">🔒</text>
                )}
                {isSwapTarget && (
                  <g pointerEvents="none">
                    <rect x={cx - 32} y={cy - 18} width="64" height="14" rx="4" fill="#059669" />
                    <text x={cx} y={cy - 8.5} textAnchor="middle" fontSize="7.2" fontWeight="900" fill="#FFFFFF">{isTa ? '⇄ இடமாற்று' : '⇄ Drop to Swap'}</text>
                  </g>
                )}
                {effW >= 48 && effH >= 28 && !isSwapTarget && (
                  <g pointerEvents="none">
                    <rect x={cx - Math.min(effW / 2 - 4, 34)} y={cy - Math.min(effH / 2 - 3, 22)} width="24" height="10" rx="2.5" fill="#0F2340" opacity="0.86" />
                    <text x={cx - Math.min(effW / 2 - 4, 34) + 12} y={cy - Math.min(effH / 2 - 3, 22) + 7.2} textAnchor="middle" fontSize="5.9" fontWeight="800" fill="#FDE68A">{rm.liveZone}</text>
                    <circle cx={cx + Math.min(effW / 2 - 8, 28)} cy={cy - Math.min(effH / 2 - 8, 17)} r="4.8" fill={rm.manaiyadiGood ? '#059669' : '#D97706'} />
                    <text x={cx + Math.min(effW / 2 - 8, 28)} y={cy - Math.min(effH / 2 - 8, 17) + 2.3} textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#FFFFFF">{rm.manaiyadiGood ? '✓' : '!'}</text>
                  </g>
                )}
                {/* Architectural Interior Pattern for Stairs (Treads + UP Arrow), Lift Shaft (X Cross) & Balcony (Rail) */}
                {/stair|படி/i.test(`${rm.id} ${rm.en} ${rm.ta || ''}`) && (() => {
                  const isVertSt = rh > rw;
                  const stepsN = Math.max(5, Math.min(12, Math.round((isVertSt ? rm.hFt : rm.wFt) * 1.1)));
                  const treadLines = Array.from({ length: stepsN - 1 }, (_, si) => {
                    const frac = (si + 1) / stepsN;
                    return isVertSt
                      ? <line key={si} x1={rx + 2} y1={ry + rh * frac} x2={rx + rw - 2} y2={ry + rh * frac} stroke="#64748B" strokeWidth="0.85" opacity="0.7" pointerEvents="none" />
                      : <line key={si} x1={rx + rw * frac} y1={ry + 2} x2={rx + rw * frac} y2={ry + rh - 2} stroke="#64748B" strokeWidth="0.85" opacity="0.7" pointerEvents="none" />;
                  });
                  return (
                    <g pointerEvents="none">
                      {treadLines}
                      {isVertSt ? (
                        <line x1={cx} y1={ry + rh - 6} x2={cx} y2={ry + 8} stroke="#0F172A" strokeWidth="1.2" opacity="0.65" />
                      ) : (
                        <line x1={rx + 6} y1={cy} x2={rx + rw - 8} y2={cy} stroke="#0F172A" strokeWidth="1.2" opacity="0.65" />
                      )}
                    </g>
                  );
                })()}
                {/lift|elevator|லிஃப்ட்/i.test(`${rm.id} ${rm.en} ${rm.ta || ''}`) && (
                  <g pointerEvents="none" opacity="0.55">
                    <line x1={rx + 2} y1={ry + 2} x2={rx + rw - 2} y2={ry + rh - 2} stroke="#334155" strokeWidth="1.1" strokeDasharray="3 2" />
                    <line x1={rx + rw - 2} y1={ry + 2} x2={rx + 2} y2={ry + rh - 2} stroke="#334155" strokeWidth="1.1" strokeDasharray="3 2" />
                  </g>
                )}
                {/balcon|பால்கனி|sit-?out/i.test(`${rm.id} ${rm.en} ${rm.ta || ''}`) && (
                  <rect x={rx + 3} y={ry + 3} width={Math.max(4, rw - 6)} height={Math.max(4, rh - 6)} fill="none" stroke="#0284C7" strokeWidth="0.9" strokeDasharray="4 2" opacity="0.65" pointerEvents="none" />
                )}

                <text x={cx} y={titleY} textAnchor="middle" fontSize={isNarrowBox || isShortBox ? '7.2' : '9'} fontWeight="900" fill="#0F172A" fontFamily="Segoe UI, Nirmala UI, sans-serif" pointerEvents="none">{label}</text>
                <text x={cx} y={dimY} textAnchor="middle" fontSize={isNarrowBox || isShortBox ? '6.4' : '7.7'} fontWeight="800" fill="#334155" pointerEvents="none">{dimText}</text>
                {layers.wallDims && effW >= 68 && effH >= 44 && (() => {
                  const rw4 = getRoomFourSideWallsIn(rm, buildW, buildH, wallSpecs);
                  const wWithWalls = rm.wFt + (rw4.west + rw4.east) / 12;
                  const hWithWalls = rm.hFt + (rw4.north + rw4.south) / 12;
                  return (
                    <text x={cx} y={dimY + 9.5} textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#64748B" pointerEvents="none">
                      {`w/ wall: ${formatFeetInches(wWithWalls)}×${formatFeetInches(hWithWalls)}`}
                    </text>
                  );
                })()}

                {/* Live Per-Wall Segment Length Badges for Custom Polygon / Selected Rooms */}
                {(isSelected || isDraggingThis || isPolyShape) && rm.edges.map((ed) => {
                  if (ed.len < 2) return null;
                  const ex1 = bX + ed.p1.x * pxPerFt;
                  const ey1 = bY + ed.p1.y * pxPerFt;
                  const ex2 = bX + ed.p2.x * pxPerFt;
                  const ey2 = bY + ed.p2.y * pxPerFt;
                  const mx = (ex1 + ex2) / 2 - ed.nx * 9;
                  const my = (ey1 + ey2) / 2 - ed.ny * 7;
                  if (!isSelected && !isDraggingThis && Math.hypot(ex2 - ex1, ey2 - ey1) < 26) return null;
                  return (
                    <text key={`elbl-${rm.id}-${ed.idx}`} x={mx} y={my + 2} textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#475569" opacity={isSelected || isDraggingThis ? 0.95 : 0.72} pointerEvents="none">
                      {formatFtDim(ed.len)}
                    </text>
                  );
                })}

                {isDraggingThis && !isMultiSelected && (
                  <g pointerEvents="none">
                    <rect x={cx - 46} y={Math.max(plotY - 14, ry - 18)} width="92" height="15" rx="4" fill="#0F2340" />
                    <text x={cx} y={Math.max(plotY - 4, ry - 8)} textAnchor="middle" fontSize="7.1" fontWeight="900" fill="#FDE68A">{`${dimText} • ${rm.liveZone}`}</text>
                  </g>
                )}

                {/* Independent Draggable Handles for EVERY Wall Sub-Segment (Auto-Split at Neighbor Junctions for Instant L/T Drag!) + 4 Corners */}
                {!wholePlanMode && !isLocked && !shapeSculptTool && !paintTool && (
                  <g className="no-print">
                    {(rm.subEdges || rm.edges).map((ed) => {
                      const ex1 = bX + ed.p1.x * pxPerFt;
                      const ey1 = bY + ed.p1.y * pxPerFt;
                      const ex2 = bX + ed.p2.x * pxPerFt;
                      const ey2 = bY + ed.p2.y * pxPerFt;
                      const hx = (ex1 + ex2) / 2;
                      const hy = (ey1 + ey2) / 2;
                      const edgeKey = `${rm.id}-${ed.subKey || `e${ed.idx}`}`;
                      const isEdgeHot = hoverId === edgeKey || (dragState?.roomId === rm.id && dragState?.edgeKey === edgeKey);
                      const cursor = ed.orientation === 'V' ? 'ew-resize' : 'ns-resize';
                      return (
                        <g key={edgeKey}>
                          <line
                            x1={ex1} y1={ey1} x2={ex2} y2={ey2}
                            stroke={isEdgeHot ? (ed.isSubSegment ? '#059669' : '#F59E0B') : 'transparent'}
                            strokeWidth="7.5"
                            opacity={isEdgeHot ? 0.85 : 1}
                            style={{ cursor }}
                            onMouseEnter={() => setHoverId(edgeKey)}
                            onMouseLeave={() => setHoverId(null)}
                            onPointerDown={(e) => {
                              setSelection({ kind: 'room', id: rm.id });
                              startDrag(e, {
                                type: 'room-edge',
                                roomId: rm.id,
                                edgeIdx: ed.idx,
                                edgeKey,
                                orientation: ed.orientation,
                                startCoord: ed.coord,
                                spanStart: ed.isSubSegment ? ed.start : null,
                                spanEnd: ed.isSubSegment ? ed.end : null,
                              });
                            }}
                          />
                          {(isSingleSelected || isEdgeHot) && (
                            <circle
                              cx={hx} cy={hy}
                              r={isEdgeHot ? 5.2 : ed.isSubSegment ? 4.2 : 3.5}
                              fill={ed.isSubSegment ? '#059669' : '#D97706'}
                              stroke="#FFFFFF"
                              strokeWidth="1.3"
                              pointerEvents="none"
                            />
                          )}
                          {isSingleSelected && ed.isSubSegment && ed.len >= 2.5 && (
                            <text
                              x={hx - ed.nx * 10}
                              y={hy - ed.ny * 8 + 2}
                              textAnchor="middle"
                              fontSize="5.4"
                              fontWeight="900"
                              fill="#047857"
                              pointerEvents="none"
                            >
                              {formatFtDim(ed.len)}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* 4 Corner Simultaneous W×H Resize Handles + Floating 90° Rotate Button on Single Selected Room */}
                    {isSingleSelected && (
                      <>
                        {[
                          { c: 'NW', x: rx,      y: ry,      cur: 'nwse-resize' },
                          { c: 'NE', x: rx + rw, y: ry,      cur: 'nesw-resize' },
                          { c: 'SW', x: rx,      y: ry + rh, cur: 'nesw-resize' },
                          { c: 'SE', x: rx + rw, y: ry + rh, cur: 'nwse-resize' },
                        ].map((cn) => (
                          <rect
                            key={`cn-${rm.id}-${cn.c}`}
                            x={cn.x - 4} y={cn.y - 4} width="8" height="8" rx="1.5"
                            fill="#FFFFFF" stroke="#D97706" strokeWidth="1.8"
                            style={{ cursor: cn.cur }}
                            onPointerDown={(e) => {
                              setSelection({ kind: 'room', id: rm.id });
                              startDrag(e, { type: 'room-corner', roomId: rm.id, corner: cn.c });
                            }}
                          />
                        ))}
                        <g
                          transform={`translate(${rx + rw / 2}, ${ry - 12})`}
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(e) => { e.stopPropagation(); rotateOrFlipSingleRoom(rm.id, 'cw'); }}
                          onClick={(e) => { e.stopPropagation(); }}
                        >
                          <circle cx="0" cy="0" r="6.8" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.3" />
                          <text x="0" y="2.4" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#FFFFFF" pointerEvents="none">↻</text>
                        </g>
                      </>
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* MULTI-SELECT GROUP BOUNDING BOX + DRAG & ROTATE HUD (When 2+ items selected via Shift+Click or Box Drag!) */}
          {isMultiSelected && multiGroupBounds && !compactPrintOnly && (() => {
            const gx = bX + multiGroupBounds.x * pxPerFt;
            const gy = bY + multiGroupBounds.y * pxPerFt;
            const gw = multiGroupBounds.w * pxPerFt;
            const gh = multiGroupBounds.h * pxPerFt;
            return (
              <g className="no-print">
                <rect x={gx - 3} y={gy - 3} width={gw + 6} height={gh + 6} rx="3" fill="none" stroke="#7C3AED" strokeWidth="2" strokeDasharray="6 3" pointerEvents="none" />
                <g
                  transform={`translate(${gx + gw / 2 - 14}, ${gy - 13})`}
                  style={{ cursor: 'move' }}
                  onPointerDown={(e) => startDrag(e, { type: 'group-move', groupItems: selectedItems })}
                >
                  <rect x="-36" y="-7.5" width="72" height="14" rx="4" fill="#7C3AED" stroke="#FFFFFF" strokeWidth="1" />
                  <text x="0" y="2" textAnchor="middle" fontSize="6" fontWeight="900" fill="#FFFFFF" pointerEvents="none">
                    {`✥ Group (${selectedItems.length})`}
                  </text>
                </g>
                <g
                  transform={`translate(${gx + gw / 2 + 32}, ${gy - 13})`}
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => { e.stopPropagation(); applyGroupTransform('cw'); }}
                >
                  <circle cx="0" cy="0" r="7" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.2" />
                  <text x="0" y="2.5" textAnchor="middle" fontSize="7.8" fontWeight="900" fill="#FFFFFF" pointerEvents="none">↻</text>
                </g>
              </g>
            );
          })()}

          {/* LIVE +EXTEND / -CUT SHAPE SCULPT RECTANGLE PREVIEW (Building Space — Rooms!) */}
          {sculptRect && sculptRect.space !== 'plot' && (() => {
            const sx1 = Math.min(sculptRect.x1, sculptRect.x2);
            const sy1 = Math.min(sculptRect.y1, sculptRect.y2);
            const sw = Math.abs(sculptRect.x2 - sculptRect.x1);
            const sh = Math.abs(sculptRect.y2 - sculptRect.y1);
            if (sw < 0.5 && sh < 0.5) return null;
            const isAdd = shapeSculptTool === 'add';
            const rxPx = bX + sx1 * pxPerFt;
            const ryPx = bY + sy1 * pxPerFt;
            const rwPx = sw * pxPerFt;
            const rhPx = sh * pxPerFt;
            return (
              <g pointerEvents="none" className="no-print">
                <rect
                  x={rxPx} y={ryPx} width={rwPx} height={rhPx}
                  fill={isAdd ? '#10B981' : '#EF4444'} fillOpacity="0.24"
                  stroke={isAdd ? '#059669' : '#DC2626'} strokeWidth="2" strokeDasharray="5 3"
                />
                <rect x={rxPx + rwPx / 2 - 34} y={ryPx + rhPx / 2 - 7.5} width="68" height="15" rx="4" fill={isAdd ? '#047857' : '#B91C1C'} />
                <text x={rxPx + rwPx / 2} y={ryPx + rhPx / 2 + 2.5} textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FFFFFF">
                  {`${isAdd ? '+ ' : '− '}${formatFtDim(sw)} × ${formatFtDim(sh)}`}
                </text>
              </g>
            );
          })()}

          {/* Snap Alignment Guides */}
          <g pointerEvents="none" className="no-print">
            {snapGuides.v.map((gx, idx) => (<line key={`vg-${idx}`} x1={bX + gx * pxPerFt} y1={bY - 6} x2={bX + gx * pxPerFt} y2={bY + bRectH + 6} stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="4 3" />))}
            {snapGuides.h.map((gy, idx) => (<line key={`hg-${idx}`} x1={bX - 6} y1={bY + gy * pxPerFt} x2={bX + bRectW + 6} y2={bY + gy * pxPerFt} stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="4 3" />))}
          </g>

          {/* Brahmasthanam Center Marker */}
          <g transform={`translate(${bX + bRectW / 2}, ${bY + bRectH / 2})`} opacity="0.5" pointerEvents="none">
            <circle cx="0" cy="0" r="12" fill="none" stroke="#059669" strokeWidth="1.2" strokeDasharray="3 2" />
            <circle cx="0" cy="0" r="2.2" fill="#059669" />
          </g>

          {/* Main Entrance */}
          <rect x={entX} y={entY} width={entW} height={entH} fill="#B91C1C" rx="2" pointerEvents="none" />
          <path d={arrowD} stroke="#B91C1C" strokeWidth="2.2" markerEnd="url(#entArrow)" pointerEvents="none" />

          {/* EDITABLE DOORS (4-WAY), WINDOWS & VENTILATORS (Inside Rotatable Building!) */}
          {openings.map((op) => {
            const ox = bX + (op.xPct / 100) * bRectW;
            const oy = bY + (op.yPct / 100) * bRectH;
            const isSel = isItemSelected('opening', op.id);
            const isH = op.orient !== 'V';
            return (
              <g key={op.id} transform={`translate(${ox}, ${oy})`} style={{ cursor: 'move' }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => handleItemPointerDown(e, 'opening', op.id, { type: 'opening-drag', openingId: op.id })}>
                {op.kind === 'door' && (() => {
                  const dDir = typeof op.dir === 'number' ? op.dir : (op.orient === 'V' ? 1 : 0);
                  const angle = dDir * 90;
                  return (
                    <g transform={`rotate(${angle})`}>
                      <rect x="-11" y="-3.5" width="22" height="7" rx="1.5" fill="#B91C1C" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#F59E0B') : '#FFFFFF'} strokeWidth={isSel ? 2.2 : 1} />
                      <line x1="-10" y1="3" x2="-10" y2="17" stroke="#B91C1C" strokeWidth="1.8" />
                      <path d="M -10 17 A 16 16 0 0 0 10 3" fill="none" stroke="#B91C1C" strokeWidth="1.2" strokeDasharray="2.2 1.5" />
                      <text x="0" y="2" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#FFFFFF" pointerEvents="none" transform={`rotate(${-angle})`}>D</text>
                    </g>
                  );
                })()}
                {op.kind === 'window' && (
                  <g>
                    <rect x={isH ? -13 : -4} y={isH ? -4 : -13} width={isH ? 26 : 8} height={isH ? 8 : 26} rx="1.5" fill="#E0F2FE" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#D97706') : '#0284C7'} strokeWidth={isSel ? 2.2 : 1.5} />
                    <line x1={isH ? -11 : 0} y1={isH ? 0 : -11} x2={isH ? 11 : 0} y2={isH ? 0 : 11} stroke="#0284C7" strokeWidth="1.1" />
                    <text x="0" y={isH ? -6.5 : 2} textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#0369A1" pointerEvents="none">W</text>
                  </g>
                )}
                {op.kind === 'double_door' && (() => {
                  const dDir = typeof op.dir === 'number' ? op.dir : (op.orient === 'V' ? 1 : 0);
                  const angle = dDir * 90;
                  return (
                    <g transform={`rotate(${angle})`}>
                      <rect x="-15" y="-3.5" width="30" height="7" rx="1.5" fill="#991B1B" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#F59E0B') : '#FFFFFF'} strokeWidth={isSel ? 2.2 : 1} />
                      <line x1="-14" y1="3" x2="-14" y2="16" stroke="#991B1B" strokeWidth="1.6" />
                      <line x1="14" y1="3" x2="14" y2="16" stroke="#991B1B" strokeWidth="1.6" />
                      <path d="M -14 16 A 14 14 0 0 0 0 3" fill="none" stroke="#991B1B" strokeWidth="1.1" strokeDasharray="2.2 1.5" />
                      <path d="M 14 16 A 14 14 0 0 1 0 3" fill="none" stroke="#991B1B" strokeWidth="1.1" strokeDasharray="2.2 1.5" />
                      <text x="0" y="2" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FFFFFF" pointerEvents="none" transform={`rotate(${-angle})`}>MD</text>
                    </g>
                  );
                })()}
                {op.kind === 'sliding_door' && (
                  <g>
                    <rect x={isH ? -15 : -4} y={isH ? -4 : -15} width={isH ? 30 : 8} height={isH ? 8 : 30} rx="1.5" fill="#CFFAFE" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#D97706') : '#0891B2'} strokeWidth={isSel ? 2.2 : 1.5} />
                    {isH ? (
                      <>
                        <line x1="-13" y1="-1.2" x2="2" y2="-1.2" stroke="#0E7490" strokeWidth="1.5" />
                        <line x1="-2" y1="1.2" x2="13" y2="1.2" stroke="#0E7490" strokeWidth="1.5" />
                      </>
                    ) : (
                      <>
                        <line x1="-1.2" y1="-13" x2="-1.2" y2="2" stroke="#0E7490" strokeWidth="1.5" />
                        <line x1="1.2" y1="-2" x2="1.2" y2="13" stroke="#0E7490" strokeWidth="1.5" />
                      </>
                    )}
                    <text x="0" y={isH ? -6.5 : 2} textAnchor="middle" fontSize="5.1" fontWeight="900" fill="#0E7490" pointerEvents="none">SD</text>
                  </g>
                )}
                {op.kind === 'arch' && (
                  <g>
                    <rect x={isH ? -14 : -4} y={isH ? -4 : -14} width={isH ? 28 : 8} height={isH ? 8 : 28} rx="2" fill="#FFFBEB" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#F59E0B') : '#B45309'} strokeWidth={isSel ? 2.2 : 1.4} strokeDasharray="3 2" />
                    <text x="0" y="2" textAnchor="middle" fontSize="4.9" fontWeight="900" fill="#92400E" pointerEvents="none">ARCH</text>
                  </g>
                )}
                {op.kind === 'ventilator' && (
                  <g>
                    <rect x={isH ? -8 : -3.5} y={isH ? -3.5 : -8} width={isH ? 16 : 7} height={isH ? 7 : 16} rx="1.5" fill="#CCFBF1" stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#D97706') : '#0D9488'} strokeWidth={isSel ? 2 : 1.4} />
                    <text x="0" y="2" textAnchor="middle" fontSize="5.5" fontWeight="900" fill="#0F766E" pointerEvents="none">V</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* True-Thickness Solid Masonry Partition Bands + Inner Wall Thickness Dimension Badges (4.5" / 9") inside Build Area */}
          {layers.masonryWalls && sharedWallPairs.map((pair) => {
            if (!pair.thicknessIn || pair.thicknessIn <= 0) return null;
            const a = pair.roomA;
            const b = pair.roomB;
            const isHoriz = pair.sideOnA === 'south' || pair.sideOnA === 'north';
            if (isHoriz) {
              const x1 = Math.max(a.xFt, b.xFt);
              const x2 = Math.min(a.xFt + a.wFt, b.xFt + b.wFt);
              const topRm = a.yFt < b.yFt ? a : b;
              const botRm = a.yFt < b.yFt ? b : a;
              const wy1 = topRm.yFt + topRm.hFt;
              const wy2 = botRm.yFt;
              if (x2 <= x1) return null;
              const midX = bX + ((x1 + x2) / 2) * pxPerFt;
              const midY = bY + ((wy1 + Math.max(wy1, wy2)) / 2) * pxPerFt;
              return (
                <g key={`swband-${pair.pairKey}`} pointerEvents="none">
                  {pair.actualGapFt > 0.05 && wy2 > wy1 && (
                    <rect
                      x={bX + x1 * pxPerFt}
                      y={bY + wy1 * pxPerFt}
                      width={(x2 - x1) * pxPerFt}
                      height={Math.max(2, (wy2 - wy1) * pxPerFt)}
                      fill="#334155"
                    />
                  )}
                  {layers.wallDims && (x2 - x1) * pxPerFt >= 24 && (
                    <g>
                      <rect x={midX - 11} y={midY - 4.2} width="22" height="8.4" rx="2" fill="#FFFFFF" fillOpacity="0.93" stroke="#475569" strokeWidth="0.65" />
                      <text x={midX} y={midY + 2} textAnchor="middle" fontSize="5" fontWeight="900" fill="#1E293B">{`${pair.thicknessIn}"`}</text>
                    </g>
                  )}
                </g>
              );
            }
            const y1 = Math.max(a.yFt, b.yFt);
            const y2 = Math.min(a.yFt + a.hFt, b.yFt + b.hFt);
            const leftRm = a.xFt < b.xFt ? a : b;
            const rightRm = a.xFt < b.xFt ? b : a;
            const wx1 = leftRm.xFt + leftRm.wFt;
            const wx2 = rightRm.xFt;
            if (y2 <= y1) return null;
            const midX = bX + ((wx1 + Math.max(wx1, wx2)) / 2) * pxPerFt;
            const midY = bY + ((y1 + y2) / 2) * pxPerFt;
            return (
              <g key={`swband-${pair.pairKey}`} pointerEvents="none">
                {pair.actualGapFt > 0.05 && wx2 > wx1 && (
                  <rect
                    x={bX + wx1 * pxPerFt}
                    y={bY + y1 * pxPerFt}
                    width={Math.max(2, (wx2 - wx1) * pxPerFt)}
                    height={(y2 - y1) * pxPerFt}
                    fill="#334155"
                  />
                )}
                {layers.wallDims && (y2 - y1) * pxPerFt >= 24 && (
                  <g transform={`translate(${midX}, ${midY}) rotate(-90)`}>
                    <rect x="-11" y="-4.2" width="22" height="8.4" rx="2" fill="#FFFFFF" fillOpacity="0.93" stroke="#475569" strokeWidth="0.65" />
                    <text x="0" y="2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#1E293B">{`${pair.thicknessIn}"`}</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* MOVABLE & REMOVABLE RCC STRUCTURAL COLUMNS (Shift+Click Multi-Selectable & Inside Rotatable Building!) */}
          {layers.columns && (
            <g>
              {activeColumns.map((col) => {
                const cx = bX + ((col.xPct ?? 0) / 100) * bRectW;
                const cy = bY + ((col.yPct ?? 0) / 100) * bRectH;
                const isSel = isItemSelected('column', col.id);
                const isSingleCol = selectedColumnId === col.id;
                const isHot = hoverId === `col-${col.id}` || dragState?.colId === col.id;
                const sz = col.size === '12"×15"' ? 9.5 : col.size === '12"×12"' ? 8.5 : col.size === '9"×12"' ? 7.8 : 7.0;
                return (
                  <g
                    key={col.id}
                    transform={`translate(${cx}, ${cy})`}
                    style={{ cursor: 'move' }}
                    onMouseEnter={() => setHoverId(`col-${col.id}`)}
                    onMouseLeave={() => setHoverId(null)}
                    onClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => handleItemPointerDown(e, 'column', col.id, { type: 'column-drag', colId: col.id })}
                  >
                    <circle cx="0" cy="0" r="10" fill="transparent" className="no-print" />
                    {(isSel || isHot) && (
                      <rect x={-sz / 2 - 3} y={-sz / 2 - 3} width={sz + 6} height={sz + 6} rx="2" fill="none" stroke={isMultiSelected && isSel ? '#7C3AED' : '#F59E0B'} strokeWidth="1.6" strokeDasharray="2.5 1.5" className="no-print" />
                    )}
                    <rect
                      x={-sz / 2} y={-sz / 2} width={sz} height={sz}
                      fill={isSel ? (isMultiSelected ? '#7C3AED' : '#B45309') : '#0F172A'}
                      stroke={isSel ? '#FEF08A' : '#F8FAFC'}
                      strokeWidth={isSel ? 1.4 : 0.8}
                    />
                    {(isSel || isHot) && (
                      <text x="0" y={-sz / 2 - 5} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={isMultiSelected && isSel ? '#6D28D9' : '#B45309'} pointerEvents="none" className="no-print">
                        {`${col.label || 'C'} (${col.size || '9"×9"'})`}
                      </text>
                    )}
                    {isSingleCol && (
                      <g
                        transform={`translate(${sz / 2 + 7}, ${-sz / 2 - 2})`}
                        className="no-print"
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => { e.stopPropagation(); deleteColumnById(col.id); }}
                        onClick={(e) => { e.stopPropagation(); deleteColumnById(col.id); }}
                      >
                        <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                        <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* WALL-CHASED ELECTRICAL CIRCUIT: MAIN DB -> JUNCTION BOX (JB) -> SWITCH BOARD (SB) -> WALL LIGHTS / FAN / 16A */}
          {showWiring && layers.electrical && (sheetMode === 'all' || sheetMode === 'electrical') && (
            <g>
              {elecMep.circuits.map((ckt) => {
                const jbX = bX + ckt.jb.x * pxPerFt;
                const jbY = bY + ckt.jb.y * pxPerFt;
                const sbX = bX + ckt.sb.x * pxPerFt;
                const sbY = bY + ckt.sb.y * pxPerFt;
                const isElecSheet = sheetMode === 'electrical';
                return (
                  <g key={`mep-elec-${ckt.roomId}`}>
                    {/* 1. Main Bus Conduit: DB -> Room Junction Box (JB) along walls (2.5/4mm²) */}
                    {hasDb && (
                      <path d={ftPtsToSvgD(ckt.mainBusPath)} fill="none" stroke="#EA580C" strokeWidth={isElecSheet ? 1.7 : 1.25} strokeDasharray="5 2.5" opacity={isElecSheet ? 0.92 : 0.72} pointerEvents="none" />
                    )}
                    {/* 2. Wall Feeder: JB -> Switch Board (SB) strictly along room walls */}
                    <path d={ftPtsToSvgD(ckt.jbToSbPath)} fill="none" stroke="#D97706" strokeWidth={isElecSheet ? 1.6 : 1.25} opacity="0.9" pointerEvents="none" />
                    {/* 3. Switch-to-Light Conduits: SB -> Wall Lights (1.5mm²) along room walls */}
                    {ckt.sbToLightPaths.map((lp) => (
                      <path key={lp.lightId} d={ftPtsToSvgD(lp.pts)} fill="none" stroke="#F59E0B" strokeWidth={isElecSheet ? 1.35 : 1.05} strokeDasharray="3.2 1.8" opacity="0.88" pointerEvents="none" />
                    ))}
                    {/* 4. Ceiling Fan Conduit Drop: JB -> Fan (1.5mm² ceiling drop) */}
                    {ckt.fanDropPath && (
                      <path d={ftPtsToSvgD(ckt.fanDropPath)} fill="none" stroke="#B45309" strokeWidth="0.9" strokeDasharray="2 2" opacity="0.65" pointerEvents="none" />
                    )}
                    {/* 5. Dedicated 16A Heavy Power Conduit: JB -> Wall 16A Socket (4mm² red) */}
                    {ckt.jbToPowerPath && (
                      <path d={ftPtsToSvgD(ckt.jbToPowerPath)} fill="none" stroke="#DC2626" strokeWidth={isElecSheet ? 1.4 : 1.1} strokeDasharray="4 2" opacity="0.82" pointerEvents="none" />
                    )}

                    {/* Draggable & Editable Wall-Mounted Lights (⊗) */}
                    {ckt.lights.map((lt) => {
                      const lx = bX + lt.x * pxPerFt;
                      const ly = bY + lt.y * pxPerFt;
                      const isSelMep = selectedMepId === lt.id;
                      return (
                        <g
                          key={lt.id}
                          transform={`translate(${lx}, ${ly})`}
                          style={{ cursor: 'move' }}
                          onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: lt.id }); }}
                          onPointerDown={(e) => { setSelection({ kind: 'mep', id: lt.id }); startDrag(e, { type: 'mep-node', mepKey: lt.id }); }}
                        >
                          <title>{`${ckt.roomName} — Wall Light (${lt.label}). Drag along any wall to reposition.`}</title>
                          <circle cx="0" cy="0" r="7.5" fill="transparent" className="no-print" />
                          {isSelMep && <circle cx="0" cy="0" r="6" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                          <circle cx="0" cy="0" r="3.8" fill="#FEF3C7" stroke={isSelMep ? '#4F46E5' : '#D97706'} strokeWidth={isSelMep ? 1.5 : 1.0} />
                          <line x1="-2.4" y1="-2.4" x2="2.4" y2="2.4" stroke="#B45309" strokeWidth="0.85" pointerEvents="none" />
                          <line x1="2.4" y1="-2.4" x2="-2.4" y2="2.4" stroke="#B45309" strokeWidth="0.85" pointerEvents="none" />
                        </g>
                      );
                    })}

                    {/* Draggable & Editable Ceiling Fan Symbol */}
                    {ckt.fan && (() => {
                      const isSelMep = selectedMepId === ckt.fan.id;
                      return (
                        <g
                          transform={`translate(${bX + ckt.fan.x * pxPerFt}, ${bY + ckt.fan.y * pxPerFt})`}
                          opacity={isSelMep ? 1 : 0.85}
                          style={{ cursor: 'move' }}
                          onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: ckt.fan.id }); }}
                          onPointerDown={(e) => { setSelection({ kind: 'mep', id: ckt.fan.id }); startDrag(e, { type: 'mep-node', mepKey: ckt.fan.id }); }}
                        >
                          <title>{`${ckt.roomName} — Ceiling Fan. Drag to reposition.`}</title>
                          <circle cx="0" cy="0" r="8" fill="transparent" className="no-print" />
                          {isSelMep && <circle cx="0" cy="0" r="7" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                          <circle cx="0" cy="0" r="2.3" fill="#FFFBEB" stroke={isSelMep ? '#4F46E5' : '#B45309'} strokeWidth="1" />
                          <line x1="-5.2" y1="0" x2="5.2" y2="0" stroke="#B45309" strokeWidth="1.1" pointerEvents="none" />
                          <line x1="0" y1="-5.2" x2="0" y2="5.2" stroke="#B45309" strokeWidth="1.1" pointerEvents="none" />
                        </g>
                      );
                    })()}

                    {/* Draggable & Editable Wall-Mounted 16A Heavy Power Socket */}
                    {ckt.power16A && (() => {
                      const isSelMep = selectedMepId === ckt.power16A.id;
                      return (
                        <g
                          transform={`translate(${bX + ckt.power16A.x * pxPerFt}, ${bY + ckt.power16A.y * pxPerFt})`}
                          style={{ cursor: 'move' }}
                          onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: ckt.power16A.id }); }}
                          onPointerDown={(e) => { setSelection({ kind: 'mep', id: ckt.power16A.id }); startDrag(e, { type: 'mep-node', mepKey: ckt.power16A.id }); }}
                        >
                          <title>{`${ckt.roomName} — ${ckt.power16A.label} (4mm² Power). Drag along any wall to reposition.`}</title>
                          {isSelMep && <rect x="-13" y="-6.5" width="26" height="13" rx="3" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                          <rect x="-11" y="-4.8" width="22" height="9.6" rx="2" fill="#FEF2F2" stroke={isSelMep ? '#4F46E5' : '#DC2626'} strokeWidth={isSelMep ? 1.5 : 0.95} />
                          <text x="0" y="2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#B91C1C" pointerEvents="none">{isElecSheet ? ckt.power16A.label : (ckt.power16A.label.length <= 6 ? ckt.power16A.label : '16A')}</text>
                        </g>
                      );
                    })()}

                    {/* Draggable & Editable Wall Junction Box (JB) */}
                    {!ckt.jb.hidden && (() => {
                      const isSelMep = selectedMepId === ckt.jb.id;
                      return (
                        <g
                          transform={`translate(${jbX}, ${jbY})`}
                          style={{ cursor: 'move' }}
                          onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: ckt.jb.id }); }}
                          onPointerDown={(e) => { setSelection({ kind: 'mep', id: ckt.jb.id }); startDrag(e, { type: 'mep-node', mepKey: ckt.jb.id }); }}
                        >
                          <title>{`${ckt.roomName} — Junction Box (${ckt.jb.label}). Drag along room wall to reposition.`}</title>
                          {isSelMep && <rect x="-8.5" y="-7" width="17" height="14" rx="3" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                          <rect x="-6.5" y="-5" width="13" height="10" rx="2" fill="#EA580C" stroke={isSelMep ? '#FEF08A' : '#FFFFFF'} strokeWidth={isSelMep ? 1.5 : 0.9} />
                          <text x="0" y="2" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#FFFFFF" pointerEvents="none">{ckt.jb.label}</text>
                        </g>
                      );
                    })()}

                    {/* Draggable & Editable Wall Switch Board (SB) */}
                    {!ckt.sb.hidden && (() => {
                      const isSelMep = selectedMepId === ckt.sb.id;
                      const showFull = isElecSheet || ckt.sb.label !== `SB ${ckt.sb.modules}`;
                      return (
                        <g
                          transform={`translate(${sbX}, ${sbY})`}
                          style={{ cursor: 'move' }}
                          onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: ckt.sb.id }); }}
                          onPointerDown={(e) => { setSelection({ kind: 'mep', id: ckt.sb.id }); startDrag(e, { type: 'mep-node', mepKey: ckt.sb.id }); }}
                        >
                          <title>{`${ckt.roomName} — Switch Board (${ckt.sb.label}). Drag along room wall to reposition.`}</title>
                          {isSelMep && <rect x={showFull ? -13 : -9.5} y="-7" width={showFull ? 26 : 19} height="14" rx="3" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                          <rect x={showFull ? -11 : -7.5} y="-5" width={showFull ? 22 : 15} height="10" rx="2" fill="#0F172A" stroke={isSelMep ? '#4F46E5' : '#F59E0B'} strokeWidth={isSelMep ? 1.5 : 1} />
                          <text x="0" y="2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#FDE68A" pointerEvents="none">{showFull ? ckt.sb.label : 'SB'}</text>
                        </g>
                      );
                    })()}
                  </g>
                );
              })}

              {hasDb && (activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && (
                <g transform={`translate(${dbPt.x + 28}, ${dbPt.y})`} pointerEvents="none">
                  <circle cx="0" cy="0" r="7" fill="#ECFDF5" stroke="#059669" strokeWidth="1.2" />
                  <text x="0" y="2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#065F46">⏚ E</text>
                </g>
              )}
              {hasDb && (
                <g
                  transform={`translate(${dbPt.x}, ${dbPt.y})`}
                  onMouseEnter={() => setHoverId('util-db')}
                  onMouseLeave={() => setHoverId((cur) => (cur === 'util-db' ? null : cur))}
                  onClick={(e) => e.stopPropagation()}
                >
                  <rect
                    x="-26" y="-14" width="54" height="26" rx="5"
                    fill="transparent" pointerEvents="all"
                    style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'move' }}
                    onPointerDown={(e) => handleUtilityPointerDown(e, 'db', { type: 'wiring-node', nodeKey: 'db' })}
                  >
                    <title>Main Distribution Board (DB) — Drag to reposition, click × or press Del to delete</title>
                  </rect>
                  {(hoverId === 'util-db' || isItemSelected('utility', 'db') || dragState?.nodeKey === 'db') && (
                    <rect x="-25" y="-10.5" width="50" height="20" rx="4" fill="none" stroke={isItemSelected('utility', 'db') ? '#4F46E5' : '#F59E0B'} strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" className="no-print" />
                  )}
                  <rect x="-22" y="-7.5" width="44" height="14" rx="3" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1" pointerEvents="none" />
                  <text x="0" y="2" textAnchor="middle" fontSize="6.3" fontWeight="900" fill="#FFFFFF" pointerEvents="none">DB ✥</text>
                  {(hoverId === 'util-db' || isItemSelected('utility', 'db')) && (
                    <g
                      transform="translate(22, -8)"
                      className="no-print"
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('db', false); }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <title>Delete DB & Earthing (re-add anytime from Tools → MEP)</title>
                      <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                      <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                    </g>
                  )}
                </g>
              )}
            </g>
          )}

          {/* WALL-CHASED INTERIOR PLUMBING: COLD (3/4" CPVC), HOT (3/4" HOT), SOIL (4" PVC), WASTE (2" PVC) & DRAGGABLE FIXTURES + IC */}
          {showWiring && layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing') && (
            <g>
              {/* Cold Water Wall Pipes (3/4" CPVC) */}
              {plumbMep.coldPipes.map((cp, idx) => (
                <path key={`cp-${idx}`} d={ftPtsToSvgD(cp.pts)} fill="none" stroke="#0284C7" strokeWidth={sheetMode === 'plumbing' ? 1.8 : 1.3} strokeDasharray="4 2.5" opacity="0.88" pointerEvents="none" />
              ))}
              {/* Hot Water Wall Pipes (Geyser -> Shower / Basin along walls) */}
              {plumbMep.hotPipes.map((hp, idx) => (
                <path key={`hp-${idx}`} d={ftPtsToSvgD(hp.pts)} fill="none" stroke="#F97316" strokeWidth={sheetMode === 'plumbing' ? 1.5 : 1.1} strokeDasharray="2 2" opacity="0.9" pointerEvents="none" />
              ))}
              {/* 4" Soil Drain Pipes (WC -> Wall -> IC -> Outer Wall -> Septic) */}
              {plumbMep.soilPipes.map((sp, idx) => (
                <path key={`sp-${idx}`} d={ftPtsToSvgD(sp.pts)} fill="none" stroke="#BE185D" strokeWidth={sheetMode === 'plumbing' ? 1.9 : 1.35} strokeDasharray="4 2" opacity="0.88" pointerEvents="none" />
              ))}
              {/* 2" Waste Drain Pipes (Sink / SH / WB -> Wall -> IC) */}
              {plumbMep.wastePipes.map((wp, idx) => (
                <path key={`wp-${idx}`} d={ftPtsToSvgD(wp.pts)} fill="none" stroke="#0D9488" strokeWidth={sheetMode === 'plumbing' ? 1.5 : 1.1} strokeDasharray="3 2" opacity="0.85" pointerEvents="none" />
              ))}
              {/* Draggable & Editable Wall-Mounted Plumbing Fixtures (WC, SH, WB, GY, SINK, RO) */}
              {plumbMep.wetRooms.map((wr) =>
                wr.fixtures.map((fx) => {
                  const fxX = bX + fx.x * pxPerFt;
                  const fxY = bY + fx.y * pxPerFt;
                  const isSelMep = selectedMepId === fx.id;
                  const isHot = fx.type === 'GY';
                  const isSoil = fx.type === 'WC';
                  const fill = isHot ? '#FFF7ED' : isSoil ? '#FDF2F8' : '#E0F2FE';
                  const stroke = isSelMep ? '#4F46E5' : isHot ? '#EA580C' : isSoil ? '#BE185D' : '#0284C7';
                  const txtCol = isHot ? '#C2410C' : isSoil ? '#9D174D' : '#0369A1';
                  return (
                    <g
                      key={fx.id}
                      transform={`translate(${fxX}, ${fxY})`}
                      style={{ cursor: 'move' }}
                      onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: fx.id }); }}
                      onPointerDown={(e) => { setSelection({ kind: 'mep', id: fx.id }); startDrag(e, { type: 'mep-node', mepKey: fx.id }); }}
                    >
                      <title>{`${wr.roomName} — ${fx.label}. Drag along any room wall; pipes auto-route in walls!`}</title>
                      {isSelMep && <rect x="-11" y="-6.5" width="22" height="13" rx="3" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                      <rect x="-8.5" y="-4.8" width="17" height="9.6" rx="2" fill={fill} stroke={stroke} strokeWidth={isSelMep ? 1.5 : 0.9} />
                      <text x="0" y="2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill={txtCol} pointerEvents="none">{fx.label}</text>
                    </g>
                  );
                })
              )}
              {/* Draggable & Editable Exterior Inspection Chambers (IC1, IC2...) */}
              {plumbMep.inspectionChambers.map((ic) => {
                const isSelMep = selectedMepId === ic.id;
                return (
                  <g
                    key={ic.id}
                    transform={`translate(${bX + ic.x * pxPerFt}, ${bY + ic.y * pxPerFt})`}
                    style={{ cursor: 'move' }}
                    onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'mep', id: ic.id }); }}
                    onPointerDown={(e) => { setSelection({ kind: 'mep', id: ic.id }); startDrag(e, { type: 'mep-node', mepKey: ic.id, isOutside: true }); }}
                  >
                    <title>{`${ic.label} — Inspection Chamber. Drag along exterior wall to reroute drainage.`}</title>
                    {isSelMep && <rect x="-9.5" y="-7.5" width="19" height="15" rx="3" fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="2 1.5" className="no-print" />}
                    <rect x="-7.5" y="-5.5" width="15" height="11" rx="2" fill="#FDF2F8" stroke={isSelMep ? '#4F46E5' : '#BE185D'} strokeWidth={isSelMep ? 1.6 : 1.1} />
                    <text x="0" y="2" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#9D174D" pointerEvents="none">{ic.label}</text>
                  </g>
                );
              })}
            </g>
          )}

          {hasOht && (activeFloorPreset === 'ground' || activeFloorPreset === 'terrace') && (
            <g
              transform={`translate(${ohtPos.x}, ${ohtPos.y})`}
              onMouseEnter={() => setHoverId('util-oht')}
              onMouseLeave={() => setHoverId((cur) => (cur === 'util-oht' ? null : cur))}
              onClick={(e) => e.stopPropagation()}
            >
              <rect
                x="-26" y="-14" width="54" height="26" rx="5"
                fill="transparent" pointerEvents="all"
                style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'grab' }}
                onPointerDown={(e) => handleUtilityPointerDown(e, 'oht', { type: 'utility-drag', utilKey: 'oht' })}
              >
                <title>Overhead Tank (OHT) — Drag to move, click × or press Del to delete</title>
              </rect>
              {(hoverId === 'util-oht' || isItemSelected('utility', 'oht') || dragState?.utilKey === 'oht') && (
                <rect x="-25" y="-11" width="50" height="20" rx="4" fill="none" stroke={isItemSelected('utility', 'oht') ? '#4F46E5' : '#F59E0B'} strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" className="no-print" />
              )}
              <rect x="-22" y="-8" width="44" height="14" rx="3" fill={ohtGood ? '#4C1D95' : '#B91C1C'} stroke="#FFFFFF" strokeWidth="1" pointerEvents="none" />
              <text x="0" y="1.8" textAnchor="middle" fontSize="6.3" fontWeight="800" fill="#EDE9FE" pointerEvents="none">{`OHT (${ohtDir})`}</text>
              {(hoverId === 'util-oht' || isItemSelected('utility', 'oht')) && (
                <g
                  transform="translate(22, -8)"
                  className="no-print"
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('oht', false); }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <title>Delete Overhead Tank (OHT) (re-add anytime from Tools → MEP)</title>
                  <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                  <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                </g>
              )}
            </g>
          )}

          </g>
          {/* END ROTATABLE & MOVABLE WHOLE BUILDING GROUP */}

          {/* FULL POLYGON PORTICO, PARKING & EXTERNAL STAIRS (L/T/U/Any Shape, Rotate, Flip, Lock, Delete & Multi-Select!) */}
          {allSiteBoxes.map((sb) => {
            const isSel = isItemSelected('sitebox', sb.key);
            const selCol = isMultiSelected && isSel ? '#7C3AED' : '#D97706';
            const isPortico = sb.key === 'portico';
            const isStair = sb.key === 'extStair';
            return (
              <g
                key={`sb-${sb.key}`}
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={() => setHoverId(`sb-${sb.key}`)}
                onMouseLeave={() => setHoverId((cur) => (cur === `sb-${sb.key}` ? null : cur))}
              >
                <polygon
                  points={sb.polySvgPoints}
                  fill={sb.color}
                  fillOpacity="0.95"
                  stroke={isSel ? selCol : sb.border}
                  strokeWidth={isSel ? 2.5 : 1.6}
                  strokeDasharray={isStair ? (isMultiSelected && isSel ? '6 2.5' : undefined) : isPortico ? '4 2' : '5 3'}
                  style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : sb.locked ? 'not-allowed' : 'move' }}
                  onPointerDown={(e) => {
                    handleItemPointerDown(
                      e,
                      'sitebox',
                      sb.key,
                      sb.locked ? null : { type: 'sitebox-drag', boxKey: sb.key }
                    );
                  }}
                />
                {/* Portico Corner Pillar Markers on EVERY polygon vertex */}
                {isPortico && (sb.poly || []).map((pt, idx) => (
                  <rect key={`pp-${idx}`} x={plotX + pt.x * pxPerFt - 2} y={plotY + pt.y * pxPerFt - 2} width="4" height="4" fill="#92400E" pointerEvents="none" />
                ))}
                {/* External Stair Tread Lines */}
                {isStair && [0.18, 0.34, 0.5, 0.66, 0.82].map((f, i) =>
                  sb.isVert
                    ? <line key={i} x1={sb.x} y1={sb.y + sb.h * f} x2={sb.x + sb.w} y2={sb.y + sb.h * f} stroke="#94A3B8" strokeWidth="0.9" pointerEvents="none" />
                    : <line key={i} x1={sb.x + sb.w * f} y1={sb.y} x2={sb.x + sb.w * f} y2={sb.y + sb.h} stroke="#94A3B8" strokeWidth="0.9" pointerEvents="none" />
                )}
                {sb.locked && (
                  <text x={sb.labelX + 20} y={sb.labelY - 8} textAnchor="middle" fontSize="7.2" pointerEvents="none">🔒</text>
                )}
                <text x={sb.labelX} y={sb.labelY - 1} textAnchor="middle" fontSize="6.5" fontWeight="900" fill={isPortico ? '#78350F' : '#0F172A'} pointerEvents="none">
                  {`${sb.label} (${sb.dir})`}
                </text>
                <text x={sb.labelX} y={sb.labelY + 8} textAnchor="middle" fontSize="5.9" fontWeight="800" fill={isPortico ? '#92400E' : '#334155'} pointerEvents="none">
                  {sb.dimText}
                </text>
                {renderSiteBoxEdgeHandles(sb)}
              </g>
            );
          })}

          {/* LIVE +EXTEND / -CUT SHAPE SCULPT RECTANGLE PREVIEW (Plot Space — Portico / Parking / Stairs!) */}
          {sculptRect && sculptRect.space === 'plot' && (() => {
            const sx1 = Math.min(sculptRect.x1, sculptRect.x2);
            const sy1 = Math.min(sculptRect.y1, sculptRect.y2);
            const sw = Math.abs(sculptRect.x2 - sculptRect.x1);
            const sh = Math.abs(sculptRect.y2 - sculptRect.y1);
            if (sw < 0.5 && sh < 0.5) return null;
            const isAdd = shapeSculptTool === 'add';
            const rxPx = plotX + sx1 * pxPerFt;
            const ryPx = plotY + sy1 * pxPerFt;
            const rwPx = sw * pxPerFt;
            const rhPx = sh * pxPerFt;
            return (
              <g pointerEvents="none" className="no-print">
                <rect
                  x={rxPx} y={ryPx} width={rwPx} height={rhPx}
                  fill={isAdd ? '#10B981' : '#EF4444'} fillOpacity="0.24"
                  stroke={isAdd ? '#059669' : '#DC2626'} strokeWidth="2" strokeDasharray="5 3"
                />
                <rect x={rxPx + rwPx / 2 - 34} y={ryPx + rhPx / 2 - 7.5} width="68" height="15" rx="4" fill={isAdd ? '#047857' : '#B91C1C'} />
                <text x={rxPx + rwPx / 2} y={ryPx + rhPx / 2 + 2.5} textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FFFFFF">
                  {`${isAdd ? '+ ' : '− '}${formatFtDim(sw)} × ${formatFtDim(sh)}`}
                </text>
              </g>
            );
          })()}

          {/* CARS, BIKES, FURNITURE, RCC PILLARS & LANDSCAPE SYMBOLS */}
          {layers.furniture && propsList.map((pr) => {
            const px = plotX + (pr.xPct / 100) * plotRectW;
            const py = plotY + (pr.yPct / 100) * plotRectH;
            const isSel = isItemSelected('prop', pr.id);
            const rot = pr.rot || 0;
            return (
              <g key={pr.id} transform={`translate(${px}, ${py})`} style={{ cursor: 'move' }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => handleItemPointerDown(e, 'prop', pr.id, { type: 'prop-drag', propId: pr.id })}>
                {pr.propType === 'car' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-15" y="-8.5" width="30" height="17" rx="4.5" fill="#1E293B" stroke={isSel ? '#F59E0B' : '#94A3B8'} strokeWidth={isSel ? 2.2 : 1.2} />
                    <rect x="-8" y="-6.2" width="15" height="12.4" rx="2.5" fill="#60A5FA" opacity="0.85" />
                    <circle cx="-10" cy="-8.5" r="1.8" fill="#0F172A" /><circle cx="10" cy="-8.5" r="1.8" fill="#0F172A" />
                    <circle cx="-10" cy="8.5" r="1.8" fill="#0F172A" /><circle cx="10" cy="8.5" r="1.8" fill="#0F172A" />
                    <text x="0" y="2" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#FFFFFF" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'bike' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-10" y="-4" width="20" height="8" rx="3.5" fill="#334155" stroke={isSel ? '#F59E0B' : '#CBD5E1'} strokeWidth={isSel ? 2 : 1} />
                    <line x1="6" y1="-6.5" x2="6" y2="6.5" stroke="#0F172A" strokeWidth="1.6" />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#FDE68A" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'label' && (
                  <g>
                    <rect x="-24" y="-8" width="48" height="16" rx="3.5" fill="#ECFDF5" stroke={isSel ? '#D97706' : '#059669'} strokeWidth={isSel ? 2 : 1.2} />
                    <text x="0" y="2.2" textAnchor="middle" fontSize="6" fontWeight="900" fill="#065F46" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'bed' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-15" y="-11" width="30" height="22" rx="2.5" fill="#EDE9FE" stroke={isSel ? '#F59E0B' : '#6D28D9'} strokeWidth={isSel ? 2 : 1.3} />
                    <rect x="-13" y="-9" width="26" height="5" rx="1.5" fill="#7C3AED" />
                    <rect x="-11" y="-8" width="10" height="3" rx="1" fill="#FFFFFF" />
                    <rect x="1" y="-8" width="10" height="3" rx="1" fill="#FFFFFF" />
                    <text x="0" y="5" textAnchor="middle" fontSize="5" fontWeight="900" fill="#4C1D95" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'stove' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-13" y="-8" width="26" height="16" rx="2" fill="#FEE2E2" stroke={isSel ? '#F59E0B' : '#DC2626'} strokeWidth={isSel ? 2 : 1.3} />
                    <circle cx="-5.5" cy="-2" r="3.2" fill="#EF4444" stroke="#991B1B" strokeWidth="0.9" />
                    <circle cx="5.5" cy="-2" r="3.2" fill="#EF4444" stroke="#991B1B" strokeWidth="0.9" />
                    <text x="0" y="6.2" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#991B1B" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'sink' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-11" y="-7.5" width="22" height="15" rx="2.5" fill="#E0F2FE" stroke={isSel ? '#F59E0B' : '#0284C7'} strokeWidth={isSel ? 2 : 1.3} />
                    <rect x="-8" y="-4.5" width="16" height="9" rx="1.5" fill="#BAE6FD" stroke="#0369A1" strokeWidth="0.8" />
                    <circle cx="0" cy="0" r="1.5" fill="#0369A1" />
                    <text x="0" y="13" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#0369A1" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'safe' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-11" y="-9" width="22" height="18" rx="2" fill="#FEF3C7" stroke={isSel ? '#F59E0B' : '#B45309'} strokeWidth={isSel ? 2 : 1.4} />
                    <circle cx="0" cy="-1" r="3.5" fill="none" stroke="#B45309" strokeWidth="1.2" />
                    <line x1="0" y1="-9" x2="0" y2="-13" stroke="#B45309" strokeWidth="1.6" />
                    <text x="0" y="7" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#92400E" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'puja_idol' && (
                  <g transform={`rotate(${rot})`}>
                    <polygon points="0,-11 11,0 0,11 -11,0" fill="#FFEDD5" stroke={isSel ? '#F59E0B' : '#EA580C'} strokeWidth={isSel ? 2 : 1.4} />
                    <circle cx="0" cy="0" r="3.5" fill="#EA580C" />
                    <text x="0" y="16" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#9A3412" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'wc' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-6.5" y="-10" width="13" height="5" rx="1.5" fill="#FCE7F3" stroke={isSel ? '#F59E0B' : '#BE185D'} strokeWidth="1.2" />
                    <ellipse cx="0" cy="2" rx="6" ry="8" fill="#FCE7F3" stroke={isSel ? '#F59E0B' : '#BE185D'} strokeWidth={isSel ? 2 : 1.2} />
                    <text x="0" y="3.5" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="#9D174D" pointerEvents="none" transform={`rotate(${-rot})`}>WC</text>
                  </g>
                )}
                {pr.propType === 'ac' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-14" y="-5.5" width="28" height="11" rx="2" fill="#CFFAFE" stroke={isSel ? '#F59E0B' : '#0891B2'} strokeWidth={isSel ? 2 : 1.2} />
                    <line x1="-10" y1="2.5" x2="10" y2="2.5" stroke="#0E7490" strokeWidth="1" />
                    <text x="0" y="0.5" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#155E75" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'solar' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-15" y="-10" width="30" height="20" rx="2" fill="#1E3A8A" stroke={isSel ? '#F59E0B' : '#FACC15'} strokeWidth={isSel ? 2 : 1.4} />
                    <line x1="-15" y1="0" x2="15" y2="0" stroke="#93C5FD" strokeWidth="0.7" />
                    <line x1="-5" y1="-10" x2="-5" y2="10" stroke="#93C5FD" strokeWidth="0.7" />
                    <line x1="5" y1="-10" x2="5" y2="10" stroke="#93C5FD" strokeWidth="0.7" />
                    <text x="0" y="15.5" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#1E3A8A" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'rwh' && (
                  <g>
                    <circle cx="0" cy="0" r="10" fill="#D1FAE5" stroke={isSel ? '#F59E0B' : '#059669'} strokeWidth={isSel ? 2 : 1.5} strokeDasharray="3 2" />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="5" fontWeight="900" fill="#065F46" pointerEvents="none">RWH</text>
                  </g>
                )}
                {pr.propType === 'pillar' && (
                  <g>
                    <rect x="-5.5" y="-5.5" width="11" height="11" fill="#0F172A" stroke={isSel ? '#F59E0B' : '#F8FAFC'} strokeWidth={isSel ? 2 : 1} />
                    <line x1="-5" y1="-5" x2="5" y2="5" stroke="#94A3B8" strokeWidth="0.8" />
                    <line x1="5" y1="-5" x2="-5" y2="5" stroke="#94A3B8" strokeWidth="0.8" />
                  </g>
                )}
                {pr.propType === 'sofa' && (
                  <g transform={`rotate(${rot})`}>
                    <path d="M -16 -10 L 16 -10 L 16 0 L -6 0 L -6 10 L -16 10 Z" fill="#FEF3C7" stroke={isSel ? '#F59E0B' : '#B45309'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="0" y="-3" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#92400E" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'dining_table' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-14" y="-9" width="28" height="18" rx="2.5" fill="#D1FAE5" stroke={isSel ? '#F59E0B' : '#047857'} strokeWidth={isSel ? 2 : 1.3} />
                    {[-8, 0, 8].map((cx) => (
                      <g key={cx}>
                        <rect x={cx - 2.5} y="-12.5" width="5" height="2.8" rx="1" fill="#059669" />
                        <rect x={cx - 2.5} y="9.7" width="5" height="2.8" rx="1" fill="#059669" />
                      </g>
                    ))}
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#065F46" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'kitchen_counter' && (
                  <g transform={`rotate(${rot})`}>
                    <path d="M -18 -10 L 18 -10 L 18 -3 L -11 -3 L -11 10 L -18 10 Z" fill="#FFE4E6" stroke={isSel ? '#F59E0B' : '#E11D48'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="2" y="-5.2" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#9F1239" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'wardrobe' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-14" y="-5" width="28" height="10" rx="1" fill="#E7E5E4" stroke={isSel ? '#F59E0B' : '#57534E'} strokeWidth={isSel ? 2 : 1.2} />
                    <line x1="-14" y1="-5" x2="14" y2="5" stroke="#78716C" strokeWidth="0.7" />
                    <line x1="14" y1="-5" x2="-14" y2="5" stroke="#78716C" strokeWidth="0.7" />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#292524" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'study_desk' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-12" y="-6.5" width="24" height="13" rx="1.5" fill="#E0E7FF" stroke={isSel ? '#F59E0B' : '#4338CA'} strokeWidth={isSel ? 2 : 1.2} />
                    <circle cx="0" cy="9.5" r="3" fill="#818CF8" />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="#312E81" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'wash_basin' && (
                  <g transform={`rotate(${rot})`}>
                    <ellipse cx="0" cy="0" rx="7.5" ry="5.5" fill="#ECFEFF" stroke={isSel ? '#F59E0B' : '#0891B2'} strokeWidth={isSel ? 2 : 1.2} />
                    <circle cx="0" cy="0" r="1.4" fill="#0E7490" />
                  </g>
                )}
                {pr.propType === 'tulsi' && (
                  <g>
                    <rect x="-8" y="-8" width="16" height="16" rx="2" fill="#ECFCCB" stroke={isSel ? '#F59E0B' : '#4D7C0F'} strokeWidth={isSel ? 2 : 1.4} />
                    <circle cx="0" cy="0" r="4" fill="#65A30D" />
                    <text x="0" y="14" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#3F6212" pointerEvents="none">TULSI</text>
                  </g>
                )}
                {pr.propType === 'gate' && (
                  <g transform={`rotate(${rot})`}>
                    <line x1="-16" y1="0" x2="16" y2="0" stroke={isSel ? '#F59E0B' : '#0F172A'} strokeWidth="3.2" />
                    <path d="M -16 0 A 16 16 0 0 1 0 -16" fill="none" stroke="#64748B" strokeWidth="1" strokeDasharray="3 2" />
                    <path d="M 16 0 A 16 16 0 0 0 0 -16" fill="none" stroke="#64748B" strokeWidth="1" strokeDasharray="3 2" />
                    <text x="0" y="9" textAnchor="middle" fontSize="5" fontWeight="900" fill="#0F172A" pointerEvents="none" transform={`rotate(${-rot})`}>GATE</text>
                  </g>
                )}
                {pr.propType === 'tree' && (
                  <g>
                    <circle cx="0" cy="0" r="10.5" fill="#BBF7D0" stroke={isSel ? '#F59E0B' : '#15803D'} strokeWidth={isSel ? 2 : 1.3} strokeDasharray="3 2" />
                    <circle cx="0" cy="0" r="4.5" fill="#16A34A" />
                    <text x="0" y="15.5" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#166534" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {/* LIGHTING & ELECTRICAL ARCHITECTURAL SYMBOLS (Added from Vastu Tab) */}
                {pr.propType === 'ceiling_light' && (
                  <g>
                    <circle cx="0" cy="0" r="6.5" fill="#FEF9C3" stroke={isSel ? '#F59E0B' : '#D97706'} strokeWidth={isSel ? 2 : 1.4} />
                    <line x1="-4.5" y1="-4.5" x2="4.5" y2="4.5" stroke="#B45309" strokeWidth="1" />
                    <line x1="4.5" y1="-4.5" x2="-4.5" y2="4.5" stroke="#B45309" strokeWidth="1" />
                    <circle cx="0" cy="0" r="2" fill="#F59E0B" />
                    <text x="0" y="12.5" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="#92400E" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'wall_light' && (
                  <g transform={`rotate(${rot})`}>
                    <line x1="-6" y1="-5" x2="6" y2="-5" stroke="#334155" strokeWidth="2" />
                    <path d="M -5 -5 A 5 5 0 0 0 5 -5" fill="#FEF08A" stroke={isSel ? '#F59E0B' : '#CA8A04'} strokeWidth={isSel ? 2 : 1.3} />
                    <line x1="0" y1="0" x2="0" y2="4.5" stroke="#CA8A04" strokeWidth="1" />
                    <line x1="-3.5" y1="-0.8" x2="-5.5" y2="3" stroke="#CA8A04" strokeWidth="0.9" />
                    <line x1="3.5" y1="-0.8" x2="5.5" y2="3" stroke="#CA8A04" strokeWidth="0.9" />
                    <text x="0" y="11" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#A16207" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'tube_light' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-15" y="-2.8" width="30" height="5.6" rx="2.5" fill="#FEF9C3" stroke={isSel ? '#F59E0B' : '#CA8A04'} strokeWidth={isSel ? 2 : 1.3} />
                    <line x1="-12" y1="0" x2="12" y2="0" stroke="#F59E0B" strokeWidth="1.2" />
                    <text x="0" y="9" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#92400E" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'chandelier' && (
                  <g>
                    <circle cx="0" cy="0" r="9.5" fill="#FFFBEB" stroke={isSel ? '#F59E0B' : '#D97706'} strokeWidth={isSel ? 2 : 1.4} strokeDasharray="2.5 1.5" />
                    {[0, 60, 120, 180, 240, 300].map((a) => {
                      const rad = (a * Math.PI) / 180;
                      return <circle key={a} cx={Math.cos(rad) * 6} cy={Math.sin(rad) * 6} r="1.8" fill="#F59E0B" />;
                    })}
                    <circle cx="0" cy="0" r="2.4" fill="#B45309" />
                    <text x="0" y="15" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#92400E" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'spot_light' && (
                  <g>
                    <circle cx="0" cy="0" r="5" fill="#FDE047" stroke={isSel ? '#F59E0B' : '#B45309'} strokeWidth={isSel ? 2 : 1.3} />
                    <circle cx="0" cy="0" r="1.8" fill="#FFFFFF" />
                    <text x="0" y="10.5" textAnchor="middle" fontSize="4.3" fontWeight="900" fill="#92400E" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'gate_lamp' && (
                  <g>
                    <rect x="-5.5" y="-5.5" width="11" height="11" rx="2" fill="#FEF3C7" stroke={isSel ? '#F59E0B' : '#B45309'} strokeWidth={isSel ? 2 : 1.4} />
                    <circle cx="0" cy="0" r="3" fill="#F59E0B" />
                    <text x="0" y="11.5" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#92400E" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'ceiling_fan' && (
                  <g transform={`rotate(${rot})`}>
                    <circle cx="0" cy="0" r="10" fill="none" stroke={isSel ? '#F59E0B' : '#0284C7'} strokeWidth={isSel ? 1.8 : 1} strokeDasharray="3 2" />
                    {[0, 120, 240].map((a) => (
                      <ellipse key={a} cx="0" cy="-5.2" rx="2.2" ry="4.8" fill="#BAE6FD" stroke="#0369A1" strokeWidth="0.9" transform={`rotate(${a})`} />
                    ))}
                    <circle cx="0" cy="0" r="2.6" fill="#0369A1" />
                    <text x="0" y="15.5" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#0369A1" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'exhaust_fan' && (
                  <g>
                    <rect x="-7" y="-7" width="14" height="14" rx="2" fill="#CCFBF1" stroke={isSel ? '#F59E0B' : '#0D9488'} strokeWidth={isSel ? 2 : 1.3} />
                    <circle cx="0" cy="0" r="4.8" fill="none" stroke="#0F766E" strokeWidth="1" />
                    <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke="#0F766E" strokeWidth="1.2" />
                    <line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke="#0F766E" strokeWidth="1.2" />
                    <text x="0" y="12.5" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#0F766E" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'switch_board' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-9" y="-5" width="18" height="10" rx="1.8" fill="#0F172A" stroke={isSel ? '#F59E0B' : '#FDE68A'} strokeWidth={isSel ? 2 : 1.2} />
                    <text x="0" y="2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#FDE68A" pointerEvents="none" transform={`rotate(${-rot})`}>SB</text>
                    <text x="0" y="10.5" textAnchor="middle" fontSize="4.2" fontWeight="800" fill="#0F172A" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'db_box' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-11" y="-6.5" width="22" height="13" rx="2" fill="#EA580C" stroke={isSel ? '#F59E0B' : '#FFFFFF'} strokeWidth={isSel ? 2.2 : 1.3} />
                    <text x="0" y="2.2" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#FFFFFF" pointerEvents="none" transform={`rotate(${-rot})`}>DB</text>
                    <text x="0" y="12" textAnchor="middle" fontSize="4.3" fontWeight="900" fill="#C2410C" pointerEvents="none" transform={`rotate(${-rot})`}>{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'socket_16a' && (
                  <g>
                    <rect x="-8.5" y="-5" width="17" height="10" rx="1.8" fill="#FEF2F2" stroke={isSel ? '#F59E0B' : '#DC2626'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.9" fontWeight="900" fill="#B91C1C" pointerEvents="none">16A</text>
                  </g>
                )}
                {pr.propType === 'socket_6a' && (
                  <g>
                    <rect x="-7.5" y="-4.8" width="15" height="9.6" rx="1.8" fill="#EEF2FF" stroke={isSel ? '#F59E0B' : '#4F46E5'} strokeWidth={isSel ? 2 : 1.2} />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#3730A3" pointerEvents="none">6A</text>
                  </g>
                )}
                {pr.propType === 'eb_meter' && (
                  <g>
                    <rect x="-10" y="-7" width="20" height="14" rx="2" fill="#1E293B" stroke={isSel ? '#F59E0B' : '#FACC15'} strokeWidth={isSel ? 2 : 1.3} />
                    <rect x="-6.5" y="-3.5" width="13" height="5" rx="1" fill="#DCFCE7" />
                    <text x="0" y="5.5" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#FACC15" pointerEvents="none">EB</text>
                  </g>
                )}
                {pr.propType === 'inverter' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-11" y="-6.5" width="22" height="13" rx="2" fill="#D1FAE5" stroke={isSel ? '#F59E0B' : '#059669'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="0" y="2" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#065F46" pointerEvents="none" transform={`rotate(${-rot})`}>UPS</text>
                  </g>
                )}
                {pr.propType === 'geyser' && (
                  <g>
                    <rect x="-6.5" y="-9" width="13" height="18" rx="5.5" fill="#FFE4E6" stroke={isSel ? '#F59E0B' : '#E11D48'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="#9F1239" pointerEvents="none">GEY</text>
                  </g>
                )}
                {pr.propType === 'tv_unit' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-16" y="-4" width="32" height="8" rx="1.5" fill="#1E1B4B" stroke={isSel ? '#F59E0B' : '#6366F1'} strokeWidth={isSel ? 2 : 1.2} />
                    <line x1="-12" y1="-2" x2="12" y2="-2" stroke="#A5B4FC" strokeWidth="1.2" />
                    <text x="0" y="2.8" textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#E0E7FF" pointerEvents="none" transform={`rotate(${-rot})`}>TV</text>
                  </g>
                )}
                {pr.propType === 'fridge' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-8.5" y="-8.5" width="17" height="17" rx="2" fill="#ECFEFF" stroke={isSel ? '#F59E0B' : '#0891B2'} strokeWidth={isSel ? 2 : 1.3} />
                    <line x1="-8.5" y1="4.5" x2="8.5" y2="4.5" stroke="#0891B2" strokeWidth="1" />
                    <text x="0" y="1" textAnchor="middle" fontSize="4.6" fontWeight="900" fill="#155E75" pointerEvents="none" transform={`rotate(${-rot})`}>FRG</text>
                  </g>
                )}
                {pr.propType === 'washing_machine' && (
                  <g>
                    <rect x="-8.5" y="-8.5" width="17" height="17" rx="2" fill="#EFF6FF" stroke={isSel ? '#F59E0B' : '#2563EB'} strokeWidth={isSel ? 2 : 1.3} />
                    <circle cx="0" cy="0" r="5" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="1" />
                    <text x="0" y="1.8" textAnchor="middle" fontSize="4.2" fontWeight="900" fill="#1E3A8A" pointerEvents="none">WM</text>
                  </g>
                )}
                {pr.propType === 'water_pump' && (
                  <g>
                    <circle cx="0" cy="0" r="8.5" fill="#E0F2FE" stroke={isSel ? '#F59E0B' : '#0369A1'} strokeWidth={isSel ? 2 : 1.4} />
                    <text x="0" y="2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#075985" pointerEvents="none">M</text>
                    <text x="0" y="14" textAnchor="middle" fontSize="4.3" fontWeight="900" fill="#0369A1" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'cctv' && (
                  <g transform={`rotate(${rot})`}>
                    <rect x="-7" y="-3.8" width="10" height="7.6" rx="1.5" fill="#1D4ED8" stroke={isSel ? '#F59E0B' : '#FFFFFF'} strokeWidth={isSel ? 2 : 1} />
                    <polygon points="3,0 13,-7 13,7" fill="#60A5FA" fillOpacity="0.35" stroke="#2563EB" strokeWidth="0.7" />
                    <text x="0" y="11" textAnchor="middle" fontSize="4.2" fontWeight="900" fill="#1E40AF" pointerEvents="none" transform={`rotate(${-rot})`}>CCTV</text>
                  </g>
                )}
                {pr.propType === 'wifi_router' && (
                  <g>
                    <circle cx="0" cy="0" r="7.5" fill="#ECFEFF" stroke={isSel ? '#F59E0B' : '#0284C7'} strokeWidth={isSel ? 2 : 1.2} />
                    <path d="M -4.2 -0.8 Q 0 -4.8 4.2 -0.8" fill="none" stroke="#0369A1" strokeWidth="1.2" />
                    <path d="M -2.5 1.2 Q 0 -1.5 2.5 1.2" fill="none" stroke="#0369A1" strokeWidth="1.2" />
                    <circle cx="0" cy="3.2" r="1.2" fill="#0369A1" />
                    <text x="0" y="13" textAnchor="middle" fontSize="4.3" fontWeight="900" fill="#0369A1" pointerEvents="none">{pr.label}</text>
                  </g>
                )}
                {pr.propType === 'door_bell' && (
                  <g>
                    <circle cx="0" cy="0" r="6.5" fill="#F5F3FF" stroke={isSel ? '#F59E0B' : '#7C3AED'} strokeWidth={isSel ? 2 : 1.3} />
                    <text x="0" y="2" textAnchor="middle" fontSize="4.8" fontWeight="900" fill="#5B21B6" pointerEvents="none">BELL</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 16-ZONE MAHAVASTU & 45-DEVTA TRANSPARENT RADIAL OVERLAY (Rotated by Compass Degree!) */}
          {show16ZoneOverlay && (() => {
            const cx = bX + bRectW / 2;
            const cy = bY + bRectH / 2;
            const radius = Math.max(bRectW, bRectH) * 0.68;
            const degOffset = Number(compassDeg) || 0;
            return (
              <g pointerEvents="none" opacity="0.88">
                <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#7C3AED" strokeWidth="1.4" strokeDasharray="5 3" />
                <circle cx={cx} cy={cy} r={radius * 0.34} fill="#FEF3C7" fillOpacity="0.18" stroke="#D97706" strokeWidth="1" strokeDasharray="3 2" />
                {MAHAVASTU_16_ZONES.map((z) => {
                  const lineAngle = ((z.deg - 11.25 + degOffset - 90) * Math.PI) / 180;
                  const midAngle = ((z.deg + degOffset - 90) * Math.PI) / 180;
                  const lx = cx + Math.cos(lineAngle) * radius;
                  const ly = cy + Math.sin(lineAngle) * radius;
                  const tx = cx + Math.cos(midAngle) * (radius * 0.86);
                  const ty = cy + Math.sin(midAngle) * (radius * 0.86);
                  return (
                    <g key={z.id}>
                      <line x1={cx} y1={cy} x2={lx} y2={ly} stroke={z.color} strokeWidth="0.9" opacity="0.55" />
                      <rect x={tx - 13} y={ty - 6} width="26" height="12" rx="3" fill="#FFFFFF" fillOpacity="0.88" stroke={z.color} strokeWidth="0.8" />
                      <text x={tx} y={ty + 2.2} textAnchor="middle" fontSize="6" fontWeight="900" fill={z.color}>{z.id}</text>
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* SITE-LEVEL PLUMBING + USER-ADDED SUB-WIRING, SUB-PLUMBING, FREEHAND 4.5"/9" WALLS & RCC BEAMS */}
          {(showWiring || subLines.some((s) => s.lineType === 'wall' || s.lineType === 'wall9' || s.lineType === 'beam')) && (
            <g>
              {layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing') && (activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && hasOht && (hasBorewell || hasSump) && (
                <>
                  {/* External 1" Rising Main: Borewell -> Sump -> OHT (adapts dynamically if Borewell, Sump, OHT or Water Dot is deleted!) */}
                  <path
                    d={
                      hasWaterNode
                        ? (hasBorewell && hasSump
                            ? `M ${borePos.x} ${borePos.y} L ${sumpPos.x} ${sumpPos.y} L ${waterNodePt.x} ${waterNodePt.y} L ${waterNodePt.x} ${ohtPos.y} L ${ohtPos.x} ${ohtPos.y}`
                            : hasBorewell
                              ? `M ${borePos.x} ${borePos.y} L ${waterNodePt.x} ${waterNodePt.y} L ${waterNodePt.x} ${ohtPos.y} L ${ohtPos.x} ${ohtPos.y}`
                              : `M ${sumpPos.x} ${sumpPos.y} L ${waterNodePt.x} ${waterNodePt.y} L ${waterNodePt.x} ${ohtPos.y} L ${ohtPos.x} ${ohtPos.y}`)
                        : (hasBorewell && hasSump
                            ? `M ${borePos.x} ${borePos.y} L ${sumpPos.x} ${sumpPos.y} L ${ohtPos.x} ${sumpPos.y} L ${ohtPos.x} ${ohtPos.y}`
                            : hasBorewell
                              ? `M ${borePos.x} ${borePos.y} L ${ohtPos.x} ${borePos.y} L ${ohtPos.x} ${ohtPos.y}`
                              : `M ${sumpPos.x} ${sumpPos.y} L ${ohtPos.x} ${sumpPos.y} L ${ohtPos.x} ${ohtPos.y}`)
                    }
                    fill="none" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.86" pointerEvents="none"
                  />
                </>
              )}

              {/* User-Added Custom Sub-Wiring, Sub-Plumbing & Freehand 4.5" Masonry Partition Walls */}
              {subLines.map((sl) => {
                if (sl.lineType === 'elec' && (!layers.electrical || (sheetMode !== 'all' && sheetMode !== 'electrical'))) return null;
                if ((sl.lineType === 'water' || sl.lineType === 'drain') && (!layers.plumbing || (sheetMode !== 'all' && sheetMode !== 'plumbing'))) return null;
                const x1 = plotX + (sl.x1Pct / 100) * plotRectW;
                const y1 = plotY + (sl.y1Pct / 100) * plotRectH;
                const x2 = plotX + (sl.x2Pct / 100) * plotRectW;
                const y2 = plotY + (sl.y2Pct / 100) * plotRectH;
                const isWall = sl.lineType === 'wall' || sl.lineType === 'wall9';
                const isWall9 = sl.lineType === 'wall9';
                const isBeam = sl.lineType === 'beam';
                const col = isWall9 ? '#0F172A' : isWall ? '#1E293B' : isBeam ? '#4F46E5' : sl.lineType === 'elec' ? '#EA580C' : sl.lineType === 'water' ? '#0284C7' : '#BE185D';
                const isSel = isItemSelected('subline', sl.id);
                return (
                  <g key={sl.id} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => handleItemPointerDown(e, 'subline', sl.id, null)}>
                    <line
                      x1={x1} y1={y1} x2={x2} y2={y2}
                      stroke={isSel ? (isMultiSelected ? '#7C3AED' : '#F59E0B') : col}
                      strokeWidth={isWall9 ? 6.4 : isWall ? 4.2 : isBeam ? 2.6 : isSel ? 2.8 : 1.8}
                      strokeDasharray={isWall ? undefined : isBeam ? '7 3' : sl.lineType === 'drain' ? '3 2' : '5 3'}
                    />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="9" style={{ cursor: 'pointer' }} />
                    {sl.label && (
                      <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={col} pointerEvents="none">{sl.label}</text>
                    )}
                    <circle cx={x1} cy={y1} r={isSel ? 5.5 : 4.2} fill={col} stroke="#FFFFFF" strokeWidth="1.3" className="no-print" style={{ cursor: 'grab' }}
                      onPointerDown={(e) => { setSelection({ kind: 'subline', id: sl.id }); startDrag(e, { type: 'subline-end', lineId: sl.id, end: 1 }); }} />
                    <circle cx={x2} cy={y2} r={isSel ? 5.5 : 4.2} fill={col} stroke="#FFFFFF" strokeWidth="1.3" className="no-print" style={{ cursor: 'grab' }}
                      onPointerDown={(e) => { setSelection({ kind: 'subline', id: sl.id }); startDrag(e, { type: 'subline-end', lineId: sl.id, end: 2 }); }} />
                  </g>
                );
              })}

              {/* Site Plumbing Routing Waypoints (Deletable Blue & Pink Dots) */}
              {layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing') && (hasWaterNode || hasDrainNode) && (
                <g className="no-print">
                  {hasWaterNode && (
                    <g
                      transform={`translate(${waterNodePt.x}, ${waterNodePt.y})`}
                      onMouseEnter={() => setHoverId('util-waterNode')}
                      onMouseLeave={() => setHoverId((cur) => (cur === 'util-waterNode' ? null : cur))}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <circle
                        cx="0" cy="0" r="14"
                        fill="transparent" pointerEvents="all"
                        style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'move' }}
                        onPointerDown={(e) => handleUtilityPointerDown(e, 'waterNode', { type: 'wiring-node', nodeKey: 'waterNode' })}
                      >
                        <title>Water Pipe Routing Dot (Blue) — Drag to route, click × or press Del to delete</title>
                      </circle>
                      {(hoverId === 'util-waterNode' || isItemSelected('utility', 'waterNode') || dragState?.nodeKey === 'waterNode') && (
                        <circle cx="0" cy="0" r="9" fill="none" stroke={isItemSelected('utility', 'waterNode') ? '#4F46E5' : '#F59E0B'} strokeWidth="1.5" strokeDasharray="2.5 1.5" pointerEvents="none" />
                      )}
                      <circle cx="0" cy="0" r="5.2" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.4" pointerEvents="none" />
                      {(hoverId === 'util-waterNode' || isItemSelected('utility', 'waterNode')) && (
                        <g
                          transform="translate(9, -9)"
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('waterNode', false); }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <title>Delete Water Routing Dot (re-add anytime from Tools → MEP)</title>
                          <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                          <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                        </g>
                      )}
                    </g>
                  )}
                  {hasDrainNode && (
                    <g
                      transform={`translate(${drainNodePt.x}, ${drainNodePt.y})`}
                      onMouseEnter={() => setHoverId('util-drainNode')}
                      onMouseLeave={() => setHoverId((cur) => (cur === 'util-drainNode' ? null : cur))}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <circle
                        cx="0" cy="0" r="14"
                        fill="transparent" pointerEvents="all"
                        style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'move' }}
                        onPointerDown={(e) => handleUtilityPointerDown(e, 'drainNode', { type: 'wiring-node', nodeKey: 'drainNode' })}
                      >
                        <title>Drain Pipe Routing Dot (Pink) — Drag to route, click × or press Del to delete</title>
                      </circle>
                      {(hoverId === 'util-drainNode' || isItemSelected('utility', 'drainNode') || dragState?.nodeKey === 'drainNode') && (
                        <circle cx="0" cy="0" r="9" fill="none" stroke={isItemSelected('utility', 'drainNode') ? '#4F46E5' : '#F59E0B'} strokeWidth="1.5" strokeDasharray="2.5 1.5" pointerEvents="none" />
                      )}
                      <circle cx="0" cy="0" r="5.2" fill="#BE185D" stroke="#FFFFFF" strokeWidth="1.4" pointerEvents="none" />
                      {(hoverId === 'util-drainNode' || isItemSelected('utility', 'drainNode')) && (
                        <g
                          transform="translate(9, -9)"
                          style={{ cursor: 'pointer' }}
                          onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('drainNode', false); }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <title>Delete Drain Routing Dot (re-add anytime from Tools → MEP)</title>
                          <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                          <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                        </g>
                      )}
                    </g>
                  )}
                </g>
              )}
            </g>
          )}

          {/* DRAGGABLE & DELETABLE UTILITIES: BORE, SUMP, SEPTIC (Ground/Stilt Only) */}
          {(activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && (
            <>
              {hasBorewell && (
                <g
                  transform={`translate(${borePos.x}, ${borePos.y})`}
                  onMouseEnter={() => setHoverId('util-borewell')}
                  onMouseLeave={() => setHoverId((cur) => (cur === 'util-borewell' ? null : cur))}
                  onClick={(e) => e.stopPropagation()}
                >
                  <circle
                    cx="0" cy="0" r="20"
                    fill="transparent" pointerEvents="all"
                    style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'grab' }}
                    onPointerDown={(e) => handleUtilityPointerDown(e, 'borewell', { type: 'utility-drag', utilKey: 'borewell' })}
                  >
                    <title>Borewell — Drag to move, click × or press Del to delete</title>
                  </circle>
                  {(hoverId === 'util-borewell' || isItemSelected('utility', 'borewell') || dragState?.utilKey === 'borewell') && (
                    <circle cx="0" cy="0" r="18" fill="none" stroke={isItemSelected('utility', 'borewell') ? '#4F46E5' : '#D97706'} strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" className="no-print" />
                  )}
                  <circle cx="0" cy="0" r="14" fill={boreGood ? '#DBEAFE' : '#FEE2E2'} stroke={boreGood ? '#2563EB' : '#DC2626'} strokeWidth="1.8" pointerEvents="none" />
                  <text x="0" y="1.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={boreGood ? '#1E40AF' : '#991B1B'} pointerEvents="none">BORE</text>
                  <text x="0" y="8" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={boreGood ? '#1D4ED8' : '#B91C1C'} pointerEvents="none">{boreDir}</text>
                  {(hoverId === 'util-borewell' || isItemSelected('utility', 'borewell')) && (
                    <g
                      transform="translate(13, -12)"
                      className="no-print"
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('borewell', false); }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <title>Delete Borewell (re-add anytime from Tools → MEP)</title>
                      <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                      <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                    </g>
                  )}
                </g>
              )}
              {hasSump && (
                <g
                  transform={`translate(${sumpPos.x}, ${sumpPos.y})`}
                  onMouseEnter={() => setHoverId('util-sump')}
                  onMouseLeave={() => setHoverId((cur) => (cur === 'util-sump' ? null : cur))}
                  onClick={(e) => e.stopPropagation()}
                >
                  <rect
                    x="-24" y="-15" width="48" height="30" rx="5"
                    fill="transparent" pointerEvents="all"
                    style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'grab' }}
                    onPointerDown={(e) => handleUtilityPointerDown(e, 'sump', { type: 'utility-drag', utilKey: 'sump' })}
                  >
                    <title>Underground Sump — Drag to move, click × or press Del to delete</title>
                  </rect>
                  {(hoverId === 'util-sump' || isItemSelected('utility', 'sump') || dragState?.utilKey === 'sump') && (
                    <rect x="-22" y="-13" width="44" height="26" rx="4.5" fill="none" stroke={isItemSelected('utility', 'sump') ? '#4F46E5' : '#D97706'} strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" className="no-print" />
                  )}
                  <rect x="-18" y="-10" width="36" height="20" rx="4" fill={sumpGood ? '#E0F2FE' : '#FEE2E2'} stroke={sumpGood ? '#0284C7' : '#DC2626'} strokeWidth="1.6" pointerEvents="none" />
                  <text x="0" y="0.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={sumpGood ? '#0369A1' : '#991B1B'} pointerEvents="none">SUMP</text>
                  <text x="0" y="7.5" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={sumpGood ? '#0284C7' : '#B91C1C'} pointerEvents="none">{sumpDir}</text>
                  {(hoverId === 'util-sump' || isItemSelected('utility', 'sump')) && (
                    <g
                      transform="translate(18, -10)"
                      className="no-print"
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('sump', false); }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <title>Delete Underground Sump (re-add anytime from Tools → MEP)</title>
                      <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                      <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                    </g>
                  )}
                </g>
              )}
              {hasSeptic && (
                <g
                  transform={`translate(${septicPos.x}, ${septicPos.y})`}
                  onMouseEnter={() => setHoverId('util-septic')}
                  onMouseLeave={() => setHoverId((cur) => (cur === 'util-septic' ? null : cur))}
                  onClick={(e) => e.stopPropagation()}
                >
                  <rect
                    x="-24" y="-15" width="48" height="30" rx="5"
                    fill="transparent" pointerEvents="all"
                    style={{ cursor: paintTool === 'eraser' ? 'not-allowed' : 'grab' }}
                    onPointerDown={(e) => handleUtilityPointerDown(e, 'septic', { type: 'utility-drag', utilKey: 'septic' })}
                  >
                    <title>Septic Tank — Drag to move, click × or press Del to delete</title>
                  </rect>
                  {(hoverId === 'util-septic' || isItemSelected('utility', 'septic') || dragState?.utilKey === 'septic') && (
                    <rect x="-22" y="-13" width="44" height="26" rx="4.5" fill="none" stroke={isItemSelected('utility', 'septic') ? '#4F46E5' : '#D97706'} strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" className="no-print" />
                  )}
                  <rect x="-19" y="-10" width="38" height="20" rx="3.5" fill={septicGood ? '#FCE7F3' : '#FEE2E2'} stroke={septicGood ? '#BE185D' : '#DC2626'} strokeWidth="1.5" pointerEvents="none" />
                  <text x="0" y="0.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={septicGood ? '#9D174D' : '#991B1B'} pointerEvents="none">SEPTIC</text>
                  <text x="0" y="7.5" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={septicGood ? '#BE185D' : '#B91C1C'} pointerEvents="none">{septicDir}</text>
                  {(hoverId === 'util-septic' || isItemSelected('utility', 'septic')) && (
                    <g
                      transform="translate(19, -10)"
                      className="no-print"
                      style={{ cursor: 'pointer' }}
                      onPointerDown={(e) => { e.stopPropagation(); setUtilityVisible('septic', false); }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <title>Delete Septic Tank (re-add anytime from Tools → MEP)</title>
                      <circle cx="0" cy="0" r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
                      <text x="0" y="2.2" textAnchor="middle" fontSize="7" fontWeight="900" fill="#FFFFFF" pointerEvents="none">×</text>
                    </g>
                  )}
                </g>
              )}
            </>
          )}

          {/* MARQUEE DRAG-BOX MULTI-SELECTION RECTANGLE */}
          {marqueeBox && (marqueeBox.w > 4 || marqueeBox.h > 4) && (
            <rect
              x={marqueeBox.x} y={marqueeBox.y} width={marqueeBox.w} height={marqueeBox.h}
              fill="#6366F1" fillOpacity="0.14" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="4 2"
              pointerEvents="none" className="no-print"
            />
          )}

          {/* INTERACTIVE RULER / MEASURE DISTANCE OVERLAY */}
          {measurePts.length > 0 && (
            <g pointerEvents="none">
              {measurePts.map((mp, idx) => (
                <circle key={`mp-${idx}`} cx={mp.x} cy={mp.y} r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
              ))}
              {measurePts.length === 2 && (() => {
                const [p1, p2] = measurePts;
                const distFt = Math.hypot(p2.x - p1.x, p2.y - p1.y) / Math.max(1, pxPerFt);
                const wholeFt = Math.floor(distFt);
                const inches = Math.round((distFt - wholeFt) * 12);
                const label = `${wholeFt}'-${inches}" (${distFt.toFixed(1)} ft)`;
                const mx = (p1.x + p2.x) / 2;
                const my = (p1.y + p2.y) / 2;
                return (
                  <g>
                    <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#2563EB" strokeWidth="2" strokeDasharray="5 3" />
                    <rect x={mx - 40} y={my - 10} width="80" height="16" rx="4" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1" />
                    <text x={mx} y={my + 1} textAnchor="middle" fontSize="6.8" fontWeight="900" fill="#FFFFFF">{label}</text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* PAINT-STYLE SHAPES, LINES, ARROWS, FREEHAND & ARCHITECTURAL/VASTU SYMBOLS LAYER */}
          {(layers.shapes || draftShape) && (
            <VastuPaintShapesLayer
              shapes={layers.shapes ? shapesList : []}
              draftShape={draftShape}
              plotX={plotX}
              plotY={plotY}
              plotRectW={plotRectW}
              plotRectH={plotRectH}
              plotW={plotW}
              plotH={plotH}
              pxPerFt={pxPerFt}
              isItemSelected={isItemSelected}
              isMultiSelected={isMultiSelected}
              paintToolActive={Boolean(paintTool)}
              eraserActive={paintTool === 'eraser'}
              compactPrintOnly={compactPrintOnly}
              onShapePointerDown={(e, sh) =>
                handleItemPointerDown(e, 'shape', sh.id, { type: 'shape-move', shapeId: sh.id })
              }
              onShapeEraseClick={(shapeId) => {
                onBeforeCommit?.();
                patchExtras((prev) => ({
                  ...prev,
                  shapes: (prev.shapes || []).filter((s) => s.id !== shapeId),
                }));
                setSelectedItems((prev) => prev.filter((s) => !(s.kind === 'shape' && s.id === shapeId)));
              }}
              onShapeHandlePointerDown={(e, sh, handle) => {
                setSelection({ kind: 'shape', id: sh.id });
                startDrag(e, { type: 'shape-handle', shapeId: sh.id, handle });
              }}
              onShapeRotateClick={(shapeId, deltaDeg) => {
                onBeforeCommit?.();
                const cur = shapesList.find((s) => s.id === shapeId);
                updateShapeById(shapeId, { rot: (((cur?.rot || 0) + deltaDeg) % 360 + 360) % 360 });
              }}
            />
          )}

          {/* CIVIL ENGINEERING TITLE BLOCK (Bottom-Right Corner) */}
          <g transform={`translate(${svgW - 186}, ${svgH - 42})`} pointerEvents="none">
            <rect x="0" y="0" width="174" height="34" rx="2.5" fill="#FFFFFF" fillOpacity="0.95" stroke="#0F2340" strokeWidth="1.2" />
            <line x1="0" y1="12" x2="174" y2="12" stroke="#0F2340" strokeWidth="0.7" />
            <line x1="0" y1="23" x2="174" y2="23" stroke="#CBD5E1" strokeWidth="0.6" />
            <text x="5" y="8.8" fontSize="6.3" fontWeight="900" fill="#0F2340">
              {`SHEET: ${sheetMode === 'civil' ? 'S1 — CIVIL PLAN' : sheetMode === 'electrical' ? 'S2 — ELECTRICAL' : sheetMode === 'plumbing' ? 'S3 — PLUMBING' : 'COMPLETE VASTU CAD'}`}
            </text>
            <text x="5" y="19.5" fontSize="5.8" fontWeight="700" fill="#334155">
              {`OWNER: ${String(clientName || 'CLIENT').slice(0, 14)} • SCALE 1:100 • REV 1.0`}
            </text>
            <text x="5" y="30.2" fontSize="5.4" fontWeight="800" fill="#B45309">
              {`PLOT: ${plan.plotArea} SF • BUILD(w/WALL): ${wallBreakdown.totalOuterAreaSqFt} SF (WALLS ${wallBreakdown.totalWallAreaSqFt} SF)`}
            </text>
          </g>

          {/* Bottom Legend Bar (Wall-Chased MEP: DB -> JB -> SB -> Lights/16A + Cold/Hot/Soil/Waste/IC) */}
          <g transform={`translate(14, ${svgH - 16})`}>
            <rect x="0" y="-9" width="13" height="9" rx="1.5" fill="#EA580C" />
            <text x="6.5" y="-2.2" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#FFFFFF">JB</text>
            <text x="16" y="-1.5" fontSize="6.7" fontWeight="800" fill="#0F172A">DB→JB</text>

            <rect x="46" y="-9" width="13" height="9" rx="1.5" fill="#0F172A" stroke="#F59E0B" strokeWidth="0.9" />
            <text x="52.5" y="-2.2" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#FDE68A">SB</text>
            <text x="62" y="-1.5" fontSize="6.7" fontWeight="800" fill="#0F172A">Switch→Light</text>

            <rect x="115" y="-9" width="15" height="8" rx="1.5" fill="#FEF2F2" stroke="#DC2626" strokeWidth="0.9" />
            <text x="122.5" y="-2.5" textAnchor="middle" fontSize="5" fontWeight="900" fill="#B91C1C">16A</text>
            <text x="133" y="-1.5" fontSize="6.7" fontWeight="700" fill="#B91C1C">4mm²</text>

            <line x1="160" y1="-5" x2="173" y2="-5" stroke="#0284C7" strokeWidth="1.9" strokeDasharray="4 2" />
            <text x="176" y="-1.5" fontSize="6.7" fontWeight="700" fill="#0369A1">Cold (¾")</text>

            <line x1="215" y1="-5" x2="228" y2="-5" stroke="#F97316" strokeWidth="1.8" strokeDasharray="2 2" />
            <text x="231" y="-1.5" fontSize="6.7" fontWeight="700" fill="#C2410C">Hot</text>

            <line x1="250" y1="-5" x2="263" y2="-5" stroke="#BE185D" strokeWidth="1.9" strokeDasharray="3.5 2" />
            <text x="266" y="-1.5" fontSize="6.7" fontWeight="700" fill="#9D174D">Soil (4")</text>

            <line x1="302" y1="-5" x2="315" y2="-5" stroke="#0D9488" strokeWidth="1.8" strokeDasharray="3 2" />
            <text x="318" y="-1.5" fontSize="6.7" fontWeight="700" fill="#0F766E">Waste (2")</text>

            <rect x="360" y="-9" width="13" height="9" rx="1.5" fill="#FDF2F8" stroke="#BE185D" strokeWidth="0.9" />
            <text x="366.5" y="-2.2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#9D174D">IC</text>
            <text x="376" y="-1.5" fontSize="6.7" fontWeight="700" fill="#0F172A">Chamber</text>
          </g>
        </svg>
          </div>
          )}
          {!compactPrintOnly && (
            <div className="no-print mt-1.5 px-2.5 py-1 rounded-lg bg-stone-50 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[9.5px] text-slate-500 dark:text-stone-400">
              <span>
                {isTa
                  ? 'Ctrl+C/X/V: நகல்/வெட்டு/ஒட்டு • வரை தாவல்: கோடுகள், அம்புகள் & குறியீடுகள் • Shift+கிளிக்: பல தேர்வு • R: திருப்பு • Arrows: நகர்த்து • Ctrl+A: அனைத்தும்'
                  : 'Ctrl+C/X/V: Copy/Cut/Paste • Draw Tab: Paint Shapes, Arrows & Symbols • Shift+Click: Multi-Select • R: Rotate • Arrows: Nudge • Ctrl+A: Select All'}
              </span>
              <div className="inline-flex items-center gap-2">
                <button type="button" onClick={selectAllItems}
                  className="text-violet-700 dark:text-violet-300 font-black hover:underline cursor-pointer">
                  {isTa ? 'அனைத்தும் தேர்வு' : 'Select All'}
                </button>
                {hasAnyCustom && onResetRoomLayout && (
                  <button type="button" onClick={() => { onBeforeCommit?.(); setSelectedItems([]); onResetRoomLayout(); }}
                    className="text-indigo-700 dark:text-indigo-300 font-black hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <LayoutGrid className="w-3 h-3" /><span>{isTa ? 'சீரமைப்பு' : 'Auto-Arrange'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: LIVE CONTEXTUAL PROPERTIES INSPECTOR */}
        {!compactPrintOnly && (
          <div className="no-print bg-stone-50/90 dark:bg-stone-900/70 border border-stone-200/90 dark:border-stone-800 rounded-xl p-2.5 flex flex-col gap-2.5 overflow-y-auto text-[11px]">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-1.5">
              <span className="font-black text-slate-800 dark:text-stone-100 uppercase text-[10px] inline-flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {isMultiSelected
                    ? (isTa ? `பல தேர்வு (${selectedItems.length})` : `Multi-Select (${selectedItems.length})`)
                    : selection
                      ? (isTa ? 'பொருள் பண்புகள்' : 'Inspector')
                      : wholePlanMode
                        ? (isTa ? 'முழு வடிவமைப்பு' : 'Whole Design')
                        : (isTa ? 'தள அமைப்பு' : 'Floor Properties')}
                </span>
              </span>
              {(selectedItems.length > 0 || wholePlanMode) && (
                <button type="button" onClick={() => { setSelectedItems([]); setWholePlanMode(false); }} className="text-[10px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer">
                  {isTa ? 'மூடு' : 'Done'}
                </button>
              )}
            </div>

            {/* MULTI-SELECTION INSPECTOR (Shift+Click / Multi-Select Mode / Drag Box) */}
            {isMultiSelected && (
              <div className="space-y-2.5">
                <div className="p-2 rounded-lg bg-violet-50 dark:bg-violet-950/30 border border-violet-300 dark:border-violet-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-violet-900 dark:text-violet-200">
                      {`${selectedItems.length} ${isTa ? 'பொருட்கள் தேர்வு' : 'Items Selected'}`}
                    </span>
                    <button type="button" onClick={selectAllItems} className="text-[9.5px] font-black text-indigo-700 hover:underline cursor-pointer">
                      {isTa ? 'அனைத்தும்' : 'Select All'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1 text-[9px] font-bold text-violet-800 dark:text-violet-300">
                    {selectedRoomIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedRoomIds.length} Rooms</span>}
                    {selectedSiteBoxIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedSiteBoxIds.length} Site</span>}
                    {selectedUtilityIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedUtilityIds.length} Utilities</span>}
                    {selectedColumnIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedColumnIds.length} Pillars</span>}
                    {selectedOpeningIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedOpeningIds.length} Openings</span>}
                    {selectedPropIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedPropIds.length} Props</span>}
                    {selectedShapeIds.length > 0 && <span className="px-1.5 py-0.5 rounded bg-white/80 border border-violet-200">{selectedShapeIds.length} Shapes</span>}
                  </div>
                  <div className="text-[9px] text-violet-700/90 leading-tight">
                    {isTa ? 'தேர்ந்தெடுக்கப்பட்ட எதையும் இழுத்து அனைத்தையும் ஒன்றாக நகர்த்தலாம்.' : 'Drag any selected item or the Group bar to move all together. Shift+Click to add/remove.'}
                  </div>
                </div>

                {/* TRUE ROOM MERGE + STRAIGHT ALIGNMENT TOOLS when 2+ Rooms are selected */}
                {selectedRoomObjs.length >= 2 && (
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => handleMergeRoomIds(selectedRoomIds)}
                      className="w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer shadow-xs"
                    >
                      {isTa
                        ? `⊕ ${selectedRoomObjs.length} அறைகளை 1 அறையாக இணை`
                        : `⊕ Merge ${selectedRoomObjs.length} Rooms into 1 Single Room`}
                    </button>
                    <div className="text-[9px] font-black text-emerald-900 dark:text-emerald-200 pt-1 border-t border-emerald-200">
                      {isTa ? 'நேரான சுவர் சீரமைப்பு (Straight Align)' : 'Straight Wall Alignment'}
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-[8.5px] font-black">
                      <button type="button" onClick={() => handleStraightAlign('align-left', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 cursor-pointer">⇤ West</button>
                      <button type="button" onClick={() => handleStraightAlign('align-top', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 cursor-pointer">⇡ North</button>
                      <button type="button" onClick={() => handleStraightAlign('align-right', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 cursor-pointer">East ⇥</button>
                      <button type="button" onClick={() => handleStraightAlign('align-bottom', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-900 cursor-pointer">⇣ South</button>
                      <button type="button" onClick={() => handleStraightAlign('match-width', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900 cursor-pointer">Same W</button>
                      <button type="button" onClick={() => handleStraightAlign('match-height', selectedRoomIds)} className="py-1 rounded bg-white hover:bg-indigo-100 border border-indigo-300 text-indigo-900 cursor-pointer">Same H</button>
                    </div>
                  </div>
                )}

                {/* Combined / Merged Wall Prompt when 2 Rooms are selected */}
                {selectedRoomObjs.length === 2 && (() => {
                  const [rA, rB] = selectedRoomObjs;
                  const pairKey = getSharedWallPairKey(rA.id, rB.id);
                  const detected = sharedWallPairs.find((p) => p.pairKey === pairKey) || {
                    pairKey,
                    roomA: rA,
                    roomB: rB,
                    sideOnA: 'east',
                    sideOnB: 'west',
                    sharedLengthFt: Math.min(rA.wFt, rA.hFt, rB.wFt, rB.hFt),
                    thicknessIn: wallSpecs?.sharedWalls?.[pairKey] ?? Number(wallSpecs?.defaultInnerIn ?? 4.5),
                  };
                  return (
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 space-y-1.5">
                      <div className="text-[9.5px] font-black text-amber-950 dark:text-amber-200">
                        {isTa
                          ? `இணைந்த சுவர் தடிமன் (${rA.ta} ↔ ${rB.ta})`
                          : `Combined / Merged Wall (${rA.en} ↔ ${rB.en})`}
                      </div>
                      <div className="text-[9px] text-amber-800 dark:text-amber-300">
                        {isTa ? 'இரு அறைகளுக்கு இடையேயான பொது சுவர் 9" அல்லது 4.5"?' : 'Choose combined wall thickness between both rooms:'}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          { val: 9, lbl: '9" Wall' },
                          { val: 4.5, lbl: '4.5" Wall' },
                          { val: 0, lbl: '0" Open' },
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => applySharedWallThickness(detected, opt.val)}
                            className={`py-1 rounded-md text-[9.5px] font-black border cursor-pointer ${
                              Number(detected.thicknessIn) === opt.val
                                ? 'bg-amber-600 border-amber-600 text-white'
                                : 'bg-white dark:bg-stone-900 border-amber-300 text-amber-900 dark:text-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            {opt.lbl}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Move Group 4-Way Nudge */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-[9.5px] font-black text-slate-600">{isTa ? 'ஒன்றாக நகர்த்து (0.5 ft)' : 'Move Group Together (0.5 ft)'}</div>
                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelectedItems(-0.5, 0)} title="West 0.5'" className="py-1 rounded-md bg-stone-100 hover:bg-violet-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowLeft className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0, -0.5)} title="North 0.5'" className="py-1 rounded-md bg-stone-100 hover:bg-violet-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0, 0.5)} title="South 0.5'" className="py-1 rounded-md bg-stone-100 hover:bg-violet-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0.5, 0)} title="East 0.5'" className="py-1 rounded-md bg-stone-100 hover:bg-violet-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowRight className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {/* Rotate & Flip Group Together */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-[9.5px] font-black text-slate-600">{isTa ? 'குழுவை திருப்பு / பிரதிபலி' : 'Rotate & Flip Group'}</div>
                  <div className="grid grid-cols-5 gap-1 text-[9.5px] font-black">
                    <button type="button" onClick={() => applyGroupTransform('ccw')} title="Rotate Group -90°" className="py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↺90</button>
                    <button type="button" onClick={() => applyGroupTransform('cw')} title="Rotate Group +90° (R)" className="py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↻90</button>
                    <button type="button" onClick={() => applyGroupTransform('180')} title="Rotate Group 180°" className="py-1 rounded-md bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">180°</button>
                    <button type="button" onClick={() => applyGroupTransform('flipH')} title="Flip Horizontal" className="py-1 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipHorizontal2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => applyGroupTransform('flipV')} title="Flip Vertical" className="py-1 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipVertical2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>

                {/* Group Dimensions Adjust + Align (when rooms are in selection) */}
                {selectedRoomObjs.length > 0 && multiGroupBounds && (
                  <>
                    <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px]">
                        <span className="font-black text-slate-600">{isTa ? 'குழு அளவு மாற்றம்' : 'Adjust Group Dimensions'}</span>
                        <span className="font-black text-violet-700">{`${formatFtDim(multiGroupBounds.w)} × ${formatFtDim(multiGroupBounds.h)}`}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[9.5px] font-bold">
                        <div className="flex items-center justify-between rounded-lg border border-stone-300 px-1 py-0.5">
                          <span className="text-slate-500">W</span>
                          <button type="button" onClick={() => adjustSelectedRoomsDimensions(-0.5, 0)} className="px-1.5 hover:bg-stone-100 rounded font-black cursor-pointer">−</button>
                          <button type="button" onClick={() => adjustSelectedRoomsDimensions(0.5, 0)} className="px-1.5 hover:bg-stone-100 rounded font-black cursor-pointer">+</button>
                        </div>
                        <div className="flex items-center justify-between rounded-lg border border-stone-300 px-1 py-0.5">
                          <span className="text-slate-500">H</span>
                          <button type="button" onClick={() => adjustSelectedRoomsDimensions(0, -0.5)} className="px-1.5 hover:bg-stone-100 rounded font-black cursor-pointer">−</button>
                          <button type="button" onClick={() => adjustSelectedRoomsDimensions(0, 0.5)} className="px-1.5 hover:bg-stone-100 rounded font-black cursor-pointer">+</button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[9px] font-black">
                        <button type="button" onClick={() => applyGroupTransform('scale', { scaleX: 0.9, scaleY: 0.9 })} className="py-1 rounded bg-stone-100 hover:bg-stone-200 border border-stone-300 cursor-pointer">Scale −10%</button>
                        <button type="button" onClick={() => applyGroupTransform('scale', { scaleX: 1.1, scaleY: 1.1 })} className="py-1 rounded bg-stone-100 hover:bg-stone-200 border border-stone-300 cursor-pointer">Scale +10%</button>
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1">
                      <div className="text-[9.5px] font-black text-slate-600">{isTa ? 'வரிசைப்படுத்து (Align)' : 'Align Selected Rooms'}</div>
                      <div className="grid grid-cols-3 gap-1 text-[9px] font-bold">
                        {[
                          { a: 'align-left', lbl: 'Left' },
                          { a: 'align-centerX', lbl: 'Center' },
                          { a: 'align-right', lbl: 'Right' },
                          { a: 'align-top', lbl: 'Top' },
                          { a: 'align-centerY', lbl: 'Middle' },
                          { a: 'align-bottom', lbl: 'Bottom' },
                        ].map((al) => (
                          <button key={al.a} type="button" onClick={() => applyGroupTransform(al.a)}
                            className="py-1 rounded bg-stone-50 hover:bg-violet-50 border border-stone-200 hover:border-violet-300 text-slate-700 cursor-pointer">
                            {al.lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'குழு வண்ணம் (அனைத்து நிறங்கள்)' : 'Batch Fill Color (All Colors)'}</label>
                      <div className="grid grid-cols-6 gap-1">
                        {ROOM_COLOR_SWATCHES.map((sw) => (
                          <button key={sw.name} type="button" title={sw.name}
                            onClick={() => {
                              onBeforeCommit?.();
                              const patch = {};
                              selectedRoomIds.forEach((rid) => { patch[rid] = { color: sw.color, border: sw.border }; });
                              onUpdateRooms?.(patch);
                            }}
                            style={{ backgroundColor: sw.color, borderColor: sw.border }}
                            className="h-5 rounded-md border-2 cursor-pointer transition hover:scale-110" />
                        ))}
                      </div>
                      <label className="mt-1.5 flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-300 dark:border-stone-700 cursor-pointer hover:border-indigo-400">
                        <span className="text-[9.5px] font-bold text-slate-700 dark:text-stone-200">{isTa ? 'விருப்ப நிறம் (Custom)' : 'Custom Any Color'}</span>
                        <input
                          type="color"
                          defaultValue="#FEF3C7"
                          onChange={(e) => {
                            const c = e.target.value;
                            const b = darkenHexColor(c);
                            const patch = {};
                            selectedRoomIds.forEach((rid) => { patch[rid] = { color: c, border: b }; });
                            onUpdateRooms?.(patch);
                          }}
                          className="w-7 h-5 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-3 gap-1">
                  <button type="button" onClick={copySelectedItems}
                    className="py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Copy'}</span>
                  </button>
                  <button type="button" onClick={cutSelectedItems}
                    className="py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Scissors className="w-3 h-3" /><span>{isTa ? 'வெட்டு' : 'Cut'}</span>
                  </button>
                  <button type="button" disabled={!clipboard?.totalCount} onClick={pasteClipboardItems}
                    className={`py-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-0.5 ${clipboard?.totalCount ? 'bg-sky-600 hover:bg-sky-700 border-sky-700 text-white cursor-pointer' : 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'}`}>
                    <ClipboardPaste className="w-3 h-3" /><span>{isTa ? 'ஒட்டு' : 'Paste'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={duplicateSelectedItems}
                    className="py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /><span>{isTa ? 'நகலெடு' : 'Duplicate'}</span>
                  </button>
                  <button type="button" onClick={deleteSelected}
                    className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /><span>{isTa ? `நீக்கு (${selectedItems.length})` : `Delete (${selectedItems.length})`}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Selected ROOM Inspector */}
            {!isMultiSelected && selectedRoomObj && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'அறை பெயர்' : 'Room Name'}</label>
                  <input type="text" value={isTa ? selectedRoomObj.ta : selectedRoomObj.en}
                    onChange={(e) => { const v = e.target.value; onUpdateRooms?.({ [selectedRoomObj.id]: isTa ? { ta: v } : { en: v } }); }}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-bold text-slate-900 dark:text-stone-100" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'நீளம் (ft)' : 'Width (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.max(2.5, roundHalf((Number(selectedRoomObj.wFt) || 6) - 0.5)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, v, selectedRoomObj.hFt); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, length: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: v, customH: selectedRoomObj.hFt, area: Math.round(v * selectedRoomObj.hFt) } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="2.5" max="60" step="0.5" value={selectedRoomObj.wFt}
                        onChange={(e) => { const v = Math.max(2.5, roundHalf(Number(e.target.value) || 3)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, v, selectedRoomObj.hFt); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, length: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: v, customH: selectedRoomObj.hFt, area: Math.round(v * selectedRoomObj.hFt) } }); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.min(buildW - selectedRoomObj.xFt, roundHalf((Number(selectedRoomObj.wFt) || 6) + 0.5)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, v, selectedRoomObj.hFt); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, length: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: v, customH: selectedRoomObj.hFt, area: Math.round(v * selectedRoomObj.hFt) } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'அகலம் (ft)' : 'Depth (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.max(2.5, roundHalf((Number(selectedRoomObj.hFt) || 5) - 0.5)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, selectedRoomObj.wFt, v); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, breadth: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: selectedRoomObj.wFt, customH: v, area: Math.round(selectedRoomObj.wFt * v) } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="2.5" max="60" step="0.5" value={selectedRoomObj.hFt}
                        onChange={(e) => { const v = Math.max(2.5, roundHalf(Number(e.target.value) || 3)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, selectedRoomObj.wFt, v); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, breadth: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: selectedRoomObj.wFt, customH: v, area: Math.round(selectedRoomObj.wFt * v) } }); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.min(buildH - selectedRoomObj.yFt, roundHalf((Number(selectedRoomObj.hFt) || 5) + 0.5)); const np = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, selectedRoomObj.wFt, v); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: np, breadth: v, customX: selectedRoomObj.xFt, customY: selectedRoomObj.yFt, customW: selectedRoomObj.wFt, customH: v, area: Math.round(selectedRoomObj.wFt * v) } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                </div>
                {/* Position (X/Y) + 4-Way Nudge + Rotate/Flip Single Room */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-[9px] font-bold text-slate-500">
                      <span>Pos X (ft)</span>
                      <input type="number" min="0" max={Math.max(0, buildW - selectedRoomObj.wFt)} step="0.5" value={selectedRoomObj.xFt}
                        onChange={(e) => {
                          const nx = Math.max(0, Math.min(buildW - selectedRoomObj.wFt, roundHalf(Number(e.target.value) || 0)));
                          nudgeSelectedItems(nx - selectedRoomObj.xFt, 0);
                        }}
                        className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-stone-300 text-xs font-black text-center text-slate-900" />
                    </label>
                    <label className="text-[9px] font-bold text-slate-500">
                      <span>Pos Y (ft)</span>
                      <input type="number" min="0" max={Math.max(0, buildH - selectedRoomObj.hFt)} step="0.5" value={selectedRoomObj.yFt}
                        onChange={(e) => {
                          const ny = Math.max(0, Math.min(buildH - selectedRoomObj.hFt, roundHalf(Number(e.target.value) || 0)));
                          nudgeSelectedItems(0, ny - selectedRoomObj.yFt);
                        }}
                        className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-stone-300 text-xs font-black text-center text-slate-900" />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelectedItems(-0.5, 0)} title="Move West 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0, -0.5)} title="Move North 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0, 0.5)} title="Move South 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSelectedItems(0.5, 0)} title="Move East 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[9.5px] font-black">
                    <button type="button" onClick={() => rotateOrFlipSingleRoom(selectedRoomObj.id, 'ccw')} title="Rotate Room -90°" className="py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↺90</button>
                    <button type="button" onClick={() => rotateOrFlipSingleRoom(selectedRoomObj.id, 'cw')} title="Rotate Room +90° (R)" className="py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↻90</button>
                    <button type="button" onClick={() => rotateOrFlipSingleRoom(selectedRoomObj.id, 'flipH')} title="Flip Room Horizontal" className="py-1 rounded bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipHorizontal2 className="w-3 h-3" /></button>
                    <button type="button" onClick={() => rotateOrFlipSingleRoom(selectedRoomObj.id, 'flipV')} title="Flip Room Vertical" className="py-1 rounded bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipVertical2 className="w-3 h-3" /></button>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1 text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600">{isTa ? 'மண்டலம்:' : 'Zone:'} <strong className="text-indigo-700">{selectedRoomObj.liveZone}</strong></span>
                    <span className={`font-black ${selectedRoomObj.manaiyadiGood ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {selectedRoomObj.manaiyadiGood ? 'Manaiyadi ✓' : 'Manaiyadi !'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-stone-300">
                    <span>{isTa ? 'துல்லிய பரப்பு:' : 'Exact Area:'}</span>
                    <strong className="text-slate-900 dark:text-stone-100">{selectedRoomObj.area} sq.ft ({selectedRoomObj.isPolyShape ? (isTa ? 'பல்கோணம்' : 'Custom Shape') : (isTa ? 'செவ்வகம்' : 'Rect')})</strong>
                  </div>
                </div>
                {/* Shape Sculpting: Carve L-Shape Corner Notch, Split Any Wall, or Reset to Rectangle */}
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-black text-amber-900 dark:text-amber-200">{isTa ? 'அறை வடிவம் (L / பல்கோணம்)' : 'Room Shape (L-Notch / Split Wall)'}</span>
                    {selectedRoomObj.isPolyShape && (
                      <button type="button" onClick={() => { onBeforeCommit?.(); const rp = rectToPoly(selectedRoomObj.xFt, selectedRoomObj.yFt, selectedRoomObj.wFt, selectedRoomObj.hFt); onUpdateRooms?.({ ...buildAllFreezeMap(selectedRoomObj.id), [selectedRoomObj.id]: { poly: rp, area: Math.round(selectedRoomObj.wFt * selectedRoomObj.hFt) } }); }}
                        className="text-[9px] font-black text-indigo-700 hover:underline cursor-pointer">
                        {isTa ? 'செவ்வகமாக்கு' : 'Reset Rect'}
                      </button>
                    )}
                  </div>
                  {/* Direct Drag-to-Sculpt (+ Extend / - Cut) for L-Shape, T-Shape, U-Shape & Any Custom Shape! */}
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setShapeSculptTool((t) => (t === 'add' ? null : 'add'))}
                      className={`py-1.5 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition ${shapeSculptTool === 'add' ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs' : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'}`}
                      title="Drag any rectangle into empty space to extend this room into an L, T, U, or any shape!"
                    >
                      <Plus className="w-3 h-3" /><span>{isTa ? '+ விரிவாக்கு (L/T)' : '+ Extend (L/T)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShapeSculptTool((t) => (t === 'subtract' ? null : 'subtract'))}
                      className={`py-1.5 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition ${shapeSculptTool === 'subtract' ? 'bg-rose-600 border-rose-700 text-white shadow-xs' : 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-800'}`}
                      title="Drag any rectangle over this room to cut out a notch, U-shape, or alcove!"
                    >
                      <Scissors className="w-3 h-3" /><span>{isTa ? '− வெட்டு (U)' : '− Cut (U/Notch)'}</span>
                    </button>
                  </div>
                  {shapeSculptTool && (
                    <div className={`px-2 py-1 rounded text-[9px] font-bold ${shapeSculptTool === 'add' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
                      {shapeSculptTool === 'add'
                        ? (isTa ? 'வரைபடத்தில் காலி இடத்தில் இழுத்து அறையுடன் இணைக்கவும் (Esc: நிறுத்து).' : 'Drag a box over empty space to attach it to this room! (Esc to stop)')
                        : (isTa ? 'அறையின் மேல் இழுத்து அந்த பகுதியை வெட்டவும் (Esc: நிறுத்து).' : 'Drag a box over this room to cut out that section! (Esc to stop)')}
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-1">
                    {['NW', 'NE', 'SW', 'SE'].map((corner) => (
                      <button key={corner} type="button"
                        onClick={() => {
                          onBeforeCommit?.();
                          const notched = createCornerNotchPolygon(selectedRoomObj.poly, corner);
                          const nb = getPolyBounds(notched);
                          onUpdateRooms?.({
                            ...buildAllFreezeMap(selectedRoomObj.id),
                            [selectedRoomObj.id]: { poly: notched, customX: nb.x, customY: nb.y, customW: nb.w, customH: nb.h, length: nb.w, breadth: nb.h, area: Math.round(getPolyArea(notched)) },
                          });
                        }}
                        className="py-1 rounded-md bg-white dark:bg-stone-900 hover:bg-amber-100 border border-amber-300 text-[9.5px] font-black text-amber-900 dark:text-amber-200 cursor-pointer"
                        title={`Cut L-notch at ${corner} corner — then drag any edge freely!`}
                      >
                        {`⌜ ${corner}`}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const longest = [...(selectedRoomObj.edges || [])].sort((a, b) => b.len - a.len)[0];
                        if (!longest) return;
                        const splitPoly = splitRoomEdgePolygon(selectedRoomObj.poly, longest.idx, buildW, buildH);
                        if (!splitPoly) return;
                        onBeforeCommit?.();
                        const nb = getPolyBounds(splitPoly);
                        onUpdateRooms?.({
                          ...buildAllFreezeMap(selectedRoomObj.id),
                          [selectedRoomObj.id]: { poly: splitPoly, customX: nb.x, customY: nb.y, customW: nb.w, customH: nb.h, length: nb.w, breadth: nb.h, area: Math.round(getPolyArea(splitPoly)) },
                        });
                      }}
                      className="py-1 rounded-md bg-white dark:bg-stone-900 hover:bg-indigo-50 border border-indigo-300 text-[9.5px] font-black text-indigo-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="Split the longest wall into 2 independent draggable wall segments"
                    >
                      <Scissors className="w-3 h-3" /><span>{isTa ? 'சுவர் பிரி' : 'Split Wall'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLockRoom(selectedRoomObj.id)}
                      className={`py-1 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${isRoomLocked(selectedRoomObj.id) ? 'bg-slate-900 border-slate-900 text-amber-300' : 'bg-white dark:bg-stone-900 hover:bg-stone-100 border-stone-300 text-slate-700'}`}
                      title="Lock room so adjacent room drags can never move, carve, or stretch it"
                    >
                      {isRoomLocked(selectedRoomObj.id) ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      <span>{isRoomLocked(selectedRoomObj.id) ? (isTa ? 'பூட்டப்பட்டது' : 'Locked') : (isTa ? 'பூட்டு' : 'Lock Room')}</span>
                    </button>
                  </div>
                  <div className="text-[9px] text-amber-800/80 dark:text-amber-300/80 leading-tight">
                    {isTa ? 'எந்த சுவர் கோட்டையும் இழுத்து அளவு மாற்றலாம்; அண்டை அறை (பூஜை) இழுபடாமல் தடுக்க "பூட்டு" அல்லது "தனி (Free)" பயன்படுத்தவும்.' : 'Shrinking a room never pulls Puja/neighbors. Use "Free" mode for 100% independent walls or "Lock Room" to protect any finalized room.'}
                  </div>
                </div>

                {/* 4-Side Room Wall Thickness (N / S / E / W) + Inner Carpet Area + Shared/Merged Wall Prompt */}
                {(() => {
                  const carpet = getRoomClearCarpetDims(selectedRoomObj, buildW, buildH, wallSpecs);
                  const roomShared = sharedWallPairs.filter((p) => p.roomA.id === selectedRoomObj.id || p.roomB.id === selectedRoomObj.id);
                  return (
                    <div className="p-2 rounded-lg bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9.5px] font-black text-slate-800 dark:text-stone-100">
                          {isTa ? '4 பக்க சுவர் தடிமன் (N/S/E/W)' : '4-Side Room Walls (N/S/E/W)'}
                        </span>
                        <span className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                          {isTa
                            ? `உள்: ${formatFeetInches(carpet.innerW)}×${formatFeetInches(carpet.innerH)}`
                            : `Inner: ${formatFeetInches(carpet.innerW)}×${formatFeetInches(carpet.innerH)} (${carpet.carpetSqFt}sf)`}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[
                          { key: 'north', lbl: 'N' },
                          { key: 'south', lbl: 'S' },
                          { key: 'east',  lbl: 'E' },
                          { key: 'west',  lbl: 'W' },
                        ].map((sd) => (
                          <div key={sd.key}>
                            <label className="block text-[8.5px] font-bold text-slate-500 text-center">
                              {sd.lbl}{carpet.walls.isOuter[sd.key] ? ' (Out)' : ''}
                            </label>
                            <select
                              value={carpet.walls[sd.key]}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                onBeforeCommit?.();
                                onUpdateRooms?.({
                                  [selectedRoomObj.id]: {
                                    walls: {
                                      north: carpet.walls.north,
                                      south: carpet.walls.south,
                                      east: carpet.walls.east,
                                      west: carpet.walls.west,
                                      [sd.key]: val,
                                    },
                                  },
                                });
                              }}
                              className="w-full px-0.5 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[9.5px] font-bold"
                            >
                              <option value={9}>9&quot;</option>
                              <option value={6}>6&quot;</option>
                              <option value={4.5}>4.5&quot;</option>
                              <option value={11.5}>11.5&quot;</option>
                              <option value={0}>0&quot;</option>
                            </select>
                          </div>
                        ))}
                      </div>

                      {/* Shared / Merged Room Wall Prompt (9" or 4.5" or 0" Open) */}
                      {roomShared.length > 0 && (
                        <div className="pt-1.5 border-t border-slate-200 dark:border-stone-700 space-y-1.5">
                          <div className="text-[9px] font-black text-amber-800 dark:text-amber-300">
                            {isTa ? 'இணைந்த அறை சுவர் (9" / 4.5" தேர்வு):' : 'Merged / Shared Wall (Choose 9" or 4.5"):'}
                          </div>
                          {roomShared.map((pair) => {
                            const other = pair.roomA.id === selectedRoomObj.id ? pair.roomB : pair.roomA;
                            return (
                              <div key={pair.pairKey} className="p-1.5 rounded-md bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1">
                                <div className="flex items-center justify-between text-[9px] font-bold text-slate-700 dark:text-stone-200">
                                  <span className="truncate">↔ {isTa ? other.ta : other.en}</span>
                                  <span className="text-amber-800 dark:text-amber-300 shrink-0">{pair.sharedLengthFt}&apos;</span>
                                </div>
                                <div className="grid grid-cols-3 gap-1">
                                  {[
                                    { val: 9, lbl: '9"' },
                                    { val: 4.5, lbl: '4.5"' },
                                  ].map((opt) => (
                                    <button
                                      key={opt.val}
                                      type="button"
                                      onClick={() => applySharedWallThickness(pair, opt.val)}
                                      className={`py-0.5 rounded text-[9px] font-black border cursor-pointer ${
                                        Number(pair.thicknessIn) === opt.val
                                          ? 'bg-amber-600 border-amber-600 text-white'
                                          : 'bg-white dark:bg-stone-900 border-amber-300 text-amber-900 dark:text-amber-200 hover:bg-amber-100'
                                      }`}
                                    >
                                      {opt.lbl}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() => handleMergeRoomIds([selectedRoomObj.id, other.id])}
                                    className="py-0.5 rounded text-[8.5px] font-black border bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white cursor-pointer"
                                    title="Merge both rooms into 1 unified room"
                                  >
                                    {isTa ? '1 அறை' : 'Merge 1'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'அறை வண்ணம் (அனைத்து நிறங்கள்)' : 'Room Fill Color (All Colors)'}</label>
                  <div className="grid grid-cols-6 gap-1">
                    {ROOM_COLOR_SWATCHES.map((sw) => (
                      <button key={sw.name} type="button" title={sw.name}
                        onClick={() => onUpdateRooms?.({ [selectedRoomObj.id]: { color: sw.color, border: sw.border } })}
                        style={{ backgroundColor: sw.color, borderColor: sw.border }}
                        className={`h-5 rounded-md border-2 cursor-pointer transition hover:scale-110 ${selectedRoomObj.color === sw.color ? 'ring-2 ring-indigo-500' : ''}`} />
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-300 dark:border-stone-700 cursor-pointer hover:border-indigo-400">
                      <span className="text-[9px] font-bold text-slate-700 dark:text-stone-200">{isTa ? 'நிரப்பு நிறம்' : 'Custom Fill'}</span>
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(selectedRoomObj.color || '') ? selectedRoomObj.color : '#FEF3C7'}
                        onChange={(e) => {
                          const c = e.target.value;
                          onUpdateRooms?.({ [selectedRoomObj.id]: { color: c, border: darkenHexColor(c) } });
                        }}
                        className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-300 dark:border-stone-700 cursor-pointer hover:border-indigo-400">
                      <span className="text-[9px] font-bold text-slate-700 dark:text-stone-200">{isTa ? 'விளிம்பு நிறம்' : 'Border'}</span>
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(selectedRoomObj.border || '') ? selectedRoomObj.border : '#D97706'}
                        onChange={(e) => {
                          onUpdateRooms?.({ [selectedRoomObj.id]: { border: e.target.value } });
                        }}
                        className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" onClick={copySelectedItems}
                    className="py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Copy'}</span>
                  </button>
                  <button type="button" onClick={cutSelectedItems}
                    className="py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Scissors className="w-3 h-3" /><span>{isTa ? 'வெட்டு' : 'Cut'}</span>
                  </button>
                  <button type="button" disabled={!clipboard?.totalCount} onClick={pasteClipboardItems}
                    className={`py-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-0.5 ${clipboard?.totalCount ? 'bg-sky-600 hover:bg-sky-700 border-sky-700 text-white cursor-pointer' : 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'}`}>
                    <ClipboardPaste className="w-3 h-3" /><span>{isTa ? 'ஒட்டு' : 'Paste'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {onDuplicateRoom && (
                    <button type="button" onClick={() => { const nid = onDuplicateRoom(selectedRoomObj.id); if (nid) setSelection({ kind: 'room', id: nid }); }}
                      className="py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Copy className="w-3.5 h-3.5" /><span>{isTa ? 'நகலெடு' : 'Duplicate'}</span>
                    </button>
                  )}
                  {onDeleteRoom && (
                    <button type="button" onClick={deleteSelected}
                      className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /><span>{isTa ? 'நீக்கு' : 'Delete'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Selected RCC PILLAR / COLUMN Inspector */}
            {selectedColumnObj && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'தூண் பெயர் (Pillar ID)' : 'RCC Pillar Label'}</label>
                  <input type="text" value={selectedColumnObj.label || 'C1'}
                    onChange={(e) => {
                      const v = e.target.value;
                      patchExtras((prev) => ({
                        ...prev,
                        columns: activeColumns.map((c) => (c.id === selectedColumnObj.id ? { ...c, label: v } : c)),
                      }));
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-bold" />
                </div>
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'தூண் அளவு' : 'Column Section Size'}</label>
                  <div className="grid grid-cols-2 gap-1">
                    {['9"×9"', '9"×12"', '12"×12"', '12"×15"'].map((sz) => (
                      <button key={sz} type="button"
                        onClick={() => {
                          onBeforeCommit?.();
                          patchExtras((prev) => ({
                            ...prev,
                            columns: activeColumns.map((c) => (c.id === selectedColumnObj.id ? { ...c, size: sz } : c)),
                          }));
                        }}
                        className={`py-1 rounded-lg border text-[10px] font-black cursor-pointer ${(selectedColumnObj.size || '9"×9"') === sz ? 'bg-slate-900 border-slate-900 text-amber-300' : 'bg-white border-stone-300 text-slate-700 hover:bg-stone-100'}`}>
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">X (ft)</label>
                    <input type="number" min="0" max={buildW} step="0.5"
                      value={roundHalf(((selectedColumnObj.xPct ?? 0) / 100) * buildW)}
                      onChange={(e) => {
                        const xFt = Math.max(0, Math.min(buildW, Number(e.target.value) || 0));
                        const xPct = Number(((xFt / Math.max(1, buildW)) * 100).toFixed(2));
                        patchExtras((prev) => ({ ...prev, columns: activeColumns.map((c) => (c.id === selectedColumnObj.id ? { ...c, xPct } : c)) }));
                      }}
                      className="w-full px-2 py-1 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-black text-center" />
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">Y (ft)</label>
                    <input type="number" min="0" max={buildH} step="0.5"
                      value={roundHalf(((selectedColumnObj.yPct ?? 0) / 100) * buildH)}
                      onChange={(e) => {
                        const yFt = Math.max(0, Math.min(buildH, Number(e.target.value) || 0));
                        const yPct = Number(((yFt / Math.max(1, buildH)) * 100).toFixed(2));
                        patchExtras((prev) => ({ ...prev, columns: activeColumns.map((c) => (c.id === selectedColumnObj.id ? { ...c, yPct } : c)) }));
                      }}
                      className="w-full px-2 py-1 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-black text-center" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button type="button" onClick={addColumn}
                    className="py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /><span>{isTa ? 'புதிய தூண்' : '+ Pillar'}</span>
                  </button>
                  <button type="button" onClick={() => deleteColumnById(selectedColumnObj.id)}
                    className="py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /><span>{isTa ? 'நீக்கு' : 'Remove'}</span>
                  </button>
                </div>
                <p className="text-[9.5px] text-slate-500 leading-snug">
                  {isTa ? 'தூணை வரைபடத்தில் எங்கும் இழுத்து நகர்த்தலாம்; தேவையற்ற தூணை நீக்க "×" அல்லது Delete அழுத்தவும்.' : 'Drag pillar anywhere on canvas (snaps to walls) or press Del / click × to remove unwanted pillars.'}
                </p>
              </div>
            )}

            {/* Selected SITE BOX (Portico / Parking / Stairs) — FULL CAD INSPECTOR (L/T/U Shape, Rotate, Flip, Exact Size, Lock!) */}
            {selectedSiteBoxObj && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'பெயர்' : 'Label'}</label>
                  <input type="text" value={selectedSiteBoxObj.label}
                    onChange={(e) => {
                      const v = e.target.value;
                      patchExtras((prev) => ({
                        ...prev,
                        siteBoxes: { ...(prev.siteBoxes || {}), [selectedSiteBoxObj.key]: { ...(prev.siteBoxes?.[selectedSiteBoxObj.key] || {}), label: v } },
                      }));
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-bold" />
                </div>

                {/* Exact Width & Depth Steppers */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'நீளம் (ft)' : 'Width (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.max(2.5, roundHalf(selectedSiteBoxObj.wFt - 0.5)); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, v, selectedSiteBoxObj.hFt)); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="2.5" max={plotW} step="0.5" value={selectedSiteBoxObj.wFt}
                        onChange={(e) => { const v = Math.max(2.5, Math.min(plotW - selectedSiteBoxObj.xFt, roundHalf(Number(e.target.value) || 3))); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, v, selectedSiteBoxObj.hFt)); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.min(plotW - selectedSiteBoxObj.xFt, roundHalf(selectedSiteBoxObj.wFt + 0.5)); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, v, selectedSiteBoxObj.hFt)); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'அகலம் (ft)' : 'Depth (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.max(2.5, roundHalf(selectedSiteBoxObj.hFt - 0.5)); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, selectedSiteBoxObj.wFt, v)); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="2.5" max={plotH} step="0.5" value={selectedSiteBoxObj.hFt}
                        onChange={(e) => { const v = Math.max(2.5, Math.min(plotH - selectedSiteBoxObj.yFt, roundHalf(Number(e.target.value) || 3))); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, selectedSiteBoxObj.wFt, v)); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { onBeforeCommit?.(); const v = Math.min(plotH - selectedSiteBoxObj.yFt, roundHalf(selectedSiteBoxObj.hFt + 0.5)); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, selectedSiteBoxObj.wFt, v)); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                </div>

                {/* Position X/Y + 4-Way Nudge + Rotate/Flip */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-[9px] font-bold text-slate-500">
                      <span>Pos X (ft)</span>
                      <input type="number" min="0" max={Math.max(0, plotW - selectedSiteBoxObj.wFt)} step="0.5" value={selectedSiteBoxObj.xFt}
                        onChange={(e) => { const nx = Math.max(0, Math.min(plotW - selectedSiteBoxObj.wFt, roundHalf(Number(e.target.value) || 0))); nudgeSiteBox(selectedSiteBoxObj.key, nx - selectedSiteBoxObj.xFt, 0); }}
                        className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-stone-300 text-xs font-black text-center text-slate-900" />
                    </label>
                    <label className="text-[9px] font-bold text-slate-500">
                      <span>Pos Y (ft)</span>
                      <input type="number" min="0" max={Math.max(0, plotH - selectedSiteBoxObj.hFt)} step="0.5" value={selectedSiteBoxObj.yFt}
                        onChange={(e) => { const ny = Math.max(0, Math.min(plotH - selectedSiteBoxObj.hFt, roundHalf(Number(e.target.value) || 0))); nudgeSiteBox(selectedSiteBoxObj.key, 0, ny - selectedSiteBoxObj.yFt); }}
                        className="mt-0.5 w-full px-1.5 py-0.5 rounded border border-stone-300 text-xs font-black text-center text-slate-900" />
                    </label>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSiteBox(selectedSiteBoxObj.key, -0.5, 0)} title="West 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSiteBox(selectedSiteBoxObj.key, 0, -0.5)} title="North 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSiteBox(selectedSiteBoxObj.key, 0, 0.5)} title="South 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => nudgeSiteBox(selectedSiteBoxObj.key, 0.5, 0)} title="East 0.5'" className="py-1 rounded bg-stone-100 hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[9.5px] font-black">
                    <button type="button" onClick={() => transformSiteBox(selectedSiteBoxObj.key, 'ccw')} title="Rotate -90°" className="py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↺90</button>
                    <button type="button" onClick={() => transformSiteBox(selectedSiteBoxObj.key, 'cw')} title="Rotate +90° (R)" className="py-1 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 cursor-pointer">↻90</button>
                    <button type="button" onClick={() => transformSiteBox(selectedSiteBoxObj.key, 'flipH')} title="Flip Horizontal" className="py-1 rounded bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipHorizontal2 className="w-3 h-3" /></button>
                    <button type="button" onClick={() => transformSiteBox(selectedSiteBoxObj.key, 'flipV')} title="Flip Vertical" className="py-1 rounded bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center cursor-pointer"><FlipVertical2 className="w-3 h-3" /></button>
                  </div>
                </div>

                {/* Live Direction & Exact Area */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-between text-[10px]">
                  <span className="font-bold text-slate-600">{isTa ? 'திசை:' : 'Side:'} <strong className="text-indigo-700">{selectedSiteBoxObj.dir}</strong></span>
                  <strong className="text-slate-900 dark:text-stone-100">{selectedSiteBoxObj.area} sq.ft ({selectedSiteBoxObj.isPolyShape ? 'Custom' : 'Rect'})</strong>
                </div>

                {/* Shape Sculpting: +Extend (L/T), -Cut (U/Notch), Corner Notches, Split Wall & Lock */}
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-black text-amber-900 dark:text-amber-200">{isTa ? 'வடிவம் (L / T / U)' : 'Shape (L / T / U / Custom)'}</span>
                    {selectedSiteBoxObj.isPolyShape && (
                      <button type="button" onClick={() => { onBeforeCommit?.(); commitSiteBoxPoly(selectedSiteBoxObj.key, rectToPoly(selectedSiteBoxObj.xFt, selectedSiteBoxObj.yFt, selectedSiteBoxObj.wFt, selectedSiteBoxObj.hFt)); }}
                        className="text-[9px] font-black text-indigo-700 hover:underline cursor-pointer">
                        {isTa ? 'செவ்வகமாக்கு' : 'Reset Rect'}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setShapeSculptTool((t) => (t === 'add' ? null : 'add'))}
                      className={`py-1.5 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition ${shapeSculptTool === 'add' ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs' : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-900'}`}
                      title="Drag any rectangle in the plot to extend Portico/Parking into an L, T, or wrap-around shape!"
                    >
                      <Plus className="w-3 h-3" /><span>{isTa ? '+ விரிவாக்கு (L/T)' : '+ Extend (L/T)'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShapeSculptTool((t) => (t === 'subtract' ? null : 'subtract'))}
                      className={`py-1.5 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer transition ${shapeSculptTool === 'subtract' ? 'bg-rose-600 border-rose-700 text-white shadow-xs' : 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-800'}`}
                      title="Drag any rectangle over Portico/Parking to cut a U-shape or corner notch!"
                    >
                      <Scissors className="w-3 h-3" /><span>{isTa ? '− வெட்டு (U)' : '− Cut (U/Notch)'}</span>
                    </button>
                  </div>
                  {shapeSculptTool && (
                    <div className={`px-2 py-1 rounded text-[9px] font-bold ${shapeSculptTool === 'add' ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'}`}>
                      {shapeSculptTool === 'add'
                        ? (isTa ? 'காலி இடத்தில் இழுத்து இணைக்கவும் (Esc: நிறுத்து).' : 'Drag a box in the plot to extend this space! (Esc to stop)')
                        : (isTa ? 'மேல் இழுத்து வெட்டவும் (Esc: நிறுத்து).' : 'Drag a box over this space to cut out that section! (Esc to stop)')}
                    </div>
                  )}
                  <div className="grid grid-cols-4 gap-1">
                    {['NW', 'NE', 'SW', 'SE'].map((corner) => (
                      <button key={corner} type="button"
                        onClick={() => { onBeforeCommit?.(); commitSiteBoxPoly(selectedSiteBoxObj.key, createCornerNotchPolygon(selectedSiteBoxObj.poly, corner)); }}
                        className="py-1 rounded-md bg-white dark:bg-stone-900 hover:bg-amber-100 border border-amber-300 text-[9.5px] font-black text-amber-900 cursor-pointer">
                        {`⌜ ${corner}`}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button type="button"
                      onClick={() => {
                        const longest = [...(selectedSiteBoxObj.edges || [])].sort((a, b) => b.len - a.len)[0];
                        if (!longest) return;
                        const splitPoly = splitRoomEdgePolygon(selectedSiteBoxObj.poly, longest.idx, plotW, plotH);
                        if (!splitPoly) return;
                        onBeforeCommit?.();
                        commitSiteBoxPoly(selectedSiteBoxObj.key, splitPoly);
                      }}
                      className="py-1 rounded-md bg-white hover:bg-indigo-50 border border-indigo-300 text-[9.5px] font-black text-indigo-800 inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Scissors className="w-3 h-3" /><span>{isTa ? 'சுவர் பிரி' : 'Split Wall'}</span>
                    </button>
                    <button type="button"
                      onClick={() => {
                        onBeforeCommit?.();
                        patchExtras((prev) => ({
                          ...prev,
                          siteBoxes: {
                            ...(prev.siteBoxes || {}),
                            [selectedSiteBoxObj.key]: { ...(prev.siteBoxes?.[selectedSiteBoxObj.key] || {}), locked: !selectedSiteBoxObj.locked },
                          },
                        }));
                      }}
                      className={`py-1 rounded-md border text-[9.5px] font-black inline-flex items-center justify-center gap-1 cursor-pointer ${selectedSiteBoxObj.locked ? 'bg-slate-900 border-slate-900 text-amber-300' : 'bg-white hover:bg-stone-100 border-stone-300 text-slate-700'}`}>
                      {selectedSiteBoxObj.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      <span>{selectedSiteBoxObj.locked ? (isTa ? 'பூட்டப்பட்டது' : 'Locked') : (isTa ? 'பூட்டு' : 'Lock')}</span>
                    </button>
                  </div>
                  {onUpdateRooms && (
                    <button
                      type="button"
                      onClick={() => {
                        const rectInBuild = {
                          x1: Math.max(0, roundHalf(selectedSiteBoxObj.xFt - setbacks.west)),
                          y1: Math.max(0, roundHalf(selectedSiteBoxObj.yFt - setbacks.north)),
                          x2: Math.min(buildW, roundHalf(selectedSiteBoxObj.xFt + selectedSiteBoxObj.wFt - setbacks.west)),
                          y2: Math.min(buildH, roundHalf(selectedSiteBoxObj.yFt + selectedSiteBoxObj.hFt - setbacks.north)),
                        };
                        if (rectInBuild.x2 - rectInBuild.x1 < 1 || rectInBuild.y2 - rectInBuild.y1 < 1) return;
                        const patches = { ...buildAllFreezeMap(null) };
                        let carvedAny = false;
                        resolvedRooms.forEach((rm) => {
                          if (isRoomLocked(rm.id)) return;
                          const res = sculptRoomWithRect({
                            rooms: [{ id: rm.id, poly: rm.poly }],
                            roomId: rm.id,
                            rect: rectInBuild,
                            op: 'subtract',
                            buildW,
                            buildH,
                            mode: 'independent',
                          });
                          if (res?.[rm.id]?.poly) {
                            const np = res[rm.id].poly;
                            const nb = getPolyBounds(np);
                            const lp = getPolyLabelPoint(np);
                            const na = Math.round(getPolyArea(np));
                            if (na !== rm.area && na >= 4) {
                              carvedAny = true;
                              patches[rm.id] = {
                                poly: np,
                                customX: nb.x,
                                customY: nb.y,
                                customW: nb.w,
                                customH: nb.h,
                                length: nb.w,
                                breadth: nb.h,
                                area: na,
                                zone: zoneFromCenterPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100),
                              };
                            }
                          }
                        });
                        if (carvedAny) {
                          onBeforeCommit?.();
                          onUpdateRooms(patches);
                        }
                      }}
                      title="Cleanly carve out overlapping interior rooms behind this Portico/Parking into an exact L/U shape"
                      className="w-full py-1 rounded-md bg-white hover:bg-amber-100 border border-amber-300 text-[9.5px] font-black text-amber-900 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Scissors className="w-3 h-3" />
                      <span>{isTa ? 'பின் உள்ள அறையை வெட்டு' : 'Carve Rooms Behind'}</span>
                    </button>
                  )}
                </div>

                {/* Fill Color Swatches + Custom Color Picker */}
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'நிறம் (அனைத்து நிறங்கள்)' : 'Fill Color (All Colors)'}</label>
                  <div className="grid grid-cols-6 gap-1">
                    {ROOM_COLOR_SWATCHES.map((sw) => (
                      <button key={sw.name} type="button" title={sw.name}
                        onClick={() => patchExtras((prev) => ({ ...prev, siteBoxes: { ...(prev.siteBoxes || {}), [selectedSiteBoxObj.key]: { ...(prev.siteBoxes?.[selectedSiteBoxObj.key] || {}), color: sw.color, border: sw.border } } }))}
                        style={{ backgroundColor: sw.color, borderColor: sw.border }}
                        className={`h-5 rounded-md border-2 cursor-pointer transition hover:scale-110 ${selectedSiteBoxObj.color === sw.color ? 'ring-2 ring-indigo-500' : ''}`} />
                    ))}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-300 dark:border-stone-700 cursor-pointer hover:border-indigo-400">
                      <span className="text-[9px] font-bold text-slate-700 dark:text-stone-200">{isTa ? 'நிரப்பு நிறம்' : 'Custom Fill'}</span>
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(selectedSiteBoxObj.color || '') ? selectedSiteBoxObj.color : '#FEF9C3'}
                        onChange={(e) => {
                          const c = e.target.value;
                          patchExtras((prev) => ({ ...prev, siteBoxes: { ...(prev.siteBoxes || {}), [selectedSiteBoxObj.key]: { ...(prev.siteBoxes?.[selectedSiteBoxObj.key] || {}), color: c, border: darkenHexColor(c) } } }));
                        }}
                        className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-300 dark:border-stone-700 cursor-pointer hover:border-indigo-400">
                      <span className="text-[9px] font-bold text-slate-700 dark:text-stone-200">{isTa ? 'விளிம்பு நிறம்' : 'Border'}</span>
                      <input
                        type="color"
                        value={/^#[0-9A-Fa-f]{6}$/.test(selectedSiteBoxObj.border || '') ? selectedSiteBoxObj.border : '#B45309'}
                        onChange={(e) => {
                          const b = e.target.value;
                          patchExtras((prev) => ({ ...prev, siteBoxes: { ...(prev.siteBoxes || {}), [selectedSiteBoxObj.key]: { ...(prev.siteBoxes?.[selectedSiteBoxObj.key] || {}), border: b } } }));
                        }}
                        className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Delete Portico / Parking / External Stairs */}
                <button
                  type="button"
                  onClick={() => setUtilityVisible(selectedSiteBoxObj.key, false)}
                  className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isTa ? `${selectedSiteBoxObj.label} நீக்கு (Del)` : `Delete ${selectedSiteBoxObj.label} (Del)`}</span>
                </button>
              </div>
            )}

            {/* Selected SITE UTILITY / ROUTING DOT Inspector (Septic, OHT, DB, Borewell, Sump, Blue/Pink Dots) */}
            {!isMultiSelected && selectedUtilityObj && (
              <div className="space-y-2.5">
                <div className={`p-2.5 rounded-lg border space-y-1 ${selectedUtilityObj.accent}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black">
                      {isTa ? selectedUtilityObj.ta : selectedUtilityObj.en}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white/80 text-[9px] font-black">
                      {selectedUtilityObj.badge}
                    </span>
                  </div>
                  <div className="text-[9.5px] opacity-85 leading-snug">
                    {isTa ? selectedUtilityObj.descTa : selectedUtilityObj.descEn}
                  </div>
                </div>
                <p className="text-[9.5px] text-slate-500 leading-snug">
                  {isTa
                    ? 'வரைபடத்தில் இழுத்து இடமாற்றலாம் அல்லது கீழே உள்ள நீக்கு / Delete அழுத்தி நீக்கலாம். Tools → MEP-ல் எப்போது வேண்டுமானாலும் மீண்டும் சேர்க்கலாம்.'
                    : 'Drag directly on the blueprint to reposition, or delete below (press Del). You can restore it anytime from Tools → MEP.'}
                </p>
                <button
                  type="button"
                  onClick={() => setUtilityVisible(selectedUtilityObj.key, false)}
                  className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isTa ? 'நீக்கு (Del)' : `Delete ${selectedUtilityObj.en} (Del)`}</span>
                </button>
              </div>
            )}

            {/* Selected WALL-CHASED ELECTRICAL / PLUMBING (MEP) POINT Inspector */}
            {selectedMepObj && (
              <div className="space-y-2.5">
                <div className={`p-2 rounded-lg border ${selectedMepObj.category === 'electrical' ? 'bg-amber-50 border-amber-300' : 'bg-sky-50 border-sky-300'}`}>
                  <div className="text-[9.5px] font-black uppercase text-slate-600">{selectedMepObj.kindLabel}</div>
                  <div className="text-[11px] font-black text-slate-900">{selectedMepObj.roomName}</div>
                  <div className="text-[9px] text-slate-600 mt-0.5">
                    {isTa ? 'சுவர் வழியாக இழுத்து இடமாற்றலாம் — குழாய்/வயரிங் தானாக மாறும்.' : 'Drag directly along any wall — all conduits & pipes auto-reroute inside walls.'}
                  </div>
                </div>
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'பெயர் / குறியீடு' : 'Point Label'}</label>
                  <input
                    type="text"
                    value={selectedMepObj.label}
                    onChange={(e) => {
                      const v = e.target.value;
                      const xPct = Number(((selectedMepObj.x / Math.max(1, buildW)) * 100).toFixed(1));
                      const yPct = Number(((selectedMepObj.y / Math.max(1, buildH)) * 100).toFixed(1));
                      patchExtras((prev) => ({
                        ...prev,
                        mepOverrides: {
                          ...(prev.mepOverrides || {}),
                          [selectedMepObj.id]: { xPct, yPct, ...(prev.mepOverrides?.[selectedMepObj.id] || {}), label: v },
                        },
                      }));
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-bold"
                  />
                </div>
                <div>
                  <div className="text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'சுவரில் நகர்த்து (0.5 ft)' : 'Nudge Along Wall (0.5 ft)'}</div>
                  <div className="grid grid-cols-4 gap-1">
                    {[
                      { dx: -0.5, dy: 0, icon: <ArrowLeft className="w-3 h-3" />, t: 'West' },
                      { dx: 0, dy: -0.5, icon: <ArrowUp className="w-3 h-3" />, t: 'North' },
                      { dx: 0, dy: 0.5, icon: <ArrowDown className="w-3 h-3" />, t: 'South' },
                      { dx: 0.5, dy: 0, icon: <ArrowRight className="w-3 h-3" />, t: 'East' },
                    ].map((b) => (
                      <button
                        key={b.t}
                        type="button"
                        title={b.t}
                        onClick={() => {
                          onBeforeCommit?.();
                          const nx = selectedMepObj.x + b.dx;
                          const ny = selectedMepObj.y + b.dy;
                          const minP = selectedMepObj.isOutside ? -14 : 0.5;
                          const maxP = selectedMepObj.isOutside ? 114 : 99.5;
                          const xPct = Math.max(minP, Math.min(maxP, Number(((nx / Math.max(1, buildW)) * 100).toFixed(1))));
                          const yPct = Math.max(minP, Math.min(maxP, Number(((ny / Math.max(1, buildH)) * 100).toFixed(1))));
                          patchExtras((prev) => ({
                            ...prev,
                            mepOverrides: {
                              ...(prev.mepOverrides || {}),
                              [selectedMepObj.id]: { ...(prev.mepOverrides?.[selectedMepObj.id] || {}), xPct, yPct },
                            },
                          }));
                        }}
                        className="py-1 rounded bg-white hover:bg-amber-100 border border-stone-300 flex items-center justify-center cursor-pointer"
                      >
                        {b.icon}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onBeforeCommit?.();
                      patchExtras((prev) => {
                        const nextOv = { ...(prev.mepOverrides || {}) };
                        delete nextOv[selectedMepObj.id];
                        return { ...prev, mepOverrides: nextOv };
                      });
                    }}
                    className="py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300 text-slate-800 text-[10px] font-bold cursor-pointer"
                  >
                    {isTa ? 'தானியங்கி இடம்' : 'Reset Auto'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBeforeCommit?.();
                      patchExtras((prev) => ({
                        ...prev,
                        hiddenMepIds: [...(Array.isArray(prev.hiddenMepIds) ? prev.hiddenMepIds : []), selectedMepObj.id],
                      }));
                      setSelection(null);
                    }}
                    className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /><span>{isTa ? 'நீக்கு' : 'Remove'}</span>
                  </button>
                </div>
                {(Object.keys(cadExtras?.mepOverrides || {}).length > 0 || hiddenMepIds.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      onBeforeCommit?.();
                      patchExtras((prev) => ({ ...prev, mepOverrides: {}, hiddenMepIds: [] }));
                    }}
                    className="w-full py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[9.5px] font-black cursor-pointer"
                  >
                    {isTa ? 'அனைத்து வயரிங்/பிளம்பிங் மீட்டமை' : 'Restore All Auto Wiring & Plumbing'}
                  </button>
                )}
              </div>
            )}

            {/* Selected PAINT SHAPE / ARROW / SYMBOL Inspector */}
            {!isMultiSelected && selectedShapeObj && (
              <div className="space-y-2.5">
                <div className="p-2 rounded-lg bg-rose-50/80 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800 flex items-center justify-between">
                  <span className="text-[10px] font-black text-rose-900 dark:text-rose-200 uppercase">
                    {PAINT_DRAW_TOOLS.find((t) => t.id === selectedShapeObj.shapeType)?.[isTa ? 'ta' : 'en']
                      || PAINT_STAMP_SYMBOLS.find((s) => s.id === selectedShapeObj.shapeType)?.[isTa ? 'ta' : 'en']
                      || 'Shape / Symbol'}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500">
                    {selectedShapeObj.rot ? `${selectedShapeObj.rot}°` : '0°'}
                  </span>
                </div>

                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'உரை / குறிப்பு (Label)' : 'Text / Label'}</label>
                  <input
                    type="text"
                    value={selectedShapeObj.label || ''}
                    placeholder={isTa ? 'உரை உள்ளிடவும்...' : 'Optional text / dimension...'}
                    onChange={(e) => updateShapeById(selectedShapeObj.id, { label: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-bold"
                  />
                </div>

                {/* Stroke Color + Fill Color */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-bold text-slate-600">{isTa ? 'கோட்டு நிறம்' : 'Stroke Color'}</span>
                    <input
                      type="color"
                      value={selectedShapeObj.stroke || '#B91C1C'}
                      onChange={(e) => updateShapeById(selectedShapeObj.id, { stroke: e.target.value })}
                      className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {PAINT_STROKE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { stroke: c }); }}
                        style={{ backgroundColor: c }}
                        className={`h-4 rounded border cursor-pointer ${selectedShapeObj.stroke === c ? 'ring-2 ring-amber-500 border-white' : 'border-stone-300'}`}
                      />
                    ))}
                  </div>

                  {!isLineLikeShape(selectedShapeObj.shapeType) && !isFreehandShape(selectedShapeObj.shapeType) && (
                    <>
                      <div className="flex items-center justify-between pt-1 border-t border-stone-100">
                        <span className="text-[9.5px] font-bold text-slate-600">{isTa ? 'உள் நிறம்' : 'Fill Color'}</span>
                        <input
                          type="color"
                          value={selectedShapeObj.fill && selectedShapeObj.fill !== 'none' ? selectedShapeObj.fill : '#FEF3C7'}
                          onChange={(e) => updateShapeById(selectedShapeObj.id, { fill: e.target.value })}
                          className="w-6 h-5 p-0 border-0 bg-transparent cursor-pointer"
                        />
                      </div>
                      <div className="grid grid-cols-6 gap-1">
                        {PAINT_FILL_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { fill: c }); }}
                            style={{ backgroundColor: c === 'none' ? '#FFFFFF' : c }}
                            className={`h-4 rounded border cursor-pointer relative ${selectedShapeObj.fill === c ? 'ring-2 ring-amber-500 border-amber-600' : 'border-stone-300'}`}
                          >
                            {c === 'none' && <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-rose-500">/</span>}
                          </button>
                        ))}
                      </div>
                      <div className="pt-1">
                        <div className="flex items-center justify-between text-[9px] font-bold text-slate-500">
                          <span>{isTa ? 'நிறத் தெளிவு' : 'Fill Opacity'}</span>
                          <span>{Math.round((selectedShapeObj.fillOpacity ?? 0.25) * 100)}%</span>
                        </div>
                        <input
                          type="range" min="0.05" max="1" step="0.05"
                          value={selectedShapeObj.fillOpacity ?? 0.25}
                          onChange={(e) => updateShapeById(selectedShapeObj.id, { fillOpacity: Number(e.target.value) })}
                          className="w-full accent-amber-600 cursor-pointer"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Stroke Width, Line Style & Font Size */}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="text-[9px] font-bold text-slate-500">{isTa ? 'கோட்டு தடிமன் & வகை' : 'Stroke Width & Line Style'}</div>
                  <div className="grid grid-cols-5 gap-1">
                    {PAINT_STROKE_WIDTHS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { strokeWidth: w }); }}
                        className={`py-1 rounded border text-[9px] font-black cursor-pointer ${Number(selectedShapeObj.strokeWidth) === w ? 'bg-amber-600 border-amber-700 text-white' : 'bg-stone-50 border-stone-200 text-slate-700'}`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'solid',  lbl: 'Solid' },
                      { id: 'dashed', lbl: 'Dashed' },
                      { id: 'dotted', lbl: 'Dotted' },
                    ].map((ls) => (
                      <button
                        key={ls.id}
                        type="button"
                        onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { lineStyle: ls.id }); }}
                        className={`py-1 rounded border text-[9px] font-black cursor-pointer ${(selectedShapeObj.lineStyle || 'solid') === ls.id ? 'bg-indigo-600 border-indigo-700 text-white' : 'bg-stone-50 border-stone-200 text-slate-700'}`}
                      >
                        {ls.lbl}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[9px] font-bold text-slate-500">{isTa ? 'எழுத்து அளவு' : 'Font Size'}</span>
                    <input
                      type="number" min="6" max="24" step="1"
                      value={selectedShapeObj.fontSize || 9}
                      onChange={(e) => updateShapeById(selectedShapeObj.id, { fontSize: Math.max(6, Math.min(24, Number(e.target.value) || 9)) })}
                      className="w-16 px-1.5 py-0.5 rounded border border-stone-300 text-center text-[10px] font-black"
                    />
                  </div>
                </div>

                {/* Rotation & Layer Order */}
                {!isLineLikeShape(selectedShapeObj.shapeType) && !isFreehandShape(selectedShapeObj.shapeType) && (
                  <div className="grid grid-cols-4 gap-1 text-[9.5px] font-black">
                    <button type="button" onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { rot: (((selectedShapeObj.rot || 0) - 45) % 360 + 360) % 360 }); }}
                      className="py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 cursor-pointer">↺45°</button>
                    <button type="button" onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { rot: ((selectedShapeObj.rot || 0) + 45) % 360 }); }}
                      className="py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 cursor-pointer">↻45°</button>
                    <button type="button" onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { rot: ((selectedShapeObj.rot || 0) + 90) % 360 }); }}
                      className="py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 cursor-pointer">↻90°</button>
                    <button type="button" onClick={() => { onBeforeCommit?.(); updateShapeById(selectedShapeObj.id, { rot: 0 }); }}
                      className="py-1 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-300 text-slate-700 cursor-pointer">0°</button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1 text-[9.5px] font-bold">
                  <button type="button" onClick={() => reorderShape(selectedShapeObj.id, 'front')}
                    className="py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-slate-700 cursor-pointer">
                    {isTa ? 'முன்னால் கொண்டு வா' : 'Bring to Front'}
                  </button>
                  <button type="button" onClick={() => reorderShape(selectedShapeObj.id, 'back')}
                    className="py-1 rounded-lg bg-white hover:bg-stone-100 border border-stone-300 text-slate-700 cursor-pointer">
                    {isTa ? 'பின்னால் அனுப்பு' : 'Send to Back'}
                  </button>
                </div>

                {/* Copy / Cut / Paste / Delete */}
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" onClick={copySelectedItems}
                    className="py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Copy'}</span>
                  </button>
                  <button type="button" onClick={cutSelectedItems}
                    className="py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Scissors className="w-3 h-3" /><span>{isTa ? 'வெட்டு' : 'Cut'}</span>
                  </button>
                  <button type="button" disabled={!clipboard?.totalCount} onClick={pasteClipboardItems}
                    className={`py-1.5 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-0.5 ${clipboard?.totalCount ? 'bg-sky-600 hover:bg-sky-700 border-sky-700 text-white cursor-pointer' : 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'}`}>
                    <ClipboardPaste className="w-3 h-3" /><span>{isTa ? 'ஒட்டு' : 'Paste'}</span>
                  </button>
                </div>
                <button type="button" onClick={deleteSelected}
                  className="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /><span>{isTa ? 'நீக்கு (Del)' : 'Delete (Del)'}</span>
                </button>
              </div>
            )}

            {/* Selected PROP / OPENING / SUB-LINE Inspector */}
            {(selectedPropObj || selectedOpeningObj || selectedSubLineObj) && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-1">
                  <button type="button" onClick={copySelectedItems}
                    className="py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Copy'}</span>
                  </button>
                  <button type="button" onClick={cutSelectedItems}
                    className="py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer">
                    <Scissors className="w-3 h-3" /><span>{isTa ? 'வெட்டு' : 'Cut'}</span>
                  </button>
                  <button type="button" disabled={!clipboard?.totalCount} onClick={pasteClipboardItems}
                    className={`py-1 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-0.5 ${clipboard?.totalCount ? 'bg-sky-600 hover:bg-sky-700 border-sky-700 text-white cursor-pointer' : 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'}`}>
                    <ClipboardPaste className="w-3 h-3" /><span>{isTa ? 'ஒட்டு' : 'Paste'}</span>
                  </button>
                </div>
                {selectedPropObj && (
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'பொருள் பெயர்' : 'Item Label'}</label>
                    <input type="text" value={selectedPropObj.label}
                      onChange={(e) => {
                        const v = e.target.value;
                        patchExtras((prev) => ({
                          ...prev,
                          props: (prev.props || []).map((pr) => (pr.id === selectedPropObj.id ? { ...pr, label: v } : pr)),
                        }));
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-bold" />
                  </div>
                )}
                {selectedSubLineObj && (
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'வழித்தட பெயர்' : 'Line Name'}</label>
                    <input type="text" value={selectedSubLineObj.label}
                      onChange={(e) => {
                        const v = e.target.value;
                        patchExtras((prev) => ({
                          ...prev,
                          subLines: (prev.subLines || []).map((sl) => (sl.id === selectedSubLineObj.id ? { ...sl, label: v } : sl)),
                        }));
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-bold" />
                  </div>
                )}
                {selectedOpeningObj && (
                  <div className="p-2 rounded-lg bg-white border border-stone-200 text-xs font-black uppercase text-indigo-800">
                    {selectedOpeningObj.kind}
                  </div>
                )}
                {(selection?.kind === 'opening' || selection?.kind === 'prop') && (
                  <button type="button" onClick={rotateSelected}
                    className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{selectedOpeningObj?.kind === 'door' ? (isTa ? '4-திசை திருப்பு (R)' : 'Rotate 4-Way (R)') : (isTa ? 'திருப்பு 90° (R)' : 'Rotate 90° (R)')}</span>
                  </button>
                )}
                <button type="button" onClick={deleteSelected}
                  className="w-full py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /><span>{isTa ? 'நீக்கு (Del)' : 'Delete (Del)'}</span>
                </button>
              </div>
            )}

            {/* Selected COMPOUND GATE & GATE PILLAR LIGHTS Live Inspector */}
            {!isMultiSelected && selectedCompoundGateObj && (() => {
              const g = selectedCompoundGateObj;
              const sideLen = getCompoundSideLen(g.side);
              const maxOff = Math.max(0.5, Number((sideLen - g.widthFt - 0.5).toFixed(1)));
              const vastuEval = evaluateCompoundGateVastu(g, sideLen);
              const lightCnt = g.lightsEnabled
                ? (GATE_LIGHT_PLACEMENTS.find((p) => p.id === g.lightPlacement)?.count || 2)
                : 0;
              return (
                <div className="space-y-2.5">
                  <div className={`p-2 rounded-lg border space-y-0.5 ${vastuEval.good ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800' : 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-black text-slate-900 dark:text-stone-100 inline-flex items-center gap-1">
                        <DoorOpen className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isTa ? 'சுற்றுச்சுவர் கேட்' : 'Compound Gate'}</span>
                      </span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${vastuEval.good ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                        {vastuEval.good ? '✓' : '!'} {vastuEval.zone}
                      </span>
                    </div>
                    <div className={`text-[9px] font-bold ${vastuEval.good ? 'text-emerald-800 dark:text-emerald-300' : 'text-amber-900 dark:text-amber-300'}`}>
                      {isTa ? vastuEval.labelTa : vastuEval.labelEn}
                    </div>
                  </div>

                  {/* Label */}
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'கேட் பெயர்' : 'Gate Name'}</label>
                    <input
                      type="text"
                      value={g.label}
                      onChange={(e) => updateCompoundGate(g.id, { label: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-bold"
                    />
                  </div>

                  {/* Compound Wall Side */}
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'சுற்றுச்சுவர் பக்கம்' : 'Compound Side (Wall)'}</label>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { k: 'N', lbl: 'North' },
                        { k: 'S', lbl: 'South' },
                        { k: 'E', lbl: 'East' },
                        { k: 'W', lbl: 'West' },
                      ].map((sd) => (
                        <button
                          key={sd.k}
                          type="button"
                          onClick={() => updateCompoundGate(g.id, { side: sd.k }, true)}
                          className={`py-1 rounded-lg border text-[9.5px] font-black cursor-pointer ${g.side === sd.k ? 'bg-amber-600 border-amber-600 text-white shadow-2xs' : 'bg-white dark:bg-stone-950 border-stone-300 dark:border-stone-700 text-slate-700 dark:text-stone-200 hover:bg-amber-50'}`}
                        >
                          {sd.lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Gate Type */}
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'கேட் வகை' : 'Gate Type'}</label>
                    <select
                      value={g.gateType}
                      onChange={(e) => {
                        const nt = e.target.value;
                        const def = GATE_TYPES.find((t) => t.id === nt);
                        const patch = { gateType: nt };
                        if (nt === 'wicket' && g.widthFt > 6) patch.widthFt = 4;
                        else if (nt !== 'wicket' && g.widthFt < 6 && def) patch.widthFt = def.defaultW;
                        if (nt === 'arch_double' && g.lightsEnabled) patch.lightPlacement = 'pillars_and_arch';
                        updateCompoundGate(g.id, patch, true);
                      }}
                      className="w-full px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-bold"
                    >
                      {GATE_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{isTa ? t.ta : t.en}</option>
                      ))}
                    </select>
                  </div>

                  {/* Width & Height + Quick Width Presets */}
                  <div className="space-y-1">
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500">{isTa ? 'அகலம் (ft)' : 'Width (ft)'}</label>
                        <input
                          type="number" min="2.5" max={Math.max(3, sideLen - 1)} step="0.5"
                          value={g.widthFt}
                          onChange={(e) => updateCompoundGate(g.id, { widthFt: Math.max(2.5, Number(e.target.value) || 4) })}
                          className="w-full px-1.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-black text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500">{isTa ? 'உயரம் (ft)' : 'Height (ft)'}</label>
                        <input
                          type="number" min="3" max="12" step="0.5"
                          value={g.heightFt}
                          onChange={(e) => updateCompoundGate(g.id, { heightFt: Math.max(3, Math.min(12, Number(e.target.value) || 6.5)) })}
                          className="w-full px-1.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-black text-center"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[4, 10, 12, 14, 16].map((pw) => (
                        <button
                          key={pw}
                          type="button"
                          onClick={() => updateCompoundGate(g.id, { widthFt: pw }, true)}
                          className={`py-0.5 rounded border text-[8.5px] font-black cursor-pointer ${Number(g.widthFt) === pw ? 'bg-slate-800 border-slate-800 text-white' : 'bg-white border-stone-300 text-slate-700 hover:bg-amber-50'}`}
                        >
                          {pw}'
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Position Offset along Compound Wall */}
                  <div>
                    <div className="flex items-center justify-between text-[9px] font-bold text-slate-500 mb-0.5">
                      <span>{g.side === 'N' || g.side === 'S' ? (isTa ? 'மேற்கிலிருந்து தூரம்' : 'Offset from West') : (isTa ? 'வடக்கிலிருந்து தூரம்' : 'Offset from North')}</span>
                      <span className="font-black text-amber-800">{g.offsetFt}' / {sideLen}'</span>
                    </div>
                    <input
                      type="range" min="0.5" max={maxOff} step="0.5"
                      value={Math.min(maxOff, g.offsetFt)}
                      onChange={(e) => updateCompoundGate(g.id, { offsetFt: Number(e.target.value) })}
                      className="w-full accent-amber-600"
                    />
                  </div>

                  {/* Gate Pillars Definition */}
                  <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[9.5px] font-black text-slate-800 dark:text-stone-100">{isTa ? 'கேட் தூண்கள் (Pillars)' : 'RCC Gate Pillars'}</span>
                      <button
                        type="button"
                        onClick={() => updateCompoundGate(g.id, { hasPillars: !g.hasPillars }, true)}
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-black cursor-pointer ${g.hasPillars ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-slate-600'}`}
                      >
                        {g.hasPillars ? 'ON ✓' : 'OFF'}
                      </button>
                    </div>
                    {g.hasPillars && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="block text-[8px] font-bold text-slate-500">{isTa ? 'தூண் அளவு' : 'Pillar Size'}</label>
                          <select
                            value={g.pillarSizeIn}
                            onChange={(e) => updateCompoundGate(g.id, { pillarSizeIn: Number(e.target.value) }, true)}
                            className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-black"
                          >
                            <option value={12}>12" × 12"</option>
                            <option value={15}>15" × 15"</option>
                            <option value={18}>18" × 18"</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[8px] font-bold text-slate-500">{isTa ? 'தூண் உயரம் (ft)' : 'Pillar Ht (ft)'}</label>
                          <input
                            type="number" min="4" max="14" step="0.5"
                            value={g.pillarHeightFt}
                            onChange={(e) => updateCompoundGate(g.id, { pillarHeightFt: Math.max(4, Math.min(14, Number(e.target.value) || 7.5)) })}
                            className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-black text-center"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* LIGHTS ON GATE Definition Card */}
                  <div className="p-2 rounded-lg bg-amber-50/90 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[9.5px] font-black text-amber-950 dark:text-amber-200 inline-flex items-center gap-1">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                        <span>{isTa ? 'கேட் விளக்குகள்' : 'Lights on Gate'}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCompoundGate(g.id, { lightsEnabled: !g.lightsEnabled }, true)}
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-black cursor-pointer ${g.lightsEnabled ? 'bg-amber-500 text-white shadow-2xs' : 'bg-stone-200 text-slate-600'}`}
                      >
                        {g.lightsEnabled ? `ON (${lightCnt}×${g.lightWatts}W)` : 'OFF'}
                      </button>
                    </div>

                    {g.lightsEnabled && (
                      <div className="space-y-1.5 pt-0.5">
                        <div>
                          <label className="block text-[8px] font-bold text-amber-900/80 dark:text-amber-300">{isTa ? 'விளக்கு இடம்' : 'Light Placement'}</label>
                          <select
                            value={g.lightPlacement}
                            onChange={(e) => updateCompoundGate(g.id, { lightPlacement: e.target.value }, true)}
                            className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-stone-950 text-[10px] font-bold"
                          >
                            {GATE_LIGHT_PLACEMENTS.map((pl) => (
                              <option key={pl.id} value={pl.id}>{isTa ? pl.ta : pl.en}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-amber-900/80 dark:text-amber-300">{isTa ? 'விளக்கு வகை' : 'Fixture Style'}</label>
                          <select
                            value={g.lightType}
                            onChange={(e) => {
                              const lt = GATE_LIGHT_TYPES.find((t) => t.id === e.target.value);
                              updateCompoundGate(g.id, { lightType: e.target.value, ...(lt ? { lightWatts: lt.defaultW } : {}) }, true);
                            }}
                            className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-stone-950 text-[10px] font-bold"
                          >
                            {GATE_LIGHT_TYPES.map((lt) => (
                              <option key={lt.id} value={lt.id}>{isTa ? lt.ta : lt.en}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-amber-900/80 dark:text-amber-300 mb-0.5">{isTa ? 'ஒளி நிறம் (Color)' : 'Light Color'}</label>
                          <div className="grid grid-cols-3 gap-1">
                            {GATE_LIGHT_COLORS.map((col) => (
                              <button
                                key={col.id}
                                type="button"
                                onClick={() => updateCompoundGate(g.id, { lightColor: col.id }, true)}
                                className={`py-0.5 px-1 rounded border text-[8px] font-black cursor-pointer flex items-center justify-center gap-1 ${g.lightColor === col.id ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-amber-200 text-slate-700'}`}
                              >
                                <span className="w-2 h-2 rounded-full border border-slate-400 shrink-0" style={{ backgroundColor: col.hex }} />
                                <span className="truncate">{col.id === 'warm' ? 'Warm' : col.id === 'daylight' ? 'Day' : 'Cool'}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-[8px] font-bold text-amber-900/80 dark:text-amber-300 mb-0.5">{isTa ? 'வாட்ஸ் (Watts / Lamp)' : 'Wattage (per Lamp)'}</label>
                          <div className="grid grid-cols-5 gap-1">
                            {[9, 12, 15, 18, 24].map((wt) => (
                              <button
                                key={wt}
                                type="button"
                                onClick={() => updateCompoundGate(g.id, { lightWatts: wt }, true)}
                                className={`py-0.5 rounded border text-[8.5px] font-black cursor-pointer ${Number(g.lightWatts) === wt ? 'bg-amber-600 border-amber-600 text-white' : 'bg-white border-amber-200 text-amber-900'}`}
                              >
                                {wt}W
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions: Duplicate & Delete */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => duplicateCompoundGate(g)}
                      className="py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-300 text-sky-800 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Copy className="w-3 h-3" /><span>{isTa ? 'நகல்' : 'Duplicate'}</span>
                    </button>
                    <button type="button" onClick={() => deleteCompoundGate(g.id)}
                      className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-700 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
                      <Trash2 className="w-3 h-3" /><span>{isTa ? 'நீக்கு' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Default Floor Properties + Whole Design Move & Rotate Panel (When no single/multi item is selected) */}
            {!selection && !isMultiSelected && (
              <div className="space-y-2.5">
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800">
                  <div className="text-[9.5px] font-bold text-slate-500">{isTa ? 'செயலில் உள்ள தளம்' : 'Active Floor'}</div>
                  <div className="text-xs font-black text-amber-800 dark:text-amber-300">{activeFloorLabel}</div>
                </div>

                {/* WHOLE DESIGN MOVE & ROTATE STUDIO CARD */}
                <div className="p-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/25 border border-amber-300/90 dark:border-amber-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-black text-amber-950 dark:text-amber-200 inline-flex items-center gap-1">
                      <Move className="w-3 h-3 text-amber-600" />
                      <span>{isTa ? 'முழு வடிவமைப்பு (Move & Rotate)' : 'Whole Design Move & Rotate'}</span>
                    </span>
                    <button type="button" onClick={() => setWholePlanMode((v) => !v)}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer ${wholePlanMode ? 'bg-amber-600 text-white' : 'bg-white border border-amber-300 text-amber-900'}`}>
                      {wholePlanMode ? 'ON ✓' : 'Drag'}
                    </button>
                  </div>

                  {/* Move Whole Building 4-Way Nudge + Live Setbacks */}
                  <div className="space-y-1">
                    <div className="grid grid-cols-4 gap-1">
                      <button type="button" onClick={() => nudgeWholeBuilding(-0.5, 0)} title="Move Whole House West 0.5'" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 flex items-center justify-center cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
                      <button type="button" onClick={() => nudgeWholeBuilding(0, -0.5)} title="Move Whole House North 0.5'" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 flex items-center justify-center cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
                      <button type="button" onClick={() => nudgeWholeBuilding(0, 0.5)} title="Move Whole House South 0.5'" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 flex items-center justify-center cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
                      <button type="button" onClick={() => nudgeWholeBuilding(0.5, 0)} title="Move Whole House East 0.5'" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 flex items-center justify-center cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[9px] font-black">
                      <button type="button" onClick={centerWholeBuilding} className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 cursor-pointer">
                        {isTa ? 'மையப்படுத்து' : 'Center in Plot'}
                      </button>
                      <button type="button" onClick={applyVastuIdealSetbacks} className="py-1 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 cursor-pointer">
                        {isTa ? 'வாஸ்து இடைவெளி ✓' : 'Vastu Setbacks ✓'}
                      </button>
                    </div>
                  </div>

                  {/* True 90° Architectural Rotation & Mirror */}
                  <div className="space-y-1">
                    <div className="text-[9px] font-bold text-amber-900/80">{isTa ? '90° திருப்பு / பிரதிபலி (அறை + தூண் + கதவு)' : 'Architectural Turn & Mirror'}</div>
                    <div className="grid grid-cols-5 gap-1 text-[9.5px] font-black">
                      <button type="button" onClick={() => applyWholePlanTransform('ccw')} title="Rotate Whole Design -90°" className="py-1 rounded bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-800 cursor-pointer">↺90</button>
                      <button type="button" onClick={() => applyWholePlanTransform('cw')} title="Rotate Whole Design +90°" className="py-1 rounded bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-800 cursor-pointer">↻90</button>
                      <button type="button" onClick={() => applyWholePlanTransform('180')} title="Rotate Whole Design 180°" className="py-1 rounded bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-800 cursor-pointer">180°</button>
                      <button type="button" onClick={() => applyWholePlanTransform('flipH')} title="Flip Whole Design Horizontal" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center cursor-pointer"><FlipHorizontal2 className="w-3 h-3" /></button>
                      <button type="button" onClick={() => applyWholePlanTransform('flipV')} title="Flip Whole Design Vertical" className="py-1 rounded bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 flex items-center justify-center cursor-pointer"><FlipVertical2 className="w-3 h-3" /></button>
                    </div>
                  </div>

                  {/* Free-Angle Rotation Slider (0°–359°) */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-bold text-amber-950">
                      <span>{isTa ? `சுழற்சி கோணம்: ${planRotation}°` : `Free Angle: ${planRotation}°`}</span>
                      {planRotation !== 0 && (
                        <button type="button" onClick={() => { onBeforeCommit?.(); setPlanRotationDeg(0); }} className="text-indigo-700 font-black hover:underline cursor-pointer">
                          Reset 0°
                        </button>
                      )}
                    </div>
                    <input
                      type="range" min="0" max="359" step="1" value={planRotation}
                      onChange={(e) => setPlanRotationDeg(Number(e.target.value))}
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                </div>
                {/* Quick Wall Thickness & Outer-Wall-Included Design Length in Right Sidebar */}
                {onUpdateWallSpecs && (() => {
                  const ws = normalizeWallSpecs(wallSpecs);
                  return (
                    <div className="p-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[9.5px] font-black text-amber-950 dark:text-amber-200">
                        <span>{isTa ? 'சுவர் தடிமன் & நீளம்' : 'Walls & Total Length'}</span>
                        <button
                          type="button"
                          onClick={() => setToolTab('walls')}
                          className="text-[8.5px] text-indigo-700 dark:text-indigo-300 underline cursor-pointer"
                        >
                          {isTa ? 'முழு அமைப்பு' : 'All Wall Settings'}
                        </button>
                      </div>
                      <div className="text-[10px] font-black text-slate-900 dark:text-stone-100">
                        {wallDims.labelOuterW} × {wallDims.labelOuterH}
                        <span className="ml-1 text-[8.5px] font-bold text-amber-800 dark:text-amber-300">({wallDims.totalOuterAreaSqFt} sf)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <div>
                          <label className="block text-[8px] font-bold text-slate-500">{isTa ? 'வெளிச் சுவர்"' : 'Outer Wall"'}</label>
                          <select
                            value={ws.outerIn}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              onBeforeCommit?.();
                              onUpdateWallSpecs((prev) => ({ ...normalizeWallSpecs(prev), outerUniform: true, outerIn: v, outerNorthIn: v, outerSouthIn: v, outerEastIn: v, outerWestIn: v }));
                            }}
                            className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10px] font-black"
                          >
                            <option value={9}>9&quot; Outer</option>
                            <option value={6}>6&quot; Outer</option>
                            <option value={4.5}>4.5&quot; Outer</option>
                            <option value={11.5}>11.5&quot; Outer</option>
                            <option value={13.5}>13.5&quot; Outer</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[8px] font-bold text-slate-500">{isTa ? 'உள் சுவர்"' : 'Inner Wall"'}</label>
                          <select
                            value={ws.defaultInnerIn}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              onBeforeCommit?.();
                              onUpdateWallSpecs((prev) => ({ ...normalizeWallSpecs(prev), defaultInnerIn: v }));
                            }}
                            className="w-full px-1 py-0.5 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10px] font-black"
                          >
                            <option value={4.5}>4.5&quot; Inner</option>
                            <option value={6}>6&quot; Inner</option>
                            <option value={9}>9&quot; Inner</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })()}
                {onUpdateFloorHeight && (
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'தள உயரம் (ft)' : 'Floor Height (ft)'}</label>
                    <input type="number" min="7" max="20" step="0.5" value={floorHeight}
                      onChange={(e) => onUpdateFloorHeight(Math.max(7, Math.min(20, Number(e.target.value) || 10)))}
                      className="w-full px-2 py-1 rounded-lg border border-stone-300 bg-white dark:bg-stone-950 text-xs font-black text-center" />
                  </div>
                )}
                {onUpdateBalcony && (
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'பால்கனி நீட்சி (ft)' : 'Balcony Projections (ft)'}</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { k: 'north', lbl: 'N ✓' },
                        { k: 'east',  lbl: 'E ✓' },
                        { k: 'south', lbl: 'S' },
                        { k: 'west',  lbl: 'W' },
                      ].map((b) => (
                        <label key={b.k} className="flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 text-[10px] font-bold">
                          <span>{b.lbl}</span>
                          <input type="number" min="0" max="10" step="0.5" value={balconies?.[b.k] ?? 0}
                            onChange={(e) => onUpdateBalcony(b.k, Math.max(0, Math.min(10, Number(e.target.value) || 0)))}
                            className="w-10 text-center font-black bg-transparent focus:outline-none" />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {cadExtras?.traceBg && (
                  <div className="p-2 rounded-lg bg-sky-50 border border-sky-200 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-sky-900">
                      <span>{isTa ? 'வரைபட தெளிவு' : 'Trace Opacity'}</span>
                      <button type="button" onClick={handleClearTraceBg} className="text-rose-600 font-black hover:underline cursor-pointer">Clear</button>
                    </div>
                    <input type="range" min="0.1" max="0.85" step="0.05" value={traceOpacity} onChange={(e) => setTraceOpacity(Number(e.target.value))} className="w-full accent-sky-600" />
                  </div>
                )}
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-black text-slate-700 dark:text-stone-200">{isTa ? `RCC தூண்கள் (${activeColumns.length})` : `RCC Pillars (${activeColumns.length})`}</span>
                    <button type="button" onClick={addColumn} className="text-[9.5px] font-black text-indigo-700 hover:underline cursor-pointer">+ Add</button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button type="button" onClick={resetAutoColumns}
                      className="py-1 rounded-md bg-stone-100 hover:bg-amber-50 border border-stone-300 text-[9.5px] font-bold text-slate-700 cursor-pointer">
                      {isTa ? 'சீரமை' : 'Auto-Align'}
                    </button>
                    <button type="button" onClick={clearAllColumns}
                      className="py-1 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[9.5px] font-bold text-rose-700 cursor-pointer">
                      {isTa ? 'அனைத்தும் நீக்கு' : 'Remove All'}
                    </button>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 text-[9.5px] text-amber-900 dark:text-amber-200 leading-snug">
                  {isTa
                    ? 'வரைபடத்தில் எந்த அறை சுவர் கோட்டையும் இழுத்து L/பல்கோண வடிவமாக்கலாம்; தூண்களை (■) கிளிக் செய்து நகர்த்தலாம் அல்லது நீக்கலாம்.'
                    : 'Tip: Drag any individual room wall to carve/extend custom L-shapes, and click any RCC pillar (■) to move or remove it.'}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Vastu Blueprint Notes (Hidden in Fullscreen Studio so Canvas gets 100% height) */}
      {!isFullscreen && (
        <div className="grid grid-cols-2 sm:grid-cols-4 vs-print-grid-2 gap-2 text-[10.5px]">
          <div className={`p-2 rounded-xl border ${plotShape?.good ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/40' : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/40'}`}>
            <div className="font-black text-slate-900 dark:text-stone-100">{isTa ? 'மனை வடிவம்' : 'Plot Shape Analysis'}</div>
            <div className="text-slate-600 dark:text-stone-300 leading-tight mt-0.5">{isTa ? plotShape?.labelTa : plotShape?.labelEn}</div>
          </div>
          <div className="p-2 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
            <div className="font-black text-slate-800 dark:text-stone-200">{isTa ? 'திறந்த இடம் (Setbacks)' : 'Setbacks (Open Space)'}</div>
            <div className="text-slate-600 dark:text-stone-300">N:{setbacks.north}' • E:{setbacks.east}' • S:{setbacks.south}' • W:{setbacks.west}'</div>
          </div>
          <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
            <div className="font-black text-amber-900 dark:text-amber-200">{isTa ? 'கட்டிட பரப்பு (சுவர்களுடன்)' : 'Build Area (incl. Outer & Inner Walls)'}</div>
            <div className="text-slate-700 dark:text-stone-300 flex items-center gap-1">
              {plan.buildLenPalan.good && plan.buildBrPalan.good ? <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />}
              <span>{wallBreakdown.labelOuterW} × {wallBreakdown.labelOuterH} ({wallBreakdown.totalOuterAreaSqFt} sq.ft)</span>
            </div>
            <div className="text-[9.5px] text-amber-800/90 dark:text-amber-300 font-bold mt-0.5">
              {isTa
                ? `உள் பரப்பு: ${wallBreakdown.innerAreaSqFt} sf • வெளி சுவர்: ${wallBreakdown.outerWallAreaSqFt} sf • உள் சுவர்: ${wallBreakdown.innerWallAreaSqFt} sf`
                : `Inner: ${wallBreakdown.innerAreaSqFt} sf • Outer Walls: ${wallBreakdown.outerWallAreaSqFt} sf • Inner Walls: ${wallBreakdown.innerWallAreaSqFt} sf`}
            </div>
          </div>
          <div className="p-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/40">
            <div className="font-black text-indigo-900 dark:text-indigo-200">{isTa ? 'மொத்த அறைப் பரப்பு (சுவர்கள் உட்பட)' : 'Rooms + Walls Footprint'}</div>
            <div className="text-slate-600 dark:text-stone-300">
              {wallBreakdown.roomsClearAreaSqFt} sf {isTa ? 'அறை' : 'rooms'} + {wallBreakdown.totalWallAreaSqFt} sf {isTa ? 'சுவர்' : 'walls'} / {wallBreakdown.totalOuterAreaSqFt} sf ({resolvedRooms.length} {isTa ? 'அறைகள்' : 'rooms'})
            </div>
          </div>
        </div>
      )}

      {/* Automatic Architectural Door & Window Schedule (Civil Engineering Standard) */}
      {!isFullscreen && !compactPrintOnly && (
        <div className="p-2.5 rounded-xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/90 dark:border-stone-800 text-[10px]">
          <div className="font-black text-slate-800 dark:text-stone-200 uppercase mb-1">
            {isTa ? 'கதவு & ஜன்னல் அளவு அட்டவணை (Door & Window Schedule)' : 'Standard Door & Window Schedule (Joinery Specs)'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-slate-700 dark:text-stone-300">
            <div className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800"><strong>MD (Main):</strong> 3'6" × 7'0" (Teak)</div>
            <div className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800"><strong>D1 (Rooms):</strong> 3'0" × 7'0" ({Math.max(1, resolvedRooms.filter((r) => /bed|kitchen|puja/i.test(`${r.id} ${r.en}`)).length)} nos)</div>
            <div className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800"><strong>D2 (Baths):</strong> 2'6" × 7'0" ({Math.max(1, resolvedRooms.filter((r) => /bath|toilet/i.test(`${r.id} ${r.en}`)).length)} nos)</div>
            <div className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800"><strong>W1 (Win):</strong> 4'0" × 4'0" ({Math.max(4, windowCount)} nos)</div>
            <div className="px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800"><strong>V (Vent):</strong> 2'0" × 1'6" ({Math.max(1, resolvedRooms.filter((r) => /bath|toilet|kitchen/i.test(`${r.id} ${r.en}`)).length)} nos)</div>
            {compoundGates.map((cg) => {
              const lCnt = cg.lightsEnabled ? (GATE_LIGHT_PLACEMENTS.find((p) => p.id === cg.lightPlacement)?.count || 2) : 0;
              const ltLbl = GATE_LIGHT_TYPES.find((t) => t.id === cg.lightType)?.en || 'Lamp';
              return (
                <div key={cg.id} className="px-2 py-1 rounded-lg bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 sm:col-span-2">
                  <strong>{cg.label} ({cg.side}):</strong> {cg.widthFt}' × {cg.heightFt}' ({GATE_TYPES.find((t) => t.id === cg.gateType)?.en || cg.gateType})
                  {cg.hasPillars ? ` • Pillars ${cg.pillarSizeIn}"×${cg.pillarSizeIn}" (${cg.pillarHeightFt}'H)` : ''}
                  {lCnt > 0 ? ` • 💡 ${lCnt}× ${ltLbl} (${lCnt * cg.lightWatts}W)` : ' • No Gate Lights'}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== 'undefined') {
    return createPortal(studioContent, document.body);
  }
  return studioContent;
}
