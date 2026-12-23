import React, { useRef, useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Download, Compass, CheckCircle2, AlertTriangle, Zap, LayoutGrid,
  DoorOpen, Square, RotateCw, Trash2, Wind, Undo2, Redo2, Plus,
  Car, Bike, Droplets, Tag, Home, Bath, Layers, Upload, Image as ImageIcon,
  Printer, Copy, GitCompare, ZoomIn, ZoomOut, Maximize2, Minimize2,
  Sliders, Sofa, Wrench, Ruler, Columns3
} from 'lucide-react';
import { MAHAVASTU_16_ZONES, FLOOR_PRESETS } from '../utils/vastuManaiyadiEngine';
import Vastu3DViewer from './Vastu3DViewer';

const ROOM_COLOR_SWATCHES = [
  { color: '#FEF3C7', border: '#D97706', name: 'Amber' },
  { color: '#FFEDD5', border: '#EA580C', name: 'Saffron' },
  { color: '#FEE2E2', border: '#DC2626', name: 'Rose' },
  { color: '#EDE9FE', border: '#7C3AED', name: 'Violet' },
  { color: '#DBEAFE', border: '#2563EB', name: 'Sky' },
  { color: '#ECFDF5', border: '#059669', name: 'Emerald' },
  { color: '#FCE7F3', border: '#DB2777', name: 'Pink' },
  { color: '#F1F5F9', border: '#475569', name: 'Slate' },
];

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

const roundHalf = (v) => Math.round(v * 2) / 2;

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
  onDeleteRoom,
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
  balconies = { north: 0, south: 0, east: 0, west: 0 },
  onUpdateBalcony,
  belowFloorPlan = null,
  compactPrintOnly = false,
}) {
  const svgRef = useRef(null);
  const traceFileRef = useRef(null);
  const moveHandlerRef = useRef(null);
  const endHandlerRef = useRef(null);
  const [showWiring, setShowWiring] = useState(true);
  const [viewDim, setViewDim] = useState('2d'); // '2d' | '3d'
  const [sheetMode, setSheetMode] = useState('all'); // 'all' | 'civil' | 'electrical' | 'plumbing'
  const [layers, setLayers] = useState({
    masonryWalls: true,
    columns: true,
    dimensions: true,
    doorsWin: true,
    furniture: true,
    electrical: true,
    plumbing: true,
  });
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [measurePts, setMeasurePts] = useState([]); // [{x,y}, {x,y}] in SVG coords
  const [show16ZoneOverlay, setShow16ZoneOverlay] = useState(false);
  const [toolTab, setToolTab] = useState('build'); // 'build' | 'furniture' | 'mep'
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [traceOpacity, setTraceOpacity] = useState(0.42);
  const [newFloorPreset, setNewFloorPreset] = useState('upper');
  const [showGhostBelow, setShowGhostBelow] = useState(true);
  // Unified selection: { kind: 'room'|'opening'|'sitebox'|'prop'|'subline', id: string } | null
  const [selection, setSelection] = useState(null);
  const [hoverId, setHoverId] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [snapGuides, setSnapGuides] = useState({ v: [], h: [] });
  const [swapTargetId, setSwapTargetId] = useState(null);
  const keyActionRef = useRef({});

  useEffect(() => {
    const onKey = (ev) => {
      const tag = (ev.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (ev.key === 'Escape') {
        if (selection) setSelection(null);
        else if (isFullscreen) setIsFullscreen(false);
      } else if ((ev.key === 'r' || ev.key === 'R') && !ev.ctrlKey && !ev.metaKey) {
        keyActionRef.current.rotate?.();
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (selection && selection.kind !== 'sitebox') {
          ev.preventDefault();
          keyActionRef.current.del?.();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, isFullscreen]);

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
  const bX = Math.max(plotX + 2, Math.min(plotX + plotRectW - bRectW - 2, plotX + setbacks.west * pxPerFt));
  const bY = Math.max(plotY + 2, Math.min(plotY + plotRectH - bRectH - 2, plotY + setbacks.north * pxPerFt));

  // Resolve interior rooms
  const resolvedRooms = layoutBoxes.map((rm) => {
    const isCustom =
      typeof rm.customX === 'number' &&
      typeof rm.customY === 'number' &&
      typeof rm.customW === 'number' &&
      typeof rm.customH === 'number';

    const wFtR = isCustom ? Math.max(4, Math.min(buildW, rm.customW)) : (rm.w / 100) * buildW;
    const hFtR = isCustom ? Math.max(4, Math.min(buildH, rm.customH)) : (rm.h / 100) * buildH;
    const xFtR = isCustom ? Math.max(0, Math.min(buildW - wFtR, rm.customX)) : (rm.x / 100) * buildW;
    const yFtR = isCustom ? Math.max(0, Math.min(buildH - hFtR, rm.customY)) : (rm.y / 100) * buildH;

    const rx = bX + xFtR * pxPerFt;
    const ry = bY + yFtR * pxPerFt;
    const rw = Math.max(24, wFtR * pxPerFt);
    const rh = Math.max(22, hFtR * pxPerFt);

    const cxPct = ((xFtR + wFtR / 2) / buildW) * 100;
    const cyPct = ((yFtR + hFtR / 2) / buildH) * 100;
    const liveZone = isCustom ? zoneFromCenterPct(cxPct, cyPct) : rm.zone;

    return { ...rm, isCustom, xFt: xFtR, yFt: yFtR, wFt: wFtR, hFt: hFtR, rx, ry, rw, rh, liveZone };
  });

  const selectedRoomId = selection?.kind === 'room' ? selection.id : null;
  const selectedOpeningId = selection?.kind === 'opening' ? selection.id : null;
  const selectedSiteBoxKey = selection?.kind === 'sitebox' ? selection.id : null;
  const selectedPropId = selection?.kind === 'prop' ? selection.id : null;
  const selectedSubLineId = selection?.kind === 'subline' ? selection.id : null;

  const orderedRooms = [...resolvedRooms].sort((a, b) => {
    const activeId = dragState?.roomId || selectedRoomId;
    if (a.id === activeId) return 1;
    if (b.id === activeId) return -1;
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

  // Site Boxes (Portico, Parking, Outside Stairs) — 4-Side Adjustable + Custom Labels + Live Direction!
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
  const sbPort = cadExtras?.siteBoxes?.portico;
  const portXFt = sbPort?.x ?? defPortPos.x;
  const portYFt = sbPort?.y ?? defPortPos.y;
  const portWFt = sbPort?.w ?? defPortW;
  const portHFt = sbPort?.h ?? defPortH;
  const porticoRect = portico ? {
    key: 'portico',
    x: plotX + Math.max(0.1, Math.min(plotW - portWFt - 0.1, portXFt)) * pxPerFt,
    y: plotY + Math.max(0.1, Math.min(plotH - portHFt - 0.1, portYFt)) * pxPerFt,
    w: Math.max(24, portWFt * pxPerFt),
    h: Math.max(20, portHFt * pxPerFt),
    xFt: portXFt, yFt: portYFt, wFt: portWFt, hFt: portHFt,
    label: sbPort?.label || (isTa ? 'போர்டிகோ' : 'PORTICO'),
    dir: pSide,
    dimText: `${Math.round(portWFt)}'×${Math.round(portHFt)}'`,
  } : null;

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
  const sbPark = cadExtras?.siteBoxes?.parking;
  const parkXFt = sbPark?.x ?? defParkPos.x;
  const parkYFt = sbPark?.y ?? defParkPos.y;
  const parkWFt = sbPark?.w ?? defParkW;
  const parkHFt = sbPark?.h ?? defParkH;
  const parkingRect = parking ? {
    key: 'parking',
    x: plotX + Math.max(0.1, Math.min(plotW - parkWFt - 0.1, parkXFt)) * pxPerFt,
    y: plotY + Math.max(0.1, Math.min(plotH - parkHFt - 0.1, parkYFt)) * pxPerFt,
    w: Math.max(28, parkWFt * pxPerFt),
    h: Math.max(22, parkHFt * pxPerFt),
    xFt: parkXFt, yFt: parkYFt, wFt: parkWFt, hFt: parkHFt,
    label: sbPark?.label || (isTa ? 'பார்க்கிங்' : 'PARKING'),
    dir: pkSide,
    dimText: `${Math.round(parkWFt)}'×${Math.round(parkHFt)}'`,
  } : null;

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
  const sbSt = cadExtras?.siteBoxes?.extStair;
  const stXFt = sbSt?.x ?? defStPos.x;
  const stYFt = sbSt?.y ?? defStPos.y;
  const stWFt = sbSt?.w ?? defStW;
  const stHFt = sbSt?.h ?? defStH;
  const extStairRect = stairLocation === 'outside' ? {
    key: 'extStair',
    x: plotX + Math.max(0.1, Math.min(plotW - stWFt - 0.1, stXFt)) * pxPerFt,
    y: plotY + Math.max(0.1, Math.min(plotH - stHFt - 0.1, stYFt)) * pxPerFt,
    w: Math.max(22, stWFt * pxPerFt),
    h: Math.max(16, stHFt * pxPerFt),
    xFt: stXFt, yFt: stYFt, wFt: stWFt, hFt: stHFt,
    isVert: stHFt > stWFt,
    label: sbSt?.label || (isTa ? 'வெளிப் படி' : 'STAIRS'),
    dir: stSide,
    dimText: `${Math.round(stWFt)}'×${Math.round(stHFt)}'`,
  } : null;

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

  // Dynamic User-Added Elements: Openings, Sub-Wiring/Plumbing Lines, Props (Cars, Bikes, Custom Labels)
  const openings = Array.isArray(cadExtras?.openings) ? cadExtras.openings : [];
  const subLines = Array.isArray(cadExtras?.subLines) ? cadExtras.subLines : [];
  const propsList = Array.isArray(cadExtras?.props) ? cadExtras.props : [];

  const doorCount = openings.filter((o) => o.kind === 'door').length + 1;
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

  const addProp = (propType) => {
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
    };
    const isIndoor = ['bed', 'stove', 'sink', 'safe', 'puja_idol', 'wc', 'ac', 'pillar', 'sofa', 'dining_table', 'kitchen_counter', 'wardrobe', 'study_desk', 'wash_basin'].includes(propType);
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

  const rotateSelected = () => {
    if (!selection) return;
    onBeforeCommit?.();
    if (selection.kind === 'opening') {
      patchExtras((prev) => ({
        ...prev,
        openings: (prev.openings || []).map((o) => {
          if (o.id !== selection.id) return o;
          if (o.kind === 'door') {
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
    }
  };

  const deleteSelected = () => {
    if (!selection) return;
    onBeforeCommit?.();
    if (selection.kind === 'opening') {
      patchExtras((prev) => ({ ...prev, openings: (prev.openings || []).filter((o) => o.id !== selection.id) }));
    } else if (selection.kind === 'prop') {
      patchExtras((prev) => ({ ...prev, props: (prev.props || []).filter((pr) => pr.id !== selection.id) }));
    } else if (selection.kind === 'subline') {
      patchExtras((prev) => ({ ...prev, subLines: (prev.subLines || []).filter((sl) => sl.id !== selection.id) }));
    } else if (selection.kind === 'room' && onDeleteRoom) {
      onDeleteRoom(selection.id);
    }
    setSelection(null);
  };

  const buildAllFreezeMap = (excludeId) => {
    const map = {};
    resolvedRooms.forEach((r) => {
      if (r.id === excludeId) return;
      if (!r.isCustom) {
        map[r.id] = { customX: roundHalf(r.xFt), customY: roundHalf(r.yFt), customW: roundHalf(r.wFt), customH: roundHalf(r.hFt) };
      }
    });
    return map;
  };

  const startDrag = (e, payload) => {
    e.preventDefault();
    e.stopPropagation();
    onBeforeCommit?.();
    const p = clientToSvg(e.clientX, e.clientY);

    const snapAll = {};
    resolvedRooms.forEach((r) => {
      snapAll[r.id] = { x: roundHalf(r.xFt), y: roundHalf(r.yFt), w: roundHalf(r.wFt), h: roundHalf(r.hFt), zone: r.liveZone };
    });

    setSnapGuides({ v: [], h: [] });
    setSwapTargetId(null);
    setDragState({
      ...payload,
      startSvgX: p.x,
      startSvgY: p.y,
      pxPerFtSnapshot: pxPerFt,
      startPlotW: plotW,
      startPlotH: plotH,
      startBuildW: buildW,
      startBuildH: buildH,
      allSnap: snapAll,
      freezeMap: payload.roomId ? buildAllFreezeMap(payload.roomId) : {},
    });
  };

  const getSnapTargets = (excludeRoomId, allSnap, bW, bH) => {
    const xs = [0, bW];
    const ys = [0, bH];
    Object.entries(allSnap || {}).forEach(([id, box]) => {
      if (id === excludeRoomId) return;
      xs.push(box.x, box.x + box.w);
      ys.push(box.y, box.y + box.h);
    });
    return { xs, ys };
  };

  const handlePointerMove = (e) => {
    if (!dragState) return;
    e.preventDefault();
    const p = clientToSvg(e.clientX, e.clientY);
    const rawDxFt = (p.x - dragState.startSvgX) / dragState.pxPerFtSnapshot;
    const rawDyFt = (p.y - dragState.startSvgY) / dragState.pxPerFtSnapshot;
    const dxFtInt = Math.round(rawDxFt);
    const dyFtInt = Math.round(rawDyFt);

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
      onUpdateBuildSize(Math.max(12, Math.min(dragState.startPlotW - 2, dragState.startBuildW + dxFtInt)), dragState.startBuildH);
      return;
    }
    if (dragState.type === 'build-west' && onUpdateBuildSize) {
      onUpdateBuildSize(Math.max(12, Math.min(dragState.startPlotW - 2, dragState.startBuildW - dxFtInt)), dragState.startBuildH);
      return;
    }
    if (dragState.type === 'build-south' && onUpdateBuildSize) {
      onUpdateBuildSize(dragState.startBuildW, Math.max(12, Math.min(dragState.startPlotH - 2, dragState.startBuildH + dyFtInt)));
      return;
    }
    if (dragState.type === 'build-north' && onUpdateBuildSize) {
      onUpdateBuildSize(dragState.startBuildW, Math.max(12, Math.min(dragState.startPlotH - 2, dragState.startBuildH - dyFtInt)));
      return;
    }

    // 2. Utility Markers (BORE / SUMP / SEPTIC / OHT)
    if (dragState.type === 'utility-drag') {
      const isOht = dragState.utilKey === 'oht';
      const refX = isOht ? bX : plotX;
      const refY = isOht ? bY : plotY;
      const refW = isOht ? bRectW : plotRectW;
      const refH = isOht ? bRectH : plotRectH;
      const xPct = Math.max(3, Math.min(97, Number((((p.x - refX) / refW) * 100).toFixed(1))));
      const yPct = Math.max(3, Math.min(97, Number((((p.y - refY) / refH) * 100).toFixed(1))));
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

    // 3. Site Boxes (Portico, Parking, External Stairs) — Move + ALL 4-Side Independent Resize + Live Direction & Header Sync!
    if (dragState.type === 'sitebox-drag' || dragState.type === 'sitebox-edge') {
      let nextX = dragState.startXFt;
      let nextY = dragState.startYFt;
      let nextW = dragState.startWFt;
      let nextH = dragState.startHFt;

      if (dragState.type === 'sitebox-drag') {
        nextX = Math.max(0.1, Math.min(plotW - nextW - 0.1, roundHalf(dragState.startXFt + rawDxFt)));
        nextY = Math.max(0.1, Math.min(plotH - nextH - 0.1, roundHalf(dragState.startYFt + rawDyFt)));
      } else {
        if (dragState.edge === 'right') {
          nextW = Math.max(2.5, Math.min(plotW - nextX - 0.1, roundHalf(dragState.startWFt + rawDxFt)));
        } else if (dragState.edge === 'left') {
          const rightEdge = dragState.startXFt + dragState.startWFt;
          nextX = Math.max(0.1, Math.min(rightEdge - 2.5, roundHalf(dragState.startXFt + rawDxFt)));
          nextW = Math.max(2.5, rightEdge - nextX);
        } else if (dragState.edge === 'bottom') {
          nextH = Math.max(2.5, Math.min(plotH - nextY - 0.1, roundHalf(dragState.startHFt + rawDyFt)));
        } else if (dragState.edge === 'top') {
          const botEdge = dragState.startYFt + dragState.startHFt;
          nextY = Math.max(0.1, Math.min(botEdge - 2.5, roundHalf(dragState.startYFt + rawDyFt)));
          nextH = Math.max(2.5, botEdge - nextY);
        }
      }

      const cxPct = ((nextX + nextW / 2) / plotW) * 100;
      const cyPct = ((nextY + nextH / 2) / plotH) * 100;
      const liveDir = dragState.boxKey === 'portico'
        ? cardinalSideFromPct(cxPct, cyPct)
        : (zoneFromCenterPct(cxPct, cyPct) === 'C' ? cardinalSideFromPct(cxPct, cyPct) : zoneFromCenterPct(cxPct, cyPct));

      patchExtras((prev) => ({
        ...prev,
        siteBoxes: {
          ...(prev.siteBoxes || {}),
          [dragState.boxKey]: {
            ...(prev.siteBoxes?.[dragState.boxKey] || {}),
            x: roundHalf(nextX),
            y: roundHalf(nextY),
            w: roundHalf(nextW),
            h: roundHalf(nextH),
          },
        },
      }));

      if (onUpdateSiteBox) {
        onUpdateSiteBox(dragState.boxKey, {
          length: Math.max(3, Math.round(Math.max(nextW, nextH))),
          breadth: Math.max(3, Math.round(Math.min(nextW, nextH))),
          side: liveDir,
        });
      }
      return;
    }

    // 4. Main Wiring/Plumbing Nodes
    if (dragState.type === 'wiring-node') {
      const inBuild = dragState.nodeKey === 'db' || dragState.nodeKey === 'elecNode';
      const refX = inBuild ? bX : plotX;
      const refY = inBuild ? bY : plotY;
      const refW = inBuild ? bRectW : plotRectW;
      const refH = inBuild ? bRectH : plotRectH;
      const xPct = Math.max(2, Math.min(98, Number((((p.x - refX) / refW) * 100).toFixed(1))));
      const yPct = Math.max(2, Math.min(98, Number((((p.y - refY) / refH) * 100).toFixed(1))));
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
      const xPct = Math.max(0, Math.min(100, Number((((p.x - bX) / bRectW) * 100).toFixed(1))));
      const yPct = Math.max(0, Math.min(100, Number((((p.y - bY) / bRectH) * 100).toFixed(1))));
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

    // 8. Interior Room Move & 4-Edge Independent Resize
    const SNAP_TOL = 0.85;
    const { xs, ys } = getSnapTargets(dragState.roomId, dragState.allSnap, dragState.startBuildW, dragState.startBuildH);

    if (dragState.type === 'room-move' && onUpdateRooms) {
      const w = dragState.startWFt;
      const h = dragState.startHFt;
      let nextX = Math.max(0, Math.min(dragState.startBuildW - w, roundHalf(dragState.startXFt + rawDxFt)));
      let nextY = Math.max(0, Math.min(dragState.startBuildH - h, roundHalf(dragState.startYFt + rawDyFt)));

      const vGuides = [];
      const hGuides = [];
      let bestDx = SNAP_TOL + 1, snappedX = nextX, guideX = null;
      for (const tx of xs) {
        if (Math.abs(nextX - tx) < bestDx) { bestDx = Math.abs(nextX - tx); snappedX = tx; guideX = tx; }
        if (Math.abs(nextX + w - tx) < bestDx) { bestDx = Math.abs(nextX + w - tx); snappedX = tx - w; guideX = tx; }
      }
      if (bestDx <= SNAP_TOL) { nextX = Math.max(0, Math.min(dragState.startBuildW - w, snappedX)); if (guideX !== null) vGuides.push(guideX); }

      let bestDy = SNAP_TOL + 1, snappedY = nextY, guideY = null;
      for (const ty of ys) {
        if (Math.abs(nextY - ty) < bestDy) { bestDy = Math.abs(nextY - ty); snappedY = ty; guideY = ty; }
        if (Math.abs(nextY + h - ty) < bestDy) { bestDy = Math.abs(nextY + h - ty); snappedY = ty - h; guideY = ty; }
      }
      if (bestDy <= SNAP_TOL) { nextY = Math.max(0, Math.min(dragState.startBuildH - h, snappedY)); if (guideY !== null) hGuides.push(guideY); }

      setSnapGuides({ v: vGuides, h: hGuides });

      const movingBox = { x: nextX, y: nextY, w, h };
      let bestSwap = null, bestRatio = 0.42;
      Object.entries(dragState.allSnap).forEach(([otherId, otherBox]) => {
        if (otherId === dragState.roomId) return;
        const ov = calcOverlapArea(movingBox, otherBox);
        const minArea = Math.min(w * h, otherBox.w * otherBox.h);
        const ratio = minArea > 0 ? ov / minArea : 0;
        if (ratio > bestRatio) { bestRatio = ratio; bestSwap = otherId; }
      });
      setSwapTargetId(bestSwap);

      const liveZone = zoneFromCenterPct(((nextX + w / 2) / dragState.startBuildW) * 100, ((nextY + h / 2) / dragState.startBuildH) * 100);
      onUpdateRooms({
        ...dragState.freezeMap,
        [dragState.roomId]: {
          customX: roundHalf(nextX), customY: roundHalf(nextY), customW: roundHalf(w), customH: roundHalf(h),
          length: Math.max(4, Math.round(w)), breadth: Math.max(4, Math.round(h)), zone: liveZone,
        },
      });
      return;
    }

    if (dragState.type === 'room-edge' && onUpdateRooms) {
      let nextX = dragState.startXFt, nextY = dragState.startYFt, nextW = dragState.startWFt, nextH = dragState.startHFt;
      const vGuides = [], hGuides = [];

      if (dragState.edge === 'right') {
        let rightEdge = Math.max(nextX + 4, Math.min(dragState.startBuildW, roundHalf(dragState.startXFt + dragState.startWFt + rawDxFt)));
        for (const tx of xs) { if (Math.abs(rightEdge - tx) <= SNAP_TOL && tx >= nextX + 4 && tx <= dragState.startBuildW) { rightEdge = tx; vGuides.push(tx); break; } }
        nextW = Math.max(4, rightEdge - nextX);
      } else if (dragState.edge === 'left') {
        const rightEdge = dragState.startXFt + dragState.startWFt;
        let leftEdge = Math.max(0, Math.min(rightEdge - 4, roundHalf(dragState.startXFt + rawDxFt)));
        for (const tx of xs) { if (Math.abs(leftEdge - tx) <= SNAP_TOL && tx >= 0 && tx <= rightEdge - 4) { leftEdge = tx; vGuides.push(tx); break; } }
        nextX = leftEdge; nextW = Math.max(4, rightEdge - leftEdge);
      } else if (dragState.edge === 'bottom') {
        let botEdge = Math.max(nextY + 4, Math.min(dragState.startBuildH, roundHalf(dragState.startYFt + dragState.startHFt + rawDyFt)));
        for (const ty of ys) { if (Math.abs(botEdge - ty) <= SNAP_TOL && ty >= nextY + 4 && ty <= dragState.startBuildH) { botEdge = ty; hGuides.push(ty); break; } }
        nextH = Math.max(4, botEdge - nextY);
      } else if (dragState.edge === 'top') {
        const botEdge = dragState.startYFt + dragState.startHFt;
        let topEdge = Math.max(0, Math.min(botEdge - 4, roundHalf(dragState.startYFt + rawDyFt)));
        for (const ty of ys) { if (Math.abs(topEdge - ty) <= SNAP_TOL && ty >= 0 && ty <= botEdge - 4) { topEdge = ty; hGuides.push(ty); break; } }
        nextY = topEdge; nextH = Math.max(4, botEdge - topEdge);
      }

      setSnapGuides({ v: vGuides, h: hGuides });
      const liveZone = zoneFromCenterPct(((nextX + nextW / 2) / dragState.startBuildW) * 100, ((nextY + nextH / 2) / dragState.startBuildH) * 100);
      onUpdateRooms({
        ...dragState.freezeMap,
        [dragState.roomId]: {
          customX: roundHalf(nextX), customY: roundHalf(nextY), customW: roundHalf(nextW), customH: roundHalf(nextH),
          length: Math.max(4, Math.round(nextW)), breadth: Math.max(4, Math.round(nextH)), zone: liveZone,
        },
      });
    }
  };

  const endDrag = () => {
    if (dragState && dragState.type === 'room-move' && swapTargetId && onUpdateRooms) {
      const origA = dragState.allSnap[dragState.roomId];
      const origB = dragState.allSnap[swapTargetId];
      if (origA && origB) {
        const zoneA = zoneFromCenterPct(((origB.x + origB.w / 2) / dragState.startBuildW) * 100, ((origB.y + origB.h / 2) / dragState.startBuildH) * 100);
        const zoneB = zoneFromCenterPct(((origA.x + origA.w / 2) / dragState.startBuildW) * 100, ((origA.y + origA.h / 2) / dragState.startBuildH) * 100);
        onUpdateRooms({
          ...dragState.freezeMap,
          [dragState.roomId]: { customX: origB.x, customY: origB.y, customW: origB.w, customH: origB.h, length: Math.max(4, Math.round(origB.w)), breadth: Math.max(4, Math.round(origB.h)), zone: zoneA },
          [swapTargetId]: { customX: origA.x, customY: origA.y, customW: origA.w, customH: origA.h, length: Math.max(4, Math.round(origA.w)), breadth: Math.max(4, Math.round(origA.h)), zone: zoneB },
        });
      }
    }
    setSnapGuides({ v: [], h: [] });
    setSwapTargetId(null);
    if (dragState) setDragState(null);
  };

  moveHandlerRef.current = handlePointerMove;
  endHandlerRef.current = endDrag;
  keyActionRef.current = { rotate: rotateSelected, del: deleteSelected };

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
      const scale = 2.5;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(svgW * scale);
      canvas.height = Math.round(svgH * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${String(clientName || 'Astrojit').replace(/\s+/g, '_')}_Vastu_Blueprint_${nFt}x${eFt}.png`;
      a.click();
    };
    img.src = url;
  };

  const handlePrintA3Landscape = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const win = window.open('', '_blank', 'width=1200,height=850');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Astrojit Vastu Blueprint — A3 Landscape</title>
      <style>
        @page { size: A3 landscape; margin: 8mm; }
        body { margin: 0; background: #FFFDF8; font-family: 'Segoe UI', 'Nirmala UI', sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; }
        svg { width: 100%; max-width: 400mm; height: auto; }
        .no-print { display: none !important; }
      </style></head><body>${svgStr}<script>setTimeout(()=>{window.print();}, 350);</script></body></html>`);
    win.document.close();
  };

  // Helper to render 4-side edge handles on Portico / Parking / External Stairs
  const renderSiteBoxEdgeHandles = (box) => {
    const isSel = selectedSiteBoxKey === box.key;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    return (
      <g className="no-print">
        {[
          { edge: 'left',   x1: box.x,         y1: box.y + 3,         x2: box.x,         y2: box.y + box.h - 3, cursor: 'ew-resize', hx: box.x,         hy: cy },
          { edge: 'right',  x1: box.x + box.w, y1: box.y + 3,         x2: box.x + box.w, y2: box.y + box.h - 3, cursor: 'ew-resize', hx: box.x + box.w, hy: cy },
          { edge: 'top',    x1: box.x + 3,     y1: box.y,             x2: box.x + box.w - 3, y2: box.y,         cursor: 'ns-resize', hx: cx,            hy: box.y },
          { edge: 'bottom', x1: box.x + 3,     y1: box.y + box.h,     x2: box.x + box.w - 3, y2: box.y + box.h, cursor: 'ns-resize', hx: cx,            hy: box.y + box.h },
        ].map((ed) => {
          const ek = `sb-${box.key}-${ed.edge}`;
          const isHot = hoverId === ek || (dragState?.boxKey === box.key && dragState?.edge === ed.edge);
          return (
            <g key={ed.edge}>
              <line
                x1={ed.x1} y1={ed.y1} x2={ed.x2} y2={ed.y2}
                stroke={isHot ? '#F59E0B' : 'transparent'} strokeWidth="7" opacity={isHot ? 0.85 : 1}
                style={{ cursor: ed.cursor }}
                onMouseEnter={() => setHoverId(ek)} onMouseLeave={() => setHoverId(null)}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: box.key });
                  startDrag(e, { type: 'sitebox-edge', boxKey: box.key, edge: ed.edge, startXFt: box.xFt, startYFt: box.yFt, startWFt: box.wFt, startHFt: box.hFt });
                }}
              />
              {(isSel || isHot) && (
                <circle cx={ed.hx} cy={ed.hy} r={isHot ? 4.8 : 3.4} fill="#D97706" stroke="#FFFFFF" strokeWidth="1.2" pointerEvents="none" />
              )}
            </g>
          );
        })}
      </g>
    );
  };

  // Resolve Selected Item for Inspector Bar
  const selectedRoomObj = selectedRoomId ? resolvedRooms.find((r) => r.id === selectedRoomId) : null;
  const selectedOpeningObj = selectedOpeningId ? openings.find((o) => o.id === selectedOpeningId) : null;
  const selectedPropObj = selectedPropId ? propsList.find((pr) => pr.id === selectedPropId) : null;
  const selectedSubLineObj = selectedSubLineId ? subLines.find((sl) => sl.id === selectedSubLineId) : null;
  const selectedSiteBoxObj =
    selectedSiteBoxKey === 'portico' ? porticoRect
    : selectedSiteBoxKey === 'parking' ? parkingRect
    : selectedSiteBoxKey === 'extStair' ? extStairRect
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
                    { k: 'columns',      lbl: 'RCC Columns (9"×9")' },
                    { k: 'dimensions',   lbl: 'Outer Dimension Lines' },
                    { k: 'doorsWin',     lbl: 'Doors & Windows' },
                    { k: 'furniture',    lbl: 'Furniture & Landscape' },
                    { k: 'electrical',   lbl: 'Electrical Wiring' },
                    { k: 'plumbing',     lbl: 'Plumbing & Drainage' },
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
            <div className="grid grid-cols-3 gap-1 bg-white dark:bg-stone-950 p-1 rounded-lg border border-stone-200 dark:border-stone-800">
              {[
                { id: 'build', label: isTa ? 'அமைப்பு' : 'Build', Icon: Home },
                { id: 'furniture', label: isTa ? 'வாஸ்து' : 'Vastu', Icon: Sofa },
                { id: 'mep', label: isTa ? 'குழாய்' : 'MEP', Icon: Wrench },
              ].map((t) => (
                <button key={t.id} type="button" onClick={() => setToolTab(t.id)}
                  className={`py-1 px-1 rounded-md text-[9.5px] font-black flex flex-col items-center gap-0.5 cursor-pointer transition ${toolTab === t.id ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600 dark:text-stone-400 hover:bg-amber-50'}`}>
                  <t.Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Tool Tiles */}
            {toolTab === 'build' && (
              <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-2 gap-1.5">
                {onAddCustomRoom && (
                  <>
                    <button type="button" onClick={() => { onBeforeCommit?.(); const id = onAddCustomRoom('room'); if (id) setSelection({ kind: 'room', id }); }}
                      className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-amber-50 border border-amber-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer transition shadow-2xs">
                      <Home className="w-4 h-4 text-amber-600" /><span>{isTa ? '+ அறை' : '+ Room'}</span>
                    </button>
                    <button type="button" onClick={() => { onBeforeCommit?.(); const id = onAddCustomRoom('bath'); if (id) setSelection({ kind: 'room', id }); }}
                      className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-pink-50 border border-pink-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-pink-900 dark:text-pink-200 cursor-pointer transition shadow-2xs">
                      <Bath className="w-4 h-4 text-pink-600" /><span>{isTa ? '+ பாத்' : '+ Bath'}</span>
                    </button>
                  </>
                )}
                <button type="button" onClick={() => addOpening('door')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-rose-50 border border-rose-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-rose-900 dark:text-rose-200 cursor-pointer transition shadow-2xs">
                  <DoorOpen className="w-4 h-4 text-rose-600" /><span>{isTa ? '+ கதவு' : '+ Door'}</span>
                </button>
                <button type="button" onClick={() => addOpening('window')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-sky-50 border border-sky-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-sky-900 dark:text-sky-200 cursor-pointer transition shadow-2xs">
                  <Square className="w-4 h-4 text-sky-600" /><span>{isTa ? '+ ஜன்னல்' : '+ Window'}</span>
                </button>
                <button type="button" onClick={() => addOpening('ventilator')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-teal-50 border border-teal-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-teal-900 dark:text-teal-200 cursor-pointer transition shadow-2xs">
                  <Wind className="w-4 h-4 text-teal-600" /><span>{isTa ? '+ வென்ட்' : '+ Vent'}</span>
                </button>
                <button type="button" onClick={() => addSubLine('wall')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-stone-100 border border-slate-400 flex flex-col items-center gap-1 text-[10px] font-bold text-slate-800 dark:text-stone-200 cursor-pointer transition shadow-2xs">
                  <Columns3 className="w-4 h-4 text-slate-700" /><span>{isTa ? '+ சுவர்' : '+ Wall 4.5"'}</span>
                </button>
                <button type="button" onClick={() => addProp('pillar')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-stone-100 border border-slate-500 flex flex-col items-center gap-1 text-[10px] font-bold text-slate-900 dark:text-stone-200 cursor-pointer transition shadow-2xs">
                  <Square className="w-4 h-4 text-slate-900 fill-slate-700" /><span>{isTa ? '+ தூண்' : '+ Pillar 9"'}</span>
                </button>
                <button type="button" onClick={() => addProp('label')}
                  className="p-2 rounded-xl bg-white dark:bg-stone-950 hover:bg-emerald-50 border border-emerald-300/80 flex flex-col items-center gap-1 text-[10px] font-bold text-emerald-900 dark:text-emerald-200 cursor-pointer transition shadow-2xs">
                  <Tag className="w-4 h-4 text-emerald-600" /><span>{isTa ? '+ குறிப்பு' : '+ Label'}</span>
                </button>
              </div>
            )}

            {toolTab === 'furniture' && (
              <div className="grid grid-cols-3 sm:grid-cols-5 xl:grid-cols-2 gap-1.5">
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
                  <button key={item.k} type="button" onClick={() => addProp(item.k)}
                    className={`p-1.5 rounded-xl border text-[9.5px] font-bold hover:brightness-95 cursor-pointer transition text-center ${item.col}`}>
                    + {isTa ? item.ta : item.en}
                  </button>
                ))}
              </div>
            )}

            {toolTab === 'mep' && (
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
              showMep={showWiring}
              clientName={clientName}
              onUpdateRooms={onUpdateRooms}
              onAddCustomRoom={onAddCustomRoom}
              onDuplicateRoom={onDuplicateRoom}
              onDeleteRoom={onDeleteRoom}
              onBeforeCommit={onBeforeCommit}
            />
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
                    ? { width: 'auto', height: '100%', maxHeight: '100%', maxWidth: '100%', cursor: measureMode ? 'crosshair' : undefined }
                    : { width: `${Math.round(zoom * 100)}%`, maxWidth: zoom <= 1 ? '100%' : 'none', cursor: measureMode ? 'crosshair' : undefined }
                  : undefined
              }
              className="mx-auto block touch-none rounded-lg shadow-sm"
              xmlns="http://www.w3.org/2000/svg"
              onClick={(e) => {
                if (measureMode) {
                  const pt = clientToSvg(e.clientX, e.clientY);
                  setMeasurePts((prev) => (prev.length >= 2 ? [pt] : [...prev, pt]));
                  return;
                }
                setSelection(null);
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
          <text x="20" y="35" fontSize="8.6" fontWeight="600" fill="#64748B" fontFamily="Segoe UI, Nirmala UI, sans-serif">
            {`${buildingStatus === 'old' ? (isTa ? 'பழைய கட்டிடம்' : 'Old') : (isTa ? 'புதிய கட்டிடம்' : 'New')}${propertyTypeLabel ? ` (${propertyTypeLabel})` : ''} • Plot N:${nFt}' S:${sFt}' E:${eFt}' W:${wFt}' • Build ${buildW}'×${buildH}' (H:${floorHeight}') • Facing:${facingDir}${porticoRect ? ` • Portico:${porticoRect.dir}(${porticoRect.dimText})` : ''}${parkingRect ? ` • Park:${parkingRect.dir}(${parkingRect.dimText})` : ''}`}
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

          {/* Built-Up House Footprint Shell (9" Double-Line Masonry Wall when Masonry Layer ON) */}
          {layers.masonryWalls ? (
            <g pointerEvents="none">
              <rect x={bX - 3.2} y={bY - 3.2} width={bRectW + 6.4} height={bRectH + 6.4} fill="#1E293B" />
              <rect x={bX} y={bY} width={bRectW} height={bRectH} fill="#FFFFFF" stroke="#0F2340" strokeWidth="1.2" />
            </g>
          ) : (
            <rect x={bX} y={bY} width={bRectW} height={bRectH} fill="#FFFFFF" stroke="#0F2340" strokeWidth="2.4" />
          )}

          {/* Outer Engineering Dimension Chains (Top & Left Built-Up Span with Architectural Tick Marks) */}
          {layers.dimensions && (
            <g pointerEvents="none">
              {/* Top Horizontal Built-Up Dimension Chain */}
              <line x1={bX} y1={bY - 12} x2={bX + bRectW} y2={bY - 12} stroke="#0F2340" strokeWidth="0.9" />
              <line x1={bX} y1={bY - 15} x2={bX} y2={bY - 9} stroke="#0F2340" strokeWidth="1.1" />
              <line x1={bX + bRectW} y1={bY - 15} x2={bX + bRectW} y2={bY - 9} stroke="#0F2340" strokeWidth="1.1" />
              <rect x={bX + bRectW / 2 - 22} y={bY - 17} width="44" height="10" rx="2" fill="#FFFDF8" />
              <text x={bX + bRectW / 2} y={bY - 9.8} textAnchor="middle" fontSize="6.8" fontWeight="900" fill="#0F2340">{`${buildW}'-0"`}</text>
              {/* Left Vertical Built-Up Dimension Chain */}
              <line x1={bX - 11} y1={bY} x2={bX - 11} y2={bY + bRectH} stroke="#0F2340" strokeWidth="0.9" />
              <line x1={bX - 14} y1={bY} x2={bX - 8} y2={bY} stroke="#0F2340" strokeWidth="1.1" />
              <line x1={bX - 14} y1={bY + bRectH} x2={bX - 8} y2={bY + bRectH} stroke="#0F2340" strokeWidth="1.1" />
              <text x={bX - 15} y={bY + bRectH / 2} textAnchor="middle" fontSize="6.8" fontWeight="900" fill="#0F2340" transform={`rotate(-90 ${bX - 15} ${bY + bRectH / 2})`}>{`${buildH}'-0"`}</text>
            </g>
          )}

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
                const gx = bX + (typeof gb.customX === 'number' ? gb.customX * pxPerFt : (gb.x / 100) * bRectW);
                const gy = bY + (typeof gb.customY === 'number' ? gb.customY * pxPerFt : (gb.y / 100) * bRectH);
                const gw = typeof gb.customW === 'number' ? gb.customW * pxPerFt : (gb.w / 100) * bRectW;
                const gh = typeof gb.customH === 'number' ? gb.customH * pxPerFt : (gb.h / 100) * bRectH;
                return (
                  <g key={`ghost-${gb.id}`}>
                    <rect x={gx} y={gy} width={gw} height={gh} fill="none" stroke="#4F46E5" strokeWidth="1.4" strokeDasharray="4 3" />
                    <text x={gx + gw / 2} y={gy + gh - 4} textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#4338CA">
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

          {/* Interior Rooms (Including User-Added Custom Rooms & Baths!) */}
          {orderedRooms.map((rm) => {
            const { rx, ry, rw, rh } = rm;
            const cx = rx + rw / 2;
            const cy = ry + rh / 2;
            const label = isTa ? rm.ta : rm.en;
            const isSelected = selectedRoomId === rm.id;
            const isDraggingThis = dragState?.roomId === rm.id;
            const isSwapTarget = swapTargetId === rm.id;
            const isShortBox = rh < 52;
            const isNarrowBox = rw < 95;
            const titleY = isShortBox ? ry + Math.min(rh * 0.56, 25) : cy - 3;
            const dimY = isShortBox ? ry + Math.min(rh * 0.82, 36) : cy + 10;

            return (
              <g key={rm.id} onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'room', id: rm.id }); }}>
                <rect
                  x={rx} y={ry} width={rw} height={rh}
                  fill={rm.color || '#F8FAFC'}
                  fillOpacity={isDraggingThis ? 0.85 : isSelected ? 0.96 : 0.92}
                  stroke={isSwapTarget ? '#059669' : isSelected || isDraggingThis ? '#D97706' : (rm.border || '#334155')}
                  strokeWidth={isSwapTarget ? 3 : isSelected || isDraggingThis ? 2.5 : 1.5}
                  strokeDasharray={isSwapTarget ? '5 3' : undefined}
                  style={{ cursor: 'move' }}
                  onPointerDown={(e) => {
                    setSelection({ kind: 'room', id: rm.id });
                    startDrag(e, { type: 'room-move', roomId: rm.id, startXFt: rm.xFt, startYFt: rm.yFt, startWFt: rm.wFt, startHFt: rm.hFt });
                  }}
                />
                {isSwapTarget && (
                  <g pointerEvents="none">
                    <rect x={cx - 32} y={ry + 4} width="64" height="14" rx="4" fill="#059669" />
                    <text x={cx} y={ry + 13.5} textAnchor="middle" fontSize="7.2" fontWeight="900" fill="#FFFFFF">{isTa ? '⇄ இடமாற்று' : '⇄ Drop to Swap'}</text>
                  </g>
                )}
                {rw >= 50 && rh >= 30 && !isSwapTarget && (
                  <g pointerEvents="none">
                    <rect x={rx + 3.5} y={ry + 3} width="26" height="11" rx="2.5" fill="#0F2340" opacity="0.86" />
                    <text x={rx + 16.5} y={ry + 10.5} textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#FDE68A">{rm.liveZone}</text>
                    <circle cx={rx + rw - 9} cy={ry + 8.5} r="5.2" fill={rm.manaiyadiGood ? '#059669' : '#D97706'} />
                    <text x={rx + rw - 9} y={ry + 11} textAnchor="middle" fontSize="6.8" fontWeight="900" fill="#FFFFFF">{rm.manaiyadiGood ? '✓' : '!'}</text>
                  </g>
                )}
                <text x={cx} y={titleY} textAnchor="middle" fontSize={isNarrowBox || isShortBox ? '7.5' : '9.2'} fontWeight="900" fill="#0F172A" fontFamily="Segoe UI, Nirmala UI, sans-serif" pointerEvents="none">{label}</text>
                <text x={cx} y={dimY} textAnchor="middle" fontSize={isNarrowBox || isShortBox ? '6.9' : '8'} fontWeight="800" fill="#334155" pointerEvents="none">{`${rm.length}' × ${rm.breadth}'`}</text>
                {isDraggingThis && (
                  <g pointerEvents="none">
                    <rect x={cx - 38} y={Math.max(plotY - 14, ry - 18)} width="76" height="15" rx="4" fill="#0F2340" />
                    <text x={cx} y={Math.max(plotY - 4, ry - 8)} textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#FDE68A">{`${rm.length}' × ${rm.breadth}' (${rm.liveZone})`}</text>
                  </g>
                )}
                <g className="no-print">
                  {[
                    { edge: 'left',   x1: rx,      y1: ry + 4,      x2: rx,      y2: ry + rh - 4, cursor: 'ew-resize', hx: rx,      hy: cy },
                    { edge: 'right',  x1: rx + rw, y1: ry + 4,      x2: rx + rw, y2: ry + rh - 4, cursor: 'ew-resize', hx: rx + rw, hy: cy },
                    { edge: 'top',    x1: rx + 4,  y1: ry,          x2: rx + rw - 4, y2: ry,      cursor: 'ns-resize', hx: cx,      hy: ry },
                    { edge: 'bottom', x1: rx + 4,  y1: ry + rh,     x2: rx + rw - 4, y2: ry + rh, cursor: 'ns-resize', hx: cx,      hy: ry + rh },
                  ].map((ed) => {
                    const edgeKey = `${rm.id}-${ed.edge}`;
                    const isEdgeHot = hoverId === edgeKey || (dragState?.roomId === rm.id && dragState?.edge === ed.edge);
                    return (
                      <g key={ed.edge}>
                        <line x1={ed.x1} y1={ed.y1} x2={ed.x2} y2={ed.y2} stroke={isEdgeHot ? '#F59E0B' : 'transparent'} strokeWidth="7" opacity={isEdgeHot ? 0.85 : 1} style={{ cursor: ed.cursor }} onMouseEnter={() => setHoverId(edgeKey)} onMouseLeave={() => setHoverId(null)}
                          onPointerDown={(e) => {
                            setSelection({ kind: 'room', id: rm.id });
                            startDrag(e, { type: 'room-edge', roomId: rm.id, edge: ed.edge, startXFt: rm.xFt, startYFt: rm.yFt, startWFt: rm.wFt, startHFt: rm.hFt });
                          }}
                        />
                        {(isSelected || isEdgeHot) && (
                          <circle cx={ed.hx} cy={ed.hy} r={isEdgeHot ? 5 : 3.6} fill="#D97706" stroke="#FFFFFF" strokeWidth="1.3" pointerEvents="none" />
                        )}
                      </g>
                    );
                  })}
                </g>
              </g>
            );
          })}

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

          {/* 4-SIDE ADJUSTABLE PORTICO */}
          {porticoRect && (
            <g onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'sitebox', id: 'portico' }); }}>
              <rect x={porticoRect.x} y={porticoRect.y} width={porticoRect.w} height={porticoRect.h}
                fill="#FEF9C3" fillOpacity="0.95" stroke={selectedSiteBoxKey === 'portico' ? '#D97706' : '#B45309'}
                strokeWidth={selectedSiteBoxKey === 'portico' ? 2.4 : 1.6} strokeDasharray="4 2" rx="2" style={{ cursor: 'move' }}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: 'portico' });
                  startDrag(e, { type: 'sitebox-drag', boxKey: 'portico', startXFt: porticoRect.xFt, startYFt: porticoRect.yFt, startWFt: porticoRect.wFt, startHFt: porticoRect.hFt });
                }}
              />
              <rect x={porticoRect.x + 2} y={porticoRect.y + 2} width="3.5" height="3.5" fill="#92400E" pointerEvents="none" />
              <rect x={porticoRect.x + porticoRect.w - 5.5} y={porticoRect.y + 2} width="3.5" height="3.5" fill="#92400E" pointerEvents="none" />
              <rect x={porticoRect.x + 2} y={porticoRect.y + porticoRect.h - 5.5} width="3.5" height="3.5" fill="#92400E" pointerEvents="none" />
              <rect x={porticoRect.x + porticoRect.w - 5.5} y={porticoRect.y + porticoRect.h - 5.5} width="3.5" height="3.5" fill="#92400E" pointerEvents="none" />
              <text x={porticoRect.x + porticoRect.w / 2} y={porticoRect.y + porticoRect.h / 2 - 1} textAnchor="middle" fontSize="6.7" fontWeight="900" fill="#78350F" pointerEvents="none">{`${porticoRect.label} (${porticoRect.dir})`}</text>
              <text x={porticoRect.x + porticoRect.w / 2} y={porticoRect.y + porticoRect.h / 2 + 8} textAnchor="middle" fontSize="6.1" fontWeight="800" fill="#92400E" pointerEvents="none">{porticoRect.dimText}</text>
              {renderSiteBoxEdgeHandles(porticoRect)}
            </g>
          )}

          {/* 4-SIDE ADJUSTABLE PARKING */}
          {parkingRect && (
            <g onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'sitebox', id: 'parking' }); }}>
              <rect x={parkingRect.x} y={parkingRect.y} width={parkingRect.w} height={parkingRect.h}
                fill="#E2E8F0" fillOpacity="0.95" stroke={selectedSiteBoxKey === 'parking' ? '#D97706' : '#475569'}
                strokeWidth={selectedSiteBoxKey === 'parking' ? 2.4 : 1.6} strokeDasharray="5 3" rx="3" style={{ cursor: 'move' }}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: 'parking' });
                  startDrag(e, { type: 'sitebox-drag', boxKey: 'parking', startXFt: parkingRect.xFt, startYFt: parkingRect.yFt, startWFt: parkingRect.wFt, startHFt: parkingRect.hFt });
                }}
              />
              <text x={parkingRect.x + parkingRect.w / 2} y={parkingRect.y + parkingRect.h / 2 - 1} textAnchor="middle" fontSize="6.7" fontWeight="900" fill="#0F172A" pointerEvents="none">{`${parkingRect.label} (${parkingRect.dir})`}</text>
              <text x={parkingRect.x + parkingRect.w / 2} y={parkingRect.y + parkingRect.h / 2 + 8} textAnchor="middle" fontSize="6.1" fontWeight="800" fill="#334155" pointerEvents="none">{parkingRect.dimText}</text>
              {renderSiteBoxEdgeHandles(parkingRect)}
            </g>
          )}

          {/* 4-SIDE ADJUSTABLE EXTERNAL STAIRS */}
          {extStairRect && (
            <g onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'sitebox', id: 'extStair' }); }}>
              <rect x={extStairRect.x} y={extStairRect.y} width={extStairRect.w} height={extStairRect.h}
                fill="#F1F5F9" fillOpacity="0.96" stroke={selectedSiteBoxKey === 'extStair' ? '#D97706' : '#1E293B'}
                strokeWidth={selectedSiteBoxKey === 'extStair' ? 2.4 : 1.6} rx="2" style={{ cursor: 'move' }}
                onPointerDown={(e) => {
                  setSelection({ kind: 'sitebox', id: 'extStair' });
                  startDrag(e, { type: 'sitebox-drag', boxKey: 'extStair', startXFt: extStairRect.xFt, startYFt: extStairRect.yFt, startWFt: extStairRect.wFt, startHFt: extStairRect.hFt });
                }}
              />
              {[0.18, 0.34, 0.5, 0.66, 0.82].map((f, i) =>
                extStairRect.isVert
                  ? <line key={i} x1={extStairRect.x} y1={extStairRect.y + extStairRect.h * f} x2={extStairRect.x + extStairRect.w} y2={extStairRect.y + extStairRect.h * f} stroke="#94A3B8" strokeWidth="0.9" pointerEvents="none" />
                  : <line key={i} x1={extStairRect.x + extStairRect.w * f} y1={extStairRect.y} x2={extStairRect.x + extStairRect.w * f} y2={extStairRect.y + extStairRect.h} stroke="#94A3B8" strokeWidth="0.9" pointerEvents="none" />
              )}
              <rect x={extStairRect.x + extStairRect.w / 2 - 26} y={extStairRect.y + extStairRect.h / 2 - 6} width="52" height="12" rx="2" fill="#FFFFFF" fillOpacity="0.9" pointerEvents="none" />
              <text x={extStairRect.x + extStairRect.w / 2} y={extStairRect.y + extStairRect.h / 2 + 2.5} textAnchor="middle" fontSize="6" fontWeight="900" fill="#0F172A" pointerEvents="none">{`${extStairRect.label} (${extStairRect.dir})`}</text>
              {renderSiteBoxEdgeHandles(extStairRect)}
            </g>
          )}

          {/* EDITABLE DOORS (4-WAY), WINDOWS & VENTILATORS */}
          {openings.map((op) => {
            const ox = bX + (op.xPct / 100) * bRectW;
            const oy = bY + (op.yPct / 100) * bRectH;
            const isSel = selectedOpeningId === op.id;
            const isH = op.orient !== 'V';
            return (
              <g key={op.id} transform={`translate(${ox}, ${oy})`} style={{ cursor: 'move' }}
                onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'opening', id: op.id }); }}
                onPointerDown={(e) => { setSelection({ kind: 'opening', id: op.id }); startDrag(e, { type: 'opening-drag', openingId: op.id }); }}>
                {op.kind === 'door' && (() => {
                  const dDir = typeof op.dir === 'number' ? op.dir : (op.orient === 'V' ? 1 : 0);
                  const angle = dDir * 90;
                  return (
                    <g transform={`rotate(${angle})`}>
                      <rect x="-11" y="-3.5" width="22" height="7" rx="1.5" fill="#B91C1C" stroke={isSel ? '#F59E0B' : '#FFFFFF'} strokeWidth={isSel ? 2 : 1} />
                      <line x1="-10" y1="3" x2="-10" y2="17" stroke="#B91C1C" strokeWidth="1.8" />
                      <path d="M -10 17 A 16 16 0 0 0 10 3" fill="none" stroke="#B91C1C" strokeWidth="1.2" strokeDasharray="2.2 1.5" />
                      <text x="0" y="2" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#FFFFFF" pointerEvents="none" transform={`rotate(${-angle})`}>D</text>
                    </g>
                  );
                })()}
                {op.kind === 'window' && (
                  <g>
                    <rect x={isH ? -13 : -4} y={isH ? -4 : -13} width={isH ? 26 : 8} height={isH ? 8 : 26} rx="1.5" fill="#E0F2FE" stroke={isSel ? '#D97706' : '#0284C7'} strokeWidth={isSel ? 2.2 : 1.5} />
                    <line x1={isH ? -11 : 0} y1={isH ? 0 : -11} x2={isH ? 11 : 0} y2={isH ? 0 : 11} stroke="#0284C7" strokeWidth="1.1" />
                    <text x="0" y={isH ? -6.5 : 2} textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#0369A1" pointerEvents="none">W</text>
                  </g>
                )}
                {op.kind === 'ventilator' && (
                  <g>
                    <rect x={isH ? -8 : -3.5} y={isH ? -3.5 : -8} width={isH ? 16 : 7} height={isH ? 7 : 16} rx="1.5" fill="#CCFBF1" stroke={isSel ? '#D97706' : '#0D9488'} strokeWidth={isSel ? 2 : 1.4} />
                    <text x="0" y="2" textAnchor="middle" fontSize="5.5" fontWeight="900" fill="#0F766E" pointerEvents="none">V</text>
                  </g>
                )}
              </g>
            );
          })}

          {/* AUTO-GENERATED RCC STRUCTURAL COLUMNS (9"×9", Avoiding Central Brahmasthanam!) */}
          {layers.columns && (() => {
            const colXs = [bX, bX + bRectW * 0.33, bX + bRectW * 0.67, bX + bRectW];
            const colYs = [bY, bY + bRectH * 0.35, bY + bRectH * 0.68, bY + bRectH];
            const bCx = bX + bRectW / 2;
            const bCy = bY + bRectH / 2;
            const ptsArr = [];
            colXs.forEach((cx, ix) => {
              colYs.forEach((cy, iy) => {
                // Keep central Brahmasthanam 100% column-free!
                const distFromCenter = Math.hypot(cx - bCx, cy - bCy);
                if (ix > 0 && ix < 3 && iy > 0 && iy < 3 && distFromCenter < Math.min(bRectW, bRectH) * 0.24) return;
                ptsArr.push({ x: cx, y: cy, key: `col-${ix}-${iy}` });
              });
            });
            return (
              <g pointerEvents="none">
                {ptsArr.map((cp) => (
                  <rect key={cp.key} x={cp.x - 3.2} y={cp.y - 3.2} width="6.4" height="6.4" fill="#0F172A" stroke="#F8FAFC" strokeWidth="0.6" />
                ))}
              </g>
            );
          })()}

          {/* CARS, BIKES, FURNITURE, RCC PILLARS & LANDSCAPE SYMBOLS */}
          {layers.furniture && propsList.map((pr) => {
            const px = plotX + (pr.xPct / 100) * plotRectW;
            const py = plotY + (pr.yPct / 100) * plotRectH;
            const isSel = selectedPropId === pr.id;
            const rot = pr.rot || 0;
            return (
              <g key={pr.id} transform={`translate(${px}, ${py})`} style={{ cursor: 'move' }}
                onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'prop', id: pr.id }); }}
                onPointerDown={(e) => { setSelection({ kind: 'prop', id: pr.id }); startDrag(e, { type: 'prop-drag', propId: pr.id }); }}>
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

          {/* MAIN PERIMETER + USER-ADDED SUB-WIRING, SUB-PLUMBING & FREEHAND 4.5" PARTITION WALLS */}
          {(showWiring || subLines.some((s) => s.lineType === 'wall')) && (
            <g>
              {layers.electrical && (sheetMode === 'all' || sheetMode === 'electrical') && (
              <>
              <path d={`M ${dbPt.x} ${dbPt.y} L ${elecNodePt.x} ${dbPt.y} L ${elecNodePt.x} ${elecNodePt.y} L ${bX + 8} ${elecNodePt.y} L ${bX + 8} ${bY + bRectH - 8}`} fill="none" stroke="#EA580C" strokeWidth="1.4" strokeDasharray="5 3" opacity="0.82" pointerEvents="none" />
              {/* Room-by-Room Electrical Symbols (Ceiling Fan ⊗, LED Light ☀, 16A AC/Geyser/Kitchen Power Circuits) */}
              {resolvedRooms.map((rm) => {
                const key = `${rm.id} ${rm.en}`.toLowerCase();
                const isHeavy16A = /kitchen|master|bed|bath|toilet/.test(key);
                const hasFan = !/bath|toilet|puja|stair/.test(key);
                const rCx = rm.rx + rm.rw / 2;
                const rCy = rm.ry + rm.rh / 2;
                const px16 = rm.rx + rm.rw - 12;
                const py16 = rm.ry + rm.rh - 9;
                return (
                  <g key={`mep-${rm.id}`} pointerEvents="none">
                    {/* Lighting/Fan Branch */}
                    {hasFan && rm.rw > 34 && rm.rh > 32 && (
                      <g transform={`translate(${rCx}, ${rm.ry + 12})`} opacity="0.72">
                        <circle cx="0" cy="0" r="4" fill="none" stroke="#D97706" strokeWidth="0.9" />
                        <line x1="-3" y1="-3" x2="3" y2="3" stroke="#D97706" strokeWidth="0.8" />
                        <line x1="3" y1="-3" x2="-3" y2="3" stroke="#D97706" strokeWidth="0.8" />
                      </g>
                    )}
                    {/* Dedicated 16A Heavy Power Circuit Point (4.0mm² Red) */}
                    {isHeavy16A && rm.rw > 30 && rm.rh > 26 && (
                      <g transform={`translate(${px16}, ${py16})`}>
                        <rect x="-10" y="-5" width="20" height="10" rx="2" fill="#FEF2F2" stroke="#DC2626" strokeWidth="0.9" />
                        <text x="0" y="2.2" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#B91C1C">16A</text>
                      </g>
                    )}
                  </g>
                );
              })}
              {/* Earth Pit Symbol (SE/E) */}
              {(activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && (
                <g transform={`translate(${dbPt.x + 28}, ${dbPt.y})`} pointerEvents="none">
                  <circle cx="0" cy="0" r="7" fill="#ECFDF5" stroke="#059669" strokeWidth="1.2" />
                  <text x="0" y="2" textAnchor="middle" fontSize="5" fontWeight="900" fill="#065F46">⏚ E</text>
                </g>
              )}
              </>
              )}
              {layers.plumbing && (sheetMode === 'all' || sheetMode === 'plumbing') && (activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && (
                <>
                  <path d={`M ${borePos.x} ${borePos.y} L ${sumpPos.x} ${sumpPos.y} L ${waterNodePt.x} ${waterNodePt.y} L ${waterNodePt.x} ${ohtPos.y} L ${ohtPos.x} ${ohtPos.y} L ${ohtPos.x} ${bY + bRectH - 5} L ${kCx} ${bY + bRectH - 5}`} fill="none" stroke="#0284C7" strokeWidth="1.4" strokeDasharray="4 3" opacity="0.82" pointerEvents="none" />
                  <path d={`M ${bX + 4} ${tCy} L ${drainNodePt.x} ${drainNodePt.y} L ${septicPos.x} ${septicPos.y}`} fill="none" stroke="#BE185D" strokeWidth="1.4" strokeDasharray="3 2" opacity="0.84" pointerEvents="none" />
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
                const isWall = sl.lineType === 'wall';
                const col = isWall ? '#1E293B' : sl.lineType === 'elec' ? '#EA580C' : sl.lineType === 'water' ? '#0284C7' : '#BE185D';
                const isSel = selectedSubLineId === sl.id;
                return (
                  <g key={sl.id} onClick={(e) => { e.stopPropagation(); setSelection({ kind: 'subline', id: sl.id }); }}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={isSel ? '#F59E0B' : col} strokeWidth={isWall ? 4.2 : isSel ? 2.8 : 1.8} strokeDasharray={isWall ? undefined : sl.lineType === 'drain' ? '3 2' : '5 3'} />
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

              {/* Main DB & Routing Waypoints */}
              <g transform={`translate(${dbPt.x}, ${dbPt.y})`} style={{ cursor: 'move' }} onPointerDown={(e) => startDrag(e, { type: 'wiring-node', nodeKey: 'db' })}>
                <rect x="-22" y="-7.5" width="44" height="14" rx="3" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1" />
                <text x="0" y="2" textAnchor="middle" fontSize="6.3" fontWeight="900" fill="#FFFFFF" pointerEvents="none">DB ✥</text>
              </g>
              <g className="no-print">
                <circle cx={elecNodePt.x} cy={elecNodePt.y} r="5.2" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1.4" style={{ cursor: 'move' }} onPointerDown={(e) => startDrag(e, { type: 'wiring-node', nodeKey: 'elecNode' })} />
                <circle cx={waterNodePt.x} cy={waterNodePt.y} r="5.2" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.4" style={{ cursor: 'move' }} onPointerDown={(e) => startDrag(e, { type: 'wiring-node', nodeKey: 'waterNode' })} />
                <circle cx={drainNodePt.x} cy={drainNodePt.y} r="5.2" fill="#BE185D" stroke="#FFFFFF" strokeWidth="1.4" style={{ cursor: 'move' }} onPointerDown={(e) => startDrag(e, { type: 'wiring-node', nodeKey: 'drainNode' })} />
              </g>
            </g>
          )}

          {/* DRAGGABLE UTILITIES: BORE, SUMP, SEPTIC (Ground/Stilt Only) & OHT (Ground/Terrace) */}
          {(activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && (
            <>
              <g transform={`translate(${borePos.x}, ${borePos.y})`}>
                <circle cx="0" cy="0" r="20" fill="transparent" pointerEvents="all" style={{ cursor: 'grab' }} onMouseEnter={() => setHoverId('util-borewell')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'utility-drag', utilKey: 'borewell' })} />
                {(hoverId === 'util-borewell' || dragState?.utilKey === 'borewell') && <circle cx="0" cy="0" r="18" fill="none" stroke="#D97706" strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" />}
                <circle cx="0" cy="0" r="14" fill={boreGood ? '#DBEAFE' : '#FEE2E2'} stroke={boreGood ? '#2563EB' : '#DC2626'} strokeWidth="1.8" pointerEvents="none" />
                <text x="0" y="1.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={boreGood ? '#1E40AF' : '#991B1B'} pointerEvents="none">BORE</text>
                <text x="0" y="8" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={boreGood ? '#1D4ED8' : '#B91C1C'} pointerEvents="none">{boreDir}</text>
              </g>
              <g transform={`translate(${sumpPos.x}, ${sumpPos.y})`}>
                <rect x="-24" y="-15" width="48" height="30" rx="5" fill="transparent" pointerEvents="all" style={{ cursor: 'grab' }} onMouseEnter={() => setHoverId('util-sump')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'utility-drag', utilKey: 'sump' })} />
                {(hoverId === 'util-sump' || dragState?.utilKey === 'sump') && <rect x="-22" y="-13" width="44" height="26" rx="4.5" fill="none" stroke="#D97706" strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" />}
                <rect x="-18" y="-10" width="36" height="20" rx="4" fill={sumpGood ? '#E0F2FE' : '#FEE2E2'} stroke={sumpGood ? '#0284C7' : '#DC2626'} strokeWidth="1.6" pointerEvents="none" />
                <text x="0" y="0.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={sumpGood ? '#0369A1' : '#991B1B'} pointerEvents="none">SUMP</text>
                <text x="0" y="7.5" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={sumpGood ? '#0284C7' : '#B91C1C'} pointerEvents="none">{sumpDir}</text>
              </g>
              <g transform={`translate(${septicPos.x}, ${septicPos.y})`}>
                <rect x="-24" y="-15" width="48" height="30" rx="5" fill="transparent" pointerEvents="all" style={{ cursor: 'grab' }} onMouseEnter={() => setHoverId('util-septic')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'utility-drag', utilKey: 'septic' })} />
                {(hoverId === 'util-septic' || dragState?.utilKey === 'septic') && <rect x="-22" y="-13" width="44" height="26" rx="4.5" fill="none" stroke="#D97706" strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" />}
                <rect x="-19" y="-10" width="38" height="20" rx="3.5" fill={septicGood ? '#FCE7F3' : '#FEE2E2'} stroke={septicGood ? '#BE185D' : '#DC2626'} strokeWidth="1.5" pointerEvents="none" />
                <text x="0" y="0.5" textAnchor="middle" fontSize="6" fontWeight="900" fill={septicGood ? '#9D174D' : '#991B1B'} pointerEvents="none">SEPTIC</text>
                <text x="0" y="7.5" textAnchor="middle" fontSize="5.2" fontWeight="800" fill={septicGood ? '#BE185D' : '#B91C1C'} pointerEvents="none">{septicDir}</text>
              </g>
            </>
          )}
          {(activeFloorPreset === 'ground' || activeFloorPreset === 'terrace') && (
            <g transform={`translate(${ohtPos.x}, ${ohtPos.y})`}>
              <rect x="-26" y="-13" width="52" height="24" rx="5" fill="transparent" pointerEvents="all" style={{ cursor: 'grab' }} onMouseEnter={() => setHoverId('util-oht')} onMouseLeave={() => setHoverId(null)} onPointerDown={(e) => startDrag(e, { type: 'utility-drag', utilKey: 'oht' })} />
              {(hoverId === 'util-oht' || dragState?.utilKey === 'oht') && <rect x="-25" y="-11" width="50" height="20" rx="4" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="3 2" pointerEvents="none" />}
              <rect x="-22" y="-8" width="44" height="14" rx="3" fill={ohtGood ? '#4C1D95' : '#B91C1C'} stroke="#FFFFFF" strokeWidth="1" pointerEvents="none" />
              <text x="0" y="1.8" textAnchor="middle" fontSize="6.3" fontWeight="800" fill="#EDE9FE" pointerEvents="none">{`OHT (${ohtDir})`}</text>
            </g>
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
            <text x="5" y="30.2" fontSize="5.6" fontWeight="800" fill="#B45309">
              {`PLOT: ${plan.plotArea} SQ.FT • BUILT: ${buildArea} SQ.FT • ASTROJIT`}
            </text>
          </g>

          {/* Bottom Legend Bar */}
          <g transform={`translate(18, ${svgH - 16})`}>
            <rect x="0" y="-9" width="9" height="9" rx="1.5" fill="#B91C1C" />
            <text x="12" y="-1.5" fontSize="7.4" fontWeight="800" fill="#0F172A">Door</text>
            <rect x="44" y="-9" width="11" height="7" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
            <text x="59" y="-1.5" fontSize="7.4" fontWeight="700" fill="#0F172A">Win</text>
            <line x1="86" y1="-5" x2="100" y2="-5" stroke="#EA580C" strokeWidth="2" strokeDasharray="4 2" />
            <text x="104" y="-1.5" fontSize="7.4" fontWeight="700" fill="#0F172A">Light (1.5mm²)</text>
            <rect x="174" y="-9" width="16" height="8" rx="1.5" fill="#FEF2F2" stroke="#DC2626" strokeWidth="1" />
            <text x="194" y="-1.5" fontSize="7.4" fontWeight="700" fill="#B91C1C">16A Power (4mm²)</text>
            <line x1="274" y1="-5" x2="288" y2="-5" stroke="#0284C7" strokeWidth="2" strokeDasharray="4 2" />
            <text x="292" y="-1.5" fontSize="7.4" fontWeight="700" fill="#0F172A">Water (1")</text>
            <line x1="342" y1="-5" x2="356" y2="-5" stroke="#BE185D" strokeWidth="2" strokeDasharray="3 2" />
            <text x="360" y="-1.5" fontSize="7.4" fontWeight="700" fill="#0F172A">Drain (4")</text>
          </g>
        </svg>
          </div>
          )}
          {!compactPrintOnly && (
            <div className="no-print mt-1.5 px-2.5 py-1 rounded-lg bg-stone-50 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-[9.5px] text-slate-500 dark:text-stone-400">
              <span>{isTa ? 'கிளிக்: தேர்வு • விளிம்பு இழு: அளவு மாற்று • மையம் இழு: நகர்த்து • R: திருப்பு • Del: நீக்கு' : 'Click: Select • Drag edges: Resize • Drag center: Move/Swap • R: Rotate • Del: Delete'}</span>
              {hasAnyCustom && onResetRoomLayout && (
                <button type="button" onClick={() => { onBeforeCommit?.(); setSelection(null); onResetRoomLayout(); }}
                  className="text-indigo-700 dark:text-indigo-300 font-black hover:underline inline-flex items-center gap-1 cursor-pointer">
                  <LayoutGrid className="w-3 h-3" /><span>{isTa ? 'சீரமைப்பு' : 'Auto-Arrange'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANE: LIVE CONTEXTUAL PROPERTIES INSPECTOR */}
        {!compactPrintOnly && (
          <div className="no-print bg-stone-50/90 dark:bg-stone-900/70 border border-stone-200/90 dark:border-stone-800 rounded-xl p-2.5 flex flex-col gap-2.5 overflow-y-auto text-[11px]">
            <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-1.5">
              <span className="font-black text-slate-800 dark:text-stone-100 uppercase text-[10px] inline-flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-amber-600" />
                <span>{selection ? (isTa ? 'பொருள் பண்புகள்' : 'Inspector') : (isTa ? 'தள அமைப்பு' : 'Floor Properties')}</span>
              </span>
              {selection && (
                <button type="button" onClick={() => setSelection(null)} className="text-[10px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer">
                  {isTa ? 'மூடு' : 'Done'}
                </button>
              )}
            </div>

            {/* Selected ROOM Inspector */}
            {selectedRoomObj && (
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'அறை பெயர்' : 'Room Name'}</label>
                  <input type="text" value={isTa ? selectedRoomObj.ta : selectedRoomObj.en}
                    onChange={(e) => { const v = e.target.value; onUpdateRooms?.({ [selectedRoomObj.id]: isTa ? { ta: v } : { en: v } }); }}
                    className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-bold text-slate-900 dark:text-stone-100" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'நீளம் (ft)' : 'Length (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { const v = Math.max(4, (Number(selectedRoomObj.length) || 6) - 1); onUpdateRooms?.({ [selectedRoomObj.id]: { length: v, customW: v } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="4" max="60" value={selectedRoomObj.length}
                        onChange={(e) => { const v = Math.max(4, Number(e.target.value) || 4); onUpdateRooms?.({ [selectedRoomObj.id]: { length: v, customW: v } }); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { const v = Math.min(60, (Number(selectedRoomObj.length) || 6) + 1); onUpdateRooms?.({ [selectedRoomObj.id]: { length: v, customW: v } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-500 mb-0.5">{isTa ? 'அகலம் (ft)' : 'Breadth (ft)'}</label>
                    <div className="flex items-center rounded-lg border border-stone-300 bg-white dark:bg-stone-950 overflow-hidden">
                      <button type="button" onClick={() => { const v = Math.max(4, (Number(selectedRoomObj.breadth) || 5) - 1); onUpdateRooms?.({ [selectedRoomObj.id]: { breadth: v, customH: v } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">−</button>
                      <input type="number" min="4" max="60" value={selectedRoomObj.breadth}
                        onChange={(e) => { const v = Math.max(4, Number(e.target.value) || 4); onUpdateRooms?.({ [selectedRoomObj.id]: { breadth: v, customH: v } }); }}
                        className="w-full py-1 text-xs font-black text-center bg-transparent focus:outline-none" />
                      <button type="button" onClick={() => { const v = Math.min(60, (Number(selectedRoomObj.breadth) || 5) + 1); onUpdateRooms?.({ [selectedRoomObj.id]: { breadth: v, customH: v } }); }}
                        className="px-1.5 py-1 hover:bg-stone-100 font-black text-slate-700 cursor-pointer">+</button>
                    </div>
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-between text-[10px]">
                  <span className="font-bold text-slate-600">{isTa ? 'மண்டலம்:' : 'Zone:'} <strong className="text-indigo-700">{selectedRoomObj.liveZone}</strong></span>
                  <span className={`font-black ${selectedRoomObj.manaiyadiGood ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {selectedRoomObj.manaiyadiGood ? 'Manaiyadi ✓' : 'Manaiyadi !'}
                  </span>
                </div>
                <div>
                  <label className="block text-[9.5px] font-bold text-slate-500 mb-1">{isTa ? 'அறை வண்ணம்' : 'Room Fill Color'}</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {ROOM_COLOR_SWATCHES.map((sw) => (
                      <button key={sw.name} type="button" title={sw.name}
                        onClick={() => onUpdateRooms?.({ [selectedRoomObj.id]: { color: sw.color, border: sw.border } })}
                        style={{ backgroundColor: sw.color, borderColor: sw.border }}
                        className={`h-6 rounded-lg border-2 cursor-pointer transition hover:scale-105 ${selectedRoomObj.color === sw.color ? 'ring-2 ring-indigo-500' : ''}`} />
                    ))}
                  </div>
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

            {/* Selected SITE BOX (Portico / Parking / Stairs) Inspector */}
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
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-900">
                  {selectedSiteBoxObj.dir} • {selectedSiteBoxObj.dimText}
                  <div className="text-[9.5px] font-normal text-amber-800 mt-0.5">
                    {isTa ? '4 பக்க விளிம்புகளையும் இழுத்து அளவு மாற்றலாம்.' : 'Drag all 4 edges on canvas to resize or move anywhere.'}
                  </div>
                </div>
              </div>
            )}

            {/* Selected PROP / OPENING / SUB-LINE Inspector */}
            {(selectedPropObj || selectedOpeningObj || selectedSubLineObj) && (
              <div className="space-y-2.5">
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

            {/* Default Floor Properties (When nothing is selected) */}
            {!selection && (
              <div className="space-y-2.5">
                <div className="p-2 rounded-lg bg-white dark:bg-stone-950 border border-stone-200 dark:border-stone-800">
                  <div className="text-[9.5px] font-bold text-slate-500">{isTa ? 'செயலில் உள்ள தளம்' : 'Active Floor'}</div>
                  <div className="text-xs font-black text-amber-800 dark:text-amber-300">{activeFloorLabel}</div>
                </div>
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
                <div className="p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 text-[9.5px] text-amber-900 dark:text-amber-200 leading-snug">
                  {isTa
                    ? 'வரைபடத்தில் எந்த அறை, கதவு அல்லது பொருளையும் கிளிக் செய்தால் அதன் பெயர், அளவு, வண்ணம் ஆகியவற்றை இங்கே மாற்றலாம்.'
                    : 'Tip: Click any room, door, furniture, or portico on the canvas to edit its name, size, color, or rotation here.'}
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
            <div className="font-black text-amber-900 dark:text-amber-200">{isTa ? 'கட்டிட மனையடி' : 'Built-Up Manaiyadi'}</div>
            <div className="text-slate-700 dark:text-stone-300 flex items-center gap-1">
              {plan.buildLenPalan.good && plan.buildBrPalan.good ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <AlertTriangle className="w-3 h-3 text-amber-600" />}
              <span>{buildW}' ({plan.buildLenPalan.good ? '✓' : '!'}) × {buildH}' ({plan.buildBrPalan.good ? '✓' : '!'})</span>
            </div>
          </div>
          <div className="p-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/40">
            <div className="font-black text-indigo-900 dark:text-indigo-200">{isTa ? 'மொத்த அறைப் பரப்பு' : 'Total Rooms Area'}</div>
            <div className="text-slate-600 dark:text-stone-300">{plan.totalRoomArea} / {buildArea} sq.ft ({resolvedRooms.length} {isTa ? 'அறைகள்' : 'rooms'})</div>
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
