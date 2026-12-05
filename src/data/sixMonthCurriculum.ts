import { StudyMaterialItem } from '../types/app';

export interface CurriculumModule {
  id: string;
  tag: string;
  title: string;
  summary: string;
  topics: string[];
}

export const SIX_MONTH_SYLLABUS_ID = 'ifda-6-month-fashion-design-syllabus';
export const SIX_MONTH_SYLLABUS_PDF_PATH = './IFDA-6-Month-Fashion-Design-Course-Syllabus.pdf';

export const SIX_MONTH_CURRICULUM: CurriculumModule[] = [
  {
    id: 'month-1',
    tag: 'Month 1',
    title: 'Introduction to Fashion Design',
    summary: 'Foundations of fashion terminology, silhouettes, design principles, and industry workflow.',
    topics: [
      'History & evolution of Indian and global fashion',
      'Elements & principles of design (balance, rhythm, proportion)',
      'Fashion terminology, garment categories & trend forecasting',
      'Design studio tools, measurement basics & moodboard intro',
    ],
  },
  {
    id: 'month-2',
    tag: 'Month 2',
    title: 'Textile, Fabric & Colour',
    summary: 'Fibre identification, weave structures, Indian handlooms, dyeing, and colour psychology.',
    topics: [
      'Natural, regenerated & synthetic fibres with burn tests',
      'Woven vs knitted fabrics, GSM & fabric selection by silhouette',
      'Colour wheel, colour harmony, seasonal palettes & dyeing basics',
      'Fabric swatch file preparation & care labeling',
    ],
  },
  {
    id: 'month-3',
    tag: 'Month 3',
    title: 'Fashion Illustration',
    summary: 'Croquis proportions, garment rendering, fabric textures, and flat technical drawings.',
    topics: [
      '8-head, 9-head & 10-head fashion croquis construction',
      'Static & dynamic poses, facial features & styling details',
      'Rendering silk, denim, net, embroidery & prints with markers',
      'Technical flat sketches (front/back) for production spec sheets',
    ],
  },
  {
    id: 'month-4',
    tag: 'Month 4',
    title: 'Pattern Making & Garment Construction',
    summary: 'Body measurements, basic blocks, dart manipulation, cutting layouts, and machine stitching.',
    topics: [
      'Standard & custom body measurements with ease allowance',
      'Basic bodice, sleeve, skirt & trouser block drafting',
      'Dart manipulation, seam finishes, hems & zipper installation',
      'Industrial sewing machine control & complete garment assembly',
    ],
  },
  {
    id: 'month-5',
    tag: 'Month 5',
    title: 'Garment Details, Fitting & Styling',
    summary: 'Collars, necklines, sleeves, live fit trials, alteration fixes, and complete look styling.',
    topics: [
      'Necklines, collars, plackets, cuffs, pockets & yokes',
      'Live garment fitting sessions & alteration troubleshooting',
      'Surface ornamentation, trims & boutique finishing standards',
      'Personal, editorial & runway styling with accessories',
    ],
  },
  {
    id: 'month-6',
    tag: 'Month 6',
    title: 'Portfolio & Final Project',
    summary: 'Theme research, capsule collection creation, lookbook presentation, and brand readiness.',
    topics: [
      'Concept development, client profile & theme moodboard',
      '6-to-8 look cohesive capsule collection sketching & costing',
      'Final hero garment construction & photoshoot styling',
      'Digital & print fashion portfolio curation for placements',
    ],
  },
  {
    id: 'practical-assessment',
    tag: 'Evaluation',
    title: 'Practical Work & Assessment',
    summary: 'Hands-on garment submissions, swatch library review, viva voce, and certification grading.',
    topics: [
      'Monthly practical garment & pattern-drafting submissions',
      'Fabric swatch book & illustration sketchbook evaluation',
      'Final jury presentation, viva voce & portfolio defense',
      'Verified IFDA 6-Month Course Completion Certificate',
    ],
  },
];

export const SIX_MONTH_SYLLABUS_MATERIAL: StudyMaterialItem = {
  id: SIX_MONTH_SYLLABUS_ID,
  title: '6-Month Fashion Design Course Syllabus (Official PDF)',
  category: 'Fashion Design',
  fileType: 'PDF',
  pages: 2,
  fileSize: 'Official Syllabus',
  fileName: 'IFDA-6-Month-Fashion-Design-Course-Syllabus.pdf',
  pdfUrl: SIX_MONTH_SYLLABUS_PDF_PATH,
  updatedAt: 'Official 2026–27 Edition',
  author: 'IFDA Academic Board',
  previewSections: SIX_MONTH_CURRICULUM.map((m) => ({
    heading: `${m.tag}: ${m.title}`,
    body: `${m.summary} Key coverage: ${m.topics.join(' · ')}.`,
  })),
};
