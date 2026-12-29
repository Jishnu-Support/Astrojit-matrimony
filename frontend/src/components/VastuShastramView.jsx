import React, { useMemo, useState, useEffect } from 'react';
import {
  Compass, Home, ShieldAlert, CheckCircle2, Sparkles, Printer, Share2,
  Calendar, Palette, RotateCcw, Award, Building2, FileText, Save, FolderOpen,
  Trash2, BarChart3, ShieldCheck, FilePlus2
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import {
  VASTU_DIRECTIONS,
  VASTU_ROOMS,
  VASTU_PROPERTY_TYPES,
  TAMIL_VASTU_DAYS,
  PLOT_SHAPE_OPTIONS,
  VEEDHI_SHOOLA_OPTIONS,
  PLOT_SLOPE_OPTIONS,
  COMPOUND_WALL_OPTIONS,
  NON_STRUCTURAL_REMEDIES,
  FLOOR_PRESETS,
  evaluateVastuAudit,
  evaluateSiteVastu,
  evaluateVerticalVastuAlignment,
  generateMepWiringSchedule,
  buildRoomsForFloorPreset,
  getGatePadasForFacing,
  compute16ZoneStrengths,
  getUpcomingVastuMuhurthams,
  getRasiName,
  buildDefaultRoomsForBhk,
  buildDefaultRoomsForPropertyType,
  getPropertyTypeProfile,
  generateBestVastuFloorPlan,
  readSharedPropertyDetails,
  writeSharedPropertyDetails,
  rasiToDefaultNak,
} from '../utils/vastuManaiyadiEngine';

const VASTU_PROJECTS_KEY = 'astrojit_vastu_projects_v1';
import { computeMepMaterialBOQ } from '../utils/vastuMepEngine';
import {
  DEFAULT_WALL_SPECS,
  normalizeWallSpecs,
  createCompoundGate,
  computeCompoundWallSummary,
  computeOuterWallDesignDims,
} from '../utils/vastuWallEngine';
import VastuFloorPlanDrawing from './VastuFloorPlanDrawing';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';

const MANDALA_CELLS = [
  { id: 'NW', labelEn: 'NW (Vayu)', labelTa: 'வடமேற்கு (வாயு)', labelKn: 'ವಾಯುವ್ಯ (ವಾಯು)' },
  { id: 'N',  labelEn: 'North (Kubera)', labelTa: 'வடக்கு (குபேரன்)', labelKn: 'ಉತ್ತರ (ಕುಬೇರ)' },
  { id: 'NE', labelEn: 'NE (Eesanyam)', labelTa: 'வடகிழக்கு (ஈசான்யம்)', labelKn: 'ಈಶಾನ್ಯ (ಈಶಾನ)' },
  { id: 'W',  labelEn: 'West (Varuna)', labelTa: 'மேற்கு (வருணன்)', labelKn: 'ಪಶ್ಚಿಮ (ವರುಣ)' },
  { id: 'C',  labelEn: 'Brahmasthanam', labelTa: 'பிரம்மஸ்தானம்', labelKn: 'ಬ್ರಹ್ಮಸ್ಥಾನ' },
  { id: 'E',  labelEn: 'East (Indra)', labelTa: 'கிழக்கு (இந்திரன்)', labelKn: 'ಪೂರ್ವ (ಇಂದ್ರ)' },
  { id: 'SW', labelEn: 'SW (Nairuthi)', labelTa: 'தென்மேற்கு (நைருதி)', labelKn: 'ನೈಋತ್ಯ (ನೈಋತಿ)' },
  { id: 'S',  labelEn: 'South (Yama)', labelTa: 'தெற்கு (எமன்)', labelKn: 'ದಕ್ಷಿಣ (ಯಮ)' },
  { id: 'SE', labelEn: 'SE (Agni)', labelTa: 'தென்கிழக்கு (அக்னி)', labelKn: 'ಆಗ್ನೇಯ (ಅಗ್ನಿ)' },
];

const DEFAULT_PLACEMENTS = {
  entrance: 'E',
  puja: 'NE',
  kitchen: 'SE',
  master_bed: 'SW',
  living: 'N',
  children_bed: 'NW',
  borewell: 'NE',
  overhead_tank: 'SW',
  toilet: 'NW',
  staircase: 'S',
};

const TITLE_I18N = {
  en: 'Vastu Shastram — Complete Plot & Home Audit',
  ta: 'வாஸ்து சாஸ்திரம் — முழுமையான மனை & இல்ல ஆய்வு',
  hi: 'वास्तु शास्त्र — संपूर्ण गृह एवं भूखंड विश्लेषण',
  kn: 'ವಾಸ್ತು ಶಾಸ್ತ್ರ — ಸಂಪೂರ್ಣ ಮನೆ ಮತ್ತು ನಿವೇಶನ ಪರಿಶೀಲನೆ',
  te: 'వాస్తు శాస్త్రం — సంపూర్ణ గృహ & స్థల విశ్లేషణ',
  bn: 'বাস্তু শাস্ত্র — সম্পূর্ণ গৃহ ও জমি বিশ্লেষণ',
};

export default function VastuShastramView({ horoscope, birthData, lang = 'en', onNavigate }) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa, birthData), [user, isTa, birthData?.referredAstrologer]);

  const shared = useMemo(() => readSharedPropertyDetails(), []);
  const useSavedLayout = shared?.vastuDefaultsVersion === 3;
  const defaultRasi = horoscope?.summary?.rasiIndex ?? horoscope?.planets?.find((p) => p.id === 'moon')?.rasi ?? 0;

  const [clientName, setClientName] = useState(() => shared?.clientName ?? birthData?.name ?? horoscope?.summary?.name ?? '');
  const [buildingStatus, setBuildingStatus] = useState(() => (useSavedLayout && shared?.buildingStatus) || 'new');
  const [propertyType, setPropertyType] = useState(() => (useSavedLayout && shared?.propertyType) || 'house');
  const [customSetbacks, setCustomSetbacks] = useState(() =>
    useSavedLayout && shared?.customSetbacks
      ? shared.customSetbacks
      : { enabled: false, north: 5.2, south: 2.8, east: 6.5, west: 3.5 }
  );
  const [consultationNotes, setConsultationNotes] = useState(() => (useSavedLayout && shared?.consultationNotes) || '');
  const [facingDir, setFacingDir] = useState(() => (useSavedLayout && shared?.facingDir) || 'E');
  const [ownerRasi, setOwnerRasi] = useState(() => (typeof shared?.ownerRasi === 'number' ? shared.ownerRasi : defaultRasi));
  const [placements, setPlacements] = useState(() => (useSavedLayout && shared?.placements) || DEFAULT_PLACEMENTS);

  // 4-Side Plot Dimensions (Default 40'×30' Plot, 30'×22' Built-Up — 100% Manaiyadi Auspicious ✓)
  const initLen = useSavedLayout ? (Number(shared?.plotLength) || 40) : 40;
  const initBr = useSavedLayout ? (Number(shared?.plotBreadth) || 30) : 30;
  const [plotNorth, setPlotNorth] = useState(() => (useSavedLayout && Number(shared?.plotNorth)) || initLen);
  const [plotSouth, setPlotSouth] = useState(() => (useSavedLayout && Number(shared?.plotSouth)) || initLen);
  const [plotEast, setPlotEast] = useState(() => (useSavedLayout && Number(shared?.plotEast)) || initBr);
  const [plotWest, setPlotWest] = useState(() => (useSavedLayout && Number(shared?.plotWest)) || initBr);

  const [buildLength, setBuildLength] = useState(() => (useSavedLayout && Number(shared?.lengthFt ?? shared?.buildLength)) || 30);
  const [buildBreadth, setBuildBreadth] = useState(() => (useSavedLayout && Number(shared?.breadthFt ?? shared?.buildBreadth)) || 22);
  const [bhk, setBhk] = useState(() => (useSavedLayout && Number(shared?.bhk)) || 2);
  const [numBathrooms, setNumBathrooms] = useState(() => (useSavedLayout && Number(shared?.numBathrooms)) || 2);
  const [stairLocation, setStairLocation] = useState(() => (useSavedLayout && shared?.stairLocation) || 'inside');
  const [extStairSide, setExtStairSide] = useState(() => (useSavedLayout && shared?.extStairSide) || 'S');
  const [extStairLength, setExtStairLength] = useState(() => (useSavedLayout && Number(shared?.extStairLength)) || 10);
  const [extStairBreadth, setExtStairBreadth] = useState(() => (useSavedLayout && Number(shared?.extStairBreadth)) || 3);
  const [includePortico, setIncludePortico] = useState(() => (useSavedLayout ? (shared?.includePortico ?? true) : true));
  const [porticoSide, setPorticoSide] = useState(() => (useSavedLayout && shared?.porticoSide) || 'E');
  const [porticoLength, setPorticoLength] = useState(() => (useSavedLayout && Number(shared?.porticoLength)) || 10);
  const [porticoBreadth, setPorticoBreadth] = useState(() => (useSavedLayout && Number(shared?.porticoBreadth)) || 6);
  const [includeParking, setIncludeParking] = useState(() => (useSavedLayout ? (shared?.includeParking ?? true) : true));
  const [parkingSide, setParkingSide] = useState(() => (useSavedLayout && shared?.parkingSide) || 'SE');
  const [parkingLength, setParkingLength] = useState(() => (useSavedLayout && Number(shared?.parkingLength)) || 11);
  const [parkingBreadth, setParkingBreadth] = useState(() => (useSavedLayout && Number(shared?.parkingBreadth)) || 6);
  const [cadExtras, setCadExtras] = useState(() => (useSavedLayout && shared?.cadExtras) || { openings: [] });
  const [planRooms, setPlanRooms] = useState(() =>
    useSavedLayout && Array.isArray(shared?.planRooms) && shared.planRooms.length
      ? shared.planRooms
      : buildDefaultRoomsForBhk(2, 2)
  );

  // Site & Plot Vastu State (Plot Shape, Veedhi Shoola, Slope, Compound Wall, 32-Pada Gate, Compass Degree)
  const [plotShape, setPlotShape] = useState(() => (useSavedLayout && shared?.plotShape) || 'rectangular');
  const [veedhiShoola, setVeedhiShoola] = useState(() => (useSavedLayout && shared?.veedhiShoola) || 'none');
  const [plotSlope, setPlotSlope] = useState(() => (useSavedLayout && shared?.plotSlope) || 'SW_to_NE');
  const [compoundWall, setCompoundWall] = useState(() => (useSavedLayout && shared?.compoundWall) || 'SW_higher');
  const [wallSpecs, setWallSpecs] = useState(() =>
    useSavedLayout && shared?.wallSpecs ? normalizeWallSpecs(shared.wallSpecs) : { ...DEFAULT_WALL_SPECS }
  );
  const [gatePada, setGatePada] = useState(() => (useSavedLayout && Number(shared?.gatePada)) || 4);
  const [compassDeg, setCompassDeg] = useState(() => (useSavedLayout && Number(shared?.compassDeg)) || 0);

  // Multi-Floor Architecture State (Per-Floor Built-Up L×B, Height, 4-Side Balconies, Rooms & CAD Extras)
  const [floorHeight, setFloorHeight] = useState(10.5);
  const [balconies, setBalconies] = useState({ north: 0, south: 0, east: 0, west: 0 });
  const [printAllFloors, setPrintAllFloors] = useState(true);
  const [floors, setFloors] = useState(() => [
    {
      id: 'ground',
      preset: 'ground',
      en: 'Ground Floor',
      ta: 'தரைத் தளம்',
      buildLength: 30,
      buildBreadth: 22,
      floorHeight: 10.5,
      balconies: { north: 0, south: 0, east: 0, west: 0 },
      rooms: null,
      cadExtras: null,
    },
  ]);
  const [activeFloorId, setActiveFloorId] = useState('ground');

  // Before vs. After Comparison Snapshot (For Old / Renovation Audits)
  const [beforeSnapshot, setBeforeSnapshot] = useState(null);
  const [viewMode, setViewMode] = useState('proposed'); // 'proposed' | 'before'

  // Save / Load Client Vastu Projects (localStorage)
  const [savedProjects, setSavedProjects] = useState(() => {
    try {
      const raw = localStorage.getItem(VASTU_PROJECTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showProjectsDrawer, setShowProjectsDrawer] = useState(false);
  const [projectToast, setProjectToast] = useState('');

  // Multi-Floor Handlers
  const saveCurrentIntoFloors = (list, targetId) =>
    list.map((fl) =>
      fl.id === targetId
        ? {
            ...fl,
            buildLength,
            buildBreadth,
            floorHeight,
            balconies: { ...balconies },
            rooms: JSON.parse(JSON.stringify(planRooms)),
            cadExtras: JSON.parse(JSON.stringify(cadExtras || { openings: [] })),
          }
        : fl
    );

  const handleSelectFloor = (nextId) => {
    if (nextId === activeFloorId) return;
    const updated = saveCurrentIntoFloors(floors, activeFloorId);
    const target = updated.find((f) => f.id === nextId);
    setFloors(updated);
    setActiveFloorId(nextId);
    if (target?.buildLength) setBuildLength(target.buildLength);
    if (target?.buildBreadth) setBuildBreadth(target.buildBreadth);
    if (target?.floorHeight) setFloorHeight(target.floorHeight);
    setBalconies(target?.balconies || { north: 0, south: 0, east: 0, west: 0 });
    if (target?.rooms) setPlanRooms(JSON.parse(JSON.stringify(target.rooms)));
    if (target?.cadExtras) setCadExtras(JSON.parse(JSON.stringify(target.cadExtras)));
  };

  const handleAddFloor = (presetId = 'upper') => {
    const presetMeta = FLOOR_PRESETS.find((fp) => fp.id === presetId) || FLOOR_PRESETS[2];
    const sameCount = floors.filter((f) => f.preset === presetId).length;
    const labelEn =
      presetId === 'upper'
        ? (sameCount === 0 ? 'First Floor' : sameCount === 1 ? 'Second Floor' : `Floor ${sameCount + 1}`)
        : sameCount > 0 ? `${presetMeta.en} ${sameCount + 1}` : presetMeta.en;
    const labelTa =
      presetId === 'upper'
        ? (sameCount === 0 ? 'முதல் தளம்' : sameCount === 1 ? 'இரண்டாம் தளம்' : `தளம் ${sameCount + 1}`)
        : presetMeta.ta;
    const newId = `floor_${Date.now().toString(36)}`;
    const updated = saveCurrentIntoFloors(floors, activeFloorId);
    const freshRooms = buildRoomsForFloorPreset(presetId, bhk, numBathrooms);
    const freshExtras = { openings: [] };
    const nextHeight = presetMeta.defaultHeight || 10;
    const nextBal = { ...(presetMeta.defaultBalconies || { north: 0, south: 0, east: 0, west: 0 }) };
    const newFloor = {
      id: newId,
      preset: presetId,
      en: labelEn,
      ta: labelTa,
      buildLength,
      buildBreadth,
      floorHeight: nextHeight,
      balconies: nextBal,
      rooms: freshRooms,
      cadExtras: freshExtras,
    };
    setFloors(presetId === 'stilt' ? [newFloor, ...updated] : [...updated, newFloor]);
    setActiveFloorId(newId);
    setFloorHeight(nextHeight);
    setBalconies(nextBal);
    setPlanRooms(freshRooms);
    setCadExtras(freshExtras);
  };

  const handleDuplicateFloor = () => {
    const nextIdx = floors.length;
    const labelEn = nextIdx === 1 ? 'First Floor (Copy)' : nextIdx === 2 ? 'Second Floor (Copy)' : `Floor ${nextIdx} (Copy)`;
    const labelTa = nextIdx === 1 ? 'முதல் தளம் (நகல்)' : `தளம் ${nextIdx} (நகல்)`;
    const newId = `floor_${Date.now().toString(36)}`;
    const updated = saveCurrentIntoFloors(floors, activeFloorId);
    const copiedRooms = JSON.parse(JSON.stringify(planRooms));
    const copiedExtras = JSON.parse(JSON.stringify(cadExtras || { openings: [] }));
    const copiedBal = { ...balconies };
    setFloors([
      ...updated,
      {
        id: newId,
        preset: 'upper',
        en: labelEn,
        ta: labelTa,
        buildLength,
        buildBreadth,
        floorHeight,
        balconies: copiedBal,
        rooms: copiedRooms,
        cadExtras: copiedExtras,
      },
    ]);
    setActiveFloorId(newId);
    setPlanRooms(copiedRooms);
    setCadExtras(copiedExtras);
  };

  const handleDeleteFloor = (floorId) => {
    if (floors.length <= 1 || floorId === 'ground') return;
    const remaining = floors.filter((f) => f.id !== floorId);
    setFloors(remaining);
    const fallback = remaining[0];
    setActiveFloorId(fallback.id);
    if (fallback.buildLength) setBuildLength(fallback.buildLength);
    if (fallback.buildBreadth) setBuildBreadth(fallback.buildBreadth);
    if (fallback.floorHeight) setFloorHeight(fallback.floorHeight);
    setBalconies(fallback.balconies || { north: 0, south: 0, east: 0, west: 0 });
    if (fallback.rooms) setPlanRooms(JSON.parse(JSON.stringify(fallback.rooms)));
    if (fallback.cadExtras) setCadExtras(JSON.parse(JSON.stringify(fallback.cadExtras)));
  };

  // Before vs. After Snapshot Handlers
  const handleSaveBeforeSnapshot = () => {
    setBeforeSnapshot({
      rooms: JSON.parse(JSON.stringify(planRooms)),
      cadExtras: JSON.parse(JSON.stringify(cadExtras || { openings: [] })),
      placements: { ...placements },
      score: audit.overallScore,
      savedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    });
    setViewMode('proposed');
  };

  const handleClearBeforeSnapshot = () => {
    setBeforeSnapshot(null);
    setViewMode('proposed');
  };

  // Save / Load Client Vastu Projects
  const handleSaveProject = () => {
    const projName = (clientName || 'Client').trim();
    const id = `vastu_${Date.now().toString(36)}`;
    const allFloors = saveCurrentIntoFloors(floors, activeFloorId);
    const record = {
      id,
      name: `${projName} — ${propertyTypeLabel} (${plotNorth}'×${plotEast}')`,
      savedAt: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
      data: {
        clientName, buildingStatus, propertyType, facingDir, ownerRasi, placements,
        plotNorth, plotSouth, plotEast, plotWest, buildLength, buildBreadth, customSetbacks,
        bhk, numBathrooms, stairLocation, extStairSide, extStairLength, extStairBreadth,
        includePortico, porticoSide, porticoLength, porticoBreadth,
        includeParking, parkingSide, parkingLength, parkingBreadth,
        plotShape, veedhiShoola, plotSlope, compoundWall, gatePada, compassDeg,
        consultationNotes, planRooms, cadExtras, floors: allFloors, activeFloorId, beforeSnapshot,
      },
    };
    const next = [record, ...savedProjects].slice(0, 25);
    setSavedProjects(next);
    try { localStorage.setItem(VASTU_PROJECTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setProjectToast(isTa ? 'திட்டம் சேமிக்கப்பட்டது ✓' : 'Project Saved ✓');
    setTimeout(() => setProjectToast(''), 2500);
  };

  const handleLoadProject = (rec) => {
    const d = rec?.data;
    if (!d) return;
    setClientName(d.clientName || '');
    setBuildingStatus(d.buildingStatus || 'new');
    setPropertyType(d.propertyType || 'house');
    setFacingDir(d.facingDir || 'E');
    if (typeof d.ownerRasi === 'number') setOwnerRasi(d.ownerRasi);
    if (d.placements) setPlacements(d.placements);
    if (d.plotNorth) setPlotNorth(d.plotNorth);
    if (d.plotSouth) setPlotSouth(d.plotSouth);
    if (d.plotEast) setPlotEast(d.plotEast);
    if (d.plotWest) setPlotWest(d.plotWest);
    if (d.buildLength) setBuildLength(d.buildLength);
    if (d.buildBreadth) setBuildBreadth(d.buildBreadth);
    if (d.customSetbacks) setCustomSetbacks(d.customSetbacks);
    if (d.bhk) setBhk(d.bhk);
    if (d.numBathrooms) setNumBathrooms(d.numBathrooms);
    if (d.stairLocation) setStairLocation(d.stairLocation);
    if (d.extStairSide) setExtStairSide(d.extStairSide);
    if (d.extStairLength) setExtStairLength(d.extStairLength);
    if (d.extStairBreadth) setExtStairBreadth(d.extStairBreadth);
    setIncludePortico(Boolean(d.includePortico));
    if (d.porticoSide) setPorticoSide(d.porticoSide);
    if (d.porticoLength) setPorticoLength(d.porticoLength);
    if (d.porticoBreadth) setPorticoBreadth(d.porticoBreadth);
    setIncludeParking(Boolean(d.includeParking));
    if (d.parkingSide) setParkingSide(d.parkingSide);
    if (d.parkingLength) setParkingLength(d.parkingLength);
    if (d.parkingBreadth) setParkingBreadth(d.parkingBreadth);
    if (d.plotShape) setPlotShape(d.plotShape);
    if (d.veedhiShoola) setVeedhiShoola(d.veedhiShoola);
    if (d.plotSlope) setPlotSlope(d.plotSlope);
    if (d.compoundWall) setCompoundWall(d.compoundWall);
    if (d.gatePada) setGatePada(d.gatePada);
    if (typeof d.compassDeg === 'number') setCompassDeg(d.compassDeg);
    setConsultationNotes(d.consultationNotes || '');
    if (Array.isArray(d.planRooms)) setPlanRooms(d.planRooms);
    if (d.cadExtras) setCadExtras(d.cadExtras);
    if (Array.isArray(d.floors) && d.floors.length) setFloors(d.floors);
    setActiveFloorId(d.activeFloorId || 'ground');
    setBeforeSnapshot(d.beforeSnapshot || null);
    setViewMode('proposed');
    setShowProjectsDrawer(false);
  };

  const handleDeleteProject = (id) => {
    const next = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(next);
    try { localStorage.setItem(VASTU_PROJECTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  // Undo / Redo Design History Stack (up to 40 steps)
  const [historyPast, setHistoryPast] = useState([]);
  const [historyFuture, setHistoryFuture] = useState([]);

  const captureSnapshot = () => ({
    plotNorth, plotSouth, plotEast, plotWest,
    buildLength, buildBreadth,
    stairLocation, extStairSide, extStairLength, extStairBreadth,
    includePortico, porticoSide, porticoLength, porticoBreadth,
    includeParking, parkingSide, parkingLength, parkingBreadth,
    planRooms: JSON.parse(JSON.stringify(planRooms)),
    placements: { ...placements },
    cadExtras: JSON.parse(JSON.stringify(cadExtras || { openings: [] })),
  });

  const applySnapshot = (snap) => {
    if (!snap) return;
    setPlotNorth(snap.plotNorth);
    setPlotSouth(snap.plotSouth);
    setPlotEast(snap.plotEast);
    setPlotWest(snap.plotWest);
    setBuildLength(snap.buildLength);
    setBuildBreadth(snap.buildBreadth);
    setStairLocation(snap.stairLocation);
    if (snap.extStairSide) setExtStairSide(snap.extStairSide);
    if (snap.extStairLength) setExtStairLength(snap.extStairLength);
    if (snap.extStairBreadth) setExtStairBreadth(snap.extStairBreadth);
    setIncludePortico(snap.includePortico);
    if (snap.porticoSide) setPorticoSide(snap.porticoSide);
    setPorticoLength(snap.porticoLength);
    setPorticoBreadth(snap.porticoBreadth);
    setIncludeParking(snap.includeParking);
    if (snap.parkingSide) setParkingSide(snap.parkingSide);
    setParkingLength(snap.parkingLength);
    setParkingBreadth(snap.parkingBreadth);
    setPlanRooms(snap.planRooms);
    setPlacements(snap.placements);
    setCadExtras(snap.cadExtras);
  };

  const commitHistorySnapshot = () => {
    const snap = captureSnapshot();
    setHistoryPast((prev) => [...prev.slice(-39), snap]);
    setHistoryFuture([]);
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const prevSnap = historyPast[historyPast.length - 1];
    const currentSnap = captureSnapshot();
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [currentSnap, ...prev.slice(0, 39)]);
    applySnapshot(prevSnap);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const nextSnap = historyFuture[0];
    const currentSnap = captureSnapshot();
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev.slice(-39), currentSnap]);
    applySnapshot(nextSnap);
  };

  // Keyboard shortcuts: Ctrl+Z (Undo) and Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Continuously sync Vastu details to shared bridge so Mana Adi Shastram reflects every change automatically
  useEffect(() => {
    const pN = Number(plotNorth) || 0;
    const pS = Number(plotSouth) || 0;
    const pE = Number(plotEast) || 0;
    const pW = Number(plotWest) || 0;
    const bL = Number(buildLength) || 0;
    const bB = Number(buildBreadth) || 0;
    if (pN <= 0 && bL <= 0 && !clientName && planRooms.length === 0) return;
    writeSharedPropertyDetails({
      vastuDefaultsVersion: 3,
      clientName,
      buildingStatus,
      propertyType,
      customSetbacks,
      wallSpecs,
      consultationNotes,
      facingDir,
      ownerRasi: ownerRasi === '' ? '' : Number(ownerRasi),
      ownerNakIdx: ownerRasi === '' ? 0 : rasiToDefaultNak(ownerRasi),
      plotLength: Math.max(pN, pS),
      plotBreadth: Math.max(pE, pW),
      plotNorth,
      plotSouth,
      plotEast,
      plotWest,
      buildLength,
      buildBreadth,
      lengthFt: bL,
      breadthFt: bB,
      bhk,
      numBathrooms,
      stairLocation,
      extStairSide,
      extStairLength,
      extStairBreadth,
      includePortico,
      porticoSide,
      porticoLength,
      porticoBreadth,
      includeParking,
      parkingSide,
      parkingLength,
      parkingBreadth,
      cadExtras,
      planRooms,
      placements,
    });
  }, [
    clientName, buildingStatus, propertyType, customSetbacks, wallSpecs, consultationNotes,
    facingDir, ownerRasi, plotNorth, plotSouth, plotEast, plotWest,
    buildLength, buildBreadth, bhk, numBathrooms, stairLocation, extStairSide, extStairLength, extStairBreadth,
    includePortico, porticoSide, porticoLength, porticoBreadth, includeParking, parkingSide, parkingLength, parkingBreadth,
    cadExtras, planRooms, placements,
  ]);

  // NEW BLANK PLAN: Clears EVERY field completely (no pre-filled values anywhere!)
  const handleNewBlankPlan = () => {
    commitHistorySnapshot();
    setClientName('');
    setBuildingStatus('');
    setPropertyType('');
    setFacingDir('');
    setOwnerRasi('');
    setPlacements({});
    setPlotNorth('');
    setPlotSouth('');
    setPlotEast('');
    setPlotWest('');
    setBuildLength('');
    setBuildBreadth('');
    setCustomSetbacks({ enabled: false, north: '', south: '', east: '', west: '' });
    setBhk('');
    setNumBathrooms('');
    setStairLocation('');
    setExtStairSide('');
    setExtStairLength('');
    setExtStairBreadth('');
    setIncludePortico(false);
    setPorticoSide('');
    setPorticoLength('');
    setPorticoBreadth('');
    setIncludeParking(false);
    setParkingSide('');
    setParkingLength('');
    setParkingBreadth('');
    setPlotShape('');
    setVeedhiShoola('');
    setPlotSlope('');
    setCompoundWall('');
    setWallSpecs({
      outerUniform: true,
      outerIn: '',
      outerNorthIn: '',
      outerSouthIn: '',
      outerEastIn: '',
      outerWestIn: '',
      defaultInnerIn: '',
      wallHeightFt: '',
      compoundThicknessIn: '',
      compoundUniformHeight: false,
      compoundHeightFt: '',
      compoundNorthH: '',
      compoundSouthH: '',
      compoundEastH: '',
      compoundWestH: '',
      compoundGateWidthFt: '',
      sharedWalls: {},
    });
    setGatePada('');
    setCompassDeg('');
    setFloorHeight('');
    setBalconies({ north: '', south: '', east: '', west: '' });
    setConsultationNotes('');
    setPlanRooms([]);
    setCadExtras({ openings: [], subLines: [], props: [], columns: [] });
    setFloors([
      {
        id: 'ground',
        preset: 'ground',
        en: 'Ground Floor',
        ta: 'தரைத் தளம்',
        buildLength: '',
        buildBreadth: '',
        floorHeight: '',
        balconies: { north: '', south: '', east: '', west: '' },
        rooms: [],
        cadExtras: { openings: [], subLines: [], props: [], columns: [] },
      },
    ]);
    setActiveFloorId('ground');
    setBeforeSnapshot(null);
    setViewMode('proposed');
    try {
      sessionStorage.removeItem('astrojit_vastu_manaiyadi_shared');
    } catch { /* ignore */ }
  };

  const handleBhkChange = (newBhk, newBaths = numBathrooms, nextType = propertyType) => {
    setBhk(newBhk);
    setNumBathrooms(newBaths);
    if (!newBhk && !newBaths) {
      setPlanRooms([]);
      return;
    }
    setPlanRooms(buildDefaultRoomsForPropertyType(nextType || 'house', Number(newBhk) || 2, Number(newBaths) || 1));
  };

  const handlePropertyTypeChange = (nextType) => {
    commitHistorySnapshot();
    setPropertyType(nextType);
    if (!nextType) return;
    const wasBlank = planRooms.length === 0;
    const nextProf = getPropertyTypeProfile(nextType);
    const largeMultiZoneTypes = ['temple', 'ashram', 'park', 'zoo', 'theme_park', 'stadium', 'mall', 'resort', 'college', 'auditorium', 'library', 'dairy_farm'];
    const nextBhk = nextType === 'individual_plot'
      ? 1
      : largeMultiZoneTypes.includes(nextType)
      ? Math.max(3, Number(bhk) || 3)
      : (Number(bhk) || 2);
    const nextBaths = Number(numBathrooms) || 2;
    if (nextProf?.suggestedPlot) {
      const sp = nextProf.suggestedPlot;
      setPlotNorth(sp.w);
      setPlotSouth(sp.w);
      setPlotEast(sp.h);
      setPlotWest(sp.h);
      setBuildLength(sp.bw);
      setBuildBreadth(sp.bh);
    } else if (nextProf?.isResidential && (Number(plotNorth) >= 80 || !plotNorth)) {
      setPlotNorth(40);
      setPlotSouth(40);
      setPlotEast(30);
      setPlotWest(30);
      setBuildLength(30);
      setBuildBreadth(22);
    }
    setBhk(nextBhk);
    setNumBathrooms(nextBaths);
    setPlanRooms(buildDefaultRoomsForPropertyType(nextType, nextBhk, nextBaths));
    setCadExtras((prev) => {
      const next = { ...(prev || {}), openings: prev?.openings || [] };
      if (wasBlank) delete next.columns;
      return next;
    });
  };

  const updateRoomDim = (roomId, field, value) => {
    const bL = Number(buildLength) || 30;
    const bB = Number(buildBreadth) || 22;
    const maxLim = field === 'length' ? bL : bB;
    const val = Math.max(2, Math.min(maxLim, Math.round((Number(value) || 2) * 2) / 2));
    const liveBox = (floorPlan?.layoutBoxes || []).find((b) => b.id === roomId);
    setPlanRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const { poly, ...clean } = r;
        const curX = typeof clean.customX === 'number' ? clean.customX : (liveBox ? Math.round(((liveBox.x / 100) * bL) * 2) / 2 : 0);
        const curY = typeof clean.customY === 'number' ? clean.customY : (liveBox ? Math.round(((liveBox.y / 100) * bB) * 2) / 2 : 0);
        const curW = typeof clean.customW === 'number' ? clean.customW : (liveBox ? liveBox.length : (clean.length || 8));
        const curH = typeof clean.customH === 'number' ? clean.customH : (liveBox ? liveBox.breadth : (clean.breadth || 8));
        const nextW = field === 'length' ? val : curW;
        const nextH = field === 'breadth' ? val : curH;
        const nextX = Math.max(0, Math.min(bL - nextW, curX));
        const nextY = Math.max(0, Math.min(bB - nextH, curY));
        return {
          ...clean,
          length: nextW,
          breadth: nextH,
          customX: nextX,
          customY: nextY,
          customW: nextW,
          customH: nextH,
          area: Math.round(nextW * nextH),
        };
      })
    );
  };

  const updateRoomName = (roomId, newName) => {
    setPlanRooms((prev) =>
      prev.map((r) => (r.id === roomId ? { ...r, en: newName, ta: newName } : r))
    );
  };

  const handleAddCustomRoom = (kind = 'room') => {
    commitHistorySnapshot();
    const id = `custom_${kind}_${Date.now().toString(36).slice(-5)}`;
    const customCount = planRooms.filter((r) => r.isUserAdded).length + 1;
    const presetMap = {
      room:    { en: `Custom Room ${customCount}`, ta: `கூடுதல் அறை ${customCount}`, w: 10, h: 8,  zone: 'C',  color: '#FEF9C3', border: '#CA8A04' },
      bath:    { en: `Bathroom ${customCount}`,    ta: `குளியலறை ${customCount}`,    w: 6,  h: 5,  zone: 'NW', color: '#FCE7F3', border: '#DB2777' },
      stair:   { en: 'Staircase',                  ta: 'மாடிப் படிக்கட்டு',          w: 10, h: 6,  zone: 'SW', color: '#F1F5F9', border: '#475569' },
      puja:    { en: 'Puja Room',                  ta: 'பூஜை அறை',                   w: 6,  h: 6,  zone: 'NE', color: '#FFEDD5', border: '#EA580C' },
      kitchen: { en: 'Kitchen',                    ta: 'சமையலறை',                    w: 10, h: 8,  zone: 'SE', color: '#FEE2E2', border: '#DC2626' },
      balcony: { en: 'Balcony / Sit-Out',          ta: 'பால்கனி',                    w: 10, h: 4,  zone: 'N',  color: '#E0F2FE', border: '#0284C7' },
      utility: { en: 'Utility / Store',            ta: 'யூட்டிலிட்டி / ஸ்டோர்',       w: 6,  h: 6,  zone: 'NW', color: '#F3E8FF', border: '#7C3AED' },
      lift:    { en: 'Lift Shaft',                 ta: 'லிஃப்ட் (Lift)',             w: 5,  h: 5,  zone: 'W',  color: '#E2E8F0', border: '#334155' },
      portico: { en: 'Portico / Verandah',         ta: 'போர்டிகோ',                    w: 12, h: 8,  zone: 'NE', color: '#FEF3C7', border: '#B45309' },
      parking: { en: 'Parking Bay',                ta: 'பார்க்கிங்',                 w: 14, h: 9,  zone: 'SE', color: '#E2E8F0', border: '#475569' },
    };
    const preset = presetMap[kind] || presetMap.room;
    const w = preset.w;
    const h = preset.h;
    const offset = ((customCount - 1) % 4) * 2;
    const bL = Number(buildLength) || 30;
    const bB = Number(buildBreadth) || 22;
    const newRoom = {
      id,
      en: preset.en,
      ta: preset.ta,
      zone: preset.zone,
      length: w,
      breadth: h,
      customX: Math.min(Math.max(1, 3 + offset), Math.max(1, bL - w - 0.75)),
      customY: Math.min(Math.max(1, 3 + offset), Math.max(1, bB - h - 0.75)),
      customW: w,
      customH: h,
      color: preset.color,
      border: preset.border,
      isUserAdded: true,
    };
    setPlanRooms((prev) => [...prev, newRoom]);
    return id;
  };

  const handleDeleteRoom = (roomId) => {
    commitHistorySnapshot();
    setPlanRooms((prev) => prev.filter((r) => r.id !== roomId));
  };

  const handleDeleteRooms = (roomIds) => {
    if (!Array.isArray(roomIds) || roomIds.length === 0) return;
    commitHistorySnapshot();
    const idSet = new Set(roomIds);
    setPlanRooms((prev) => prev.filter((r) => !idSet.has(r.id)));
  };

  // TRUE MERGE: Replace 2+ selected/adjacent rooms with ONE single unified polygon room (removes merged duplicates)
  const handleMergeRooms = (keepId, removedIds, mergedRoomPatch) => {
    if (!keepId || !Array.isArray(removedIds) || removedIds.length === 0 || !mergedRoomPatch) return;
    commitHistorySnapshot();
    const removeSet = new Set(removedIds);
    setPlanRooms((prev) =>
      prev
        .filter((r) => !removeSet.has(r.id))
        .map((r) => (r.id === keepId ? { ...r, ...mergedRoomPatch } : r))
    );
    setWallSpecs((prev) => {
      const ws = normalizeWallSpecs(prev);
      const nextShared = {};
      Object.entries(ws.sharedWalls || {}).forEach(([k, v]) => {
        const [a, b] = k.split('__');
        if (!removeSet.has(a) && !removeSet.has(b)) nextShared[k] = v;
      });
      return { ...ws, sharedWalls: nextShared };
    });
  };

  const handleDuplicateRooms = (roomIds) => {
    if (!Array.isArray(roomIds) || roomIds.length === 0) return [];
    const bL = Number(buildLength) || 30;
    const bB = Number(buildBreadth) || 22;
    const sources = planRooms.filter((r) => roomIds.includes(r.id));
    if (sources.length === 0) return [];
    commitHistorySnapshot();
    const newIds = [];
    const copies = sources.map((src, idx) => {
      const id = `copy_${Date.now().toString(36).slice(-5)}_${idx}`;
      newIds.push(id);
      const oldX = typeof src.customX === 'number' ? src.customX : 4;
      const oldY = typeof src.customY === 'number' ? src.customY : 4;
      const w = src.customW || src.length || 8;
      const h = src.customH || src.breadth || 8;
      const nextX = Math.min(Math.max(0.5, oldX + 2), Math.max(0.5, bL - w));
      const nextY = Math.min(Math.max(0.5, oldY + 2), Math.max(0.5, bB - h));
      const dx = nextX - oldX;
      const dy = nextY - oldY;
      const shiftedPoly = Array.isArray(src.poly) && src.poly.length >= 4
        ? src.poly.map((pt) => ({
            x: Math.max(0, Math.min(bL, Math.round((pt.x + dx) * 2) / 2)),
            y: Math.max(0, Math.min(bB, Math.round((pt.y + dy) * 2) / 2)),
          }))
        : undefined;
      return {
        ...src,
        id,
        en: `${src.en} (Copy)`,
        ta: `${src.ta || src.en} (நகல்)`,
        customX: nextX,
        customY: nextY,
        customW: w,
        customH: h,
        ...(shiftedPoly ? { poly: shiftedPoly } : {}),
        isUserAdded: true,
      };
    });
    setPlanRooms((prev) => [...prev, ...copies]);
    return newIds;
  };

  const handlePasteRooms = (roomSnapshots = [], pasteStep = 1) => {
    if (!Array.isArray(roomSnapshots) || roomSnapshots.length === 0) return [];
    const bL = Number(buildLength) || 30;
    const bB = Number(buildBreadth) || 22;
    commitHistorySnapshot();
    const stepShift = Math.min(8, Math.max(1, Number(pasteStep) || 1) * 1.5);
    const stamp = Date.now().toString(36).slice(-5);
    const newIds = [];
    const copies = roomSnapshots.map((src, idx) => {
      const id = `paste_${stamp}_${idx}`;
      newIds.push(id);
      const oldX = typeof src.customX === 'number' ? src.customX : (typeof src.xFt === 'number' ? src.xFt : 2);
      const oldY = typeof src.customY === 'number' ? src.customY : (typeof src.yFt === 'number' ? src.yFt : 2);
      const w = src.customW || src.wFt || src.length || 8;
      const h = src.customH || src.hFt || src.breadth || 8;
      const nextX = Math.min(Math.max(0.5, Math.round((oldX + stepShift) * 2) / 2), Math.max(0.5, bL - w));
      const nextY = Math.min(Math.max(0.5, Math.round((oldY + stepShift) * 2) / 2), Math.max(0.5, bB - h));
      const dx = nextX - oldX;
      const dy = nextY - oldY;
      const shiftedPoly = Array.isArray(src.poly) && src.poly.length >= 4
        ? src.poly.map((pt) => ({
            x: Math.max(0, Math.min(bL, Math.round((pt.x + dx) * 2) / 2)),
            y: Math.max(0, Math.min(bB, Math.round((pt.y + dy) * 2) / 2)),
          }))
        : undefined;
      const cleanEn = String(src.en || 'Room').replace(/\s*\(Copy\)$/i, '');
      const cleanTa = String(src.ta || cleanEn).replace(/\s*\(நகல்\)$/i, '');
      return {
        ...src,
        id,
        en: `${cleanEn} (Copy)`,
        ta: `${cleanTa} (நகல்)`,
        length: Math.round(w * 2) / 2,
        breadth: Math.round(h * 2) / 2,
        customX: nextX,
        customY: nextY,
        customW: w,
        customH: h,
        ...(shiftedPoly ? { poly: shiftedPoly } : {}),
        isUserAdded: true,
      };
    });
    setPlanRooms((prev) => [...prev, ...copies]);
    return newIds;
  };

  const handleUpdateSetbacks = (nextSb) => {
    if (!nextSb) return;
    if (nextSb.enabled === false) {
      setCustomSetbacks((prev) => ({ ...prev, enabled: false }));
      return;
    }
    setCustomSetbacks({
      enabled: true,
      north: Number(Math.max(0, nextSb.north).toFixed(1)),
      south: Number(Math.max(0, nextSb.south).toFixed(1)),
      east: Number(Math.max(0, nextSb.east).toFixed(1)),
      west: Number(Math.max(0, nextSb.west).toFixed(1)),
    });
  };

  const handleTransformWholePlan = ({
    nextBuildW,
    nextBuildH,
    nextFacingDir,
    roomPatches,
    nextColumns,
    nextOpenings,
    nextWiringNodes,
    nextOht,
  } = {}) => {
    commitHistorySnapshot();
    const pW = Math.max(Number(plotNorth) || 0, Number(plotSouth) || 0) || 40;
    const pH = Math.max(Number(plotEast) || 0, Number(plotWest) || 0) || 30;
    if (typeof nextBuildW === 'number' && nextBuildW > 0) setBuildLength(nextBuildW);
    if (typeof nextBuildH === 'number' && nextBuildH > 0) setBuildBreadth(nextBuildH);
    if (nextFacingDir) setFacingDir(nextFacingDir);
    if (typeof nextBuildW === 'number' && typeof nextBuildH === 'number' && customSetbacks?.enabled) {
      const remX = Math.max(0, pW - nextBuildW);
      const remY = Math.max(0, pH - nextBuildH);
      const wSb = Math.min(remX, Math.max(0, Number(customSetbacks.west) || remX * 0.35));
      const nSb = Math.min(remY, Math.max(0, Number(customSetbacks.north) || remY * 0.65));
      setCustomSetbacks({
        enabled: true,
        west: Number(wSb.toFixed(1)),
        east: Number(Math.max(0, remX - wSb).toFixed(1)),
        north: Number(nSb.toFixed(1)),
        south: Number(Math.max(0, remY - nSb).toFixed(1)),
      });
    }
    if (roomPatches && Object.keys(roomPatches).length > 0) {
      handleUpdateRooms(roomPatches);
    }
    setCadExtras((prev) => ({
      ...(prev || {}),
      columns: Array.isArray(nextColumns) ? nextColumns : prev?.columns,
      openings: Array.isArray(nextOpenings) ? nextOpenings : (prev?.openings || []),
      wiringNodes: nextWiringNodes ? { ...(prev?.wiringNodes || {}), ...nextWiringNodes } : prev?.wiringNodes,
      utilitiesPos: nextOht
        ? { ...(prev?.utilitiesPos || {}), oht: nextOht }
        : prev?.utilitiesPos,
    }));
  };

  const handleDuplicateRoom = (roomId) => {
    const src = planRooms.find((r) => r.id === roomId);
    if (!src) return null;
    commitHistorySnapshot();
    const id = `copy_${Date.now().toString(36).slice(-5)}`;
    const bL = Number(buildLength) || 30;
    const bB = Number(buildBreadth) || 22;
    const oldX = typeof src.customX === 'number' ? src.customX : 4;
    const oldY = typeof src.customY === 'number' ? src.customY : 4;
    const w = src.customW || src.length || 8;
    const h = src.customH || src.breadth || 8;
    const nextX = Math.min(Math.max(1, oldX + 3), Math.max(1, bL - w));
    const nextY = Math.min(Math.max(1, oldY + 3), Math.max(1, bB - h));
    const dx = nextX - oldX;
    const dy = nextY - oldY;
    const shiftedPoly = Array.isArray(src.poly) && src.poly.length >= 4
      ? src.poly.map((pt) => ({
          x: Math.max(0, Math.min(bL, Math.round((pt.x + dx) * 2) / 2)),
          y: Math.max(0, Math.min(bB, Math.round((pt.y + dy) * 2) / 2)),
        }))
      : undefined;
    const copy = {
      ...src,
      id,
      en: `${src.en} (Copy)`,
      ta: `${src.ta || src.en} (நகல்)`,
      customX: nextX,
      customY: nextY,
      customW: w,
      customH: h,
      ...(shiftedPoly ? { poly: shiftedPoly } : {}),
      isUserAdded: true,
    };
    setPlanRooms((prev) => [...prev, copy]);
    return id;
  };

  const handleApplyQuickTemplate = (tpl) => {
    commitHistorySnapshot();
    if (tpl === 'blank') {
      setPlanRooms([
        {
          id: `custom_hall_${Date.now().toString(36).slice(-4)}`,
          en: 'Main Hall',
          ta: 'முக்கிய ஹால்',
          zone: 'E',
          length: 14,
          breadth: 10,
          customX: 4,
          customY: 4,
          customW: 14,
          customH: 10,
          color: '#FEF3C7',
          border: '#D97706',
          isUserAdded: true,
        },
      ]);
      setCadExtras({ openings: [] });
    } else if (tpl === '2bhk') {
      setBhk(2);
      setNumBathrooms(2);
      setPlanRooms(buildDefaultRoomsForBhk(2, 2));
      setCadExtras({ openings: [] });
    } else if (tpl === '3bhk') {
      setBhk(3);
      setNumBathrooms(2);
      setPlanRooms(buildDefaultRoomsForBhk(3, 2));
      setCadExtras({ openings: [] });
    }
  };

  const handleUpdateSiteBox = (boxKey, { length, breadth, side, visible } = {}) => {
    if (boxKey === 'portico') {
      if (typeof visible === 'boolean') setIncludePortico(visible);
      if (length) setPorticoLength(length);
      if (breadth) setPorticoBreadth(breadth);
      if (side) setPorticoSide(side);
    } else if (boxKey === 'parking') {
      if (typeof visible === 'boolean') setIncludeParking(visible);
      if (length) setParkingLength(length);
      if (breadth) setParkingBreadth(breadth);
      if (side) setParkingSide(side);
    } else if (boxKey === 'extStair') {
      if (length) setExtStairLength(length);
      if (breadth) setExtStairBreadth(breadth);
      if (side) setExtStairSide(side);
    }
  };

  const handleUpdateRooms = (updatesMap) => {
    if (!updatesMap || typeof updatesMap !== 'object') return;
    setPlanRooms((prev) =>
      prev.map((r) => (updatesMap[r.id] ? { ...r, ...updatesMap[r.id] } : r))
    );
    // Sync Vastu 10-Zone Audit for any room dragged/swapped into a new Vastu direction
    const placementMap = {
      puja: 'puja',
      kitchen: 'kitchen',
      master_bed: 'master_bed',
      living: 'living',
      bed2: 'children_bed',
      toilet1: 'toilet',
      staircase: 'staircase',
    };
    const nextPlacements = {};
    let hasPlacementChange = false;
    Object.entries(updatesMap).forEach(([roomId, patch]) => {
      const targetKey = placementMap[roomId];
      if (targetKey && patch?.zone && ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'C'].includes(patch.zone)) {
        nextPlacements[targetKey] = patch.zone;
        hasPlacementChange = true;
      }
    });
    if (hasPlacementChange) {
      setPlacements((prev) => {
        let changed = false;
        const merged = { ...prev };
        Object.entries(nextPlacements).forEach(([k, z]) => {
          if (merged[k] !== z) {
            merged[k] = z;
            changed = true;
          }
        });
        return changed ? merged : prev;
      });
    }
  };

  const handleResetRoomLayout = () => {
    setPlanRooms((prev) =>
      prev.map((r) => {
        const { customX, customY, customW, customH, poly, area, ...rest } = r;
        return rest;
      })
    );
    setCadExtras((prev) => ({
      openings: prev?.openings || [],
      shapes: prev?.shapes || [],
    }));
  };

  const activeDisplayRooms = viewMode === 'before' && beforeSnapshot?.rooms ? beforeSnapshot.rooms : planRooms;
  const activeDisplayExtras = viewMode === 'before' && beforeSnapshot?.cadExtras ? beforeSnapshot.cadExtras : cadExtras;
  const activeDisplayPlacements = viewMode === 'before' && beforeSnapshot?.placements ? beforeSnapshot.placements : placements;

  const activeFloorPreset = (floors.find((f) => f.id === activeFloorId)?.preset) || 'ground';
  const showPorticoOnActiveFloor = activeFloorPreset === 'ground' && includePortico;
  const showParkingOnActiveFloor = (activeFloorPreset === 'ground' || activeFloorPreset === 'stilt') && includeParking;

  const hasValidDimensions =
    (Number(plotNorth) > 0 || Number(plotSouth) > 0) &&
    (Number(plotEast) > 0 || Number(plotWest) > 0) &&
    Number(buildLength) > 0 &&
    Number(buildBreadth) > 0;

  const safePlotN = Number(plotNorth) || Number(plotSouth) || 0;
  const safePlotS = Number(plotSouth) || Number(plotNorth) || 0;
  const safePlotE = Number(plotEast) || Number(plotWest) || 0;
  const safePlotW = Number(plotWest) || Number(plotEast) || 0;
  const safeBuildL = Number(buildLength) || 0;
  const safeBuildB = Number(buildBreadth) || 0;

  const floorPlan = useMemo(
    () =>
      generateBestVastuFloorPlan({
        plotLength: Math.max(safePlotN, safePlotS) || 40,
        plotBreadth: Math.max(safePlotE, safePlotW) || 30,
        plotNorth: safePlotN || 40,
        plotSouth: safePlotS || 40,
        plotEast: safePlotE || 30,
        plotWest: safePlotW || 30,
        buildLength: safeBuildL || 30,
        buildBreadth: safeBuildB || 22,
        customSetbacks,
        facingDir: facingDir || 'E',
        bhk: Number(bhk) || 2,
        numBathrooms: Number(numBathrooms) || 2,
        stairLocation: stairLocation || 'inside',
        includePortico: showPorticoOnActiveFloor,
        porticoLength: Number(porticoLength) || 10,
        porticoBreadth: Number(porticoBreadth) || 6,
        includeParking: showParkingOnActiveFloor,
        parkingLength: Number(parkingLength) || 11,
        parkingBreadth: Number(parkingBreadth) || 6,
        rooms: activeDisplayRooms,
        placements: activeDisplayPlacements,
      }),
    [
      safePlotN, safePlotS, safePlotE, safePlotW, safeBuildL, safeBuildB, customSetbacks,
      facingDir, bhk, numBathrooms, stairLocation,
      showPorticoOnActiveFloor, porticoLength, porticoBreadth, showParkingOnActiveFloor, parkingLength, parkingBreadth,
      activeDisplayRooms, activeDisplayPlacements,
    ]
  );

  const siteAudit = useMemo(
    () =>
      evaluateSiteVastu({
        plotShape: plotShape || 'rectangular',
        veedhiShoola: veedhiShoola || 'none',
        plotSlope: plotSlope || 'SW_to_NE',
        compoundWall: compoundWall || 'SW_higher',
        facingDir: facingDir || 'E',
        gatePada: Number(gatePada) || 4,
        compassDeg: Number(compassDeg) || 0,
      }),
    [plotShape, veedhiShoola, plotSlope, compoundWall, facingDir, gatePada, compassDeg]
  );

  const zone16Strengths = useMemo(
    () =>
      compute16ZoneStrengths({
        plotW: Math.max(safePlotN, safePlotS) || 40,
        plotH: Math.max(safePlotE, safePlotW) || 30,
        plotShape: plotShape || 'rectangular',
        placements,
      }),
    [safePlotN, safePlotS, safePlotE, safePlotW, plotShape, placements]
  );

  const vastuMuhurtham = useMemo(
    () => getUpcomingVastuMuhurthams(ownerRasi === '' ? 0 : Number(ownerRasi)),
    [ownerRasi]
  );

  const gatePadaOptions = useMemo(() => getGatePadasForFacing(facingDir || 'E'), [facingDir]);

  // Live Merged Multi-Floor Stack + Vertical Alignment Audit + Below-Floor Ghost Plan
  const allFloorsLive = useMemo(
    () =>
      floors.map((fl) =>
        fl.id === activeFloorId
          ? {
              ...fl,
              buildLength,
              buildBreadth,
              floorHeight,
              balconies,
              rooms: planRooms,
              cadExtras,
            }
          : fl
      ),
    [floors, activeFloorId, buildLength, buildBreadth, floorHeight, balconies, planRooms, cadExtras]
  );

  const activeFloorObj = useMemo(
    () => allFloorsLive.find((f) => f.id === activeFloorId) || allFloorsLive[0],
    [allFloorsLive, activeFloorId]
  );

  const verticalAudit = useMemo(
    () => evaluateVerticalVastuAlignment(allFloorsLive),
    [allFloorsLive]
  );

  const mepSchedule = useMemo(
    () => generateMepWiringSchedule(activeDisplayRooms),
    [activeDisplayRooms]
  );

  const mepBoq = useMemo(
    () =>
      computeMepMaterialBOQ({
        rooms: activeDisplayRooms,
        buildW: floorPlan?.buildW || buildLength,
        buildH: floorPlan?.buildH || buildBreadth,
        plotW: floorPlan?.plotW || Math.max(plotNorth, plotSouth),
        plotH: floorPlan?.plotH || Math.max(plotEast, plotWest),
        setbacks: floorPlan?.setbacks || customSetbacks,
        floorHeight: activeFloorObj?.floorHeight || 10,
        cadExtras: activeFloorObj?.cadExtras || {},
        isGroundOrStilt: (activeFloorObj?.preset || 'ground') === 'ground' || activeFloorObj?.preset === 'stilt',
      }),
    [activeDisplayRooms, floorPlan, buildLength, buildBreadth, plotNorth, plotSouth, plotEast, plotWest, customSetbacks, activeFloorObj]
  );

  const belowFloorPlan = useMemo(() => {
    const idx = allFloorsLive.findIndex((f) => f.id === activeFloorId);
    if (idx <= 0) return null;
    const below = allFloorsLive[idx - 1];
    if (!below?.rooms?.length) return null;
    return generateBestVastuFloorPlan({
      plotLength: Math.max(plotNorth, plotSouth),
      plotBreadth: Math.max(plotEast, plotWest),
      plotNorth, plotSouth, plotEast, plotWest,
      buildLength: below.buildLength || buildLength,
      buildBreadth: below.buildBreadth || buildBreadth,
      customSetbacks,
      facingDir,
      bhk, numBathrooms, stairLocation,
      includePortico: false, includeParking: false,
      rooms: below.rooms,
      placements,
    });
  }, [allFloorsLive, activeFloorId, plotNorth, plotSouth, plotEast, plotWest, buildLength, buildBreadth, customSetbacks, facingDir, bhk, numBathrooms, stairLocation, placements]);

  const selectedPropertyType = useMemo(
    () => VASTU_PROPERTY_TYPES.find((pt) => pt.id === propertyType) || VASTU_PROPERTY_TYPES[0],
    [propertyType]
  );
  const propertyProfile = useMemo(() => getPropertyTypeProfile(propertyType), [propertyType]);
  const propertyTypeLabel = isTa ? selectedPropertyType.ta : selectedPropertyType.en;
  const buildingStatusLabel = buildingStatus === 'old'
    ? (isTa ? 'பழைய / உள்ள கட்டிடம்' : 'Old / Existing Building')
    : (isTa ? 'புதிய கட்டிடம்' : 'New Building');

  const audit = useMemo(
    () => evaluateVastuAudit(facingDir, placements, Number(ownerRasi)),
    [facingDir, placements, ownerRasi]
  );

  const dirObj = (id) => VASTU_DIRECTIONS.find((d) => d.id === id) || VASTU_DIRECTIONS[0];

  const handlePrint = () => {
    const safeName = String(clientName || 'Client').replace(/\s+/g, '_');
    printElementById('printable-vastu-shastram', `${safeName}_Vastu_Shastram_Audit_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'vastu',
    });
  };

  const handleWhatsAppShare = () => {
    const doshaList = audit.roomResults
      .filter((r) => r.status === 'dosha')
      .map((r) => `${isTa ? r.ta : r.en} (${r.placed})`)
      .join(', ');
    const msg = isTa
      ? `🏡 *ஆஸ்ட்ரோஜித் வாஸ்து சாஸ்திர ஆய்வு* 🏡\n\n` +
        `👤 *உரிமையாளர்:* ${clientName || 'வாடிக்கையாளர்'} (${getRasiName(ownerRasi, 'ta')})\n` +
        `🧭 *மனை திசை:* ${dirObj(facingDir).ta}\n` +
        `⭐ *வாஸ்து மதிப்பெண்:* ${audit.overallScore}% — ${audit.verdictTa}\n` +
        `⚠️ *திருத்தம் தேவை:* ${doshaList || 'முக்கிய தோஷங்கள் இல்லை'}\n` +
        `🎨 *அதிர்ஷ்ட வண்ணங்கள்:* ${audit.personalVastu?.colorTa || ''}\n\n` +
        `🌐 https://astrojit.co.in/`
      : `🏡 *Astrojit Vastu Shastram Audit* 🏡\n\n` +
        `👤 *Owner:* ${clientName || 'Client'} (${getRasiName(ownerRasi, lang)})\n` +
        `🧭 *House Facing:* ${dirObj(facingDir).en}\n` +
        `⭐ *Vastu Score:* ${audit.overallScore}% — ${audit.verdictEn}\n` +
        `⚠️ *Needs Correction:* ${doshaList || 'No major Vastu doshas'}\n` +
        `🎨 *Lucky Home Colors:* ${audit.personalVastu?.colorEn || ''}\n\n` +
        `🌐 https://astrojit.co.in/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-600 to-[#7A1A22] text-amber-50 flex items-center justify-center shadow-xs">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {TITLE_I18N[lang] || TITLE_I18N.en}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {isTa
                ? '9-பத வாஸ்து புருஷ மண்டலம், அறை வாரியான ஆய்வு, தோஷ நிவர்த்தி & 8 வாஸ்து நாட்கள்'
                : 'Vastu Purusha Mandala, 10-Room Audit, Personal Rasi Facing, Remedies & 8 Vastu Days'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.setItem('astrojit_manaiyadi_handoff', JSON.stringify({ lengthFt: buildLength, breadthFt: buildBreadth, clientName }));
                } catch { /* ignore */ }
                onNavigate('manaiyadi');
              }}
              className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isTa ? '20-பொருத்த மனையடி ஆய்வு →' : 'Check 20-Fold Mana Adi →'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleNewBlankPlan}
            className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            title={isTa ? 'அனைத்து தரவுகளையும் நீக்கி புதிதாகத் தொடங்கு' : 'Clear all fields completely and start a brand-new blank Vastu plan'}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>{isTa ? 'புதியது (அனைத்தும் அழி)' : 'New (Clear All)'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              commitHistorySnapshot();
              setBuildingStatus('new');
              setPropertyType('house');
              setFacingDir('E');
              setOwnerRasi(defaultRasi);
              setPlacements(DEFAULT_PLACEMENTS);
              setPlotNorth(40);
              setPlotSouth(40);
              setPlotEast(30);
              setPlotWest(30);
              setBuildLength(30);
              setBuildBreadth(22);
              setCustomSetbacks({ enabled: false, north: 5.2, south: 2.8, east: 6.5, west: 3.5 });
              setBhk(2);
              setNumBathrooms(2);
              setStairLocation('inside');
              setExtStairSide('S');
              setExtStairLength(10);
              setExtStairBreadth(3);
              setIncludePortico(true);
              setPorticoSide('E');
              setPorticoLength(10);
              setPorticoBreadth(6);
              setIncludeParking(true);
              setParkingSide('SE');
              setParkingLength(11);
              setParkingBreadth(6);
              setPlotShape('rectangular');
              setVeedhiShoola('none');
              setPlotSlope('SW_to_NE');
              setCompoundWall('SW_higher');
              setGatePada(4);
              setCompassDeg(0);
              setFloorHeight(10.5);
              setBalconies({ north: 0, south: 0, east: 0, west: 0 });
              setPlanRooms(buildDefaultRoomsForBhk(2, 2));
              setCadExtras({ openings: [] });
            }}
            className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-stone-900 hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isTa ? 'இயல்புநிலை' : 'Ideal Reset'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveProject}
            className="px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{projectToast || (isTa ? 'திட்டம் சேமி' : 'Save Project')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowProjectsDrawer((v) => !v)}
            className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{isTa ? `சேமித்தவை (${savedProjects.length})` : `Projects (${savedProjects.length})`}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{isTa ? 'வாட்ஸ்அப்' : 'WhatsApp'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-[#7A1A22] hover:from-amber-700 hover:to-[#5C1017] text-white text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'A4 வாஸ்து அறிக்கை PDF' : 'Print / Save Vastu A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Saved Client Vastu Projects Drawer (No-Print) */}
      {showProjectsDrawer && (
        <div className="no-print bg-white dark:bg-[#1E1815] border border-indigo-300 dark:border-indigo-800 rounded-2xl p-3.5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-indigo-900 dark:text-indigo-200 inline-flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4" />
              <span>{isTa ? 'சேமிக்கப்பட்ட வாடிக்கையாளர் வாஸ்து திட்டங்கள்' : 'Saved Client Vastu Projects'}</span>
            </h4>
            <button type="button" onClick={() => setShowProjectsDrawer(false)} className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer">×</button>
          </div>
          {savedProjects.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              {isTa ? 'இன்னும் எந்தத் திட்டமும் சேமிக்கப்படவில்லை. "திட்டம் சேமி" பொத்தானை அழுத்தி சேமிக்கவும்.' : 'No saved projects yet. Click "Save Project" above to store the current client floor plan, multi-floor layouts, and notes.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {savedProjects.map((p) => (
                <div key={p.id} className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-slate-800 dark:text-stone-100 truncate">{p.name}</div>
                    <div className="text-[9.5px] text-slate-500">{p.savedAt} • {p.data?.floors?.length || 1} {isTa ? 'தளம்' : 'floor(s)'}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" onClick={() => handleLoadProject(p)}
                      className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold cursor-pointer">
                      {isTa ? 'திற' : 'Load'}
                    </button>
                    <button type="button" onClick={() => handleDeleteProject(p.id)}
                      className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Interactive Controls (No-Print) */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 space-y-4 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'உரிமையாளர் / வாடிக்கையாளர் பெயர்' : 'Property Owner / Client Name'}
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder={isTa ? 'பெயரை உள்ளிடவும்...' : 'Enter owner name...'}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold text-slate-900 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'மனை / வீட்டின் திசை (Facing)' : 'Plot / House Facing Direction'}
            </label>
            <select
              value={facingDir}
              onChange={(e) => setFacingDir(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            >
              <option value="">{isTa ? '-- திசை தேர்ந்தெடு --' : '-- Select Facing --'}</option>
              {VASTU_DIRECTIONS.filter((d) => d.id !== 'C').map((d) => (
                <option key={d.id} value={d.id}>{isTa ? d.ta : d.en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'உரிமையாளர் சந்திர ராசி (ஜாதக வாஸ்து)' : 'Owner Moon Rasi (Personal Vastu)'}
            </label>
            <select
              value={ownerRasi}
              onChange={(e) => setOwnerRasi(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            >
              <option value="">{isTa ? '-- ராசி தேர்ந்தெடு --' : '-- Select Rasi --'}</option>
              {RASHIS.map((r, idx) => (
                <option key={idx} value={idx}>{isTa ? r.ta : r.en}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Building Status (New / Old) & Construction / Property Type */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-stone-200/80 dark:border-stone-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'கட்டிட நிலை (புதிய / பழைய கட்டிடம்)' : 'Building Status (New / Old Building)'}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => { commitHistorySnapshot(); setBuildingStatus('new'); }}
                className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  buildingStatus === 'new'
                    ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                    : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 text-slate-700 dark:text-stone-300'
                }`}
              >
                {isTa ? 'புதிய கட்டிடம்' : 'New Building'}
              </button>
              <button
                type="button"
                onClick={() => { commitHistorySnapshot(); setBuildingStatus('old'); }}
                className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  buildingStatus === 'old'
                    ? 'bg-amber-600 border-amber-600 text-white shadow-xs'
                    : 'bg-white dark:bg-stone-900 border-stone-300 dark:border-stone-700 text-slate-700 dark:text-stone-300'
                }`}
              >
                {isTa ? 'பழைய கட்டிடம்' : 'Old / Existing'}
              </button>
            </div>
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'கட்டிட / சொத்து வகை (வீடு, கோவில், பூங்கா, மால், விலங்கியல் பூங்கா, ரிசார்ட்...)' : 'Construction / Property Template (House, Temple, Park, Mall, Zoo, Stadium, Resort, Factory...)'}
            </label>
            <select
              value={propertyType}
              onChange={(e) => handlePropertyTypeChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            >
              <option value="">{isTa ? '-- சொத்து வகை தேர்ந்தெடு --' : '-- Select Property Type / Template --'}</option>
              {[
                { key: 'Residential', ta: 'குடியிருப்பு (Residential)' },
                { key: 'Sacred & Spiritual', ta: 'ஆலயம் & ஆன்மீகம் (Sacred & Spiritual)' },
                { key: 'Parks, Recreation & Public', ta: 'பூங்கா, விலங்கியல் & பொழுதுபோக்கு (Parks & Public)' },
                { key: 'Commercial', ta: 'வணிகம் & மால் (Commercial)' },
                { key: 'Institutional', ta: 'கல்வி, மருத்துவம் & அரங்கம் (Institutional)' },
                { key: 'Industrial', ta: 'தொழில்துறை & பண்ணை (Industrial)' },
              ].map((grp) => (
                <optgroup key={grp.key} label={isTa ? grp.ta : grp.key}>
                  {VASTU_PROPERTY_TYPES.filter((pt) => pt.group === grp.key).map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {isTa ? pt.ta : pt.en}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-1 mt-1.5">
              <span className="text-[10px] font-bold text-slate-400 mr-0.5">{isTa ? 'விரைவு:' : 'Quick:'}</span>
              {[
                { id: 'house', en: 'House', ta: 'வீடு' },
                { id: 'temple', en: 'Temple', ta: 'கோவில்' },
                { id: 'park', en: 'Park', ta: 'பூங்கா' },
                { id: 'mall', en: 'Mall', ta: 'மால்' },
                { id: 'zoo', en: 'Zoo', ta: 'Zoo' },
                { id: 'theme_park', en: 'Theme Park', ta: 'தீம் பார்க்' },
                { id: 'stadium', en: 'Stadium', ta: 'அரங்கம்' },
                { id: 'resort', en: 'Resort', ta: 'ரிசார்ட்' },
                { id: 'hospital', en: 'Hospital', ta: 'மருத்துவமனை' },
                { id: 'college', en: 'College', ta: 'கல்லூரி' },
                { id: 'mandapam', en: 'Mandapam', ta: 'மண்டபம்' },
                { id: 'factory', en: 'Factory', ta: 'தொழிற்சாலை' },
              ].map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => handlePropertyTypeChange(q.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${
                    propertyType === q.id
                      ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                      : 'bg-amber-50/70 dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-amber-200/80 dark:border-stone-700 hover:bg-amber-100'
                  }`}
                >
                  {isTa ? q.ta : q.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Site/Plot Dimensions, Construction Dimensions & Room Sizes */}
        <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 space-y-3">
          <div className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300">
            {isTa ? propertyProfile.sectionHeadingTa : propertyProfile.sectionHeadingEn}
          </div>

          {/* 4-Side Plot Dimensions (North, South, East, West) + Built-Up Dimensions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'வடக்கு (N) அடி' : 'North Side (ft)'}
              </label>
              <input
                type="number" min="10" max="2000" placeholder="ft" value={plotNorth}
                onChange={(e) => setPlotNorth(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'தெற்கு (S) அடி' : 'South Side (ft)'}
              </label>
              <input
                type="number" min="10" max="2000" placeholder="ft" value={plotSouth}
                onChange={(e) => setPlotSouth(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'கிழக்கு (E) அடி' : 'East Side (ft)'}
              </label>
              <input
                type="number" min="10" max="2000" placeholder="ft" value={plotEast}
                onChange={(e) => setPlotEast(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'மேற்கு (W) அடி' : 'West Side (ft)'}
              </label>
              <input
                type="number" min="10" max="2000" placeholder="ft" value={plotWest}
                onChange={(e) => setPlotWest(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'கட்டிட நீளம்' : 'Build Length'}
              </label>
              <input
                type="number" min="10" max="1950" placeholder="ft" value={buildLength}
                onChange={(e) => setBuildLength(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'கட்டிட அகலம்' : 'Build Breadth'}
              </label>
              <input
                type="number" min="10" max="1950" placeholder="ft" value={buildBreadth}
                onChange={(e) => setBuildBreadth(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1 truncate">
                {isTa ? propertyProfile.unitLabelTa : propertyProfile.unitLabelEn}
              </label>
              <select
                value={bhk}
                onChange={(e) => handleBhkChange(e.target.value === '' ? '' : Number(e.target.value), numBathrooms)}
                className="w-full px-2 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              >
                <option value="">--</option>
                {propertyProfile.unitOptions.map((opt) => (
                  <option key={opt.v} value={opt.v}>{isTa ? opt.ta : opt.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1 truncate">
                {isTa ? propertyProfile.bathLabelTa : propertyProfile.bathLabelEn}
              </label>
              <select
                value={numBathrooms}
                onChange={(e) => handleBhkChange(bhk, e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              >
                <option value="">--</option>
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4+</option>
              </select>
            </div>
          </div>

          {/* 4-Side Setback Area (Remaining Open Space on Each Side — Editable by User) */}
          <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[10.5px] font-black uppercase text-emerald-900 dark:text-emerald-200">
                {isTa
                  ? `நான்கு பக்க திறந்த இடம் / செட்பேக் (மீதமுள்ள பரப்பு: ${floorPlan.setbacks.openArea} ச.அடி)`
                  : `4-Side Setback Area — Remaining Open Space on Each Side (${floorPlan.setbacks.openArea} sq.ft open)`}
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${floorPlan.setbacks.vastuGood ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                  {floorPlan.setbacks.vastuGood
                    ? (isTa ? 'வடக்கு/கிழக்கு அதிகம் ✓' : 'N & E More Open ✓')
                    : (isTa ? 'வடக்கு/கிழக்கு அதிக இடம் விடவும்' : 'Keep N & E More Open')}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomSetbacks((prev) => ({
                    ...prev,
                    enabled: !prev.enabled,
                    north: floorPlan.setbacks.north,
                    south: floorPlan.setbacks.south,
                    east: floorPlan.setbacks.east,
                    west: floorPlan.setbacks.west,
                  }))}
                  className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                    customSetbacks.enabled
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white dark:bg-stone-900 border-emerald-300 text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {customSetbacks.enabled ? (isTa ? 'தானியங்கி (Auto)' : 'Switch to Auto') : (isTa ? 'கைமுறை திருத்து' : 'Edit Manually')}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { key: 'north', en: 'North Setback (ft)', ta: 'வடக்கு செட்பேக் (அடி)' },
                { key: 'south', en: 'South Setback (ft)', ta: 'தெற்கு செட்பேக் (அடி)' },
                { key: 'east',  en: 'East Setback (ft)',  ta: 'கிழக்கு செட்பேக் (அடி)' },
                { key: 'west',  en: 'West Setback (ft)',  ta: 'மேற்கு செட்பேக் (அடி)' },
              ].map((sb) => (
                <div key={sb.key}>
                  <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-300 mb-0.5">
                    {isTa ? sb.ta : sb.en}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    placeholder="ft"
                    value={customSetbacks.enabled ? customSetbacks[sb.key] : (hasValidDimensions ? floorPlan.setbacks[sb.key] : '')}
                    onChange={(e) => {
                      const v = e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0);
                      setCustomSetbacks((prev) => ({
                        enabled: true,
                        north: prev.enabled ? prev.north : (hasValidDimensions ? floorPlan.setbacks.north : ''),
                        south: prev.enabled ? prev.south : (hasValidDimensions ? floorPlan.setbacks.south : ''),
                        east: prev.enabled ? prev.east : (hasValidDimensions ? floorPlan.setbacks.east : ''),
                        west: prev.enabled ? prev.west : (hasValidDimensions ? floorPlan.setbacks.west : ''),
                        [sb.key]: v,
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-stone-950 text-xs font-black text-slate-900 dark:text-stone-100"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Wall Thickness (Outer 4-Side + Inner Default), Building Wall Height & Compound Wall (Thickness, Height & All 4 Sides Length) */}
          {(() => {
            const cwSummary = computeCompoundWallSummary(plotNorth, plotSouth, plotEast, plotWest, wallSpecs);
            const designDims = computeOuterWallDesignDims(safeBuildL, safeBuildB, wallSpecs);
            const sharedCount = Object.keys(wallSpecs?.sharedWalls || {}).length;
            return (
              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10.5px] font-black uppercase text-amber-950 dark:text-amber-200">
                    {isTa
                      ? 'சுவர் தடிமன் (வெளி & உள்), கட்டிட உயரம் & சுற்றுச்சுவர் விவரங்கள்'
                      : 'Outer & Inner Wall Thickness, Building Wall Height & Compound Wall Specs'}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white">
                      {isTa
                        ? `வெளிச் சுவருடன்: ${designDims.labelOuterW} × ${designDims.labelOuterH} (${designDims.totalOuterAreaSqFt} ச.அடி)`
                        : `Incl. Outer Walls: ${designDims.labelOuterW} × ${designDims.labelOuterH} (${designDims.totalOuterAreaSqFt} sq.ft)`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-stone-900 border border-amber-300 text-amber-900 dark:text-amber-200">
                      {isTa ? `சுற்றுச்சுவர் நீளம்: ${cwSummary.totalPerimeterFt} அடி` : `Compound Run: ${cwSummary.totalPerimeterFt} Rft (${cwSummary.areaSqFt} sq.ft)`}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-white ${cwSummary.swHigherGood ? 'bg-emerald-600' : 'bg-amber-600'}`}>
                      {cwSummary.swHigherGood
                        ? (isTa ? 'தென்மேற்கு உயரம் சரி ✓' : 'S/W Higher Vastu ✓')
                        : (isTa ? 'தெற்கு/மேற்கு உயரமாக வைக்கவும்' : 'Keep S & W Taller')}
                    </span>
                    {sharedCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                        {sharedCount} {isTa ? 'இணைந்த சுவர்' : 'Shared Wall(s)'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Row 1: Outer Wall Thickness + Inner Partition Default + Building Wall Height */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {/* Outer Wall Thickness */}
                  <div className="p-2 rounded-lg bg-white/90 dark:bg-stone-950/70 border border-amber-200/80 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold text-slate-700 dark:text-stone-200">
                        {isTa ? 'வெளிச் சுவர் தடிமன் (Outer)' : 'Outer Wall Thickness'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWallSpecs((p) => ({
                          ...p,
                          outerUniform: !p.outerUniform,
                          outerNorthIn: p.outerNorthIn || p.outerIn || 9,
                          outerSouthIn: p.outerSouthIn || p.outerIn || 9,
                          outerEastIn: p.outerEastIn || p.outerIn || 9,
                          outerWestIn: p.outerWestIn || p.outerIn || 9,
                        }))}
                        className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 cursor-pointer"
                      >
                        {wallSpecs.outerUniform ? (isTa ? '4 பக்கம் தனி' : 'Per-Side N/S/E/W') : (isTa ? 'அனைத்தும் சமம்' : 'Uniform')}
                      </button>
                    </div>
                    {wallSpecs.outerUniform ? (
                      <select
                        value={wallSpecs.outerIn}
                        onChange={(e) => {
                          const v = e.target.value === '' ? '' : Number(e.target.value);
                          setWallSpecs((p) => ({ ...p, outerIn: v, outerNorthIn: v, outerSouthIn: v, outerEastIn: v, outerWestIn: v }));
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                      >
                        <option value={9}>9&quot; (230 mm — Standard Outer)</option>
                        <option value={6}>6&quot; (150 mm — AAC / Block)</option>
                        <option value={4.5}>4.5&quot; (115 mm — Single Brick)</option>
                        <option value={11.5}>11.5&quot; (290 mm — Heavy)</option>
                        <option value={13.5}>13.5&quot; (340 mm — Load Bearing)</option>
                      </select>
                    ) : (
                      <div className="grid grid-cols-4 gap-1">
                        {[
                          { key: 'outerNorthIn', lbl: 'N"' },
                          { key: 'outerSouthIn', lbl: 'S"' },
                          { key: 'outerEastIn',  lbl: 'E"' },
                          { key: 'outerWestIn',  lbl: 'W"' },
                        ].map((s) => (
                          <div key={s.key}>
                            <label className="block text-[9px] font-bold text-slate-500 text-center">{s.lbl}</label>
                            <select
                              value={wallSpecs[s.key]}
                              onChange={(e) => setWallSpecs((p) => ({ ...p, [s.key]: Number(e.target.value) }))}
                              className="w-full px-1 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[10px] font-bold"
                            >
                              <option value={9}>9&quot;</option>
                              <option value={6}>6&quot;</option>
                              <option value={4.5}>4.5&quot;</option>
                              <option value={11.5}>11.5&quot;</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inner Room Default Wall + Building Wall Height */}
                  <div className="p-2 rounded-lg bg-white/90 dark:bg-stone-950/70 border border-amber-200/80 dark:border-stone-800 grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-700 dark:text-stone-200 mb-1">
                        {isTa ? 'உள் அறை சுவர் (Inner)' : 'Inner Room Wall'}
                      </label>
                      <select
                        value={wallSpecs.defaultInnerIn}
                        onChange={(e) => setWallSpecs((p) => ({ ...p, defaultInnerIn: Number(e.target.value) }))}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold"
                      >
                        <option value={4.5}>4.5&quot; (115 mm)</option>
                        <option value={6}>6&quot; (150 mm)</option>
                        <option value={9}>9&quot; (230 mm)</option>
                      </select>
                      <div className="text-[9px] text-slate-500 mt-0.5">
                        {isTa ? 'தனி அறை 4 பக்க சுவரை 2D-ல் மாற்றலாம்' : 'Edit 4 sides per room in 2D'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-extrabold text-slate-700 dark:text-stone-200 mb-1">
                        {isTa ? 'கட்டிட சுவர் உயரம் (அடி)' : 'Building Wall Height (ft)'}
                      </label>
                      <input
                        type="number"
                        min="7"
                        max="24"
                        step="0.5"
                        value={floorHeight}
                        onChange={(e) => {
                          const v = e.target.value === '' ? '' : Math.max(7, Number(e.target.value) || 10);
                          setFloorHeight(v);
                          setWallSpecs((p) => ({ ...p, wallHeightFt: v }));
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black"
                      />
                      <div className="text-[9px] text-slate-500 mt-0.5">
                        {isTa ? '3D உயரத்துடன் நேரடி இணைப்பு' : 'Syncs directly to 3D walls'}
                      </div>
                    </div>
                  </div>

                  {/* Compound Wall Thickness + Gate Width */}
                  <div className="p-2 rounded-lg bg-white/90 dark:bg-stone-950/70 border border-amber-200/80 dark:border-stone-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold text-slate-700 dark:text-stone-200">
                        {isTa ? 'சுற்றுச்சுவர் தடிமன் & உயரம்' : 'Compound Wall (Thick & Ht)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setWallSpecs((p) => ({ ...p, compoundUniformHeight: !p.compoundUniformHeight }))}
                        className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 cursor-pointer"
                      >
                        {wallSpecs.compoundUniformHeight ? (isTa ? '4 பக்கம் தனி உயரம்' : 'Per-Side Ht') : (isTa ? 'சம உயரம்' : 'Uniform Ht')}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500">{isTa ? 'தடிமன்' : 'Thickness'}</label>
                        <select
                          value={wallSpecs.compoundThicknessIn}
                          onChange={(e) => setWallSpecs((p) => ({ ...p, compoundThicknessIn: Number(e.target.value) }))}
                          className="w-full px-1.5 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold"
                        >
                          <option value={9}>9&quot; (230 mm)</option>
                          <option value={6}>6&quot; (150 mm)</option>
                          <option value={4.5}>4.5&quot; (115 mm)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-500">{isTa ? 'கேட் அகலம் (அடி)' : 'Gate Opening (ft)'}</label>
                        <input
                          type="number"
                          min="0"
                          max="40"
                          step="1"
                          value={wallSpecs.compoundGateWidthFt}
                          onChange={(e) => setWallSpecs((p) => ({ ...p, compoundGateWidthFt: e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0) }))}
                          className="w-full px-1.5 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-amber-100 dark:border-stone-800">
                      <span className="text-[9px] font-bold text-amber-900 dark:text-amber-300">
                        {cwSummary.gateCount > 0
                          ? `${cwSummary.gateCount} ${isTa ? 'கேட்' : 'Gate(s)'} • 💡${cwSummary.totalGateLights} (${cwSummary.totalGateLightWatts}W)`
                          : (isTa ? 'சுற்றுச்சுவர் கேட் & விளக்கு' : 'Compound Gate & Pillar Lights')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const newGate = createCompoundGate(facing || 'E', plotNorth, plotSouth, plotEast, plotWest, {
                            widthFt: Math.max(4, Number(wallSpecs.compoundGateWidthFt) || 12),
                            label: (wallSpecs.compoundGates?.length || 0) === 0 ? 'Main Gate' : `Gate ${(wallSpecs.compoundGates?.length || 0) + 1}`,
                          });
                          setWallSpecs((p) => {
                            const base = normalizeWallSpecs(p);
                            const nextGates = [...(base.compoundGates || []), newGate];
                            return {
                              ...base,
                              compoundGates: nextGates,
                              compoundGateWidthFt: nextGates.reduce((sum, g) => sum + (Number(g.widthFt) || 0), 0),
                            };
                          });
                        }}
                        className="text-[9px] font-black px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
                      >
                        {isTa ? '+ கேட் + விளக்கு' : '+ Add Gate & Lights'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row 2: Compound Wall All 4 Sides Length & Height */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { hKey: 'compoundNorthH', len: cwSummary.northLen, en: 'North Compound', ta: 'வடக்கு சுற்றுச்சுவர்' },
                    { hKey: 'compoundSouthH', len: cwSummary.southLen, en: 'South Compound', ta: 'தெற்கு சுற்றுச்சுவர்' },
                    { hKey: 'compoundEastH',  len: cwSummary.eastLen,  en: 'East Compound',  ta: 'கிழக்கு சுற்றுச்சுவர்' },
                    { hKey: 'compoundWestH',  len: cwSummary.westLen,  en: 'West Compound',  ta: 'மேற்கு சுற்றுச்சுவர்' },
                  ].map((cw) => (
                    <div key={cw.hKey} className="p-2 rounded-lg bg-white/80 dark:bg-stone-950/60 border border-amber-200/70 dark:border-stone-800">
                      <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-600 dark:text-stone-300 mb-1">
                        <span>{isTa ? cw.ta : cw.en}</span>
                        <span className="text-amber-800 dark:text-amber-300 font-black">{cw.len}&apos; L</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-slate-500 font-bold">{isTa ? 'உயரம்:' : 'Ht (ft):'}</span>
                        <input
                          type="number"
                          min="2"
                          max="15"
                          step="0.5"
                          value={wallSpecs.compoundUniformHeight ? wallSpecs.compoundHeightFt : wallSpecs[cw.hKey]}
                          onChange={(e) => {
                            const v = e.target.value === '' ? '' : Math.max(2, Number(e.target.value) || 5);
                            if (wallSpecs.compoundUniformHeight) {
                              setWallSpecs((p) => ({ ...p, compoundHeightFt: v, compoundNorthH: v, compoundSouthH: v, compoundEastH: v, compoundWestH: v }));
                            } else {
                              setWallSpecs((p) => ({ ...p, [cw.hKey]: v }));
                            }
                          }}
                          className="w-full px-1.5 py-1 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Staircase Inside/Outside + Portico (Editable Side) + Parking (Editable Zone) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
            {/* Staircase Control */}
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold text-slate-700 dark:text-stone-200">
                  {isTa ? 'மாடிப் படிக்கட்டு' : 'Staircase (Vastu Clockwise)'}
                </span>
                <div className="inline-flex rounded-lg border border-stone-300 dark:border-stone-700 overflow-hidden text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => { commitHistorySnapshot(); setStairLocation('inside'); }}
                    className={`px-2 py-1 cursor-pointer ${stairLocation === 'inside' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-stone-950 text-slate-600 dark:text-stone-300'}`}
                  >
                    {isTa ? 'உள்ளே' : 'Inside'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { commitHistorySnapshot(); setStairLocation('outside'); }}
                    className={`px-2 py-1 cursor-pointer ${stairLocation === 'outside' ? 'bg-amber-600 text-white' : 'bg-white dark:bg-stone-950 text-slate-600 dark:text-stone-300'}`}
                  >
                    {isTa ? 'வெளியே' : 'Outside'}
                  </button>
                </div>
              </div>
              {stairLocation === 'outside' && (
                <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-stone-200 dark:border-stone-800">
                  <select
                    value={extStairSide}
                    onChange={(e) => {
                      commitHistorySnapshot();
                      setExtStairSide(e.target.value);
                      setCadExtras((prev) => {
                        const sb = { ...(prev?.siteBoxes || {}) };
                        delete sb.extStair;
                        return { ...(prev || {}), siteBoxes: sb };
                      });
                    }}
                    className="px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10.5px] font-bold"
                  >
                    <option value="S">{isTa ? 'தெற்கு (South — உத்தமம்)' : 'South (Vastu Best ✓)'}</option>
                    <option value="W">{isTa ? 'மேற்கு (West — உத்தமம்)' : 'West (Vastu Best ✓)'}</option>
                    <option value="SW">{isTa ? 'தென்மேற்கு (SW — சுபம்)' : 'South-West (Good ✓)'}</option>
                    <option value="NW">{isTa ? 'வடமேற்கு (NW — மிதமானது)' : 'North-West (Acceptable)'}</option>
                    <option value="N">{isTa ? 'வடக்கு (North)' : 'North'}</option>
                    <option value="NE">{isTa ? 'வடகிழக்கு (NE)' : 'North-East'}</option>
                    <option value="E">{isTa ? 'கிழக்கு (East)' : 'East'}</option>
                    <option value="SE">{isTa ? 'தென்கிழக்கு (SE)' : 'South-East'}</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <input type="number" min="4" max="24" value={extStairLength} onChange={(e) => setExtStairLength(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-stone-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                    <span className="text-[10px] text-slate-400">×</span>
                    <input type="number" min="3" max="12" value={extStairBreadth} onChange={(e) => setExtStairBreadth(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-stone-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                  </div>
                </div>
              )}
            </div>

            {/* Portico Control (Editable Side + Size) */}
            <div className="p-2.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer">
                  <input type="checkbox" checked={includePortico} onChange={(e) => { const checked = e.target.checked; commitHistorySnapshot(); setIncludePortico(checked); setCadExtras((prev) => ({ ...(prev || {}), utilitiesHidden: { ...(prev?.utilitiesHidden || {}), portico: !checked } })); }} className="accent-amber-600" />
                  <span>{isTa ? 'போர்டிகோ (Portico)' : 'Portico (Verandah)'}</span>
                </label>
                {includePortico && (
                  <div className="flex items-center gap-1">
                    <input type="number" min="4" max="30" value={porticoLength} onChange={(e) => setPorticoLength(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-amber-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                    <span className="text-[10px] text-slate-400">×</span>
                    <input type="number" min="3" max="20" value={porticoBreadth} onChange={(e) => setPorticoBreadth(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-amber-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                  </div>
                )}
              </div>
              {includePortico && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-200/70 dark:border-amber-800/40">
                  <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">{isTa ? 'போர்டிகோ திசை:' : 'Portico Side:'}</span>
                  <select
                    value={porticoSide}
                    onChange={(e) => {
                      commitHistorySnapshot();
                      setPorticoSide(e.target.value);
                      setCadExtras((prev) => {
                        const sb = { ...(prev?.siteBoxes || {}) };
                        delete sb.portico;
                        return { ...(prev || {}), siteBoxes: sb };
                      });
                    }}
                    className="px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-stone-950 text-[10.5px] font-bold"
                  >
                    <option value="E">{isTa ? 'கிழக்கு (East — உத்தமம்)' : 'East (Vastu Best ✓)'}</option>
                    <option value="N">{isTa ? 'வடக்கு (North — உத்தமம்)' : 'North (Vastu Best ✓)'}</option>
                    <option value="NE">{isTa ? 'வடகிழக்கு (NE — சுபம்)' : 'North-East (Good ✓)'}</option>
                    <option value="NW">{isTa ? 'வடமேற்கு (NW)' : 'North-West'}</option>
                    <option value="SE">{isTa ? 'தென்கிழக்கு (SE)' : 'South-East'}</option>
                    <option value="SW">{isTa ? 'தென்மேற்கு (SW)' : 'South-West'}</option>
                    <option value="W">{isTa ? 'மேற்கு (West)' : 'West'}</option>
                    <option value="S">{isTa ? 'தெற்கு (South)' : 'South'}</option>
                  </select>
                </div>
              )}
            </div>

            {/* Parking Control (Editable Zone + Size) */}
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900/60 border border-slate-200/80 dark:border-stone-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-slate-800 dark:text-stone-200 cursor-pointer">
                  <input type="checkbox" checked={includeParking} onChange={(e) => { const checked = e.target.checked; commitHistorySnapshot(); setIncludeParking(checked); setCadExtras((prev) => ({ ...(prev || {}), utilitiesHidden: { ...(prev?.utilitiesHidden || {}), parking: !checked } })); }} className="accent-slate-700" />
                  <span>{isTa ? 'பார்க்கிங் (Parking)' : 'Car / Bike Parking'}</span>
                </label>
                {includeParking && (
                  <div className="flex items-center gap-1">
                    <input type="number" min="6" max="40" value={parkingLength} onChange={(e) => setParkingLength(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-stone-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                    <span className="text-[10px] text-slate-400">×</span>
                    <input type="number" min="5" max="30" value={parkingBreadth} onChange={(e) => setParkingBreadth(Number(e.target.value))} className="w-10 px-1 py-0.5 rounded border border-stone-300 bg-white dark:bg-stone-950 text-[10.5px] font-black text-center" />
                  </div>
                )}
              </div>
              {includeParking && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-200 dark:border-stone-800">
                  <span className="text-[10px] font-bold text-slate-600 dark:text-stone-300">{isTa ? 'பார்க்கிங் பகுதி:' : 'Parking Zone:'}</span>
                  <select
                    value={parkingSide}
                    onChange={(e) => {
                      commitHistorySnapshot();
                      setParkingSide(e.target.value);
                      setCadExtras((prev) => {
                        const sb = { ...(prev?.siteBoxes || {}) };
                        delete sb.parking;
                        return { ...(prev || {}), siteBoxes: sb };
                      });
                    }}
                    className="px-2 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[10.5px] font-bold"
                  >
                    <option value="SE">{isTa ? 'தென்கிழக்கு (SE — உத்தமம்)' : 'South-East (Vastu Best ✓)'}</option>
                    <option value="NW">{isTa ? 'வடமேற்கு (NW — உத்தமம்)' : 'North-West (Vastu Best ✓)'}</option>
                    <option value="NE">{isTa ? 'வடகிழக்கு (NE — திறந்த)' : 'North-East (Open Yard)'}</option>
                    <option value="E">{isTa ? 'கிழக்கு (East)' : 'East Setback'}</option>
                    <option value="N">{isTa ? 'வடக்கு (North)' : 'North Setback'}</option>
                    <option value="W">{isTa ? 'மேற்கு (West)' : 'West Setback'}</option>
                    <option value="S">{isTa ? 'தெற்கு (South)' : 'South Setback'}</option>
                    <option value="SW">{isTa ? 'தென்மேற்கு (SW)' : 'South-West'}</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Individual Room Dimensions Grid (with Inline Rename, + Add Room / + Add Bath & Delete) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="text-[10.5px] font-bold text-slate-600 dark:text-stone-400">
                {isTa ? 'ஒவ்வொரு அறையின் பெயர் & அளவு (நீளம் × அகலம் அடியில்) — வரைபடம் உடனுக்குடன் மாறும்:' : 'Individual Rooms (Editable Name & Length × Breadth in ft) — updates blueprint live:'}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddCustomRoom('room')}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer shadow-xs"
                >
                  + {isTa ? 'புதிய அறை' : 'Add Room'}
                </button>
                <button
                  type="button"
                  onClick={() => handleAddCustomRoom('bath')}
                  className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-bold cursor-pointer shadow-xs"
                >
                  + {isTa ? 'குளியலறை' : 'Add Bath'}
                </button>
              </div>
            </div>
            {planRooms.length === 0 ? (
              <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-dashed border-stone-300 dark:border-stone-700 text-center text-[11px] text-slate-500">
                {isTa
                  ? 'அறைகள் எதுவும் இல்லை — மேலே BHK / சொத்து வகையைத் தேர்ந்தெடுக்கவும் அல்லது "+ புதிய அறை" கிளிக் செய்யவும்.'
                  : 'No rooms yet — select Bedrooms (BHK) / Property Type above or click "+ Add Room" to add rooms manually.'}
              </div>
            ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {planRooms.map((rm) => {
                const liveBox = floorPlan.layoutBoxes?.find((b) => b.id === rm.id);
                const dispLen = liveBox?.length ?? rm.length;
                const dispBr = liveBox?.breadth ?? rm.breadth;
                const dispArea = liveBox?.area ?? Math.round((Number(dispLen) || 0) * (Number(dispBr) || 0));
                const isPolyShape = Array.isArray(rm.poly) && rm.poly.length > 4;
                return (
                <div key={rm.id} className="p-2 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-1.5">
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={isTa ? rm.ta : rm.en}
                      onChange={(e) => updateRoomName(rm.id, e.target.value)}
                      className="w-full bg-transparent text-[10.5px] font-bold text-slate-800 dark:text-stone-200 border-b border-transparent focus:border-amber-500 focus:outline-none truncate"
                      title={isTa ? 'அறை பெயரை மாற்ற கிளிக் செய்க' : 'Click to rename room'}
                    />
                    <div className="text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                      {liveBox?.zone || rm.zone} • {dispArea} sq.ft{isPolyShape ? (isTa ? ' • பல்கோண வடிவம்' : ' • Custom Shape') : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="number"
                      min="2"
                      max="60"
                      step="0.5"
                      value={dispLen}
                      onChange={(e) => updateRoomDim(rm.id, 'length', e.target.value)}
                      className="w-11 px-1 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[11px] font-black text-center text-slate-900 dark:text-stone-100"
                      title="Actual Drawn Width (ft)"
                    />
                    <span className="text-[10px] font-bold text-slate-400">×</span>
                    <input
                      type="number"
                      min="2"
                      max="60"
                      step="0.5"
                      value={dispBr}
                      onChange={(e) => updateRoomDim(rm.id, 'breadth', e.target.value)}
                      className="w-11 px-1 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[11px] font-black text-center text-slate-900 dark:text-stone-100"
                      title="Actual Drawn Depth (ft)"
                    />
                    {planRooms.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(rm.id)}
                        className="w-5 h-5 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 text-[11px] font-black flex items-center justify-center cursor-pointer"
                        title={isTa ? 'அறையை நீக்கு' : 'Delete room'}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
            )}
          </div>
        </div>

        {/* Room Placement Dropdowns */}
        <div>
          <div className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300 mb-2">
            {isTa ? 'உங்கள் வீட்டின் அறை அமைப்புகளைத் தேர்ந்தெடுக்கவும் (10 பிரிவுகள்)' : 'Select Actual Room Placements in the Property (10 Zones)'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {VASTU_ROOMS.map((room) => {
              const customLbl = propertyProfile.zoneLabels?.[room.id];
              const roomTitle = customLbl ? (isTa ? customLbl.ta : customLbl.en) : (isTa ? room.ta : room.en);
              return (
              <div key={room.id} className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800">
                <label className="block text-[10.5px] font-bold text-slate-700 dark:text-stone-200 mb-1 truncate" title={roomTitle}>
                  {roomTitle}
                </label>
                <select
                  value={placements[room.id] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    commitHistorySnapshot();
                    setPlacements((prev) => ({ ...prev, [room.id]: val }));
                    // Sync utility marker position on blueprint when changed via dropdown
                    const utilKeyMap = { borewell: 'borewell', toilet: 'septic', overhead_tank: 'oht' };
                    const uKey = utilKeyMap[room.id];
                    if (uKey) {
                      setCadExtras((prev) => {
                        if (!prev?.utilitiesPos?.[uKey]) return prev;
                        const nextPos = { ...prev.utilitiesPos };
                        delete nextPos[uKey];
                        return { ...prev, utilitiesPos: nextPos };
                      });
                    }
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[11px] font-bold text-slate-900 dark:text-stone-100"
                >
                  <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                  {VASTU_DIRECTIONS.map((d) => (
                    <option key={d.id} value={d.id}>{isTa ? d.ta : d.en}</option>
                  ))}
                </select>
              </div>
              );
            })}
          </div>
        </div>
        {/* Site & Plot-Level Vastu Audit Controls (Plot Shape, Veedhi Shoola, Compass Degree, Slope, Compound Wall, 32-Pada Gate) */}
        <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>{isTa ? 'மனை வடிவம், வீதிக்குத்து, திசைகாட்டி (0°–360°), சரிவு & 32-பத வாசல் ஆய்வு' : 'Site & Plot Vastu: Plot Shape, Veedhi Shoola, Compass Degree, Slope & 32-Pada Main Gate'}</span>
            </div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${siteAudit.siteScore >= 80 ? 'bg-emerald-100 text-emerald-800' : siteAudit.siteScore >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
              {isTa ? `மனை மதிப்பெண்: ${siteAudit.siteScore}%` : `Site Vastu Score: ${siteAudit.siteScore}%`}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'மனை வடிவம் (Plot Shape / Cuts / Extensions)' : 'Plot Shape (Gomukhi / Shermukhi / Cuts / Extensions)'}
              </label>
              <select value={plotShape} onChange={(e) => setPlotShape(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold text-slate-900 dark:text-stone-100">
                <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                {PLOT_SHAPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{isTa ? opt.ta : opt.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'வீதிக்குத்து (Veedhi Shoola / Road Thrust)' : 'Veedhi Shoola (T-Junction / Road Thrust)'}
              </label>
              <select value={veedhiShoola} onChange={(e) => setVeedhiShoola(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold text-slate-900 dark:text-stone-100">
                <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                {VEEDHI_SHOOLA_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{isTa ? opt.ta : opt.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? `திசைகாட்டி கோணம் (Compass Degree: ${compassDeg === '' ? '—' : `${compassDeg}°`})` : `Compass Degree (0°–360° True North: ${compassDeg === '' ? '—' : `${compassDeg}°`})`}
              </label>
              <div className="flex items-center gap-2">
                <input type="range" min="0" max="359" value={compassDeg === '' ? 0 : compassDeg} onChange={(e) => setCompassDeg(Number(e.target.value))} className="flex-1 accent-amber-600" />
                <input type="number" min="0" max="359" placeholder="°" value={compassDeg} onChange={(e) => setCompassDeg(e.target.value === '' ? '' : Math.max(0, Math.min(359, Number(e.target.value) || 0)))}
                  className="w-14 px-1.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-[11px] font-black text-center" />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'மனை சரிவு (Plot Slope / Drainage)' : 'Plot Slope & Rainwater Drainage'}
              </label>
              <select value={plotSlope} onChange={(e) => setPlotSlope(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold text-slate-900 dark:text-stone-100">
                <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                {PLOT_SLOPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{isTa ? opt.ta : opt.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? 'சுற்றுச்சுவர் உயரம் / கனம் (Compound Wall)' : 'Compound Wall Height & Thickness'}
              </label>
              <select value={compoundWall} onChange={(e) => setCompoundWall(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold text-slate-900 dark:text-stone-100">
                <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                {COMPOUND_WALL_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>{isTa ? opt.ta : opt.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                {isTa ? '32-பத பிரதான நுழைவு கேட் (Main Gate Pada)' : '32-Pada Main Entrance Gate Position'}
              </label>
              <select value={gatePada} onChange={(e) => setGatePada(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-[11px] font-bold text-slate-900 dark:text-stone-100">
                <option value="">{isTa ? '-- தேர்ந்தெடு --' : '-- Select --'}</option>
                {gatePadaOptions.map((gp) => (
                  <option key={gp.code} value={gp.pada}>
                    {`${gp.code} — ${isTa ? gp.ta : gp.name} (${gp.status === 'best' ? '✓ Best' : gp.status === 'good' ? 'Good' : '! Dosha'})`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Astrologer / Vastu Consultation Notes (Recorded & Printed on A4 PDF!) */}
        <div className="pt-2 border-t border-stone-200/80 dark:border-stone-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-[11px] font-black uppercase text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>{isTa ? 'வாஸ்து ஆலோசனைக் குறிப்புகள் & சிறப்புப் பரிகாரங்கள் (PDF-ல் அச்சிடப்படும்)' : 'Vastu Consultation Notes & Custom Remedies (Included in A4 Printout)'}</span>
            </label>
            <div className="flex flex-wrap gap-1">
              {[
                {
                  en: 'Keep North-East clean, light & clutter-free.',
                  ta: 'வடகிழக்கு (ஈசான்யம்) பகுதியை எப்போதும் சுத்தமாகவும், எடையின்றியும் வைத்திருக்கவும்.',
                },
                {
                  en: 'Place Copper Vastu Pyramid in South-West corner.',
                  ta: 'தென்மேற்கு மூலையில் செம்பு வாஸ்து பிரமிடு அமைப்பது நலம்.',
                },
                {
                  en: 'Ensure Brahmasthanam (Center) remains open without heavy pillars.',
                  ta: 'பிரம்மஸ்தானம் (மையப்பகுதி) தூண்கள் அல்லது கனமான பொருட்கள் இன்றி திறந்திருக்க வேண்டும்.',
                },
              ].map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const text = isTa ? chip.ta : chip.en;
                    setConsultationNotes((prev) => (prev ? `${prev}\n• ${text}` : `• ${text}`));
                  }}
                  className="px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-300 dark:border-amber-700 text-[10px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer"
                >
                  + {isTa ? `குறிப்பு ${i + 1}` : `Quick Note ${i + 1}`}
                </button>
              ))}
            </div>
          </div>
          <textarea
            rows={3}
            value={consultationNotes}
            onChange={(e) => setConsultationNotes(e.target.value)}
            placeholder={
              isTa
                ? 'உங்கள் வாஸ்து ஆய்வுக் குறிப்புகள், கட்டிட மாற்றப் பரிந்துரைகள், வாசல்/போர்வெல் ஆலோசனைகள் மற்றும் பரிகாரங்களை இங்கே பதிவு செய்யவும் (அச்சுப் பிரதியில் இடம்பெறும்)...'
                : 'Record your Vastu consultation observations, structural recommendations, entrance/borewell advice, and personalized remedies here (automatically printed in the A4 report)...'
            }
            className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium text-slate-900 dark:text-stone-100 leading-relaxed"
          />
        </div>
      </div>

      {/* PRINTABLE VASTU DOSSIER */}
      <div id="printable-vastu-shastram" className="space-y-4 print:space-y-3 text-xs">
        <style>{`
          @media print {
            #printable-vastu-shastram .vs-avoid-split { break-inside: avoid !important; page-break-inside: avoid !important; }
            #printable-vastu-shastram .vs-sec-head { break-after: avoid !important; page-break-after: avoid !important; }
            #printable-vastu-shastram .vs-print-grid-2 { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; }
            #printable-vastu-shastram .vs-print-grid-3 { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 8px !important; }
            #printable-vastu-shastram .vs-print-mandala { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 6px !important; }
          }
        `}</style>

        {/* Print-only Studio Letterhead (Left: Astrojit Logo | Center: Referred Astrologer or Astrojit Default | Right: Astrologer Logo) */}
        <div className="hidden print:block border-b-2 border-amber-900 pb-2 mb-3 space-y-1.5">
          {letterhead?.invocation && (
            <div className="text-center text-[9px] font-bold text-stone-800 tracking-[0.14em] uppercase">
              {letterhead.invocation}
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="w-[34mm] shrink-0 flex items-center justify-start">
              <img
                src="/astrojit-logo.webp"
                alt="AstroJit"
                className="h-12 w-auto max-w-[33mm] object-contain"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
            <div className="flex-1 text-center min-w-0 space-y-0.5">
              <div className="text-sm font-black text-amber-950 uppercase tracking-wide leading-tight">
                {letterhead?.line1 || letterhead?.studioName || 'ASTROJIT'}
              </div>
              {letterhead?.line2 && (
                <div className="text-[10px] font-bold text-stone-800 leading-tight">
                  {letterhead.line2}
                </div>
              )}
              {(letterhead?.address1 || letterhead?.address2) && (
                <div className="text-[9px] text-slate-600 leading-tight">
                  {[letterhead.address1, letterhead.address2].filter(Boolean).join(' • ')}
                </div>
              )}
              {letterhead?.phoneEmail && (
                <div className="text-[9px] font-semibold text-black leading-tight">
                  {letterhead.phoneEmail}
                </div>
              )}
            </div>
            <div className="w-[34mm] shrink-0 flex items-center justify-end">
              {(letterhead?.astrologerLogo || letterhead?.logoUrl) && (
                <img
                  src={letterhead.astrologerLogo || letterhead.logoUrl}
                  alt="Astrologer Logo"
                  className="h-12 w-auto max-w-[33mm] object-contain bg-white"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-amber-300/80 text-[10px]">
            <div className="font-black text-amber-900">{TITLE_I18N[lang] || TITLE_I18N.en}</div>
            <div className="text-slate-600 font-semibold">
              {clientName || (isTa ? 'வாடிக்கையாளர்' : 'Client')} • {isTa ? dirObj(facingDir).ta : dirObj(facingDir).en}
            </div>
          </div>
        </div>

        {/* 1. Overall Vastu Score Banner */}
        <div className="vs-avoid-split bg-gradient-to-br from-[#0F2340] via-[#1C3252] to-[#3B1822] text-white rounded-2xl p-4 sm:p-5 print:p-3.5 border border-amber-400/40 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>{isTa ? 'வாஸ்து சாஸ்திர மதிப்பீடு' : 'Vastu Shastram Score & Verdict'}</span>
              </div>
              <h4 className="text-base sm:text-lg font-black text-amber-100">
                {clientName ? `${clientName} — ` : ''}{isTa ? audit.verdictTa : audit.verdictEn}
              </h4>
              <p className="text-[11px] text-amber-100/80">
                {isTa
                  ? `${buildingStatusLabel} • ${propertyTypeLabel} • திசை: ${dirObj(facingDir).ta} • ராசி: ${getRasiName(ownerRasi, 'ta')} • உத்தம அறைகள்: ${audit.bestCount}/10`
                  : `${buildingStatusLabel} • ${propertyTypeLabel} • Facing: ${dirObj(facingDir).en} • Owner Rasi: ${getRasiName(ownerRasi, lang)} • Ideal Zones: ${audit.bestCount}/10`}
              </p>
            </div>
            <div className="bg-white/10 border border-amber-300/50 rounded-2xl px-5 py-2.5 text-center">
              <div className="text-2xl font-black text-amber-300 leading-none">{audit.overallScore}%</div>
              <div className="text-[9.5px] font-bold text-amber-100 mt-1">{isTa ? 'வாஸ்து பலம்' : 'Vastu Score'}</div>
            </div>
          </div>
        </div>

        {/* 1.5 Best Vastu Architectural Floor Plan Drawing (Live True-Scale & Draggable) */}
        {!hasValidDimensions ? (
          <div className="bg-amber-50/70 dark:bg-amber-950/20 border-2 border-dashed border-amber-300 dark:border-amber-700 rounded-2xl p-8 text-center space-y-2.5">
            <Compass className="w-9 h-9 text-amber-600 mx-auto" />
            <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'புதிய காலி வாஸ்து திட்டம் — அளவுகளை உள்ளிடவும்' : 'New Blank Vastu Plan — Enter Your Site & Building Dimensions'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-stone-300 max-w-lg mx-auto">
              {isTa
                ? 'மேலே உள்ள மனை அளவுகள் (North, South, East, West) மற்றும் கட்டிட அளவுகளை (Build Length × Build Breadth) உள்ளிட்டவுடன் உங்கள் துல்லியமான 2D & 3D வாஸ்து வரைபடம் உடனடியாகத் தோன்றும்.'
                : 'Enter Plot Dimensions (North, South, East, West) and Construction Dimensions (Build Length × Build Breadth) above to generate your true-scale 2D & 3D Vastu CAD Studio from scratch.'}
            </p>
          </div>
        ) : (
        <VastuFloorPlanDrawing
          plan={floorPlan}
          facingDir={facingDir || 'E'}
          isTa={isTa}
          clientName={clientName}
          onUpdatePlotSize={(w, h) => {
            setPlotNorth(w);
            setPlotSouth(w);
            setPlotEast(h);
            setPlotWest(h);
          }}
          onUpdateBuildSize={(w, h) => {
            setBuildLength(w);
            setBuildBreadth(h);
          }}
          onUpdateRooms={handleUpdateRooms}
          onAddCustomRoom={handleAddCustomRoom}
          onDuplicateRoom={handleDuplicateRoom}
          onDuplicateRooms={handleDuplicateRooms}
          onPasteRooms={handlePasteRooms}
          onDeleteRoom={handleDeleteRoom}
          onDeleteRooms={handleDeleteRooms}
          onMergeRooms={handleMergeRooms}
          onUpdateSetbacks={handleUpdateSetbacks}
          onTransformWholePlan={handleTransformWholePlan}
          onApplyQuickTemplate={handleApplyQuickTemplate}
          onResetRoomLayout={handleResetRoomLayout}
          onUpdateUtilityDir={(key, dir) => setPlacements((prev) => (prev[key] === dir ? prev : { ...prev, [key]: dir }))}
          cadExtras={activeDisplayExtras}
          onUpdateCadExtras={setCadExtras}
          canUndo={historyPast.length > 0}
          canRedo={historyFuture.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onBeforeCommit={commitHistorySnapshot}
          porticoSide={porticoSide}
          parkingSide={parkingSide}
          extStairSide={extStairSide}
          extStairSize={{ length: extStairLength, breadth: extStairBreadth }}
          onUpdateSiteBox={handleUpdateSiteBox}
          buildingStatus={buildingStatus}
          propertyTypeLabel={propertyTypeLabel}
          compassDeg={compassDeg}
          floors={floors}
          activeFloorId={activeFloorId}
          onSelectFloor={handleSelectFloor}
          onAddFloor={handleAddFloor}
          onDuplicateFloor={handleDuplicateFloor}
          onDeleteFloor={handleDeleteFloor}
          hasBeforeSnapshot={Boolean(beforeSnapshot)}
          onSaveBeforeSnapshot={handleSaveBeforeSnapshot}
          onClearBeforeSnapshot={handleClearBeforeSnapshot}
          viewMode={viewMode}
          onToggleViewMode={setViewMode}
          activeFloorLabel={isTa ? (activeFloorObj?.ta || activeFloorObj?.en) : (activeFloorObj?.en || 'Ground Floor')}
          activeFloorPreset={activeFloorPreset}
          floorHeight={Number(floorHeight) || 10.5}
          onUpdateFloorHeight={(h) => {
            setFloorHeight(h);
            setWallSpecs((p) => ({ ...p, wallHeightFt: h }));
          }}
          wallSpecs={wallSpecs}
          onUpdateWallSpecs={setWallSpecs}
          balconies={balconies}
          onUpdateBalcony={(sideKey, val) => setBalconies((prev) => ({ ...prev, [sideKey]: val }))}
          belowFloorPlan={belowFloorPlan}
        />
        )}

        {/* Print-Only Additional Floor Sheets (When "All Floors Complete Set" is enabled) */}
        {hasValidDimensions && printAllFloors && allFloorsLive.length > 1 && (
          <div className="hidden print:block space-y-4">
            {allFloorsLive
              .filter((fl) => fl.id !== activeFloorId)
              .map((fl) => {
                const flPlan = generateBestVastuFloorPlan({
                  plotLength: Math.max(safePlotN, safePlotS) || 40,
                  plotBreadth: Math.max(safePlotE, safePlotW) || 30,
                  plotNorth: safePlotN || 40, plotSouth: safePlotS || 40, plotEast: safePlotE || 30, plotWest: safePlotW || 30,
                  buildLength: fl.buildLength || buildLength,
                  buildBreadth: fl.buildBreadth || buildBreadth,
                  customSetbacks,
                  facingDir,
                  bhk, numBathrooms, stairLocation,
                  includePortico: fl.preset === 'ground' ? includePortico : false,
                  porticoLength, porticoBreadth,
                  includeParking: fl.preset === 'ground' || fl.preset === 'stilt' ? includeParking : false,
                  parkingLength, parkingBreadth,
                  rooms: fl.rooms || planRooms,
                  placements,
                });
                return (
                  <div key={`print-fl-${fl.id}`} className="vs-avoid-split">
                    <VastuFloorPlanDrawing
                      plan={flPlan}
                      facingDir={facingDir}
                      isTa={isTa}
                      clientName={clientName}
                      cadExtras={fl.cadExtras || { openings: [] }}
                      porticoSide={porticoSide}
                      parkingSide={parkingSide}
                      extStairSide={extStairSide}
                      extStairSize={{ length: extStairLength, breadth: extStairBreadth }}
                      buildingStatus={buildingStatus}
                      propertyTypeLabel={propertyTypeLabel}
                      compassDeg={compassDeg}
                      activeFloorLabel={isTa ? (fl.ta || fl.en) : fl.en}
                      floorHeight={fl.floorHeight || 10}
                      wallSpecs={wallSpecs}
                      balconies={fl.balconies || { north: 0, south: 0, east: 0, west: 0 }}
                      compactPrintOnly
                    />
                  </div>
                );
              })}
          </div>
        )}

        {/* 1B. Structural Wall Thickness, Setback & Compound Wall Specification Table (Screen + A4 Print) */}
        {hasValidDimensions && (() => {
          const cw = computeCompoundWallSummary(safePlotN, safePlotS, safePlotE, safePlotW, wallSpecs);
          const designDims = computeOuterWallDesignDims(safeBuildL, safeBuildB, wallSpecs);
          const ws = normalizeWallSpecs(wallSpecs);
          const outerLabel = ws.outerUniform
            ? `${ws.outerIn}" Uniform (N/S/E/W)`
            : `N:${ws.outerNorthIn}" • S:${ws.outerSouthIn}" • E:${ws.outerEastIn}" • W:${ws.outerWestIn}"`;
          const sharedEntries = Object.entries(ws.sharedWalls || {});
          return (
            <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-3.5 sm:p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 dark:border-stone-800 pb-2">
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                  {isTa
                    ? 'சுவர் தடிமன், செட்பேக் & சுற்றுச்சுவர் தொழில்நுட்ப விவரங்கள்'
                    : 'Wall Thickness, Setback, Height & Compound Wall Specifications'}
                </h4>
                <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                  {isTa
                    ? `வெளிச் சுவருடன்: ${designDims.labelOuterW} × ${designDims.labelOuterH} (${designDims.totalOuterAreaSqFt} ச.அடி) • உயரம்: ${Number(floorHeight) || 10.5} அடி`
                    : `Total incl. Outer Walls: ${designDims.labelOuterW} × ${designDims.labelOuterH} (${designDims.totalOuterAreaSqFt} sq.ft) • Wall Ht: ${Number(floorHeight) || 10.5} ft`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
                  <div className="text-[9.5px] font-bold uppercase text-slate-500">{isTa ? 'மனை 4 பக்க நீளம்' : 'Plot 4-Side Lengths'}</div>
                  <div className="font-black text-slate-900 dark:text-stone-100 mt-0.5">
                    N: {safePlotN}&apos; • S: {safePlotS}&apos; • E: {safePlotE}&apos; • W: {safePlotW}&apos;
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50">
                  <div className="text-[9.5px] font-bold uppercase text-emerald-700 dark:text-emerald-300">{isTa ? '4 பக்க செட்பேக்' : '4-Side Setbacks'}</div>
                  <div className="font-black text-slate-900 dark:text-stone-100 mt-0.5">
                    N: {floorPlan.setbacks.north}&apos; • S: {floorPlan.setbacks.south}&apos; • E: {floorPlan.setbacks.east}&apos; • W: {floorPlan.setbacks.west}&apos;
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
                  <div className="text-[9.5px] font-bold uppercase text-amber-800 dark:text-amber-300">{isTa ? 'வெளி & உள் சுவர்' : 'Outer & Inner Walls'}</div>
                  <div className="font-black text-slate-900 dark:text-stone-100 mt-0.5">
                    Outer: {outerLabel} • Inner: {ws.defaultInnerIn}&quot;
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50">
                  <div className="text-[9.5px] font-bold uppercase text-indigo-800 dark:text-indigo-300">{isTa ? 'சுற்றுச்சுவர் (தடிமன் & உயரம்)' : 'Compound Wall'}</div>
                  <div className="font-black text-slate-900 dark:text-stone-100 mt-0.5">
                    {cw.thicknessIn}&quot; • N:{cw.heights.north}&apos; S:{cw.heights.south}&apos; E:{cw.heights.east}&apos; W:{cw.heights.west}&apos; ({cw.totalPerimeterFt} Rft)
                  </div>
                </div>
              </div>
              {sharedEntries.length > 0 && (
                <div className="text-[10.5px] text-slate-600 dark:text-stone-300 pt-1 border-t border-amber-100 dark:border-stone-800 flex flex-wrap gap-1.5 items-center">
                  <span className="font-black text-amber-900 dark:text-amber-300">{isTa ? 'இணைந்த சுவர் தடிமன்:' : 'Combined / Merged Room Walls:'}</span>
                  {sharedEntries.map(([k, v]) => {
                    const [idA, idB] = k.split('__');
                    const rA = activeDisplayRooms.find((r) => r.id === idA);
                    const rB = activeDisplayRooms.find((r) => r.id === idB);
                    return (
                      <span key={k} className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-950 dark:text-amber-200 font-bold text-[10px]">
                        {(isTa ? rA?.ta : rA?.en) || idA} ↔ {(isTa ? rB?.ta : rB?.en) || idB}: {Number(v) === 0 ? '0" Open' : `${v}"`}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* 2. Vastu Purusha Mandala (3x3 Directional Grid) + Personal Rasi Vastu */}
        <div className="grid grid-cols-1 lg:grid-cols-3 vs-print-grid-2 gap-4">
          <div className="lg:col-span-2 vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3">
            <div className="vs-sec-head flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Home className="w-4 h-4 text-amber-600" />
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                  {isTa ? '1. வாஸ்து புருஷ மண்டலம் (8 திசைகள் & பிரம்மஸ்தானம்)' : '1. Vastu Purusha Mandala (8 Directions & Brahmasthanam)'}
                </h4>
              </div>
              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                {isTa ? 'வடக்கு ↑' : 'North ↑'}
              </span>
            </div>

            <div className="grid grid-cols-3 vs-print-mandala gap-2">
              {MANDALA_CELLS.map((cell) => {
                const roomsHere = audit.roomResults.filter((r) => r.placed === cell.id);
                const isFacing = facingDir === cell.id;
                return (
                  <div
                    key={cell.id}
                    className={`min-h-[82px] p-2 rounded-xl border flex flex-col justify-between ${
                      cell.id === 'C'
                        ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-400/80'
                        : isFacing
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-400/80'
                        : 'bg-stone-50/80 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9.5px] font-black text-slate-700 dark:text-stone-300 leading-tight">
                        {isTa ? cell.labelTa : lang === 'kn' ? (cell.labelKn || cell.labelEn) : cell.labelEn}
                      </span>
                      {isFacing && (
                        <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                          {isTa ? 'திசை' : 'FACE'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {roomsHere.length > 0 ? (
                        roomsHere.map((rm) => (
                          <span
                            key={rm.id}
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                              rm.status === 'best'
                                ? 'bg-emerald-600 text-white'
                                : rm.status === 'good'
                                ? 'bg-amber-500 text-white'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {(isTa ? rm.ta : rm.en).split('(')[0].trim()}
                          </span>
                        ))
                      ) : (
                        <span className="text-[9px] text-slate-400 italic">
                          {cell.id === 'C' ? (isTa ? 'திறந்தவெளி சிறந்தது' : 'Keep Open & Light') : '—'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Personal Horoscope Vastu */}
          <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="vs-sec-head flex items-center gap-2">
                <Palette className="w-4 h-4 text-rose-600" />
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                  {isTa ? '2. ஜாதக வாஸ்து (ராசிப் பொருத்தம்)' : '2. Personal Rasi Vastu Match'}
                </h4>
              </div>
              {audit.personalVastu && (
                <div className="space-y-2">
                  <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
                    <div className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                      {isTa ? 'உத்தம மனை திசைகள்' : 'Best Plot / House Facing'}
                    </div>
                    <div className="text-xs font-black text-emerald-950 dark:text-emerald-100 mt-0.5">
                      {audit.personalVastu.best.map((id) => (isTa ? dirObj(id).ta : dirObj(id).en)).join(' / ')}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-800/40">
                    <div className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300">
                      {isTa ? 'தவிர்க்க வேண்டிய திசை' : 'Direction to Avoid'}
                    </div>
                    <div className="text-xs font-black text-rose-950 dark:text-rose-100 mt-0.5">
                      {audit.personalVastu.avoid.map((id) => (isTa ? dirObj(id).ta : dirObj(id).en)).join(', ')}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
                    <div className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                      {isTa ? 'அதிர்ஷ்ட இல்ல வண்ணங்கள்' : 'Lucky Interior / Wall Colors'}
                    </div>
                    <div className="text-xs font-bold text-amber-950 dark:text-amber-100 mt-0.5">
                      {isTa ? audit.personalVastu.colorTa : audit.personalVastu.colorEn}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="text-[10.5px] text-slate-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-900/60 p-2.5 rounded-xl border border-stone-200/80 dark:border-stone-800">
              {isTa
                ? 'வடகிழக்கு (ஈசான்யம்) எப்போதும் சுத்தமாகவும், தென்மேற்கு (நைருதி) உயரமாகவும் கனமாகவும் இருப்பது வாஸ்துவின் அடிப்படை விதி.'
                : 'Core Principle: Keep North-East light, open & water-rich; keep South-West elevated, heavy & grounded.'}
            </div>
          </div>
        </div>

        {/* 3. Room-by-Room Audit & Non-Structural Remedies */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="vs-sec-head flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
              {isTa ? '3. அறை வாரியான வாஸ்து ஆய்வு & தோஷ நிவர்த்தி பரிகாரங்கள்' : '3. Room-by-Room Vastu Audit & Non-Structural Remedies'}
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 vs-print-grid-2 gap-2.5">
            {audit.roomResults.map((rm) => (
              <div
                key={rm.id}
                className={`vs-avoid-split p-3 print:p-2.5 rounded-xl border ${
                  rm.status === 'best'
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/40'
                    : rm.status === 'good'
                    ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/40'
                    : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300/80 dark:border-rose-800/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-xs text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                    {rm.status === 'dosha' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                    <span>{isTa ? rm.ta : rm.en}</span>
                  </div>
                  <span
                    className={`text-[9.5px] font-black px-2 py-0.5 rounded-full ${
                      rm.status === 'best'
                        ? 'bg-emerald-600 text-white'
                        : rm.status === 'good'
                        ? 'bg-amber-500 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {rm.status === 'best'
                      ? (isTa ? 'உத்தமம்' : 'Ideal')
                      : rm.status === 'good'
                      ? (isTa ? 'நல்லது' : 'Good')
                      : (isTa ? 'தோஷம்' : 'Dosha')}
                  </span>
                </div>
                <div className="text-[10.5px] font-semibold text-slate-700 dark:text-stone-300 mt-1">
                  {isTa ? 'தற்போதைய இடம்:' : 'Placed:'} <strong>{isTa ? dirObj(rm.placed).ta : dirObj(rm.placed).en}</strong>
                  {' • '}
                  {isTa ? 'சிறந்த திசை:' : 'Best:'} {rm.best.join(', ')}
                </div>
                <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1 leading-relaxed">
                  {isTa ? rm.remedyTa : rm.remedyEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 4. 8 Classical Tamil Vastu Purusha Waking Days + Bhoomi Pooja & Griha Pravesh Muhurtham */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '3.5 மனை வடிவம், வீதிக்குத்து, சரிவு & 32-பத வாசல் ஆய்வு' : '3.5 Site, Plot Shape, Veedhi Shoola, Slope & 32-Pada Gate Audit'}
              </h4>
            </div>
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${siteAudit.siteScore >= 80 ? 'bg-emerald-100 text-emerald-800' : siteAudit.siteScore >= 60 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
              {isTa ? `மனை மதிப்பெண்: ${siteAudit.siteScore}% • திசைகாட்டி ${siteAudit.compassDeg}°` : `Site Score: ${siteAudit.siteScore}% • Compass ${siteAudit.compassDeg}°`}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 vs-print-grid-2 gap-2 text-[10.5px]">
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
              <div className="font-black text-slate-800 dark:text-stone-100">{isTa ? 'மனை வடிவம்' : 'Plot Shape'}</div>
              <div className="font-bold text-amber-800 dark:text-amber-300 mt-0.5">{isTa ? siteAudit.shapeObj.ta : siteAudit.shapeObj.en}</div>
              <p className="text-[10px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? siteAudit.shapeObj.remedyTa : siteAudit.shapeObj.remedyEn}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
              <div className="font-black text-slate-800 dark:text-stone-100">{isTa ? 'வீதிக்குத்து (Veedhi Shoola)' : 'Veedhi Shoola (Road Hit)'}</div>
              <div className="font-bold text-amber-800 dark:text-amber-300 mt-0.5">{isTa ? siteAudit.shoolaObj.ta : siteAudit.shoolaObj.en}</div>
              <p className="text-[10px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? siteAudit.shoolaObj.effectTa : siteAudit.shoolaObj.effectEn}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
              <div className="font-black text-slate-800 dark:text-stone-100">{isTa ? '32-பத பிரதான கேட்' : '32-Pada Main Gate'}</div>
              <div className="font-bold text-amber-800 dark:text-amber-300 mt-0.5">{`${siteAudit.gateObj.code} — ${isTa ? siteAudit.gateObj.ta : siteAudit.gateObj.name}`}</div>
              <p className="text-[10px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? siteAudit.gateObj.resultTa : siteAudit.gateObj.resultEn}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800">
              <div className="font-black text-slate-800 dark:text-stone-100">{isTa ? 'சரிவு & சுற்றுச்சுவர்' : 'Plot Slope & Compound Wall'}</div>
              <div className="font-bold text-amber-800 dark:text-amber-300 mt-0.5">{isTa ? siteAudit.slopeObj.ta : siteAudit.slopeObj.en}</div>
              <p className="text-[10px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? siteAudit.wallObj.ta : siteAudit.wallObj.en}</p>
            </div>
          </div>
        </div>

        {/* 3.6 16-Zone MahaVastu Zone Strength Bar Chart */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-violet-200/80 dark:border-violet-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '3.6 16-திசை மஹாவாஸ்து & 45-தேவதா சக்தி சமநிலை வரைபடம்' : '3.6 16-Zone MahaVastu & 45-Devta Zone Strength Bar Chart'}
              </h4>
            </div>
            <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300">
              {isTa ? 'பச்சை = சமநிலை • நீலம் = நீட்சி • சிவப்பு = குறைவு' : 'Green = Balanced • Blue = Extended • Rose = Weak/Cut'}
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-16 gap-1.5 items-end pt-2">
            {zone16Strengths.map((z) => (
              <div key={z.id} className="flex flex-col items-center gap-1" title={`${z.id} (${z.devta}): ${isTa ? z.ta : z.en} — ${z.strength}%`}>
                <span className="text-[8.5px] font-black text-slate-600 dark:text-stone-300">{z.strength}%</span>
                <div className="w-full h-16 bg-stone-100 dark:bg-stone-900 rounded-md flex items-end overflow-hidden border border-stone-200 dark:border-stone-800">
                  <div
                    className={`w-full rounded-t-sm transition-all ${
                      z.state === 'weak' ? 'bg-rose-500' : z.state === 'extended' ? 'bg-sky-500' : 'bg-emerald-500'
                    }`}
                    style={{ height: `${z.strength}%` }}
                  />
                </div>
                <span className="text-[9px] font-black text-slate-800 dark:text-stone-200">{z.id}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 3.7 Zero-Demolition Non-Structural Remedies & Before/After Comparison */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '3.7 இடிப்பு இல்லாத வாஸ்து பரிகாரங்கள் (Non-Structural Remedies)' : '3.7 Zero-Demolition Non-Structural Vastu Remedies (Old / Existing Buildings)'}
              </h4>
            </div>
            {beforeSnapshot && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                {isTa
                  ? `முன்பு: ${beforeSnapshot.score}% → பின்பு: ${audit.overallScore}%`
                  : `Before Score: ${beforeSnapshot.score}% → After Score: ${audit.overallScore}%`}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 vs-print-grid-2 gap-2">
            {NON_STRUCTURAL_REMEDIES.map((rem) => (
              <div key={rem.id} className="p-2.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40">
                <div className="font-black text-[10.5px] text-emerald-900 dark:text-emerald-200">{isTa ? rem.ta : rem.en}</div>
                <p className="text-[9.5px] text-slate-600 dark:text-stone-300 mt-1 leading-snug">{isTa ? rem.detailTa : rem.detailEn}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3.8 Vastu + Horoscope Bhoomi Pooja & Griha Pravesh Muhurtham Linker */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa
                  ? `3.8 ஜாதகப் பொருத்த பூமி பூஜை & கிரகப்பிரவேச முகூர்த்தம் (${getRasiName(ownerRasi, 'ta')})`
                  : `3.8 Owner Rasi Matched Bhoomi Pooja & Griha Pravesh Muhurtham (${getRasiName(ownerRasi, lang)})`}
              </h4>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('muhurtham')}
                className="no-print px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold cursor-pointer"
              >
                {isTa ? 'முழு முகூர்த்தம் காண்க →' : 'Open Full Muhurtham Finder →'}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 vs-print-grid-2 gap-2">
            {vastuMuhurtham.upcoming.map((m, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/70 dark:border-stone-800 space-y-0.5">
                <div className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">{isTa ? m.eventTa : m.eventEn}</div>
                <div className="text-xs font-black text-slate-900 dark:text-stone-100">{m.dateStr}</div>
                <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">{isTa ? `${m.nakTa} • ${m.tithiTa}` : `${m.nakEn} • ${m.tithiEn}`}</div>
                <div className="text-[9.5px] text-slate-600 dark:text-stone-400">{isTa ? m.timeTa : m.timeEn}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 3.9 Floor-Wise Building Summary & Cross-Floor Vertical Vastu Alignment Audit */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '3.9 தள வாரியான கட்டிட சுருக்கம் & செங்குத்து வாஸ்து ஆய்வு (Floor-Wise Summary)' : '3.9 Floor-Wise Building Summary & Vertical Vastu Alignment Audit'}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              {allFloorsLive.length > 1 && (
                <label className="no-print inline-flex items-center gap-1 text-[10px] font-bold text-indigo-800 dark:text-indigo-200 cursor-pointer">
                  <input type="checkbox" checked={printAllFloors} onChange={(e) => setPrintAllFloors(e.target.checked)} className="accent-indigo-600" />
                  <span>{isTa ? 'அனைத்து தளங்களையும் PDF-ல் அச்சிடு' : 'Print All Floors in A4 PDF'}</span>
                </label>
              )}
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${verticalAudit.conflicts.length === 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {isTa
                  ? `செங்குத்து வாஸ்து: ${verticalAudit.verticalScore}% (${verticalAudit.conflicts.length} எச்சரிக்கை)`
                  : `Vertical Alignment: ${verticalAudit.verticalScore}% (${verticalAudit.conflicts.length} alert${verticalAudit.conflicts.length === 1 ? '' : 's'})`}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[10.5px] border-collapse">
              <thead>
                <tr className="bg-indigo-50/80 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-200 border-b border-indigo-200 dark:border-indigo-800">
                  <th className="text-left py-1.5 px-2 font-black">{isTa ? 'தளம்' : 'Floor'}</th>
                  <th className="text-center py-1.5 px-2 font-black">{isTa ? 'கட்டிட அளவு' : 'Built-Up (L×B)'}</th>
                  <th className="text-right py-1.5 px-2 font-black">{isTa ? 'கட்டிட பரப்பு' : 'Built Sq.ft'}</th>
                  <th className="text-right py-1.5 px-2 font-black">{isTa ? 'பால்கனி' : 'Balcony Sq.ft'}</th>
                  <th className="text-center py-1.5 px-2 font-black">{isTa ? 'உயரம்' : 'Height'}</th>
                  <th className="text-center py-1.5 px-2 font-black">{isTa ? 'அறைகள்' : 'Rooms'}</th>
                  <th className="text-center py-1.5 px-2 font-black">{isTa ? 'நிலை' : 'Vertical Vastu'}</th>
                </tr>
              </thead>
              <tbody>
                {verticalAudit.floorSummaries.map((fs) => (
                  <tr key={fs.id} className={`border-b border-stone-200/70 dark:border-stone-800 ${fs.id === activeFloorId ? 'bg-amber-50/50 dark:bg-amber-950/20 font-bold' : ''}`}>
                    <td className="py-1.5 px-2 font-bold text-slate-900 dark:text-stone-100">{isTa ? fs.ta : fs.en}</td>
                    <td className="py-1.5 px-2 text-center">{`${fs.buildLength}' × ${fs.buildBreadth}'`}</td>
                    <td className="py-1.5 px-2 text-right font-bold">{`${fs.builtArea} sq.ft`}</td>
                    <td className="py-1.5 px-2 text-right">{fs.balconyArea > 0 ? `${fs.balconyArea} sq.ft` : '—'}</td>
                    <td className="py-1.5 px-2 text-center">{`${fs.floorHeight}'`}</td>
                    <td className="py-1.5 px-2 text-center">{fs.roomCount}</td>
                    <td className="py-1.5 px-2 text-center">
                      <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-black ${fs.status === 'best' ? 'bg-emerald-100 text-emerald-800' : fs.status === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                        {fs.status === 'best' ? (isTa ? '✓ உத்தமம்' : '✓ Aligned') : fs.status === 'warn' ? (isTa ? '! கவனம்' : '! Review') : (isTa ? '✕ தோஷம்' : '✕ Conflict')}
                      </span>
                    </td>
                  </tr>
                ))}
                <tr className="bg-stone-100/80 dark:bg-stone-900 font-black text-slate-900 dark:text-stone-100">
                  <td className="py-1.5 px-2">{isTa ? `மொத்த கட்டிடம் (${verticalAudit.floorSummaries.length} தளம்)` : `Total Building (${verticalAudit.floorSummaries.length} Floor${verticalAudit.floorSummaries.length > 1 ? 's' : ''})`}</td>
                  <td className="py-1.5 px-2 text-center">—</td>
                  <td className="py-1.5 px-2 text-right text-indigo-800 dark:text-indigo-300">{`${verticalAudit.totalBuiltUp} sq.ft`}</td>
                  <td className="py-1.5 px-2 text-right text-teal-700 dark:text-teal-300">{`${verticalAudit.totalBalconyArea} sq.ft`}</td>
                  <td className="py-1.5 px-2 text-center">{`${verticalAudit.totalHeight}'`}</td>
                  <td className="py-1.5 px-2 text-center">{verticalAudit.floorSummaries.reduce((a, b) => a + b.roomCount, 0)}</td>
                  <td className="py-1.5 px-2 text-center text-emerald-700 dark:text-emerald-300">{`${verticalAudit.verticalScore}%`}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {verticalAudit.conflicts.length > 0 ? (
            <div className="space-y-1">
              {verticalAudit.conflicts.map((c, idx) => (
                <div key={idx} className={`p-2 rounded-xl text-[10.5px] font-semibold border ${c.severity === 'high' ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-300 text-rose-900 dark:text-rose-200' : 'bg-amber-50 dark:bg-amber-950/20 border-amber-300 text-amber-900 dark:text-amber-200'}`}>
                  {c.severity === 'high' ? '⚠️ ' : 'ℹ️ '}{isTa ? c.ta : c.en}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 text-[10.5px] font-bold text-emerald-800 dark:text-emerald-200">
              {isTa
                ? '✓ அனைத்து தளங்களிலும் செங்குத்து வாஸ்து (பிரம்மஸ்தானம், படிக்கட்டு, கழிப்பறை அடுக்கு, பால்கனி) சரியாக அமைந்துள்ளது.'
                : '✓ Zero Vertical Vastu Conflicts: Brahmasthanam clarity, wet-zone stacking, staircase core & balcony balance are properly aligned.'}
            </div>
          )}
        </div>

        {/* 3.10 Proper Room-by-Room Electrical Wiring & Plumbing (MEP) Engineering Schedule */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-orange-200/80 dark:border-orange-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-orange-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa
                  ? `3.10 அறை வாரியான மின் வயரிங் (IS-732) & பிளம்பிங் விவர அட்டவணை (${activeFloorObj?.ta || activeFloorObj?.en})`
                  : `3.10 Room-by-Room Electrical Wiring (IS-732) & Plumbing MEP Schedule (${activeFloorObj?.en || 'Ground Floor'})`}
              </h4>
            </div>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-orange-100 text-orange-900">
              {isTa
                ? `மொத்த சுமை: ${mepSchedule.totals.totalKw} kW (தேவை ${mepSchedule.totals.demandKw} kW)`
                : `Connected Load: ${mepSchedule.totals.totalKw} kW (Demand: ${mepSchedule.totals.demandKw} kW)`}
            </span>
          </div>

          {/* DB, Phase, Main Cable & Earthing Spec Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            <div className="p-2 rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800/40">
              <div className="font-black text-orange-900 dark:text-orange-200">{isTa ? 'மெயின் DB & எர்த்திங்' : 'Main DB & Earthing (Vastu SE)'}</div>
              <div className="text-slate-700 dark:text-stone-300 mt-0.5">{isTa ? mepSchedule.dbLocationTa : mepSchedule.dbLocationEn}</div>
            </div>
            <div className="p-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40">
              <div className="font-black text-amber-900 dark:text-amber-200">{isTa ? 'பரிந்துரைக்கப்படும் பேஸ் & RCCB' : 'Recommended Supply & Safety'}</div>
              <div className="text-slate-700 dark:text-stone-300 mt-0.5 font-bold">{mepSchedule.recommendedPhase}</div>
            </div>
            <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40">
              <div className="font-black text-emerald-900 dark:text-emerald-200">{isTa ? 'மெயின் கேபிள் & எர்த்திங்' : 'Main Incomer & Earthing Pit'}</div>
              <div className="text-slate-700 dark:text-stone-300 mt-0.5">{mepSchedule.mainCable} • {isTa ? mepSchedule.earthingTa : mepSchedule.earthingEn}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[10px] border-collapse">
              <thead>
                <tr className="bg-orange-50/80 dark:bg-orange-950/30 text-orange-950 dark:text-orange-200 border-b border-orange-200 dark:border-orange-800">
                  <th className="text-left py-1.5 px-2 font-black">{isTa ? 'அறை' : 'Room'}</th>
                  <th className="text-center py-1.5 px-1.5 font-black">{isTa ? 'விளக்கு' : 'Lights'}</th>
                  <th className="text-center py-1.5 px-1.5 font-black">{isTa ? 'விசிறி' : 'Fans'}</th>
                  <th className="text-center py-1.5 px-1.5 font-black">{isTa ? 'சுவிட்ச்' : 'Switches'}</th>
                  <th className="text-center py-1.5 px-1.5 font-black">6A</th>
                  <th className="text-center py-1.5 px-1.5 font-black text-rose-700">16A</th>
                  <th className="text-left py-1.5 px-2 font-black">{isTa ? 'MCB & வயர் நீளம்' : 'MCB & Wire Run'}</th>
                  <th className="text-left py-1.5 px-2 font-black">{isTa ? 'பிளம்பிங் / வடிகால்' : 'Plumbing / Drain Spec'}</th>
                  <th className="text-right py-1.5 px-2 font-black">kW</th>
                </tr>
              </thead>
              <tbody>
                {mepSchedule.rows.map((row) => {
                  const live = mepBoq.perRoom?.[row.id];
                  const rLights = live ? live.lights : row.lights;
                  const rFans = live ? live.fans : row.fans;
                  const r6A = live ? live.sock6A : row.sock6A;
                  const r16A = live ? live.pow16A : row.pow16A;
                  const rSwitches = live ? live.switches : (rLights + rFans + r6A + r16A);
                  return (
                    <tr key={`mep-row-${row.id}`} className="border-b border-stone-200/70 dark:border-stone-800">
                      <td className="py-1.5 px-2 font-bold text-slate-900 dark:text-stone-100">
                        {isTa ? row.ta : row.en}
                        <div className="text-[9px] font-normal text-slate-500">
                          {live?.sbLabel ? `${live.sbLabel} • ` : ''}{isTa ? row.pointsTa : row.pointsEn}
                        </div>
                      </td>
                      <td className="py-1.5 px-1.5 text-center font-bold">{rLights}</td>
                      <td className="py-1.5 px-1.5 text-center font-bold">{rFans}</td>
                      <td className="py-1.5 px-1.5 text-center font-bold text-indigo-800 dark:text-indigo-300">{rSwitches}</td>
                      <td className="py-1.5 px-1.5 text-center font-bold">{r6A}</td>
                      <td className="py-1.5 px-1.5 text-center font-black text-rose-700">{r16A || '—'}</td>
                      <td className="py-1.5 px-2">
                        <span className="font-bold text-slate-800 dark:text-stone-200">{row.mcb}</span>
                        <div className="text-[9px] text-slate-500">
                          {row.wireGauge}{live?.wireRunFt ? ` • ~${live.wireRunFt}' conduit` : ''}
                        </div>
                      </td>
                      <td className="py-1.5 px-2 text-sky-900 dark:text-sky-200">
                        {live?.plumbingItems?.length ? (
                          <div>
                            <span className="font-bold">{live.plumbingItems.join(', ')}</span>
                            <div className="text-[9px] text-sky-700/80">{isTa ? row.plumbingTa : row.plumbingEn}</div>
                          </div>
                        ) : (isTa ? row.plumbingTa : row.plumbingEn)}
                      </td>
                      <td className="py-1.5 px-2 text-right font-black text-orange-800 dark:text-orange-300">{row.kw}</td>
                    </tr>
                  );
                })}
                <tr className="bg-stone-100/80 dark:bg-stone-900 font-black text-slate-900 dark:text-stone-100">
                  <td className="py-1.5 px-2">{isTa ? 'மொத்த புள்ளிகள் & சுமை (வரைபடத்துடன் ஒத்திசைவு)' : 'Total Points & Load (Synced to Blueprint)'}</td>
                  <td className="py-1.5 px-1.5 text-center">{mepBoq.hardware.lights}</td>
                  <td className="py-1.5 px-1.5 text-center">{mepBoq.hardware.fans}</td>
                  <td className="py-1.5 px-1.5 text-center text-indigo-800 dark:text-indigo-300">{mepBoq.hardware.switches}</td>
                  <td className="py-1.5 px-1.5 text-center">{mepBoq.hardware.sock6A}</td>
                  <td className="py-1.5 px-1.5 text-center text-rose-700">{mepBoq.hardware.pow16A}</td>
                  <td className="py-1.5 px-2 text-[9.5px]">{`Total Conduit: ${mepBoq.wires.conduit.ft}' (${mepBoq.wires.conduit.m}m)`}</td>
                  <td className="py-1.5 px-2 text-[9.5px]">{`Total Pipes: ${mepBoq.pipes.totalPipeFt}' (${mepBoq.pipes.totalPipeM}m)`}</td>
                  <td className="py-1.5 px-2 text-right text-orange-800 dark:text-orange-300">{`${mepSchedule.totals.totalKw} kW`}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* 3.10B LIVE MATERIAL & LENGTH REQUIREMENT BOQ (WIRES, CONDUITS, SWITCHES, LIGHTS, PIPES & FIXTURES) */}
          <div className="pt-2 border-t border-orange-200/80 dark:border-orange-800/40 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black text-slate-900 dark:text-stone-100">
                {isTa
                  ? '3.10B தேவையான வயர் நீளம், குழாய் நீளம், சுவிட்ச் & உபகரணங்கள் (BOQ — +10% கழிவுடன்)'
                  : '3.10B Required Wire Lengths, Pipe Lengths, Switches, Lights & Fixtures (Live BOQ • incl. +10% allowance)'}
              </span>
              <span className="text-[9.5px] font-bold text-slate-500">
                {isTa
                  ? `தள உயரம்: ${activeFloorObj?.floorHeight || 10}' • வரைபட மாற்றங்களுக்கு ஏற்ப தானாக புதுப்பிக்கப்படும்`
                  : `Floor Height: ${activeFloorObj?.floorHeight || 10}' • Auto-updates with every 2D wall/MEP edit`}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 text-[10px]">
              {/* BOQ Card 1: Electrical Wire & PVC Conduit Lengths */}
              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-1.5">
                <div className="font-black text-amber-950 dark:text-amber-200 flex items-center justify-between">
                  <span>{isTa ? 'மின் வயர் & கன்ட்யூட் நீளம்' : 'Electrical Wire & Conduit Lengths'}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-200/70 text-amber-950">{`${mepBoq.wires.totalWireM} m`}</span>
                </div>
                <div className="space-y-1 text-slate-700 dark:text-stone-300">
                  <div className="flex justify-between gap-2">
                    <span>1.5 mm² FRLS (Lights/Fans)</span>
                    <strong className="text-slate-900 dark:text-stone-100">{`${mepBoq.wires.wire15.ft}' (${mepBoq.wires.wire15.m}m • ${mepBoq.wires.wire15.coils90m} coil)`}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>2.5 mm² FRLS (DB→JB / SB / 6A)</span>
                    <strong className="text-slate-900 dark:text-stone-100">{`${mepBoq.wires.wire25.ft}' (${mepBoq.wires.wire25.m}m • ${mepBoq.wires.wire25.coils90m} coil)`}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>4.0 mm² FRLS (16A AC/GY/Kitchen)</span>
                    <strong className="text-rose-700 dark:text-rose-300">{`${mepBoq.wires.wire40.ft}' (${mepBoq.wires.wire40.m}m • ${mepBoq.wires.wire40.coils90m} coil)`}</strong>
                  </div>
                  <div className="flex justify-between gap-2 pt-1 border-t border-amber-200/70">
                    <span>20/25mm PVC Conduit Pipe</span>
                    <strong className="text-amber-900 dark:text-amber-200">{`${mepBoq.wires.conduit.ft}' (${mepBoq.wires.conduit.m}m • ${mepBoq.wires.conduit.pipes10ft} × 10' pipes)`}</strong>
                  </div>
                </div>
              </div>

              {/* BOQ Card 2: Switches, Switch Boards, Lights, Fans & Switchgear */}
              <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40 space-y-1.5">
                <div className="font-black text-indigo-950 dark:text-indigo-200 flex items-center justify-between">
                  <span>{isTa ? 'சுவிட்ச், விளக்கு & பாக்ஸ் எண்ணிக்கை' : 'Switches, Lights, Boxes & Switchgear'}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-200/70 text-indigo-950">{`${mepBoq.hardware.switches} Sw`}</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-700 dark:text-stone-300">
                  <div className="flex justify-between"><span>Wall/LED Lights:</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.lights} nos</strong></div>
                  <div className="flex justify-between"><span>Ceiling Fans:</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.fans} nos</strong></div>
                  <div className="flex justify-between"><span>Modular Switches:</span><strong className="text-indigo-900 dark:text-indigo-200">{mepBoq.hardware.switches} nos</strong></div>
                  <div className="flex justify-between"><span>Fan Regulators:</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.regulators} nos</strong></div>
                  <div className="flex justify-between"><span>6A Sockets:</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.sock6A} nos</strong></div>
                  <div className="flex justify-between"><span>16A Power Sockets:</span><strong className="text-rose-700 dark:text-rose-300">{mepBoq.hardware.pow16A} nos</strong></div>
                  <div className="flex justify-between"><span>Junction Boxes (JB):</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.jb} nos</strong></div>
                  <div className="flex justify-between"><span>Switch Boards (SB):</span><strong className="text-slate-900 dark:text-stone-100">{mepBoq.hardware.sb} nos</strong></div>
                  {(() => {
                    const cwBoq = computeCompoundWallSummary(plotNorth, plotSouth, plotEast, plotWest, wallSpecs);
                    if (!cwBoq.totalGateLights) return null;
                    return (
                      <div className="col-span-2 flex justify-between text-amber-900 dark:text-amber-300 font-bold pt-0.5 border-t border-indigo-200/50">
                        <span>{isTa ? 'கேட் தூண் விளக்குகள் (Gate Lights):' : 'Compound Gate Lights:'}</span>
                        <strong>{cwBoq.totalGateLights} nos ({cwBoq.totalGateLightWatts}W)</strong>
                      </div>
                    );
                  })()}
                </div>
                <div className="pt-1 border-t border-indigo-200/70 text-[9.5px] font-bold text-indigo-900 dark:text-indigo-200">
                  {`SB Mix: ${Object.entries(mepBoq.hardware.sbBreakdown).filter(([, v]) => v > 0).map(([k, v]) => `${v}×${k}`).join(', ') || '—'} • ${mepBoq.hardware.mcbs} MCBs + 1 DB + 1 RCCB (30mA)`}
                </div>
              </div>

              {/* BOQ Card 3: Plumbing Pipe Lengths & Sanitary Fixtures */}
              <div className="p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/40 space-y-1.5">
                <div className="font-black text-sky-950 dark:text-sky-200 flex items-center justify-between">
                  <span>{isTa ? 'பிளம்பிங் குழாய் நீளம் & பொருட்கள்' : 'Plumbing Pipe Lengths & Fixtures'}</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-200/70 text-sky-950">{`${mepBoq.pipes.totalPipeFt}' (${mepBoq.pipes.totalPipeM}m)`}</span>
                </div>
                <div className="space-y-1 text-slate-700 dark:text-stone-300">
                  {mepBoq.pipes.main1Inch.ft > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>1" UPVC Main (Bore→OHT)</span>
                      <strong className="text-slate-900 dark:text-stone-100">{`${mepBoq.pipes.main1Inch.ft}' (${mepBoq.pipes.main1Inch.m}m • ${mepBoq.pipes.main1Inch.pipes10ft} × 10')`}</strong>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <span>¾" CPVC Cold Water</span>
                    <strong className="text-sky-900 dark:text-sky-200">{`${mepBoq.pipes.cold34.ft}' (${mepBoq.pipes.cold34.m}m • ${mepBoq.pipes.cold34.pipes10ft} × 10')`}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>¾" CPVC Hot Water</span>
                    <strong className="text-orange-700 dark:text-orange-300">{`${mepBoq.pipes.hot34.ft}' (${mepBoq.pipes.hot34.m}m • ${mepBoq.pipes.hot34.pipes10ft} × 10')`}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>4" PVC Soil Drain</span>
                    <strong className="text-rose-800 dark:text-rose-300">{`${mepBoq.pipes.soil4Inch.ft}' (${mepBoq.pipes.soil4Inch.m}m • ${mepBoq.pipes.soil4Inch.pipes10ft} × 10')`}</strong>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>2" PVC Waste Drain</span>
                    <strong className="text-teal-800 dark:text-teal-300">{`${mepBoq.pipes.waste2Inch.ft}' (${mepBoq.pipes.waste2Inch.m}m • ${mepBoq.pipes.waste2Inch.pipes10ft} × 10')`}</strong>
                  </div>
                  <div className="pt-1 border-t border-sky-200/70 text-[9.5px] font-bold text-sky-950 dark:text-sky-200">
                    {`Fixtures: ${mepBoq.fixtures.WC} WC • ${mepBoq.fixtures.SH} Shower • ${mepBoq.fixtures.WB} Basin • ${mepBoq.fixtures.GY} Geyser • ${mepBoq.fixtures.SINK} Sink • ${mepBoq.fixtures.RO} RO • ${mepBoq.fixtures.IC} IC`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. 8 Classical Tamil Vastu Purusha Waking Days */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="vs-sec-head flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
              {isTa ? '4. தமிழ் வருட 8 வாஸ்து நாட்கள் (பூமி பூஜை & வாசக்கால் நேரங்கள்)' : '4. Eight Classical Tamil Vastu Purusha Waking Days (Bhoomi Puja & Vasakal)'}
            </h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 vs-print-grid-2 gap-2">
            {TAMIL_VASTU_DAYS.map((vd, idx) => (
              <div
                key={idx}
                className="vs-avoid-split p-2.5 rounded-xl bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/70 dark:border-stone-800 space-y-0.5"
              >
                <div className="font-black text-xs text-amber-900 dark:text-amber-200">
                  {isTa ? vd.dateTa : vd.dateEn}{' '}
                  <span className="text-[10px] font-semibold text-slate-500">({isTa ? vd.windowTa : vd.windowEn})</span>
                </div>
                <div className="text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
                  {isTa ? vd.timeTa : vd.timeEn}
                </div>
                <p className="text-[10px] text-slate-600 dark:text-stone-300 leading-snug">
                  {isTa ? vd.noteTa : vd.noteEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Vastu Consultation Notes & Astrologer Remarks (Always Printed on A4 PDF) */}
        <div className="vs-avoid-split bg-white dark:bg-[#1E1815] border border-amber-300/80 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
          <div className="vs-sec-head flex items-center justify-between gap-2 border-b border-amber-200/70 dark:border-amber-800/40 pb-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '5. வாஸ்து ஆலோசனைக் குறிப்புகள் & ஜோதிடர் பரிந்துரைகள்' : '5. Vastu Consultation Notes & Astrologer Remarks'}
              </h4>
            </div>
            <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
              {buildingStatusLabel} • {propertyTypeLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px] bg-stone-50 dark:bg-stone-900/60 p-2.5 rounded-xl border border-stone-200 dark:border-stone-800">
            <div>
              <span className="font-bold text-slate-500">{isTa ? 'வடக்கு செட்பேக்:' : 'North Setback:'}</span>{' '}
              <strong className="text-slate-900 dark:text-stone-100">{floorPlan.setbacks.north} ft</strong>
            </div>
            <div>
              <span className="font-bold text-slate-500">{isTa ? 'தெற்கு செட்பேக்:' : 'South Setback:'}</span>{' '}
              <strong className="text-slate-900 dark:text-stone-100">{floorPlan.setbacks.south} ft</strong>
            </div>
            <div>
              <span className="font-bold text-slate-500">{isTa ? 'கிழக்கு செட்பேக்:' : 'East Setback:'}</span>{' '}
              <strong className="text-slate-900 dark:text-stone-100">{floorPlan.setbacks.east} ft</strong>
            </div>
            <div>
              <span className="font-bold text-slate-500">{isTa ? 'மேற்கு செட்பேக்:' : 'West Setback:'}</span>{' '}
              <strong className="text-slate-900 dark:text-stone-100">{floorPlan.setbacks.west} ft</strong>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/40 dark:bg-stone-900/40 border border-amber-200/70 dark:border-stone-800 min-h-[64px] whitespace-pre-wrap text-[11px] leading-relaxed text-slate-800 dark:text-stone-200">
            {consultationNotes?.trim()
              ? consultationNotes
              : (isTa
                  ? 'சிறப்பு வாஸ்து ஆலோசனைக் குறிப்புகள் பதிவு செய்யப்படவில்லை. மேலே உள்ள "வாஸ்து ஆலோசனைக் குறிப்புகள்" பகுதியில் உங்கள் பரிந்துரைகளை உள்ளிடவும்.'
                  : 'No custom consultation remarks entered yet. Use the Vastu Consultation Notes box above to record personalized advice for this client.')}
          </div>

          <div className="flex items-center justify-between pt-3 text-[10px] text-slate-500 dark:text-stone-400">
            <span>{isTa ? `தேதி: ${new Date().toLocaleDateString('en-IN')}` : `Consultation Date: ${new Date().toLocaleDateString('en-IN')}`}</span>
            <span className="border-t border-slate-400 pt-1 px-4 font-bold text-slate-700 dark:text-stone-300">
              {letterhead?.astrologerName || (isTa ? 'வாஸ்து ஆலோசகர் கையொப்பம்' : 'Vastu Consultant Signature')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
