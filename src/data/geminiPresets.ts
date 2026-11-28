import { THEMED_GEMINI_PRESETS } from './geminiThemedPresets';

export type GeminiPresetCategory =
  | 'backgrounds'
  | 'spooky'
  | 'holiday'
  | 'animals'
  | 'objects'
  | 'characters'
  | 'scenes'
  | 'textures';

export type GeminiPresetKind = 'style' | 'themed';
export type GeminiMashupRole = 'subject' | 'object' | 'setting' | 'style';

export interface GeminiPresetCategoryMeta {
  id: GeminiPresetCategory;
  label: string;
  supportsSubject: boolean;
  subjectPlaceholder: string;
  subjectSuggestions: string[];
}

export interface GeminiPresetItem {
  id: string;
  category: GeminiPresetCategory;
  kind?: GeminiPresetKind;
  mashupRole?: GeminiMashupRole;
  mashupPhrase?: string;
  name: string;
  subtitle: string;
  /**
   * Placeholder style preview thumbnail (inline SVG data URL).
   * Swap this field with any real PNG/JPG/WebP path (e.g. '/samples/watercolor.jpg')
   * whenever you want to replace it with your own generated sample image.
   */
  previewUrl: string;
  promptTemplate: string;
  defaultSubject?: string;
  stylePool?: string[];
  moodPool: string[];
  palettePool: string[];
  lightingPool: string[];
}

export const GEMINI_PRESET_CATEGORIES: GeminiPresetCategoryMeta[] = [
  {
    id: 'backgrounds',
    label: 'Backgrounds',
    supportsSubject: false,
    subjectPlaceholder: '',
    subjectSuggestions: [],
  },
  {
    id: 'spooky',
    label: 'Spooky',
    supportsSubject: false,
    subjectPlaceholder: '',
    subjectSuggestions: [],
  },
  {
    id: 'holiday',
    label: 'Holiday',
    supportsSubject: false,
    subjectPlaceholder: '',
    subjectSuggestions: [],
  },
  {
    id: 'animals',
    label: 'Animals',
    supportsSubject: true,
    subjectPlaceholder: 'e.g. red fox, orange tabby, wearing a crown…',
    subjectSuggestions: ['Curious red fox', 'Fluffy corgi', 'Orange tabby', 'Snowy owl'],
  },
  {
    id: 'objects',
    label: 'Objects',
    supportsSubject: true,
    subjectPlaceholder: 'e.g. retro camera, ceramic mug, gold plated…',
    subjectSuggestions: ['Ceramic coffee cup', 'Retro camera', 'Running sneaker', 'Potted monstera'],
  },
  {
    id: 'characters',
    label: 'Characters',
    supportsSubject: true,
    subjectPlaceholder: 'e.g. creative founder, holding a guitar, cyborg…',
    subjectSuggestions: ['Creative designer', 'Coffee barista', 'Street musician', 'Space captain'],
  },
  {
    id: 'scenes',
    label: 'Scenes',
    supportsSubject: false,
    subjectPlaceholder: '',
    subjectSuggestions: [],
  },
  {
    id: 'textures',
    label: 'Textures',
    supportsSubject: false,
    subjectPlaceholder: '',
    subjectSuggestions: [],
  },
];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

// Handcrafted placeholder preview thumbnails evoking each visual style
// Easy to replace later by pointing any preset's previewUrl to a real generated image URL.
const PREVIEWS = {
  watercolorBg: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <filter id="b"><feGaussianBlur stdDeviation="16"/></filter>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FDF2F8"/><stop offset="100%" stop-color="#EFF6FF"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#g)"/>
      <circle cx="88" cy="95" r="78" fill="#F472B6" opacity="0.45" filter="url(#b)"/>
      <circle cx="222" cy="82" r="72" fill="#60A5FA" opacity="0.48" filter="url(#b)"/>
      <circle cx="164" cy="176" r="82" fill="#FBBF24" opacity="0.4" filter="url(#b)"/>
      <circle cx="258" cy="186" r="58" fill="#A78BFA" opacity="0.45" filter="url(#b)"/>
      <path d="M0 190 Q95 148 180 185 T320 165" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.6"/>
    </svg>
  `),
  meshGradient: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <filter id="m"><feGaussianBlur stdDeviation="24"/></filter>
      </defs>
      <rect width="320" height="240" fill="#0F172A"/>
      <ellipse cx="76" cy="64" rx="115" ry="92" fill="#6366F1" filter="url(#m)"/>
      <ellipse cx="252" cy="84" rx="108" ry="88" fill="#EC4899" filter="url(#m)"/>
      <ellipse cx="182" cy="204" rx="126" ry="86" fill="#06B6D4" filter="url(#m)"/>
      <ellipse cx="64" cy="196" rx="84" ry="70" fill="#F59E0B" opacity="0.7" filter="url(#m)"/>
    </svg>
  `),
  neonCyberpunk: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#09061A"/><stop offset="65%" stop-color="#2E1065"/><stop offset="100%" stop-color="#831843"/>
        </linearGradient>
        <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#EC4899"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#sky)"/>
      <circle cx="160" cy="112" r="46" fill="url(#sun)"/>
      <g stroke="#22D3EE" stroke-width="1.4" opacity="0.72">
        <line x1="0" y1="158" x2="320" y2="158"/>
        <line x1="0" y1="176" x2="320" y2="176"/>
        <line x1="0" y1="200" x2="320" y2="200"/>
        <line x1="0" y1="228" x2="320" y2="228"/>
        <line x1="160" y1="145" x2="20" y2="240"/>
        <line x1="160" y1="145" x2="95" y2="240"/>
        <line x1="160" y1="145" x2="160" y2="240"/>
        <line x1="160" y1="145" x2="225" y2="240"/>
        <line x1="160" y1="145" x2="300" y2="240"/>
      </g>
      <rect x="28" y="88" width="24" height="58" fill="#0F172A" stroke="#22D3EE" stroke-width="1.2"/>
      <rect x="260" y="72" width="30" height="74" fill="#0F172A" stroke="#F472B6" stroke-width="1.2"/>
    </svg>
  `),
  paperCutout: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <filter id="ds"><feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#0F172A" flood-opacity="0.22"/></filter>
      </defs>
      <rect width="320" height="240" fill="#FEF3C7"/>
      <path d="M0 78 Q90 36 185 74 T320 52 L320 240 L0 240 Z" fill="#FDBA74" filter="url(#ds)"/>
      <path d="M0 126 Q110 88 210 132 T320 112 L320 240 L0 240 Z" fill="#FB7185" filter="url(#ds)"/>
      <path d="M0 174 Q120 144 235 182 T320 166 L320 240 L0 240 Z" fill="#4F46E5" filter="url(#ds)"/>
      <circle cx="242" cy="46" r="22" fill="#FDE68A"/>
    </svg>
  `),
  bauhaus: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F7F3E8"/>
      <circle cx="104" cy="112" r="64" fill="#E11D48"/>
      <rect x="164" y="34" width="118" height="92" fill="#1D4ED8"/>
      <polygon points="164,210 282,210 223,124" fill="#F59E0B"/>
      <rect x="44" y="172" width="120" height="26" fill="#111827"/>
      <circle cx="224" cy="80" r="22" fill="#F7F3E8"/>
    </svg>
  `),
  botanicalInk: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F5F5F0"/>
      <g fill="none" stroke="#1E3A2F" stroke-width="2.4" stroke-linecap="round">
        <path d="M72 225 Q118 140 164 46"/>
        <path d="M126 124 Q82 104 68 72 Q104 78 126 124 Z" fill="#D1FAE5"/>
        <path d="M144 90 Q196 64 222 36 Q204 82 144 90 Z" fill="#A7F3D0"/>
        <path d="M108 164 Q166 144 202 156 Q164 192 108 164 Z" fill="#6EE7B7"/>
        <path d="M214 228 Q232 162 272 110"/>
        <path d="M242 152 Q210 132 204 106 Q236 118 242 152 Z" fill="#D1FAE5"/>
      </g>
    </svg>
  `),
  clay3d: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <radialGradient id="c1" cx="34%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#FFF1F2"/><stop offset="45%" stop-color="#FB7185"/><stop offset="100%" stop-color="#BE123C"/>
        </radialGradient>
        <radialGradient id="c2" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#FEF9C3"/><stop offset="55%" stop-color="#FBBF24"/><stop offset="100%" stop-color="#D97706"/>
        </radialGradient>
        <filter id="cs"><feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#9F1239" flood-opacity="0.22"/></filter>
      </defs>
      <rect width="320" height="240" fill="#FFF7ED"/>
      <ellipse cx="160" cy="196" rx="76" ry="16" fill="#FED7AA"/>
      <rect x="92" y="56" width="136" height="122" rx="44" fill="url(#c1)" filter="url(#cs)"/>
      <circle cx="210" cy="84" r="34" fill="url(#c2)"/>
      <ellipse cx="136" cy="92" rx="22" ry="11" fill="#FFFFFF" opacity="0.38" transform="rotate(-20 136 92)"/>
    </svg>
  `),
  isometric: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#EEF2FF"/>
      <g transform="translate(160,124)">
        <polygon points="0,-68 74,-28 0,12 -74,-28" fill="#818CF8"/>
        <polygon points="-74,-28 0,12 0,84 -74,44" fill="#4F46E5"/>
        <polygon points="74,-28 0,12 0,84 74,44" fill="#3730A3"/>
        <polygon points="0,-46 40,-24 0,-2 -40,-24" fill="#C7D2FE"/>
        <polygon points="-36,-6 -12,7 -12,38 -36,25" fill="#E0E7FF" opacity="0.8"/>
        <polygon points="16,22 44,7 44,36 16,51" fill="#A5B4FC" opacity="0.75"/>
      </g>
    </svg>
  `),
  glassmorphism: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="gb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#312E81"/><stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#gb)"/>
      <circle cx="110" cy="86" r="56" fill="#38BDF8"/>
      <circle cx="218" cy="156" r="62" fill="#F472B6"/>
      <rect x="74" y="48" width="172" height="144" rx="28" fill="#FFFFFF" fill-opacity="0.18" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2"/>
      <circle cx="160" cy="120" r="36" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.5"/>
    </svg>
  `),
  lowPoly: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F0FDFA"/>
      <polygon points="160,26 236,92 160,118" fill="#2DD4BF"/>
      <polygon points="160,26 84,92 160,118" fill="#5EEAD4"/>
      <polygon points="84,92 160,118 112,196" fill="#14B8A6"/>
      <polygon points="236,92 160,118 208,196" fill="#0D9488"/>
      <polygon points="160,118 112,196 208,196" fill="#0F766E"/>
      <polygon points="160,214 112,196 208,196" fill="#115E59"/>
    </svg>
  `),
  vinylSticker: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <filter id="ss"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0F172A" flood-opacity="0.16"/></filter>
      </defs>
      <rect width="320" height="240" fill="#F1F5F9"/>
      <g filter="url(#ss)">
        <path d="M160 32 L188 86 L248 96 L204 138 L214 198 L160 170 L106 198 L116 138 L72 96 L132 86 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="22" stroke-linejoin="round"/>
        <path d="M160 40 L186 90 L240 99 L200 137 L209 191 L160 165 L111 191 L120 137 L80 99 L134 90 Z" fill="#FACC15" stroke="#1E293B" stroke-width="4" stroke-linejoin="round"/>
        <circle cx="144" cy="118" r="5" fill="#1E293B"/>
        <circle cx="176" cy="118" r="5" fill="#1E293B"/>
        <path d="M148 134 Q160 146 172 134" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>
      </g>
    </svg>
  `),
  risograph: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#FAF6EE"/>
      <circle cx="144" cy="116" r="64" fill="#F43F5E" opacity="0.82"/>
      <circle cx="182" cy="124" r="64" fill="#2563EB" opacity="0.72" style="mix-blend-mode:multiply"/>
      <rect x="86" y="156" width="148" height="28" fill="#F59E0B" opacity="0.85"/>
    </svg>
  `),
  clayAnimal: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <radialGradient id="fox" cx="38%" cy="28%" r="72%">
          <stop offset="0%" stop-color="#FDBA74"/><stop offset="60%" stop-color="#F97316"/><stop offset="100%" stop-color="#C2410C"/>
        </radialGradient>
      </defs>
      <rect width="320" height="240" fill="#ECFDF5"/>
      <ellipse cx="160" cy="202" rx="72" ry="14" fill="#A7F3D0"/>
      <polygon points="104,96 92,42 142,74" fill="#EA580C"/>
      <polygon points="216,96 228,42 178,74" fill="#EA580C"/>
      <ellipse cx="160" cy="134" rx="68" ry="60" fill="url(#fox)"/>
      <ellipse cx="160" cy="156" rx="46" ry="34" fill="#FFF7ED"/>
      <circle cx="136" cy="124" r="7" fill="#1E293B"/>
      <circle cx="184" cy="124" r="7" fill="#1E293B"/>
      <ellipse cx="160" cy="144" rx="9" ry="6" fill="#1E293B"/>
    </svg>
  `),
  watercolorAnimal: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs><filter id="wb"><feGaussianBlur stdDeviation="10"/></filter></defs>
      <rect width="320" height="240" fill="#FAF8F5"/>
      <circle cx="160" cy="122" r="72" fill="#93C5FD" opacity="0.45" filter="url(#wb)"/>
      <circle cx="188" cy="100" r="50" fill="#FDE68A" opacity="0.5" filter="url(#wb)"/>
      <ellipse cx="158" cy="132" rx="54" ry="44" fill="#3B82F6" opacity="0.72"/>
      <circle cx="196" cy="96" r="24" fill="#1D4ED8" opacity="0.82"/>
      <polygon points="218,92 240,98 218,104" fill="#F59E0B"/>
      <circle cx="204" cy="92" r="3.5" fill="#FFFFFF"/>
    </svg>
  `),
  origamiAnimal: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#EEF2FF"/>
      <polygon points="100,176 160,68 206,176" fill="#6366F1"/>
      <polygon points="160,68 242,102 206,176" fill="#4338CA"/>
      <polygon points="160,68 118,46 100,114" fill="#818CF8"/>
      <polygon points="100,176 68,144 134,122" fill="#A5B4FC"/>
      <polygon points="206,176 254,162 224,126" fill="#312E81"/>
    </svg>
  `),
  gouacheAnimal: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#FEF9C3"/>
      <circle cx="160" cy="134" r="64" fill="#78350F"/>
      <circle cx="114" cy="84" r="22" fill="#78350F"/>
      <circle cx="206" cy="84" r="22" fill="#78350F"/>
      <ellipse cx="160" cy="148" rx="34" ry="26" fill="#FDE68A"/>
      <circle cx="138" cy="122" r="6" fill="#1E293B"/>
      <circle cx="182" cy="122" r="6" fill="#1E293B"/>
      <circle cx="160" cy="140" r="7" fill="#1E293B"/>
    </svg>
  `),
  neonMascot: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#090D1F"/>
      <circle cx="160" cy="122" r="66" fill="#1E1B4B" stroke="#22D3EE" stroke-width="4"/>
      <polygon points="116,74 102,34 146,60" fill="#EC4899"/>
      <polygon points="204,74 218,34 174,60" fill="#EC4899"/>
      <rect x="116" y="102" width="88" height="24" rx="12" fill="#22D3EE"/>
      <circle cx="140" cy="114" r="5" fill="#090D1F"/>
      <circle cx="180" cy="114" r="5" fill="#090D1F"/>
    </svg>
  `),
  engravingAnimal: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F5F0E6"/>
      <circle cx="160" cy="120" r="76" fill="none" stroke="#292524" stroke-width="2" stroke-dasharray="4 3"/>
      <ellipse cx="160" cy="128" rx="46" ry="54" fill="none" stroke="#292524" stroke-width="2.2"/>
      <circle cx="142" cy="110" r="10" fill="none" stroke="#292524" stroke-width="2"/>
      <circle cx="178" cy="110" r="10" fill="none" stroke="#292524" stroke-width="2"/>
      <polygon points="160,118 152,134 168,134" fill="#292524"/>
      <path d="M126 150 Q160 174 194 150" fill="none" stroke="#292524" stroke-width="1.8"/>
    </svg>
  `),
  cottonPaper: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F5F1E8"/>
      <g stroke="#D6CEC0" stroke-width="1" opacity="0.65">
        <path d="M0 32 Q160 28 320 36"/><path d="M0 78 Q160 84 320 74"/>
        <path d="M0 124 Q160 118 320 128"/><path d="M0 172 Q160 178 320 168"/>
        <path d="M0 212 Q160 206 320 216"/>
      </g>
      <circle cx="72" cy="64" r="2" fill="#A8A29E"/><circle cx="218" cy="148" r="2.2" fill="#A8A29E"/>
      <circle cx="144" cy="192" r="1.8" fill="#A8A29E"/><circle cx="264" cy="52" r="1.8" fill="#A8A29E"/>
    </svg>
  `),
  liquidChrome: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="ch" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0F172A"/><stop offset="28%" stop-color="#E2E8F0"/>
          <stop offset="52%" stop-color="#475569"/><stop offset="76%" stop-color="#F8FAFC"/>
          <stop offset="100%" stop-color="#1E293B"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#ch)"/>
      <path d="M0 92 Q80 42 160 108 T320 96 L320 164 Q230 210 148 148 T0 164 Z" fill="#FFFFFF" opacity="0.28"/>
    </svg>
  `),
  terrazzo: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F8F5F0"/>
      <polygon points="34,42 74,28 84,68 42,74" fill="#D97706"/>
      <polygon points="136,24 188,36 168,78 122,60" fill="#334155"/>
      <polygon points="236,38 286,52 268,94 226,76" fill="#E11D48" opacity="0.82"/>
      <polygon points="62,126 112,114 120,164 74,174" fill="#0F766E"/>
      <polygon points="172,118 214,104 226,148 178,158" fill="#F59E0B"/>
      <polygon points="256,142 298,136 292,196 246,184" fill="#475569"/>
      <polygon points="116,192 166,182 178,224 128,228" fill="#FB7185"/>
    </svg>
  `),
  wovenLinen: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <pattern id="ln" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="#E7E0D3"/>
          <rect width="8" height="8" fill="#DDD4C3"/><rect x="8" y="8" width="8" height="8" fill="#DDD4C3"/>
          <line x1="0" y1="4" x2="16" y2="4" stroke="#C7BBA6" stroke-width="1"/>
          <line x1="4" y1="0" x2="4" y2="16" stroke="#C7BBA6" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="320" height="240" fill="url(#ln)"/>
    </svg>
  `),
  holographic: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#A5F3FC"/><stop offset="30%" stop-color="#E9D5FF"/>
          <stop offset="60%" stop-color="#FBCFE8"/><stop offset="100%" stop-color="#FEF08A"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#hg)"/>
      <path d="M-20 180 Q110 70 210 150 T350 70" fill="none" stroke="#FFFFFF" stroke-width="28" opacity="0.45"/>
      <path d="M-10 90 Q130 190 250 90 T340 160" fill="none" stroke="#818CF8" stroke-width="18" opacity="0.32"/>
    </svg>
  `),
  terracotta: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="tc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#C26D4A"/><stop offset="100%" stop-color="#9A4528"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#tc)"/>
      <path d="M0 64 Q120 40 240 76 T320 62" fill="none" stroke="#E8A98B" stroke-width="22" opacity="0.22"/>
      <path d="M0 168 Q140 132 260 176 T320 158" fill="none" stroke="#6E2D17" stroke-width="26" opacity="0.24"/>
    </svg>
  `),
  editorialPortrait: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="ep" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1E293B"/><stop offset="100%" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#ep)"/>
      <circle cx="216" cy="76" r="78" fill="#F59E0B" opacity="0.25"/>
      <circle cx="160" cy="96" r="38" fill="#FDBA74"/>
      <path d="M96 226 Q104 152 160 152 Q216 152 224 226 Z" fill="#E2E8F0"/>
    </svg>
  `),
  clayAvatar: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#EDE9FE"/>
      <circle cx="160" cy="100" r="44" fill="#FDBA74"/>
      <path d="M118 88 Q160 44 202 88" fill="#4F46E5"/>
      <rect x="108" y="150" width="104" height="72" rx="34" fill="#6366F1"/>
      <circle cx="144" cy="102" r="5" fill="#1E293B"/>
      <circle cx="176" cy="102" r="5" fill="#1E293B"/>
    </svg>
  `),
  flatVectorPerson: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#FEF3C7"/>
      <circle cx="160" cy="120" r="82" fill="#FDE68A"/>
      <circle cx="160" cy="92" r="32" fill="#0F172A"/>
      <path d="M108 214 C112 146 208 146 212 214 Z" fill="#EC4899"/>
      <rect x="142" y="128" width="36" height="28" rx="14" fill="#0F172A"/>
    </svg>
  `),
  film35mm: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="fm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#D97706"/><stop offset="55%" stop-color="#78350F"/><stop offset="100%" stop-color="#1C1917"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#fm)"/>
      <circle cx="160" cy="98" r="34" fill="#FDE68A" opacity="0.85"/>
      <path d="M102 224 Q112 152 160 152 Q208 152 218 224 Z" fill="#292524"/>
      <rect x="0" y="0" width="36" height="240" fill="#FB923C" opacity="0.22"/>
    </svg>
  `),
  charcoalSketch: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#F4F4F5"/>
      <ellipse cx="160" cy="100" rx="36" ry="44" fill="none" stroke="#27272A" stroke-width="3"/>
      <path d="M104 218 Q122 154 160 154 Q198 154 216 218" fill="none" stroke="#27272A" stroke-width="3"/>
      <path d="M126 76 Q160 44 196 80" fill="none" stroke="#52525B" stroke-width="4"/>
      <line x1="88" y1="186" x2="124" y2="162" stroke="#71717A" stroke-width="1.5"/>
      <line x1="204" y1="164" x2="238" y2="192" stroke="#71717A" stroke-width="1.5"/>
    </svg>
  `),
  animeCel: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="an" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#E0F2FE"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#an)"/>
      <circle cx="240" cy="52" r="28" fill="#FFFFFF" opacity="0.85"/>
      <circle cx="160" cy="106" r="40" fill="#FFEDD5" stroke="#1E293B" stroke-width="2.5"/>
      <path d="M116 96 Q160 40 204 96 L192 84 L160 72 L128 84 Z" fill="#1D4ED8"/>
      <path d="M108 224 Q120 154 160 154 Q200 154 212 224 Z" fill="#1E293B"/>
    </svg>
  `),
  isometricDiorama: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#E0F2FE"/>
      <polygon points="160,196 64,144 160,92 256,144" fill="#4ADE80"/>
      <polygon points="64,144 160,196 160,218 64,166" fill="#92400E"/>
      <polygon points="256,144 160,196 160,218 256,166" fill="#78350F"/>
      <polygon points="160,118 112,92 160,66 208,92" fill="#F97316"/>
      <polygon points="112,92 160,118 160,158 112,132" fill="#FFF7ED"/>
      <polygon points="208,92 160,118 160,158 208,132" fill="#FED7AA"/>
    </svg>
  `),
  ghibliMeadow: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="gm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#38BDF8"/><stop offset="65%" stop-color="#BAE6FD"/><stop offset="100%" stop-color="#FEF9C3"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#gm)"/>
      <circle cx="90" cy="64" r="30" fill="#FFFFFF"/><circle cx="122" cy="70" r="24" fill="#FFFFFF"/>
      <circle cx="64" cy="74" r="22" fill="#FFFFFF"/>
      <path d="M0 162 Q100 112 200 156 T320 144 L320 240 L0 240 Z" fill="#4ADE80"/>
      <path d="M0 192 Q130 154 240 194 T320 184 L320 240 L0 240 Z" fill="#16A34A"/>
    </svg>
  `),
  watercolorCity: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs><filter id="wc"><feGaussianBlur stdDeviation="8"/></filter></defs>
      <rect width="320" height="240" fill="#FFF7ED"/>
      <circle cx="176" cy="72" r="52" fill="#FDBA74" opacity="0.6" filter="url(#wc)"/>
      <rect x="44" y="102" width="44" height="106" fill="#93C5FD" opacity="0.72"/>
      <rect x="98" y="76" width="52" height="132" fill="#F472B6" opacity="0.62"/>
      <rect x="160" y="92" width="48" height="116" fill="#A78BFA" opacity="0.66"/>
      <rect x="218" y="114" width="54" height="94" fill="#6EE7B7" opacity="0.7"/>
      <rect x="0" y="204" width="320" height="36" fill="#CBD5E1" opacity="0.65"/>
    </svg>
  `),
  cozyLofi: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <rect width="320" height="240" fill="#1E1B4B"/>
      <rect x="168" y="34" width="112" height="96" rx="6" fill="#312E81" stroke="#FDBA74" stroke-width="4"/>
      <circle cx="242" cy="64" r="14" fill="#FEF08A"/>
      <rect x="34" y="156" width="252" height="60" rx="8" fill="#4C1D95"/>
      <circle cx="96" cy="118" r="32" fill="#F97316" opacity="0.35"/>
      <rect x="78" y="110" width="36" height="46" rx="6" fill="#FDBA74"/>
    </svg>
  `),
  scifiBrutalist: svgToDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="sb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE68A"/><stop offset="65%" stop-color="#FB923C"/><stop offset="100%" stop-color="#9A3412"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#sb)"/>
      <circle cx="160" cy="88" r="38" fill="#FFFBEB" opacity="0.9"/>
      <polygon points="36,240 84,84 134,84 114,240" fill="#1E293B"/>
      <polygon points="194,240 212,68 274,68 292,240" fill="#0F172A"/>
      <rect x="0" y="198" width="320" height="42" fill="#0F172A" opacity="0.85"/>
    </svg>
  `),
};

const STYLE_GEMINI_PRESETS: GeminiPresetItem[] = [
  // 1. BACKGROUNDS (Art Styles)
  {
    id: 'bg-watercolor',
    category: 'backgrounds',
    name: 'Watercolor',
    subtitle: 'Soft hand-painted washes & blooms',
    previewUrl: PREVIEWS.watercolorBg,
    promptTemplate:
      'Create an airy, gallery-quality abstract watercolor wash background on cold-press cotton paper. Features organic wet-on-wet pigment blooms, feathered edges, delicate granulation, and generous clean breathing room in the center for graphic typography. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. No text, no watermarks, high-resolution editorial finish.',
    moodPool: ['serene and poetic', 'dreamy coastal calm', 'uplifting springtime freshness', 'warm golden nostalgia'],
    palettePool: ['blush rose, dusty sky blue, and warm cream', 'sage green, pale ochre, and ivory', 'soft lavender, peach mist, and alabaster', 'cerulean blue, seafoam, and sunlit sand'],
    lightingPool: ['soft diffused morning daylight', 'gentle sunlit studio wash', 'luminous airy ambient glow'],
  },
  {
    id: 'bg-mesh-gradient',
    category: 'backgrounds',
    name: 'Mesh Gradient',
    subtitle: 'Silky luminous aura color fields',
    previewUrl: PREVIEWS.meshGradient,
    promptTemplate:
      'Generate a sleek, modern fluid mesh gradient background with silky overlapping light ribbons, ultra-smooth organic color transitions, and subtle fine analog film grain. Ideal as a hero graphic backdrop with balanced negative space. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Clean, ultra-crisp, zero text or logos.',
    moodPool: ['futuristic luxury', 'calm digital elegance', 'energetic creative studio', 'deep velvet midnight'],
    palettePool: ['electric indigo, magenta glow, and cyan', 'deep navy, aurora teal, and violet', 'warm coral, apricot gold, and soft plum', 'emerald mist, cobalt, and pearlescent white'],
    lightingPool: ['ethereal internal luminescence', 'velvety diffused neon aura', 'soft prismatic rim glow'],
  },
  {
    id: 'bg-neon-cyberpunk',
    category: 'backgrounds',
    name: 'Neon Cyberpunk',
    subtitle: 'Synthwave horizon & glowing haze',
    previewUrl: PREVIEWS.neonCyberpunk,
    promptTemplate:
      'Design a cinematic neon cyberpunk atmospheric background with glowing holographic light streaks, misty rain-slicked reflections, subtle synthwave depth, and dramatic dark space ready for bold headline text. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Crisp 4K graphic design quality, no text or letters.',
    moodPool: ['electric nocturnal energy', 'moody neo-Tokyo rain', 'sleek retro-future pulse', 'high-contrast sci-fi drama'],
    palettePool: ['electric cyan, hot magenta, and midnight violet', 'laser pink, deep ultraviolet, and amber accents', 'acid teal, cobalt blue, and obsidian black'],
    lightingPool: ['volumetric neon haze and rim light', 'wet specular reflections and bokeh glow', 'dramatic backlit cyberpunk fog'],
  },
  {
    id: 'bg-paper-cutout',
    category: 'backgrounds',
    name: 'Paper Cutout',
    subtitle: 'Layered tactile craft relief',
    previewUrl: PREVIEWS.paperCutout,
    promptTemplate:
      'Create a tactile 3D layered paper-cutout background made of thick matte art cardstock waves and sculptural curves casting crisp soft shadows between layers. Clean central area suitable for a poster or slide backdrop. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Studio macro photography look, no text.',
    moodPool: ['playful modern craft', 'warm editorial minimalism', 'sophisticated architectural calm', 'sunny Mediterranean warmth'],
    palettePool: ['terracotta, warm sand, coral, and deep indigo', 'butter yellow, sage, cream, and forest teal', 'blush pink, peach, burgundy, and ivory'],
    lightingPool: ['soft angled studio key light casting gentle paper shadows', 'warm afternoon directional sunlight', 'crisp gallery overhead lighting'],
  },
  {
    id: 'bg-bauhaus',
    category: 'backgrounds',
    name: 'Bauhaus Swiss',
    subtitle: 'Bold geometric modernist grid',
    previewUrl: PREVIEWS.bauhaus,
    promptTemplate:
      'Compose a museum-grade Swiss Bauhaus modernist graphic background featuring balanced geometric arcs, overlapping circles, clean architectural blocks, and subtle vintage archival paper texture. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Flat printmaking precision, crisp edges, no text or typography.',
    moodPool: ['confident modernist clarity', 'playful mid-century gallery', 'refined architectural balance', 'bold exhibition poster energy'],
    palettePool: ['vermilion red, cobalt blue, ochre yellow, and warm off-white', 'charcoal ink, burnt orange, teal, and bone', 'forest green, mustard, cream, and deep navy'],
    lightingPool: ['even archival flat-lay print lighting', 'soft natural gallery illumination'],
  },
  {
    id: 'bg-botanical-ink',
    category: 'backgrounds',
    name: 'Botanical Ink',
    subtitle: 'Delicate foliage framing & wash',
    previewUrl: PREVIEWS.botanicalInk,
    promptTemplate:
      'Illustrate an elegant botanical ink-and-wash background with delicate hand-drawn leaves and stems framing the edges, leaving an open uncluttered center for graphic design copy. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Refined fine-line editorial illustration on textured paper, no text.',
    moodPool: ['organic apothecary elegance', 'tranquil conservatory morning', 'timeless heirloom stationery', 'fresh Nordic botanical calm'],
    palettePool: ['deep eucalyptus, sage wash, and warm alabaster', 'olive ink, muted gold, and soft parchment', 'midnight botanical blue, dusty mint, and ivory'],
    lightingPool: ['soft natural window daylight', 'gentle even daylight on matte paper'],
  },

  // 2. OBJECTS
  {
    id: 'obj-3d-clay',
    category: 'objects',
    name: '3D Clay',
    subtitle: 'Chunky matte sculpted studio render',
    previewUrl: PREVIEWS.clay3d,
    promptTemplate:
      'Create a charming, tactile 3D clay render of {subject}, sculpted with smooth rounded forms, subtle matte polymer clay texture, and delightful toy-like proportions. Centered composition isolated on a clean, solid soft pastel background for easy cutout and graphic placement. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Octane/Blender Cycles studio quality, no text.',
    defaultSubject: 'a cozy ceramic coffee cup with rising steam',
    moodPool: ['playful and approachable', 'whimsical modern SaaS charm', 'warm handcrafted delight', 'crisp minimal studio elegance'],
    palettePool: ['coral peach, butter yellow, and soft cream', 'periwinkle blue, mint, and warm ivory', 'terracotta, sage green, and blush pink', 'lavender, sky blue, and soft apricot'],
    lightingPool: ['soft global illumination with smooth clay shadows', 'warm three-point studio softbox lighting', 'bright airy daylight bounce'],
  },
  {
    id: 'obj-isometric',
    category: 'objects',
    name: 'Isometric',
    subtitle: 'Crisp 3D orthographic mini-icon',
    previewUrl: PREVIEWS.isometric,
    promptTemplate:
      'Design an ultra-clean 3D isometric illustration of {subject} rendered at a precise 30-degree orthographic angle with beveled edges, rich micro-details, and smooth satin materials. Isolated cleanly on a plain neutral background with a soft grounded contact shadow. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Product-design icon polish, no text.',
    defaultSubject: 'a sleek retro instant camera',
    moodPool: ['crisp tech-editorial precision', 'cheerful miniature world', 'refined architectural clarity', 'modern design-system polish'],
    palettePool: ['indigo, sky blue, white, and warm amber highlights', 'teal, coral accent, slate, and crisp ivory', 'violet, pastel mint, and pearl gray'],
    lightingPool: ['clean directional top-left studio key light', 'bright softbox lighting with gentle ambient occlusion'],
  },
  {
    id: 'obj-glassmorphism',
    category: 'objects',
    name: 'Glass 3D',
    subtitle: 'Frosted refractive translucent icon',
    previewUrl: PREVIEWS.glassmorphism,
    promptTemplate:
      'Render a premium frosted glassmorphism 3D object of {subject}, crafted from translucent satin glass, iridescent acrylic edges, and subtle internal light refraction. Centered hero composition against a clean dark or soft solid background for easy compositing. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Ultra-clean Cinema4D aesthetic, no text.',
    defaultSubject: 'a geometric floating hourglass',
    moodPool: ['sleek futuristic sophistication', 'crystalline luxury minimalism', 'luminous modern UI elegance'],
    palettePool: ['frosted ice white, cobalt cyan, and violet refraction', 'translucent rose quartz, gold rim, and deep slate', 'iridescent pearl, emerald tint, and sapphire'],
    lightingPool: ['crisp rim lighting with glowing caustics', 'prismatic studio backlight with soft reflections'],
  },
  {
    id: 'obj-low-poly',
    category: 'objects',
    name: 'Low-Poly',
    subtitle: 'Faceted crystalline geometric art',
    previewUrl: PREVIEWS.lowPoly,
    promptTemplate:
      'Create a striking low-poly geometric 3D artwork of {subject}, constructed from crisp triangular facets with flat-shaded color gradations and clean polygonal symmetry. Centered on a clean solid background with subtle shadow underneath. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Modern digital sculpture look, no text.',
    defaultSubject: 'a potted geometric succulent plant',
    moodPool: ['bold modern minimalism', 'crisp crystalline clarity', 'vibrant indie-game artistry', 'sculptural gallery chic'],
    palettePool: ['turquoise, emerald, mint, and crisp white', 'sunset coral, magenta, and golden amber', 'cobalt blue, indigo, and glacial cyan'],
    lightingPool: ['sharp directional facet lighting highlighting flat planes', 'clean sunlit studio rim illumination'],
  },
  {
    id: 'obj-vinyl-sticker',
    category: 'objects',
    name: 'Die-Cut Sticker',
    subtitle: 'Bold outlines & glossy white border',
    previewUrl: PREVIEWS.vinylSticker,
    promptTemplate:
      'Illustrate a playful die-cut vinyl sticker of {subject}, with confident clean ink outlines, expressive stylized proportions, vibrant flat-plus-cel shading, and a thick crisp white sticker border around the silhouette. Isolated on a plain neutral background. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. No text or watermarks.',
    defaultSubject: 'a stylish retro running sneaker',
    moodPool: ['upbeat indie zine charm', 'bold streetwear pop', 'cheerful nostalgic stationery', 'quirky creative studio vibe'],
    palettePool: ['sunshine yellow, cobalt, cherry red, and ink black', 'mint green, bubblegum pink, lilac, and cream', 'tangerine, teal, warm mustard, and charcoal'],
    lightingPool: ['subtle glossy vinyl sheen with clean flat illustration clarity'],
  },
  {
    id: 'obj-risograph',
    category: 'objects',
    name: 'Risograph',
    subtitle: 'Halftone duotone print texture',
    previewUrl: PREVIEWS.risograph,
    promptTemplate:
      'Create a stylish Risograph print illustration of {subject} using vibrant soy-ink overprinting, subtle halftone grain, slight charming color-plate misregistration, and bold editorial shapes on a clean off-white paper background. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Indie art print aesthetic, no text.',
    defaultSubject: 'a vintage mid-century desk lamp',
    moodPool: ['arty editorial nostalgia', 'bold graphic design studio', 'playful contemporary printshop'],
    palettePool: ['fluorescent pink, cobalt blue, and sunflower yellow', 'bright vermilion, emerald green, and warm cream', 'royal purple, tangerine, and teal'],
    lightingPool: ['flat tactile printmaking finish with rich ink grain'],
  },

  // 3. ANIMALS
  {
    id: 'ani-3d-clay',
    category: 'animals',
    name: '3D Clay Critter',
    subtitle: 'Adorable sculpted character render',
    previewUrl: PREVIEWS.clayAnimal,
    promptTemplate:
      'Create an adorable, high-craft 3D clay figurine of {subject} with expressive eyes, smooth rounded matte clay surfaces, subtle thumbprint craft warmth, and endearing posture. Centered full-body shot on a clean solid pastel background ready to place in a design. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Pixar-meets-stop-motion studio finish, no text.',
    defaultSubject: 'a curious little red fox wearing a tiny scarf',
    moodPool: ['heartwarming storybook joy', 'playful charming curiosity', 'cozy autumn whimsy', 'cheerful friendly character'],
    palettePool: ['warm burnt orange, cream, and sage backdrop', 'honey gold, cocoa brown, and sky pastel', 'soft charcoal, peach blush, and mint tint'],
    lightingPool: ['soft wrap-around studio softbox light with gentle floor shadow', 'warm golden bounce light'],
  },
  {
    id: 'ani-watercolor',
    category: 'animals',
    name: 'Watercolor',
    subtitle: 'Expressive brushwork & soft splatters',
    previewUrl: PREVIEWS.watercolorAnimal,
    promptTemplate:
      'Paint an expressive fine-art watercolor illustration of {subject} on clean white cold-press paper, blending crisp detailed focal brushwork around the eyes with loose translucent pigment washes and delicate paint blooms fading cleanly into white margins. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Gallery illustration quality, no text.',
    defaultSubject: 'a graceful snowy owl mid-glide',
    moodPool: ['poetic nature serenity', 'lively expressive grace', 'delicate storybook wonder', 'fresh airy elegance'],
    palettePool: ['indigo, cerulean, warm ochre, and soft sepia', 'terracotta, teal wash, and sunlit gold', 'plum, rose mist, and sage green'],
    lightingPool: ['luminous translucent daylight glowing through paper'],
  },
  {
    id: 'ani-low-poly',
    category: 'animals',
    name: 'Low-Poly Origami',
    subtitle: 'Geometric folded & faceted wildlife',
    previewUrl: PREVIEWS.origamiAnimal,
    promptTemplate:
      'Design a striking low-poly origami sculpture of {subject}, built from crisp folded geometric paper planes and faceted shadows with clean modern proportions. Centered on a clean solid light background. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Minimalist architectural craft render, no text.',
    defaultSubject: 'a leaping geometric koi fish',
    moodPool: ['sleek modern precision', 'serene sculptural elegance', 'dynamic geometric motion'],
    palettePool: ['royal indigo, periwinkle, and crisp ivory', 'coral vermilion, peach, and snow white', 'emerald, jade, and warm gold facets'],
    lightingPool: ['crisp angled studio light emphasizing folded crease edges'],
  },
  {
    id: 'ani-gouache',
    category: 'animals',
    name: 'Storybook Gouache',
    subtitle: 'Cozy matte picture-book charm',
    previewUrl: PREVIEWS.gouacheAnimal,
    promptTemplate:
      'Illustrate {subject} in a lush matte gouache picture-book style with visible soft dry-brush texture, charming proportions, and warm handcrafted character. Clean uncluttered cream background for easy graphic layout use. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Award-winning children’s book art direction, no text.',
    defaultSubject: 'a cheerful fluffy corgi holding a wildflower',
    moodPool: ['cozy woodland nostalgia', 'sunny cheerful whimsy', 'gentle cottagecore warmth'],
    palettePool: ['warm chestnut, buttercream, moss green, and berry red', 'ochre yellow, slate blue, and cream', 'muted teal, terracotta, and soft peach'],
    lightingPool: ['warm dappled afternoon storybook sunlight'],
  },
  {
    id: 'ani-neon-mascot',
    category: 'animals',
    name: 'Neon Cyberpunk',
    subtitle: 'Glowing futuristic esports mascot',
    previewUrl: PREVIEWS.neonMascot,
    promptTemplate:
      'Create a bold neon cyberpunk stylized illustration of {subject} with sleek futuristic visor accents, crisp glowing cyan and magenta rim highlights, and dynamic graphic silhouette centered against a clean deep midnight backdrop. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. High-impact vector-meets-3D finish, no text.',
    defaultSubject: 'a sleek cybernetic Shiba Inu',
    moodPool: ['bold electric confidence', 'high-energy synthwave cool', 'sleek futuristic attitude'],
    palettePool: ['electric cyan, hot pink, and deep indigo', 'neon lime, ultraviolet, and obsidian', 'amber laser, electric blue, and dark slate'],
    lightingPool: ['intense neon rim lighting and glossy edge highlights'],
  },
  {
    id: 'ani-engraving',
    category: 'animals',
    name: 'Vintage Engraving',
    subtitle: 'Fine crosshatched naturalist ink',
    previewUrl: PREVIEWS.engravingAnimal,
    promptTemplate:
      'Draw a detailed vintage naturalist copperplate ink engraving of {subject} featuring intricate fine crosshatching, crisp botanical-atlas linework, and timeless editorial poise on clean warm ivory parchment. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Authentic archival print style, no text or labels.',
    defaultSubject: 'a majestic horned owl perched on a twig',
    moodPool: ['timeless museum elegance', 'scholarly Victorian craft', 'refined heritage branding'],
    palettePool: ['deep charcoal ink on warm parchment', 'sepia espresso ink on antique cream', 'navy archival ink on bone paper'],
    lightingPool: ['crisp even editorial print illumination'],
  },

  // 4. TEXTURES
  {
    id: 'tex-cotton-paper',
    category: 'textures',
    name: 'Cotton Paper',
    subtitle: 'Tactile archival deckle & fiber grain',
    previewUrl: PREVIEWS.cottonPaper,
    promptTemplate:
      'Generate a seamless top-down macro photograph of luxury handmade cold-press cotton paper texture, showcasing subtle organic fibers, delicate toothy grain, and gentle tonal nuance ideal as a subtle design overlay or backdrop. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Flat even focus edge-to-edge, no objects or text.',
    moodPool: ['refined minimal luxury', 'warm artisanal stationery', 'quiet editorial calm'],
    palettePool: ['warm alabaster and ivory cream', 'soft oat sand and flax beige', 'cool gallery white with faint pearl flecks'],
    lightingPool: ['soft low-angle raking light revealing fine paper tooth', 'even diffused studio light'],
  },
  {
    id: 'tex-liquid-chrome',
    category: 'textures',
    name: 'Liquid Chrome',
    subtitle: 'Molten metallic Y2K ripples',
    previewUrl: PREVIEWS.liquidChrome,
    promptTemplate:
      'Render a high-fashion abstract liquid chrome metal surface texture with silky undulating mercury ripples, sharp mirror-like specular highlights, and sculptural fluid depth. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Editorial 3D studio macro render, edge-to-edge fill, no text.',
    moodPool: ['avant-garde sculptural chrome', 'sleek futuristic luxury', 'bold editorial high-gloss'],
    palettePool: ['mirror silver, obsidian shadows, and crisp white reflections', 'liquid chrome with subtle iridescent violet and cyan sheen', 'warm champagne gold and brushed titanium'],
    lightingPool: ['high-contrast studio strip-box reflections', 'dramatic metallic rim light'],
  },
  {
    id: 'tex-terrazzo',
    category: 'textures',
    name: 'Terrazzo Stone',
    subtitle: 'Italian speckled marble chips',
    previewUrl: PREVIEWS.terrazzo,
    promptTemplate:
      'Create a crisp top-down flat-lay seamless texture of modern Italian Venetian terrazzo stone, featuring artfully scattered matte marble and mineral chips embedded in smooth honed plaster. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Architectural material photography, sharp uniform focus, no text.',
    moodPool: ['chic Milanese interior', 'playful contemporary craft', 'warm minimalist architecture'],
    palettePool: ['ivory base with terracotta, charcoal, ochre, and sage chips', 'soft blush plaster with burgundy, gold, and slate chips', 'cool dove gray with cobalt, emerald, and white chips'],
    lightingPool: ['clean soft architectural daylight without harsh glare'],
  },
  {
    id: 'tex-woven-linen',
    category: 'textures',
    name: 'Woven Linen',
    subtitle: 'Natural crisp textile cross-weave',
    previewUrl: PREVIEWS.wovenLinen,
    promptTemplate:
      'Photograph a flat top-down macro texture of finely woven organic Belgian linen fabric, displaying authentic warp-and-weft thread detail, subtle natural slubs, and soft tactile warmth. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Seamless studio textile scan, no folds or text.',
    moodPool: ['calm Scandinavian minimalism', 'organic earthy authenticity', 'quiet luxury editorial'],
    palettePool: ['natural oatmeal flax and warm stone', 'muted sage green and soft ecru', 'warm sand terracotta and cream'],
    lightingPool: ['even soft daylight emphasizing natural weave relief'],
  },
  {
    id: 'tex-holographic',
    category: 'textures',
    name: 'Holographic Foil',
    subtitle: 'Iridescent pearlescent prism film',
    previewUrl: PREVIEWS.holographic,
    promptTemplate:
      'Generate a dreamy iridescent holographic foil surface texture with silky undulating pearlescent waves, pastel prism light dispersion, and subtle satin metallic sheen. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Modern graphic design background texture, no text.',
    moodPool: ['ethereal pastel iridescence', 'trendy chromatic pop', 'luminous pearlescent silk'],
    palettePool: ['opal cyan, lilac, rose quartz, and pale gold', 'prism mint, sky blue, pearl pink, and silver', 'iridescent peach, violet, and soft ice blue'],
    lightingPool: ['soft studio prism dispersion light with silky highlights'],
  },
  {
    id: 'tex-terracotta',
    category: 'textures',
    name: 'Limewash Plaster',
    subtitle: 'Brushed artisanal Venetian wall',
    previewUrl: PREVIEWS.terracotta,
    promptTemplate:
      'Create a rich artisanal limewash Venetian plaster wall texture with organic hand-troweled brushstrokes, velvety matte mineral depth, and gentle cloud-like tonal variations. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Straight-on architectural photography, edge-to-edge texture, no text.',
    moodPool: ['warm Mediterranean villa', 'earthy wabi-sabi calm', 'sophisticated boutique studio'],
    palettePool: ['sun-baked terracotta and warm clay ochre', 'muted eucalyptus sage and chalky mist', 'warm desert sand, taupe, and raw plaster'],
    lightingPool: ['gentle directional afternoon sunlight grazing plaster strokes'],
  },

  // 5. CHARACTERS (Art Styles — originally People)
  {
    id: 'ppl-editorial',
    category: 'characters',
    name: 'Editorial Studio',
    subtitle: 'Magazine-grade styled portrait',
    previewUrl: PREVIEWS.editorialPortrait,
    promptTemplate:
      'Capture a polished magazine editorial studio portrait of {subject}, styled in contemporary minimal wardrobe with confident natural expression and clean backdrop ideal for marketing graphics or hero layouts. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Shot on medium-format 85mm lens, shallow depth of field, crisp skin texture, no text.',
    defaultSubject: 'a friendly modern creative founder',
    moodPool: ['warm authentic confidence', 'calm editorial sophistication', 'approachable modern leadership', 'artistic gallery cool'],
    palettePool: ['warm camel, charcoal, and soft studio cream', 'deep navy, crisp white, and subtle amber accent', 'sage olive, warm sandstone, and muted slate'],
    lightingPool: ['sculpted softbox key light with gentle rim highlight', 'warm golden window light and velvety shadows'],
  },
  {
    id: 'ppl-clay-avatar',
    category: 'characters',
    name: '3D Clay Avatar',
    subtitle: 'Friendly sculpted stylized character',
    previewUrl: PREVIEWS.clayAvatar,
    promptTemplate:
      'Render a charming stylized 3D clay bust portrait of {subject} with warm expressive features, smooth tactile matte clay textures, modern accessories, and clean rounded silhouette isolated on a solid soft pastel backdrop. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Modern product avatar quality, no text.',
    defaultSubject: 'a smiling product designer with round glasses',
    moodPool: ['friendly approachable warmth', 'playful creative energy', 'polished modern SaaS charm'],
    palettePool: ['indigo, soft lavender, and warm peach tones', 'mint green, sunshine yellow, and coral accents', 'sky blue, cream, and terracotta highlights'],
    lightingPool: ['bright soft three-point studio illumination'],
  },
  {
    id: 'ppl-flat-vector',
    category: 'characters',
    name: 'Editorial Vector',
    subtitle: 'Clean modern flat-shape illustration',
    previewUrl: PREVIEWS.flatVectorPerson,
    promptTemplate:
      'Create a sophisticated contemporary editorial vector illustration of {subject}, using confident geometric shapes, expressive stylized proportions, crisp matte color blocks, and subtle screenprint grain on a clean plain background. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. New Yorker / tech-editorial illustration quality, no text.',
    defaultSubject: 'a creative barista pouring latte art',
    moodPool: ['upbeat contemporary sophistication', 'clever editorial wit', 'warm human storytelling'],
    palettePool: ['cobalt blue, warm coral, mustard yellow, and cream', 'forest green, blush pink, charcoal, and ivory', 'deep plum, tangerine, teal, and soft sand'],
    lightingPool: ['clean graphic flat lighting with subtle stylized shadow shapes'],
  },
  {
    id: 'ppl-35mm-film',
    category: 'characters',
    name: 'Analog 35mm',
    subtitle: 'Candid sunlit Kodak film aesthetic',
    previewUrl: PREVIEWS.film35mm,
    promptTemplate:
      'Photograph a candid lifestyle portrait of {subject} shot on Kodak Portra 400 35mm analog film, with authentic natural grain, creamy highlights, rich nostalgic skin tones, and effortless documentary framing. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Authentic lens character, no text or borders.',
    defaultSubject: 'a street musician laughing with an acoustic guitar',
    moodPool: ['sun-drenched nostalgic warmth', 'effortless indie documentary realness', 'golden-hour wanderlust'],
    palettePool: ['warm amber highlights, muted teal shadows, and earthy tones', 'creamy sunlit pastels and warm film sepia', 'soft coastal blues, warm sand, and terracotta'],
    lightingPool: ['natural golden-hour backlight with gentle lens warmth', 'dappled afternoon sun through trees'],
  },
  {
    id: 'ppl-charcoal',
    category: 'characters',
    name: 'Charcoal Sketch',
    subtitle: 'Expressive atelier portrait drawing',
    previewUrl: PREVIEWS.charcoalSketch,
    promptTemplate:
      'Draw an expressive fine-art charcoal and graphite portrait sketch of {subject} on textured off-white cotton drawing paper, combining crisp confident contour lines with soft smudged tonal shading and airy unfinished edges. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Classical atelier gallery style, no text.',
    defaultSubject: 'a thoughtful botanical illustrator',
    moodPool: ['intimate artistic contemplation', 'timeless atelier elegance', 'expressive poetic grace'],
    palettePool: ['rich velvet charcoal and warm ivory paper', 'deep graphite with faint warm sepia chalk highlights'],
    lightingPool: ['classic Rembrandt-inspired dramatic light and shadow'],
  },
  {
    id: 'ppl-anime-cel',
    category: 'characters',
    name: 'Anime Cel Art',
    subtitle: 'Crisp painterly cinema animation',
    previewUrl: PREVIEWS.animeCel,
    promptTemplate:
      'Illustrate {subject} in a high-budget Japanese theatrical anime cel-shaded style with expressive linework, luminous hair and eye highlights, breezy cinematic atmosphere, and clean framing. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Crisp feature-film key-art quality, no text.',
    defaultSubject: 'a young traveler sketching in a notebook',
    moodPool: ['hopeful sunlit adventure', 'breezy nostalgic summer', 'cinematic heartfelt wonder'],
    palettePool: ['cerulean sky, crisp cloud white, warm peach, and navy', 'sunset coral, twilight lavender, and golden rim light', 'emerald foliage, warm cream, and cobalt accents'],
    lightingPool: ['radiant cinematic sunlight with clean cel rim highlights'],
  },

  // 6. SCENES
  {
    id: 'scn-isometric-diorama',
    category: 'scenes',
    name: 'Isometric',
    subtitle: 'Miniature floating 3D diorama world',
    previewUrl: PREVIEWS.isometricDiorama,
    promptTemplate:
      'Create an enchanting, hyper-detailed 3D isometric cutaway diorama of a cozy miniature studio cafe and rooftop garden floating cleanly on a solid soft sky background. Crisp architectural geometry, tiny warm glowing windows, miniature plants, and tactile satin materials. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Blender Cycles miniature perfection, no text.',
    moodPool: ['cozy miniature enchantment', 'playful architectural wonder', 'sunny idyllic calm', 'crisp storybook polish'],
    palettePool: ['warm terracotta, leafy green, cream stucco, and sky blue', 'pastel coral, mint, warm oak wood, and soft lavender', 'indigo twilight, glowing honey amber, and teal'],
    lightingPool: ['crisp angled sunlight with cozy glowing interior lamps', 'soft warm diorama studio illumination'],
  },
  {
    id: 'scn-cyberpunk-street',
    category: 'scenes',
    name: 'Neon Cyberpunk',
    subtitle: 'Rain-soaked futuristic alley & glow',
    previewUrl: PREVIEWS.neonCyberpunk,
    promptTemplate:
      'Paint a breathtaking wide cinematic cyberpunk cityscape alley after rain, with towering sleek futuristic architecture, glowing holographic signage shapes (abstract, unreadable), shimmering neon puddle reflections, and misty depth. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Concept art masterpiece, no readable English text.',
    moodPool: ['atmospheric rain-slicked mystery', 'vibrant electric metropolis', 'cinematic sci-fi awe'],
    palettePool: ['electric cyan, neon magenta, amber steam, and deep indigo', 'ultraviolet, laser teal, and obsidian wet asphalt', 'crimson neon, cobalt mist, and warm gold'],
    lightingPool: ['volumetric fog pierced by glowing neon reflections and rim lights'],
  },
  {
    id: 'scn-ghibli-meadow',
    category: 'scenes',
    name: 'Painterly Meadow',
    subtitle: 'Lush hand-painted anime landscape',
    previewUrl: PREVIEWS.ghibliMeadow,
    promptTemplate:
      'Illustrate a breathtaking hand-painted gouache and watercolor scenic landscape of rolling green hills, billowing cumulus clouds, a winding footpath, and tiny wildflowers swaying in a summer breeze. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Studio-animation background painting mastery, no text.',
    moodPool: ['nostalgic summer serenity', 'joyful pastoral wonder', 'peaceful sunlit escapism'],
    palettePool: ['azure sky, cloud white, lush emerald, and sunlit buttercup', 'golden-hour peach, lavender horizon, and warm meadow green', 'crisp spring sky, mint foliage, and terracotta roofs'],
    lightingPool: ['luminous afternoon sunlight with sweeping cloud shadows across the hills'],
  },
  {
    id: 'scn-watercolor-city',
    category: 'scenes',
    name: 'Watercolor City',
    subtitle: 'Dreamy European street & ink wash',
    previewUrl: PREVIEWS.watercolorCity,
    promptTemplate:
      'Paint a charming loose ink-and-watercolor architectural street scene of a sunlit European cobblestone alley with cafe awnings, flower boxes, expressive ink linework, and luminous translucent color washes. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Travel-sketchbook fine-art quality, no text.',
    moodPool: ['romantic sunlit wanderlust', 'breezy artistic charm', 'golden café-morning calm'],
    palettePool: ['warm ochre, terracotta, cerulean shadows, and soft blush', 'pastel apricot, dusty violet, teal shutters, and cream', 'sienna, muted cobalt, sage, and sunlit ivory'],
    lightingPool: ['bright Mediterranean morning sunlight casting soft blue-violet shadows'],
  },
  {
    id: 'scn-cozy-lofi',
    category: 'scenes',
    name: 'Cozy Lo-Fi Room',
    subtitle: 'Warm desk lamp & twilight window',
    previewUrl: PREVIEWS.cozyLofi,
    promptTemplate:
      'Illustrate an inviting cozy lo-fi creative desk room overlooking a twilight city skyline through a wide window, featuring warm glowing desk lamps, lush potted plants, bookshelves, and gentle atmospheric dust motes. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Stylized cinematic digital illustration, no text.',
    moodPool: ['peaceful late-night focus', 'rainy-evening comfort', 'warm nostalgic sanctuary'],
    palettePool: ['deep twilight indigo, warm amber lamp glow, and muted plum', 'sage green, warm honey gold, dusty rose, and midnight blue', 'soft violet dusk, terracotta, and cozy cream light'],
    lightingPool: ['warm practical desk-lamp glow contrasting against cool dusk window light'],
  },
  {
    id: 'scn-scifi-brutalist',
    category: 'scenes',
    name: 'Sci-Fi Horizon',
    subtitle: 'Monumental desert architecture',
    previewUrl: PREVIEWS.scifiBrutalist,
    promptTemplate:
      'Compose an awe-inspiring minimalist sci-fi architectural landscape featuring monolithic brutalist concrete arches rising over sweeping desert dunes beneath a luminous atmospheric horizon. Mood: {mood}. Color palette: {palette}. Lighting: {lighting}. Cinematic Denis-Villeneuve-inspired concept art, crisp composition, no text.',
    moodPool: ['monumental quiet awe', 'minimalist desert futurism', 'epic atmospheric stillness'],
    palettePool: ['warm desert ochre, deep slate shadow, and pale golden sky', 'burnt sienna, twilight cobalt, and misty ivory', 'bleached concrete, rose dusk, and deep obsidian'],
    lightingPool: ['low dramatic golden-hour sun casting crisp monumental geometric shadows'],
  },
];

export const GEMINI_PRESETS: GeminiPresetItem[] = [
  ...THEMED_GEMINI_PRESETS,
  ...STYLE_GEMINI_PRESETS.map((item) => ({
    ...item,
    kind: 'style' as const,
    mashupRole: 'style' as const,
  })),
];

export interface WildArtStyle {
  label: string;
  description: string;
}

export const WILD_STYLE_POOL: WildArtStyle[] = [
  {
    label: 'Pixar 3D Claymation',
    description: 'tactile Pixar-meets-stop-motion 3D claymation render with chunky rounded forms and silky studio lighting',
  },
  {
    label: '1980s Airbrush Poster',
    description: 'retro 1980s VHS airbrushed fantasy movie poster art with gleaming chrome highlights and dramatic lens flare',
  },
  {
    label: 'Neon Synthwave',
    description: 'high-voltage neon synthwave cyberpunk artwork drenched in electric cyan, hot magenta, and wet glowing reflections',
  },
  {
    label: 'Studio Ghibli Gouache',
    description: 'lush hand-painted Studio Ghibli gouache and watercolor animation painting with billowing clouds and warm nostalgia',
  },
  {
    label: 'Unreal Engine 5 Cinema',
    description: 'photorealistic blockbuster Unreal Engine 5 cinematic still frame with dramatic depth of field and volumetric light',
  },
  {
    label: 'Bold Comic Book',
    description: 'punchy graphic novel comic book cover illustration with dynamic ink crosshatching, vibrant Ben-Day halftone dots, and dramatic framing',
  },
  {
    label: 'Baroque Oil Painting',
    description: 'museum-grade classical Baroque oil painting on cracked canvas with rich impasto brushwork and dramatic Rembrandt lighting',
  },
  {
    label: 'Japanese Ukiyo-e',
    description: 'traditional Japanese Ukiyo-e woodblock print with crisp flowing ink outlines, textured washi paper, and bold mineral pigments',
  },
  {
    label: 'Isometric Mini Diorama',
    description: 'charming ultra-detailed 3D isometric floating miniature diorama rendered in Blender Cycles with tiny handcrafted details',
  },
  {
    label: 'Heavy Metal Album Art',
    description: 'epic 1970s heavy metal fantasy album cover illustration bursting with dramatic lightning, rich oil textures, and heroic energy',
  },
  {
    label: 'Psychedelic Risograph',
    description: 'vibrant indie Risograph print with fluorescent soy-ink overprinting, tactile paper grain, and charming color-plate offset',
  },
  {
    label: 'Stained Glass Cathedral',
    description: 'luminous gothic stained-glass cathedral window masterpiece with bold leaded lines and radiant jewel-toned sunlight streaming through',
  },
  {
    label: 'Low-Poly Origami',
    description: 'sculptural low-poly folded origami art made of crisp geometric paper facets casting sharp architectural studio shadows',
  },
  {
    label: '3D Collectible Vinyl Toy',
    description: 'glossy designer collectible vinyl art-toy studio render with playful proportions and buttery softbox reflections',
  },
  {
    label: 'Storybook Watercolor',
    description: 'whimsical fine-art watercolor and fountain-pen ink illustration with expressive translucent pigment blooms on cold-press paper',
  },
  {
    label: '90s Saturday Cartoon',
    description: 'expressive 1990s cel-animated cartoon key art with punchy silhouettes, thick playful ink lines, and Saturday-morning color energy',
  },
  {
    label: 'Vaporwave Liquid Chrome',
    description: 'surreal Y2K vaporwave 3D sculpture crafted from liquid mirror chrome, iridescent glass, and dreamy pastel neon reflections',
  },
  {
    label: 'Bioluminescent Dark Fantasy',
    description: 'ethereal bioluminescent dark-fantasy concept art shimmering with glowing neon spores, velvet shadows, and arcane sparkle',
  },
];

const MASHUP_MOOD_POOL = [
  'gloriously absurd blockbuster comedy',
  'deadpan epic cinematic greatness',
  'unhinged high-budget movie-poster energy',
  'playful surreal storybook magic',
  'ridiculously dramatic museum-worthy masterpiece',
  'chaotic joyful pop-culture gold',
];

const MASHUP_PALETTE_POOL = [
  'vivid cinematic jewel tones with glowing highlights',
  'rich warm golden glow contrasting against cool dramatic shadows',
  'electric neon cyan, hot magenta, and deep midnight contrast',
  'lush painterly storybook colors with crisp golden accents',
  'bold blockbuster teal-and-orange cinema color grading',
  'radiant festive scarlet, emerald, and shimmering gold',
];

const MASHUP_LIGHTING_POOL = [
  'dramatic Hollywood rim lighting with volumetric atmosphere and floating particles',
  'golden-hour cinematic backlighting casting long theatrical shadows',
  'vivid dual-tone studio spotlighting with rich specular sheen',
  'magical glowing environmental light illuminating every tiny detail',
  'crisp dramatic chiaroscuro key light with luminous bokeh',
];

function pickRandom<T>(items: T[], avoid?: T): T {
  if (items.length <= 1) return items[0];
  const pool = avoid ? items.filter((i) => i !== avoid) : items;
  const source = pool.length > 0 ? pool : items;
  return source[Math.floor(Math.random() * source.length)];
}

const lastUsedModifierMap = new Map<
  string,
  { style?: string; mood?: string; palette?: string; lighting?: string }
>();
let lastSurprisePresetId: string | undefined;
let lastSurpriseStyleLabel: string | undefined;

export interface BuiltPromptResult {
  prompt: string;
  mood: string;
  palette: string;
  lighting: string;
  styleLabel?: string;
}

/**
 * Builds a rich, varied image-generation prompt for the chosen Gemini Preset,
 * injecting randomized style, mood, palette, and lighting modifiers on every click.
 */
export function buildGeminiPresetPrompt(
  preset: GeminiPresetItem,
  customSubject?: string,
  forcedStyle?: WildArtStyle
): BuiltPromptResult {
  const prev = lastUsedModifierMap.get(preset.id);
  const styleChoices = preset.stylePool && preset.stylePool.length > 0 ? preset.stylePool : undefined;
  const pickedStyle = forcedStyle
    ? forcedStyle.description
    : styleChoices
      ? pickRandom(styleChoices, prev?.style)
      : undefined;
  const mood = pickRandom(preset.moodPool, prev?.mood);
  const palette = pickRandom(preset.palettePool, prev?.palette);
  const lighting = pickRandom(preset.lightingPool, prev?.lighting);

  lastUsedModifierMap.set(preset.id, { style: pickedStyle, mood, palette, lighting });

  const trimmedSubject = customSubject?.trim();
  const resolvedSubject =
    trimmedSubject && trimmedSubject.length > 0
      ? trimmedSubject
      : preset.defaultSubject || 'a stylized focal subject';

  const subjectAddon =
    trimmedSubject && trimmedSubject.length > 0
      ? `, customized with ${trimmedSubject}`
      : '';

  let prompt = preset.promptTemplate
    .replace(/\{subject\}/g, resolvedSubject)
    .replace(/\{subjectAddon\}/g, subjectAddon)
    .replace(/\{style\}/g, pickedStyle || 'cinematic high-craft digital illustration')
    .replace(/\{mood\}/g, mood)
    .replace(/\{palette\}/g, palette)
    .replace(/\{lighting\}/g, lighting);

  // If forcedStyle was passed for a classic style preset (which doesn't contain {style}),
  // layer the wild surprise style remix directly onto the prompt!
  if (forcedStyle && !preset.promptTemplate.includes('{style}')) {
    prompt = `${prompt} Reimagine the entire artwork with a bold creative twist: ${forcedStyle.description}.`;
  }

  return {
    prompt,
    mood,
    palette,
    lighting,
    styleLabel: forcedStyle?.label,
  };
}

/**
 * Picks a random preset from the library AND pairs it with a random wild art style,
 * guaranteeing a fresh surprise combination every click.
 */
export function buildSurpriseMePrompt(customSubject?: string): {
  preset: GeminiPresetItem;
  style: WildArtStyle;
  built: BuiltPromptResult;
} {
  // Favor the 80 fun themed presets ~82% of the time so surprises feel vivid & hilarious,
  // while still letting the 36 style presets appear in the mix!
  const useThemed = Math.random() < 0.82 && THEMED_GEMINI_PRESETS.length > 0;
  const candidatePool = useThemed ? THEMED_GEMINI_PRESETS : GEMINI_PRESETS;
  const preset = pickRandom(
    candidatePool,
    candidatePool.find((p) => p.id === lastSurprisePresetId)
  );
  const style = pickRandom(
    WILD_STYLE_POOL,
    WILD_STYLE_POOL.find((s) => s.label === lastSurpriseStyleLabel)
  );

  lastSurprisePresetId = preset.id;
  lastSurpriseStyleLabel = style.label;

  const built = buildGeminiPresetPrompt(preset, customSubject, style);
  return { preset, style, built };
}

function getMashupRole(preset: GeminiPresetItem): GeminiMashupRole {
  if (preset.mashupRole) return preset.mashupRole;
  if (preset.kind !== 'themed') return 'style';
  if (preset.category === 'animals' || preset.category === 'characters') return 'subject';
  if (preset.category === 'objects') return 'object';
  return 'setting';
}

function getMashupPhrase(preset: GeminiPresetItem): string {
  if (preset.mashupPhrase) return preset.mashupPhrase;
  if (preset.defaultSubject) return `${preset.name} style (${preset.defaultSubject})`;
  return `${preset.name} (${preset.subtitle.toLowerCase()})`;
}

/**
 * Combines ANY two presets into one gloriously absurd, richly art-directed prompt,
 * adapting the narrative framing to whether each preset is a character/animal, object,
 * scene/setting, or art style/texture.
 */
export function buildMashupPrompt(
  presetA: GeminiPresetItem,
  presetB: GeminiPresetItem,
  customSubject?: string
): BuiltPromptResult & { style: WildArtStyle } {
  const roleA = getMashupRole(presetA);
  const roleB = getMashupRole(presetB);
  const phraseA = getMashupPhrase(presetA);
  const phraseB = getMashupPhrase(presetB);

  const key = `mashup:${[presetA.id, presetB.id].sort().join('+')}`;
  const prev = lastUsedModifierMap.get(key);
  const style = pickRandom(
    WILD_STYLE_POOL,
    WILD_STYLE_POOL.find((s) => s.description === prev?.style)
  );
  const mood = pickRandom(MASHUP_MOOD_POOL, prev?.mood);
  const palette = pickRandom(MASHUP_PALETTE_POOL, prev?.palette);
  const lighting = pickRandom(MASHUP_LIGHTING_POOL, prev?.lighting);
  lastUsedModifierMap.set(key, { style: style.description, mood, palette, lighting });

  const trimmedSubject = customSubject?.trim();
  const extraTwist =
    trimmedSubject && trimmedSubject.length > 0
      ? ` Incorporate this custom twist: ${trimmedSubject}.`
      : '';

  // Helper to order pairs consistently when roles differ
  const pair = [
    { preset: presetA, role: roleA, phrase: phraseA },
    { preset: presetB, role: roleB, phrase: phraseB },
  ];

  const subjectItem = pair.find((p) => p.role === 'subject');
  const settingItem = pair.find((p) => p.role === 'setting');
  const objectItem = pair.find((p) => p.role === 'object');
  const styleItem = pair.find((p) => p.role === 'style');

  let coreScene = '';
  let styleDirective = `Rendered in ${style.description}.`;

  if (roleA === 'style' && roleB === 'style') {
    coreScene = `Create a wild experimental visual mashup fusing the aesthetic of ${presetA.name} (${presetA.subtitle.toLowerCase()}) with ${presetB.name} (${presetB.subtitle.toLowerCase()}), colliding their textures, shapes, and atmospheres into one unforgettable showstopping artwork.`;
  } else if (styleItem) {
    const other = pair.find((p) => p !== styleItem)!;
    coreScene = `Create a showstopping, delightfully unexpected mashup of ${other.phrase}, completely reimagined and crafted in the unmistakable ${styleItem.preset.name} aesthetic (${styleItem.preset.subtitle.toLowerCase()}). Lean into vivid storytelling details and tactile craft so the theme and material fuse seamlessly.`;
    styleDirective = `Visual treatment: pure ${styleItem.preset.name} mastery elevated with a touch of ${style.label.toLowerCase()} polish.`;
  } else if (subjectItem && settingItem) {
    coreScene = `Create a gloriously absurd, epic cinematic scene featuring ${subjectItem.phrase} right in the middle of ${settingItem.phrase}. Fully commit to the comedy and world-building — dress the character with hilarious thematic props or accessories that fit the setting, and make the environment react dramatically to their larger-than-life presence.`;
  } else if (subjectItem && objectItem) {
    coreScene = `Create a hilariously epic character-action mashup showing ${subjectItem.phrase} proudly wielding, riding, or obsessing over ${objectItem.phrase} as if it were the most legendary artifact in the universe. Pack the composition with expressive comedy, dramatic motion, and rich micro-details.`;
  } else if (objectItem && settingItem) {
    coreScene = `Create a surreal, jaw-dropping centerpiece scene placing ${objectItem.phrase} heroically right in the heart of ${settingItem.phrase}. Blend the object physically into the environment with reflections, weather, glow, and atmospheric storytelling so the unlikely combo looks like a million-dollar movie poster.`;
  } else if (roleA === 'subject' && roleB === 'subject') {
    coreScene = `Stage an unforgettable, gloriously absurd buddy team-up (or dramatic cinematic showdown) starring BOTH ${phraseA} AND ${phraseB} side-by-side! Give them hilarious contrasting body language, over-the-top chemistry, and rich movie-poster framing.`;
  } else if (roleA === 'object' && roleB === 'object') {
    coreScene = `Invent a wildly imaginative hybrid artifact that physically fuses ${phraseA} together with ${phraseB} into one impossible, hyper-detailed showpiece object. Make every joint, glowing detail, and material transition look convincingly crafted and absurdly cool.`;
  } else {
    // setting + setting
    coreScene = `Collide two completely different worlds into one breathtaking surreal crossover landscape: merge ${phraseA} seamlessly with ${phraseB}, blending their weather, architecture, flora, and lighting into a jaw-dropping fantasy hybrid world.`;
  }

  const prompt = `${coreScene}${extraTwist} ${styleDirective} Mood: ${mood}. Color palette: ${palette}. Lighting: ${lighting}. High-resolution, crisp focal detail, no text or watermarks.`;

  return {
    prompt,
    mood,
    palette,
    lighting,
    style,
    styleLabel: styleItem ? `${styleItem.preset.name} Remix` : style.label,
  };
}

/**
 * Picks two fun, contrasting presets for an instant random Mashup combo!
 */
export function pickRandomMashupPair(): [GeminiPresetItem, GeminiPresetItem] {
  const subjects = THEMED_GEMINI_PRESETS.filter(
    (p) => p.category === 'animals' || p.category === 'characters'
  );
  const settings = THEMED_GEMINI_PRESETS.filter(
    (p) =>
      p.category === 'backgrounds' ||
      p.category === 'spooky' ||
      p.category === 'holiday' ||
      p.category === 'scenes'
  );
  const objects = THEMED_GEMINI_PRESETS.filter((p) => p.category === 'objects');

  const roll = Math.random();
  if (roll < 0.55 && subjects.length > 0 && settings.length > 0) {
    return [pickRandom(subjects), pickRandom(settings)];
  }
  if (roll < 0.8 && subjects.length > 0 && objects.length > 0) {
    return [pickRandom(subjects), pickRandom(objects)];
  }
  const first = pickRandom(THEMED_GEMINI_PRESETS);
  const second = pickRandom(
    THEMED_GEMINI_PRESETS.filter((p) => p.id !== first.id && p.category !== first.category)
  );
  return [first, second];
}

