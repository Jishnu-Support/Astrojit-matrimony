import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Layers, Zap, Droplets, Camera, Home, Bath, Trash2, Copy,
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Move, Play, Pause,
  Sun, Sunset, Moon, Sofa, MousePointer2, Compass, Eye,
  RotateCw, RotateCcw, CheckSquare, FlipHorizontal2, FlipVertical2
} from 'lucide-react';
import {
  roundHalf,
  rectToPoly,
  getPolyBounds,
  getPolyArea,
  getPolyEdges,
  getPolyLabelPoint,
  isRectPoly,
  formatFtDim,
  ensureRoomPoly,
  generateSmartDefaultColumns,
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
  GATE_LIGHT_COLORS,
  getCompoundWallHeights,
  getCompoundGateLights,
  getEdgeWallThicknessIn,
  normalizeWallSpecs,
  computeOuterWallDesignDims,
} from '../utils/vastuWallEngine';
import { isConstrainedMobileBrowser } from '../utils/mobilePerf';

// Recursively release Three.js GPU geometries, materials & CanvasTextures to prevent WebGL VRAM leaks on iOS/Android/Desktop
function disposeThreeSubtree(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const texKeys = ['map', 'alphaMap', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'lightMap'];

  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        materials.add(m);
        texKeys.forEach((k) => {
          if (m[k] && typeof m[k].dispose === 'function') textures.add(m[k]);
        });
      });
    }
  });

  textures.forEach((t) => {
    try {
      if (t.image && t.image instanceof HTMLCanvasElement) {
        t.image.width = 0;
        t.image.height = 0;
      }
      t.dispose();
    } catch {}
  });
  materials.forEach((m) => {
    try { m.dispose(); } catch {}
  });
  geometries.forEach((g) => {
    try { g.dispose(); } catch {}
  });
}

const SWATCHES_3D = [
  { color: '#FFFFFF', border: '#64748B', wall: '#FFFFFF' },
  { color: '#FEF9C3', border: '#CA8A04', wall: '#FEFCE8' },
  { color: '#FEF3C7', border: '#D97706', wall: '#FBF3E4' },
  { color: '#FFEDD5', border: '#EA580C', wall: '#FFF1E6' },
  { color: '#FEE2E2', border: '#DC2626', wall: '#FDF2F2' },
  { color: '#FCE7F3', border: '#DB2777', wall: '#FDF2F8' },
  { color: '#EDE9FE', border: '#7C3AED', wall: '#F3F0FF' },
  { color: '#DBEAFE', border: '#2563EB', wall: '#EFF6FF' },
  { color: '#CFFAFE', border: '#0891B2', wall: '#ECFEFF' },
  { color: '#D1FAE5', border: '#059669', wall: '#ECFDF5' },
  { color: '#ECFCCB', border: '#65A30D', wall: '#F7FEE7' },
  { color: '#F3E5D8', border: '#92400E', wall: '#FAF5F0' },
  { color: '#F1F5F9', border: '#475569', wall: '#F1F5F9' },
];

function zoneFromPct(cxPct, cyPct) {
  const col = cxPct < 33.3 ? 0 : cxPct > 66.6 ? 2 : 1;
  const row = cyPct < 33.3 ? 0 : cyPct > 66.6 ? 2 : 1;
  const grid = [['NW', 'N', 'NE'], ['W', 'C', 'E'], ['SW', 'S', 'SE']];
  return grid[row][col];
}

// Procedural High-Res Canvas PBR Textures (Zero external network fetches!)
function createProceduralTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (kind === 'marble') {
    ctx.fillStyle = '#F8F4EC';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(180,165,145,0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 64);
      ctx.lineTo(256, i * 64);
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64, 256);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(195,180,160,0.16)';
    for (let v = 0; v < 8; v++) {
      ctx.beginPath();
      ctx.moveTo(v * 35, 0);
      ctx.bezierCurveTo(v * 30 + 25, 80, v * 28 - 20, 170, v * 35 + 15, 256);
      ctx.stroke();
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#C89B6E';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#BE8E5E' : '#CFA376';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = '#8C6239';
      ctx.fillRect(0, y + 30, 256, 2);
      ctx.fillStyle = 'rgba(120,75,35,0.12)';
      for (let g = 0; g < 6; g++) ctx.fillRect(0, y + g * 5, 256, 1);
    }
  } else if (kind === 'tile') {
    ctx.fillStyle = '#EEF2F6';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.moveTo(0, i); ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (kind === 'grass') {
    ctx.fillStyle = '#6FA35A';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(85,135,62,0.45)' : 'rgba(135,180,102,0.4)';
      ctx.fillRect((i * 73) % 256, (i * 137) % 256, 3, 3);
    }
  } else if (kind === 'road') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#F8FAFC';
    for (let y = 12; y < 256; y += 48) ctx.fillRect(123, y, 10, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Create crisp floating text label sprite for rooms / utilities
function createLabelSprite(text, subText = '', bg = 'rgba(15, 23, 42, 0.82)') {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 10, 300, 76, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text.slice(0, 20), 160, 44);
  if (subText) {
    ctx.fillStyle = '#FDE68A';
    ctx.font = 'bold 20px Segoe UI, sans-serif';
    ctx.fillText(subText, 160, 72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(7.5, 2.25, 1);
  return sprite;
}

/**
 * Photorealistic Three.js WebGL 3D Architectural Vastu & MEP Studio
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
  wallSpecs = DEFAULT_WALL_SPECS,
  showMep = true,
  show2DElec = true,
  show2DPlumb = true,
  show2DColumns = true,
  show2DOpenings = true,
  show2DFurniture = true,
  clientName = '',
  cadExtras = {},
  onUpdateCadExtras,
  onUpdateRooms,
  onAddCustomRoom,
  onDuplicateRoom,
  onDuplicateRooms,
  onDeleteRoom,
  onDeleteRooms,
  onMergeRooms,
  onUpdateSetbacks,
  onTransformWholePlan,
  onBeforeCommit,
}) {
  const mountRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const sceneRef = useRef(null);
  const roomMeshesRef = useRef([]);
  const fanRefs = useRef([]);
  const autoSpinRef = useRef(false);
  const toolModeRef = useRef('orbit');
  const liveRef = useRef({});

  const [toolMode, setToolMode] = useState('orbit'); // 'orbit' | 'drag' | 'move-plan'
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [lightMode, setLightMode] = useState('day'); // 'day' | 'sunset' | 'night'
  const [wallMode, setWallMode] = useState('cutaway'); // 'cutaway' | 'full' | 'roof'
  const [stackAllFloors, setStackAllFloors] = useState(floors.length > 1);
  const [show3DElec, setShow3DElec] = useState(show2DElec);
  const [show3DPlumb, setShow3DPlumb] = useState(show2DPlumb);
  const [showStaging, setShowStaging] = useState(false); // Exact 2D design by default; optional Auto-Stage toggle
  const [showLabels, setShowLabels] = useState(true);
  const [autoSpin, setAutoSpin] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState([]);

  useEffect(() => { setShow3DElec(show2DElec); }, [show2DElec]);
  useEffect(() => { setShow3DPlumb(show2DPlumb); }, [show2DPlumb]);

  autoSpinRef.current = autoSpin;
  toolModeRef.current = toolMode;

  const { plotW = 40, plotH = 30, buildW = 30, buildH = 22, setbacks = {}, portico, parking, layoutBoxes = [] } = plan || {};
  const bOffX = Number(setbacks.west) || Math.max(2, (plotW - buildW) / 2);
  const bOffY = Number(setbacks.north) || Math.max(2, (plotH - buildH) / 2);
  const planRotation = ((Number(cadExtras?.planRotation) || 0) % 360 + 360) % 360;

  const resolvedActiveBoxes = useMemo(
    () =>
      (layoutBoxes || []).map((rm) => {
        const poly = ensureRoomPoly(rm, buildW, buildH);
        const bounds = getPolyBounds(poly);
        const area = Math.round(getPolyArea(poly));
        const labelPt = getPolyLabelPoint(poly);
        const edges = getPolyEdges(poly);
        const isPolyShape = !isRectPoly(poly);
        return {
          ...rm,
          poly,
          edges,
          isPolyShape,
          xFt: bounds.x,
          yFt: bounds.y,
          wFt: bounds.w,
          hFt: bounds.h,
          area,
          labelPt,
        };
      }),
    [layoutBoxes, buildW, buildH]
  );

  const selectedRoomId = selectedRoomIds.length === 1 ? selectedRoomIds[0] : null;
  const isMultiSelected = selectedRoomIds.length > 1;
  const selectedRoomObjs = resolvedActiveBoxes.filter((r) => selectedRoomIds.includes(r.id));
  const selectedRoomObj = selectedRoomId ? resolvedActiveBoxes.find((r) => r.id === selectedRoomId) : null;

  const freezeOtherRooms = (excludeId) => {
    const map = {};
    resolvedActiveBoxes.forEach((r) => {
      if (r.id === excludeId) return;
      if (typeof r.customX !== 'number' || !Array.isArray(r.poly)) {
        map[r.id] = {
          poly: r.poly,
          customX: roundHalf(r.xFt),
          customY: roundHalf(r.yFt),
          customW: roundHalf(r.wFt),
          customH: roundHalf(r.hFt),
          area: r.area,
        };
      }
    });
    return map;
  };

  const nudgeSelectedRooms = (dxFt, dyFt) => {
    if (selectedRoomObjs.length === 0 || !onUpdateRooms) return;
    onBeforeCommit?.();
    const gb = getRoomsGroupBounds(selectedRoomObjs);
    const cdx = Math.max(-gb.x, Math.min(buildW - gb.maxX, roundHalf(dxFt)));
    const cdy = Math.max(-gb.y, Math.min(buildH - gb.maxY, roundHalf(dyFt)));
    const patches = { ...freezeOtherRooms(null) };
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
        zone: zoneFromPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100),
      };
    });
    onUpdateRooms(patches);
  };

  const resizeSelectedRooms = (dwFt, dhFt) => {
    if (selectedRoomObjs.length === 0 || !onUpdateRooms) return;
    onBeforeCommit?.();
    const patches = { ...freezeOtherRooms(null) };
    selectedRoomObjs.forEach((rm) => {
      const rx = roundHalf(rm.xFt);
      const ry = roundHalf(rm.yFt);
      const nw = Math.max(2.5, Math.min(buildW - rx, roundHalf(rm.wFt + dwFt)));
      const nh = Math.max(2.5, Math.min(buildH - ry, roundHalf(rm.hFt + dhFt)));
      const sx = nw / Math.max(0.5, rm.wFt);
      const sy = nh / Math.max(0.5, rm.hFt);
      const nextPoly = rm.poly.map((pt) => ({
        x: Math.max(0, Math.min(buildW, roundHalf(rx + (pt.x - rx) * sx))),
        y: Math.max(0, Math.min(buildH, roundHalf(ry + (pt.y - ry) * sy))),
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

  const rotateOrFlip3DRooms = (action) => {
    if (selectedRoomObjs.length === 0 || !onUpdateRooms) return;
    onBeforeCommit?.();
    if (selectedRoomObjs.length === 1) {
      const rm = selectedRoomObjs[0];
      const nextPoly = transformRoomPoly(rm.poly, action, buildW, buildH);
      const nb = getPolyBounds(nextPoly);
      const lp = getPolyLabelPoint(nextPoly);
      onUpdateRooms({
        ...freezeOtherRooms(rm.id),
        [rm.id]: {
          poly: nextPoly,
          customX: nb.x,
          customY: nb.y,
          customW: nb.w,
          customH: nb.h,
          length: nb.w,
          breadth: nb.h,
          area: Math.round(getPolyArea(nextPoly)),
          zone: zoneFromPct((lp.x / Math.max(1, buildW)) * 100, (lp.y / Math.max(1, buildH)) * 100),
        },
      });
    } else {
      const patches = transformGroupRooms({
        rooms: resolvedActiveBoxes,
        roomIds: selectedRoomIds,
        action,
        buildW,
        buildH,
      });
      if (Object.keys(patches).length > 0) {
        onUpdateRooms({ ...freezeOtherRooms(null), ...patches });
      }
    }
  };

  const apply3DWholePlanTransform = (action) => {
    if (!onTransformWholePlan) return;
    const cols = Array.isArray(cadExtras?.columns)
      ? cadExtras.columns
      : generateSmartDefaultColumns(buildW, buildH, resolvedActiveBoxes);
    const res = transformWholePlanGeometry({
      action,
      buildW,
      buildH,
      plotW,
      plotH,
      facingDir,
      rooms: resolvedActiveBoxes,
      columns: cols,
      openings: Array.isArray(cadExtras?.openings) ? cadExtras.openings : [],
      wiringNodes: cadExtras?.wiringNodes || {},
      ohtPos: cadExtras?.utilitiesPos?.oht || null,
    });
    onTransformWholePlan(res);
    if (planRotation !== 0 && onUpdateCadExtras) {
      onUpdateCadExtras((prev) => ({ ...(prev || {}), planRotation: 0 }));
    }
  };

  liveRef.current = {
    plotW, plotH, buildW, buildH, setbacks, planRotation,
    resolvedActiveBoxes, selectedRoomIds, multiSelectMode,
    onUpdateRooms, onUpdateSetbacks, onBeforeCommit,
  };

  const setCameraPreset = (preset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    setAutoSpin(false);
    const maxDim = Math.max(plotW, plotH);
    if (preset === 'persp') {
      cam.position.set(maxDim * 0.92, maxDim * 0.78, maxDim * 0.92);
      ctrl.target.set(0, 3, 0);
    } else if (preset === 'top') {
      cam.position.set(0, maxDim * 1.45, 0.1);
      ctrl.target.set(0, 0, 0);
    } else if (preset === 'front') {
      if (facingDir === 'N') cam.position.set(0, 14, -maxDim * 1.15);
      else if (facingDir === 'S') cam.position.set(0, 14, maxDim * 1.15);
      else if (facingDir === 'W') cam.position.set(-maxDim * 1.15, 14, 0);
      else cam.position.set(maxDim * 1.15, 14, 0);
      ctrl.target.set(0, 4, 0);
    } else if (preset === 'eye') {
      cam.position.set(plotW * 0.55, 5.5, plotH * 0.55);
      ctrl.target.set(0, 4.5, 0);
    }
    ctrl.update();
  };

  const handleExport3DPng = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `${String(clientName || 'Astrojit').replace(/\s+/g, '_')}_Realistic_3D_Vastu.png`;
    a.click();
  };

  // Initialize Three.js WebGL Renderer, Camera, OrbitControls & Animation Loop ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 840;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 2500);
    const maxDim = Math.max(plotW, plotH, 36);
    camera.position.set(maxDim * 0.92, maxDim * 0.78, maxDim * 0.92);
    cameraRef.current = camera;

    const isMobileLite = isConstrainedMobileBrowser();
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobileLite,
        preserveDrawingBuffer: !isMobileLite,
        powerPreference: isMobileLite ? 'default' : 'high-performance',
      });
    } catch {
      return undefined;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobileLite ? 1.25 : 2));
    renderer.shadowMap.enabled = !isMobileLite;
    if (!isMobileLite) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    rendererRef.current = renderer;

    const onContextLost = (e) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 12;
    controls.maxDistance = 160;
    controls.target.set(0, 3, 0);
    controls.update();
    controlsRef.current = controls;

    // Raycaster for 3D Room Multi-Selection (Shift+Click), Multi-Room Drag & Whole-Plan Move!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let draggingRoom = null;
    let draggingWholePlan = null;
    let downPos = { x: 0, y: 0 };

    const getNdc = (ev) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev) => {
      downPos = { x: ev.clientX, y: ev.clientY };
      const st = liveRef.current;

      if (toolModeRef.current === 'move-plan') {
        getNdc(ev);
        raycaster.setFromCamera(pointer, camera);
        const hitPt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
          controls.enabled = false;
          setAutoSpin(false);
          st.onBeforeCommit?.();
          draggingWholePlan = {
            startWorldX: hitPt.x,
            startWorldZ: hitPt.z,
            startWest: Number(st.setbacks?.west) || Math.max(2, (st.plotW - st.buildW) / 2),
            startNorth: Number(st.setbacks?.north) || Math.max(2, (st.plotH - st.buildH) / 2),
          };
        }
        return;
      }

      if (toolModeRef.current !== 'drag') return;
      getNdc(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(roomMeshesRef.current, false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object;
        const rm = hitMesh.userData?.room;
        if (rm) {
          const additive = ev.shiftKey || st.multiSelectMode;
          if (additive) {
            setSelectedRoomIds((prev) => (prev.includes(rm.id) ? prev.filter((id) => id !== rm.id) : [...prev, rm.id]));
            return;
          }
          controls.enabled = false;
          setAutoSpin(false);
          const groupIds = st.selectedRoomIds.includes(rm.id) && st.selectedRoomIds.length > 1
            ? st.selectedRoomIds
            : [rm.id];
          setSelectedRoomIds(groupIds);
          st.onBeforeCommit?.();
          const hitPt = new THREE.Vector3();
          raycaster.ray.intersectPlane(groundPlane, hitPt);
          const groupSnaps = (st.resolvedActiveBoxes || [])
            .filter((b) => groupIds.includes(b.id))
            .map((b) => ({
              id: b.id,
              xFt: b.xFt,
              yFt: b.yFt,
              wFt: b.wFt,
              hFt: b.hFt,
              poly: Array.isArray(b.poly) ? b.poly.map((p) => ({ x: p.x, y: p.y })) : rectToPoly(b.xFt, b.yFt, b.wFt, b.hFt),
            }));
          draggingRoom = {
            startWorldX: hitPt.x,
            startWorldZ: hitPt.z,
            groupSnaps,
            planRotRad: ((st.planRotation || 0) * Math.PI) / 180,
          };
        }
      }
    };

    const onPointerMove = (ev) => {
      const st = liveRef.current;
      if (draggingWholePlan) {
        getNdc(ev);
        raycaster.setFromCamera(pointer, camera);
        const hitPt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
          const dx = hitPt.x - draggingWholePlan.startWorldX;
          const dz = hitPt.z - draggingWholePlan.startWorldZ;
          const maxW = Math.max(0, st.plotW - st.buildW);
          const maxN = Math.max(0, st.plotH - st.buildH);
          const nextWest = Math.max(0, Math.min(maxW, roundHalf(draggingWholePlan.startWest + dx)));
          const nextNorth = Math.max(0, Math.min(maxN, roundHalf(draggingWholePlan.startNorth + dz)));
          st.onUpdateSetbacks?.({
            enabled: true,
            west: nextWest,
            east: roundHalf(Math.max(0, maxW - nextWest)),
            north: nextNorth,
            south: roundHalf(Math.max(0, maxN - nextNorth)),
          });
        }
        return;
      }

      if (!draggingRoom) return;
      getNdc(ev);
      raycaster.setFromCamera(pointer, camera);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        const wdx = hitPt.x - draggingRoom.startWorldX;
        const wdz = hitPt.z - draggingRoom.startWorldZ;
        // Inverse-rotate drag vector by building rotation so drag follows camera intuitively!
        const cos = Math.cos(draggingRoom.planRotRad);
        const sin = Math.sin(draggingRoom.planRotRad);
        const ldx = wdx * cos + wdz * sin;
        const ldz = -wdx * sin + wdz * cos;

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        draggingRoom.groupSnaps.forEach((s) => {
          if (s.xFt < minX) minX = s.xFt;
          if (s.yFt < minY) minY = s.yFt;
          if (s.xFt + s.wFt > maxX) maxX = s.xFt + s.wFt;
          if (s.yFt + s.hFt > maxY) maxY = s.yFt + s.hFt;
        });
        const shiftX = Math.max(-minX, Math.min(st.buildW - maxX, roundHalf(ldx)));
        const shiftY = Math.max(-minY, Math.min(st.buildH - maxY, roundHalf(ldz)));
        const patches = {};
        draggingRoom.groupSnaps.forEach((s) => {
          const movedPoly = s.poly.map((pt) => ({
            x: Math.max(0, Math.min(st.buildW, roundHalf(pt.x + shiftX))),
            y: Math.max(0, Math.min(st.buildH, roundHalf(pt.y + shiftY))),
          }));
          const nb = getPolyBounds(movedPoly);
          const lp = getPolyLabelPoint(movedPoly);
          patches[s.id] = {
            poly: movedPoly,
            customX: nb.x,
            customY: nb.y,
            customW: nb.w,
            customH: nb.h,
            length: nb.w,
            breadth: nb.h,
            area: Math.round(getPolyArea(movedPoly)),
            zone: zoneFromPct((lp.x / Math.max(1, st.buildW)) * 100, (lp.y / Math.max(1, st.buildH)) * 100),
          };
        });
        st.onUpdateRooms?.(patches);
      }
    };

    const onPointerUp = (ev) => {
      if (draggingWholePlan) {
        draggingWholePlan = null;
        controls.enabled = true;
        return;
      }
      if (draggingRoom) {
        draggingRoom = null;
        controls.enabled = true;
        return;
      }
      // Click / Shift+Click to select or multi-select rooms even in Orbit mode (if pointer moved < 5px)
      if (Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) < 5) {
        const st = liveRef.current;
        getNdc(ev);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(roomMeshesRef.current, false);
        if (hits.length > 0 && hits[0].object.userData?.room) {
          const rid = hits[0].object.userData.room.id;
          if (ev.shiftKey || st.multiSelectMode) {
            setSelectedRoomIds((prev) => (prev.includes(rid) ? prev.filter((id) => id !== rid) : [...prev, rid]));
          } else {
            setSelectedRoomIds([rid]);
          }
        } else if (!ev.shiftKey && !st.multiSelectMode) {
          setSelectedRoomIds([]);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 840;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    let isDisposed = false;
    const animate = () => {
      if (isDisposed || document.hidden) {
        animId = 0;
        return;
      }
      animId = requestAnimationFrame(animate);
      controls.autoRotate = autoSpinRef.current;
      controls.autoRotateSpeed = 1.6;
      controls.update();
      // Gently spin all 3D ceiling fans!
      fanRefs.current.forEach((fan) => {
        if (fan) fan.rotation.y += 0.08;
      });
      renderer.render(scene, camera);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (!isDisposed && !animId) {
        animate();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    animate();

    return () => {
      isDisposed = true;
      if (animId) cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
      while (scene.children.length > 0) {
        const child = scene.children[0];
        disposeThreeSubtree(child);
        scene.remove(child);
      }
      roomMeshesRef.current = [];
      fanRefs.current = [];
      controls.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss?.();
      } catch {}
      renderer.domElement.width = 0;
      renderer.domElement.height = 0;
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Rebuild Photorealistic 3D Architectural Scene whenever plan, floors, lighting, or modes change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !plan) return;
    const isMobileLite = isConstrainedMobileBrowser();

    // Clear and dispose previous scene GPU geometries, materials & procedural textures
    while (scene.children.length > 0) {
      const child = scene.children[0];
      disposeThreeSubtree(child);
      scene.remove(child);
    }
    roomMeshesRef.current = [];
    fanRefs.current = [];

    // Sky & Atmospheric Fog by Time of Day (scales cleanly for large Parks, Zoos, Malls & Campuses)
    const maxPlotSpan = Math.max(plotW, plotH, 40);
    const skyColors = { day: 0xdbeafe, sunset: 0xfde68a, night: 0x0f172a };
    scene.background = new THREE.Color(skyColors[lightMode] || 0xdbeafe);
    scene.fog = new THREE.Fog(skyColors[lightMode] || 0xdbeafe, Math.max(110, maxPlotSpan * 2.5), Math.max(260, maxPlotSpan * 5.8));
    if (controlsRef.current) {
      controlsRef.current.maxDistance = Math.max(160, maxPlotSpan * 3.8);
    }

    // Realistic 3-Point Architectural Lighting + Soft Shadows (Shadows disabled on constrained mobile GPUs to stay within iOS/Android VRAM budgets)
    const hemi = new THREE.HemisphereLight(
      lightMode === 'night' ? 0x334155 : lightMode === 'sunset' ? 0xffedd5 : 0xf0f9ff,
      lightMode === 'night' ? 0x0f172a : 0x8d7b68,
      lightMode === 'night' ? 0.45 : lightMode === 'sunset' ? 0.75 : 0.85
    );
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(
      lightMode === 'night' ? 0x93c5fd : lightMode === 'sunset' ? 0xfb923c : 0xfffbeb,
      lightMode === 'night' ? 0.45 : lightMode === 'sunset' ? 1.55 : 1.45
    );
    sunLight.position.set(lightMode === 'sunset' ? -45 : 38, lightMode === 'sunset' ? 24 : 52, 32);
    if (!isMobileLite) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = Math.max(160, maxPlotSpan * 3.5);
      const dShadow = Math.max(plotW, plotH) * 0.85;
      sunLight.shadow.camera.left = -dShadow;
      sunLight.shadow.camera.right = dShadow;
      sunLight.shadow.camera.top = dShadow;
      sunLight.shadow.camera.bottom = -dShadow;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    // Procedural PBR Textures
    const marbleTex = createProceduralTexture('marble');
    marbleTex.repeat.set(3, 3);
    const woodTex = createProceduralTexture('wood');
    woodTex.repeat.set(2, 2);
    const tileTex = createProceduralTexture('tile');
    tileTex.repeat.set(2, 2);
    const grassTex = createProceduralTexture('grass');
    grassTex.repeat.set(6, 6);
    const roadTex = createProceduralTexture('road');
    roadTex.repeat.set(1, 3);

    // World center helper: maps plot (xFt, yFt) -> Three.js (X, Z)
    const toWX = (xFt) => xFt - plotW / 2;
    const toWZ = (yFt) => yFt - plotH / 2;

    // 1. Lush Ground Plot Earth Base + Compound Boundary Wall
    const plotMesh = new THREE.Mesh(
      new THREE.BoxGeometry(plotW, 1.2, plotH),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 })
    );
    plotMesh.position.set(0, -0.6, 0);
    plotMesh.receiveShadow = true;
    scene.add(plotMesh);

    // Compound Boundary Wall (Synced to user Compound Wall Thickness, 4-Side Heights & Compound Gates!)
    const ws = normalizeWallSpecs(wallSpecs);
    const cwH = getCompoundWallHeights(ws);
    const cwT = Math.max(0.32, (Number(ws.compoundThicknessIn) || 9) / 12);
    const compGates = Array.isArray(ws.compoundGates) ? ws.compoundGates : [];
    const wallMatExt = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.85 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    const addCompWall = (w, h, d, x, y, z) => {
      if (w <= 0.05 || d <= 0.05 || h <= 0.05) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMatExt);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    };

    // Split each compound wall cleanly around any user-defined Compound Gate openings
    const buildSplitCompoundSide = (sideKey, sideLen, wallH) => {
      const isHoriz = sideKey === 'N' || sideKey === 'S';
      const sideGates = compGates
        .filter((g) => String(g.side || 'E').toUpperCase() === sideKey)
        .map((g) => {
          const w = Math.min(Math.max(2.5, Number(g.widthFt) || 10), Math.max(2.5, sideLen - 1));
          const off = Math.max(0.5, Math.min(Math.max(0.5, sideLen - w - 0.5), Number(g.offsetFt) || 2));
          return { start: off, end: off + w };
        })
        .sort((a, b) => a.start - b.start);

      const segs = [];
      let cursor = 0;
      sideGates.forEach((sg) => {
        if (sg.start > cursor + 0.05) segs.push([cursor, sg.start]);
        cursor = Math.max(cursor, sg.end);
      });
      if (cursor < sideLen - 0.05) segs.push([cursor, sideLen]);

      segs.forEach(([a, b]) => {
        const segLen = b - a;
        const midAlong = (a + b) / 2;
        if (isHoriz) {
          const z = sideKey === 'N' ? -plotH / 2 : plotH / 2;
          addCompWall(segLen, wallH, cwT, toWX(midAlong), wallH / 2, z);
        } else {
          const x = sideKey === 'E' ? plotW / 2 : -plotW / 2;
          addCompWall(cwT, wallH, segLen, x, wallH / 2, toWZ(midAlong));
        }
      });
    };

    buildSplitCompoundSide('N', plotW, cwH.north);
    buildSplitCompoundSide('S', plotW, cwH.south);
    buildSplitCompoundSide('E', plotH, cwH.east);
    buildSplitCompoundSide('W', plotH, cwH.west);

    // 1b. Realistic 3D Compound Gates, Masonry Gate Pillars, Archways & Glowing Gate Pillar Lights
    if (compGates.length > 0) {
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
      const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 });
      const gatePanelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
      const gateGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.8 });
      const lampMetalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.7 });
      const isNightLike = lightingMode === 'night';
      const isSunsetLike = lightingMode === 'sunset';

      compGates.forEach((g) => {
        const gSide = String(g.side || 'E').toUpperCase();
        const isHoriz = gSide === 'N' || gSide === 'S';
        const sideLen = isHoriz ? plotW : plotH;
        const gW = Math.min(Math.max(2.5, Number(g.widthFt) || 10), Math.max(2.5, sideLen - 1));
        const gH = Math.max(3, Math.min(12, Number(g.heightFt) || 6.5));
        const gOff = Math.max(0.5, Math.min(Math.max(0.5, sideLen - gW - 0.5), Number(g.offsetFt) || 2));
        const pSizeFt = Math.max(0.9, (Number(g.pillarSizeIn) || 15) / 12);
        const pH = Math.max(gH + 0.3, Number(g.pillarHeightFt) || 7.5);
        const midAlong = gOff + gW / 2;

        // Gate group centered on the opening along the boundary wall, rotated so local +X runs along the gate width
        const gateGrp = new THREE.Group();
        if (gSide === 'N') {
          gateGrp.position.set(toWX(midAlong), 0, -plotH / 2);
        } else if (gSide === 'S') {
          gateGrp.position.set(toWX(midAlong), 0, plotH / 2);
        } else if (gSide === 'E') {
          gateGrp.position.set(plotW / 2, 0, toWZ(midAlong));
          gateGrp.rotation.y = -Math.PI / 2;
        } else {
          gateGrp.position.set(-plotW / 2, 0, toWZ(midAlong));
          gateGrp.rotation.y = -Math.PI / 2;
        }

        // Left & Right Masonry Gate Pillars with decorative stepped coping caps
        if (g.hasPillars !== false) {
          [-1, 1].forEach((dirSign) => {
            const px = dirSign * (gW / 2 + pSizeFt / 2);
            const pil = new THREE.Mesh(new THREE.BoxGeometry(pSizeFt, pH, pSizeFt), pillarMat);
            pil.position.set(px, pH / 2, 0);
            pil.castShadow = true;
            pil.receiveShadow = true;
            gateGrp.add(pil);

            const cap = new THREE.Mesh(new THREE.BoxGeometry(pSizeFt + 0.25, 0.28, pSizeFt + 0.25), wallCapMat);
            cap.position.set(px, pH + 0.14, 0);
            cap.castShadow = true;
            gateGrp.add(cap);

            // Subtle plinth band at pillar base
            const baseBand = new THREE.Mesh(new THREE.BoxGeometry(pSizeFt + 0.16, 0.6, pSizeFt + 0.16), wallCapMat);
            baseBand.position.set(px, 0.3, 0);
            gateGrp.add(baseBand);
          });
        }

        // Overhead Decorative Arch Beam for 'arch_double'
        const archTopY = pH + 1.25;
        if (g.gateType === 'arch_double') {
          const beamW = gW + pSizeFt * 2 + 0.4;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(beamW, 0.85, pSizeFt * 0.9), pillarMat);
          beam.position.set(0, archTopY - 0.42, 0);
          beam.castShadow = true;
          gateGrp.add(beam);
          const archCap = new THREE.Mesh(new THREE.BoxGeometry(beamW + 0.3, 0.22, pSizeFt + 0.2), wallCapMat);
          archCap.position.set(0, archTopY + 0.11, 0);
          gateGrp.add(archCap);
        }

        // Metallic Gate Leaves (vertical pickets, solid kick-plate, top/bottom rails & brass accents)
        const buildLeaf = (leafW, centerX) => {
          const leafGrp = new THREE.Group();
          leafGrp.position.set(centerX, 0, 0);
          const leafT = 0.14;
          const botClear = 0.25;
          const usableH = Math.max(2, gH - botClear);

          // Top, middle, bottom horizontal rails
          [botClear + 0.12, botClear + usableH * 0.42, gH - 0.12].forEach((ry) => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.16, leafT), gateFrameMat);
            rail.position.set(0, ry, 0);
            rail.castShadow = true;
            leafGrp.add(rail);
          });
          // Left & right stiles
          [-leafW / 2 + 0.08, leafW / 2 - 0.08].forEach((sx) => {
            const stile = new THREE.Mesh(new THREE.BoxGeometry(0.16, usableH, leafT), gateFrameMat);
            stile.position.set(sx, botClear + usableH / 2, 0);
            stile.castShadow = true;
            leafGrp.add(stile);
          });
          // Lower privacy steel sheet panel
          const panelH = usableH * 0.38;
          const panel = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.4, leafW - 0.24), panelH, 0.06), gatePanelMat);
          panel.position.set(0, botClear + 0.14 + panelH / 2, 0);
          panel.castShadow = true;
          leafGrp.add(panel);
          // Upper vertical iron picket bars
          const barCount = Math.max(3, Math.floor(leafW / 0.65));
          const upperH = usableH * 0.54;
          const upperY = botClear + usableH * 0.44 + upperH / 2;
          for (let bi = 1; bi < barCount; bi++) {
            const bx = -leafW / 2 + (leafW * bi) / barCount;
            const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, upperH, 6), gateFrameMat);
            bar.position.set(bx, upperY, 0);
            bar.castShadow = true;
            leafGrp.add(bar);
            // Gold spear finial on top of alternate bars
            if (bi % 2 === 1) {
              const finial = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 6), gateGoldMat);
              finial.position.set(bx, gH + 0.08, 0);
              leafGrp.add(finial);
            }
          }
          gateGrp.add(leafGrp);
        };

        if (g.gateType === 'sliding') {
          buildLeaf(gW - 0.12, 0);
          // Steel floor guide rail
          const track = new THREE.Mesh(new THREE.BoxGeometry(gW * 1.45, 0.08, 0.22), wallCapMat);
          track.position.set(gW * 0.18, 0.04, 0);
          gateGrp.add(track);
        } else if (g.gateType === 'single_swing' || g.gateType === 'wicket') {
          buildLeaf(gW - 0.14, 0);
        } else {
          // Double Swing / Arch + Double
          const halfW = gW / 2 - 0.12;
          buildLeaf(halfW, -gW / 4);
          buildLeaf(halfW, gW / 4);
          // Center gold handle bar
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.22), gateGoldMat);
          handle.position.set(0, Math.min(gH - 0.8, 3.6), 0);
          gateGrp.add(handle);
        }

        // Glowing 3D Gate Pillar Lights & Optional Center Arch Light
        const gateLights = getCompoundGateLights(g, plotW, plotH);
        const colDef = GATE_LIGHT_COLORS.find((c) => c.id === g.lightColor) || GATE_LIGHT_COLORS[0];
        const emissiveInt = isNightLike ? 2.6 : isSunsetLike ? 1.85 : 1.15;
        const glowMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: colDef.threeHex,
          emissiveIntensity: emissiveInt,
          roughness: 0.2,
        });

        gateLights.forEach((lt) => {
          const lx = lt.slot === 'left'
            ? -(gW / 2 + pSizeFt / 2)
            : lt.slot === 'right'
            ? (gW / 2 + pSizeFt / 2)
            : 0;
          const baseY = lt.slot === 'arch'
            ? (g.gateType === 'arch_double' ? archTopY + 0.22 : pH + 0.5)
            : (g.hasPillars !== false ? pH + 0.28 : gH + 0.25);

          const lampGrp = new THREE.Group();
          lampGrp.position.set(lx, baseY, 0);

          // Pedestal base
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.22, 12), lampMetalMat);
          ped.position.y = 0.11;
          lampGrp.add(ped);

          if (g.lightType === 'lantern') {
            const glass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.42), glowMat);
            glass.position.y = 0.52;
            lampGrp.add(glass);
            const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 4), lampMetalMat);
            roof.position.y = 0.96;
            roof.rotation.y = Math.PI / 4;
            lampGrp.add(roof);
          } else if (g.lightType === 'solar_led') {
            const diff = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.45, 16), glowMat);
            diff.position.y = 0.44;
            lampGrp.add(diff);
            const solarCap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.75), lampMetalMat);
            solarCap.position.y = 0.7;
            lampGrp.add(solarCap);
          } else if (g.lightType === 'bollard') {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.85, 14), lampMetalMat);
            body.position.y = 0.54;
            lampGrp.add(body);
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 14), glowMat);
            band.position.y = 0.78;
            lampGrp.add(band);
          } else if (g.lightType === 'flood') {
            const hood = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.35), lampMetalMat);
            hood.position.y = 0.36;
            lampGrp.add(hood);
            const lens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.06), glowMat);
            lens.position.set(0, 0.36, 0.18);
            lampGrp.add(lens);
          } else {
            // Classic Globe Pillar Lamp
            const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), glowMat);
            globe.position.y = 0.56;
            lampGrp.add(globe);
          }

          // Real Three.js PointLight illuminating the pillars & entrance driveway
          const pLight = new THREE.PointLight(
            colDef.threeHex,
            isNightLike ? 2.4 : isSunsetLike ? 1.45 : 0.65,
            16,
            1.6
          );
          pLight.position.set(0, 0.75, 0);
          lampGrp.add(pLight);

          gateGrp.add(lampGrp);
        });

        // Floating 3D Gate Label Sprite
        if (showLabels) {
          const lTxt = gateLights.length > 0 ? ` • ${gateLights.length}x${g.lightWatts}W Lights` : '';
          const sp = createLabelSprite(
            `${g.label || 'Main Gate'} (${gW}'×${gH}')`,
            `${gSide} Compound${lTxt}`,
            'rgba(15, 35, 64, 0.88)'
          );
          sp.scale.set(5.4, 1.5, 1);
          sp.position.set(0, Math.max(pH, g.gateType === 'arch_double' ? archTopY : pH) + 2.2, 0);
          gateGrp.add(sp);
        }

        scene.add(gateGrp);
      });
    }

    // Access Road outside Facing Side
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 });
    if (facingDir === 'E' || facingDir === 'W') {
      const road = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, plotH + 8), roadMat);
      road.position.set(facingDir === 'E' ? plotW / 2 + 5 : -plotW / 2 - 5, -0.05, 0);
      road.receiveShadow = true;
      scene.add(road);
    } else {
      const road = new THREE.Mesh(new THREE.BoxGeometry(plotW + 8, 0.2, 9), roadMat);
      road.position.set(0, -0.05, facingDir === 'N' ? -plotH / 2 - 5 : plotH / 2 + 5);
      road.receiveShadow = true;
      scene.add(road);
    }

    // 2. Ground-Level Borewell, Sump, Septic Tank (Exact 2D Dragged Positions from cadExtras.utilitiesPos!)
    const activeFloorPreset = (floors.find((f) => f.id === activeFloorId)?.preset) || 'ground';
    const isGroundOrStilt = activeFloorPreset === 'ground' || activeFloorPreset === 'stilt';

    const getUtilFt = (key, defX, defY) => {
      const saved = cadExtras?.utilitiesPos?.[key];
      if (saved && typeof saved.xPct === 'number') {
        return { x: (saved.xPct / 100) * plotW, y: (saved.yPct / 100) * plotH };
      }
      return { x: defX, y: defY };
    };
    const borePos = getUtilFt('borewell', plotW - 2.5, 2.5);
    const sumpPos = getUtilFt('sump', plotW - 7.5, 2.5);
    const sepPos = getUtilFt('septic', 3.0, 2.8);
    const ohtSaved = cadExtras?.utilitiesPos?.oht;
    const ohtPos = ohtSaved && typeof ohtSaved.xPct === 'number'
      ? { x: bOffX + (ohtSaved.xPct / 100) * buildW, y: bOffY + (ohtSaved.yPct / 100) * buildH }
      : { x: bOffX + 3.5, y: bOffY + buildH - 3.5 };
    const boreX = borePos.x, boreY = borePos.y;
    const sumpX = sumpPos.x, sumpY = sumpPos.y;
    const sepX = sepPos.x, sepY = sepPos.y;

    const addCylinderProp = (r, h, xFt, yFt, col, lbl) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, h, 20),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.2 })
      );
      mesh.position.set(toWX(xFt), h / 2, toWZ(yFt));
      mesh.castShadow = true;
      scene.add(mesh);
      if (showLabels) {
        const sp = createLabelSprite(lbl, '', 'rgba(30, 64, 175, 0.85)');
        sp.scale.set(4.2, 1.25, 1);
        sp.position.set(toWX(xFt), h + 1.4, toWZ(yFt));
        scene.add(sp);
      }
    };
    const hasBorewell = !cadExtras?.utilitiesHidden?.borewell;
    const hasSump = !cadExtras?.utilitiesHidden?.sump;
    const hasSeptic = !cadExtras?.utilitiesHidden?.septic;
    const hasOht = !cadExtras?.utilitiesHidden?.oht;
    const hasPortico = Boolean(portico) && !cadExtras?.utilitiesHidden?.portico;
    const hasParking = Boolean(parking) && !cadExtras?.utilitiesHidden?.parking;
    if (isGroundOrStilt) {
      if (hasBorewell) {
        addCylinderProp(1.0, 1.2, boreX, boreY, 0x2563eb, 'BORE');
      }
      if (hasSump) {
        const sumpBox = new THREE.Mesh(
          new THREE.BoxGeometry(4, 0.8, 3),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
        );
        sumpBox.position.set(toWX(sumpX), 0.4, toWZ(sumpY));
        sumpBox.castShadow = true;
        scene.add(sumpBox);
      }
      if (hasSeptic) {
        const sepBox = new THREE.Mesh(
          new THREE.BoxGeometry(4.5, 0.8, 3),
          new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.5 })
        );
        sepBox.position.set(toWX(sepX), 0.4, toWZ(sepY));
        sepBox.castShadow = true;
        scene.add(sepBox);
      }
    }

    // Helper: Add Realistic 3D Stylized Car
    const add3DCar = (cx, cz, rotDeg = 0) => {
      const carG = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 1.3, 8.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.65 })
      );
      body.position.y = 1.0;
      body.castShadow = true;
      carG.add(body);
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 1.0, 4.4),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.5 })
      );
      cabin.position.set(0, 2.0, -0.3);
      cabin.castShadow = true;
      carG.add(cabin);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
      [[-2.2, 2.4], [2.2, 2.4], [-2.2, -2.4], [2.2, -2.4]].forEach(([wx, wz]) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.5, 16), wheelMat);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(wx, 0.65, wz);
        carG.add(wh);
      });
      carG.rotation.y = (-rotDeg * Math.PI) / 180;
      carG.position.set(cx, 0.15, cz);
      scene.add(carG);
    };

    // Helper: Extrude arbitrary plot-local orthogonal polygon (L/T/U/Stepped Portico & Parking)
    const buildPlotPolyMesh = (pts, depth, yBottom, mat) => {
      const shape = new THREE.Shape();
      pts.forEach((pt, idx) => {
        const sx = toWX(pt.x);
        const sy = -toWZ(pt.y);
        if (idx === 0) shape.moveTo(sx, sy);
        else shape.lineTo(sx, sy);
      });
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      const posAttr = geo.attributes.position;
      const uvAttr = geo.attributes.uv;
      if (posAttr && uvAttr) {
        for (let i = 0; i < posAttr.count; i++) {
          uvAttr.setXY(i, posAttr.getX(i) / 10, posAttr.getY(i) / 10);
        }
        uvAttr.needsUpdate = true;
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = yBottom;
      return mesh;
    };

    // Exact Portico & Parking from 2D cadExtras.siteBoxes (Ground/Stilt ONLY! Supports custom L/T/U polygons)
    const sbPortico = cadExtras?.siteBoxes?.portico;
    if (hasPortico && activeFloorPreset === 'ground') {
      const pW = sbPortico?.w ?? ((porticoSide === 'E' || porticoSide === 'W') ? Math.min(portico.breadth, Math.max(4, plotW - bOffX - buildW - 0.8)) : Math.min(portico.length, buildW - 2));
      const pD = sbPortico?.h ?? ((porticoSide === 'E' || porticoSide === 'W') ? Math.min(portico.length, buildH - 4) : Math.min(portico.breadth, 5));
      const pX = sbPortico?.x ?? (porticoSide === 'W' ? Math.max(0.5, bOffX - pW) : porticoSide === 'E' ? bOffX + buildW : bOffX + 2);
      const pY = sbPortico?.y ?? (porticoSide === 'N' ? Math.max(0.5, bOffY - pD) : porticoSide === 'S' ? bOffY + buildH : bOffY + 4);
      const pPoly = (Array.isArray(sbPortico?.poly) && sbPortico.poly.length >= 4) ? sbPortico.poly : rectToPoly(pX, pY, pW, pD);
      const pIsPoly = !isRectPoly(pPoly);
      const slabMat = new THREE.MeshStandardMaterial({
        map: marbleTex,
        color: sbPortico?.color ? new THREE.Color(sbPortico.color) : 0xfef3c7,
        roughness: 0.5,
      });
      const pilMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.6 });
      if (pIsPoly) {
        const slab = buildPlotPolyMesh(pPoly, 0.6, 0, slabMat);
        slab.receiveShadow = true;
        scene.add(slab);
        pPoly.forEach((pt) => {
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.5, 14), pilMat);
          pil.position.set(toWX(pt.x), 4.0, toWZ(pt.y));
          pil.castShadow = true;
          scene.add(pil);
        });
        if (wallMode !== 'cutaway') {
          const canopy = buildPlotPolyMesh(pPoly, 0.5, 7.65, pilMat);
          canopy.castShadow = true;
          scene.add(canopy);
        }
      } else {
        const pBounds = getPolyBounds(pPoly);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(pBounds.w, 0.6, pBounds.h), slabMat);
        slab.position.set(toWX(pBounds.x + pBounds.w / 2), 0.3, toWZ(pBounds.y + pBounds.h / 2));
        slab.receiveShadow = true;
        scene.add(slab);
        [
          [pBounds.x + 0.5, pBounds.y + 0.5],
          [pBounds.x + pBounds.w - 0.5, pBounds.y + 0.5],
          [pBounds.x + 0.5, pBounds.y + pBounds.h - 0.5],
          [pBounds.x + pBounds.w - 0.5, pBounds.y + pBounds.h - 0.5],
        ].forEach(([px, py]) => {
          const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.5, 14), pilMat);
          pil.position.set(toWX(px), 4.0, toWZ(py));
          pil.castShadow = true;
          scene.add(pil);
        });
        if (wallMode !== 'cutaway') {
          const canopy = new THREE.Mesh(new THREE.BoxGeometry(pBounds.w + 0.6, 0.5, pBounds.h + 0.6), pilMat);
          canopy.position.set(toWX(pBounds.x + pBounds.w / 2), 7.9, toWZ(pBounds.y + pBounds.h / 2));
          canopy.castShadow = true;
          scene.add(canopy);
        }
      }
    }

    const sbParking = cadExtras?.siteBoxes?.parking;
    if (hasParking && isGroundOrStilt) {
      const pkW = sbParking?.w ?? Math.max(5, Math.min(parking.breadth, plotW - bOffX - buildW - 0.6));
      const pkD = sbParking?.h ?? Math.max(7, Math.min(parking.length, 10));
      const pkX = sbParking?.x ?? (parkingSide.includes('W') ? 0.8 : Math.min(plotW - pkW - 0.5, bOffX + buildW + 0.3));
      const pkY = sbParking?.y ?? (parkingSide.includes('N') ? 0.8 : Math.min(plotH - pkD - 0.5, bOffY + buildH - pkD + 1));
      const pkPoly = (Array.isArray(sbParking?.poly) && sbParking.poly.length >= 4) ? sbParking.poly : rectToPoly(pkX, pkY, pkW, pkD);
      const pkIsPoly = !isRectPoly(pkPoly);
      const padMat = new THREE.MeshStandardMaterial({
        color: sbParking?.color ? new THREE.Color(sbParking.color) : 0x94a3b8,
        roughness: 0.85,
      });
      if (pkIsPoly) {
        const pad = buildPlotPolyMesh(pkPoly, 0.25, 0, padMat);
        pad.receiveShadow = true;
        scene.add(pad);
        if (showStaging) {
          const lp = getPolyLabelPoint(pkPoly);
          add3DCar(toWX(lp.x), toWZ(lp.y));
        }
      } else {
        const pkBounds = getPolyBounds(pkPoly);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(pkBounds.w, 0.25, pkBounds.h), padMat);
        pad.position.set(toWX(pkBounds.x + pkBounds.w / 2), 0.12, toWZ(pkBounds.y + pkBounds.h / 2));
        pad.receiveShadow = true;
        scene.add(pad);
        if (showStaging) add3DCar(toWX(pkBounds.x + pkBounds.w / 2), toWZ(pkBounds.y + pkBounds.h / 2));
      }
    }

    // Helper: Furnish each room realistically in 3D!
    const furnishRoom3D = (rm, rx, ry, rw, rd, baseY) => {
      const key = `${rm.id} ${rm.en}`.toLowerCase();
      const cx = toWX(rx + rw / 2);
      const cz = toWZ(ry + rd / 2);
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const fabricMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.85 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
      const graniteMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.3 });

      if (/master|bed|suite/.test(key) && rw >= 7 && rd >= 7) {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.3, 6.2), woodMat);
        bed.position.set(cx, baseY + 0.65, cz);
        bed.castShadow = true;
        scene.add(bed);
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.6, 5.8), fabricMat);
        mattress.position.set(cx, baseY + 1.5, cz);
        scene.add(mattress);
        const pillow1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 1.1), whiteMat);
        pillow1.position.set(cx - 1.2, baseY + 1.95, cz - 2.1);
        const pillow2 = pillow1.clone();
        pillow2.position.x = cx + 1.2;
        scene.add(pillow1, pillow2);
      } else if (/living|hall|lounge/.test(key) && rw >= 8 && rd >= 7) {
        const sofa1 = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.8, 2.4), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 }));
        sofa1.position.set(cx, baseY + 0.9, cz + rd * 0.2);
        sofa1.castShadow = true;
        scene.add(sofa1);
        const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.0, 2.0), woodMat);
        table.position.set(cx, baseY + 0.5, cz - 0.4);
        table.castShadow = true;
        scene.add(table);
      } else if (/kitchen/.test(key)) {
        const slab1 = new THREE.Mesh(new THREE.BoxGeometry(rw - 1.2, 2.6, 2.0), graniteMat);
        slab1.position.set(cx, baseY + 1.3, toWZ(ry + 1.2));
        slab1.castShadow = true;
        scene.add(slab1);
        const stove = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 1.4), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5 }));
        stove.position.set(cx + 1.0, baseY + 2.75, toWZ(ry + 1.2));
        scene.add(stove);
      } else if (/dining|center/.test(key) && rw >= 6 && rd >= 6) {
        const dTable = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.3, 3.0), woodMat);
        dTable.position.set(cx, baseY + 1.15, cz);
        dTable.castShadow = true;
        scene.add(dTable);
      } else if (/bath|toilet/.test(key)) {
        const wc = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 2.0), whiteMat);
        wc.position.set(cx - rw * 0.15, baseY + 0.75, cz);
        wc.castShadow = true;
        scene.add(wc);
      } else if (/stair/.test(key)) {
        const steps = 7;
        for (let s = 0; s < steps; s++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry((rw - 1) / steps, (s + 1) * 0.65, rd - 1.2), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 }));
          st.position.set(toWX(rx + 0.5 + ((s + 0.5) * (rw - 1)) / steps), baseY + ((s + 1) * 0.65) / 2, cz);
          st.castShadow = true;
          scene.add(st);
        }
      } else if (/puja/.test(key)) {
        const mandap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 1.8), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }));
        mandap.position.set(cx, baseY + 1.6, toWZ(ry + 1.3));
        mandap.castShadow = true;
        scene.add(mandap);
      }
    };

    // Helper: Add 3D Pipe / Conduit Segment between two 3D points
    const add3DPipe = (p1, p2, radius, colorHex, parent = scene) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      if (len < 0.1) return;
      const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: lightMode === 'night' ? 0.45 : 0.12, roughness: 0.35 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(p1).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      parent.add(mesh);
    };

    // Rotatable Building Pivot Group (Matches 2D Free-Angle Rotation 1:1!)
    const bCenterWX = toWX(bOffX + buildW / 2);
    const bCenterWZ = toWZ(bOffY + buildH / 2);
    const buildingPivot = new THREE.Group();
    buildingPivot.position.set(bCenterWX, 0, bCenterWZ);
    buildingPivot.rotation.y = -(planRotation * Math.PI) / 180;
    const bGroup = new THREE.Group();
    bGroup.position.set(-bCenterWX, 0, -bCenterWZ);
    buildingPivot.add(bGroup);
    scene.add(buildingPivot);

    // 3. Build Multi-Floor 3D Architectural Stack!
    const floorsToBuild = stackAllFloors && floors.length > 1
      ? floors
      : [floors.find((f) => f.id === activeFloorId) || { id: 'ground', preset: 'ground', en: 'Ground Floor', floorHeight, balconies, rooms: resolvedActiveBoxes }];

    let yCursor = 0.2;

    floorsToBuild.forEach((fl, fIdx) => {
      const flH = Number(fl.floorHeight) || 10;
      const wallH = wallMode === 'cutaway' ? 5.2 : flH - 0.6;
      const isActiveFl = fl.id === activeFloorId || floorsToBuild.length === 1;
      const isTerrace = fl.preset === 'terrace';
      const flBal = fl.balconies || (isActiveFl ? balconies : { north: 0, south: 0, east: 0, west: 0 });

      // Concrete Floor Slab
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(buildW + 0.8, 0.55, buildH + 0.8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 })
      );
      slab.position.set(toWX(bOffX + buildW / 2), yCursor - 0.25, toWZ(bOffY + buildH / 2));
      slab.receiveShadow = true;
      slab.castShadow = true;
      bGroup.add(slab);

      // 3D Balcony Slabs + Glass Railings
      const railMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.1 });
      if (Number(flBal.north) > 0) {
        const bn = Number(flBal.north);
        const bs = new THREE.Mesh(new THREE.BoxGeometry(buildW, 0.45, bn), new THREE.MeshStandardMaterial({ map: tileTex }));
        bs.position.set(toWX(bOffX + buildW / 2), yCursor - 0.2, toWZ(bOffY - bn / 2));
        bGroup.add(bs);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(buildW, 2.8, 0.15), railMat);
        rail.position.set(toWX(bOffX + buildW / 2), yCursor + 1.4, toWZ(bOffY - bn + 0.1));
        bGroup.add(rail);
      }
      if (Number(flBal.east) > 0) {
        const be = Number(flBal.east);
        const bs = new THREE.Mesh(new THREE.BoxGeometry(be, 0.45, buildH), new THREE.MeshStandardMaterial({ map: tileTex }));
        bs.position.set(toWX(bOffX + buildW + be / 2), yCursor - 0.2, toWZ(bOffY + buildH / 2));
        bGroup.add(bs);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.8, buildH), railMat);
        rail.position.set(toWX(bOffX + buildW + be - 0.1), yCursor + 1.4, toWZ(bOffY + buildH / 2));
        bGroup.add(rail);
      }

      const rawRooms = isActiveFl ? resolvedActiveBoxes : (Array.isArray(fl.rooms) && fl.rooms.length ? fl.rooms : resolvedActiveBoxes);
      const dbPos = new THREE.Vector3(toWX(bOffX + buildW - 1.5), yCursor + wallH * 0.72, toWZ(bOffY + buildH - 1.2));

      // Continuous Dead-Straight 4-Sided Outer Building Shell (Eliminates jagged room-block outer walls & fins!)
      const flDims = computeOuterWallDesignDims(buildW, buildH, ws);
      const drawnInteriorWalls = []; // Deduplicate shared interior partition walls on this floor
      if (!isTerrace) {
        const outerShellMat = new THREE.MeshStandardMaterial({ color: 0xf5f2eb, roughness: 0.82 });
        const oN = Math.max(0.32, flDims.outerNFt);
        const oS = Math.max(0.32, flDims.outerSFt);
        const oW = Math.max(0.32, flDims.outerWFt);
        const oE = Math.max(0.32, flDims.outerEFt);
        const addOuterWall = (w, h, d, wx, wy, wz) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), outerShellMat);
          m.position.set(wx, wy, wz);
          m.castShadow = true;
          m.receiveShadow = true;
          bGroup.add(m);
        };
        const outY = yCursor + wallH / 2;
        if (ws.includeOuterInLength === true) {
          addOuterWall(buildW + oW + oE, wallH, oN, toWX(bOffX + buildW / 2), outY, toWZ(bOffY - oN / 2));
          addOuterWall(buildW + oW + oE, wallH, oS, toWX(bOffX + buildW / 2), outY, toWZ(bOffY + buildH + oS / 2));
          addOuterWall(oW, wallH, buildH, toWX(bOffX - oW / 2), outY, toWZ(bOffY + buildH / 2));
          addOuterWall(oE, wallH, buildH, toWX(bOffX + buildW + oE / 2), outY, toWZ(bOffY + buildH / 2));
        } else {
          // Outer walls sit strictly INSIDE [0..buildW] x [0..buildH] (True Outer-to-Outer standard!)
          addOuterWall(buildW, wallH, oN, toWX(bOffX + buildW / 2), outY, toWZ(bOffY + oN / 2));
          addOuterWall(buildW, wallH, oS, toWX(bOffX + buildW / 2), outY, toWZ(bOffY + buildH - oS / 2));
          addOuterWall(oW, wallH, Math.max(1, buildH - oN - oS), toWX(bOffX + oW / 2), outY, toWZ(bOffY + oN + (buildH - oN - oS) / 2));
          addOuterWall(oE, wallH, Math.max(1, buildH - oN - oS), toWX(bOffX + buildW - oE / 2), outY, toWZ(bOffY + oN + (buildH - oN - oS) / 2));
        }
      }

      if (show3DElec && !isTerrace) {
        const dbMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.8, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 })
        );
        dbMesh.position.copy(dbPos);
        bGroup.add(dbMesh);
      }

      rawRooms.forEach((rm) => {
        const poly = ensureRoomPoly(rm, buildW, buildH);
        const bounds = getPolyBounds(poly);
        const edges = getPolyEdges(poly);
        const labelPt = getPolyLabelPoint(poly);
        const area = Math.round(getPolyArea(poly));
        const isPolyShape = !isRectPoly(poly);
        const xFt = bounds.x;
        const yFt = bounds.y;
        const wFt = bounds.w;
        const hFt = bounds.h;
        if (wFt < 1 || hFt < 1) return;
        const rx = bOffX + xFt;
        const ry = bOffY + yFt;
        const key = `${rm.id} ${rm.en}`.toLowerCase();
        const isSel = isActiveFl && selectedRoomIds.includes(rm.id);
        const isMulti = isSel && selectedRoomIds.length > 1;

        // Textured Room Floor Tile (Arbitrary Orthogonal Polygon via ExtrudeGeometry — L, T, U, Stepped, or Rect!)
        const floorTex = /bed|master|suite/.test(key) ? woodTex : /bath|toilet|kitchen/.test(key) ? tileTex : marbleTex;
        const floorMat = new THREE.MeshStandardMaterial({
          map: floorTex,
          color: isMulti ? 0xddd6fe : isSel ? 0xfde68a : new THREE.Color(rm.color || '#FFFBEB').lerp(new THREE.Color('#FFFFFF'), 0.45),
          roughness: 0.38,
          metalness: 0.05,
        });
        let floorMesh;
        if (isPolyShape) {
          const shape = new THREE.Shape();
          poly.forEach((pt, idx) => {
            const sx = toWX(bOffX + pt.x);
            const sy = -toWZ(bOffY + pt.y);
            if (idx === 0) shape.moveTo(sx, sy);
            else shape.lineTo(sx, sy);
          });
          shape.closePath();
          const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false });
          const posAttr = geo.attributes.position;
          const uvAttr = geo.attributes.uv;
          if (posAttr && uvAttr) {
            for (let i = 0; i < posAttr.count; i++) {
              uvAttr.setXY(i, posAttr.getX(i) / 10, posAttr.getY(i) / 10);
            }
            uvAttr.needsUpdate = true;
          }
          floorMesh = new THREE.Mesh(geo, floorMat);
          floorMesh.rotation.x = -Math.PI / 2;
          floorMesh.position.y = yCursor;
        } else {
          floorMesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1.5, wFt - 0.3), 0.16, Math.max(1.5, hFt - 0.3)), floorMat);
          floorMesh.position.set(toWX(rx + wFt / 2), yCursor + 0.08, toWZ(ry + hFt / 2));
        }
        floorMesh.receiveShadow = true;
        if (isActiveFl) {
          floorMesh.userData = { room: { ...rm, poly, xFt, yFt, wFt, hFt, area } };
          roomMeshesRef.current.push(floorMesh);
        }
        bGroup.add(floorMesh);

        // Realistic 3D Extruded Room Walls along EVERY polygon edge!
        const thisWallH = isTerrace ? (/oht|stair|headroom/.test(key) ? 7 : 2.2) : wallH;
        const wallColor = isMulti ? 0x7c3aed : isSel ? 0xf59e0b : 0xfaf7f2;
        const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 });
        const t = 0.42;

        const makeWall = (w, h, d, wx, wy, wz) => {
          const wm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
          wm.position.set(wx, wy, wz);
          wm.castShadow = true;
          wm.receiveShadow = true;
          bGroup.add(wm);
        };
        const rmWithBounds = { ...rm, xFt, yFt, wFt, hFt };
        const outerEps = 0.85;
        edges.forEach((ed) => {
          const edgeIn = getEdgeWallThicknessIn(ed, rmWithBounds, rawRooms, buildW, buildH, ws);
          if (edgeIn <= 0) return; // 0" Open / Merged wall
          const et = Math.max(0.28, edgeIn / 12);
          const lx1 = ed.p1.x;
          const ly1 = ed.p1.y;
          const lx2 = ed.p2.x;
          const ly2 = ed.p2.y;

          // Skip outer building perimeter edges on non-terrace floors (already drawn as one clean straight 4-sided shell!)
          if (!isTerrace) {
            if (ed.orientation === 'H' && (ly1 <= flDims.innerMinY + outerEps || ly1 >= flDims.innerMaxY - outerEps)) return;
            if (ed.orientation === 'V' && (lx1 <= flDims.innerMinX + outerEps || lx1 >= flDims.innerMaxX - outerEps)) return;
          }

          // Deduplicate shared interior walls across adjacent rooms so each partition wall renders ONCE cleanly
          const spanMin = ed.orientation === 'H' ? Math.min(lx1, lx2) : Math.min(ly1, ly2);
          const spanMax = ed.orientation === 'H' ? Math.max(lx1, lx2) : Math.max(ly1, ly2);
          const coord = ed.orientation === 'H' ? ly1 : lx1;
          const alreadyDrawn = drawnInteriorWalls.some(
            (w) =>
              w.o === ed.orientation &&
              Math.abs(w.c - coord) <= 0.95 &&
              Math.min(w.max, spanMax) - Math.max(w.min, spanMin) >= Math.min(w.max - w.min, spanMax - spanMin) * 0.65
          );
          if (alreadyDrawn && !isSel) return;
          drawnInteriorWalls.push({ o: ed.orientation, c: coord, min: spanMin, max: spanMax });

          const x1 = bOffX + lx1;
          const y1 = bOffY + ly1;
          const x2 = bOffX + lx2;
          const y2 = bOffY + ly2;
          if (ed.orientation === 'H') {
            const segLen = Math.abs(x2 - x1);
            if (segLen < 0.2) return;
            makeWall(segLen + et * 0.35, thisWallH, et, toWX((x1 + x2) / 2), yCursor + thisWallH / 2, toWZ(y1));
          } else {
            const segLen = Math.abs(y2 - y1);
            if (segLen < 0.2) return;
            makeWall(et, thisWallH, segLen + et * 0.35, toWX(x1), yCursor + thisWallH / 2, toWZ((y1 + y2) / 2));
          }
        });

        const interiorX = bOffX + labelPt.x;
        const interiorY = bOffY + labelPt.y;
        const effW = Math.min(wFt, labelPt.boxW || wFt);
        const effH = Math.min(hFt, labelPt.boxH || hFt);

        // Realistic 3D Room Furniture Staging (Placed strictly inside inscribed box for L/T/U rooms!)
        if (showStaging && !isTerrace) {
          furnishRoom3D(rm, interiorX - effW / 2, interiorY - effH / 2, effW, effH, yCursor + 0.16);
        }

        // 3D Night PointLight (Ceiling Fans are rendered strictly from non-hidden 2D mepE.circuits below!)
        if (show3DElec && !isTerrace && lightMode === 'night') {
          const pLight = new THREE.PointLight(0xfde68a, 16, 18);
          pLight.position.set(toWX(interiorX), yCursor + thisWallH - 0.5, toWZ(interiorY));
          bGroup.add(pLight);
        }

        // Floating Room Name Label (Render ONLY on Active Floor so multi-floor stack never duplicates labels!)
        if (isActiveFl && showLabels && Math.max(wFt, hFt) >= 4.5) {
          const subText = isPolyShape
            ? `${area} sq.ft (${formatFtDim(wFt)}×${formatFtDim(hFt)})`
            : `${formatFtDim(wFt)}×${formatFtDim(hFt)} (${area}sf)`;
          const sp = createLabelSprite(isTa ? (rm.ta || rm.en) : rm.en, subText);
          sp.position.set(toWX(interiorX), yCursor + thisWallH + 1.4, toWZ(interiorY));
          bGroup.add(sp);
        }
      });

      // Exact Editable 3D RCC Structural Pillars synced 1:1 from 2D `cadExtras.columns`!
      const floorExtras = isActiveFl ? cadExtras : (fl.cadExtras || {});

      // Wall-Chased 3D Electrical (DB -> JB -> SB -> Wall Lights / Fan / 16A) & Plumbing (Cold / Hot / Soil / Waste / IC)
      if (!isTerrace && (show3DElec || show3DPlumb)) {
        const floorRoomsWithPoly = rawRooms.map((rm) => ({ ...rm, poly: ensureRoomPoly(rm, buildW, buildH) }));
        const addPolyline3D = (pts, yHeight, radius, hexColor) => {
          if (!Array.isArray(pts) || pts.length < 2) return;
          for (let i = 1; i < pts.length; i++) {
            const p1 = new THREE.Vector3(toWX(bOffX + pts[i - 1].x), yHeight, toWZ(bOffY + pts[i - 1].y));
            const p2 = new THREE.Vector3(toWX(bOffX + pts[i].x), yHeight, toWZ(bOffY + pts[i].y));
            add3DPipe(p1, p2, radius, hexColor, bGroup);
          }
        };

        if (show3DElec) {
          const dbFt3D = { x: buildW - 1.5, y: buildH - 1.2 };
          const mepE = generateElectricalMep({
            rooms: floorRoomsWithPoly,
            dbFt: dbFt3D,
            buildW,
            buildH,
            mepOverrides: floorExtras?.mepOverrides || {},
            hiddenMepIds: floorExtras?.hiddenMepIds || [],
          });
          const jbY = yCursor + Math.max(3.9, wallH - 0.35);
          const lightY = yCursor + Math.max(3.5, wallH - 0.72);
          const powBusY = yCursor + Math.max(3.1, wallH - 1.1);
          const sbY = yCursor + Math.min(3.6, wallH * 0.6);
          const powY = yCursor + 2.2;
          const jbMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 });
          const sbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
          const ledMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: lightMode === 'night' ? 1.8 : 0.7 });
          const powMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

          mepE.circuits.forEach((ckt) => {
            // Main Bus along top wall lane: DB -> JB
            addPolyline3D(ckt.mainBusPath, jbY, 0.095, 0xea580c);
            // JB -> SB wall feeder (distinct lane) + vertical wall drop down to SB height
            if (!ckt.sb.hidden) {
              addPolyline3D(ckt.jbToSbPath, lightY, 0.08, 0xd97706);
              add3DPipe(
                new THREE.Vector3(toWX(bOffX + ckt.sb.x), lightY, toWZ(bOffY + ckt.sb.y)),
                new THREE.Vector3(toWX(bOffX + ckt.sb.x), sbY, toWZ(bOffY + ckt.sb.y)),
                0.08, 0xd97706, bGroup
              );
              const sbBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.35), sbMat);
              sbBox.position.set(toWX(bOffX + ckt.sb.x), sbY, toWZ(bOffY + ckt.sb.y));
              bGroup.add(sbBox);
            }
            // SB -> Wall Lights along walls (distinct lightY elevation)
            ckt.sbToLightPaths.forEach((lp) => addPolyline3D(lp.pts, lightY, 0.068, 0xf59e0b));
            // JB -> 16A Power along walls (distinct powBusY elevation) + drop to socket
            if (ckt.jbToPowerPath && ckt.power16A) {
              addPolyline3D(ckt.jbToPowerPath, powBusY, 0.08, 0xdc2626);
              const px = toWX(bOffX + ckt.power16A.x);
              const pz = toWZ(bOffY + ckt.power16A.y);
              add3DPipe(new THREE.Vector3(px, powBusY, pz), new THREE.Vector3(px, powY, pz), 0.075, 0xdc2626, bGroup);
              const sock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.3), powMat);
              sock.position.set(px, powY, pz);
              bGroup.add(sock);
            }
            // JB box on wall
            if (!ckt.jb.hidden) {
              const jbBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.42), jbMat);
              jbBox.position.set(toWX(bOffX + ckt.jb.x), jbY, toWZ(bOffY + ckt.jb.y));
              bGroup.add(jbBox);
            }
            // Wall-mounted LEDs
            ckt.lights.forEach((lt) => {
              const led = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), ledMat);
              led.position.set(toWX(bOffX + lt.x), lightY, toWZ(bOffY + lt.y));
              bGroup.add(led);
            });
            // Spinning Ceiling Fan (ONLY if present and not removed in 2D, at exact 2D dragged position!)
            if (ckt.fan) {
              const fanGroup = new THREE.Group();
              const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 12), new THREE.MeshStandardMaterial({ color: 0x78350f }));
              fanGroup.add(hub);
              const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4 });
              for (let b = 0; b < 3; b++) {
                const blade = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.42), bladeMat);
                const ang = (b * Math.PI * 2) / 3;
                blade.position.set(Math.cos(ang) * 1.15, 0, Math.sin(ang) * 1.15);
                blade.rotation.y = -ang;
                fanGroup.add(blade);
              }
              fanGroup.position.set(toWX(bOffX + ckt.fan.x), yCursor + wallH - 0.3, toWZ(bOffY + ckt.fan.y));
              bGroup.add(fanGroup);
              fanRefs.current.push(fanGroup);
            }
          });
        }

        if (show3DPlumb) {
          const mepP = generatePlumbingMep({
            rooms: floorRoomsWithPoly,
            ohtFt: { x: Math.max(0.5, Math.min(buildW - 0.5, ohtPos.x - bOffX)), y: Math.max(0.5, Math.min(buildH - 0.5, ohtPos.y - bOffY)) },
            septicFt: { x: sepX - bOffX, y: sepY - bOffY },
            buildW,
            buildH,
            mepOverrides: floorExtras?.mepOverrides || {},
            hiddenMepIds: floorExtras?.hiddenMepIds || [],
          });
          // Distinct non-overlapping 3D elevation tiers: Hot (2.85ft), Cold (2.15ft), Waste (1.05ft), Soil (0.48ft)
          mepP.coldPipes.forEach((cp) => addPolyline3D(cp.pts, yCursor + 2.15, 0.095, 0x0284c7));
          mepP.hotPipes.forEach((hp) => addPolyline3D(hp.pts, yCursor + 2.85, 0.08, 0xf97316));
          mepP.soilPipes.forEach((sp) => addPolyline3D(sp.pts, yCursor + 0.48, 0.135, 0xbe185d));
          mepP.wastePipes.forEach((wp) => addPolyline3D(wp.pts, yCursor + 1.05, 0.095, 0x0d9488));
          const icMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.5 });
          const gyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
          const tapMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 });
          mepP.wetRooms.forEach((wr) => {
            wr.fixtures.forEach((fx) => {
              const fxMesh = new THREE.Mesh(
                fx.type === 'GY' ? new THREE.CylinderGeometry(0.45, 0.45, 1.3, 12) : new THREE.BoxGeometry(0.55, 0.55, 0.4),
                fx.type === 'GY' ? gyMat : fx.type === 'WC' ? icMat : tapMat
              );
              fxMesh.position.set(toWX(bOffX + fx.x), yCursor + (fx.type === 'GY' ? Math.min(4.2, wallH - 0.8) : fx.type === 'WC' ? 1.2 : 2.3), toWZ(bOffY + fx.y));
              bGroup.add(fxMesh);
            });
          });
          mepP.inspectionChambers.forEach((ic) => {
            const icMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 1.1), icMat);
            icMesh.position.set(toWX(bOffX + ic.x), 0.35, toWZ(bOffY + ic.y));
            bGroup.add(icMesh);
          });
        }
      }
      const floorColumns = Array.isArray(floorExtras?.columns)
        ? floorExtras.columns
        : generateSmartDefaultColumns(buildW, buildH, rawRooms);
      if (!isTerrace && show2DColumns && floorColumns.length > 0) {
        const colMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.12 });
        const colH = wallH + 0.35;
        floorColumns.forEach((col) => {
          const cx = toWX(bOffX + ((col.xPct ?? 0) / 100) * buildW);
          const cz = toWZ(bOffY + ((col.yPct ?? 0) / 100) * buildH);
          const [cw, cd] =
            col.size === '12"×15"' ? [1.0, 1.25] :
            col.size === '12"×12"' ? [1.0, 1.0] :
            col.size === '9"×12"' ? [0.75, 1.0] : [0.75, 0.75];
          const colMesh = new THREE.Mesh(new THREE.BoxGeometry(cw, colH, cd), colMat);
          colMesh.position.set(cx, yCursor + colH / 2, cz);
          colMesh.castShadow = true;
          colMesh.receiveShadow = true;
          bGroup.add(colMesh);
        });
      }

      // Roof Slab if Roof/Exterior Mode is active
      if (wallMode === 'roof' && !isTerrace) {
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(buildW + 1.2, 0.6, buildH + 1.2),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
        );
        roof.position.set(toWX(bOffX + buildW / 2), yCursor + wallH + 0.3, toWZ(bOffY + buildH / 2));
        roof.castShadow = true;
        roof.receiveShadow = true;
        bGroup.add(roof);
      }

      yCursor += flH;
    });

    // 4. EXACT 1:1 SYNC OF EVERY USER-PLACED 2D DOOR, WINDOW, VENTILATOR, PARTITION WALL, SUB-LINE & FURNITURE PROP!
    const activeExtras = cadExtras || {};
    const activeBaseY = 0.2;
    const activeWallH = wallMode === 'cutaway' ? 5.2 : (Number(floorHeight) || 10) - 0.6;

    // 4A. Exact User-Placed Doors, Windows & Ventilators from 2D (Attached to bGroup so they rotate with house!)
    if (show2DOpenings) (Array.isArray(activeExtras.openings) ? activeExtras.openings : []).forEach((op) => {
      const ox = toWX(bOffX + ((op.xPct ?? 50) / 100) * buildW);
      const oz = toWZ(bOffY + ((op.yPct ?? 50) / 100) * buildH);
      const isH = (op.orient || 'H') === 'H';
      if (op.kind === 'door') {
        const doorMesh = new THREE.Mesh(
          new THREE.BoxGeometry(isH ? 3.2 : 0.58, Math.min(activeWallH, 6.8), isH ? 0.58 : 3.2),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.45 })
        );
        doorMesh.position.set(ox, activeBaseY + Math.min(activeWallH, 6.8) / 2, oz);
        doorMesh.castShadow = true;
        bGroup.add(doorMesh);
      } else if (op.kind === 'window') {
        const winMesh = new THREE.Mesh(
          new THREE.BoxGeometry(isH ? 4.0 : 0.56, 2.8, isH ? 0.56 : 4.0),
          new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, roughness: 0.1 })
        );
        winMesh.position.set(ox, activeBaseY + Math.min(activeWallH - 1.2, 3.4), oz);
        bGroup.add(winMesh);
      } else if (op.kind === 'ventilator') {
        const ventMesh = new THREE.Mesh(
          new THREE.BoxGeometry(isH ? 2.0 : 0.54, 1.3, isH ? 0.54 : 2.0),
          new THREE.MeshPhysicalMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.75, roughness: 0.15 })
        );
        ventMesh.position.set(ox, activeBaseY + Math.min(activeWallH - 0.7, 4.4), oz);
        bGroup.add(ventMesh);
      }
    });

    // 4B. Exact User-Placed Freehand 4.5" Partition Walls, Sub-Wiring & Sub-Plumbing from 2D
    (Array.isArray(activeExtras.subLines) ? activeExtras.subLines : []).forEach((sl) => {
      const p1 = new THREE.Vector3(toWX(((sl.x1Pct ?? 20) / 100) * plotW), activeBaseY + 0.5, toWZ(((sl.y1Pct ?? 30) / 100) * plotH));
      const p2 = new THREE.Vector3(toWX(((sl.x2Pct ?? 60) / 100) * plotW), activeBaseY + 0.5, toWZ(((sl.y2Pct ?? 30) / 100) * plotH));
      if (sl.lineType === 'wall') {
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const len = dir.length();
        if (len > 0.3) {
          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(len, activeWallH, 0.38),
            new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 })
          );
          wall.position.set((p1.x + p2.x) / 2, activeBaseY + activeWallH / 2, (p1.z + p2.z) / 2);
          wall.rotation.y = -Math.atan2(dir.z, dir.x);
          wall.castShadow = true;
          wall.receiveShadow = true;
          scene.add(wall);
        }
      } else if (sl.lineType === 'elec' && show3DElec) {
        p1.y = activeBaseY + activeWallH + 0.2;
        p2.y = activeBaseY + activeWallH + 0.2;
        add3DPipe(p1, p2, 0.12, 0xea580c);
      } else if (sl.lineType === 'water' && show3DPlumb) {
        p1.y = activeBaseY + 1.4;
        p2.y = activeBaseY + 1.4;
        add3DPipe(p1, p2, 0.13, 0x0284c7);
      } else if (sl.lineType === 'drain' && show3DPlumb) {
        p1.y = activeBaseY + 0.35;
        p2.y = activeBaseY + 0.35;
        add3DPipe(p1, p2, 0.15, 0xbe185d);
      }
    });

    // 4C. Exact User-Placed 2D Furniture, Vehicles, Pillars, Solar, Tulsi, Gate & Trees!
    if (show2DFurniture) (Array.isArray(activeExtras.props) ? activeExtras.props : []).forEach((pr) => {
      const px = toWX(((pr.xPct ?? 50) / 100) * plotW);
      const pz = toWZ(((pr.yPct ?? 50) / 100) * plotH);
      const rotY = -((pr.rot || 0) * Math.PI) / 180;
      const g = new THREE.Group();
      g.position.set(px, activeBaseY, pz);
      g.rotation.y = rotY;

      if (pr.propType === 'car') {
        add3DCar(px, pz, pr.rot || 0);
        return;
      } else if (pr.propType === 'bike') {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.0, 4.4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
        bk.position.y = 1.0; bk.castShadow = true; g.add(bk);
      } else if (pr.propType === 'pillar') {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, activeWallH + 0.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
        pl.position.y = (activeWallH + 0.4) / 2; pl.castShadow = true; g.add(pl);
      } else if (pr.propType === 'bed') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.3, 6.2), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        base.position.y = 0.65; base.castShadow = true; g.add(base);
        const mat = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.55, 5.8), new THREE.MeshStandardMaterial({ color: 0x6366f1 }));
        mat.position.y = 1.5; g.add(mat);
      } else if (pr.propType === 'sofa') {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.8, 2.4), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
        s1.position.y = 0.9; s1.castShadow = true; g.add(s1);
      } else if (pr.propType === 'dining_table') {
        const dt = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 3.2), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        dt.position.y = 1.15; dt.castShadow = true; g.add(dt);
      } else if (pr.propType === 'kitchen_counter' || pr.propType === 'stove' || pr.propType === 'sink') {
        const col = pr.propType === 'stove' ? 0xdc2626 : pr.propType === 'sink' ? 0x0284c7 : 0x1e293b;
        const kc = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 2.0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
        kc.position.y = 1.3; kc.castShadow = true; g.add(kc);
      } else if (pr.propType === 'wardrobe' || pr.propType === 'safe') {
        const wb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 1.8), new THREE.MeshStandardMaterial({ color: pr.propType === 'safe' ? 0xb45309 : 0x57534e }));
        wb.position.y = 2.6; wb.castShadow = true; g.add(wb);
      } else if (pr.propType === 'study_desk') {
        const sd = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 2.0), new THREE.MeshStandardMaterial({ color: 0x4338ca }));
        sd.position.y = 1.2; sd.castShadow = true; g.add(sd);
      } else if (pr.propType === 'wc' || pr.propType === 'wash_basin') {
        const wc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 2.0), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        wc.position.y = 0.8; wc.castShadow = true; g.add(wc);
      } else if (pr.propType === 'puja_idol') {
        const pj = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 1.8), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
        pj.position.y = 1.7; pj.castShadow = true; g.add(pj);
      } else if (pr.propType === 'solar') {
        const sl = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.35, 3.5), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.6 }));
        sl.position.y = 1.5; sl.rotation.x = 0.25; g.add(sl);
      } else if (pr.propType === 'tulsi') {
        const tm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 2.0), new THREE.MeshStandardMaterial({ color: 0x65a30d }));
        tm.position.y = 1.1; g.add(tm);
      } else if (pr.propType === 'tree') {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        tr.position.y = 1.6; tr.castShadow = true; g.add(tr);
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0, 1), new THREE.MeshStandardMaterial({ color: 0x15803d }));
        cr.position.y = 4.2; cr.castShadow = true; g.add(cr);
      } else if (pr.propType === 'gate') {
        const gt = new THREE.Mesh(new THREE.BoxGeometry(7.0, 4.2, 0.4), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
        gt.position.y = 2.1; g.add(gt);
      } else {
        const bx = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x059669 }));
        bx.position.y = 0.8; g.add(bx);
      }
      scene.add(g);
    });

    // 5. Rooftop Overhead Water Tank (Exact OHT Position!)
    if (hasOht && (isGroundOrStilt || activeFloorPreset === 'terrace')) {
      const ohtTank = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 3.6, 20),
        new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.35 })
      );
      ohtTank.position.set(toWX(ohtPos.x), yCursor + 1.8, toWZ(ohtPos.y));
      ohtTank.castShadow = true;
      bGroup.add(ohtTank);
      if (showLabels) {
        const sp = createLabelSprite('OHT', 'Overhead Tank', 'rgba(76, 29, 149, 0.88)');
        sp.scale.set(4.5, 1.35, 1);
        sp.position.set(toWX(ohtPos.x), yCursor + 4.8, toWZ(ohtPos.y));
        bGroup.add(sp);
      }
    }

    // Main Water Supply Riser: Bore -> Sump -> Strictly Orthogonal Along Exterior Setback Walls -> Vertical Riser to OHT!
    if (show3DPlumb && isGroundOrStilt && hasOht && (hasBorewell || hasSump)) {
      const startX = hasSump ? sumpX : boreX;
      const startY = hasSump ? sumpY : boreY;
      const pStart = new THREE.Vector3(toWX(startX), 0.6, toWZ(startY));
      if (hasBorewell && hasSump) {
        const pBore = new THREE.Vector3(toWX(boreX), 0.6, toWZ(boreY));
        const pBoreCorner = new THREE.Vector3(toWX(sumpX), 0.6, toWZ(boreY));
        add3DPipe(pBore, pBoreCorner, 0.15, 0x0284c7);
        add3DPipe(pBoreCorner, pStart, 0.15, 0x0284c7);
      }
      // Route along North setback trench -> West setback trench -> West exterior wall -> vertical riser up to OHT!
      const westTrenchX = Math.max(0.6, bOffX - 0.65);
      const northTrenchY = Math.max(0.6, Math.min(startY, bOffY - 0.65));
      const ohtWallX = Math.max(0.6, bOffX - 0.25);
      const pNorth1 = new THREE.Vector3(toWX(startX), 0.55, toWZ(northTrenchY));
      const pNWCorner = new THREE.Vector3(toWX(westTrenchX), 0.55, toWZ(northTrenchY));
      const pSWBase = new THREE.Vector3(toWX(westTrenchX), 0.55, toWZ(ohtPos.y));
      const pWallBase = new THREE.Vector3(toWX(ohtWallX), 0.55, toWZ(ohtPos.y));
      const pWallTop = new THREE.Vector3(toWX(ohtWallX), yCursor + 1.5, toWZ(ohtPos.y));
      const pOht = new THREE.Vector3(toWX(ohtPos.x), yCursor + 1.5, toWZ(ohtPos.y));
      add3DPipe(pStart, pNorth1, 0.16, 0x0284c7);
      add3DPipe(pNorth1, pNWCorner, 0.16, 0x0284c7);
      add3DPipe(pNWCorner, pSWBase, 0.16, 0x0284c7);
      add3DPipe(pSWBase, pWallBase, 0.16, 0x0284c7);
      add3DPipe(pWallBase, pWallTop, 0.16, 0x0284c7);
      add3DPipe(pWallTop, pOht, 0.16, 0x0284c7);
    }
  }, [
    plan, floors, activeFloorId, facingDir, isTa, porticoSide, parkingSide,
    balconies, floorHeight, lightMode, wallMode, stackAllFloors,
    show3DElec, show3DPlumb, show2DColumns, show2DOpenings, show2DFurniture, showStaging, showLabels, selectedRoomIds, cadExtras, wallSpecs,
  ]);

  if (!plan) return null;

  return (
    <div className="space-y-2">
      {/* Realistic 3D Studio Control Ribbon */}
      <div className="no-print flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white border border-slate-700 text-[10px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Interaction Mode: Orbit vs Drag Rooms vs Move Whole Plan */}
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-800 overflow-hidden font-bold">
            <button type="button" onClick={() => setToolMode('orbit')}
              className={`px-2 py-1 inline-flex items-center gap-1 cursor-pointer ${toolMode === 'orbit' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>
              <Compass className="w-3 h-3" /><span>Orbit 360°</span>
            </button>
            <button type="button" onClick={() => setToolMode('drag')}
              className={`px-2 py-1 inline-flex items-center gap-1 cursor-pointer border-l border-slate-600 ${toolMode === 'drag' ? 'bg-amber-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>
              <MousePointer2 className="w-3 h-3" /><span>Drag Rooms</span>
            </button>
            <button type="button" onClick={() => setToolMode('move-plan')}
              className={`px-2 py-1 inline-flex items-center gap-1 cursor-pointer border-l border-slate-600 ${toolMode === 'move-plan' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
              title="Drag entire house inside plot in 3D">
              <Move className="w-3 h-3" /><span>Move Plan</span>
            </button>
          </div>

          {/* Whole Plan Rotate 90° + Multi-Select (Shift+Click) */}
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-800 overflow-hidden font-bold">
            <button type="button" onClick={() => apply3DWholePlanTransform('ccw')} title="Rotate Whole Design -90°"
              className="px-1.5 py-1 hover:bg-slate-700 text-amber-300 cursor-pointer"><RotateCcw className="w-3 h-3" /></button>
            <button type="button" onClick={() => apply3DWholePlanTransform('cw')} title="Rotate Whole Design +90°"
              className="px-1.5 py-1 hover:bg-slate-700 text-amber-300 border-l border-slate-700 cursor-pointer"><RotateCw className="w-3 h-3" /></button>
          </div>
          <button type="button" onClick={() => setMultiSelectMode((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${multiSelectMode || isMultiSelected ? 'bg-violet-600 text-white' : 'bg-slate-800 text-violet-300 border border-slate-600 hover:bg-slate-700'}`}
            title="Multi-Select rooms in 3D (or hold Shift + Click any rooms)">
            <CheckSquare className="w-3 h-3" /><span>{isMultiSelected ? `${selectedRoomIds.length} Sel` : 'Multi-Select'}</span>
          </button>

          {/* Camera Viewpoints + Auto-Spin */}
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-800 overflow-hidden font-bold">
            {[
              { id: 'persp', lbl: '3D' },
              { id: 'front', lbl: 'Front' },
              { id: 'top',   lbl: 'Top' },
              { id: 'eye',   lbl: 'Walk' },
            ].map((c) => (
              <button key={c.id} type="button" onClick={() => setCameraPreset(c.id)}
                className="px-2 py-1 hover:bg-slate-700 text-slate-200 cursor-pointer border-r last:border-r-0 border-slate-700">
                {c.lbl}
              </button>
            ))}
            <button type="button" onClick={() => setAutoSpin((s) => !s)}
              className={`px-2 py-1 inline-flex items-center gap-0.5 cursor-pointer border-l border-slate-600 ${autoSpin ? 'bg-rose-600 text-white' : 'text-amber-300 hover:bg-slate-700'}`}
              title="360° Showcase Turntable Spin">
              {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          </div>

          {/* Realistic Lighting (Day / Sunset / Night) */}
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-800 overflow-hidden font-bold">
            {[
              { id: 'day',    Icon: Sun,    lbl: 'Day' },
              { id: 'sunset', Icon: Sunset, lbl: 'Sunset' },
              { id: 'night',  Icon: Moon,   lbl: 'Night' },
            ].map((lm) => (
              <button key={lm.id} type="button" onClick={() => setLightMode(lm.id)}
                className={`px-2 py-1 inline-flex items-center gap-1 cursor-pointer ${lightMode === lm.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-700'}`}>
                <lm.Icon className="w-3 h-3" /><span>{lm.lbl}</span>
              </button>
            ))}
          </div>

          {/* Wall Mode */}
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-800 overflow-hidden font-bold">
            {[
              { id: 'cutaway', lbl: 'Cutaway' },
              { id: 'full',    lbl: 'Full' },
              { id: 'roof',    lbl: 'Roof' },
            ].map((wm) => (
              <button key={wm.id} type="button" onClick={() => setWallMode(wm.id)}
                className={`px-2 py-1 cursor-pointer ${wallMode === wm.id ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>
                {wm.lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {floors.length > 1 && (
            <button type="button" onClick={() => setStackAllFloors((v) => !v)}
              className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${stackAllFloors ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 border border-slate-600'}`}>
              <Layers className="w-3 h-3" /><span>{stackAllFloors ? `All ${floors.length}F` : '1F'}</span>
            </button>
          )}
          <button type="button" onClick={() => setShowStaging((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${showStaging ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400'}`}
            title="Optional auto-staging furniture (OFF by default so only your exact 2D design renders)">
            <Sofa className="w-3 h-3" /><span>Auto-Stage</span>
          </button>
          <button type="button" onClick={() => setShow3DElec((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${show3DElec ? 'bg-orange-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
            <Zap className="w-3 h-3" /><span>Wiring</span>
          </button>
          <button type="button" onClick={() => setShow3DPlumb((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${show3DPlumb ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
            <Droplets className="w-3 h-3" /><span>Plumb</span>
          </button>
          <button type="button" onClick={() => setShowLabels((v) => !v)}
            className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${showLabels ? 'bg-slate-700 text-amber-300' : 'bg-slate-800 text-slate-400'}`}>
            <Eye className="w-3 h-3" /><span>Labels</span>
          </button>
          {onAddCustomRoom && (
            <>
              <button type="button" onClick={() => { const id = onAddCustomRoom('room'); if (id) setSelectedRoomIds([id]); }}
                className="px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-0.5 cursor-pointer">
                <Home className="w-3 h-3" /><span>+ Room</span>
              </button>
              <button type="button" onClick={() => { const id = onAddCustomRoom('bath'); if (id) setSelectedRoomIds([id]); }}
                className="px-2 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold inline-flex items-center gap-0.5 cursor-pointer">
                <Bath className="w-3 h-3" /><span>+ Bath</span>
              </button>
            </>
          )}
          <button type="button" onClick={handleExport3DPng}
            className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black inline-flex items-center gap-1 cursor-pointer"
            title="Download Photorealistic 3D Render PNG">
            <Camera className="w-3 h-3" /><span>Render PNG</span>
          </button>
        </div>
      </div>

      {/* LIVE 3D ROOM / MULTI-ROOM GROUP EDITOR BAR (Appears when 1 or more rooms are clicked / Shift+Clicked in 3D!) */}
      {selectedRoomObjs.length > 0 && (
        <div className={`no-print flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl border-2 text-[10.5px] shadow-xs ${isMultiSelected ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-400' : 'bg-amber-50 dark:bg-amber-950/40 border-amber-400'}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-black uppercase text-[9.5px] inline-flex items-center gap-1 ${isMultiSelected ? 'text-violet-900' : 'text-amber-900'}`}>
              <Move className="w-3 h-3" />
              <span>{isMultiSelected ? `3D Group (${selectedRoomObjs.length} Rooms):` : '3D Room Edit:'}</span>
            </span>
            {selectedRoomObj && (
              <input type="text" value={isTa ? (selectedRoomObj.ta || selectedRoomObj.en) : selectedRoomObj.en}
                onChange={(e) => { const v = e.target.value; onUpdateRooms?.({ [selectedRoomObj.id]: isTa ? { ta: v } : { en: v } }); }}
                className="px-2 py-0.5 rounded-lg border border-amber-400 bg-white font-bold text-xs w-36 text-slate-900" />
            )}
            {isMultiSelected && onMergeRooms && (
              <button
                type="button"
                onClick={() => {
                  const res = mergeRoomsIntoSingleRoom({ rooms: resolvedActiveBoxes, roomIds: selectedRoomIds, buildW: plan.buildW, buildH: plan.buildH });
                  if (res?.error) { window.alert(res.error); return; }
                  if (res?.keepId && res?.removedIds?.length) {
                    onMergeRooms(res.keepId, res.removedIds, res.mergedRoomPatch);
                    setSelectedRoomIds([res.keepId]);
                  }
                }}
                className="px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] cursor-pointer shadow-2xs"
              >
                {isTa ? '⊕ 1 அறையாக இணை' : '⊕ Merge into 1 Room'}
              </button>
            )}
            {isMultiSelected && onUpdateRooms && (
              <button
                type="button"
                onClick={() => {
                  onBeforeCommit?.();
                  const p = alignRoomsToStraightGrid({
                    rooms: resolvedActiveBoxes,
                    roomIds: selectedRoomIds,
                    action: 'straighten-all',
                    buildW: plan.buildW,
                    buildH: plan.buildH,
                    innerBounds: computeOuterWallDesignDims(plan.buildW, plan.buildH, wallSpecs),
                  });
                  if (p && Object.keys(p).length) onUpdateRooms(p);
                }}
                className="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] cursor-pointer shadow-2xs"
              >
                {isTa ? 'நேராக சீரமை' : 'Straight Align'}
              </button>
            )}
            <div className="inline-flex items-center gap-1 bg-white px-1.5 py-0.5 rounded-lg border border-amber-300 font-bold text-slate-900">
              <span>L:</span>
              <button type="button" onClick={() => resizeSelectedRooms(-0.5, 0)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">−</button>
              <span className="font-black">{selectedRoomObj ? formatFtDim(selectedRoomObj.wFt) : '±0.5\''}</span>
              <button type="button" onClick={() => resizeSelectedRooms(0.5, 0)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">+</button>
              <span className="text-slate-400 mx-0.5">×</span>
              <span>B:</span>
              <button type="button" onClick={() => resizeSelectedRooms(0, -0.5)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">−</button>
              <span className="font-black">{selectedRoomObj ? formatFtDim(selectedRoomObj.hFt) : '±0.5\''}</span>
              <button type="button" onClick={() => resizeSelectedRooms(0, 0.5)} className="px-1 hover:bg-amber-100 rounded cursor-pointer">+</button>
              {selectedRoomObj && <span className="text-[10px] text-amber-700 ml-1">{`${selectedRoomObj.area} sq.ft`}</span>}
            </div>
            <div className="inline-flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-amber-300 text-slate-900">
              <button type="button" onClick={() => nudgeSelectedRooms(-0.5, 0)} title="West 0.5'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowLeft className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRooms(0, -0.5)} title="North 0.5'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowUp className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRooms(0, 0.5)} title="South 0.5'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowDown className="w-3 h-3" /></button>
              <button type="button" onClick={() => nudgeSelectedRooms(0.5, 0)} title="East 0.5'" className="p-1 hover:bg-amber-100 rounded cursor-pointer"><ArrowRight className="w-3 h-3" /></button>
            </div>
            <div className="inline-flex items-center gap-0.5 bg-white p-0.5 rounded-lg border border-indigo-300 text-indigo-900">
              <button type="button" onClick={() => rotateOrFlip3DRooms('ccw')} title="Rotate -90°" className="p-1 hover:bg-indigo-100 rounded cursor-pointer"><RotateCcw className="w-3 h-3" /></button>
              <button type="button" onClick={() => rotateOrFlip3DRooms('cw')} title="Rotate +90°" className="p-1 hover:bg-indigo-100 rounded cursor-pointer"><RotateCw className="w-3 h-3" /></button>
              <button type="button" onClick={() => rotateOrFlip3DRooms('flipH')} title="Flip Horizontal" className="p-1 hover:bg-indigo-100 rounded cursor-pointer"><FlipHorizontal2 className="w-3 h-3" /></button>
              <button type="button" onClick={() => rotateOrFlip3DRooms('flipV')} title="Flip Vertical" className="p-1 hover:bg-indigo-100 rounded cursor-pointer"><FlipVertical2 className="w-3 h-3" /></button>
            </div>
            <div className="inline-flex items-center gap-1 flex-wrap">
              {SWATCHES_3D.map((sw, i) => (
                <button key={i} type="button"
                  onClick={() => {
                    onBeforeCommit?.();
                    const patch = {};
                    selectedRoomIds.forEach((rid) => { patch[rid] = { color: sw.color, border: sw.border }; });
                    onUpdateRooms?.(patch);
                  }}
                  style={{ backgroundColor: sw.color, borderColor: sw.border }}
                  className="w-4 h-4 rounded-full border-2 cursor-pointer hover:scale-110 transition" />
              ))}
              <label title="Pick any custom room color" className="inline-flex items-center px-1 py-0.5 rounded-md bg-white border border-stone-300 cursor-pointer hover:border-indigo-400">
                <input
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(selectedRoomObj?.color || '') ? selectedRoomObj.color : '#FEF3C7'}
                  onChange={(e) => {
                    const c = e.target.value;
                    const patch = {};
                    selectedRoomIds.forEach((rid) => { patch[rid] = { color: c }; });
                    onUpdateRooms?.(patch);
                  }}
                  className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {(onDuplicateRooms || onDuplicateRoom) && (
              <button type="button" onClick={() => {
                if (isMultiSelected && onDuplicateRooms) {
                  const nids = onDuplicateRooms(selectedRoomIds);
                  if (nids?.length) setSelectedRoomIds(nids);
                } else if (selectedRoomObj && onDuplicateRoom) {
                  const nid = onDuplicateRoom(selectedRoomObj.id);
                  if (nid) setSelectedRoomIds([nid]);
                }
              }}
                className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                <Copy className="w-3 h-3" /><span>Copy</span>
              </button>
            )}
            {(onDeleteRooms || onDeleteRoom) && (
              <button type="button" onClick={() => {
                if (isMultiSelected && onDeleteRooms) onDeleteRooms(selectedRoomIds);
                else if (selectedRoomObj && onDeleteRoom) onDeleteRoom(selectedRoomObj.id);
                setSelectedRoomIds([]);
              }}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                <Trash2 className="w-3 h-3" /><span>Del</span>
              </button>
            )}
            <button type="button" onClick={() => setSelectedRoomIds([])} className="px-1.5 py-1 text-slate-500 hover:text-slate-800 font-black cursor-pointer">×</button>
          </div>
        </div>
      )}

      {/* Three.js Hardware-Accelerated WebGL 3D Viewport */}
      <div className="relative w-full h-[500px] sm:h-[540px] rounded-xl overflow-hidden border-2 border-slate-800 shadow-lg bg-slate-900">
        <div ref={mountRef} className="w-full h-full" />
        <div className="no-print absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[9.5px] font-semibold backdrop-blur-xs pointer-events-none">
          {toolMode === 'orbit'
            ? 'Left-Drag: Orbit 360° • Click: Select Room • Shift+Click: Multi-Select Rooms • Scroll: Zoom'
            : toolMode === 'move-plan'
              ? 'Drag anywhere to move the entire house inside the plot (updates setbacks live!)'
              : 'Drag any room (or multi-selected group) in 3D • Shift+Click to add/remove rooms'}
        </div>
      </div>
    </div>
  );
}
