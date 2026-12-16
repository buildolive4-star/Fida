export type SloperBlockId =
  | 'kurti'
  | 'anarkali'
  | 'princess'
  | 'bodice'
  | 'sleeve'
  | 'lehenga'
  | 'salwar'
  | 'trouser'
  | 'shirt'
  | 'frock';

export type UnitMode = 'in' | 'cm';
export type SizePresetKey = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type FlareMode = 'half' | 'full' | 'double';
export type KurtiCutStyle = 'aline' | 'straight';

export interface BodyMeasurements {
  bust: number; // inches
  underbust: number;
  waist: number;
  hip: number;
  shoulder: number;
  bodiceLength: number;
  kurtiLength: number;
  gownLength: number;
  sleeveLength: number;
  bicep: number;
  wrist: number;
  skirtLength: number;
  trouserLength: number;
  hemWidth: number;
  neckDepth: number;
  backNeckDepth: number;
}

export interface SloperBlockMeta {
  id: SloperBlockId;
  label: string;
  short: string;
  desc: string;
  piecesSummary: string;
}

export interface DraftingStep {
  stepNumber: number;
  title: string;
  formula: string;
  valueText: string;
  instruction: string;
}

export const SIZE_PRESETS: Record<SizePresetKey, BodyMeasurements> = {
  XS: {
    bust: 32,
    underbust: 27,
    waist: 28,
    hip: 35,
    shoulder: 13.5,
    bodiceLength: 14,
    kurtiLength: 40,
    gownLength: 52,
    sleeveLength: 16,
    bicep: 11.5,
    wrist: 9.5,
    skirtLength: 40,
    trouserLength: 38,
    hemWidth: 10.5,
    neckDepth: 6,
    backNeckDepth: 3,
  },
  S: {
    bust: 34,
    underbust: 29,
    waist: 30,
    hip: 37,
    shoulder: 14,
    bodiceLength: 14.5,
    kurtiLength: 41,
    gownLength: 53,
    sleeveLength: 16.5,
    bicep: 12.2,
    wrist: 10,
    skirtLength: 41,
    trouserLength: 39,
    hemWidth: 11,
    neckDepth: 6.25,
    backNeckDepth: 3,
  },
  M: {
    bust: 36,
    underbust: 31,
    waist: 32,
    hip: 39,
    shoulder: 14.5,
    bodiceLength: 15,
    kurtiLength: 42,
    gownLength: 54,
    sleeveLength: 17,
    bicep: 13.5,
    wrist: 10.5,
    skirtLength: 42,
    trouserLength: 39.5,
    hemWidth: 11.5,
    neckDepth: 6.5,
    backNeckDepth: 3,
  },
  L: {
    bust: 38,
    underbust: 33,
    waist: 34,
    hip: 41,
    shoulder: 15,
    bodiceLength: 15.5,
    kurtiLength: 42,
    gownLength: 55,
    sleeveLength: 17.5,
    bicep: 14.2,
    wrist: 11,
    skirtLength: 42,
    trouserLength: 40,
    hemWidth: 12,
    neckDepth: 6.75,
    backNeckDepth: 3.25,
  },
  XL: {
    bust: 40,
    underbust: 35,
    waist: 36,
    hip: 44,
    shoulder: 15.5,
    bodiceLength: 16,
    kurtiLength: 43,
    gownLength: 56,
    sleeveLength: 18,
    bicep: 15,
    wrist: 11.5,
    skirtLength: 43,
    trouserLength: 40.5,
    hemWidth: 12.5,
    neckDepth: 7,
    backNeckDepth: 3.5,
  },
  XXL: {
    bust: 42,
    underbust: 37,
    waist: 38,
    hip: 46,
    shoulder: 16,
    bodiceLength: 16.5,
    kurtiLength: 44,
    gownLength: 57,
    sleeveLength: 18.5,
    bicep: 16,
    wrist: 12,
    skirtLength: 43,
    trouserLength: 41,
    hemWidth: 13,
    neckDepth: 7.25,
    backNeckDepth: 3.5,
  },
};

export const BLOCK_META: SloperBlockMeta[] = [
  {
    id: 'kurti',
    label: 'Kurti / Kameez Sloper',
    short: 'Kurti',
    desc: 'Complete Front & Back Kurti pattern with Bust, Waist, Hip, A-Line / Straight hem & Neck Facing.',
    piecesSummary: 'Front (Cut 1 on Fold) + Back (Cut 1 on Fold)',
  },
  {
    id: 'anarkali',
    label: 'Anarkali / Kalidar Gown',
    short: 'Anarkali',
    desc: 'Fitted upper Choli + Kali panel math (8 / 12 / 16 Kalis) for full ethnic flare.',
    piecesSummary: 'Upper Choli + Tapered Kali Panel',
  },
  {
    id: 'princess',
    label: 'Princess Cut Blouse',
    short: 'Princess Blouse',
    desc: '2-panel Indian princess-seam blouse block with sculpted bust & underbust curve.',
    piecesSummary: 'Center Front (Fold) + Side Princess (Cut 2)',
  },
  {
    id: 'bodice',
    label: 'Basic Bodice / Saree Blouse',
    short: 'Blouse / Bodice',
    desc: 'Master Front & Back foundation bodice block with waist & side bust darts.',
    piecesSummary: 'Front Bodice + Back Bodice',
  },
  {
    id: 'sleeve',
    label: 'Sleeve Sloper (Short / 3/4 / Full)',
    short: 'Sleeve',
    desc: 'Set-in sleeve cap draft with bicep, elbow, mohri opening & front/back notches.',
    piecesSummary: 'Sleeve Block (Cut 2 Mirror)',
  },
  {
    id: 'lehenga',
    label: 'Umbrella Lehenga / Circle Skirt',
    short: 'Lehenga',
    desc: 'Half / Full / Double circular skirt radius math + fabric meterage estimator.',
    piecesSummary: 'Circular Flare Panel + Waistband',
  },
  {
    id: 'salwar',
    label: 'Patiala / Simple Salwar',
    short: 'Salwar',
    desc: 'Waist Belt + Center Kunda + Side Kali with exact Aasan (crotch) & Mohri width.',
    piecesSummary: 'Belt + Center Kunda + 4 Side Kalis',
  },
  {
    id: 'trouser',
    label: 'Trouser / Palazzo / Pant',
    short: 'Trouser / Palazzo',
    desc: 'Front & Back rise curve, crotch extension, thigh balance & hem taper draft.',
    piecesSummary: 'Front Leg (Cut 2) + Back Leg (Cut 2)',
  },
  {
    id: 'shirt',
    label: 'Collared Shirt / Western Top',
    short: 'Shirt / Top',
    desc: 'Front button placket, shoulder yoke, relaxed ease & two-piece collar draft.',
    piecesSummary: 'Front (Cut 2) + Back Yoke + Collar',
  },
  {
    id: 'frock',
    label: 'Flared Gown / Western Frock',
    short: 'Gown / Frock',
    desc: 'Fitted bodice yoke + flared gathered skirt drop calculated to exact waist & length.',
    piecesSummary: 'Fitted Yoke + Flared Skirt Panel',
  },
];

export function mapChalkboardCategoryToSloper(category?: string): SloperBlockId {
  const c = (category || '').toLowerCase();
  if (c.includes('kurti')) return 'kurti';
  if (c.includes('blouse') || c.includes('choli')) return 'princess';
  if (c.includes('sleeve') || c.includes('collar')) return 'sleeve';
  if (c.includes('salwar') || c.includes('bottom') || c.includes('trouser') || c.includes('pant')) {
    return 'salwar';
  }
  if (c.includes('lehenga') || c.includes('gown') || c.includes('anarkali')) return 'lehenga';
  return 'kurti';
}

export function fmtVal(inches: number, unit: UnitMode): string {
  const num = unit === 'cm' ? inches * 2.54 : inches;
  return `${num.toFixed(unit === 'cm' ? 1 : 2)}${unit === 'cm' ? ' cm' : '"'}`;
}

export interface ComputedSloperSpecs {
  // Kurti / Common Upper Body
  kurtiBust: number; // (Bust + 2) / 4
  kurtiWaist: number; // (Waist + 2) / 4
  kurtiHip: number; // (Hip + 2) / 4
  kurtiHem: number;
  waistDrop: number;
  hipDrop: number;
  // Bodice / Blouse
  qBust: number;
  qWaist: number;
  qHip: number;
  halfShoulder: number;
  shoulderSlope: number;
  armholeDepth: number;
  neckWidth: number;
  apexDepth: number;
  // Sleeve
  armholeCirc: number;
  capHeight: number;
  halfBicep: number;
  halfWrist: number;
  // Anarkali
  kaliTopWidth: number;
  kaliBottomWidth: number;
  kaliLength: number;
  // Lehenga
  waistRadius: number;
  outerRadius: number;
  fabricMeters: number;
  // Salwar
  beltHeight: number;
  beltWidthHalf: number;
  salwarBodyLength: number;
  aasanDepth: number;
  kundaHalfWidth: number;
  // Trouser
  crotchDepth: number;
  frontCrotchExt: number;
  backCrotchExt: number;
  // Shirt
  shirtBust: number;
  shirtLength: number;
  collarLength: number;
  // Frock
  frockSkirtLength: number;
  frockHemHalf: number;
}

export function computeSloperSpecs(
  m: BodyMeasurements,
  opts: {
    kurtiStyle: KurtiCutStyle;
    flareMode: FlareMode;
    fabricWidthIn: number;
    anarkaliKalis: number;
  }
): ComputedSloperSpecs {
  const kurtiBust = (m.bust + 2) / 4;
  const kurtiWaist = (m.waist + 2) / 4;
  const kurtiHip = (m.hip + 2) / 4;
  const kurtiHem =
    opts.kurtiStyle === 'aline' ? Math.max(kurtiHip + 1.25, m.hemWidth) : kurtiHip + 0.5;
  const waistDrop = Math.max(13.5, m.bodiceLength);
  const hipDrop = Math.max(waistDrop + 6.5, 21.5);

  const qBust = m.bust / 4 + 0.5;
  const qWaist = m.waist / 4 + 1.0;
  const qHip = m.hip / 4 + 0.5;
  const halfShoulder = m.shoulder / 2;
  const shoulderSlope = 1.0;
  const armholeDepth = m.bust / 6 + 1.25;
  const neckWidth = Math.max(2.5, m.bust / 12);
  const apexDepth = m.bust / 4 + 1.0;

  const armholeCirc = m.bust / 2 + 1.5;
  const capHeight = Math.max(4.5, m.bust / 12 + 2.5);
  const halfBicep = m.bicep / 2;
  const halfWrist = m.wrist / 2;

  const kalis = Math.max(6, opts.anarkaliKalis);
  const kaliTopWidth = (m.waist + 2) / kalis;
  const kaliBottomWidth = Math.max(kaliTopWidth * 2.8, (m.hemWidth * 8) / kalis);
  const kaliLength = Math.max(20, m.gownLength - m.bodiceLength);

  const divisor =
    opts.flareMode === 'half'
      ? Math.PI
      : opts.flareMode === 'full'
        ? 2 * Math.PI
        : 4 * Math.PI;
  const waistRadius = m.waist / divisor;
  const outerRadius = waistRadius + m.skirtLength;
  const rawLengthIn =
    opts.flareMode === 'half'
      ? (outerRadius + 2) * 2
      : opts.flareMode === 'full'
        ? (outerRadius + 2) * 2 * (outerRadius > opts.fabricWidthIn / 2 ? 1.35 : 1)
        : (outerRadius + 2) * 4;
  const fabricMeters = Math.max(1.5, rawLengthIn / 39.37);

  const beltHeight = 7;
  const beltWidthHalf = (m.hip + 6) / 2;
  const salwarBodyLength = Math.max(24, m.trouserLength - beltHeight + 1.5);
  const aasanDepth = Math.max(8, m.hip / 4 - beltHeight + 4.5);
  const kundaHalfWidth = Math.max(6, m.hemWidth * 0.65);

  const crotchDepth = m.hip / 4 + 1.25;
  const frontCrotchExt = m.hip / 20;
  const backCrotchExt = m.hip / 10;

  const shirtBust = (m.bust + 4) / 4;
  const shirtLength = Math.max(24, m.bodiceLength + 11);
  const collarLength = m.bust / 2.4 + 0.5;

  const frockSkirtLength = Math.max(18, m.gownLength - m.bodiceLength);
  const frockHemHalf = Math.max(kurtiHip + 6, m.hemWidth * 1.65);

  return {
    kurtiBust,
    kurtiWaist,
    kurtiHip,
    kurtiHem,
    waistDrop,
    hipDrop,
    qBust,
    qWaist,
    qHip,
    halfShoulder,
    shoulderSlope,
    armholeDepth,
    neckWidth,
    apexDepth,
    armholeCirc,
    capHeight,
    halfBicep,
    halfWrist,
    kaliTopWidth,
    kaliBottomWidth,
    kaliLength,
    waistRadius,
    outerRadius,
    fabricMeters,
    beltHeight,
    beltWidthHalf,
    salwarBodyLength,
    aasanDepth,
    kundaHalfWidth,
    crotchDepth,
    frontCrotchExt,
    backCrotchExt,
    shirtBust,
    shirtLength,
    collarLength,
    frockSkirtLength,
    frockHemHalf,
  };
}

export function buildLineByLineSteps(
  block: SloperBlockId,
  m: BodyMeasurements,
  specs: ComputedSloperSpecs,
  unit: UnitMode,
  opts: {
    seamAllowance: number;
    kurtiStyle: KurtiCutStyle;
    flareMode: FlareMode;
    anarkaliKalis: number;
  }
): DraftingStep[] {
  const sa = fmtVal(opts.seamAllowance, unit);

  switch (block) {
    case 'kurti':
      return [
        {
          stepNumber: 1,
          title: 'Fold Line (Kurti Length)',
          formula: 'Full Kurti Length',
          valueText: fmtVal(m.kurtiLength, unit),
          instruction: `Paper ko fold karein aur seedhi vertical fold line ${fmtVal(m.kurtiLength, unit)} mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Horizontal Guidelines (Bust, Waist, Hip, Hem)',
          formula: `Bust ${fmtVal(specs.kurtiBust, unit)} · Waist ${fmtVal(specs.kurtiWaist, unit)} · Hip ${fmtVal(specs.kurtiHip, unit)}`,
          valueText: `Hem ${fmtVal(specs.kurtiHem, unit)}`,
          instruction: `Armhole (${fmtVal(specs.armholeDepth, unit)}), Waist (${fmtVal(specs.waistDrop, unit)}), Hip (${fmtVal(specs.hipDrop, unit)}) aur neeche ${opts.kurtiStyle === 'aline' ? 'A-Line' : 'Straight'} Hem ${fmtVal(specs.kurtiHem, unit)} par 4 horizontal lines kheenchein.`,
        },
        {
          stepNumber: 3,
          title: 'Neck Width & Front/Back Neck Curve',
          formula: `Width (Bust/12) × Front / Back Depth`,
          valueText: `${fmtVal(specs.neckWidth, unit)} × ${fmtVal(m.neckDepth, unit)} / ${fmtVal(m.backNeckDepth, unit)}`,
          instruction: `Neck width ${fmtVal(specs.neckWidth, unit)} mark karein; Front neck depth ${fmtVal(m.neckDepth, unit)} aur Back neck depth ${fmtVal(m.backNeckDepth, unit)} ko French curve se gol jodein.`,
        },
        {
          stepNumber: 4,
          title: 'Shoulder Slope & Armhole Curve',
          formula: 'Shoulder/2 with 1" slope',
          valueText: `${fmtVal(specs.halfShoulder, unit)} (slope ${fmtVal(specs.shoulderSlope, unit)})`,
          instruction: `L-scale se ${fmtVal(specs.halfShoulder, unit)} shoulder + ${fmtVal(specs.shoulderSlope, unit)} slope mark karein aur armhole curve underarm point (${fmtVal(specs.kurtiBust, unit)}) tak draw karein.`,
        },
        {
          stepNumber: 5,
          title: 'Side Seam (Bust → Waist → Hip → Hem)',
          formula: 'Smooth hip & daman contour',
          valueText: `${fmtVal(specs.kurtiBust, unit)} → ${fmtVal(specs.kurtiWaist, unit)} → ${fmtVal(specs.kurtiHip, unit)} → ${fmtVal(specs.kurtiHem, unit)}`,
          instruction: `Underarm se Waist, Hip aur neeche Hem point ko smoothly jodein aur neeche ki hem line band karein.`,
        },
        {
          stepNumber: 6,
          title: 'Cutting Line (Seam Allowance Margin)',
          formula: `Outer Silai Margin`,
          valueText: `+${sa} side · +${fmtVal(1, unit)} hem`,
          instruction: `Bahar dashed red cutting line (+${sa} seam margin, neeche +${fmtVal(1, unit)} hem fold) mark karein — Front & Back Kurti pattern tayyar!`,
        },
      ];

    case 'anarkali':
      return [
        {
          stepNumber: 1,
          title: 'Upper Choli Vertical Fold Line',
          formula: 'Bodice / Choli Length',
          valueText: fmtVal(m.bodiceLength, unit),
          instruction: `Anarkali ki upper choli ke liye ${fmtVal(m.bodiceLength, unit)} fold line mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Choli Bust & Waist Width Lines',
          formula: '(Bust+2)/4 & (Waist+2)/4',
          valueText: `${fmtVal(specs.kurtiBust, unit)} / ${fmtVal(specs.kurtiWaist, unit)}`,
          instruction: `Armhole depth ${fmtVal(specs.armholeDepth, unit)} par Bust line ${fmtVal(specs.kurtiBust, unit)} aur neeche Waist line ${fmtVal(specs.kurtiWaist, unit)} draw karein.`,
        },
        {
          stepNumber: 3,
          title: 'Choli Neck, Shoulder & Armhole',
          formula: `Neck ${fmtVal(specs.neckWidth, unit)} × ${fmtVal(m.neckDepth, unit)}`,
          valueText: `Shoulder ${fmtVal(specs.halfShoulder, unit)}`,
          instruction: `Shoulder ${fmtVal(specs.halfShoulder, unit)} aur gol gala ${fmtVal(m.neckDepth, unit)} French curve se ready karein.`,
        },
        {
          stepNumber: 4,
          title: `Kali Panel Center Grain (${opts.anarkaliKalis} Kalis)`,
          formula: 'Full Gown Length − Choli Length',
          valueText: fmtVal(specs.kaliLength, unit),
          instruction: `Single Kali ke liye center vertical grainline ${fmtVal(specs.kaliLength, unit)} kheenchein.`,
        },
        {
          stepNumber: 5,
          title: 'Kali Waist Top & Flare Hem Width',
          formula: `(Waist+2)/${opts.anarkaliKalis} top → Flare bottom`,
          valueText: `${fmtVal(specs.kaliTopWidth, unit)} → ${fmtVal(specs.kaliBottomWidth, unit)}`,
          instruction: `Upar Kali width ${fmtVal(specs.kaliTopWidth, unit)} aur neeche hem flare ${fmtVal(specs.kaliBottomWidth, unit)} mark karke slant sides jodein.`,
        },
        {
          stepNumber: 6,
          title: 'Seam Allowance & Cutting Layout',
          formula: `Cut ${opts.anarkaliKalis} Kalis + Choli`,
          valueText: `+${sa} on every kali edge`,
          instruction: `Har kali ke dono taraf +${sa} seam allowance add karein aur bottom ko halka round curve dein.`,
        },
      ];

    case 'princess':
      return [
        {
          stepNumber: 1,
          title: 'Blouse Fold Line & Length',
          formula: 'Full Blouse Length',
          valueText: fmtVal(m.bodiceLength, unit),
          instruction: `Front center fold line ${fmtVal(m.bodiceLength, unit)} mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Bust Apex & Underbust Reference Lines',
          formula: `Apex ${fmtVal(specs.apexDepth, unit)} · ¼ Bust ${fmtVal(specs.qBust, unit)}`,
          valueText: `Center Width ${fmtVal(m.bust / 10, unit)}`,
          instruction: `Bust point ${fmtVal(specs.apexDepth, unit)} par mark karein aur center front panel ki width ${fmtVal(m.bust / 10, unit)} set karein.`,
        },
        {
          stepNumber: 3,
          title: 'Front Neckline & Shoulder Line',
          formula: `Neck ${fmtVal(specs.neckWidth, unit)} × ${fmtVal(m.neckDepth, unit)}`,
          valueText: `Shoulder ${fmtVal(specs.halfShoulder, unit)}`,
          instruction: `Shoulder ${fmtVal(specs.halfShoulder, unit)} aur deep front neck ${fmtVal(m.neckDepth, unit)} curve karein.`,
        },
        {
          stepNumber: 4,
          title: 'Princess Seam Sculpted Curve',
          formula: 'Armhole Mid → Apex → Waist',
          valueText: `Dart ${fmtVal(Math.max(1, (m.bust - m.underbust) / 4), unit)}`,
          instruction: `Armhole midpoint se bust apex hote hue waist tak princess curve draw karein aur underbust dart ${fmtVal(Math.max(1, (m.bust - m.underbust) / 4), unit)} remove karein.`,
        },
        {
          stepNumber: 5,
          title: 'Separate Panel 1 & Panel 2 + Notches',
          formula: '2-Piece Princess Separation',
          valueText: 'Center (Fold) + Side (Cut 2)',
          instruction: `Bust apex par matching notch lagayein taki silai karte waqt dono panels bilkul barabar baithein.`,
        },
        {
          stepNumber: 6,
          title: 'Outer Cutting Line (Seam Margin)',
          formula: 'All-around Seam Allowance',
          valueText: `+${sa} margin`,
          instruction: `Dono panels ke charo taraf +${sa} seam allowance add karein.`,
        },
      ];

    case 'bodice':
      return [
        {
          stepNumber: 1,
          title: 'Center Fold & Bodice Length',
          formula: 'Shoulder to Waist Length',
          valueText: fmtVal(m.bodiceLength, unit),
          instruction: `Front aur Back dono ke liye vertical fold line ${fmtVal(m.bodiceLength, unit)} mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Chest, Armhole & Waist Guidelines',
          formula: `¼ Bust + 0.5" ease · ¼ Waist + 1" dart`,
          valueText: `${fmtVal(specs.qBust, unit)} / ${fmtVal(specs.qWaist, unit)}`,
          instruction: `Armhole depth ${fmtVal(specs.armholeDepth, unit)} par Bust line ${fmtVal(specs.qBust, unit)} aur waist par ${fmtVal(specs.qWaist, unit)} mark karein.`,
        },
        {
          stepNumber: 3,
          title: 'Neckline & Shoulder Slope',
          formula: `Width ${fmtVal(specs.neckWidth, unit)} · Shoulder ${fmtVal(specs.halfShoulder, unit)}`,
          valueText: `Front ${fmtVal(m.neckDepth, unit)} / Back ${fmtVal(m.backNeckDepth, unit)}`,
          instruction: `Front neck ${fmtVal(m.neckDepth, unit)} aur Back neck ${fmtVal(m.backNeckDepth, unit)} draw karein, shoulder par ${fmtVal(specs.shoulderSlope, unit)} slope dein.`,
        },
        {
          stepNumber: 4,
          title: 'Armhole Curve & Side Seam',
          formula: 'French Curve Armhole',
          valueText: `Bust ${fmtVal(specs.qBust, unit)} → Waist ${fmtVal(specs.qWaist, unit)}`,
          instruction: `Front armhole 0.5" andar gehra rakhein aur side seam se waist tak jodein.`,
        },
        {
          stepNumber: 5,
          title: 'Waist Dart & Side Bust Dart',
          formula: `Apex Depth ${fmtVal(specs.apexDepth, unit)}`,
          valueText: '1.00" Waist Dart',
          instruction: `Bust point ${fmtVal(specs.apexDepth, unit)} par mark karke waist dart aur side bust dart draw karein.`,
        },
        {
          stepNumber: 6,
          title: 'Cutting Line (Seam Margin)',
          formula: 'Outer Cutting Boundary',
          valueText: `+${sa} seam allowance`,
          instruction: `Dashed cutting margin (+${sa}) mark karein — Basic Bodice Sloper tayyar!`,
        },
      ];

    case 'sleeve':
      return [
        {
          stepNumber: 1,
          title: 'Center Grainline (Sleeve Length)',
          formula: 'Full Sleeve Length',
          valueText: fmtVal(m.sleeveLength, unit),
          instruction: `Center vertical grainline ${fmtVal(m.sleeveLength, unit)} kheenchein.`,
        },
        {
          stepNumber: 2,
          title: 'Bicep, Elbow & Mohri Horizontal Lines',
          formula: `Cap Height ${fmtVal(specs.capHeight, unit)}`,
          valueText: `Bicep ±${fmtVal(specs.halfBicep, unit)} · Mohri ±${fmtVal(specs.halfWrist, unit)}`,
          instruction: `Top se ${fmtVal(specs.capHeight, unit)} neeche Bicep line (±${fmtVal(specs.halfBicep, unit)}), beech me Elbow line aur neeche Opening (±${fmtVal(specs.halfWrist, unit)}) mark karein.`,
        },
        {
          stepNumber: 3,
          title: 'Back Sleeve Cap S-Curve',
          formula: 'Cap Top → Back Bicep Point',
          valueText: fmtVal(specs.halfBicep, unit),
          instruction: `French curve se peeche ka sleeve cap curve Cap Top se right Bicep point tak draw karein (2 notches).`,
        },
        {
          stepNumber: 4,
          title: 'Front Sleeve Cap (Deeper Scoop)',
          formula: '0.5" Deeper Front Scoop',
          valueText: fmtVal(specs.halfBicep, unit),
          instruction: `Aage ka sleeve cap thoda gehra scoop karke left Bicep point se jodein (1 notch).`,
        },
        {
          stepNumber: 5,
          title: 'Underarm Side Seams & Mohri Line',
          formula: 'Bicep → Mohri Taper',
          valueText: `Mohri ${fmtVal(m.wrist, unit)}`,
          instruction: `Dono bicep points ko neeche mohri points (±${fmtVal(specs.halfWrist, unit)}) se seedhi silai line me jodein.`,
        },
        {
          stepNumber: 6,
          title: 'Cutting Margin (+Seam & +1" Mohri Fold)',
          formula: `Margin +${sa} · Hem +1"`,
          valueText: 'Cut 2 Mirror Sleeves',
          instruction: `Bahar dashed cutting margin +${sa} aur mohri me +${fmtVal(1, unit)} fold margin mark karein.`,
        },
      ];

    case 'lehenga':
      return [
        {
          stepNumber: 1,
          title: 'Corner Apex & Fold Edges',
          formula: '90° L-Corner Fold',
          valueText: `${opts.flareMode.toUpperCase()} Circle`,
          instruction: `Kapde ko 4-fold karke top-left corner ko Apex (0,0) mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Waist Cut Arc (Radius R)',
          formula:
            opts.flareMode === 'half'
              ? 'R = Waist / 3.14'
              : opts.flareMode === 'full'
                ? 'R = Waist / 6.28'
                : 'R = Waist / 12.56',
          valueText: `R = ${fmtVal(specs.waistRadius, unit)}`,
          instruction: `Apex se ${fmtVal(specs.waistRadius, unit)} doori par inch tape ghuma kar waist arc draw karein.`,
        },
        {
          stepNumber: 3,
          title: 'Lehenga Length & Outer Hem Arc',
          formula: 'Outer R = Waist R + Length',
          valueText: `Outer R = ${fmtVal(specs.outerRadius, unit)}`,
          instruction: `Waist arc se ${fmtVal(m.skirtLength, unit)} neeche (total ${fmtVal(specs.outerRadius, unit)} from apex) outer flare arc mark karein.`,
        },
        {
          stepNumber: 4,
          title: '45° True Bias Check Line',
          formula: 'Center Bias Grain',
          valueText: fmtVal(m.skirtLength, unit),
          instruction: `45° diagonal bias line check karein aur hanging ke baad 0.5" trim ke liye ready rakhein.`,
        },
        {
          stepNumber: 5,
          title: 'Waistband Belt Strip & Fabric Meterage',
          formula: 'Waist + 2" × 3.5" Strip',
          valueText: `${specs.fabricMeters.toFixed(1)} Meters`,
          instruction: `Belt patti ${fmtVal(m.waist + 2, unit)} × ${fmtVal(3.5, unit)} alag cut karein. Estimated total fabric: ${specs.fabricMeters.toFixed(1)} m.`,
        },
        {
          stepNumber: 6,
          title: 'Seam & Pico / Hem Cutting Margin',
          formula: `+${sa} waist · +${fmtVal(1, unit)} hem`,
          valueText: 'Ready to Cut',
          instruction: `Waist arc ke upar +${sa} silai margin aur neeche hem fold margin mark karein.`,
        },
      ];

    case 'salwar':
      return [
        {
          stepNumber: 1,
          title: 'Top Waist Belt Strip',
          formula: `(Hip + 6")/2 × ${fmtVal(specs.beltHeight, unit)}`,
          valueText: `${fmtVal(specs.beltWidthHalf, unit)} × ${fmtVal(specs.beltHeight, unit)}`,
          instruction: `Upar alag belt piece ${fmtVal(specs.beltWidthHalf, unit)} (on fold) × ${fmtVal(specs.beltHeight, unit)} height mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Center Panel (Kunda) Rectangle',
          formula: `Length (Total − Belt) × Mohri`,
          valueText: `${fmtVal(specs.salwarBodyLength, unit)} × ${fmtVal(specs.kundaHalfWidth, unit)}`,
          instruction: `Seedhe center kunda panel ki lambai ${fmtVal(specs.salwarBodyLength, unit)} aur width ${fmtVal(specs.kundaHalfWidth, unit)} draw karein.`,
        },
        {
          stepNumber: 3,
          title: 'Side Kali Length & Aasan (Crotch) Depth',
          formula: 'Aasan = Hip/4 − Belt + 4.5"',
          valueText: `Aasan ${fmtVal(specs.aasanDepth, unit)}`,
          instruction: `Side kali ke upar se ${fmtVal(specs.aasanDepth, unit)} neeche aasan point mark karein.`,
        },
        {
          stepNumber: 4,
          title: 'Diagonal Kali Slant (Aasan → Poncha)',
          formula: 'Tapered Kali Flare',
          valueText: `Poncha ${fmtVal(m.hemWidth, unit)}`,
          instruction: `Aasan point ko tirchi line se neeche mohri/poncha corner tak jodein (Cut 4 Kalis).`,
        },
        {
          stepNumber: 5,
          title: 'Pleats Gathering Zone on Belt',
          formula: 'Front & Back Pleat Allowance',
          valueText: `${fmtVal(specs.beltWidthHalf, unit)} Finished`,
          instruction: `Kali + Kunda ka extra gher front center me chunnatein (pleats) daal kar belt se jodein.`,
        },
        {
          stepNumber: 6,
          title: 'Seam Allowance & Poncha Buckram Margin',
          formula: `+${sa} seams · +2" poncha`,
          valueText: 'Cut All 3 Parts',
          instruction: `Har joint par +${sa} seam allowance aur neeche buckram fold mark karein.`,
        },
      ];

    case 'trouser':
      return [
        {
          stepNumber: 1,
          title: 'Full Outseam Length & Crease Grainline',
          formula: 'Waist to Ankle Length',
          valueText: fmtVal(m.trouserLength, unit),
          instruction: `Front aur Back dono legs ke liye vertical crease/grainline ${fmtVal(m.trouserLength, unit)} mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Crotch Depth & Hip Guidelines',
          formula: 'Crotch = Hip/4 + 1.25"',
          valueText: `Depth ${fmtVal(specs.crotchDepth, unit)} · ¼ Hip ${fmtVal(specs.qHip, unit)}`,
          instruction: `Waist se ${fmtVal(specs.crotchDepth, unit)} neeche Crotch line draw karein aur thigh width ${fmtVal(specs.qHip, unit)} mark karein.`,
        },
        {
          stepNumber: 3,
          title: 'Front & Back Crotch Extensions',
          formula: 'Front Hip/20 · Back Hip/10',
          valueText: `F +${fmtVal(specs.frontCrotchExt, unit)} · B +${fmtVal(specs.backCrotchExt, unit)}`,
          instruction: `Front fork +${fmtVal(specs.frontCrotchExt, unit)} aur Back fork +${fmtVal(specs.backCrotchExt, unit)} badha kar smooth J-curve draw karein.`,
        },
        {
          stepNumber: 4,
          title: 'Back Rise Lift (+1") & Waist Balance',
          formula: 'Seated Comfort Lift',
          valueText: '+1.00" Back Rise',
          instruction: `Back waist center ko 1" upar uthayein taki baithte waqt pant peeche se na khiche.`,
        },
        {
          stepNumber: 5,
          title: 'Inseam & Outseam Taper to Hem',
          formula: 'Balanced around Crease Line',
          valueText: `Hem ${fmtVal(m.hemWidth, unit)}`,
          instruction: `Crease line ke dono taraf barabar ${fmtVal(m.hemWidth / 2, unit)} (total ${fmtVal(m.hemWidth, unit)}) mark karke inseam & outseam jodein.`,
        },
        {
          stepNumber: 6,
          title: 'Cutting Margin (+Seam & +1.5" Hem Fold)',
          formula: `+${sa} sides · +1.5" bottom`,
          valueText: 'Cut 2 Front + 2 Back',
          instruction: `Outer dashed cutting margin (+${sa}) aur bottom fold allowance add karein.`,
        },
      ];

    case 'shirt':
      return [
        {
          stepNumber: 1,
          title: 'Shirt Length & Front Button Placket',
          formula: 'Length + 1.5" Button Stand',
          valueText: fmtVal(specs.shirtLength, unit),
          instruction: `Front edge par 0.75" button overlap + 1.25" placket fold ke sath ${fmtVal(specs.shirtLength, unit)} length mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Relaxed Chest, Waist & Curved Shirttail',
          formula: '(Bust + 4") / 4 ease',
          valueText: fmtVal(specs.shirtBust, unit),
          instruction: `Shirt ease ke sath Chest line ${fmtVal(specs.shirtBust, unit)} aur halka curved shirttail hem draw karein.`,
        },
        {
          stepNumber: 3,
          title: 'Collar Neckline & Shoulder Yoke',
          formula: `Neck ${fmtVal(specs.neckWidth, unit)} · Shoulder ${fmtVal(specs.halfShoulder, unit)}`,
          valueText: 'Back Yoke 3.5"',
          instruction: `Back upper 3.5" yoke line separate karein aur shoulder par 1" slope mark karein.`,
        },
        {
          stepNumber: 4,
          title: 'Shirt Armhole & Side Seam',
          formula: 'Relaxed Armhole Curve',
          valueText: `Depth ${fmtVal(specs.armholeDepth + 0.5, unit)}`,
          instruction: `Thoda loose shirt armhole draw karke side seam ko shirttail hem se jodein.`,
        },
        {
          stepNumber: 5,
          title: 'Two-Piece Shirt Collar Strip',
          formula: 'Collar Stand + Fall',
          valueText: fmtVal(specs.collarLength, unit),
          instruction: `Neck round ke hisaab se ${fmtVal(specs.collarLength, unit)} lambai ka collar stand (1.25") aur collar leaf (2.25") draft karein.`,
        },
        {
          stepNumber: 6,
          title: 'Seam Allowance & Cutting Line',
          formula: `All-around +${sa}`,
          valueText: 'Cut 2 Front + 1 Back + Collar',
          instruction: `Outer dashed cutting margin (+${sa}) mark karein — Western Shirt pattern tayyar!`,
        },
      ];

    case 'frock':
      return [
        {
          stepNumber: 1,
          title: 'Fitted Upper Yoke Bodice Length',
          formula: 'Shoulder to Empire / Waist',
          valueText: fmtVal(m.bodiceLength, unit),
          instruction: `Frock/Gown ke upper bodice yoke ke liye ${fmtVal(m.bodiceLength, unit)} vertical fold line mark karein.`,
        },
        {
          stepNumber: 2,
          title: 'Yoke Bust & Waist Contour',
          formula: `¼ Bust ${fmtVal(specs.qBust, unit)} → ¼ Waist ${fmtVal(specs.kurtiWaist, unit)}`,
          valueText: `Shoulder ${fmtVal(specs.halfShoulder, unit)}`,
          instruction: `Neckline ${fmtVal(m.neckDepth, unit)}, shoulder ${fmtVal(specs.halfShoulder, unit)} aur armhole curve draw karke fitted yoke tayyar karein.`,
        },
        {
          stepNumber: 3,
          title: 'Flared Skirt Drop Length',
          formula: 'Full Gown Length − Yoke Length',
          valueText: fmtVal(specs.frockSkirtLength, unit),
          instruction: `Waist seam ke neeche skirt panel ki lambai ${fmtVal(specs.frockSkirtLength, unit)} mark karein.`,
        },
        {
          stepNumber: 4,
          title: 'Skirt Waist Gathers & Wide Hem Flare',
          formula: 'Waist × 1.5 Gathers → Flare Hem',
          valueText: `Half Hem ${fmtVal(specs.frockHemHalf, unit)}`,
          instruction: `Upar waist gathers width aur neeche wide flare hem ${fmtVal(specs.frockHemHalf, unit)} ko slant A-line me jodein.`,
        },
        {
          stepNumber: 5,
          title: 'Hem Corner Lift (+1" Anti-Dip Curve)',
          formula: 'Smooth Rounded Hemline',
          valueText: '+1.00" Side Lift',
          instruction: `Skirt ke outer corner ko 1" upar curve karein taki pehanne par sides neeche na latkein.`,
        },
        {
          stepNumber: 6,
          title: 'Seam Allowance & Zipper Margin',
          formula: `+${sa} sides · +1" back zip`,
          valueText: 'Ready to Cut',
          instruction: `Outer cutting line (+${sa}) aur back center me invisible zip margin mark karein.`,
        },
      ];
  }
}
