import React from 'react';
import {
  isLineLikeShape,
  isSymbolShape,
  isFreehandShape,
  getStrokeDashArray,
  getPaintShapeBoundsPct,
  buildRegularPolygonPoints,
  buildStarPoints,
  buildRevisionCloudPath,
  buildCurveControlPoint,
  buildArrowheadPoints,
} from '../utils/vastuPaintShapes';
import { formatFtDim } from '../utils/vastuPolygonEngine';

/**
 * Renders an Architectural or Vastu vector symbol cleanly centered inside (x, y, w, h).
 */
function renderVectorSymbol(sh, x, y, w, h, stroke, fill, fillOpacity, strokeWidth) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = Math.max(8, w / 2);
  const ry = Math.max(8, h / 2);
  const r = Math.min(rx, ry);
  const fCol = fill === 'none' ? '#FFFFFF' : fill;
  const fOp = fill === 'none' ? 0.9 : Math.max(0.2, fillOpacity);
  const sw = Math.max(1.4, strokeWidth);

  switch (sh.shapeType) {
    case 'sym_north':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} />
          <polygon points={`${cx},${cy - r * 0.78} ${cx + r * 0.34},${cy + r * 0.45} ${cx},${cy + r * 0.18} ${cx - r * 0.34},${cy + r * 0.45}`} fill={stroke} />
          <text x={cx} y={cy + r * 0.85} textAnchor="middle" fontSize={Math.max(7, r * 0.52)} fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'N'}</text>
        </g>
      );
    case 'sym_entry':
      return (
        <g>
          <path
            d={`M ${x} ${cy - ry * 0.42} L ${x + w * 0.58} ${cy - ry * 0.42} L ${x + w * 0.58} ${y} L ${x + w} ${cy} L ${x + w * 0.58} ${y + h} L ${x + w * 0.58} ${cy + ry * 0.42} L ${x} ${cy + ry * 0.42} Z`}
            fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"
          />
          <text x={x + w * 0.42} y={cy + 2.6} textAnchor="middle" fontSize={Math.max(6.2, Math.min(10, h * 0.32))} fontWeight="900" fill={stroke} pointerEvents="none">
            {sh.label || 'ENTRY'}
          </text>
        </g>
      );
    case 'sym_slope':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="4" fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw * 0.75} strokeDasharray="3 2" />
          <line x1={x + w * 0.16} y1={y + h * 0.25} x2={x + w * 0.82} y2={y + h * 0.75} stroke={stroke} strokeWidth={sw} />
          <polygon points={buildArrowheadPoints(x + w * 0.16, y + h * 0.25, x + w * 0.84, y + h * 0.77, Math.max(7, r * 0.48))} fill={stroke} />
          <text x={cx} y={y + h * 0.24} textAnchor="middle" fontSize={Math.max(5.8, r * 0.34)} fontWeight="900" fill={stroke} pointerEvents="none">
            {sh.label || 'SLOPE'}
          </text>
        </g>
      );
    case 'sym_up':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="4" fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw * 0.8} />
          <line x1={cx} y1={y + h * 0.82} x2={cx} y2={y + h * 0.22} stroke={stroke} strokeWidth={sw} />
          <polygon points={buildArrowheadPoints(cx, y + h * 0.82, cx, y + h * 0.16, Math.max(7, r * 0.5))} fill={stroke} />
          <text x={cx} y={y + h * 0.92} textAnchor="middle" fontSize={Math.max(5.8, r * 0.35)} fontWeight="900" fill={stroke} pointerEvents="none">
            {sh.label || 'UP'}
          </text>
        </g>
      );
    case 'sym_spiral': {
      const spokes = Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return <line key={i} x1={cx + Math.cos(a) * r * 0.2} y1={cy + Math.sin(a) * r * 0.2} x2={cx + Math.cos(a) * r} y2={cy + Math.sin(a) * r} stroke={stroke} strokeWidth="0.9" />;
      });
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} />
          {spokes}
          <circle cx={cx} cy={cy} r={r * 0.22} fill={stroke} />
          <path d={`M ${cx + r * 0.65} ${cy} A ${r * 0.65} ${r * 0.65} 0 1 1 ${cx} ${cy - r * 0.65}`} fill="none" stroke="#EA580C" strokeWidth="1.4" />
          <text x={cx} y={y + h + 8} textAnchor="middle" fontSize="6" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'SPIRAL'}</text>
        </g>
      );
    }
    case 'sym_sun': {
      const rays = Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * r * 0.62}
            y1={cy + Math.sin(a) * r * 0.62}
            x2={cx + Math.cos(a) * r * 0.98}
            y2={cy + Math.sin(a) * r * 0.98}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
          />
        );
      });
      return (
        <g>
          {rays}
          <circle cx={cx} cy={cy} r={r * 0.48} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          {sh.label && (
            <text x={cx} y={cy + 2.2} textAnchor="middle" fontSize={Math.max(5.5, r * 0.32)} fontWeight="900" fill={stroke} pointerEvents="none">
              {sh.label}
            </text>
          )}
        </g>
      );
    }
    case 'sym_wind':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="5" fill={fCol} fillOpacity={fOp * 0.7} stroke={stroke} strokeWidth={0.9} strokeDasharray="3 2" />
          <path d={`M ${x + w * 0.12} ${cy - ry * 0.35} Q ${cx} ${cy - ry * 0.72} ${x + w * 0.84} ${cy - ry * 0.35}`} fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d={`M ${x + w * 0.12} ${cy} Q ${cx} ${cy - ry * 0.36} ${x + w * 0.86} ${cy}`} fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d={`M ${x + w * 0.12} ${cy + ry * 0.35} Q ${cx} ${cy + ry * 0.02} ${x + w * 0.80} ${cy + ry * 0.35}`} fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          {sh.label && (
            <text x={cx} y={y + h + 8} textAnchor="middle" fontSize="6.5" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label}</text>
          )}
        </g>
      );
    case 'sym_level':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r * 0.78} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          <path d={`M ${cx} ${cy} L ${cx} ${cy - r * 0.78} A ${r * 0.78} ${r * 0.78} 0 0 1 ${cx + r * 0.78} ${cy} Z`} fill={stroke} />
          <path d={`M ${cx} ${cy} L ${cx} ${cy + r * 0.78} A ${r * 0.78} ${r * 0.78} 0 0 1 ${cx - r * 0.78} ${cy} Z`} fill={stroke} />
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={stroke} strokeWidth={sw * 0.85} />
          <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={stroke} strokeWidth={sw * 0.85} />
          <text x={cx} y={y + h + 8.5} textAnchor="middle" fontSize="7" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || "+0.0'"}</text>
        </g>
      );
    case 'sym_section':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r * 0.86} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          <polygon points={`${cx + r * 0.86},${cy} ${cx + r * 1.25},${cy - r * 0.36} ${cx + r * 1.25},${cy + r * 0.36}`} fill={stroke} />
          <line x1={cx - r * 0.86} y1={cy} x2={cx + r * 0.86} y2={cy} stroke={stroke} strokeWidth={1} />
          <text x={cx} y={cy - 2} textAnchor="middle" fontSize={Math.max(6.2, r * 0.45)} fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'A-A'}</text>
          <text x={cx} y={cy + r * 0.56} textAnchor="middle" fontSize={Math.max(5.2, r * 0.32)} fontWeight="800" fill="#64748B" pointerEvents="none">SEC</text>
        </g>
      );
    case 'sym_center':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r * 0.82} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} strokeDasharray="4 2" />
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={stroke} strokeWidth={1} />
          <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={stroke} strokeWidth={1} />
          <text x={cx} y={cy + 3} textAnchor="middle" fontSize={Math.max(7.5, r * 0.58)} fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || '℄'}</text>
        </g>
      );
    case 'sym_earth':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r * 0.9} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={1.1} strokeDasharray="2 2" />
          <line x1={cx} y1={cy - r * 0.58} x2={cx} y2={cy + r * 0.04} stroke={stroke} strokeWidth={sw} />
          <line x1={cx - r * 0.56} y1={cy + r * 0.04} x2={cx + r * 0.56} y2={cy + r * 0.04} stroke={stroke} strokeWidth={sw} />
          <line x1={cx - r * 0.38} y1={cy + r * 0.28} x2={cx + r * 0.38} y2={cy + r * 0.28} stroke={stroke} strokeWidth={sw} />
          <line x1={cx - r * 0.18} y1={cy + r * 0.52} x2={cx + r * 0.18} y2={cy + r * 0.52} stroke={stroke} strokeWidth={sw} />
          {sh.label && <text x={cx} y={y + h + 8} textAnchor="middle" fontSize="6.2" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label}</text>}
        </g>
      );
    case 'sym_drain':
      return (
        <g>
          <rect x={cx - r * 0.8} y={cy - r * 0.8} width={r * 1.6} height={r * 1.6} rx="2" fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} />
          <circle cx={cx} cy={cy} r={r * 0.55} fill="none" stroke={stroke} strokeWidth="1" />
          <line x1={cx - r * 0.5} y1={cy} x2={cx + r * 0.5} y2={cy} stroke={stroke} strokeWidth="0.9" />
          <line x1={cx} y1={cy - r * 0.5} x2={cx} y2={cy + r * 0.5} stroke={stroke} strokeWidth="0.9" />
          <text x={cx} y={y + h + 7} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'FT'}</text>
        </g>
      );
    case 'sym_tank':
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="4" fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} />
          <path d={`M ${x + 3} ${cy} Q ${cx - rx * 0.4} ${cy - 4} ${cx} ${cy} T ${x + w - 3} ${cy}`} fill="none" stroke={stroke} strokeWidth="1.2" />
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize="6" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'TANK'}</text>
        </g>
      );
    case 'sym_cctv':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={1.1} />
          <rect x={cx - r * 0.55} y={cy - r * 0.28} width={r * 0.78} height={r * 0.56} rx="2" fill={stroke} />
          <polygon points={`${cx + r * 0.25},${cy} ${cx + r * 0.78},${cy - r * 0.36} ${cx + r * 0.78},${cy + r * 0.36}`} fill={stroke} opacity="0.45" />
          <text x={cx} y={y + h + 7.5} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'CCTV'}</text>
        </g>
      );
    case 'sym_wifi':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={1.1} />
          <path d={`M ${cx - r * 0.55} ${cy - r * 0.12} Q ${cx} ${cy - r * 0.65} ${cx + r * 0.55} ${cy - r * 0.12}`} fill="none" stroke={stroke} strokeWidth={sw * 0.85} strokeLinecap="round" />
          <path d={`M ${cx - r * 0.34} ${cy + r * 0.1} Q ${cx} ${cy - r * 0.28} ${cx + r * 0.34} ${cy + r * 0.1}`} fill="none" stroke={stroke} strokeWidth={sw * 0.85} strokeLinecap="round" />
          <circle cx={cx} cy={cy + r * 0.34} r="2.1" fill={stroke} />
          <text x={cx} y={y + h + 7.5} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'WiFi'}</text>
        </g>
      );
    case 'sym_fire':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          <rect x={cx - r * 0.28} y={cy - r * 0.35} width={r * 0.56} height={r * 0.82} rx="2.5" fill={stroke} />
          <line x1={cx} y1={cy - r * 0.55} x2={cx + r * 0.36} y2={cy - r * 0.4} stroke={stroke} strokeWidth="1.5" />
          <text x={cx} y={y + h + 7.5} textAnchor="middle" fontSize="5.8" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'FIRE'}</text>
        </g>
      );
    case 'sym_swastik': {
      const s = r * 0.68;
      return (
        <g>
          <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx="4" fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={1.2} />
          <path
            d={`M ${cx} ${cy - s} L ${cx} ${cy + s} M ${cx - s} ${cy} L ${cx + s} ${cy} M ${cx} ${cy - s} L ${cx + s * 0.72} ${cy - s} M ${cx + s} ${cy} L ${cx + s} ${cy + s * 0.72} M ${cx} ${cy + s} L ${cx - s * 0.72} ${cy + s} M ${cx - s} ${cy} L ${cx - s} ${cy - s * 0.72}`}
            fill="none" stroke={stroke} strokeWidth={Math.max(2, sw)} strokeLinecap="round" strokeLinejoin="round"
          />
          <circle cx={cx + s * 0.42} cy={cy - s * 0.42} r="1.4" fill={stroke} />
          <circle cx={cx + s * 0.42} cy={cy + s * 0.42} r="1.4" fill={stroke} />
          <circle cx={cx - s * 0.42} cy={cy + s * 0.42} r="1.4" fill={stroke} />
          <circle cx={cx - s * 0.42} cy={cy - s * 0.42} r="1.4" fill={stroke} />
        </g>
      );
    }
    case 'sym_om':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} />
          <text x={cx} y={cy + r * 0.34} textAnchor="middle" fontSize={Math.max(11, r * 1.05)} fontWeight="900" fill={stroke} pointerEvents="none">
            {sh.label || 'ॐ'}
          </text>
        </g>
      );
    case 'sym_pyramid':
      return (
        <g>
          <polygon points={`${cx},${y} ${x + w},${y + h} ${x},${y + h}`} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <line x1={cx} y1={y} x2={cx} y2={y + h} stroke={stroke} strokeWidth={1} strokeDasharray="2 2" />
          <line x1={x + w * 0.25} y1={y + h * 0.5} x2={x + w * 0.75} y2={y + h * 0.5} stroke={stroke} strokeWidth={1} />
          <text x={cx} y={y + h - 3} textAnchor="middle" fontSize={Math.max(5.5, r * 0.34)} fontWeight="900" fill={stroke} pointerEvents="none">
            {sh.label || 'PYR'}
          </text>
        </g>
      );
    case 'sym_brahma':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={fOp} stroke={stroke} strokeWidth={sw} strokeDasharray="4 2" />
          <circle cx={cx} cy={cy} r={r * 0.55} fill="none" stroke={stroke} strokeWidth={sw * 0.85} />
          <circle cx={cx} cy={cy} r={r * 0.18} fill={stroke} />
          <text x={cx} y={y + h + 8} textAnchor="middle" fontSize="6.4" fontWeight="900" fill={stroke} pointerEvents="none">{sh.label || 'BRAHMA'}</text>
        </g>
      );
    case 'sym_check':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          <path d={`M ${cx - r * 0.45} ${cy + r * 0.05} L ${cx - r * 0.12} ${cy + r * 0.38} L ${cx + r * 0.48} ${cy - r * 0.36}`} fill="none" stroke={stroke} strokeWidth={Math.max(2.2, sw * 1.1)} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'sym_cross':
      return (
        <g>
          <circle cx={cx} cy={cy} r={r} fill={fCol} fillOpacity={0.95} stroke={stroke} strokeWidth={sw} />
          <line x1={cx - r * 0.42} y1={cy - r * 0.42} x2={cx + r * 0.42} y2={cy + r * 0.42} stroke={stroke} strokeWidth={Math.max(2.2, sw * 1.1)} strokeLinecap="round" />
          <line x1={cx + r * 0.42} y1={cy - r * 0.42} x2={cx - r * 0.42} y2={cy + r * 0.42} stroke={stroke} strokeWidth={Math.max(2.2, sw * 1.1)} strokeLinecap="round" />
        </g>
      );
    default:
      return <circle cx={cx} cy={cy} r={r} fill={fCol} stroke={stroke} strokeWidth={sw} />;
  }
}

export default function VastuPaintShapesLayer({
  shapes = [],
  draftShape = null,
  plotX,
  plotY,
  plotRectW,
  plotRectH,
  plotW,
  plotH,
  pxPerFt,
  isItemSelected,
  isMultiSelected,
  paintToolActive = false,
  eraserActive = false,
  compactPrintOnly = false,
  onShapePointerDown,
  onShapeEraseClick,
  onShapeHandlePointerDown,
  onShapeRotateClick,
}) {
  const pctToSvg = (xPct, yPct) => ({
    x: plotX + ((xPct ?? 0) / 100) * plotRectW,
    y: plotY + ((yPct ?? 0) / 100) * plotRectH,
  });

  const handleDown = (e, sh, isDraft) => {
    if (isDraft) return;
    if (eraserActive) {
      e.preventDefault();
      e.stopPropagation();
      onShapeEraseClick?.(sh.id);
      return;
    }
    onShapePointerDown(e, sh);
  };

  const renderShapeItem = (sh, isDraft = false) => {
    const isSel = !isDraft && isItemSelected('shape', sh.id);
    const stroke = sh.stroke || '#B91C1C';
    const fill = sh.fill || 'none';
    const fillOpacity = typeof sh.fillOpacity === 'number' ? sh.fillOpacity : 0.28;
    const strokeWidth = Number(sh.strokeWidth) || 2.2;
    const dash = getStrokeDashArray(sh.lineStyle, sh.shapeType);
    const rot = Number(sh.rot) || 0;
    const fontSize = Number(sh.fontSize) || 9;
    const selHighlight = isMultiSelected ? '#7C3AED' : '#F59E0B';
    const interactiveEvents = isDraft || (paintToolActive && !eraserActive) ? 'none' : undefined;
    const cursorStyle = eraserActive ? 'not-allowed' : (isDraft || paintToolActive ? 'crosshair' : 'move');

    // 1. FREEHAND PENCIL & HIGHLIGHTER PATHS
    if (isFreehandShape(sh.shapeType)) {
      const pts = Array.isArray(sh.points) ? sh.points : [];
      if (pts.length < 2) return null;
      const d = pts
        .map((pt, i) => {
          const sp = pctToSvg(pt.xPct, pt.yPct);
          return `${i === 0 ? 'M' : 'L'} ${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`;
        })
        .join(' ');
      const bPct = getPaintShapeBoundsPct(sh);
      const tl = pctToSvg(bPct.x1, bPct.y1);
      const br = pctToSvg(bPct.x2, bPct.y2);
      const bw = Math.max(8, br.x - tl.x);
      const bh = Math.max(8, br.y - tl.y);
      const isHighlighter = sh.shapeType === 'highlighter';
      return (
        <g
          key={sh.id || 'draft-freehand'}
          style={{ cursor: cursorStyle }}
          pointerEvents={interactiveEvents}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => handleDown(e, sh, isDraft)}
        >
          {isSel && (
            <rect x={tl.x - 4} y={tl.y - 4} width={bw + 8} height={bh + 8} rx="3" fill="none" stroke={selHighlight} strokeWidth="1.2" strokeDasharray="4 2" className="no-print" />
          )}
          <path d={d} fill="none" stroke="transparent" strokeWidth={Math.max(14, strokeWidth + 10)} strokeLinecap="round" strokeLinejoin="round" />
          <path
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={isHighlighter ? Math.max(10, strokeWidth * 3.8) : strokeWidth}
            strokeDasharray={isHighlighter ? undefined : dash}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={isHighlighter ? 0.34 : (isDraft ? 0.85 : 1)}
          />
          {sh.label && (
            <text x={tl.x + bw / 2} y={tl.y - 5} textAnchor="middle" fontSize={fontSize} fontWeight="800" fill={stroke} pointerEvents="none">{sh.label}</text>
          )}
        </g>
      );
    }

    // 2. LINE-LIKE SHAPES (Line, Dashed, Single Arrow, Double Dim Arrow, Elbow L-Arrow, Curve, Curved Arrow)
    if (isLineLikeShape(sh.shapeType)) {
      const p1 = pctToSvg(sh.x1Pct, sh.y1Pct);
      const p2 = pctToSvg(sh.x2Pct, sh.y2Pct);
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const dxFt = ((sh.x2Pct - sh.x1Pct) / 100) * plotW;
      const dyFt = ((sh.y2Pct - sh.y1Pct) / 100) * plotH;
      const lenFt = Math.hypot(dxFt, dyFt);
      const arrowSize = Math.max(7.5, strokeWidth * 3.6);
      const isElbow = sh.shapeType === 'elbow_arrow';
      const isCurve = sh.shapeType === 'curve' || sh.shapeType === 'curved_arrow';
      const elbowCorner = { x: p2.x, y: p1.y };
      const ctrl = isCurve ? buildCurveControlPoint(p1, p2) : null;
      const endTipFrom = isElbow ? elbowCorner : isCurve ? ctrl : p1;
      const endArrowPts = (sh.shapeType === 'arrow' || sh.shapeType === 'double_arrow' || isElbow || sh.shapeType === 'curved_arrow')
        ? buildArrowheadPoints(endTipFrom.x, endTipFrom.y, p2.x, p2.y, arrowSize)
        : '';
      const startArrowPts = sh.shapeType === 'double_arrow'
        ? buildArrowheadPoints(p2.x, p2.y, p1.x, p1.y, arrowSize)
        : '';
      const autoDimText = sh.shapeType === 'double_arrow' && lenFt >= 0.4 ? formatFtDim(Math.round(lenFt * 2) / 2) : '';
      const displayLabel = sh.label || autoDimText;
      const labelAnchorX = isElbow ? elbowCorner.x : isCurve ? (p1.x + 2 * ctrl.x + p2.x) / 4 : midX;
      const labelAnchorY = isElbow ? elbowCorner.y : isCurve ? (p1.y + 2 * ctrl.y + p2.y) / 4 : midY;

      return (
        <g
          key={sh.id || 'draft-line'}
          style={{ cursor: cursorStyle }}
          pointerEvents={interactiveEvents}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => handleDown(e, sh, isDraft)}
        >
          {isElbow ? (
            <>
              <path d={`M ${p1.x} ${p1.y} L ${elbowCorner.x} ${elbowCorner.y} L ${p2.x} ${p2.y}`} fill="none" stroke="transparent" strokeWidth="12" />
              {isSel && (
                <path d={`M ${p1.x} ${p1.y} L ${elbowCorner.x} ${elbowCorner.y} L ${p2.x} ${p2.y}`} fill="none" stroke={selHighlight} strokeWidth={strokeWidth + 3.2} opacity="0.45" className="no-print" />
              )}
              <path d={`M ${p1.x} ${p1.y} L ${elbowCorner.x} ${elbowCorner.y} L ${p2.x} ${p2.y}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" opacity={isDraft ? 0.82 : 1} />
            </>
          ) : isCurve ? (
            <>
              <path d={`M ${p1.x} ${p1.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y}`} fill="none" stroke="transparent" strokeWidth="12" />
              {isSel && (
                <path d={`M ${p1.x} ${p1.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y}`} fill="none" stroke={selHighlight} strokeWidth={strokeWidth + 3.2} opacity="0.45" className="no-print" />
              )}
              <path d={`M ${p1.x} ${p1.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y}`} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinecap="round" opacity={isDraft ? 0.82 : 1} />
            </>
          ) : (
            <>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="transparent" strokeWidth="12" />
              {isSel && (
                <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={selHighlight} strokeWidth={strokeWidth + 3.2} opacity="0.45" className="no-print" />
              )}
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinecap="round" opacity={isDraft ? 0.82 : 1} />
            </>
          )}
          {endArrowPts && <polygon points={endArrowPts} fill={stroke} opacity={isDraft ? 0.85 : 1} />}
          {startArrowPts && <polygon points={startArrowPts} fill={stroke} opacity={isDraft ? 0.85 : 1} />}

          {displayLabel && (
            <g pointerEvents="none">
              <rect
                x={labelAnchorX - Math.max(16, displayLabel.length * (fontSize * 0.34))}
                y={labelAnchorY - fontSize - 5}
                width={Math.max(32, displayLabel.length * (fontSize * 0.68))}
                height={fontSize + 4}
                rx="3"
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke={stroke}
                strokeWidth="0.7"
              />
              <text
                x={labelAnchorX}
                y={labelAnchorY - 4}
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight="800"
                fill={stroke}
              >
                {displayLabel}
              </text>
            </g>
          )}

          {isSel && !compactPrintOnly && !isMultiSelected && !eraserActive && (
            <g className="no-print">
              <circle
                cx={p1.x} cy={p1.y} r="5.5" fill="#FFFFFF" stroke={selHighlight} strokeWidth="2" style={{ cursor: 'grab' }}
                onPointerDown={(e) => onShapeHandlePointerDown(e, sh, 'p1')}
              />
              <circle
                cx={p2.x} cy={p2.y} r="5.5" fill={selHighlight} stroke="#FFFFFF" strokeWidth="1.8" style={{ cursor: 'grab' }}
                onPointerDown={(e) => onShapeHandlePointerDown(e, sh, 'p2')}
              />
            </g>
          )}
        </g>
      );
    }

    // 3. BOX-BASED SHAPES & SYMBOLS
    const bPct = getPaintShapeBoundsPct(sh);
    const tl = pctToSvg(bPct.x1, bPct.y1);
    const br = pctToSvg(bPct.x2, bPct.y2);
    const x = tl.x;
    const y = tl.y;
    const w = Math.max(10, br.x - tl.x);
    const h = Math.max(10, br.y - tl.y);
    const cx = x + w / 2;
    const cy = y + h / 2;
    const isSym = isSymbolShape(sh.shapeType);
    const fillProp = fill === 'none' ? 'none' : fill;
    const hitFill = fill === 'none' ? 'rgba(0,0,0,0.001)' : fill;

    return (
      <g
        key={sh.id || 'draft-box'}
        style={{ cursor: cursorStyle }}
        pointerEvents={interactiveEvents}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => handleDown(e, sh, isDraft)}
      >
        <g transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined} opacity={isDraft ? 0.82 : 1}>
          {isSym && renderVectorSymbol(sh, x, y, w, h, stroke, fill, fillOpacity, strokeWidth)}

          {sh.shapeType === 'rect' && (
            <rect x={x} y={y} width={w} height={h} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
          )}
          {sh.shapeType === 'round_rect' && (
            <rect x={x} y={y} width={w} height={h} rx={Math.min(12, Math.min(w, h) * 0.25)} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
          )}
          {sh.shapeType === 'ellipse' && (
            <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
          )}
          {sh.shapeType === 'triangle' && (
            <polygon points={`${cx},${y} ${x + w},${y + h} ${x},${y + h}`} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'right_triangle' && (
            <polygon points={`${x},${y} ${x + w},${y + h} ${x},${y + h}`} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'diamond' && (
            <polygon points={`${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'pentagon' && (
            <polygon points={buildRegularPolygonPoints(x, y, w, h, 5, -Math.PI / 2)} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'hexagon' && (
            <polygon points={buildRegularPolygonPoints(x, y, w, h, 6, 0)} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'octagon' && (
            <polygon points={buildRegularPolygonPoints(x, y, w, h, 8, Math.PI / 8)} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'trapezoid' && (
            <polygon points={`${x + w * 0.18},${y} ${x + w * 0.82},${y} ${x + w},${y + h} ${x},${y + h}`} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'star' && (
            <polygon points={buildStarPoints(x, y, w, h)} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinejoin="round" />
          )}
          {sh.shapeType === 'u_arrow' && (() => {
            const topY = y + h * 0.25;
            const botY = y + h * 0.78;
            const rU = Math.max(6, (botY - topY) / 2);
            const rightTurnX = Math.max(x + w * 0.45, x + w - rU - 2);
            const arrowTipX = x + 3;
            const dU = `M ${x + 4} ${topY} L ${rightTurnX} ${topY} A ${rU} ${rU} 0 0 1 ${rightTurnX} ${botY} L ${arrowTipX + 7} ${botY}`;
            return (
              <g>
                <rect x={x} y={y} width={w} height={h} fill="rgba(0,0,0,0.001)" />
                <path d={dU} fill="none" stroke={stroke} strokeWidth={Math.max(2, strokeWidth)} strokeDasharray={dash} strokeLinecap="round" />
                <polygon points={buildArrowheadPoints(rightTurnX, botY, arrowTipX, botY, Math.max(8, strokeWidth * 3.5))} fill={stroke} />
              </g>
            );
          })()}
          {sh.shapeType === 'hatch_rect' && (() => {
            const step = 9;
            const lines = [];
            for (let d = -h; d < w + h; d += step) {
              const lx1 = Math.max(x, x + d);
              const ly1 = Math.min(y + h, y + h - Math.max(0, d - w));
              const lx2 = Math.min(x + w, x + d + h);
              const ly2 = Math.max(y, y + Math.max(0, -d));
              // Clean clipped diagonal hatch inside (x,y,w,h)
              const tStart = Math.max(0, -d);
              const tEnd = Math.min(h, w - d);
              if (tEnd > tStart) {
                lines.push(
                  <line
                    key={d}
                    x1={x + d + tStart}
                    y1={y + tStart}
                    x2={x + d + tEnd}
                    y2={y + tEnd}
                    stroke={stroke}
                    strokeWidth="0.9"
                    opacity="0.52"
                  />
                );
              }
              void lx1; void ly1; void lx2; void ly2;
            }
            return (
              <g>
                <rect x={x} y={y} width={w} height={h} fill={hitFill} fillOpacity={fill === 'none' ? 1 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
                {lines}
              </g>
            );
          })()}
          {sh.shapeType === 'cross_box' && (
            <g>
              <rect x={x} y={y} width={w} height={h} fill={fillProp === 'none' ? '#F8FAFC' : fillProp} fillOpacity={fillProp === 'none' ? 0.55 : fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash} />
              <line x1={x} y1={y} x2={x + w} y2={y + h} stroke={stroke} strokeWidth={Math.max(1.1, strokeWidth * 0.7)} strokeDasharray="4 2" />
              <line x1={x + w} y1={y} x2={x} y2={y + h} stroke={stroke} strokeWidth={Math.max(1.1, strokeWidth * 0.7)} strokeDasharray="4 2" />
              {!sh.label && w > 24 && (
                <text x={cx} y={cy + 3} textAnchor="middle" fontSize="6.5" fontWeight="900" fill={stroke} pointerEvents="none">OTS</text>
              )}
            </g>
          )}
          {sh.shapeType === 'callout' && (() => {
            const boxH = Math.max(12, h * 0.74);
            const pathD = `M ${x + 5} ${y} H ${x + w - 5} Q ${x + w} ${y} ${x + w} ${y + 5} V ${y + boxH - 5} Q ${x + w} ${y + boxH} ${x + w - 5} ${y + boxH} H ${x + w * 0.42} L ${x + w * 0.16} ${y + h} L ${x + w * 0.24} ${y + boxH} H ${x + 5} Q ${x} ${y + boxH} ${x} ${y + boxH - 5} V ${y + 5} Q ${x} ${y} ${x + 5} ${y} Z`;
            return (
              <g>
                <path d={pathD} fill={fillProp === 'none' ? '#FFFBEB' : fillProp} fillOpacity={fillProp === 'none' ? 0.96 : Math.max(0.25, fillOpacity)} stroke={stroke} strokeWidth={Math.max(1.4, strokeWidth * 0.85)} strokeLinejoin="round" />
                <text x={cx} y={y + boxH / 2 + fontSize * 0.34} textAnchor="middle" fontSize={fontSize} fontWeight="800" fill={stroke} pointerEvents="none">
                  {sh.label || 'Note'}
                </text>
              </g>
            );
          })()}
          {sh.shapeType === 'cloud' && (
            <path
              d={buildRevisionCloudPath(x, y, w, h)}
              fill={hitFill}
              fillOpacity={fill === 'none' ? 1 : fillOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeDasharray={dash}
              strokeLinejoin="round"
            />
          )}
          {sh.shapeType === 'textbox' && (
            <>
              <rect x={x} y={y} width={w} height={h} rx="4" fill={fillProp === 'none' ? '#FFFDF8' : fillProp} fillOpacity={fillProp === 'none' ? 0.94 : Math.max(0.25, fillOpacity)} stroke={stroke} strokeWidth={Math.max(1.2, strokeWidth * 0.8)} strokeDasharray={dash} />
              <text x={cx} y={cy + fontSize * 0.34} textAnchor="middle" fontSize={fontSize} fontWeight="800" fill={stroke} pointerEvents="none">
                {sh.label || 'Note'}
              </text>
            </>
          )}

          {/* Optional label on geometric shapes */}
          {!isSym && sh.shapeType !== 'textbox' && sh.shapeType !== 'callout' && sh.label && (
            <text x={cx} y={cy + fontSize * 0.34} textAnchor="middle" fontSize={fontSize} fontWeight="800" fill={stroke} pointerEvents="none">
              {sh.label}
            </text>
          )}
        </g>

        {/* Live Size Readout while drawing box */}
        {isDraft && w > 18 && h > 14 && (
          <g pointerEvents="none">
            <rect x={cx - 26} y={y - 14} width="52" height="12" rx="3" fill="#0F172A" fillOpacity="0.88" />
            <text x={cx} y={y - 5.5} textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FDE68A">
              {`${(w / pxPerFt).toFixed(1)}' × ${(h / pxPerFt).toFixed(1)}'`}
            </text>
          </g>
        )}

        {/* Selection Frame + 4 Corner Resize Handles + Rotate Handle */}
        {isSel && !compactPrintOnly && !eraserActive && (
          <g className="no-print">
            <rect x={x - 2} y={y - 2} width={w + 4} height={h + 4} fill="none" stroke={selHighlight} strokeWidth="1.3" strokeDasharray="4 2" pointerEvents="none" />
            {!isMultiSelected && (
              <>
                {[
                  { c: 'NW', hx: x, hy: y, cur: 'nwse-resize' },
                  { c: 'NE', hx: x + w, hy: y, cur: 'nesw-resize' },
                  { c: 'SW', hx: x, hy: y + h, cur: 'nesw-resize' },
                  { c: 'SE', hx: x + w, hy: y + h, cur: 'nwse-resize' },
                ].map((hnd) => (
                  <rect
                    key={hnd.c}
                    x={hnd.hx - 4} y={hnd.hy - 4} width="8" height="8" rx="1.5"
                    fill="#FFFFFF" stroke={selHighlight} strokeWidth="1.7"
                    style={{ cursor: hnd.cur }}
                    onPointerDown={(e) => onShapeHandlePointerDown(e, sh, hnd.c)}
                  />
                ))}
                <g
                  transform={`translate(${cx}, ${y - 13})`}
                  style={{ cursor: 'pointer' }}
                  onPointerDown={(e) => { e.stopPropagation(); onShapeRotateClick?.(sh.id, 45); }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <circle cx="0" cy="0" r="6.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.2" />
                  <text x="0" y="2.3" textAnchor="middle" fontSize="7.2" fontWeight="900" fill="#FFFFFF" pointerEvents="none">↻</text>
                </g>
              </>
            )}
          </g>
        )}
      </g>
    );
  };

  return (
    <g>
      {shapes.map((sh) => renderShapeItem(sh, false))}
      {draftShape && renderShapeItem(draftShape, true)}
    </g>
  );
}
