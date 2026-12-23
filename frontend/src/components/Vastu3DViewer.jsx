import React, { useState, useRef, useEffect } from 'react';
import {
  RotateCw, Layers, Zap, Download, Plus, Trash2, Copy,
  Home, Bath, ZoomIn, ZoomOut, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Move
} from 'lucide-react';

const SWATCHES_3D = [
  { color: '#FEF3C7', border: '#D97706' },
  { color: '#FFEDD5', border: '#EA580C' },
  { color: '#FEE2E2', border: '#DC2626' },
  { color: '#EDE9FE', border: '#7C3AED' },
  { color: '#DBEAFE', border: '#2563EB' },
  { color: '#ECFDF5', border: '#059669' },
  { color: '#FCE7F3', border: '#DB2777' },
  { color: '#F1F5F9', border: '#475569' },
];

const roundHalf = (v) => Math.round(v * 2) / 2;

function zoneFromPct(cxPct, cyPct) {
  const col = cxPct < 33.3 ? 0 : cxPct > 66.6 ? 2 : 1;
  const row = cyPct < 33.3 ? 0 : cyPct > 66.6 ? 2 : 1;
  const grid = [['NW', 'N', 'NE'], ['W', 'C', 'E'], ['SW', 'S', 'SE']];
  return grid[row][col];
}

/**
 * Interactive 360° Rotatable & Directly Editable 3D Vastu Architectural Studio
 * - Drag canvas background to smoothly orbit 0°–360° (yaw) & tilt 18°–62° (pitch)
 * - Click any 3D room to select, drag on the 3D floor plane, rename, resize, recolor, duplicate or delete
 * - Live sync with 2D CAD floor plan & multi-floor stack
 */
export default function Vastu3DViewer({
  plan,
  floors = [],
  activeFloorId = 'ground',
  facingDir = 'E',
  isTa = false,
  porticoSide = 'E',
  parkingSide = 'SE',
  balconies = { north: 0, south: 0, east: 0, west: 0 },
  floorHeight = 10,
  showMep = true,
  clientName = '',
  onUpdateRooms,
  onAddCustomRoom,
  onDuplicateRoom,
  onDeleteRoom,
  onBeforeCommit,
}) {
  const svgRef = useRef(null);
  const moveRef = useRef(null);
  const upRef = useRef(null);

  const [yawDeg, setYawDeg] = useState(38);    // Smooth 0..360° horizontal orbit
  const [pitchDeg, setPitchDeg] = useState(32); // Smooth 18..62° vertical tilt
  const [zoom3d, setZoom3d] = useState(1);
  const [wallMode, setWallMode] = useState('cutaway'); // 'cutaway' | 'full' | 'glass'
  const [stackAllFloors, setStackAllFloors] = useState(floors.length > 1);
  const [show3DMep, setShow3DMep] = useState(showMep);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [dragOp, setDragOp] = useState(null); // { mode: 'orbit' | 'move-room', ... }

  useEffect(() => {
    if (!dragOp) return undefined;
    const onMove = (e) => moveRef.current?.(e);
    const onUp = () => upRef.current?.();
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [Boolean(dragOp)]);

  if (!plan) return null;

  const { plotW = 40, plotH = 30, buildW = 30, buildH = 22, setbacks = {}, portico, parking, layoutBoxes = [] } = plan;
  const bOffX = Number(setbacks.west) || Math.max(2, (plotW - buildW) / 2);
  const bOffY = Number(setbacks.north) || Math.max(2, (plotH - buildH) / 2);

  const svgW = 860;
  const svgH = stackAllFloors && floors.length > 1 ? 580 : 500;
  const baseScale = Math.min(11.2, 420 / Math.max(plotW + plotH, 42)) * zoom3d;
  const cxPlot = plotW / 2;
  const cyPlot = plotH / 2;
  const originX = svgW / 2;
  const originY = stackAllFloors && floors.length > 1 ? svgH * 0.62 : svgH * 0.56;

  const yawRad = (yawDeg * Math.PI) / 180;
  const pitchRad = (pitchDeg * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const sinP = Math.sin(pitchRad);
  const cosP = Math.cos(pitchRad);

  // True 3D Orthographic Projection (arbitrary 360° yaw + pitch)
  const proj3D = (x, y, z = 0) => {
    const dx = x - cxPlot;
    const dy = y - cyPlot;
    const rx = dx * cosY - dy * sinY;
    const ry = dx * sinY + dy * cosY;
    const sx = originX + rx * baseScale;
    const sy = originY + ry * sinP * baseScale - z * cosP * baseScale;
    // Depth value (larger = closer to camera)
    const depth = ry * cosP + z * sinP;
    return { x: Number(sx.toFixed(1)), y: Number(sy.toFixed(1)), depth };
  };

  const pts = (arr) => arr.map((p) => `${p.x},${p.y}`).join(' ');

  const shadeHex = (hex, factor = 0.84) => {
    const h = String(hex || '#FEF3C7').replace('#', '');
    if (h.length !== 6) return '#E2E8F0';
    const r = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(0, 2), 16) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(2, 4), 16) * factor)));
    const b = Math.max(0, Math.min(255, Math.round(parseInt(h.slice(4, 6), 16) * factor)));
    return `rgb(${r},${g},${b})`;
  };

  // Resolve current active floor boxes in real feet
  const resolvedActiveBoxes = layoutBoxes.map((rm) => {
    const xFt = typeof rm.customX === 'number' ? rm.customX : ((rm.x || 0) / 100) * buildW;
    const yFt = typeof rm.customY === 'number' ? rm.customY : ((rm.y || 0) / 100) * buildH;
    const wFt = typeof rm.customW === 'number' ? rm.customW : ((rm.w || 25) / 100) * buildW;
    const hFt = typeof rm.customH === 'number' ? rm.customH : ((rm.h || 25) / 100) * buildH;
    return { ...rm, xFt, yFt, wFt, hFt };
  });

  const selectedRoomObj = selectedRoomId ? resolvedActiveBoxes.find((r) => r.id === selectedRoomId) : null;

  const freezeOtherRooms = (excludeId) => {
    const map = {};
    resolvedActiveBoxes.forEach((r) => {
      if (r.id === excludeId) return;
      if (typeof r.customX !== 'number') {
        map[r.id] = { customX: roundHalf(r.xFt), customY: roundHalf(r.yFt), customW: roundHalf(r.wFt), customH: roundHalf(r.hFt) };
      }
    });
    return map;
  };

  const nudgeSelectedRoom = (dxFt, dyFt) => {
    if (!selectedRoomObj || !onUpdateRooms) return;
    onBeforeCommit?.();
    const nx = Math.max(0, Math.min(buildW - selectedRoomObj.wFt, roundHalf(selectedRoomObj.xFt + dxFt)));
    const ny = Math.max(0, Math.min(buildH - selectedRoomObj.hFt, roundHalf(selectedRoomObj.yFt + dyFt)));
    const zone = zoneFromPct(((nx + selectedRoomObj.wFt / 2) / buildW) * 100, ((ny + selectedRoomObj.hFt / 2) / buildH) * 100);
    onUpdateRooms({
      ...freezeOtherRooms(selectedRoomObj.id),
      [selectedRoomObj.id]: { customX: nx, customY: ny, customW: roundHalf(selectedRoomObj.wFt), customH: roundHalf(selectedRoomObj.hFt), zone },
    });
  };

  const resizeSelectedRoom = (dwFt, dhFt) => {
    if (!selectedRoomObj || !onUpdateRooms) return;
    onBeforeCommit?.();
    const nw = Math.max(4, Math.min(buildW - selectedRoomObj.xFt, roundHalf(selectedRoomObj.wFt + dwFt)));
    const nh = Math.max(4, Math.min(buildH - selectedRoomObj.yFt, roundHalf(selectedRoomObj.hFt + dhFt)));
    onUpdateRooms({
      ...freezeOtherRooms(selectedRoomObj.id),
      [selectedRoomObj.id]: {
        customX: roundHalf(selectedRoomObj.xFt),
        customY: roundHalf(selectedRoomObj.yFt),
        customW: nw,
        customH: nh,
        length: Math.max(4, Math.round(nw)),
        breadth: Math.max(4, Math.round(nh)),
      },
    });
  };

  // Pointer handlers for 360° Orbit AND Direct 3D Room Floor-Plane Drag
  moveRef.current = (e) => {
    if (!dragOp) return;
    e.preventDefault();
    const dxPx = e.clientX - dragOp.startClientX;
    const dyPx = e.clientY - dragOp.startClientY;

    if (dragOp.mode === 'orbit') {
      setYawDeg(((dragOp.startYaw + dxPx * 0.55) % 360 + 360) % 360);
      setPitchDeg(Math.max(18, Math.min(62, dragOp.startPitch + dyPx * 0.35)));
    } else if (dragOp.mode === 'move-room' && onUpdateRooms) {
      // Inverse orthographic ground-plane projection: screen (dx, dy) -> world (worldDx, worldDy) in feet
      const svg = svgRef.current;
      const rect = svg ? svg.getBoundingClientRect() : { width: svgW, height: svgH };
      const pxScaleX = svgW / Math.max(1, rect.width);
      const pxScaleY = svgH / Math.max(1, rect.height);
      const dRx = (dxPx * pxScaleX) / dragOp.scaleSnap;
      const dRy = (dyPx * pxScaleY) / (Math.max(0.25, dragOp.sinPSnap) * dragOp.scaleSnap);
      const worldDx = dRx * dragOp.cosYSnap + dRy * dragOp.sinYSnap;
      const worldDy = -dRx * dragOp.sinYSnap + dRy * dragOp.cosYSnap;

      const nx = Math.max(0, Math.min(buildW - dragOp.wFt, roundHalf(dragOp.startXFt + worldDx)));
      const ny = Math.max(0, Math.min(buildH - dragOp.hFt, roundHalf(dragOp.startYFt + worldDy)));
      const zone = zoneFromPct(((nx + dragOp.wFt / 2) / buildW) * 100, ((ny + dragOp.hFt / 2) / buildH) * 100);
      onUpdateRooms({
        ...dragOp.freezeMap,
        [dragOp.roomId]: {
          customX: nx,
          customY: ny,
          customW: roundHalf(dragOp.wFt),
          customH: roundHalf(dragOp.hFt),
          zone,
        },
      });
    }
  };

  upRef.current = () => setDragOp(null);

  // Render an extruded 3D prism with true depth-sorted faces & optional interactive click/drag
  const renderPrism = ({
    key, x, y, w, d, z0, h, fill, stroke, opacity = 1,
    label = '', subLabel = '', topFill = null,
    isSelected = false, interactiveRoom = null,
  }) => {
    const corners = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + d },
      { x, y: y + d },
    ];
    const b = corners.map((c) => proj3D(c.x, c.y, z0));
    const t = corners.map((c) => proj3D(c.x, c.y, z0 + h));

    const faces = [
      { idx: 0, p: [b[0], b[1], t[1], t[0]], depth: (b[0].depth + b[1].depth) / 2, shade: 0.87 },
      { idx: 1, p: [b[1], b[2], t[2], t[1]], depth: (b[1].depth + b[2].depth) / 2, shade: 0.77 },
      { idx: 2, p: [b[2], b[3], t[3], t[2]], depth: (b[2].depth + b[3].depth) / 2, shade: 0.89 },
      { idx: 3, p: [b[3], b[0], t[0], t[3]], depth: (b[3].depth + b[0].depth) / 2, shade: 0.79 },
    ].sort((a, c) => a.depth - c.depth);

    const cx = (t[0].x + t[2].x) / 2;
    const cy = (t[0].y + t[2].y) / 2;
    const activeStroke = isSelected ? '#F59E0B' : stroke;

    return (
      <g
        key={key}
        opacity={opacity}
        style={interactiveRoom ? { cursor: 'grab' } : undefined}
        onPointerDown={interactiveRoom ? (e) => {
          e.stopPropagation();
          setSelectedRoomId(interactiveRoom.id);
          onBeforeCommit?.();
          setDragOp({
            mode: 'move-room',
            roomId: interactiveRoom.id,
            startClientX: e.clientX,
            startClientY: e.clientY,
            startXFt: interactiveRoom.xFt,
            startYFt: interactiveRoom.yFt,
            wFt: interactiveRoom.wFt,
            hFt: interactiveRoom.hFt,
            scaleSnap: baseScale,
            cosYSnap: cosY,
            sinYSnap: sinY,
            sinPSnap: sinP,
            freezeMap: freezeOtherRooms(interactiveRoom.id),
          });
        } : undefined}
        onClick={interactiveRoom ? (e) => { e.stopPropagation(); setSelectedRoomId(interactiveRoom.id); } : undefined}
      >
        <polygon points={pts(b)} fill={fill} fillOpacity="0.48" stroke={activeStroke} strokeWidth={isSelected ? 1.8 : 0.7} />
        {faces.slice(0, 2).map((f) => (
          <polygon key={`${key}-bk-${f.idx}`} points={pts(f.p)} fill={shadeHex(fill, 0.94)} fillOpacity={wallMode === 'glass' ? 0.3 : 0.72} stroke={activeStroke} strokeWidth="0.6" />
        ))}
        {faces.slice(2).map((f) => (
          <polygon key={`${key}-fr-${f.idx}`} points={pts(f.p)} fill={shadeHex(fill, f.shade)} fillOpacity={wallMode === 'glass' ? 0.44 : 0.9} stroke={activeStroke} strokeWidth={isSelected ? 1.8 : 0.95} />
        ))}
        <polygon
          points={pts(t)}
          fill={topFill || fill}
          fillOpacity={isSelected ? 0.42 : wallMode === 'cutaway' ? 0.25 : wallMode === 'glass' ? 0.26 : 0.85}
          stroke={activeStroke}
          strokeWidth={isSelected ? 2.2 : 1.1}
        />
        {label && (
          <g pointerEvents="none">
            <text x={cx} y={cy - 1} textAnchor="middle" fontSize="7.4" fontWeight="900" fill={isSelected ? '#92400E' : '#0F172A'}>
              {label.length > 16 ? `${label.slice(0, 15)}…` : label}
            </text>
            {subLabel && (
              <text x={cx} y={cy + 7.5} textAnchor="middle" fontSize="6.4" fontWeight="700" fill="#334155">
                {subLabel}
              </text>
            )}
          </g>
        )}
      </g>
    );
  };

  const floorsToRender = stackAllFloors && floors.length > 1
    ? floors
    : [floors.find((f) => f.id === activeFloorId) || { id: 'ground', preset: 'ground', en: 'Ground Floor', floorHeight, balconies, rooms: layoutBoxes }];

  const wallHFactor = wallMode === 'cutaway' ? 0.52 : 0.92;

  const handleDownload3DSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(clientName || 'Astrojit').replace(/\s+/g, '_')}_Vastu_3D_${Math.round(yawDeg)}deg.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const plotSlabTop = [proj3D(0, 0, 0), proj3D(plotW, 0, 0), proj3D(plotW, plotH, 0), proj3D(0, plotH, 0)];
  const plotSlabBot = [proj3D(0, 0, -1.2), proj3D(plotW, 0, -1.2), proj3D(plotW, plotH, -1.2), proj3D(0, plotH, -1.2)];
  const plotSides3d = [
    { p: [plotSlabTop[0], plotSlabTop[1], plotSlabBot[1], plotSlabBot[0]], depth: (plotSlabTop[0].depth + plotSlabTop[1].depth) / 2, fill: '#94A3B8' },
    { p: [plotSlabTop[1], plotSlabTop[2], plotSlabBot[2], plotSlabBot[1]], depth: (plotSlabTop[1].depth + plotSlabTop[2].depth) / 2, fill: '#64748B' },
    { p: [plotSlabTop[2], plotSlabTop[3], plotSlabBot[3], plotSlabBot[2]], depth: (plotSlabTop[2].depth + plotSlabTop[3].depth) / 2, fill: '#94A3B8' },
    { p: [plotSlabTop[3], plotSlabTop[0], plotSlabBot[0], plotSlabBot[3]], depth: (plotSlabTop[3].depth + plotSlabTop[0].depth) / 2, fill: '#64748B' },
  ].sort((a, b) => a.depth - b.depth);

  const nMid = proj3D(plotW / 2, -2.5, 0);
  const sMid = proj3D(plotW / 2, plotH + 2.8, 0);
  const eMid = proj3D(plotW + 3.2, plotH / 2, 0);
  const wMid = proj3D(-3.2, plotH / 2, 0);

  let zCursor = 0;

  return (
    <div className="space-y-2">
      {/* 3D Orbit, Tilt, Zoom & Mode Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 text-[10.5px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Smooth 360° Orbit Slider */}
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-stone-950 border border-indigo-300">
            <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
            <span className="font-black text-indigo-900 dark:text-indigo-200 text-[10px]">{Math.round(yawDeg)}°</span>
            <input type="range" min="0" max="359" value={Math.round(yawDeg)} onChange={(e) => setYawDeg(Number(e.target.value))} className="w-20 accent-indigo-600 cursor-pointer" title="Smooth 360° Orbit" />
          </div>

          {/* Quick Camera Presets */}
          <div className="inline-flex rounded-lg border border-indigo-300 bg-white dark:bg-stone-950 overflow-hidden text-[9.5px] font-bold">
            {[
              { lbl: 'SE', y: 38, p: 32 },
              { lbl: 'SW', y: 128, p: 32 },
              { lbl: 'NW', y: 218, p: 32 },
              { lbl: 'NE', y: 308, p: 32 },
              { lbl: 'Top', y: 0, p: 60 },
            ].map((pr) => (
              <button key={pr.lbl} type="button" onClick={() => { setYawDeg(pr.y); setPitchDeg(pr.p); }}
                className="px-1.5 py-1 hover:bg-indigo-100 text-slate-700 dark:text-stone-200 cursor-pointer border-r last:border-r-0 border-indigo-100">
                {pr.lbl}
              </button>
            ))}
          </div>

          {/* Wall Mode */}
          <div className="inline-flex rounded-lg border border-indigo-300 bg-white dark:bg-stone-950 overflow-hidden">
            {[
              { id: 'cutaway', en: 'Cutaway', ta: 'பாதி' },
              { id: 'full',    en: 'Full',    ta: 'முழு' },
              { id: 'glass',   en: 'Glass',   ta: 'கண்ணாடி' },
            ].map((wm) => (
              <button key={wm.id} type="button" onClick={() => setWallMode(wm.id)}
                className={`px-2 py-1 font-bold text-[10px] cursor-pointer ${wallMode === wm.id ? 'bg-amber-600 text-white' : 'text-slate-700 dark:text-stone-300 hover:bg-amber-50'}`}>
                {isTa ? wm.ta : wm.en}
              </button>
            ))}
          </div>

          {floors.length > 1 && (
            <button type="button" onClick={() => setStackAllFloors((v) => !v)}
              className={`px-2 py-1 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer ${stackAllFloors ? 'bg-emerald-600 border-emerald-700 text-white' : 'bg-white border-stone-300 text-slate-700'}`}>
              <Layers className="w-3.5 h-3.5" />
              <span>{stackAllFloors ? `All ${floors.length}F` : '1 Floor'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onAddCustomRoom && (
            <>
              <button type="button" onClick={() => { const id = onAddCustomRoom('room'); if (id) setSelectedRoomId(id); }}
                className="px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-0.5 cursor-pointer text-[10px]">
                <Home className="w-3 h-3" /><span>+ Room</span>
              </button>
              <button type="button" onClick={() => { const id = onAddCustomRoom('bath'); if (id) setSelectedRoomId(id); }}
                className="px-2 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold inline-flex items-center gap-0.5 cursor-pointer text-[10px]">
                <Bath className="w-3 h-3" /><span>+ Bath</span>
              </button>
            </>
          )}
          <div className="inline-flex rounded-lg border border-indigo-300 bg-white overflow-hidden">
            <button type="button" onClick={() => setZoom3d((z) => Math.max(0.7, Number((z - 0.12).toFixed(2))))} className="px-1.5 py-1 hover:bg-indigo-50 cursor-pointer"><ZoomOut className="w-3 h-3" /></button>
            <button type="button" onClick={() => setZoom3d((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))} className="px-1.5 py-1 hover:bg-indigo-50 cursor-pointer border-l border-indigo-200"><ZoomIn className="w-3 h-3" /></button>
          </div>
          <button type="button" onClick={() => setShow3DMep((v) => !v)}
            className={`px-2 py-1 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer text-[10px] ${show3DMep ? 'bg-orange-100 border-orange-400 text-orange-900' : 'bg-white border-stone-300 text-slate-600'}`}>
            <Zap className="w-3 h-3" /><span>MEP</span>
          </button>
          <button type="button" onClick={handleDownload3DSvg}
            className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 font-bold inline-flex items-center gap-1 cursor-pointer text-[10px]">
            <Download className="w-3 h-3" /><span>SVG</span>
          </button>
        </div>
      </div>

      {/* LIVE DIRECT 3D ROOM EDITOR BAR (Appears when any 3D room is clicked!) */}
      {selectedRoomObj && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-400 dark:border-amber-600 text-[10.5px] shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-black text-amber-900 dark:text-amber-200 uppercase text-[9.5px] inline-flex items-center gap-1">
              <Move className="w-3 h-3" /><span>3D Edit:</span>
            </span>
            <input
              type="text"
              value={isTa ? (selectedRoomObj.ta || selectedRoomObj.en) : selectedRoomObj.en}
              onChange={(e) => {
                const v = e.target.value;
                onUpdateRooms?.({ [selectedRoomObj.id]: isTa ? { ta: v } : { en: v } });
              }}
              className="px-2 py-0.5 rounded-lg border border-amber-400 bg-white dark:bg-stone-950 font-bold text-xs w-36"
            />
            {/* Size Steppers */}
            <div className="inline-flex items-center gap-1 bg-white dark:bg-stone-950 px-1.5 py-0.5 rounded-lg border border-amber-300 font-bold">
              <span>L:</span>
              <button type="button" onClick={() => resizeSelectedRoom(-1, 0)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">−</button>
              <span className="font-black">{Math.round(selectedRoomObj.wFt)}'</span>
              <button type="button" onClick={() => resizeSelectedRoom(1, 0)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">+</button>
              <span className="text-slate-400 mx-0.5">×</span>
              <span>B:</span>
              <button type="button" onClick={() => resizeSelectedRoom(0, -1)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">−</button>
              <span className="font-black">{Math.round(selectedRoomObj.hFt)}'</span>
              <button type="button" onClick={() => resizeSelectedRoom(0, 1)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">+</button>
            </div>
            {/* Nudge Arrows */}
            <div className="inline-flex items-center gap-0.5 bg-white dark:bg-stone-950 p-0.5 rounded-lg border border-amber-300">
              <button type="button" onClick={() => nudgeSelectedRoom(-1, 0)} title="Move West 1'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRoom(0, -1)} title="Move North 1'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRoom(0, 1)} title="Move South 1'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRoom(1, 0)} title="Move East 1'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
            </div>
            {/* Color Swatches */}
            <div className="inline-flex items-center gap-1">
              {SWATCHES_3D.map((sw, i) => (
                <button key={i} type="button"
                  onClick={() => onUpdateRooms?.({ [selectedRoomObj.id]: { color: sw.color, border: sw.border } })}
                  style={{ backgroundColor: sw.color, borderColor: sw.border }}
                  className="w-4 h-4 rounded-full border-2 cursor-pointer hover:scale-110 transition" />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {onDuplicateRoom && (
              <button type="button" onClick={() => { const nid = onDuplicateRoom(selectedRoomObj.id); if (nid) setSelectedRoomId(nid); }}
                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                <Copy className="w-3 h-3" /><span>Copy</span>
              </button>
            )}
            {onDeleteRoom && (
              <button type="button" onClick={() => { onDeleteRoom(selectedRoomObj.id); setSelectedRoomId(null); }}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                <Trash2 className="w-3 h-3" /><span>Del</span>
              </button>
            )}
            <button type="button" onClick={() => setSelectedRoomId(null)} className="px-1.5 py-1 text-slate-500 hover:text-slate-800 font-black cursor-pointer">×</button>
          </div>
        </div>
      )}

      {/* Interactive 360° Orbitable & Editable 3D Canvas */}
      <div
        className="w-full overflow-hidden bg-gradient-to-b from-[#EFF6FF] via-[#FFFDF8] to-[#F5EFE2] dark:from-[#1A1513] dark:to-[#120E0C] rounded-xl border border-amber-200/90 dark:border-amber-900/40 p-2 select-none"
        style={{ cursor: dragOp?.mode === 'orbit' ? 'grabbing' : 'grab' }}
        onPointerDown={(e) => {
          setDragOp({ mode: 'orbit', startClientX: e.clientX, startClientY: e.clientY, startYaw: yawDeg, startPitch: pitchDeg });
        }}
        onWheel={(e) => {
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          setZoom3d((z) => Math.max(0.7, Math.min(1.6, Number((z + (e.deltaY < 0 ? 0.08 : -0.08)).toFixed(2)))));
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto max-h-[520px] mx-auto block touch-none"
          xmlns="http://www.w3.org/2000/svg"
          onClick={() => setSelectedRoomId(null)}
        >
          <defs>
            <linearGradient id="skyGrad3d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width={svgW} height={svgH} fill="url(#skyGrad3d)" rx="8" />

          {/* Header */}
          <text x="18" y="21" fontSize="11.2" fontWeight="900" fill="#0F2340">
            {isTa ? 'ஆஸ்ட்ரோஜித் — 360° சுழற்ற & திருத்தக்கூடிய 3D வாஸ்து மாதிரி' : 'ASTROJIT — 360° ROTATABLE & EDITABLE 3D VASTU STUDIO'}
          </text>
          <text x="18" y="34" fontSize="8.3" fontWeight="700" fill="#64748B">
            {`Orbit ${Math.round(yawDeg)}° • Tilt ${Math.round(pitchDeg)}° • Drag background to rotate 360° • Click & drag any 3D room to move or edit`}
          </text>

          {/* 3D Plot Base Earth Slab */}
          <polygon points={pts(plotSlabBot)} fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          {plotSides3d.slice(2).map((sd, i) => (
            <polygon key={`ps-${i}`} points={pts(sd.p)} fill={sd.fill} stroke="#334155" strokeWidth="0.8" />
          ))}
          <polygon points={pts(plotSlabTop)} fill="#ECFDF5" stroke="#0F2340" strokeWidth="1.8" strokeDasharray="6 3" />

          {/* Cardinal Compass Markers */}
          <text x={nMid.x} y={nMid.y} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F2340">NORTH (N)</text>
          <text x={sMid.x} y={sMid.y} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F2340">SOUTH (S)</text>
          <text x={eMid.x} y={eMid.y} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F2340">EAST (E)</text>
          <text x={wMid.x} y={wMid.y} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F2340">WEST (W)</text>

          {/* Ground-Level Borewell, Sump & Septic */}
          {(() => {
            const boreP = proj3D(plotW - 2.5, 2.5, 0.2);
            const sumpP = proj3D(plotW - 7.5, 2.2, 0.2);
            const sepP = proj3D(2.8, 2.5, 0.2);
            return (
              <g pointerEvents="none">
                <ellipse cx={boreP.x} cy={boreP.y} rx="9" ry="5" fill="#DBEAFE" stroke="#2563EB" strokeWidth="1.5" />
                <text x={boreP.x} y={boreP.y + 2} textAnchor="middle" fontSize="5.5" fontWeight="900" fill="#1E40AF">BORE</text>
                <rect x={sumpP.x - 11} y={sumpP.y - 5} width="22" height="10" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
                <text x={sumpP.x} y={sumpP.y + 2} textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#0369A1">SUMP</text>
                <rect x={sepP.x - 12} y={sepP.y - 5} width="24" height="10" rx="2" fill="#FCE7F3" stroke="#BE185D" strokeWidth="1.2" />
                <text x={sepP.x} y={sepP.y + 2} textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#9D174D">SEPTIC</text>
              </g>
            );
          })()}

          {/* Ground-Level Portico & Parking */}
          {portico && renderPrism({
            key: '3d-portico',
            x: porticoSide === 'W' ? Math.max(0.5, bOffX - portico.breadth) : porticoSide === 'E' ? bOffX + buildW : bOffX + 2,
            y: porticoSide === 'N' ? Math.max(0.5, bOffY - portico.breadth) : porticoSide === 'S' ? bOffY + buildH : bOffY + 4,
            w: (porticoSide === 'E' || porticoSide === 'W') ? Math.min(portico.breadth, Math.max(3, plotW - bOffX - buildW - 0.5)) : Math.min(portico.length, buildW - 2),
            d: (porticoSide === 'E' || porticoSide === 'W') ? Math.min(portico.length, buildH - 4) : Math.min(portico.breadth, 5),
            z0: 0, h: 1.4, fill: '#FEF3C7', stroke: '#B45309', label: 'PORTICO',
          })}
          {parking && renderPrism({
            key: '3d-parking',
            x: parkingSide.includes('W') ? 0.8 : Math.min(plotW - 5, bOffX + buildW + 0.3),
            y: parkingSide.includes('N') ? 0.8 : Math.min(plotH - 6, bOffY + buildH - 6),
            w: Math.max(4, Math.min(parking.breadth, plotW - bOffX - buildW - 0.6)),
            d: Math.max(5, Math.min(parking.length, 9)),
            z0: 0, h: 0.6, fill: '#E2E8F0', stroke: '#475569', label: 'PARKING',
          })}

          {/* STACKED FLOORS IN 3D */}
          {floorsToRender.map((fl, fIdx) => {
            const flH = Number(fl.floorHeight) || 10;
            const drawH = flH * wallHFactor;
            const flZ = zCursor;
            zCursor += flH * 0.72;

            const isActiveFl = fl.id === activeFloorId || floorsToRender.length === 1;
            const flBoxes = isActiveFl ? resolvedActiveBoxes : (Array.isArray(fl.rooms) && fl.rooms.length ? fl.rooms : resolvedActiveBoxes);
            const flBal = fl.balconies || (isActiveFl ? balconies : { north: 0, south: 0, east: 0, west: 0 });
            const isTerrace = fl.preset === 'terrace';

            // True 3D Depth Sort (Painter's Algorithm using live yaw/pitch!)
            const sortedRooms = flBoxes.map((rm, idx) => {
              const xFt = typeof rm.xFt === 'number' ? rm.xFt : (typeof rm.customX === 'number' ? rm.customX : ((rm.x || 0) / 100) * buildW);
              const yFt = typeof rm.yFt === 'number' ? rm.yFt : (typeof rm.customY === 'number' ? rm.customY : ((rm.y || 0) / 100) * buildH);
              const wFt = typeof rm.wFt === 'number' ? rm.wFt : (typeof rm.customW === 'number' ? rm.customW : ((rm.w || 25) / 100) * buildW);
              const hFt = typeof rm.hFt === 'number' ? rm.hFt : (typeof rm.customH === 'number' ? rm.customH : ((rm.h || 25) / 100) * buildH);
              const rx = bOffX + xFt;
              const ry = bOffY + yFt;
              const centerProj = proj3D(rx + wFt / 2, ry + hFt / 2, flZ);
              return { rm: { ...rm, xFt, yFt, wFt, hFt }, idx, rx, ry, rw: wFt, rd: hFt, depthKey: centerProj.depth };
            }).sort((a, b) => a.depthKey - b.depthKey);

            const slabPts = [
              proj3D(bOffX, bOffY, flZ),
              proj3D(bOffX + buildW, bOffY, flZ),
              proj3D(bOffX + buildW, bOffY + buildH, flZ),
              proj3D(bOffX, bOffY + buildH, flZ),
            ];

            return (
              <g key={`3d-floor-${fl.id || fIdx}`}>
                <polygon points={pts(slabPts)} fill="#FFFFFF" fillOpacity="0.92" stroke="#0F2340" strokeWidth="1.6" />

                {Number(flBal.north) > 0 && renderPrism({
                  key: `bal-n-${fIdx}`, x: bOffX, y: Math.max(0.2, bOffY - Number(flBal.north)), w: buildW, d: Number(flBal.north),
                  z0: flZ, h: 1.5, fill: '#CCFBF1', stroke: '#0D9488', opacity: 0.85, label: `N Bal ${flBal.north}'`,
                })}
                {Number(flBal.east) > 0 && renderPrism({
                  key: `bal-e-${fIdx}`, x: bOffX + buildW, y: bOffY, w: Number(flBal.east), d: buildH,
                  z0: flZ, h: 1.5, fill: '#CCFBF1', stroke: '#0D9488', opacity: 0.85, label: `E Bal ${flBal.east}'`,
                })}

                {sortedRooms.map(({ rm, idx, rx, ry, rw, rd }) =>
                  renderPrism({
                    key: `3d-rm-${fIdx}-${rm.id || idx}`,
                    x: rx + 0.12,
                    y: ry + 0.12,
                    w: Math.max(2, rw - 0.24),
                    d: Math.max(2, rd - 0.24),
                    z0: flZ + 0.1,
                    h: isTerrace ? (/oht|stair|headroom/i.test(`${rm.id} ${rm.en}`) ? 6 : 1.5) : drawH,
                    fill: rm.color || '#FEF3C7',
                    stroke: rm.border || '#B45309',
                    label: isTa ? (rm.ta || rm.en) : rm.en,
                    subLabel: `${Math.round(rw)}'×${Math.round(rd)}'`,
                    isSelected: isActiveFl && selectedRoomId === rm.id,
                    interactiveRoom: isActiveFl ? rm : null,
                  })
                )}
              </g>
            );
          })}

          {/* Rooftop OHT (SW Corner) */}
          {renderPrism({
            key: '3d-oht-roof',
            x: bOffX + 1.5, y: bOffY + buildH - 5.5, w: 4.5, d: 4.0,
            z0: zCursor + 0.4, h: 3.5, fill: '#7C3AED', stroke: '#4C1D95', topFill: '#8B5CF6', label: 'OHT (SW)',
          })}

          {/* 3D Vertical MEP Risers */}
          {show3DMep && (() => {
            const dbBot = proj3D(bOffX + buildW - 2, bOffY + buildH - 2, 0.5);
            const dbTop = proj3D(bOffX + buildW - 2, bOffY + buildH - 2, zCursor);
            const watBot = proj3D(bOffX + 2, bOffY + buildH - 3, 0.5);
            const watTop = proj3D(bOffX + 2, bOffY + buildH - 3, zCursor + 1.5);
            const drnBot = proj3D(bOffX + 2, bOffY + 4, 0.5);
            const drnTop = proj3D(bOffX + 2, bOffY + 4, zCursor);
            return (
              <g pointerEvents="none">
                <line x1={dbBot.x} y1={dbBot.y} x2={dbTop.x} y2={dbTop.y} stroke="#EA580C" strokeWidth="2.4" strokeDasharray="5 3" />
                <line x1={watBot.x} y1={watBot.y} x2={watTop.x} y2={watTop.y} stroke="#0284C7" strokeWidth="2.4" strokeDasharray="4 2" />
                <line x1={drnBot.x} y1={drnBot.y} x2={drnTop.x} y2={drnTop.y} stroke="#BE185D" strokeWidth="2.4" strokeDasharray="3 2" />
              </g>
            );
          })()}

          {/* Bottom Legend */}
          <g transform={`translate(18, ${svgH - 13})`} pointerEvents="none">
            <line x1="0" y1="-4" x2="18" y2="-4" stroke="#EA580C" strokeWidth="2.4" strokeDasharray="4 2" />
            <text x="22" y="-1" fontSize="7.4" fontWeight="800" fill="#0F172A">SE Electrical Riser</text>
            <line x1="118" y1="-4" x2="136" y2="-4" stroke="#0284C7" strokeWidth="2.4" strokeDasharray="4 2" />
            <text x="140" y="-1" fontSize="7.4" fontWeight="800" fill="#0F172A">Water Riser</text>
            <line x1="205" y1="-4" x2="223" y2="-4" stroke="#BE185D" strokeWidth="2.4" strokeDasharray="3 2" />
            <text x="227" y="-1" fontSize="7.4" fontWeight="800" fill="#0F172A">NW Drain Shaft</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
