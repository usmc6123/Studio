import type {
  AnimationPreset,
  CanvasSizePreset,
  ImageFilterValues,
  ObjectAnimationConfig,
  PageTransitionKind,
  ShadowConfig,
  StockPhotoItem,
} from '../types/design';

export const EXPANDED_FONT_FAMILIES = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Bricolage Grotesque',
  'Outfit',
  'Manrope',
  'Montserrat',
  'Poppins',
  'Raleway',
  'Syne',
  'Archivo Black',
  'Bebas Neue',
  'Oswald',
  'Playfair Display',
  'Fraunces',
  'Cormorant Garamond',
  'Lora',
  'Merriweather',
  'Abril Fatface',
  'Caveat',
  'Pacifico',
  'JetBrains Mono',
] as const;

export const BLEND_MODES: Array<{ label: string; value: GlobalCompositeOperation }> = [
  { label: 'Normal', value: 'source-over' },
  { label: 'Multiply', value: 'multiply' },
  { label: 'Screen', value: 'screen' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Darken', value: 'darken' },
  { label: 'Lighten', value: 'lighten' },
  { label: 'Soft Light', value: 'soft-light' },
  { label: 'Difference', value: 'difference' },
];

export const CANVAS_SIZE_PRESETS: CanvasSizePreset[] = [
  { id: 'studio-default', name: 'Studio Default', category: 'Standard', width: 900, height: 600 },
  { id: 'ig-post', name: 'Instagram Post', category: 'Social', width: 1080, height: 1080 },
  { id: 'ig-story', name: 'Instagram Story', category: 'Social', width: 1080, height: 1920 },
  { id: 'yt-thumb', name: 'YouTube Thumbnail', category: 'Video', width: 1280, height: 720 },
  { id: 'fb-post', name: 'Facebook Post', category: 'Social', width: 1200, height: 630 },
  { id: 'a4-print', name: 'A4 Document', category: 'Print', width: 794, height: 1123 },
  { id: 'us-letter', name: 'US Letter', category: 'Print', width: 816, height: 1056 },
  { id: 'biz-card', name: 'Business Card', category: 'Print', width: 1050, height: 600 },
  { id: 'poster-vert', name: 'Poster (3:4)', category: 'Print', width: 900, height: 1200 },
];

export const ANIMATION_PRESETS: Array<{ value: AnimationPreset; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'rise', label: 'Rise' },
  { value: 'slide-up', label: 'Slide Up' },
  { value: 'slide-left', label: 'Slide Left' },
  { value: 'slide-right', label: 'Slide Right' },
  { value: 'zoom', label: 'Zoom' },
  { value: 'pop', label: 'Pop' },
  { value: 'pan', label: 'Pan' },
];

export const PAGE_TRANSITIONS: Array<{ value: PageTransitionKind; label: string }> = [
  { value: 'none', label: 'Cut' },
  { value: 'fade', label: 'Crossfade' },
  { value: 'slide', label: 'Slide' },
  { value: 'zoom', label: 'Zoom' },
];

export const DEFAULT_IMAGE_FILTERS: ImageFilterValues = {
  grayscale: false,
  sepia: false,
  vintage: false,
  invert: false,
  brightness: 0,
  contrast: 0,
  saturation: 0,
  blur: 0,
};

export const DEFAULT_SHADOW: ShadowConfig = {
  enabled: false,
  color: 'rgba(15, 23, 42, 0.28)',
  blur: 18,
  offsetX: 0,
  offsetY: 8,
};

export const DEFAULT_ANIMATION: ObjectAnimationConfig = {
  entrance: 'none',
  exit: 'none',
  delay: 0,
  duration: 0.7,
};

function makeSvgStockDataUrl(svgBody: string): string {
  const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">${svgBody}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(full)}`;
}

/**
 * Curated offline-ready Studio stock visual library used alongside live Pexels/Unsplash search.
 */
export const CURATED_STOCK_PACK: StockPhotoItem[] = [
  {
    id: 'curated-aurora-mesh',
    title: 'Aurora Indigo Horizon',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E1B4B"/><stop offset="55%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient>
        <radialGradient id="g2" cx="0.7" cy="0.3" r="0.6"><stop offset="0%" stop-color="#F472B6" stop-opacity="0.7"/><stop offset="100%" stop-color="#4F46E5" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#g1)"/>
      <rect width="800" height="600" fill="url(#g2)"/>
      <path d="M0,440 Q220,340 420,420 T800,360 L800,600 L0,600 Z" fill="#0F172A" fill-opacity="0.35"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E1B4B"/><stop offset="55%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#06B6D4"/></linearGradient>
        <radialGradient id="g2" cx="0.7" cy="0.3" r="0.6"><stop offset="0%" stop-color="#F472B6" stop-opacity="0.7"/><stop offset="100%" stop-color="#4F46E5" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="800" height="600" fill="url(#g1)"/>
      <rect width="800" height="600" fill="url(#g2)"/>
      <path d="M0,440 Q220,340 420,420 T800,360 L800,600 L0,600 Z" fill="#0F172A" fill-opacity="0.35"/>
    `),
  },
  {
    id: 'curated-desert-dunes',
    title: 'Warm Desert Dunes',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FDE68A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
        <linearGradient id="d1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EA580C"/><stop offset="100%" stop-color="#9A3412"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#sky)"/>
      <circle cx="590" cy="170" r="72" fill="#FFFBEB" fill-opacity="0.9"/>
      <path d="M0,380 Q200,290 420,370 T800,330 L800,600 L0,600 Z" fill="#D97706"/>
      <path d="M0,460 Q260,370 540,450 T800,420 L800,600 L0,600 Z" fill="url(#d1)"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FDE68A"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient>
        <linearGradient id="d1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#EA580C"/><stop offset="100%" stop-color="#9A3412"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#sky)"/>
      <circle cx="590" cy="170" r="72" fill="#FFFBEB" fill-opacity="0.9"/>
      <path d="M0,380 Q200,290 420,370 T800,330 L800,600 L0,600 Z" fill="#D97706"/>
      <path d="M0,460 Q260,370 540,450 T800,420 L800,600 L0,600 Z" fill="url(#d1)"/>
    `),
  },
  {
    id: 'curated-bauhaus-arch',
    title: 'Minimal Architecture',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#F1F5F9"/>
      <rect x="70" y="70" width="320" height="460" rx="160" fill="#CBD5E1"/>
      <rect x="110" y="110" width="240" height="420" rx="120" fill="#0F172A"/>
      <circle cx="570" cy="220" r="120" fill="#4F46E5"/>
      <rect x="450" y="380" width="260" height="150" rx="16" fill="#E2E8F0"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#F1F5F9"/>
      <rect x="70" y="70" width="320" height="460" rx="160" fill="#CBD5E1"/>
      <rect x="110" y="110" width="240" height="420" rx="120" fill="#0F172A"/>
      <circle cx="570" cy="220" r="120" fill="#4F46E5"/>
      <rect x="450" y="380" width="260" height="150" rx="16" fill="#E2E8F0"/>
    `),
  },
  {
    id: 'curated-botanical-sage',
    title: 'Botanical Sage Leaves',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#ECFDF5"/>
      <ellipse cx="260" cy="320" rx="130" ry="220" transform="rotate(-24 260 320)" fill="#10B981" fill-opacity="0.28"/>
      <ellipse cx="430" cy="290" rx="140" ry="240" transform="rotate(16 430 290)" fill="#059669" fill-opacity="0.45"/>
      <ellipse cx="560" cy="360" rx="110" ry="200" transform="rotate(34 560 360)" fill="#065F46" fill-opacity="0.72"/>
      <path d="M400,560 Q415,340 435,80" stroke="#ECFDF5" stroke-width="5" fill="none" stroke-linecap="round"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#ECFDF5"/>
      <ellipse cx="260" cy="320" rx="130" ry="220" transform="rotate(-24 260 320)" fill="#10B981" fill-opacity="0.28"/>
      <ellipse cx="430" cy="290" rx="140" ry="240" transform="rotate(16 430 290)" fill="#059669" fill-opacity="0.45"/>
      <ellipse cx="560" cy="360" rx="110" ry="200" transform="rotate(34 560 360)" fill="#065F46" fill-opacity="0.72"/>
      <path d="M400,560 Q415,340 435,80" stroke="#ECFDF5" stroke-width="5" fill="none" stroke-linecap="round"/>
    `),
  },
  {
    id: 'curated-midnight-peaks',
    title: 'Alpine Night Peaks',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="100%" stop-color="#1E293B"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#ns)"/>
      <circle cx="640" cy="130" r="46" fill="#E2E8F0"/>
      <polygon points="0,600 220,240 440,600" fill="#334155"/>
      <polygon points="260,600 520,190 790,600" fill="#1E293B"/>
      <polygon points="520,190 462,285 524,262 574,295" fill="#F8FAFC" fill-opacity="0.82"/>
      <polygon points="140,600 370,310 620,600" fill="#0F172A"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="ns" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="100%" stop-color="#1E293B"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#ns)"/>
      <circle cx="640" cy="130" r="46" fill="#E2E8F0"/>
      <polygon points="0,600 220,240 440,600" fill="#334155"/>
      <polygon points="260,600 520,190 790,600" fill="#1E293B"/>
      <polygon points="520,190 462,285 524,262 574,295" fill="#F8FAFC" fill-opacity="0.82"/>
      <polygon points="140,600 370,310 620,600" fill="#0F172A"/>
    `),
  },
  {
    id: 'curated-rose-glass',
    title: 'Soft Coral Studio',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF1F2"/><stop offset="50%" stop-color="#FECDD3"/><stop offset="100%" stop-color="#FDA4AF"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#rg)"/>
      <circle cx="240" cy="240" r="160" fill="#FB7185" fill-opacity="0.35"/>
      <circle cx="560" cy="380" r="200" fill="#E11D48" fill-opacity="0.22"/>
      <rect x="200" y="150" width="400" height="300" rx="28" fill="#FFFFFF" fill-opacity="0.42" stroke="#FFFFFF" stroke-width="2"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FFF1F2"/><stop offset="50%" stop-color="#FECDD3"/><stop offset="100%" stop-color="#FDA4AF"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#rg)"/>
      <circle cx="240" cy="240" r="160" fill="#FB7185" fill-opacity="0.35"/>
      <circle cx="560" cy="380" r="200" fill="#E11D48" fill-opacity="0.22"/>
      <rect x="200" y="150" width="400" height="300" rx="28" fill="#FFFFFF" fill-opacity="0.42" stroke="#FFFFFF" stroke-width="2"/>
    `),
  },
  {
    id: 'curated-ocean-waves',
    title: 'Oceanic Glass Waves',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="oc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0C4A6E"/><stop offset="100%" stop-color="#0284C7"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#oc)"/>
      <path d="M0,260 C180,180 340,340 520,240 C650,170 730,220 800,200 L800,600 L0,600 Z" fill="#38BDF8" fill-opacity="0.35"/>
      <path d="M0,360 C220,280 390,440 580,340 C690,290 750,330 800,310 L800,600 L0,600 Z" fill="#BAE6FD" fill-opacity="0.28"/>
      <path d="M0,470 C210,410 430,520 800,430 L800,600 L0,600 Z" fill="#082F49" fill-opacity="0.5"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <defs>
        <linearGradient id="oc" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0C4A6E"/><stop offset="100%" stop-color="#0284C7"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#oc)"/>
      <path d="M0,260 C180,180 340,340 520,240 C650,170 730,220 800,200 L800,600 L0,600 Z" fill="#38BDF8" fill-opacity="0.35"/>
      <path d="M0,360 C220,280 390,440 580,340 C690,290 750,330 800,310 L800,600 L0,600 Z" fill="#BAE6FD" fill-opacity="0.28"/>
      <path d="M0,470 C210,410 430,520 800,430 L800,600 L0,600 Z" fill="#082F49" fill-opacity="0.5"/>
    `),
  },
  {
    id: 'curated-editorial-grid',
    title: 'Editorial Swiss Paper',
    author: 'Studio Library',
    width: 800,
    height: 600,
    source: 'curated',
    thumbUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#FAF8F5"/>
      <g stroke="#CBD5E1" stroke-width="1">
        <line x1="200" y1="0" x2="200" y2="600"/><line x1="400" y1="0" x2="400" y2="600"/><line x1="600" y1="0" x2="600" y2="600"/>
        <line x1="0" y1="150" x2="800" y2="150"/><line x1="0" y1="300" x2="800" y2="300"/><line x1="0" y1="450" x2="800" y2="450"/>
      </g>
      <circle cx="400" cy="300" r="140" fill="#DC2626"/>
      <rect x="400" y="160" width="200" height="280" fill="#0F172A" fill-opacity="0.88"/>
    `),
    fullUrl: makeSvgStockDataUrl(`
      <rect width="800" height="600" fill="#FAF8F5"/>
      <g stroke="#CBD5E1" stroke-width="1">
        <line x1="200" y1="0" x2="200" y2="600"/><line x1="400" y1="0" x2="400" y2="600"/><line x1="600" y1="0" x2="600" y2="600"/>
        <line x1="0" y1="150" x2="800" y2="150"/><line x1="0" y1="300" x2="800" y2="300"/><line x1="0" y1="450" x2="800" y2="450"/>
      </g>
      <circle cx="400" cy="300" r="140" fill="#DC2626"/>
      <rect x="400" y="160" width="200" height="280" fill="#0F172A" fill-opacity="0.88"/>
    `),
  },
];
