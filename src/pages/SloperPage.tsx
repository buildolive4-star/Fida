import React, { useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Eraser,
  Pencil,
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

type SloperBlockId = 'bodice' | 'princess' | 'sleeve' | 'lehenga' | 'trouser';
type UnitMode = 'in' | 'cm';
type SizePresetKey = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
type FlareMode = 'half' | 'full' | 'double';

interface BodyMeasurements {
  bust: number; // inches
  underbust: number;
  waist: number;
  hip: number;
  shoulder: number;
  bodiceLength: number;
  sleeveLength: number;
  bicep: number;
  wrist: number;
  skirtLength: number;
  trouserLength: number;
  hemWidth: number;
  neckDepth: number;
}

interface SketchStroke {
  color: string;
  points: { x: number; y: number }[];
}

const SIZE_PRESETS: Record<SizePresetKey, BodyMeasurements> = {
  XS: {
    bust: 32,
    underbust: 27,
    waist: 25,
    hip: 35,
    shoulder: 13.5,
    bodiceLength: 14.5,
    sleeveLength: 21,
    bicep: 11,
    wrist: 6.5,
    skirtLength: 40,
    trouserLength: 38,
    hemWidth: 11,
    neckDepth: 6,
  },
  S: {
    bust: 34,
    underbust: 29,
    waist: 27,
    hip: 37,
    shoulder: 14,
    bodiceLength: 15,
    sleeveLength: 22,
    bicep: 11.8,
    wrist: 6.8,
    skirtLength: 41,
    trouserLength: 39,
    hemWidth: 11.5,
    neckDepth: 6.5,
  },
  M: {
    bust: 36,
    underbust: 31,
    waist: 29,
    hip: 39,
    shoulder: 14.5,
    bodiceLength: 15.5,
    sleeveLength: 22.5,
    bicep: 12.5,
    wrist: 7,
    skirtLength: 42,
    trouserLength: 39.5,
    hemWidth: 12,
    neckDepth: 7,
  },
  L: {
    bust: 38,
    underbust: 33,
    waist: 31,
    hip: 41,
    shoulder: 15,
    bodiceLength: 16,
    sleeveLength: 23,
    bicep: 13.2,
    wrist: 7.4,
    skirtLength: 42,
    trouserLength: 40,
    hemWidth: 12.5,
    neckDepth: 7.2,
  },
  XL: {
    bust: 40,
    underbust: 35,
    waist: 34,
    hip: 44,
    shoulder: 15.5,
    bodiceLength: 16.5,
    sleeveLength: 23.5,
    bicep: 14,
    wrist: 7.8,
    skirtLength: 43,
    trouserLength: 40.5,
    hemWidth: 13,
    neckDepth: 7.5,
  },
  XXL: {
    bust: 42,
    underbust: 37,
    waist: 36,
    hip: 46,
    shoulder: 16,
    bodiceLength: 17,
    sleeveLength: 24,
    bicep: 15,
    wrist: 8.2,
    skirtLength: 43,
    trouserLength: 41,
    hemWidth: 13.5,
    neckDepth: 7.8,
  },
};

const BLOCK_META: { id: SloperBlockId; label: string; short: string; desc: string }[] = [
  {
    id: 'bodice',
    label: 'Basic Bodice Sloper',
    short: 'Bodice',
    desc: 'Front & Back master foundation block with waist & side bust darts.',
  },
  {
    id: 'princess',
    label: 'Princess Cut Blouse',
    short: 'Princess Cut',
    desc: '2-panel Indian princess-seam bodice block with sculpted bust curve.',
  },
  {
    id: 'sleeve',
    label: 'Basic Sleeve Sloper',
    short: 'Sleeve',
    desc: 'Set-in sleeve cap block calculated directly from armhole & bicep.',
  },
  {
    id: 'lehenga',
    label: 'Umbrella Lehenga / Skirt',
    short: 'Lehenga',
    desc: 'Half / Full / Double circular skirt math + fabric meterage calculator.',
  },
  {
    id: 'trouser',
    label: 'Trouser / Palazzo Sloper',
    short: 'Trouser',
    desc: 'Front & Back rise curve, crotch extension, and hem taper draft.',
  },
];

const CHALK_COLORS = [
  { id: 'crimson', label: 'Crimson Chalk', hex: '#A50050' },
  { id: 'gold', label: 'Gold Chalk', hex: '#C28B0B' },
  { id: 'navy', label: 'Indigo Ink', hex: '#1D4ED8' },
  { id: 'charcoal', label: 'Charcoal', hex: '#181818' },
];

function fmtVal(inches: number, unit: UnitMode): string {
  const num = unit === 'cm' ? inches * 2.54 : inches;
  return `${num.toFixed(unit === 'cm' ? 1 : 2)}${unit === 'cm' ? ' cm' : '"'}`;
}

export const SloperPage: React.FC = () => {
  const { addPortfolioWork, instituteConfig, showToast } = useApp();
  const [block, setBlock] = useState<SloperBlockId>('bodice');
  const [unit, setUnit] = useState<UnitMode>('in');
  const [activeSize, setActiveSize] = useState<SizePresetKey>('M');
  const [m, setM] = useState<BodyMeasurements>(SIZE_PRESETS.M);
  const [seamAllowance, setSeamAllowance] = useState<number>(0.5); // inches
  const [flareMode, setFlareMode] = useState<FlareMode>('full');
  const [fabricWidthIn, setFabricWidthIn] = useState<number>(44);

  // Interactive Tailor's Chalk / Sketch Layer
  const [sketchMode, setSketchMode] = useState(false);
  const [chalkColor, setChalkColor] = useState('#A50050');
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<SketchStroke | null>(null);
  const [savingPortfolio, setSavingPortfolio] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);

  const applyPreset = (sz: SizePresetKey) => {
    setActiveSize(sz);
    setM(SIZE_PRESETS[sz]);
  };

  const updateField = (key: keyof BodyMeasurements, displayVal: number) => {
    if (!Number.isFinite(displayVal)) return;
    const inInches = unit === 'cm' ? displayVal / 2.54 : displayVal;
    const clamped = Math.max(4, Math.min(70, Number(inInches.toFixed(2))));
    setM((prev) => ({ ...prev, [key]: clamped }));
  };

  // Convert SVG pointer coordinates cleanly into viewBox (0..560 x 0..420)
  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 560;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 420;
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

  // Mathematical Pattern Formulas & Specs
  const specs = useMemo(() => {
    const qBust = m.bust / 4 + 0.5;
    const qWaist = m.waist / 4 + 1.0; // includes 1" dart intake
    const qHip = m.hip / 4 + 0.5;
    const halfShoulder = m.shoulder / 2;
    const armholeDepth = m.bust / 6 + 1.5;
    const neckWidth = m.bust / 12;
    const apexDepth = m.bust / 4 + 1.0;

    // Sleeve calculations
    const armholeCirc = m.bust / 2 + 1.5;
    const capHeight = armholeCirc / 3;

    // Circular Lehenga / Skirt math
    const divisor = flareMode === 'half' ? Math.PI : flareMode === 'full' ? 2 * Math.PI : 4 * Math.PI;
    const waistRadius = m.waist / divisor;
    const outerRadius = waistRadius + m.skirtLength;
    const panels = flareMode === 'double' ? 2 : 1;
    // Practical meterage estimate including seam/hem allowance
    const rawLengthIn =
      flareMode === 'half'
        ? (outerRadius + 2) * 2
        : flareMode === 'full'
          ? (outerRadius + 2) * 2 * (outerRadius > fabricWidthIn / 2 ? 1.35 : 1)
          : (outerRadius + 2) * 4;
    const fabricMeters = Math.max(1.5, rawLengthIn / 39.37);

    // Trouser math
    const crotchDepth = m.hip / 4 + 1.25;
    const frontCrotchExt = m.hip / 20;
    const backCrotchExt = m.hip / 10;

    return {
      qBust,
      qWaist,
      qHip,
      halfShoulder,
      armholeDepth,
      neckWidth,
      apexDepth,
      armholeCirc,
      capHeight,
      waistRadius,
      outerRadius,
      panels,
      fabricMeters,
      crotchDepth,
      frontCrotchExt,
      backCrotchExt,
    };
  }, [m, flareMode, fabricWidthIn]);

  const formulaRows = useMemo(() => {
    switch (block) {
      case 'bodice':
        return [
          { label: 'Quarter Bust (+0.5" ease)', value: fmtVal(specs.qBust, unit) },
          { label: 'Quarter Waist (+1" dart)', value: fmtVal(specs.qWaist, unit) },
          { label: 'Half Shoulder Width', value: fmtVal(specs.halfShoulder, unit) },
          { label: 'Armhole Depth (Bust/6 + 1.5")', value: fmtVal(specs.armholeDepth, unit) },
          { label: 'Neck Width (Bust/12)', value: fmtVal(specs.neckWidth, unit) },
          { label: 'Bust Apex Depth', value: fmtVal(specs.apexDepth, unit) },
        ];
      case 'princess':
        return [
          { label: 'Center Front Width', value: fmtVal(m.bust / 10, unit) },
          { label: 'Side Panel Bust Width', value: fmtVal(specs.qBust - m.bust / 10 + 0.75, unit) },
          { label: 'Underbust Dart Suppression', value: fmtVal(Math.max(1, (m.bust - m.underbust) / 4), unit) },
          { label: 'Front Neck Depth', value: fmtVal(m.neckDepth, unit) },
          { label: 'Blouse Length', value: fmtVal(m.bodiceLength, unit) },
          { label: 'Seam Allowance', value: fmtVal(seamAllowance, unit) },
        ];
      case 'sleeve':
        return [
          { label: 'Estimated Armhole Circ.', value: fmtVal(specs.armholeCirc, unit) },
          { label: 'Sleeve Cap Height (AH/3)', value: fmtVal(specs.capHeight, unit) },
          { label: 'Half Bicep (+0.75" ease)', value: fmtVal(m.bicep / 2 + 0.75, unit) },
          { label: 'Sleeve Full Length', value: fmtVal(m.sleeveLength, unit) },
          { label: 'Half Wrist / Cuff Opening', value: fmtVal(m.wrist / 2 + 0.25, unit) },
          { label: 'Seam Allowance', value: fmtVal(seamAllowance, unit) },
        ];
      case 'lehenga':
        return [
          { label: 'Waist Cut Radius (R)', value: fmtVal(specs.waistRadius, unit) },
          { label: 'Outer Hem Radius (R + L)', value: fmtVal(specs.outerRadius, unit) },
          { label: 'Lehenga Length', value: fmtVal(m.skirtLength, unit) },
          { label: 'Flare Geometry', value: flareMode === 'half' ? '180° Half Circle' : flareMode === 'full' ? '360° Full Umbrella' : '720° Double Umbrella' },
          { label: `Est. Fabric (${fabricWidthIn}" Width)`, value: `${specs.fabricMeters.toFixed(1)} Meters` },
          { label: 'Waistband Strip', value: `${fmtVal(m.waist + 2, unit)} × ${fmtVal(3.5, unit)}` },
        ];
      case 'trouser':
        return [
          { label: 'Quarter Hip (+0.5" ease)', value: fmtVal(specs.qHip, unit) },
          { label: 'Crotch Depth (Hip/4 + 1.25")', value: fmtVal(specs.crotchDepth, unit) },
          { label: 'Front Crotch Extension', value: fmtVal(specs.frontCrotchExt, unit) },
          { label: 'Back Crotch Extension', value: fmtVal(specs.backCrotchExt, unit) },
          { label: 'Full Outseam Length', value: fmtVal(m.trouserLength, unit) },
          { label: 'Bottom Hem Width (Half)', value: fmtVal(m.hemWidth, unit) },
        ];
    }
  }, [block, specs, m, unit, seamAllowance, flareMode, fabricWidthIn]);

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
    showToast(`Downloaded ${block.toUpperCase()} Sloper Pattern Sheet (SVG)!`);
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

      // Render crisp PNG snapshot on an offscreen canvas so it uploads cleanly to Cloudinary
      const img = new Image();
      const pngBlob = await new Promise<Blob | null>((resolve) => {
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1120;
          canvas.height = 840;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#FFFDF9';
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

      const activeMeta = BLOCK_META.find((b) => b.id === block);
      const ok = await addPortfolioWork({
        title: `${activeMeta?.label || 'Sloper Block'} (${activeSize})`,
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

  // Scale helper for SVG drafting sheet (pixels per inch)
  const renderPatternSvg = () => {
    const saPx = seamAllowance * 10;

    if (block === 'bodice') {
      const sc = 16; // 1 inch = 16px
      const bw = specs.qBust * sc;
      const ww = specs.qWaist * sc;
      const len = m.bodiceLength * sc;
      const shW = specs.halfShoulder * sc;
      const ahD = specs.armholeDepth * sc;
      const nkW = specs.neckWidth * sc;
      const nkDFront = Math.min(m.neckDepth, 8) * sc * 0.55;
      const nkDBack = 1.2 * sc;
      const apexY = Math.min(len - 24, specs.apexDepth * sc);
      const dartX = Math.max(nkW + 14, bw * 0.44);

      const xF = 66;
      const yTop = 58;
      const frontPath = `M ${xF} ${yTop + nkDFront} Q ${xF + nkW * 0.85} ${yTop + nkDFront} ${xF + nkW} ${yTop} L ${xF + shW} ${yTop + 14} Q ${xF + shW - 8} ${yTop + ahD * 0.65} ${xF + bw} ${yTop + ahD} L ${xF + ww} ${yTop + len} L ${xF} ${yTop + len} Z`;

      const xB = 314;
      const backPath = `M ${xB} ${yTop + nkDBack} Q ${xB + nkW * 0.75} ${yTop + nkDBack} ${xB + nkW} ${yTop} L ${xB + shW} ${yTop + 12} Q ${xB + shW - 4} ${yTop + ahD * 0.6} ${xB + bw - 6} ${yTop + ahD} L ${xB + ww - 4} ${yTop + len} L ${xB} ${yTop + len} Z`;

      return (
        <g>
          {/* Seam Allowance Halo */}
          {saPx > 0 && (
            <>
              <path
                d={frontPath}
                fill="none"
                stroke="#64748B"
                strokeWidth={saPx * 1.4}
                strokeLinejoin="round"
                strokeDasharray="6 4"
                opacity={0.35}
              />
              <path
                d={backPath}
                fill="none"
                stroke="#64748B"
                strokeWidth={saPx * 1.4}
                strokeLinejoin="round"
                strokeDasharray="6 4"
                opacity={0.35}
              />
            </>
          )}

          {/* FRONT BODICE */}
          <path d={frontPath} fill="#FCEEF5" fillOpacity={0.68} stroke="#A50050" strokeWidth={2.4} />
          {/* Waist Dart Front */}
          <path
            d={`M ${xF + dartX - 10} ${yTop + len} L ${xF + dartX} ${yTop + apexY} L ${xF + dartX + 10} ${yTop + len}`}
            fill="#FFFDF9"
            stroke="#C28B0B"
            strokeWidth={1.6}
          />
          {/* Side Bust Dart */}
          <path
            d={`M ${xF + bw - 3} ${yTop + ahD + 22} L ${xF + dartX + 8} ${yTop + apexY} L ${xF + bw - 6} ${yTop + ahD + 38}`}
            fill="none"
            stroke="#C28B0B"
            strokeWidth={1.4}
            strokeDasharray="3 2"
          />
          {/* Apex Point */}
          <circle cx={xF + dartX} cy={yTop + apexY} r={3} fill="#A50050" />
          {/* Center Front Fold Line */}
          <line x1={xF - 6} y1={yTop + nkDFront + 8} x2={xF - 6} y2={yTop + len - 8} stroke="#181818" strokeWidth={1.2} strokeDasharray="4 3" />
          <text x={xF + 10} y={yTop + len - 14} fontSize={10} fontWeight={700} fill="#A50050">
            FRONT BODICE (CUT ON FOLD)
          </text>
          <text x={xF + 10} y={yTop + ahD - 6} fontSize={9} fill="#555" fontFamily="monospace">
            ¼ Bust: {fmtVal(specs.qBust, unit)}
          </text>

          {/* BACK BODICE */}
          <path d={backPath} fill="#F9F5EB" fillOpacity={0.8} stroke="#181818" strokeWidth={2.2} />
          {/* Waist Dart Back */}
          <path
            d={`M ${xB + dartX - 8} ${yTop + len} L ${xB + dartX} ${yTop + ahD + 8} L ${xB + dartX + 8} ${yTop + len}`}
            fill="#FFFDF9"
            stroke="#C28B0B"
            strokeWidth={1.6}
          />
          <text x={xB + 10} y={yTop + len - 14} fontSize={10} fontWeight={700} fill="#181818">
            BACK BODICE (ZIPPER / FOLD)
          </text>
          <text x={xB + 10} y={yTop + ahD - 6} fontSize={9} fill="#555" fontFamily="monospace">
            Len: {fmtVal(m.bodiceLength, unit)}
          </text>

          {/* Grainline Arrows */}
          <line x1={xF + 26} y1={yTop + 70} x2={xF + 26} y2={yTop + 145} stroke="#181818" strokeWidth={1} />
          <text x={xF + 30} y={yTop + 112} fontSize={8} fill="#666">GRAIN</text>
          <line x1={xB + 26} y1={yTop + 70} x2={xB + 26} y2={yTop + 145} stroke="#181818" strokeWidth={1} />
          <text x={xB + 30} y={yTop + 112} fontSize={8} fill="#666">GRAIN</text>
        </g>
      );
    }

    if (block === 'princess') {
      const sc = 16;
      const bw = specs.qBust * sc;
      const len = m.bodiceLength * sc;
      const shW = specs.halfShoulder * sc;
      const ahD = specs.armholeDepth * sc;
      const nkW = specs.neckWidth * sc;
      const nkD = Math.min(m.neckDepth, 8.5) * sc * 0.65;
      const cfW = Math.max(46, (m.bust / 10) * sc);
      const apexY = Math.min(len - 30, specs.apexDepth * sc);

      const x1 = 76;
      const yT = 58;
      // Center Front Panel
      const centerPanel = `M ${x1} ${yT + nkD} Q ${x1 + nkW * 0.9} ${yT + nkD} ${x1 + nkW} ${yT} L ${x1 + cfW * 0.92} ${yT + 8} Q ${x1 + cfW + 14} ${yT + apexY} ${x1 + cfW - 8} ${yT + len} L ${x1} ${yT + len} Z`;
      // Side Princess Panel (shifted right by 48px to show 2-piece separation)
      const x2 = x1 + cfW + 64;
      const sidePanel = `M ${x2 + 12} ${yT + 14} L ${x2 + shW - cfW + 32} ${yT + 20} Q ${x2 + shW - cfW + 26} ${yT + ahD * 0.7} ${x2 + bw - cfW + 40} ${yT + ahD} L ${x2 + bw - cfW + 24} ${yT + len} L ${x2 + 2} ${yT + len} Q ${x2 + 24} ${yT + apexY} ${x2 + 12} ${yT + 14} Z`;

      return (
        <g>
          {saPx > 0 && (
            <>
              <path d={centerPanel} fill="none" stroke="#64748B" strokeWidth={saPx * 1.4} strokeDasharray="6 4" opacity={0.35} />
              <path d={sidePanel} fill="none" stroke="#64748B" strokeWidth={saPx * 1.4} strokeDasharray="6 4" opacity={0.35} />
            </>
          )}
          <path d={centerPanel} fill="#FCEEF5" fillOpacity={0.75} stroke="#A50050" strokeWidth={2.4} />
          <path d={sidePanel} fill="#FDF6E3" fillOpacity={0.85} stroke="#A50050" strokeWidth={2.4} />

          {/* Notch marks on Princess Curve */}
          <line x1={x1 + cfW + 2} y1={yT + apexY} x2={x1 + cfW + 10} y2={yT + apexY} stroke="#181818" strokeWidth={2} />
          <line x1={x2 + 10} y1={yT + apexY} x2={x2 + 18} y2={yT + apexY} stroke="#181818" strokeWidth={2} />

          <text x={x1 + 8} y={yT + len - 16} fontSize={9.5} fontWeight={700} fill="#A50050">
            PANEL 1: CENTER FRONT
          </text>
          <text x={x1 + 8} y={yT + len - 4} fontSize={8.5} fill="#555" fontFamily="monospace">
            Cut 1 on Fold
          </text>

          <text x={x2 + 14} y={yT + len - 16} fontSize={9.5} fontWeight={700} fill="#181818">
            PANEL 2: SIDE PRINCESS
          </text>
          <text x={x2 + 14} y={yT + len - 4} fontSize={8.5} fill="#555" fontFamily="monospace">
            Cut 2 Mirror Pieces
          </text>

          <text x={x1} y={yT - 12} fontSize={10} fontWeight={700} fill="#C28B0B">
            PRINCESS CUT BLOUSE BLOCK · BUST {fmtVal(m.bust, unit)}
          </text>
        </g>
      );
    }

    if (block === 'sleeve') {
      const sc = 12.5;
      const cx = 280;
      const yTop = 48;
      const capH = specs.capHeight * sc;
      const halfBicep = (m.bicep / 2 + 0.75) * sc * 1.45;
      const halfWrist = (m.wrist / 2 + 0.35) * sc * 1.45;
      const len = Math.min(310, m.sleeveLength * sc);

      const sleevePath = `M ${cx} ${yTop} C ${cx + halfBicep * 0.48} ${yTop}, ${cx + halfBicep * 0.72} ${yTop + capH * 0.92}, ${cx + halfBicep} ${yTop + capH} L ${cx + halfWrist} ${yTop + len} L ${cx - halfWrist} ${yTop + len} L ${cx - halfBicep} ${yTop + capH} C ${cx - halfBicep * 0.74} ${yTop + capH * 0.85}, ${cx - halfBicep * 0.45} ${yTop}, ${cx} ${yTop} Z`;

      return (
        <g>
          {saPx > 0 && (
            <path d={sleevePath} fill="none" stroke="#64748B" strokeWidth={saPx * 1.4} strokeDasharray="6 4" opacity={0.35} />
          )}
          <path d={sleevePath} fill="#FCEEF5" fillOpacity={0.72} stroke="#A50050" strokeWidth={2.5} />
          {/* Center Grainline */}
          <line x1={cx} y1={yTop + 8} x2={cx} y2={yTop + len - 8} stroke="#181818" strokeWidth={1.2} strokeDasharray="5 4" />
          {/* Bicep Line */}
          <line x1={cx - halfBicep} y1={yTop + capH} x2={cx + halfBicep} y2={yTop + capH} stroke="#C28B0B" strokeWidth={1.4} strokeDasharray="4 3" />

          {/* Front (1 notch) & Back (2 notches) */}
          <line x1={cx - halfBicep * 0.68} y1={yTop + capH * 0.56} x2={cx - halfBicep * 0.62} y2={yTop + capH * 0.62} stroke="#181818" strokeWidth={2} />
          <line x1={cx + halfBicep * 0.66} y1={yTop + capH * 0.52} x2={cx + halfBicep * 0.6} y2={yTop + capH * 0.58} stroke="#181818" strokeWidth={2} />
          <line x1={cx + halfBicep * 0.71} y1={yTop + capH * 0.6} x2={cx + halfBicep * 0.65} y2={yTop + capH * 0.66} stroke="#181818" strokeWidth={2} />

          <text x={cx - halfBicep + 10} y={yTop + capH + 18} fontSize={10} fontWeight={700} fill="#A50050">
            FRONT CAP (1 Notch)
          </text>
          <text x={cx + 12} y={yTop + capH + 18} fontSize={10} fontWeight={700} fill="#181818">
            BACK CAP (2 Notches)
          </text>
          <text x={cx + 8} y={yTop + len * 0.62} fontSize={9} fill="#555" fontFamily="monospace">
            Cap H: {fmtVal(specs.capHeight, unit)}
          </text>
          <text x={cx - halfWrist + 8} y={yTop + len - 10} fontSize={9.5} fontWeight={700} fill="#181818" fontFamily="monospace">
            Wrist Opening: {fmtVal(m.wrist + 0.5, unit)}
          </text>
        </g>
      );
    }

    if (block === 'lehenga') {
      const ox = 110;
      const oy = 355;
      const maxR = 290;
      const innerR = Math.max(46, Math.min(115, (specs.waistRadius / Math.max(1, specs.outerRadius)) * maxR * 2.2));
      const arcPath = `M ${ox + innerR} ${oy} L ${ox + maxR} ${oy} A ${maxR} ${maxR} 0 0 0 ${ox} ${oy - maxR} L ${ox} ${oy - innerR} A ${innerR} ${innerR} 0 0 1 ${ox + innerR} ${oy} Z`;

      return (
        <g>
          {saPx > 0 && (
            <path d={arcPath} fill="none" stroke="#64748B" strokeWidth={saPx * 1.3} strokeDasharray="6 4" opacity={0.35} />
          )}
          <path d={arcPath} fill="#FCEEF5" fillOpacity={0.75} stroke="#A50050" strokeWidth={2.5} />

          {/* Apex origin */}
          <circle cx={ox} cy={oy} r={4} fill="#181818" />
          <line x1={ox} y1={oy} x2={ox + innerR} y2={oy} stroke="#C28B0B" strokeWidth={1.6} strokeDasharray="4 3" />
          <line x1={ox} y1={oy} x2={ox} y2={oy - innerR} stroke="#C28B0B" strokeWidth={1.6} strokeDasharray="4 3" />
          {/* 45 deg Bias Line */}
          <line
            x1={ox + innerR * 0.707}
            y1={oy - innerR * 0.707}
            x2={ox + maxR * 0.707}
            y2={oy - maxR * 0.707}
            stroke="#181818"
            strokeWidth={1.2}
            strokeDasharray="5 4"
          />

          <text x={ox + innerR + 28} y={oy - 14} fontSize={10} fontWeight={700} fill="#A50050">
            FOLD EDGE 1 · LENGTH {fmtVal(m.skirtLength, unit)}
          </text>
          <text x={ox + 10} y={oy - innerR - 64} fontSize={9.5} fontWeight={700} fill="#181818">
            TRUE BIAS (45°)
          </text>
          <text x={ox + 6} y={oy + 22} fontSize={10} fontWeight={700} fill="#C28B0B" fontFamily="monospace">
            Waist Radius R = {fmtVal(specs.waistRadius, unit)}
          </text>
          <text x={ox + 230} y={oy + 22} fontSize={10} fontWeight={700} fill="#181818" fontFamily="monospace">
            Fabric Est: {specs.fabricMeters.toFixed(1)}m
          </text>

          {/* Info box top-right */}
          <rect x={365} y={48} width={170} height={88} rx={10} fill="#FFFDF9" stroke="#D4A017" strokeWidth={1.2} />
          <text x={378} y={68} fontSize={10} fontWeight={800} fill="#A50050">
            UMBRELLA CUT GUIDE
          </text>
          <text x={378} y={86} fontSize={9} fill="#333" fontFamily="monospace">
            Mode: {flareMode.toUpperCase()} CIRCLE
          </text>
          <text x={378} y={102} fontSize={9} fill="#333" fontFamily="monospace">
            Waist: {fmtVal(m.waist, unit)}
          </text>
          <text x={378} y={118} fontSize={9} fill="#333" fontFamily="monospace">
            Outer R: {fmtVal(specs.outerRadius, unit)}
          </text>
        </g>
      );
    }

    // TROUSER / PALAZZO SLOPER
    const sc = 7.8;
    const len = Math.min(315, m.trouserLength * sc);
    const crD = specs.crotchDepth * sc;
    const fW = specs.qHip * sc * 1.1;
    const fExt = specs.frontCrotchExt * sc * 1.4;
    const bExt = specs.backCrotchExt * sc * 1.3;
    const hem = Math.min(fW + 18, m.hemWidth * sc * 1.05);

    const xF = 88;
    const yT = 52;
    const frontTrouser = `M ${xF + 14} ${yT} L ${xF + fW} ${yT} Q ${xF + fW + 4} ${yT + crD * 0.72} ${xF + fW + fExt} ${yT + crD} L ${xF + fW * 0.5 + hem * 0.5} ${yT + len} L ${xF + fW * 0.5 - hem * 0.5} ${yT + len} L ${xF} ${yT + crD} Q ${xF + 2} ${yT + crD * 0.4} ${xF + 14} ${yT} Z`;

    const xB = 315;
    const backTrouser = `M ${xB + 10} ${yT - 8} L ${xB + fW + 8} ${yT} Q ${xB + fW + 10} ${yT + crD * 0.75} ${xB + fW + bExt + 8} ${yT + crD + 4} L ${xB + fW * 0.55 + hem * 0.55} ${yT + len} L ${xB + fW * 0.55 - hem * 0.55} ${yT + len} L ${xB} ${yT + crD} Q ${xB} ${yT + crD * 0.4} ${xB + 10} ${yT - 8} Z`;

    return (
      <g>
        {saPx > 0 && (
          <>
            <path d={frontTrouser} fill="none" stroke="#64748B" strokeWidth={saPx * 1.3} strokeDasharray="6 4" opacity={0.35} />
            <path d={backTrouser} fill="none" stroke="#64748B" strokeWidth={saPx * 1.3} strokeDasharray="6 4" opacity={0.35} />
          </>
        )}
        <path d={frontTrouser} fill="#FCEEF5" fillOpacity={0.7} stroke="#A50050" strokeWidth={2.3} />
        <path d={backTrouser} fill="#F9F5EB" fillOpacity={0.82} stroke="#181818" strokeWidth={2.2} />

        {/* Crease / Grainlines */}
        <line x1={xF + fW * 0.5} y1={yT + 12} x2={xF + fW * 0.5} y2={yT + len - 12} stroke="#181818" strokeWidth={1} strokeDasharray="5 4" />
        <line x1={xB + fW * 0.55} y1={yT + 12} x2={xB + fW * 0.55} y2={yT + len - 12} stroke="#181818" strokeWidth={1} strokeDasharray="5 4" />

        {/* Crotch Line */}
        <line x1={xF} y1={yT + crD} x2={xF + fW + fExt} y2={yT + crD} stroke="#C28B0B" strokeWidth={1.3} strokeDasharray="4 3" />
        <line x1={xB} y1={yT + crD} x2={xB + fW + bExt + 8} y2={yT + crD} stroke="#C28B0B" strokeWidth={1.3} strokeDasharray="4 3" />

        <text x={xF + 8} y={yT + len + 18} fontSize={10} fontWeight={700} fill="#A50050">
          FRONT LEG (CUT 2)
        </text>
        <text x={xB + 8} y={yT + len + 18} fontSize={10} fontWeight={700} fill="#181818">
          BACK LEG (CUT 2)
        </text>
      </g>
    );
  };

  // Measurement controls relevant to the active block
  const activeInputs: { key: keyof BodyMeasurements; label: string; min: number; max: number }[] =
    useMemo(() => {
      switch (block) {
        case 'bodice':
          return [
            { key: 'bust', label: 'Bust / Chest', min: 28, max: 52 },
            { key: 'waist', label: 'Waist', min: 22, max: 46 },
            { key: 'shoulder', label: 'Shoulder Width', min: 12, max: 20 },
            { key: 'bodiceLength', label: 'Bodice Length', min: 12, max: 22 },
            { key: 'neckDepth', label: 'Front Neck Depth', min: 3, max: 10 },
          ];
        case 'princess':
          return [
            { key: 'bust', label: 'Full Bust', min: 28, max: 52 },
            { key: 'underbust', label: 'Underbust', min: 24, max: 46 },
            { key: 'waist', label: 'Blouse Waist', min: 22, max: 46 },
            { key: 'shoulder', label: 'Shoulder', min: 12, max: 19 },
            { key: 'bodiceLength', label: 'Blouse Length', min: 12, max: 19 },
            { key: 'neckDepth', label: 'Neck Depth', min: 4, max: 11 },
          ];
        case 'sleeve':
          return [
            { key: 'bust', label: 'Bust (for Armhole)', min: 28, max: 52 },
            { key: 'sleeveLength', label: 'Sleeve Length', min: 5, max: 26 },
            { key: 'bicep', label: 'Upper Arm / Bicep', min: 9, max: 20 },
            { key: 'wrist', label: 'Wrist / Cuff', min: 5.5, max: 14 },
          ];
        case 'lehenga':
          return [
            { key: 'waist', label: 'Waist Round', min: 22, max: 48 },
            { key: 'hip', label: 'Hip Round', min: 32, max: 56 },
            { key: 'skirtLength', label: 'Lehenga / Skirt Length', min: 18, max: 48 },
          ];
        case 'trouser':
          return [
            { key: 'waist', label: 'Waist', min: 22, max: 48 },
            { key: 'hip', label: 'Hip', min: 32, max: 56 },
            { key: 'trouserLength', label: 'Outseam Length', min: 30, max: 45 },
            { key: 'hemWidth', label: 'Bottom Hem (Half)', min: 6.5, max: 20 },
          ];
      }
    }, [block]);

  const activeMeta = BLOCK_META.find((b) => b.id === block) || BLOCK_META[0];

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-12">
      <SubPageHeader
        title="Sloper — Pattern Studio"
        rightAction={
          <div className="inline-flex rounded-lg bg-[#F4EEF1] p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={`px-2.5 py-1 rounded-md transition ${
                unit === 'in' ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              IN
            </button>
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={`px-2.5 py-1 rounded-md transition ${
                unit === 'cm' ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              CM
            </button>
          </div>
        }
      />

      <div className="px-3 sm:px-5 pt-4 space-y-4">
        {/* Top Block Selector Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {BLOCK_META.map((item) => {
            const active = block === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setBlock(item.id)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition shrink-0 flex items-center gap-1.5 ${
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

        {/* Main Responsive Workspace: Left CAD Sheet + Right Measurements Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Interactive CAD Drafting Board */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-black/[0.08] shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9]">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#181818] flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#A50050]" />
                  {activeMeta.label}
                </p>
                <p className="text-[11px] text-[#666]">{activeMeta.desc}</p>
              </div>

              {/* Chalk / Sketch Toolbar */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSketchMode((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    sketchMode
                      ? 'bg-[#A50050] text-white'
                      : 'bg-[#F9E4EF] text-[#A50050] hover:bg-[#F5D3E6]'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {sketchMode ? 'Chalk ON' : 'Sketch / Mark'}
                </button>
                {strokes.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                      aria-label="Undo sketch mark"
                      className="p-1.5 rounded-lg bg-[#FAF7F9] border border-black/10 text-[#444] hover:text-[#181818]"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrokes([])}
                      aria-label="Clear sketch marks"
                      className="p-1.5 rounded-lg bg-[#FAF7F9] border border-black/10 text-red-600"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {sketchMode && (
              <div className="px-4 py-2 bg-[#FFF6FA] border-b border-[#A50050]/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#A50050]">
                  Draw directly on the pattern sheet to mark custom necklines or darts:
                </span>
                <div className="flex items-center gap-1.5">
                  {CHALK_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setChalkColor(c.hex)}
                      aria-label={c.label}
                      className={`w-5 h-5 rounded-full border-2 transition ${
                        chalkColor === c.hex ? 'border-[#181818] scale-110' : 'border-white'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Scaled Drafting SVG */}
            <div className="p-2 sm:p-3 bg-[#FFFDF9]">
              <svg
                ref={svgRef}
                viewBox="0 0 560 420"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className={`w-full h-auto rounded-xl border border-[#D4A017]/30 bg-[#FFFDF9] select-none ${
                  sketchMode ? 'cursor-crosshair touch-none' : ''
                }`}
              >
                <defs>
                  <pattern id="sloperMinorGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                    <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#E5DCE1" strokeWidth="0.6" />
                  </pattern>
                  <pattern id="sloperMajorGrid" width="80" height="80" patternUnits="userSpaceOnUse">
                    <rect width="80" height="80" fill="url(#sloperMinorGrid)" />
                    <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#D7C7D0" strokeWidth="1.1" />
                  </pattern>
                </defs>

                {/* Architectural Grid Background */}
                <rect width="560" height="420" fill="url(#sloperMajorGrid)" />

                {/* Sheet Corner Title Stamp */}
                <text x={16} y={24} fontSize={10} fontWeight={800} fill="#A50050" letterSpacing="1.2">
                  IFDA SLOPER CAD · {activeMeta.short.toUpperCase()} · SIZE {activeSize}
                </text>
                <text x={544} y={24} textAnchor="end" fontSize={9.5} fill="#555" fontFamily="monospace">
                  SEAM ALLOWANCE: {fmtVal(seamAllowance, unit)}
                </text>

                {/* Active Parametric Pattern Block */}
                {renderPatternSvg()}

                {/* User Chalk Sketch Overlay */}
                {[...strokes, ...(activeStroke ? [activeStroke] : [])].map((st, idx) => (
                  <polyline
                    key={idx}
                    fill="none"
                    stroke={st.color}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                ))}
              </svg>
            </div>

            {/* Export & Save Actions Bar */}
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

          {/* Right Panel: Presets, Measurements & Formulas */}
          <div className="lg:col-span-5 space-y-4">
            {/* Standard Size Presets + Seam Allowance */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                  Standard Body Sizes
                </p>
                <button
                  type="button"
                  onClick={() => applyPreset(activeSize)}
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

              <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#444]">Seam Allowance</span>
                <div className="flex items-center gap-1">
                  {[0, 0.5, 0.75, 1].map((sa) => (
                    <button
                      key={sa}
                      type="button"
                      onClick={() => setSeamAllowance(sa)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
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

            {/* Live Custom Measurements Sliders */}
            <div className="bg-white rounded-2xl p-4 border border-black/[0.08] space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                Custom Measurements ({unit === 'in' ? 'Inches' : 'Centimeters'})
              </p>
              <div className="space-y-3">
                {activeInputs.map((inp) => {
                  const displayVal = unit === 'cm' ? Number((m[inp.key] * 2.54).toFixed(1)) : m[inp.key];
                  const minD = unit === 'cm' ? Math.round(inp.min * 2.54) : inp.min;
                  const maxD = unit === 'cm' ? Math.round(inp.max * 2.54) : inp.max;
                  return (
                    <div key={inp.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <label className="font-semibold text-[#333]">{inp.label}</label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step={unit === 'cm' ? '0.5' : '0.25'}
                            value={displayVal}
                            onChange={(e) => updateField(inp.key, Number(e.target.value))}
                            className="w-16 px-2 py-1 rounded-lg border border-black/15 text-right text-xs font-bold tabular-nums text-[#A50050]"
                          />
                          <span className="text-[11px] text-[#666] w-6">{unit}</span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={minD}
                        max={maxD}
                        step={unit === 'cm' ? 0.5 : 0.25}
                        value={displayVal}
                        onChange={(e) => updateField(inp.key, Number(e.target.value))}
                        className="w-full accent-[#A50050]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Drafting Formulas & Cutting Calculations */}
            <div className="bg-white rounded-2xl p-4 border border-[#D4A017]/30 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#181818] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
                Auto-Calculated Drafting Formulas
              </p>
              <div className="divide-y divide-black/[0.06]">
                {formulaRows.map((row) => (
                  <div
                    key={row.label}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[#555]">{row.label}</span>
                    <span className="font-mono font-bold text-[#A50050] tabular-nums">
                      {row.value}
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
