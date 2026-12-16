import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Layers,
  Pause,
  Pencil,
  Play,
  Printer,
  RotateCcw,
  Ruler,
  Scissors,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { SubPageHeader } from '../components/AppChrome';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
  uploadToCloudinary,
} from '../utils/cloudinary';
import {
  BLOCK_META,
  BodyMeasurements,
  FlareMode,
  KurtiCutStyle,
  SIZE_PRESETS,
  SizePresetKey,
  SloperBlockId,
  UnitMode,
  buildLineByLineSteps,
  computeSloperSpecs,
  fmtVal,
} from '../utils/sloperEngine';

interface SketchStroke {
  color: string;
  points: { x: number; y: number }[];
}

type BoardTheme = 'chalkboard' | 'blueprint';

const CHALK_COLORS = [
  { id: 'white', label: 'White Chalk', hex: '#FFFFFF' },
  { id: 'gold', label: 'Yellow Chalk', hex: '#F6D365' },
  { id: 'pink', label: 'Pink Chalk', hex: '#FF6B9D' },
  { id: 'sky', label: 'Sky Chalk', hex: '#7DD3FC' },
  { id: 'crimson', label: 'Crimson Ink', hex: '#A50050' },
];

const VALID_BLOCKS = new Set<SloperBlockId>(BLOCK_META.map((b) => b.id));

function resolveBlockParam(raw?: string): SloperBlockId {
  if (raw && VALID_BLOCKS.has(raw as SloperBlockId)) {
    return raw as SloperBlockId;
  }
  return 'kurti';
}

export const SloperPage: React.FC = () => {
  const { route, addPortfolioWork, instituteConfig, showToast } = useApp();

  const [block, setBlock] = useState<SloperBlockId>(() =>
    resolveBlockParam(route.params?.garment)
  );
  const [unit, setUnit] = useState<UnitMode>('in');
  const [activeSize, setActiveSize] = useState<SizePresetKey | 'Custom'>('M');
  const [m, setM] = useState<BodyMeasurements>(SIZE_PRESETS.M);
  const [seamAllowance, setSeamAllowance] = useState<number>(0.5);
  const [kurtiStyle, setKurtiStyle] = useState<KurtiCutStyle>('aline');
  const [anarkaliKalis, setAnarkaliKalis] = useState<number>(12);
  const [flareMode, setFlareMode] = useState<FlareMode>('full');
  const [fabricWidthIn, setFabricWidthIn] = useState<number>(44);
  const [boardTheme, setBoardTheme] = useState<BoardTheme>('chalkboard');

  // Line-by-line progressive drafting state (1..6)
  const [activeStep, setActiveStep] = useState<number>(6);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);

  // Interactive Tailor's Chalk / Sketch Layer
  const [sketchMode, setSketchMode] = useState(false);
  const [chalkColor, setChalkColor] = useState('#F6D365');
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<SketchStroke | null>(null);
  const [savingPortfolio, setSavingPortfolio] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Sync garment when arriving from Chalkboard ("Practice This Pattern in Sloper Studio")
  useEffect(() => {
    if (route.params?.garment) {
      const target = resolveBlockParam(route.params.garment);
      setBlock(target);
      setStrokes([]);
      setIsAutoPlaying(false);
      setActiveStep(6);
    }
  }, [route.params?.garment]);

  // Auto-play line-by-line drafting animation
  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => {
        if (prev >= 6) {
          setIsAutoPlaying(false);
          return 6;
        }
        return prev + 1;
      });
    }, 1850);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  const handleSelectBlock = (next: SloperBlockId) => {
    setBlock(next);
    setStrokes([]);
    setIsAutoPlaying(false);
    setActiveStep(6);
  };

  const applyPreset = (sz: SizePresetKey) => {
    setActiveSize(sz);
    setM(SIZE_PRESETS[sz]);
  };

  const updateField = (key: keyof BodyMeasurements, displayVal: number) => {
    if (!Number.isFinite(displayVal)) return;
    const inInches = unit === 'cm' ? displayVal / 2.54 : displayVal;
    const clamped = Math.max(1.5, Math.min(72, Number(inInches.toFixed(2))));
    setActiveSize('Custom');
    setM((prev) => ({ ...prev, [key]: clamped }));
  };

  const togglePlayLineByLine = () => {
    if (isAutoPlaying) {
      setIsAutoPlaying(false);
      return;
    }
    if (activeStep >= 6) {
      setActiveStep(1);
    }
    setIsAutoPlaying(true);
  };

  // Convert SVG pointer coordinates into viewBox (0..600 x 0..460)
  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 600;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 460;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!sketchMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getSvgCoords(e);
    setActiveStroke({ color: chalkColor, points: [pt] });
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!sketchMode || !activeStroke) return;
    const pt = getSvgCoords(e);
    setActiveStroke((prev) => (prev ? { ...prev, points: [...prev.points, pt] } : null));
  };

  const handlePointerUp = () => {
    if (!activeStroke) return;
    if (activeStroke.points.length > 1) {
      setStrokes((prev) => [...prev, activeStroke]);
    }
    setActiveStroke(null);
  };

  const specs = useMemo(
    () =>
      computeSloperSpecs(m, {
        kurtiStyle,
        flareMode,
        fabricWidthIn,
        anarkaliKalis,
      }),
    [m, kurtiStyle, flareMode, fabricWidthIn, anarkaliKalis]
  );

  const steps = useMemo(
    () =>
      buildLineByLineSteps(block, m, specs, unit, {
        seamAllowance,
        kurtiStyle,
        flareMode,
        anarkaliKalis,
      }),
    [block, m, specs, unit, seamAllowance, kurtiStyle, flareMode, anarkaliKalis]
  );

  const currentStepInfo = steps[Math.max(0, Math.min(steps.length - 1, activeStep - 1))] || steps[0];
  const activeMeta = BLOCK_META.find((b) => b.id === block) || BLOCK_META[0];

  // Theme palette for SVG drafting sheet
  const pal = useMemo(() => {
    if (boardTheme === 'chalkboard') {
      return {
        bg: '#15382A',
        minorGrid: 'rgba(255,255,255,0.06)',
        majorGrid: 'rgba(255,255,255,0.13)',
        header: '#F6D365',
        headerSub: '#D1FAE5',
        primary: '#FFFFFF',
        secondary: '#7DD3FC',
        fillFront: 'rgba(255,255,255,0.09)',
        fillBack: 'rgba(125,211,252,0.09)',
        guide: '#F6D365',
        dart: '#FBBF24',
        cut: '#FF6B81',
        muted: '#D1FAE5',
        cardBg: 'rgba(12, 34, 25, 0.9)',
        cardBorder: '#F6D365',
      };
    }
    return {
      bg: '#FFFDF9',
      minorGrid: '#EFE5EB',
      majorGrid: '#DECED8',
      header: '#A50050',
      headerSub: '#475569',
      primary: '#A50050',
      secondary: '#181818',
      fillFront: 'rgba(165, 0, 80, 0.08)',
      fillBack: 'rgba(24, 24, 24, 0.06)',
      guide: '#B45309',
      dart: '#C28B0B',
      cut: '#E11D48',
      muted: '#334155',
      cardBg: '#FFFFFF',
      cardBorder: '#D4A017',
    };
  }, [boardTheme]);

  const handleDownloadSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svg);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IFDA-Sloper-${block}-${activeSize}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${activeMeta.short} Pattern Sheet (SVG)!`);
  };

  const handleSaveToPortfolio = async () => {
    const svg = svgRef.current;
    if (!svg || savingPortfolio) return;
    setSavingPortfolio(true);
    try {
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svg);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      const pngBlob = await new Promise<Blob | null>((resolve) => {
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1200;
          canvas.height = 920;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = pal.bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((b) => resolve(b), 'image/png', 0.92);
        };
        img.onerror = () => resolve(null);
        img.src = svgUrl;
      });
      URL.revokeObjectURL(svgUrl);

      let uploadedUrl = '';
      if (pngBlob) {
        const file = new File([pngBlob], `ifda-sloper-${block}-${Date.now()}.png`, {
          type: 'image/png',
        });
        const cloudName = instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME;
        const uploadPreset =
          instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET;
        uploadedUrl = await uploadToCloudinary(file, cloudName, uploadPreset, 'image');
      }

      const ok = await addPortfolioWork({
        title: `${activeMeta.label} (${activeSize})`,
        category: 'Pattern Making',
        season: 'IFDA Sloper Studio',
        fabricNote: `Bust ${fmtVal(m.bust, unit)} · Waist ${fmtVal(m.waist, unit)} · Hip ${fmtVal(m.hip, unit)} · Seam ${fmtVal(seamAllowance, unit)}`,
        image: uploadedUrl || '/logo-ifda-source.png',
      });
      if (ok) {
        showToast('Pattern sheet saved to your IFDA Fashion Portfolio!');
      }
    } catch {
      showToast('Could not upload pattern sheet right now. Try Download SVG instead.');
    } finally {
      setSavingPortfolio(false);
    }
  };

  // Relevant custom measurement fields for the active outfit
  const activeInputs: { key: keyof BodyMeasurements; label: string; min: number; max: number }[] =
    useMemo(() => {
      switch (block) {
        case 'kurti':
          return [
            { key: 'kurtiLength', label: 'Kurti Length', min: 28, max: 54 },
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 54 },
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'hip', label: 'Hip', min: 30, max: 58 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 20 },
            { key: 'hemWidth', label: 'Daman / Hem (Quarter)', min: 8.5, max: 20 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 3, max: 10 },
            { key: 'backNeckDepth', label: 'Back Neck Depth', min: 1.5, max: 9 },
          ];
        case 'anarkali':
          return [
            { key: 'gownLength', label: 'Full Anarkali Length', min: 42, max: 62 },
            { key: 'bodiceLength', label: 'Upper Choli Length', min: 12, max: 18 },
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 54 },
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 20 },
            { key: 'hemWidth', label: 'Flare Scale Factor', min: 8, max: 18 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 3.5, max: 10 },
          ];
        case 'princess':
          return [
            { key: 'bust', label: 'Full Bust', min: 28, max: 52 },
            { key: 'underbust', label: 'Underbust', min: 24, max: 46 },
            { key: 'waist', label: 'Blouse Waist', min: 22, max: 46 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 19 },
            { key: 'bodiceLength', label: 'Blouse Length', min: 12, max: 19 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 4, max: 11 },
          ];
        case 'bodice':
          return [
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 52 },
            { key: 'waist', label: 'Waist', min: 22, max: 46 },
            { key: 'shoulder', label: 'Shoulder Width', min: 12, max: 20 },
            { key: 'bodiceLength', label: 'Bodice Length', min: 12, max: 22 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 3, max: 10 },
            { key: 'backNeckDepth', label: 'Back Neck Depth', min: 1.5, max: 10 },
          ];
        case 'sleeve':
          return [
            { key: 'bust', label: 'Bust (for Armhole)', min: 28, max: 52 },
            { key: 'sleeveLength', label: 'Sleeve Length', min: 4, max: 26 },
            { key: 'bicep', label: 'Upper Arm / Bicep', min: 9, max: 20 },
            { key: 'wrist', label: 'Mohri / Wrist Opening', min: 5.5, max: 16 },
          ];
        case 'lehenga':
          return [
            { key: 'waist', label: 'Waist Round', min: 22, max: 48 },
            { key: 'hip', label: 'Hip Round', min: 32, max: 56 },
            { key: 'skirtLength', label: 'Lehenga / Skirt Length', min: 18, max: 48 },
          ];
        case 'salwar':
          return [
            { key: 'trouserLength', label: 'Full Salwar Length', min: 32, max: 46 },
            { key: 'hip', label: 'Hip Round (Belt & Aasan)', min: 30, max: 56 },
            { key: 'waist', label: 'Waist Round', min: 22, max: 48 },
            { key: 'hemWidth', label: 'Poncha / Mohri Width', min: 6, max: 14 },
          ];
        case 'trouser':
          return [
            { key: 'trouserLength', label: 'Outseam Length', min: 30, max: 46 },
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'hip', label: 'Hip', min: 32, max: 56 },
            { key: 'hemWidth', label: 'Bottom Hem (Half)', min: 6.5, max: 22 },
          ];
        case 'shirt':
          return [
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 54 },
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 21 },
            { key: 'bodiceLength', label: 'Waist Drop (Length Ref)', min: 13, max: 20 },
            { key: 'neckDepth', label: 'Collar Front Drop', min: 2.5, max: 6 },
          ];
        case 'frock':
          return [
            { key: 'gownLength', label: 'Full Gown / Frock Length', min: 34, max: 62 },
            { key: 'bodiceLength', label: 'Upper Yoke Length', min: 11, max: 18 },
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 54 },
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 20 },
            { key: 'hemWidth', label: 'Skirt Flare Factor', min: 9, max: 20 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 3, max: 10 },
          ];
      }
    }, [block]);

  // Progressive Line-by-Line Parametric CAD Renderer for all 10 outfits (viewBox 600x460, zero overlap)
  const renderPatternSvg = () => {
    const step = activeStep;
    const saPx = seamAllowance > 0 ? Math.max(5, seamAllowance * 10) : 0;

    // 1. KURTI / KAMEEZ (Front + Back side by side)
    if (block === 'kurti') {
      const yTop = 54;
      const maxH = 352;
      const scY = Math.min(8.4, maxH / Math.max(30, m.kurtiLength));
      const scX = 11.2;
      const lenPx = m.kurtiLength * scY;
      const ahY = yTop + specs.armholeDepth * scY;
      const waistY = yTop + specs.waistDrop * scY;
      const hipY = yTop + specs.hipDrop * scY;
      const hemY = yTop + lenPx;

      const nkW = Math.min(48, specs.neckWidth * scX);
      const nkDF = Math.min(ahY - yTop - 10, m.neckDepth * scY * 0.95);
      const nkDB = Math.min(ahY - yTop - 18, m.backNeckDepth * scY * 0.95);
      const shW = Math.min(110, specs.halfShoulder * scX);
      const shDrop = specs.shoulderSlope * scY;
      const bustW = Math.min(148, specs.kurtiBust * scX);
      const waistW = Math.min(142, specs.kurtiWaist * scX);
      const hipW = Math.min(156, specs.kurtiHip * scX);
      const hemW = Math.min(176, specs.kurtiHem * scX);

      const xF = 64;
      const xB = 382;

      const frontContour = `M ${xF} ${yTop + nkDF} Q ${xF + nkW * 0.85} ${yTop + nkDF} ${xF + nkW} ${yTop} L ${xF + shW} ${yTop + shDrop} Q ${xF + shW - 10} ${yTop + (ahY - yTop) * 0.72} ${xF + bustW} ${ahY} Q ${xF + waistW + 2} ${waistY} ${xF + waistW} ${waistY} Q ${xF + hipW} ${(waistY + hipY) * 0.55} ${xF + hipW} ${hipY} L ${xF + hemW} ${hemY} L ${xF} ${hemY} Z`;

      const backContour = `M ${xB} ${yTop + nkDB} Q ${xB + nkW * 0.8} ${yTop + nkDB} ${xB + nkW} ${yTop} L ${xB + shW} ${yTop + shDrop} Q ${xB + shW - 4} ${yTop + (ahY - yTop) * 0.65} ${xB + bustW} ${ahY} Q ${xB + waistW + 2} ${waistY} ${xB + waistW} ${waistY} Q ${xB + hipW} ${(waistY + hipY) * 0.55} ${xB + hipW} ${hipY} L ${xB + hemW} ${hemY} L ${xB} ${hemY} Z`;

      const cutOffset = Math.max(6, saPx);
      const frontCut = `M ${xF} ${yTop + nkDF - 4} Q ${xF + nkW * 0.85} ${yTop + nkDF - 4} ${xF + nkW} ${yTop - 5} L ${xF + shW + 4} ${yTop + shDrop - 4} Q ${xF + shW - 4} ${yTop + (ahY - yTop) * 0.7} ${xF + bustW + cutOffset} ${ahY} L ${xF + waistW + cutOffset} ${waistY} L ${xF + hipW + cutOffset} ${hipY} L ${xF + hemW + cutOffset} ${hemY + 9} L ${xF} ${hemY + 9}`;
      const backCut = `M ${xB} ${yTop + nkDB - 4} Q ${xB + nkW * 0.8} ${yTop + nkDB - 4} ${xB + nkW} ${yTop - 5} L ${xB + shW + 4} ${yTop + shDrop - 4} Q ${xB + shW} ${yTop + (ahY - yTop) * 0.65} ${xB + bustW + cutOffset} ${ahY} L ${xB + waistW + cutOffset} ${waistY} L ${xB + hipW + cutOffset} ${hipY} L ${xB + hemW + cutOffset} ${hemY + 9} L ${xB} ${hemY + 9}`;

      return (
        <g>
          {/* Step 1: Fold Lines */}
          {step >= 1 && (
            <>
              <line x1={xF} y1={yTop} x2={xF} y2={hemY} stroke={pal.primary} strokeWidth={2.2} strokeDasharray="7 4" />
              <line x1={xB} y1={yTop} x2={xB} y2={hemY} stroke={pal.secondary} strokeWidth={2} strokeDasharray="7 4" />
              <text
                x={xF - 14}
                y={(yTop + hemY) / 2}
                textAnchor="middle"
                fontSize={9}
                fontWeight={700}
                fill={pal.muted}
                transform={`rotate(-90 ${xF - 14} ${(yTop + hemY) / 2})`}
              >
                FOLD LINE · LENGTH {fmtVal(m.kurtiLength, unit)}
              </text>
              <circle cx={xF} cy={yTop} r={3} fill={pal.guide} />
              <circle cx={xF} cy={hemY} r={3} fill={pal.guide} />
            </>
          )}

          {/* Step 2: Horizontal Bust / Waist / Hip / Hem Guidelines + Clean Center Gutter Callouts */}
          {step >= 2 && (
            <>
              {[
                { y: ahY, w: bustW, label: `Bust: ${fmtVal(specs.kurtiBust, unit)}` },
                { y: waistY, w: waistW, label: `Waist: ${fmtVal(specs.kurtiWaist, unit)}` },
                { y: hipY, w: hipW, label: `Hip: ${fmtVal(specs.kurtiHip, unit)}` },
                { y: hemY, w: hemW, label: `Hem: ${fmtVal(specs.kurtiHem, unit)}` },
              ].map((g) => (
                <g key={g.label}>
                  <line x1={xF} y1={g.y} x2={xF + g.w} y2={g.y} stroke={pal.guide} strokeWidth={1.2} strokeDasharray="4 3" />
                  <line x1={xB} y1={g.y} x2={xB + g.w} y2={g.y} stroke={pal.guide} strokeWidth={1} strokeDasharray="4 3" opacity={0.55} />
                  <circle cx={xF + g.w} cy={g.y} r={2.6} fill={pal.guide} />
                  <text
                    x={312}
                    y={g.y + 3}
                    textAnchor="middle"
                    fontSize={9.2}
                    fontWeight={700}
                    fill={pal.guide}
                    fontFamily="monospace"
                  >
                    {g.label}
                  </text>
                </g>
              ))}
            </>
          )}

          {/* Step 3: Necklines & Shoulders */}
          {step >= 3 && (
            <>
              <path
                d={`M ${xF} ${yTop + nkDF} Q ${xF + nkW * 0.85} ${yTop + nkDF} ${xF + nkW} ${yTop} L ${xF + shW} ${yTop + shDrop}`}
                fill="none"
                stroke={pal.primary}
                strokeWidth={2.5}
              />
              <path
                d={`M ${xB} ${yTop + nkDB} Q ${xB + nkW * 0.8} ${yTop + nkDB} ${xB + nkW} ${yTop} L ${xB + shW} ${yTop + shDrop}`}
                fill="none"
                stroke={pal.secondary}
                strokeWidth={2.3}
              />
              <text x={xF + 4} y={yTop - 8} fontSize={8.5} fontWeight={700} fill={pal.muted} fontFamily="monospace">
                Sh: {fmtVal(specs.halfShoulder, unit)} · Nk: {fmtVal(m.neckDepth, unit)}
              </text>
              <text x={xB + 4} y={yTop - 8} fontSize={8.5} fontWeight={700} fill={pal.muted} fontFamily="monospace">
                Back Nk: {fmtVal(m.backNeckDepth, unit)}
              </text>
            </>
          )}

          {/* Step 4: Armhole Curves */}
          {step >= 4 && (
            <>
              <path
                d={`M ${xF + shW} ${yTop + shDrop} Q ${xF + shW - 10} ${yTop + (ahY - yTop) * 0.72} ${xF + bustW} ${ahY}`}
                fill="none"
                stroke={pal.primary}
                strokeWidth={2.5}
              />
              <path
                d={`M ${xB + shW} ${yTop + shDrop} Q ${xB + shW - 4} ${yTop + (ahY - yTop) * 0.65} ${xB + bustW} ${ahY}`}
                fill="none"
                stroke={pal.secondary}
                strokeWidth={2.3}
              />
            </>
          )}

          {/* Step 5: Complete Side Contours & Hemline */}
          {step >= 5 && (
            <>
              <path d={frontContour} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
              <path d={backContour} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.2} />
              {kurtiStyle === 'straight' && (
                <>
                  <circle cx={xF + hipW} cy={hipY} r={3.5} fill={pal.cut} />
                  <text x={xF + hipW - 44} y={hipY - 6} fontSize={8} fontWeight={700} fill={pal.cut}>
                    CHAK SLIT
                  </text>
                </>
              )}
              <line x1={xF + 24} y1={hipY + 24} x2={xF + 24} y2={hemY - 26} stroke={pal.muted} strokeWidth={1.1} />
              <text x={xF + 30} y={(hipY + hemY) / 2 + 3} fontSize={8} fill={pal.muted} fontFamily="monospace">
                GRAIN
              </text>
              <line x1={xB + 24} y1={hipY + 24} x2={xB + 24} y2={hemY - 26} stroke={pal.muted} strokeWidth={1.1} />
              <text x={xB + 30} y={(hipY + hemY) / 2 + 3} fontSize={8} fill={pal.muted} fontFamily="monospace">
                GRAIN
              </text>
            </>
          )}

          {/* Step 6: Outer Cutting Seam Allowance */}
          {step >= 6 && saPx > 0 && (
            <>
              <path d={frontCut} fill="none" stroke={pal.cut} strokeWidth={1.8} strokeDasharray="6 4" />
              <path d={backCut} fill="none" stroke={pal.cut} strokeWidth={1.6} strokeDasharray="6 4" />
            </>
          )}

          {/* Bottom Clean Piece Labels (never overlaps geometry) */}
          <text x={xF} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            FRONT KURTI ({kurtiStyle === 'aline' ? 'A-LINE' : 'STRAIGHT'} · CUT 1 ON FOLD)
          </text>
          <text x={xB} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BACK KURTI (CUT 1 ON FOLD)
          </text>
        </g>
      );
    }

    // 2. ANARKALI / KALIDAR GOWN (Upper Choli + Tapered Kali Panel)
    if (block === 'anarkali') {
      const yTop = 64;
      const choliSc = 13.5;
      const choliH = Math.min(235, m.bodiceLength * choliSc);
      const choliBustW = Math.min(145, specs.kurtiBust * 12);
      const choliWaistW = Math.min(135, specs.kurtiWaist * 12);
      const shW = Math.min(104, specs.halfShoulder * 12);
      const nkW = Math.min(44, specs.neckWidth * 12);
      const nkD = Math.min(72, m.neckDepth * 9);
      const ahD = Math.min(choliH * 0.56, specs.armholeDepth * 11.5);
      const xC = 66;

      const choliPath = `M ${xC} ${yTop + nkD} Q ${xC + nkW * 0.85} ${yTop + nkD} ${xC + nkW} ${yTop} L ${xC + shW} ${yTop + 12} Q ${xC + shW - 8} ${yTop + ahD * 0.7} ${xC + choliBustW} ${yTop + ahD} L ${xC + choliWaistW} ${yTop + choliH} L ${xC} ${yTop + choliH} Z`;

      // Kali panel on right
      const kaliCx = 445;
      const kaliTopY = 58;
      const kaliH = Math.min(346, specs.kaliLength * 8.4);
      const kaliTopHalf = Math.max(20, Math.min(52, specs.kaliTopWidth * 9));
      const kaliBotHalf = Math.max(54, Math.min(118, specs.kaliBottomWidth * 8.5));
      const kaliPath = `M ${kaliCx - kaliTopHalf} ${kaliTopY} L ${kaliCx + kaliTopHalf} ${kaliTopY} L ${kaliCx + kaliBotHalf} ${kaliTopY + kaliH - 12} Q ${kaliCx} ${kaliTopY + kaliH + 10} ${kaliCx - kaliBotHalf} ${kaliTopY + kaliH - 12} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <line x1={xC} y1={yTop} x2={xC} y2={yTop + choliH} stroke={pal.primary} strokeWidth={2.2} strokeDasharray="6 4" />
              <text
                x={xC - 14}
                y={yTop + choliH / 2}
                textAnchor="middle"
                fontSize={9}
                fontWeight={700}
                fill={pal.muted}
                transform={`rotate(-90 ${xC - 14} ${yTop + choliH / 2})`}
              >
                CHOLI FOLD · {fmtVal(m.bodiceLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={xC} y1={yTop + ahD} x2={xC + choliBustW} y2={yTop + ahD} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <line x1={xC} y1={yTop + choliH} x2={xC + choliWaistW} y2={yTop + choliH} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <text x={xC + choliBustW + 8} y={yTop + ahD + 3} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Bust {fmtVal(specs.kurtiBust, unit)}
              </text>
              <text x={xC + choliWaistW + 8} y={yTop + choliH + 3} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Waist {fmtVal(specs.kurtiWaist, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <path d={choliPath} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
              <path
                d={`M ${xC + choliWaistW * 0.42 - 8} ${yTop + choliH} L ${xC + choliWaistW * 0.42} ${yTop + ahD + 22} L ${xC + choliWaistW * 0.42 + 8} ${yTop + choliH}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={1.6}
              />
            </>
          )}

          {step >= 4 && (
            <>
              <line x1={kaliCx} y1={kaliTopY} x2={kaliCx} y2={kaliTopY + kaliH} stroke={pal.secondary} strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={kaliCx + 8} y={kaliTopY + kaliH * 0.48} fontSize={9} fontWeight={700} fill={pal.secondary} fontFamily="monospace">
                Kali Len: {fmtVal(specs.kaliLength, unit)}
              </text>
            </>
          )}

          {step >= 5 && (
            <>
              <path d={kaliPath} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.4} />
              <text x={kaliCx} y={kaliTopY - 8} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Top: {fmtVal(specs.kaliTopWidth, unit)}
              </text>
              <text x={kaliCx} y={kaliTopY + kaliH + 20} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Bottom Flare: {fmtVal(specs.kaliBottomWidth, unit)}
              </text>
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <path d={choliPath} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.1} strokeDasharray="6 4" opacity={0.45} />
              <path d={kaliPath} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.1} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={xC} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            UPPER CHOLI (CUT 2 FOLD)
          </text>
          <text x={356} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            KALI PANEL (CUT {anarkaliKalis} KALIS)
          </text>
        </g>
      );
    }

    // 3. PRINCESS CUT BLOUSE
    if (block === 'princess') {
      const sc = 16.5;
      const bw = Math.min(185, specs.qBust * sc);
      const len = Math.min(310, m.bodiceLength * sc);
      const shW = Math.min(142, specs.halfShoulder * sc);
      const ahD = Math.min(len * 0.56, specs.armholeDepth * sc);
      const nkW = Math.min(54, specs.neckWidth * sc);
      const nkD = Math.min(len * 0.45, m.neckDepth * sc * 0.72);
      const cfW = Math.max(66, Math.min(96, (m.bust / 10) * sc));
      const apexY = Math.min(len - 46, specs.apexDepth * sc);

      const x1 = 84;
      const yT = 66;
      const centerPanel = `M ${x1} ${yT + nkD} Q ${x1 + nkW * 0.88} ${yT + nkD} ${x1 + nkW} ${yT} L ${x1 + cfW * 0.94} ${yT + 8} Q ${x1 + cfW + 16} ${yT + apexY} ${x1 + cfW - 8} ${yT + len} L ${x1} ${yT + len} Z`;
      const x2 = 304;
      const sideW = Math.max(96, bw - cfW + 46);
      const sidePanel = `M ${x2 + 12} ${yT + 14} L ${x2 + Math.max(54, shW - cfW + 34)} ${yT + 20} Q ${x2 + Math.max(46, shW - cfW + 26)} ${yT + ahD * 0.7} ${x2 + sideW} ${yT + ahD} L ${x2 + sideW - 18} ${yT + len} L ${x2 + 2} ${yT + len} Q ${x2 + 28} ${yT + apexY} ${x2 + 12} ${yT + 14} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <line x1={x1} y1={yT} x2={x1} y2={yT + len} stroke={pal.primary} strokeWidth={2.2} strokeDasharray="6 4" />
              <text
                x={x1 - 14}
                y={yT + len / 2}
                textAnchor="middle"
                fontSize={9}
                fontWeight={700}
                fill={pal.muted}
                transform={`rotate(-90 ${x1 - 14} ${yT + len / 2})`}
              >
                BLOUSE FOLD · {fmtVal(m.bodiceLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={x1} y1={yT + apexY} x2={x2 + sideW + 10} y2={yT + apexY} stroke={pal.guide} strokeWidth={1.2} strokeDasharray="4 3" />
              <circle cx={x1 + cfW + 5} cy={yT + apexY} r={3.5} fill={pal.guide} />
              <text x={x2 + sideW + 16} y={yT + apexY + 3} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Apex {fmtVal(specs.apexDepth, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <path
              d={`M ${x1} ${yT + nkD} Q ${x1 + nkW * 0.88} ${yT + nkD} ${x1 + nkW} ${yT} L ${x1 + cfW * 0.94} ${yT + 8}`}
              fill="none"
              stroke={pal.primary}
              strokeWidth={2.5}
            />
          )}

          {step >= 4 && (
            <>
              <path
                d={`M ${x1 + cfW * 0.94} ${yT + 8} Q ${x1 + cfW + 16} ${yT + apexY} ${x1 + cfW - 8} ${yT + len}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={2.4}
              />
              <path
                d={`M ${x2 + 12} ${yT + 14} Q ${x2 + 28} ${yT + apexY} ${x2 + 2} ${yT + len}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={2.4}
              />
              <text x={242} y={yT + len - 24} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.dart} fontFamily="monospace">
                Dart: {fmtVal(Math.max(1, (m.bust - m.underbust) / 4), unit)}
              </text>
            </>
          )}

          {step >= 5 && (
            <>
              <path d={centerPanel} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
              <path d={sidePanel} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.4} />
              <line x1={x1 + cfW + 2} y1={yT + apexY} x2={x1 + cfW + 12} y2={yT + apexY} stroke={pal.guide} strokeWidth={2.2} />
              <line x1={x2 + 10} y1={yT + apexY} x2={x2 + 20} y2={yT + apexY} stroke={pal.guide} strokeWidth={2.2} />
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <path d={centerPanel} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.15} strokeDasharray="6 4" opacity={0.45} />
              <path d={sidePanel} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.15} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={x1} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            PANEL 1: CENTER FRONT (CUT 1 FOLD)
          </text>
          <text x={x2} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            PANEL 2: SIDE PRINCESS (CUT 2 MIRROR)
          </text>
        </g>
      );
    }

    // 4. BASIC BODICE / SAREE BLOUSE (Clean non-overlapping labels!)
    if (block === 'bodice') {
      const sc = 16;
      const bw = Math.min(168, specs.qBust * sc);
      const ww = Math.min(158, specs.qWaist * sc);
      const len = Math.min(295, m.bodiceLength * sc);
      const shW = Math.min(130, specs.halfShoulder * sc);
      const ahD = Math.min(len * 0.56, specs.armholeDepth * sc);
      const nkW = Math.min(52, specs.neckWidth * sc);
      const nkDF = Math.min(len * 0.42, m.neckDepth * sc * 0.65);
      const nkDB = Math.min(len * 0.34, m.backNeckDepth * sc * 0.65);
      const apexY = Math.min(len - 34, specs.apexDepth * sc);
      const dartX = Math.max(nkW + 18, bw * 0.48);

      const xF = 64;
      const xB = 368;
      const yTop = 74;

      const frontPath = `M ${xF} ${yTop + nkDF} Q ${xF + nkW * 0.85} ${yTop + nkDF} ${xF + nkW} ${yTop} L ${xF + shW} ${yTop + 14} Q ${xF + shW - 8} ${yTop + ahD * 0.68} ${xF + bw} ${yTop + ahD} L ${xF + ww} ${yTop + len} L ${xF} ${yTop + len} Z`;
      const backPath = `M ${xB} ${yTop + nkDB} Q ${xB + nkW * 0.8} ${yTop + nkDB} ${xB + nkW} ${yTop} L ${xB + shW} ${yTop + 12} Q ${xB + shW - 4} ${yTop + ahD * 0.62} ${xB + bw - 6} ${yTop + ahD} L ${xB + ww - 4} ${yTop + len} L ${xB} ${yTop + len} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <line x1={xF} y1={yTop} x2={xF} y2={yTop + len} stroke={pal.primary} strokeWidth={2.2} strokeDasharray="6 4" />
              <line x1={xB} y1={yTop} x2={xB} y2={yTop + len} stroke={pal.secondary} strokeWidth={2} strokeDasharray="6 4" />
              <text
                x={xF - 14}
                y={yTop + len / 2}
                textAnchor="middle"
                fontSize={9}
                fontWeight={700}
                fill={pal.muted}
                transform={`rotate(-90 ${xF - 14} ${yTop + len / 2})`}
              >
                LENGTH {fmtVal(m.bodiceLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={xF} y1={yTop + ahD} x2={xF + bw} y2={yTop + ahD} stroke={pal.guide} strokeWidth={1.2} strokeDasharray="4 3" />
              <line x1={xF} y1={yTop + len} x2={xF + ww} y2={yTop + len} stroke={pal.guide} strokeWidth={1.2} strokeDasharray="4 3" />
              {/* Labels placed cleanly in center gutter (x=296) — ZERO overlap with grainline */}
              <text x={296} y={yTop + ahD + 3} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                ¼ Bust: {fmtVal(specs.qBust, unit)}
              </text>
              <text x={296} y={yTop + len + 3} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                ¼ Waist: {fmtVal(specs.qWaist, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <path
                d={`M ${xF} ${yTop + nkDF} Q ${xF + nkW * 0.85} ${yTop + nkDF} ${xF + nkW} ${yTop} L ${xF + shW} ${yTop + 14}`}
                fill="none"
                stroke={pal.primary}
                strokeWidth={2.4}
              />
              <path
                d={`M ${xB} ${yTop + nkDB} Q ${xB + nkW * 0.8} ${yTop + nkDB} ${xB + nkW} ${yTop} L ${xB + shW} ${yTop + 12}`}
                fill="none"
                stroke={pal.secondary}
                strokeWidth={2.2}
              />
              <text x={xF} y={yTop - 10} fontSize={8.8} fontWeight={700} fill={pal.muted} fontFamily="monospace">
                Sh: {fmtVal(specs.halfShoulder, unit)} · Front Nk: {fmtVal(m.neckDepth, unit)}
              </text>
              <text x={xB} y={yTop - 10} fontSize={8.8} fontWeight={700} fill={pal.muted} fontFamily="monospace">
                Back Nk: {fmtVal(m.backNeckDepth, unit)}
              </text>
            </>
          )}

          {step >= 4 && (
            <>
              <path d={frontPath} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
              <path d={backPath} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.2} />
            </>
          )}

          {step >= 5 && (
            <>
              <path
                d={`M ${xF + dartX - 10} ${yTop + len} L ${xF + dartX} ${yTop + apexY} L ${xF + dartX + 10} ${yTop + len}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={1.8}
              />
              <path
                d={`M ${xF + bw - 3} ${yTop + ahD + 22} L ${xF + dartX + 8} ${yTop + apexY} L ${xF + bw - 6} ${yTop + ahD + 38}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={1.5}
                strokeDasharray="3 2"
              />
              <circle cx={xF + dartX} cy={yTop + apexY} r={3.2} fill={pal.guide} />
              <path
                d={`M ${xB + dartX - 8} ${yTop + len} L ${xB + dartX} ${yTop + ahD + 12} L ${xB + dartX + 8} ${yTop + len}`}
                fill="none"
                stroke={pal.dart}
                strokeWidth={1.8}
              />
              {/* Clean vertical grainline away from darts & callouts */}
              <line x1={xF + 22} y1={yTop + nkDF + 18} x2={xF + 22} y2={yTop + len - 22} stroke={pal.muted} strokeWidth={1.1} />
              <text
                x={xF + 32}
                y={yTop + len - 42}
                fontSize={8}
                fill={pal.muted}
                fontFamily="monospace"
              >
                GRAIN
              </text>
              <line x1={xB + 22} y1={yTop + nkDB + 26} x2={xB + 22} y2={yTop + len - 22} stroke={pal.muted} strokeWidth={1.1} />
              <text
                x={xB + 32}
                y={yTop + len - 42}
                fontSize={8}
                fill={pal.muted}
                fontFamily="monospace"
              >
                GRAIN
              </text>
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <path d={frontPath} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.15} strokeDasharray="6 4" opacity={0.45} />
              <path d={backPath} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.15} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={xF} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            FRONT BODICE (CUT ON FOLD)
          </text>
          <text x={xB} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BACK BODICE (ZIPPER / FOLD)
          </text>
        </g>
      );
    }

    // 5. SLEEVE SLOPER
    if (block === 'sleeve') {
      const cx = 276;
      const yTop = 58;
      const len = Math.min(342, Math.max(120, m.sleeveLength * 13.5));
      const capH = Math.min(len * 0.44, specs.capHeight * 14.5);
      const halfBicep = Math.min(176, (specs.halfBicep + 0.75) * 18.5);
      const halfWrist = Math.min(halfBicep - 10, (specs.halfWrist + 0.35) * 18.5);
      const elbowY = yTop + capH + (len - capH) * 0.48;

      const backCap = `M ${cx} ${yTop} C ${cx + halfBicep * 0.48} ${yTop}, ${cx + halfBicep * 0.72} ${yTop + capH * 0.92}, ${cx + halfBicep} ${yTop + capH}`;
      const frontCap = `M ${cx} ${yTop} C ${cx - halfBicep * 0.44} ${yTop}, ${cx - halfBicep * 0.78} ${yTop + capH * 0.84}, ${cx - halfBicep} ${yTop + capH}`;
      const fullSleeve = `${backCap} L ${cx + halfWrist} ${yTop + len} L ${cx - halfWrist} ${yTop + len} L ${cx - halfBicep} ${yTop + capH} C ${cx - halfBicep * 0.78} ${yTop + capH * 0.84}, ${cx - halfBicep * 0.44} ${yTop}, ${cx} ${yTop} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <line x1={cx} y1={yTop} x2={cx} y2={yTop + len} stroke={pal.primary} strokeWidth={1.8} strokeDasharray="6 4" />
              <circle cx={cx} cy={yTop} r={3.2} fill={pal.guide} />
              <text x={cx + 8} y={yTop + 14} fontSize={9} fontWeight={700} fill={pal.muted} fontFamily="monospace">
                Len: {fmtVal(m.sleeveLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={cx - halfBicep} y1={yTop + capH} x2={cx + halfBicep} y2={yTop + capH} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <line x1={cx - halfBicep * 0.85} y1={elbowY} x2={cx + halfBicep * 0.85} y2={elbowY} stroke={pal.guide} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
              <line x1={cx - halfWrist} y1={yTop + len} x2={cx + halfWrist} y2={yTop + len} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <text x={cx + halfBicep + 10} y={yTop + capH + 3} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Cap H: {fmtVal(specs.capHeight, unit)}
              </text>
              <text x={cx + halfBicep + 10} y={yTop + capH + 17} fontSize={8.5} fill={pal.muted} fontFamily="monospace">
                Bicep: {fmtVal(m.bicep, unit)}
              </text>
              <text x={cx + halfWrist + 12} y={yTop + len + 3} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Mohri: {fmtVal(m.wrist, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <path d={backCap} fill="none" stroke={pal.secondary} strokeWidth={2.5} />
              <line x1={cx + halfBicep * 0.62} y1={yTop + capH * 0.5} x2={cx + halfBicep * 0.68} y2={yTop + capH * 0.56} stroke={pal.guide} strokeWidth={2.2} />
              <line x1={cx + halfBicep * 0.67} y1={yTop + capH * 0.58} x2={cx + halfBicep * 0.73} y2={yTop + capH * 0.64} stroke={pal.guide} strokeWidth={2.2} />
            </>
          )}

          {step >= 4 && (
            <>
              <path d={frontCap} fill="none" stroke={pal.primary} strokeWidth={2.5} />
              <line x1={cx - halfBicep * 0.64} y1={yTop + capH * 0.56} x2={cx - halfBicep * 0.58} y2={yTop + capH * 0.62} stroke={pal.guide} strokeWidth={2.2} />
            </>
          )}

          {step >= 5 && (
            <path d={fullSleeve} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
          )}

          {step >= 6 && saPx > 0 && (
            <path d={fullSleeve} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.15} strokeDasharray="6 4" opacity={0.45} />
          )}

          <text x={cx - halfBicep} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            FRONT CAP (1 NOTCH)
          </text>
          <text x={cx + 12} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BACK CAP (2 NOTCHES · CUT 2)
          </text>
        </g>
      );
    }

    // 6. UMBRELLA LEHENGA / CIRCLE SKIRT
    if (block === 'lehenga') {
      const ox = 86;
      const oy = 392;
      const maxR = 308;
      const innerR = Math.max(48, Math.min(118, (specs.waistRadius / Math.max(1, specs.outerRadius)) * maxR * 2.2));
      const arcPath = `M ${ox + innerR} ${oy} L ${ox + maxR} ${oy} A ${maxR} ${maxR} 0 0 0 ${ox} ${oy - maxR} L ${ox} ${oy - innerR} A ${innerR} ${innerR} 0 0 1 ${ox + innerR} ${oy} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <circle cx={ox} cy={oy} r={4.5} fill={pal.guide} />
              <line x1={ox} y1={oy} x2={ox + maxR} y2={oy} stroke={pal.primary} strokeWidth={2} strokeDasharray="6 4" />
              <line x1={ox} y1={oy} x2={ox} y2={oy - maxR} stroke={pal.primary} strokeWidth={2} strokeDasharray="6 4" />
              <text x={ox - 12} y={oy + 14} fontSize={8.5} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                APEX (0,0)
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <path
                d={`M ${ox + innerR} ${oy} A ${innerR} ${innerR} 0 0 0 ${ox} ${oy - innerR}`}
                fill="none"
                stroke={pal.guide}
                strokeWidth={2.5}
              />
              <text x={ox + innerR + 8} y={oy + 16} fontSize={9.2} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Waist R = {fmtVal(specs.waistRadius, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <path d={arcPath} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
              <text x={ox + innerR + 20} y={oy - 10} fontSize={9.2} fontWeight={700} fill={pal.primary} fontFamily="monospace">
                Length: {fmtVal(m.skirtLength, unit)}
              </text>
            </>
          )}

          {step >= 4 && (
            <>
              <line
                x1={ox + innerR * 0.707}
                y1={oy - innerR * 0.707}
                x2={ox + maxR * 0.707}
                y2={oy - maxR * 0.707}
                stroke={pal.secondary}
                strokeWidth={1.6}
                strokeDasharray="5 4"
              />
              <text
                x={ox + (innerR + maxR) * 0.36}
                y={oy - (innerR + maxR) * 0.36 - 8}
                fontSize={9}
                fontWeight={700}
                fill={pal.secondary}
              >
                45° TRUE BIAS
              </text>
            </>
          )}

          {step >= 5 && (
            <>
              <rect x={392} y={62} width={182} height={116} rx={10} fill={pal.cardBg} stroke={pal.cardBorder} strokeWidth={1.4} />
              <text x={404} y={84} fontSize={10} fontWeight={800} fill={pal.guide}>
                UMBRELLA CUT MATH
              </text>
              <text x={404} y={102} fontSize={9} fill={pal.muted} fontFamily="monospace">
                Flare: {flareMode.toUpperCase()} CIRCLE
              </text>
              <text x={404} y={118} fontSize={9} fill={pal.muted} fontFamily="monospace">
                Waist R: {fmtVal(specs.waistRadius, unit)}
              </text>
              <text x={404} y={134} fontSize={9} fill={pal.muted} fontFamily="monospace">
                Outer R: {fmtVal(specs.outerRadius, unit)}
              </text>
              <text x={404} y={150} fontSize={9} fill={pal.primary} fontWeight={700} fontFamily="monospace">
                Fabric ({fabricWidthIn}&quot;): {specs.fabricMeters.toFixed(1)} m
              </text>
              <text x={404} y={166} fontSize={8.5} fill={pal.secondary} fontFamily="monospace">
                Belt: {fmtVal(m.waist + 2, unit)} × {fmtVal(3.5, unit)}
              </text>
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <path d={arcPath} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.1} strokeDasharray="6 4" opacity={0.45} />
          )}

          <text x={ox} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            UMBRELLA LEHENGA SECTOR ({flareMode.toUpperCase()})
          </text>
          <text x={392} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            EST. FABRIC: {specs.fabricMeters.toFixed(1)} METERS
          </text>
        </g>
      );
    }

    // 7. PATIALA / SIMPLE SALWAR
    if (block === 'salwar') {
      const beltX = 72;
      const beltY = 58;
      const beltW = 456;
      const beltH = 54;

      const bodyY = 148;
      const bodyH = Math.min(254, specs.salwarBodyLength * 7.2);
      const kundaX = 72;
      const kundaW = Math.max(78, Math.min(126, specs.kundaHalfWidth * 11));

      const kaliX = 276;
      const kaliTopW = 244;
      const aasanH = Math.min(bodyH * 0.45, specs.aasanDepth * 8.5);
      const kaliBotW = 34;

      const kaliPath = `M ${kaliX} ${bodyY} L ${kaliX + kaliTopW} ${bodyY} L ${kaliX + kaliTopW} ${bodyY + aasanH} L ${kaliX + kaliBotW} ${bodyY + bodyH} L ${kaliX} ${bodyY + bodyH} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <rect x={beltX} y={beltY} width={beltW} height={beltH} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.2} />
              <line x1={beltX} y1={beltY + 14} x2={beltX + beltW} y2={beltY + 14} stroke={pal.guide} strokeWidth={1.1} strokeDasharray="4 3" />
              <text x={beltX + 12} y={beltY + 34} fontSize={9.5} fontWeight={700} fill={pal.primary} fontFamily="monospace">
                WAIST BELT (CUT ON FOLD): {fmtVal(specs.beltWidthHalf, unit)} × {fmtVal(specs.beltHeight, unit)}
              </text>
              <text x={beltX + beltW - 10} y={beltY + 11} textAnchor="end" fontSize={8} fill={pal.guide}>
                NADA / ELASTIC CASING
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <rect x={kundaX} y={bodyY} width={kundaW} height={bodyH} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.2} />
              <text x={kundaX + kundaW / 2} y={bodyY + bodyH / 2 - 4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={pal.secondary}>
                KUNDA (CUT 2)
              </text>
              <text x={kundaX + kundaW / 2} y={bodyY + bodyH / 2 + 12} textAnchor="middle" fontSize={8.5} fill={pal.guide} fontFamily="monospace">
                Len: {fmtVal(specs.salwarBodyLength, unit)}
              </text>
              <text x={kundaX + kundaW / 2} y={bodyY + bodyH + 16} textAnchor="middle" fontSize={8.5} fill={pal.muted} fontFamily="monospace">
                Poncha: {fmtVal(m.hemWidth, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <line x1={kaliX} y1={bodyY} x2={kaliX + kaliTopW} y2={bodyY} stroke={pal.primary} strokeWidth={2} />
              <line x1={kaliX + kaliTopW} y1={bodyY} x2={kaliX + kaliTopW} y2={bodyY + aasanH} stroke={pal.guide} strokeWidth={2.4} />
              <circle cx={kaliX + kaliTopW} cy={bodyY + aasanH} r={3.5} fill={pal.guide} />
              <text x={kaliX + kaliTopW + 8} y={bodyY + aasanH / 2 + 4} fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Aasan {fmtVal(specs.aasanDepth, unit)}
              </text>
            </>
          )}

          {step >= 4 && (
            <>
              <path d={kaliPath} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.3} />
              <text x={kaliX + 92} y={bodyY + bodyH * 0.45} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={pal.primary}>
                SIDE KALI (CUT 4)
              </text>
            </>
          )}

          {step >= 5 && (
            <>
              <line x1={kaliX + 16} y1={bodyY - 12} x2={kaliX + kaliTopW - 16} y2={bodyY - 12} stroke={pal.dart} strokeWidth={1.6} strokeDasharray="3 3" />
              <text x={kaliX + kaliTopW / 2} y={bodyY - 18} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.dart}>
                PLEATS / CHUNNAT ZONE → JOIN TO BELT
              </text>
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <rect x={kundaX} y={bodyY} width={kundaW} height={bodyH} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
              <path d={kaliPath} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={kundaX} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BELT + 2 KUNDA PANELS
          </text>
          <text x={kaliX} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            4 SIDE KALIS · PONCHA {fmtVal(m.hemWidth, unit)}
          </text>
        </g>
      );
    }

    // 8. TROUSER / PALAZZO / PANT
    if (block === 'trouser') {
      const sc = 8.1;
      const len = Math.min(340, m.trouserLength * sc);
      const crD = Math.min(len * 0.36, specs.crotchDepth * sc);
      const kneeY = crD + (len - crD) * 0.45;
      const fW = Math.min(120, specs.qHip * sc * 1.05);
      const fExt = Math.min(36, specs.frontCrotchExt * sc * 1.45);
      const bExt = Math.min(54, specs.backCrotchExt * sc * 1.3);
      const hem = Math.min(fW + 24, Math.max(52, m.hemWidth * sc * 1.02));

      const xF = 68;
      const xB = 370;
      const yT = 64;

      const frontTrouser = `M ${xF + 14} ${yT} L ${xF + fW} ${yT} Q ${xF + fW + 4} ${yT + crD * 0.72} ${xF + fW + fExt} ${yT + crD} L ${xF + fW * 0.5 + hem * 0.5} ${yT + len} L ${xF + fW * 0.5 - hem * 0.5} ${yT + len} L ${xF} ${yT + crD} Q ${xF + 2} ${yT + crD * 0.4} ${xF + 14} ${yT} Z`;
      const backTrouser = `M ${xB + 10} ${yT - 10} L ${xB + fW + 8} ${yT} Q ${xB + fW + 10} ${yT + crD * 0.75} ${xB + fW + bExt + 8} ${yT + crD + 4} L ${xB + fW * 0.55 + hem * 0.55} ${yT + len} L ${xB + fW * 0.55 - hem * 0.55} ${yT + len} L ${xB} ${yT + crD} Q ${xB} ${yT + crD * 0.4} ${xB + 10} ${yT - 10} Z`;

      return (
        <g>
          {step >= 1 && (
            <>
              <line x1={xF + fW * 0.5} y1={yT} x2={xF + fW * 0.5} y2={yT + len} stroke={pal.primary} strokeWidth={1.4} strokeDasharray="6 4" />
              <line x1={xB + fW * 0.55} y1={yT - 8} x2={xB + fW * 0.55} y2={yT + len} stroke={pal.secondary} strokeWidth={1.4} strokeDasharray="6 4" />
              <text x={xF - 12} y={yT + len / 2} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.muted} transform={`rotate(-90 ${xF - 12} ${yT + len / 2})`}>
                OUTSEAM {fmtVal(m.trouserLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={xF} y1={yT + crD} x2={xF + fW + fExt} y2={yT + crD} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <line x1={xB} y1={yT + crD} x2={xB + fW + bExt + 8} y2={yT + crD} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              <line x1={xF + 10} y1={yT + kneeY} x2={xF + fW - 4} y2={yT + kneeY} stroke={pal.guide} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
              {/* Center gutter callouts */}
              <text x={294} y={yT + crD + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Crotch: {fmtVal(specs.crotchDepth, unit)}
              </text>
              <text x={294} y={yT + kneeY + 3} textAnchor="middle" fontSize={8.8} fill={pal.muted} fontFamily="monospace">
                ¼ Hip: {fmtVal(specs.qHip, unit)}
              </text>
              <text x={294} y={yT + len} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Hem: {fmtVal(m.hemWidth, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <path d={`M ${xF + fW} ${yT} Q ${xF + fW + 4} ${yT + crD * 0.72} ${xF + fW + fExt} ${yT + crD}`} fill="none" stroke={pal.primary} strokeWidth={2.6} />
              <path d={`M ${xB + fW + 8} ${yT} Q ${xB + fW + 10} ${yT + crD * 0.75} ${xB + fW + bExt + 8} ${yT + crD + 4}`} fill="none" stroke={pal.secondary} strokeWidth={2.6} />
            </>
          )}

          {step >= 4 && (
            <>
              <line x1={xB + 10} y1={yT - 10} x2={xB + fW + 8} y2={yT} stroke={pal.dart} strokeWidth={2.4} />
              <text x={xB + 6} y={yT - 16} fontSize={8.5} fontWeight={700} fill={pal.dart} fontFamily="monospace">
                +1&quot; BACK RISE LIFT
              </text>
            </>
          )}

          {step >= 5 && (
            <>
              <path d={frontTrouser} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.3} />
              <path d={backTrouser} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.3} />
            </>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <path d={frontTrouser} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.1} strokeDasharray="6 4" opacity={0.45} />
              <path d={backTrouser} fill="none" stroke={pal.cut} strokeWidth={saPx * 1.1} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={xF} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            FRONT LEG (CUT 2 · EXT +{fmtVal(specs.frontCrotchExt, unit)})
          </text>
          <text x={xB} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BACK LEG (CUT 2 · EXT +{fmtVal(specs.backCrotchExt, unit)})
          </text>
        </g>
      );
    }

    // 9. COLLARED SHIRT / WESTERN TOP
    if (block === 'shirt') {
      const yT = 62;
      const len = Math.min(328, specs.shirtLength * 11.4);
      const chestW = Math.min(148, specs.shirtBust * 12.2);
      const shW = Math.min(112, specs.halfShoulder * 12.2);
      const ahD = Math.min(len * 0.36, (specs.armholeDepth + 0.5) * 11.2);
      const nkW = Math.min(46, specs.neckWidth * 12);
      const nkDF = Math.min(54, Math.max(30, m.neckDepth * 9));
      const xF = 64;
      const xB = 266;
      const placketW = 18;

      const frontShirt = `M ${xF} ${yT + nkDF} L ${xF + placketW} ${yT + nkDF} Q ${xF + placketW + nkW * 0.85} ${yT + nkDF} ${xF + placketW + nkW} ${yT} L ${xF + placketW + shW} ${yT + 14} Q ${xF + placketW + shW - 8} ${yT + ahD * 0.72} ${xF + placketW + chestW} ${yT + ahD} L ${xF + placketW + chestW - 4} ${yT + len - 18} Q ${xF + placketW + chestW * 0.5} ${yT + len + 10} ${xF} ${yT + len} Z`;
      const backShirt = `M ${xB} ${yT + 14} Q ${xB + nkW * 0.8} ${yT + 14} ${xB + nkW} ${yT} L ${xB + shW} ${yT + 12} Q ${xB + shW - 4} ${yT + ahD * 0.65} ${xB + chestW} ${yT + ahD} L ${xB + chestW - 4} ${yT + len - 18} Q ${xB + chestW * 0.5} ${yT + len + 10} ${xB} ${yT + len} Z`;
      const yokeY = yT + 46;

      return (
        <g>
          {step >= 1 && (
            <>
              <rect x={xF} y={yT + nkDF} width={placketW} height={len - nkDF} fill={pal.fillBack} stroke={pal.guide} strokeWidth={1.3} strokeDasharray="4 3" />
              {[0.25, 0.45, 0.65, 0.85].map((r) => (
                <circle key={r} cx={xF + placketW / 2} cy={yT + len * r} r={2.4} fill={pal.guide} />
              ))}
              <text x={xF - 12} y={yT + len / 2} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.muted} transform={`rotate(-90 ${xF - 12} ${yT + len / 2})`}>
                PLACKET · LEN {fmtVal(specs.shirtLength, unit)}
              </text>
            </>
          )}

          {step >= 2 && (
            <>
              <line x1={xF + placketW} y1={yT + ahD} x2={xF + placketW + chestW} y2={yT + ahD} stroke={pal.guide} strokeWidth={1.2} strokeDasharray="4 3" />
              <text x={xF + placketW + 8} y={yT + ahD - 6} fontSize={8.8} fontWeight={700} fill={pal.guide} fontFamily="monospace">
                Chest: {fmtVal(specs.shirtBust, unit)}
              </text>
            </>
          )}

          {step >= 3 && (
            <>
              <line x1={xB} y1={yokeY} x2={xB + shW + 8} y2={yokeY} stroke={pal.dart} strokeWidth={1.8} strokeDasharray="5 3" />
              <text x={xB + 8} y={yokeY - 6} fontSize={8.5} fontWeight={700} fill={pal.dart}>
                BACK YOKE (3.5&quot;)
              </text>
            </>
          )}

          {step >= 4 && (
            <>
              <path d={frontShirt} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.3} />
              <path d={backShirt} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.2} />
            </>
          )}

          {step >= 5 && (
            <g>
              <rect x={448} y={88} width={122} height={26} rx={6} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2} />
              <text x={509} y={104} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.primary}>
                COLLAR STAND
              </text>
              <path d="M 448 152 L 566 152 L 574 196 L 448 190 Z" fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2} />
              <text x={509} y={175} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.secondary}>
                COLLAR FALL
              </text>
              <text x={509} y={214} textAnchor="middle" fontSize={8.5} fill={pal.guide} fontFamily="monospace">
                Len: {fmtVal(specs.collarLength, unit)}
              </text>
            </g>
          )}

          {step >= 6 && saPx > 0 && (
            <>
              <path d={frontShirt} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
              <path d={backShirt} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
            </>
          )}

          <text x={xF} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
            FRONT SHIRT (CUT 2)
          </text>
          <text x={xB} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
            BACK + YOKE (CUT 1 FOLD)
          </text>
          <text x={448} y={442} fontSize={10} fontWeight={800} fill={pal.guide}>
            2-PC COLLAR
          </text>
        </g>
      );
    }

    // 10. FLARED GOWN / WESTERN FROCK
    const yT = 62;
    const yokeH = Math.min(180, m.bodiceLength * 11);
    const yokeBustW = Math.min(138, specs.qBust * 12);
    const yokeWaistW = Math.min(126, specs.kurtiWaist * 12);
    const shW = Math.min(102, specs.halfShoulder * 12);
    const nkW = Math.min(44, specs.neckWidth * 12);
    const nkD = Math.min(64, m.neckDepth * 8.5);
    const ahD = Math.min(yokeH * 0.58, specs.armholeDepth * 10.5);
    const xY = 66;

    const yokePath = `M ${xY} ${yT + nkD} Q ${xY + nkW * 0.85} ${yT + nkD} ${xY + nkW} ${yT} L ${xY + shW} ${yT + 12} Q ${xY + shW - 8} ${yT + ahD * 0.72} ${xY + yokeBustW} ${yT + ahD} L ${xY + yokeWaistW} ${yT + yokeH} L ${xY} ${yT + yokeH} Z`;

    const xS = 286;
    const skirtH = Math.min(338, specs.frockSkirtLength * 8.4);
    const skirtWaistW = Math.min(168, yokeWaistW * 1.28);
    const skirtHemW = Math.min(266, specs.frockHemHalf * 11.5);
    const skirtPath = `M ${xS} ${yT} L ${xS + skirtWaistW} ${yT} L ${xS + skirtHemW} ${yT + skirtH - 18} Q ${xS + skirtHemW * 0.55} ${yT + skirtH + 8} ${xS} ${yT + skirtH} Z`;

    return (
      <g>
        {step >= 1 && (
          <>
            <line x1={xY} y1={yT} x2={xY} y2={yT + yokeH} stroke={pal.primary} strokeWidth={2.2} strokeDasharray="6 4" />
            <text x={xY - 14} y={yT + yokeH / 2} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={pal.muted} transform={`rotate(-90 ${xY - 14} ${yT + yokeH / 2})`}>
              YOKE {fmtVal(m.bodiceLength, unit)}
            </text>
          </>
        )}

        {step >= 2 && (
          <>
            <path d={yokePath} fill={pal.fillFront} stroke={pal.primary} strokeWidth={2.4} />
            <text x={xY} y={yT + yokeH + 18} fontSize={8.8} fontWeight={700} fill={pal.guide} fontFamily="monospace">
              Bust {fmtVal(specs.qBust, unit)} · Waist {fmtVal(specs.kurtiWaist, unit)}
            </text>
          </>
        )}

        {step >= 3 && (
          <>
            <line x1={xS} y1={yT} x2={xS} y2={yT + skirtH} stroke={pal.secondary} strokeWidth={2.2} strokeDasharray="6 4" />
            <text x={xS + 10} y={yT + skirtH * 0.5} fontSize={9} fontWeight={700} fill={pal.secondary} fontFamily="monospace">
              Skirt Drop: {fmtVal(specs.frockSkirtLength, unit)}
            </text>
          </>
        )}

        {step >= 4 && (
          <>
            <path d={skirtPath} fill={pal.fillBack} stroke={pal.secondary} strokeWidth={2.4} />
            <text x={xS + skirtHemW * 0.5} y={yT + skirtH + 18} textAnchor="middle" fontSize={9} fontWeight={700} fill={pal.guide} fontFamily="monospace">
              Half Flare Hem: {fmtVal(specs.frockHemHalf, unit)}
            </text>
          </>
        )}

        {step >= 5 && (
          <>
            <line x1={xS + 10} y1={yT - 9} x2={xS + skirtWaistW - 8} y2={yT - 9} stroke={pal.dart} strokeWidth={1.6} strokeDasharray="3 3" />
            <text x={xS + skirtWaistW / 2} y={yT - 15} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={pal.dart}>
              GATHERS / BOX PLEATS
            </text>
            <circle cx={xS + skirtHemW} cy={yT + skirtH - 18} r={3.5} fill={pal.guide} />
            <text x={xS + skirtHemW - 4} y={yT + skirtH - 26} textAnchor="end" fontSize={8.2} fontWeight={700} fill={pal.guide}>
              +1&quot; ANTI-DIP LIFT
            </text>
          </>
        )}

        {step >= 6 && saPx > 0 && (
          <>
            <path d={yokePath} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
            <path d={skirtPath} fill="none" stroke={pal.cut} strokeWidth={saPx} strokeDasharray="6 4" opacity={0.45} />
          </>
        )}

        <text x={xY} y={442} fontSize={10} fontWeight={800} fill={pal.primary}>
          UPPER FITTED YOKE (CUT 2)
        </text>
        <text x={xS} y={442} fontSize={10} fontWeight={800} fill={pal.secondary}>
          FLARED SKIRT PANEL (CUT 2 FOLD)
        </text>
      </g>
    );
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-12">
      <SubPageHeader
        title="Sloper — Pattern Studio"
        rightAction={
          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-lg bg-[#F4EEF1] p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setUnit('in')}
                className={`px-2 py-1 rounded-md transition ${
                  unit === 'in' ? 'bg-[#A50050] text-white' : 'text-[#555]'
                }`}
              >
                IN
              </button>
              <button
                type="button"
                onClick={() => setUnit('cm')}
                className={`px-2 py-1 rounded-md transition ${
                  unit === 'cm' ? 'bg-[#A50050] text-white' : 'text-[#555]'
                }`}
              >
                CM
              </button>
            </div>
          </div>
        }
      />

      <div className="px-3 sm:px-5 pt-3.5 space-y-3.5">
        {/* All 10 Outfits Selector Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {BLOCK_META.map((item) => {
            const active = block === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectBlock(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#A50050] text-white shadow-sm'
                    : 'bg-white border border-black/10 text-[#181818] hover:border-[#A50050]/40'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                {item.short}
              </button>
            );
          })}
        </div>

        {/* Main Workspace: Left Line-by-Line CAD Board + Right Custom Sizes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: CAD Drafting Sheet + Line-by-Line Player */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="bg-white rounded-2xl border border-black/[0.08] shadow-xs overflow-hidden">
              {/* Board Header */}
              <div className="px-4 py-3 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9]">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#181818] flex items-center gap-1.5">
                    <Ruler className="w-4 h-4 text-[#A50050]" />
                    {activeMeta.label}
                  </p>
                  <p className="text-[11px] text-[#666]">{activeMeta.desc}</p>
                </div>

                {/* Board Theme + Sketch Controls */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      setBoardTheme((prev) => (prev === 'chalkboard' ? 'blueprint' : 'chalkboard'))
                    }
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#FAF7F9] border border-black/10 text-[#181818] hover:border-[#A50050]/40 flex items-center gap-1"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#A50050]" />
                    {boardTheme === 'chalkboard' ? 'Chalkboard' : 'Blueprint'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSketchMode((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition ${
                      sketchMode
                        ? 'bg-[#A50050] text-white'
                        : 'bg-[#F9E4EF] text-[#A50050] hover:bg-[#F5D3E6]'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {sketchMode ? 'Chalk ON' : 'Mark'}
                  </button>
                  {strokes.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                        aria-label="Undo mark"
                        className="p-1.5 rounded-lg bg-[#FAF7F9] border border-black/10 text-[#444]"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setStrokes([])}
                        aria-label="Clear marks"
                        className="p-1.5 rounded-lg bg-[#FAF7F9] border border-black/10 text-red-600"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Line-by-Line Progressive Control Bar */}
              <div className="px-3.5 py-2.5 bg-[#FAF7F9] border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlayLineByLine}
                    className="px-3 py-1.5 rounded-lg bg-[#A50050] hover:bg-[#840040] text-white text-[11px] font-bold flex items-center gap-1.5"
                  >
                    {isAutoPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Play Line-by-Line
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={activeStep <= 1}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStep((s) => Math.max(1, s - 1));
                    }}
                    className="p-1.5 rounded-lg bg-white border border-black/10 text-[#181818] disabled:opacity-35"
                    aria-label="Previous line"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-extrabold text-[#181818] tabular-nums px-1">
                    Line {activeStep} / 6
                  </span>
                  <button
                    type="button"
                    disabled={activeStep >= 6}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStep((s) => Math.min(6, s + 1));
                    }}
                    className="p-1.5 rounded-lg bg-white border border-black/10 text-[#181818] disabled:opacity-35"
                    aria-label="Next line"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStep(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      activeStep < 6
                        ? 'bg-[#181818] text-white'
                        : 'bg-white border border-black/10 text-[#555]'
                    }`}
                  >
                    Step 1 Start
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setActiveStep(6);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      activeStep === 6
                        ? 'bg-[#181818] text-white'
                        : 'bg-white border border-black/10 text-[#555]'
                    }`}
                  >
                    Full Draft
                  </button>
                </div>
              </div>

              {sketchMode && (
                <div className="px-4 py-2 bg-[#FFF6FA] border-b border-[#A50050]/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#A50050]">
                    Draw directly on board to mark custom necklines, pleats or darts:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {CHALK_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setChalkColor(c.hex)}
                        aria-label={c.label}
                        className={`w-5 h-5 rounded-full border-2 transition ${
                          chalkColor === c.hex ? 'border-[#A50050] scale-110' : 'border-black/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Scaled Drafting SVG (Chalkboard Wooden Frame or Blueprint Grid) */}
              <div
                className={`p-2 sm:p-3 ${
                  boardTheme === 'chalkboard' ? 'bg-[#8A613B]' : 'bg-[#FFFDF9]'
                }`}
              >
                <svg
                  ref={svgRef}
                  viewBox="0 0 600 460"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className={`w-full h-auto rounded-lg select-none ${
                    boardTheme === 'chalkboard'
                      ? 'border-2 border-[#6B4828] shadow-inner'
                      : 'border border-[#D4A017]/35'
                  } ${sketchMode ? 'cursor-crosshair touch-none' : ''}`}
                >
                  <defs>
                    <pattern id="sloperMinorGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke={pal.minorGrid} strokeWidth="0.7" />
                    </pattern>
                    <pattern id="sloperMajorGrid" width="100" height="100" patternUnits="userSpaceOnUse">
                      <rect width="100" height="100" fill="url(#sloperMinorGrid)" />
                      <path d="M 100 0 L 0 0 0 100" fill="none" stroke={pal.majorGrid} strokeWidth="1.1" />
                    </pattern>
                  </defs>

                  <rect width="600" height="460" fill={pal.bg} />
                  <rect width="600" height="460" fill="url(#sloperMajorGrid)" />

                  {/* Sheet Header Stamps */}
                  <text
                    x={18}
                    y={24}
                    fontSize={10}
                    fontWeight={800}
                    fill={pal.header}
                    letterSpacing="1"
                  >
                    IFDA SLOPER CAD · {activeMeta.short.toUpperCase()} · {activeSize.toUpperCase()}
                  </text>
                  <text
                    x={582}
                    y={24}
                    textAnchor="end"
                    fontSize={9.2}
                    fill={pal.headerSub}
                    fontFamily="monospace"
                  >
                    LINE {activeStep}/6 · SEAM {seamAllowance === 0 ? 'NONE' : fmtVal(seamAllowance, unit)}
                  </text>

                  {/* Parametric Outfit Geometry */}
                  {renderPatternSvg()}

                  {/* User Chalk Marks Overlay */}
                  {[...strokes, ...(activeStroke ? [activeStroke] : [])].map((st, idx) => (
                    <polyline
                      key={idx}
                      fill="none"
                      stroke={st.color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
                    />
                  ))}
                </svg>
              </div>

              {/* Active Step Live Explanation Strip */}
              <div className="px-4 py-3 bg-[#FFF8FB] border-t border-[#A50050]/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A50050]">
                    Line {currentStepInfo.stepNumber}: {currentStepInfo.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#A50050] text-white text-[11px] font-bold font-mono">
                    {currentStepInfo.valueText}
                  </span>
                </div>
                <p className="text-xs text-[#222] mt-1 leading-relaxed">
                  {currentStepInfo.instruction}
                </p>
              </div>

              {/* Export & Portfolio Actions Bar */}
              <div className="px-4 py-3 border-t border-black/[0.06] bg-white flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="px-3.5 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download SVG
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Sheet
                </button>
                <button
                  type="button"
                  disabled={savingPortfolio}
                  onClick={() => void handleSaveToPortfolio()}
                  className="px-3.5 py-2 rounded-xl bg-[#F9E4EF] hover:bg-[#F4D3E5] text-[#A50050] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  {savingPortfolio ? 'Saving...' : 'Save to Portfolio'}
                </button>
              </div>
            </div>

            {/* Interactive 6-Step Line-by-Line Checklist */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A50050] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Line-by-Line Drafting Steps (Custom Size)
                </p>
                <span className="text-[11px] font-semibold text-[#666]">Tap any line to inspect</span>
              </div>
              <div className="space-y-1.5">
                {steps.map((st) => {
                  const isCurrent = st.stepNumber === activeStep;
                  const isDrawn = st.stepNumber <= activeStep;
                  return (
                    <button
                      key={st.stepNumber}
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setActiveStep(st.stepNumber);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 ${
                        isCurrent
                          ? 'bg-[#FFF5FA] border-[#A50050] shadow-xs'
                          : isDrawn
                            ? 'bg-[#FAF7F9] border-black/[0.07] hover:border-[#A50050]/40'
                            : 'bg-white border-black/[0.06] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-lg text-[11px] font-extrabold shrink-0 flex items-center justify-center ${
                          isCurrent
                            ? 'bg-[#A50050] text-white'
                            : isDrawn
                              ? 'bg-[#181818] text-white'
                              : 'bg-[#EFEAEF] text-[#555]'
                        }`}
                      >
                        {st.stepNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#181818]">{st.title}</span>
                          <span className="text-[11px] font-extrabold text-[#A50050] font-mono">
                            {st.valueText}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#555] mt-0.5 leading-snug">
                          {st.instruction}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Presets, Outfit Options & Custom Size Direct Inputs */}
          <div className="lg:col-span-5 space-y-4">
            {/* Standard Size Presets + Outfit Options */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                  Quick Size Presets
                </p>
                <button
                  type="button"
                  onClick={() => applyPreset(activeSize === 'Custom' ? 'M' : activeSize)}
                  className="text-[11px] font-semibold text-[#666] hover:text-[#A50050] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {(Object.keys(SIZE_PRESETS) as SizePresetKey[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => applyPreset(sz)}
                    className={`py-2 rounded-lg text-xs font-bold transition ${
                      activeSize === sz
                        ? 'bg-[#A50050] text-white'
                        : 'bg-[#FAF7F9] text-[#181818] border border-black/10 hover:border-[#A50050]/40'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* Seam Allowance */}
              <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#444]">Seam Allowance</span>
                <div className="flex items-center gap-1">
                  {[0, 0.5, 0.75, 1].map((sa) => (
                    <button
                      key={sa}
                      type="button"
                      onClick={() => setSeamAllowance(sa)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
                        seamAllowance === sa
                          ? 'bg-[#181818] text-white'
                          : 'bg-[#FAF7F9] text-[#555] border border-black/10'
                      }`}
                    >
                      {sa === 0 ? 'None' : fmtVal(sa, unit)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Outfit-specific options */}
              {block === 'kurti' && (
                <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#444]">Kurti Cut Style</span>
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'aline', label: 'A-Line Flare' },
                        { id: 'straight', label: 'Straight Slit' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setKurtiStyle(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          kurtiStyle === opt.id
                            ? 'bg-[#A50050] text-white'
                            : 'bg-[#FAF7F9] text-[#555] border border-black/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {block === 'anarkali' && (
                <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#444]">Total Kalis</span>
                  <div className="flex items-center gap-1">
                    {[8, 12, 16].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setAnarkaliKalis(k)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
                          anarkaliKalis === k
                            ? 'bg-[#A50050] text-white'
                            : 'bg-[#FAF7F9] text-[#555] border border-black/10'
                        }`}
                      >
                        {k} Kalis
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {block === 'lehenga' && (
                <div className="pt-2 border-t border-black/[0.06] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#444]">Umbrella Flare</span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'half', label: 'Half' },
                          { id: 'full', label: 'Full' },
                          { id: 'double', label: 'Double' },
                        ] as const
                      ).map((fl) => (
                        <button
                          key={fl.id}
                          type="button"
                          onClick={() => setFlareMode(fl.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                            flareMode === fl.id
                              ? 'bg-[#A50050] text-white'
                              : 'bg-[#FAF7F9] text-[#555] border border-black/10'
                          }`}
                        >
                          {fl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#444]">Fabric Width</span>
                    <div className="flex items-center gap-1">
                      {[44, 58].map((fw) => (
                        <button
                          key={fw}
                          type="button"
                          onClick={() => setFabricWidthIn(fw)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
                            fabricWidthIn === fw
                              ? 'bg-[#181818] text-white'
                              : 'bg-[#FAF7F9] text-[#555] border border-black/10'
                          }`}
                        >
                          {fw}&Prime; Panna
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Custom Size Input Boxes + Sliders */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                  Enter Custom Size ({unit === 'in' ? 'Inches' : 'CM'})
                </p>
                {activeSize === 'Custom' && (
                  <span className="px-2 py-0.5 rounded-md bg-[#F9E4EF] text-[#A50050] text-[10px] font-bold">
                    Custom Fit Active
                  </span>
                )}
              </div>
              <div className="space-y-3">
                {activeInputs.map((inp) => {
                  const displayVal =
                    unit === 'cm' ? Number((m[inp.key] * 2.54).toFixed(1)) : m[inp.key];
                  const minD = unit === 'cm' ? Math.round(inp.min * 2.54) : inp.min;
                  const maxD = unit === 'cm' ? Math.round(inp.max * 2.54) : inp.max;
                  return (
                    <div key={inp.key} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label
                          htmlFor={`sloper-input-${inp.key}`}
                          className="font-semibold text-[#181818]"
                        >
                          {inp.label}
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            id={`sloper-input-${inp.key}`}
                            type="number"
                            step={unit === 'cm' ? 0.5 : 0.25}
                            min={minD}
                            max={maxD}
                            value={displayVal}
                            onChange={(e) => updateField(inp.key, Number(e.target.value))}
                            className="w-20 px-2 py-1 rounded-lg border border-black/15 bg-[#FAF7F9] text-right font-mono font-bold text-[#A50050] text-xs focus:outline-none focus:border-[#A50050]"
                          />
                          <span className="text-[11px] font-semibold text-[#666] w-6">
                            {unit}
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={minD}
                        max={maxD}
                        step={unit === 'cm' ? 0.5 : 0.25}
                        value={displayVal}
                        onChange={(e) => updateField(inp.key, Number(e.target.value))}
                        className="w-full accent-[#A50050] h-1.5 rounded-lg cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pattern Cut Summary Card */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                Pattern Pieces & Formula Summary
              </p>
              <p className="text-xs font-semibold text-[#181818]">{activeMeta.piecesSummary}</p>
              <div className="divide-y divide-black/[0.06] pt-1">
                {steps.map((st) => (
                  <div
                    key={st.stepNumber}
                    className="py-1.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#555]">{st.title}</span>
                    <span className="font-mono font-bold text-[#181818] shrink-0">
                      {st.valueText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
