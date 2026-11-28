/**
 * Lightweight, evocative SVG preview thumbnails for themed Gemini Presets.
 * Every preset in `geminiPresets.ts` simply references a `previewUrl` string,
 * so you can swap any thumbnail for a real generated PNG/JPG sample later.
 */

function toDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

interface LandscapeSpec {
  skyTop: string;
  skyMid?: string;
  skyBot: string;
  orbColor?: string;
  orbX?: number;
  orbY?: number;
  orbR?: number;
  backHill: string;
  midHill: string;
  frontHill: string;
  accentSvg?: string;
}

function makeSceneThumb(spec: LandscapeSpec): string {
  const {
    skyTop,
    skyMid,
    skyBot,
    orbColor,
    orbX = 232,
    orbY = 66,
    orbR = 26,
    backHill,
    midHill,
    frontHill,
    accentSvg = '',
  } = spec;

  return toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${skyTop}"/>
          ${skyMid ? `<stop offset="52%" stop-color="${skyMid}"/>` : ''}
          <stop offset="100%" stop-color="${skyBot}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill="url(#s)"/>
      ${orbColor ? `<circle cx="${orbX}" cy="${orbY}" r="${orbR}" fill="${orbColor}"/>` : ''}
      <path d="M0 156 L58 104 L126 142 L202 92 L274 138 L320 112 L320 240 L0 240 Z" fill="${backHill}"/>
      <path d="M0 176 Q84 132 168 168 T320 154 L320 240 L0 240 Z" fill="${midHill}"/>
      <path d="M0 202 Q108 176 218 202 T320 190 L320 240 L0 240 Z" fill="${frontHill}"/>
      ${accentSvg}
    </svg>
  `);
}

function makeBadgeThumb(
  bgTop: string,
  bgBot: string,
  glowColor: string,
  centerSvg: string
): string {
  return toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bgTop}"/>
          <stop offset="100%" stop-color="${bgBot}"/>
        </linearGradient>
        <radialGradient id="gl" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${glowColor}" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="${glowColor}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="320" height="240" fill="url(#bg)"/>
      <circle cx="160" cy="120" r="102" fill="url(#gl)"/>
      ${centerSvg}
    </svg>
  `);
}

export const THEMED_PREVIEWS = {
  // === BACKGROUNDS (17) ===
  mistyMountains: makeSceneThumb({
    skyTop: '#CBD5E1',
    skyMid: '#E2E8F0',
    skyBot: '#F8FAFC',
    orbColor: '#FFFFFF',
    orbX: 90,
    orbY: 58,
    orbR: 22,
    backHill: '#94A3B8',
    midHill: '#64748B',
    frontHill: '#334155',
    accentSvg: `<rect y="146" width="320" height="18" fill="#FFFFFF" opacity="0.38"/><rect y="182" width="320" height="16" fill="#FFFFFF" opacity="0.28"/>`,
  }),
  snowyAlps: makeSceneThumb({
    skyTop: '#1D4ED8',
    skyMid: '#60A5FA',
    skyBot: '#DBEAFE',
    orbColor: '#FEF9C3',
    orbX: 254,
    orbY: 54,
    orbR: 20,
    backHill: '#93C5FD',
    midHill: '#E2E8F0',
    frontHill: '#FFFFFF',
    accentSvg: `<polygon points="154,68 232,172 76,172" fill="#475569"/><polygon points="154,68 184,110 164,102 152,118 138,104 126,112" fill="#FFFFFF"/>`,
  }),
  oceanDepths: makeBadgeThumb(
    '#0C4A6E',
    '#020617',
    '#38BDF8',
    `<path d="M90 0 L132 180 L188 180 L230 0 Z" fill="#38BDF8" opacity="0.16"/>
     <circle cx="110" cy="156" r="8" fill="#BAE6FD" opacity="0.5"/><circle cx="132" cy="116" r="5" fill="#BAE6FD" opacity="0.5"/>
     <circle cx="212" cy="144" r="10" fill="#7DD3FC" opacity="0.4"/><circle cx="196" cy="86" r="4" fill="#E0F2FE" opacity="0.6"/>
     <path d="M0 198 Q80 176 160 198 T320 190 L320 240 L0 240 Z" fill="#082F49"/>`
  ),
  tropicalIsland: makeSceneThumb({
    skyTop: '#0EA5E9',
    skyMid: '#7DD3FC',
    skyBot: '#FEF08A',
    orbColor: '#FDE047',
    orbX: 248,
    orbY: 58,
    orbR: 24,
    backHill: '#38BDF8',
    midHill: '#06B6D4',
    frontHill: '#FDE68A',
    accentSvg: `<path d="M96 196 Q104 136 122 108" stroke="#78350F" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M122 108 Q84 96 66 116 M122 108 Q106 76 138 72 M122 108 Q158 92 174 114 M122 108 Q144 124 156 144" stroke="#16A34A" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  }),
  stormySea: makeBadgeThumb(
    '#0F172A',
    '#1E293B',
    '#64748B',
    `<polyline points="208,18 184,78 206,78 176,144" fill="none" stroke="#FEF08A" stroke-width="4" stroke-linejoin="round"/>
     <path d="M0 154 Q52 122 104 152 T208 148 T320 156 L320 240 L0 240 Z" fill="#0F172A"/>
     <path d="M0 182 Q64 148 128 180 T256 174 T320 186 L320 240 L0 240 Z" fill="#1E3A5F"/>
     <path d="M16 176 Q58 152 94 172" fill="none" stroke="#BAE6FD" stroke-width="3" opacity="0.7"/>`
  ),
  desertDunes: makeSceneThumb({
    skyTop: '#F97316',
    skyMid: '#FB923C',
    skyBot: '#FEF3C7',
    orbColor: '#FFFBEB',
    orbX: 224,
    orbY: 64,
    orbR: 28,
    backHill: '#F59E0B',
    midHill: '#D97706',
    frontHill: '#B45309',
  }),
  enchantedForest: makeSceneThumb({
    skyTop: '#1E1B4B',
    skyMid: '#312E81',
    skyBot: '#134E4A',
    orbColor: '#A7F3D0',
    orbX: 162,
    orbY: 74,
    orbR: 34,
    backHill: '#115E59',
    midHill: '#0F766E',
    frontHill: '#064E3B',
    accentSvg: `<circle cx="76" cy="144" r="3" fill="#FDE047"/><circle cx="118" cy="126" r="2.5" fill="#67E8F9"/><circle cx="222" cy="138" r="3.5" fill="#FDE047"/><circle cx="256" cy="112" r="2.5" fill="#F472B6"/>`,
  }),
  autumnWoods: makeSceneThumb({
    skyTop: '#FDBA74',
    skyMid: '#FED7AA',
    skyBot: '#FEF3C7',
    orbColor: '#FFF7ED',
    orbX: 160,
    orbY: 78,
    orbR: 26,
    backHill: '#EA580C',
    midHill: '#C2410C',
    frontHill: '#7C2D12',
    accentSvg: `<circle cx="76" cy="112" r="28" fill="#F97316" opacity="0.88"/><circle cx="242" cy="108" r="32" fill="#DC2626" opacity="0.82"/><circle cx="196" cy="128" r="22" fill="#F59E0B" opacity="0.88"/>`,
  }),
  galaxyNebula: makeBadgeThumb(
    '#09051A',
    '#1E1B4B',
    '#C084FC',
    `<ellipse cx="144" cy="118" rx="110" ry="52" fill="#EC4899" opacity="0.32" transform="rotate(-18 144 118)"/>
     <ellipse cx="182" cy="126" rx="94" ry="44" fill="#38BDF8" opacity="0.34" transform="rotate(14 182 126)"/>
     <g fill="#FFFFFF"><circle cx="52" cy="48" r="2"/><circle cx="118" cy="36" r="1.5"/><circle cx="246" cy="54" r="2.2"/><circle cx="278" cy="162" r="2"/><circle cx="68" cy="186" r="1.8"/><circle cx="176" cy="116" r="3.2"/></g>`
  ),
  alienPlanet: makeSceneThumb({
    skyTop: '#3B0764',
    skyMid: '#7E22CE',
    skyBot: '#F472B6',
    orbColor: '#67E8F9',
    orbX: 214,
    orbY: 74,
    orbR: 38,
    backHill: '#581C87',
    midHill: '#4C1D95',
    frontHill: '#1E1B4B',
    accentSvg: `<ellipse cx="214" cy="74" rx="64" ry="14" fill="none" stroke="#FDE047" stroke-width="4" opacity="0.85" transform="rotate(-16 214 74)"/><circle cx="94" cy="54" r="14" fill="#F9A8D4"/>`,
  }),
  neonCityNight: makeBadgeThumb(
    '#090D24',
    '#1E1B4B',
    '#38BDF8',
    `<rect x="24" y="88" width="40" height="152" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/>
     <rect x="74" y="54" width="48" height="186" fill="#0F172A" stroke="#EC4899" stroke-width="1.5"/>
     <rect x="134" y="72" width="52" height="168" fill="#0F172A" stroke="#818CF8" stroke-width="1.5"/>
     <rect x="198" y="42" width="44" height="198" fill="#0F172A" stroke="#22D3EE" stroke-width="1.5"/>
     <rect x="252" y="96" width="44" height="144" fill="#0F172A" stroke="#F472B6" stroke-width="1.5"/>
     <g fill="#FEF08A"><rect x="86" y="72" width="8" height="8"/><rect x="102" y="72" width="8" height="8"/><rect x="148" y="94" width="10" height="8"/><rect x="210" y="62" width="8" height="8"/><rect x="224" y="84" width="8" height="8"/></g>`
  ),
  rainyCyberpunk: makeBadgeThumb(
    '#09061A',
    '#3B0764',
    '#EC4899',
    `<rect x="26" y="40" width="66" height="144" fill="#0F172A"/><rect x="228" y="34" width="66" height="150" fill="#0F172A"/>
     <rect x="38" y="64" width="42" height="14" rx="4" fill="#22D3EE"/><rect x="238" y="76" width="44" height="14" rx="4" fill="#EC4899"/>
     <polygon points="92,184 228,184 290,240 30,240" fill="#1E1B4B"/>
     <ellipse cx="160" cy="212" rx="68" ry="12" fill="#EC4899" opacity="0.42"/><ellipse cx="160" cy="212" rx="34" ry="6" fill="#22D3EE" opacity="0.65"/>`
  ),
  northernLights: makeSceneThumb({
    skyTop: '#020617',
    skyMid: '#0F172A',
    skyBot: '#1E293B',
    backHill: '#0F172A',
    midHill: '#1E293B',
    frontHill: '#020617',
    accentSvg: `<path d="M0 98 Q84 26 164 84 T320 48 L320 112 Q232 146 154 110 T0 132 Z" fill="#34D399" opacity="0.58"/>
      <path d="M16 74 Q112 18 196 68 T320 34" fill="none" stroke="#A78BFA" stroke-width="14" opacity="0.45"/>`,
  }),
  volcanoLava: makeSceneThumb({
    skyTop: '#1C1917',
    skyMid: '#7F1D1D',
    skyBot: '#EA580C',
    backHill: '#450A0A',
    midHill: '#292524',
    frontHill: '#1C1917',
    accentSvg: `<polygon points="160,64 252,210 68,210" fill="#292524"/>
      <path d="M148 68 Q160 120 144 176 L176 176 Q164 124 172 68 Z" fill="#F97316"/>
      <circle cx="160" cy="54" r="18" fill="#FDE047" opacity="0.8"/>`,
  }),
  winterWonderland: makeSceneThumb({
    skyTop: '#BAE6FD',
    skyMid: '#E0F2FE',
    skyBot: '#FFFFFF',
    orbColor: '#FFFFFF',
    orbX: 238,
    orbY: 56,
    orbR: 22,
    backHill: '#CBD5E1',
    midHill: '#E2E8F0',
    frontHill: '#F8FAFC',
    accentSvg: `<polygon points="78,104 108,184 48,184" fill="#0F766E"/><polygon points="242,96 278,188 206,188" fill="#115E59"/>
      <g fill="#FFFFFF"><circle cx="48" cy="48" r="3"/><circle cx="128" cy="68" r="2.5"/><circle cx="188" cy="44" r="3"/><circle cx="282" cy="76" r="2.5"/><circle cx="152" cy="112" r="2.5"/></g>`,
  }),
  cherryBlossom: makeSceneThumb({
    skyTop: '#FCE7F3',
    skyMid: '#FBCFE8',
    skyBot: '#FFF1F2',
    orbColor: '#FFFFFF',
    orbX: 232,
    orbY: 66,
    orbR: 24,
    backHill: '#F9A8D4',
    midHill: '#F472B6',
    frontHill: '#BE185D',
    accentSvg: `<path d="M0 78 Q92 94 176 58" stroke="#581C87" stroke-width="8" fill="none" stroke-linecap="round"/>
      <circle cx="64" cy="76" r="24" fill="#F472B6"/><circle cx="112" cy="72" r="28" fill="#F9A8D4"/><circle cx="162" cy="58" r="22" fill="#FBCFE8"/>`,
  }),
  sunsetBeach: makeSceneThumb({
    skyTop: '#4C1D95',
    skyMid: '#EC4899',
    skyBot: '#FDBA74',
    orbColor: '#FEF08A',
    orbX: 160,
    orbY: 132,
    orbR: 34,
    backHill: '#BE185D',
    midHill: '#0E7490',
    frontHill: '#F59E0B',
    accentSvg: `<rect x="132" y="156" width="56" height="6" rx="3" fill="#FEF08A" opacity="0.8"/><rect x="142" y="168" width="36" height="5" rx="2.5" fill="#FDE68A" opacity="0.7"/>`,
  }),

  // === SPOOKY (9) ===
  hauntedMansion: makeBadgeThumb(
    '#0F0A1E',
    '#2E1065',
    '#F59E0B',
    `<circle cx="242" cy="58" r="28" fill="#FEF3C7"/>
     <rect x="88" y="96" width="144" height="114" fill="#0F172A"/>
     <polygon points="74,98 160,42 246,98" fill="#1E1B4B"/>
     <rect x="144" y="154" width="32" height="56" rx="14" fill="#F59E0B"/>
     <rect x="106" y="114" width="22" height="28" fill="#FDE047"/><rect x="192" y="114" width="22" height="28" fill="#FDE047"/>`
  ),
  zombieGraveyard: makeBadgeThumb(
    '#052E16',
    '#0F172A',
    '#4ADE80',
    `<circle cx="160" cy="68" r="32" fill="#D9F99D" opacity="0.88"/>
     <path d="M56 196 L56 132 Q76 112 96 132 L96 196 Z" fill="#475569"/>
     <path d="M136 196 L136 118 Q160 96 184 118 L184 196 Z" fill="#64748B"/>
     <path d="M220 196 L220 138 Q240 120 260 138 L260 196 Z" fill="#475569"/>
     <rect y="186" width="320" height="54" fill="#052E16"/><ellipse cx="160" cy="194" rx="150" ry="18" fill="#4ADE80" opacity="0.28"/>`
  ),
  creepyForest: makeBadgeThumb(
    '#090D16',
    '#1E293B',
    '#94A3B8',
    `<circle cx="160" cy="84" r="36" fill="#E2E8F0" opacity="0.78"/>
     <path d="M54 240 L68 68 M66 132 L26 98 M66 108 L102 82" stroke="#020617" stroke-width="12" stroke-linecap="round"/>
     <path d="M262 240 L248 56 M250 126 L212 92 M250 102 L292 78" stroke="#020617" stroke-width="12" stroke-linecap="round"/>
     <rect y="176" width="320" height="64" fill="#0F172A" opacity="0.72"/>`
  ),
  jackOLantern: makeBadgeThumb(
    '#1C0F06',
    '#431407',
    '#F97316',
    `<ellipse cx="160" cy="134" rx="74" ry="58" fill="#EA580C"/>
     <rect x="152" y="60" width="16" height="24" rx="4" fill="#15803D"/>
     <polygon points="124,116 144,126 124,132" fill="#FEF08A"/><polygon points="196,116 176,126 196,132" fill="#FEF08A"/>
     <path d="M116 154 L132 164 L148 154 L160 166 L172 154 L188 164 L204 154 L192 174 L128 174 Z" fill="#FEF08A"/>`
  ),
  ghostlyFog: makeBadgeThumb(
    '#0F172A',
    '#334155',
    '#E0F2FE',
    `<path d="M116 176 L116 104 Q116 54 160 54 Q204 54 204 104 L204 176 Q190 162 176 176 Q160 162 144 176 Q130 162 116 176 Z" fill="#E0F2FE" opacity="0.88"/>
     <circle cx="144" cy="102" r="7" fill="#0F172A"/><circle cx="176" cy="102" r="7" fill="#0F172A"/>
     <ellipse cx="160" cy="196" rx="140" ry="26" fill="#CBD5E1" opacity="0.34"/>`
  ),
  witchLair: makeBadgeThumb(
    '#1E1038',
    '#090514',
    '#A855F7',
    `<ellipse cx="160" cy="166" rx="64" ry="44" fill="#1E293B"/>
     <ellipse cx="160" cy="130" rx="54" ry="14" fill="#4ADE80"/>
     <circle cx="142" cy="96" r="10" fill="#86EFAC" opacity="0.8"/><circle cx="176" cy="78" r="14" fill="#C084FC" opacity="0.75"/>
     <circle cx="158" cy="54" r="7" fill="#4ADE80" opacity="0.85"/>`
  ),
  bloodMoon: makeSceneThumb({
    skyTop: '#090205',
    skyMid: '#450A0A',
    skyBot: '#991B1B',
    orbColor: '#EF4444',
    orbX: 160,
    orbY: 96,
    orbR: 50,
    backHill: '#290606',
    midHill: '#1A0404',
    frontHill: '#090205',
  }),
  abandonedAsylum: makeBadgeThumb(
    '#18181B',
    '#09090B',
    '#71717A',
    `<rect x="64" y="64" width="192" height="148" fill="#27272A" stroke="#52525B" stroke-width="2"/>
     <g fill="#09090B"><rect x="86" y="88" width="28" height="40"/><rect x="146" y="88" width="28" height="40"/><rect x="206" y="88" width="28" height="40"/>
     <rect x="86" y="148" width="28" height="40"/><rect x="206" y="148" width="28" height="40"/></g>
     <rect x="146" y="148" width="28" height="40" fill="#BEF264" opacity="0.65"/>`
  ),
  spookyCarnival: makeBadgeThumb(
    '#1E1B4B',
    '#450A0A',
    '#F43F5E',
    `<polygon points="56,192 160,56 264,192" fill="#991B1B"/>
     <polygon points="104,192 160,56 216,192" fill="#FEF3C7"/>
     <polygon points="134,192 160,56 186,192" fill="#991B1B"/>
     <rect x="136" y="144" width="48" height="48" fill="#09061A"/>
     <circle cx="160" cy="48" r="8" fill="#FDE047"/>`
  ),

  // === HOLIDAY (8) ===
  christmasFireplace: makeBadgeThumb(
    '#451A03',
    '#1C0A00',
    '#F97316',
    `<rect x="64" y="56" width="192" height="156" rx="8" fill="#9A3412"/>
     <rect x="52" y="48" width="216" height="20" rx="6" fill="#78350F"/>
     <path d="M108 212 L108 134 Q160 100 212 134 L212 212 Z" fill="#1C1917"/>
     <path d="M132 204 Q146 146 160 174 Q174 134 188 204 Z" fill="#F97316"/>
     <path d="M144 204 Q160 160 176 204 Z" fill="#FDE047"/>
     <rect x="92" y="68" width="20" height="34" rx="6" fill="#DC2626"/><rect x="208" y="68" width="20" height="34" rx="6" fill="#16A34A"/>`
  ),
  christmasVillage: makeSceneThumb({
    skyTop: '#0F172A',
    skyMid: '#1E3A8A',
    skyBot: '#38BDF8',
    orbColor: '#FEF9C3',
    orbX: 254,
    orbY: 54,
    orbR: 20,
    backHill: '#CBD5E1',
    midHill: '#E2E8F0',
    frontHill: '#FFFFFF',
    accentSvg: `<rect x="74" y="138" width="48" height="42" fill="#7C2D12"/><polygon points="66,138 98,108 130,138" fill="#FFFFFF"/><rect x="90" y="152" width="16" height="16" fill="#FDE047"/>
      <rect x="184" y="128" width="56" height="52" fill="#991B1B"/><polygon points="176,128 212,96 248,128" fill="#FFFFFF"/><rect x="202" y="144" width="18" height="18" fill="#FDE047"/>`,
  }),
  santasWorkshop: makeBadgeThumb(
    '#7F1D1D',
    '#14532D',
    '#FDE047',
    `<rect x="64" y="88" width="192" height="112" rx="12" fill="#FEF3C7"/>
     <polygon points="48,92 160,34 272,92" fill="#DC2626"/>
     <rect x="96" y="124" width="44" height="44" rx="6" fill="#F59E0B"/><rect x="180" y="124" width="44" height="44" rx="6" fill="#16A34A"/>
     <rect x="114" y="124" width="8" height="44" fill="#DC2626"/><rect x="198" y="124" width="8" height="44" fill="#FDE047"/>`
  ),
  northPole: makeSceneThumb({
    skyTop: '#0F172A',
    skyMid: '#0D9488',
    skyBot: '#E0F2FE',
    backHill: '#BAE6FD',
    midHill: '#E0F2FE',
    frontHill: '#FFFFFF',
    accentSvg: `<rect x="154" y="72" width="12" height="122" rx="6" fill="#EF4444"/><rect x="154" y="88" width="12" height="16" fill="#FFFFFF"/><rect x="154" y="120" width="12" height="16" fill="#FFFFFF"/><circle cx="160" cy="64" r="14" fill="#FDE047"/>`,
  }),
  festiveLights: makeBadgeThumb(
    '#0F172A',
    '#1E1B4B',
    '#F59E0B',
    `<path d="M0 78 Q160 132 320 72" fill="none" stroke="#475569" stroke-width="3"/>
     <circle cx="56" cy="94" r="16" fill="#FDE047" opacity="0.88"/><circle cx="118" cy="108" r="18" fill="#FB7185" opacity="0.85"/>
     <circle cx="182" cy="108" r="16" fill="#34D399" opacity="0.85"/><circle cx="248" cy="92" r="18" fill="#38BDF8" opacity="0.85"/>
     <circle cx="152" cy="176" r="24" fill="#FBBF24" opacity="0.38"/><circle cx="236" cy="166" r="20" fill="#F472B6" opacity="0.32"/>`
  ),
  winterCabin: makeSceneThumb({
    skyTop: '#1E293B',
    skyMid: '#475569',
    skyBot: '#CBD5E1',
    backHill: '#94A3B8',
    midHill: '#E2E8F0',
    frontHill: '#F8FAFC',
    accentSvg: `<rect x="108" y="114" width="104" height="72" fill="#78350F"/><polygon points="94,116 160,72 226,116" fill="#FFFFFF"/>
      <rect x="128" y="136" width="24" height="24" fill="#FDE047"/><rect x="168" y="136" width="24" height="24" fill="#FDE047"/>`,
  }),
  newYearFireworks: makeBadgeThumb(
    '#020617',
    '#1E1B4B',
    '#F59E0B',
    `<g stroke-width="3.5" stroke-linecap="round">
      <line x1="160" y1="104" x2="160" y2="44" stroke="#FDE047"/><line x1="160" y1="104" x2="212" y2="66" stroke="#F472B6"/>
      <line x1="160" y1="104" x2="218" y2="124" stroke="#38BDF8"/><line x1="160" y1="104" x2="188" y2="160" stroke="#FDE047"/>
      <line x1="160" y1="104" x2="118" y2="156" stroke="#A78BFA"/><line x1="160" y1="104" x2="102" y2="112" stroke="#34D399"/>
      <line x1="160" y1="104" x2="112" y2="62" stroke="#FB7185"/>
    </g><circle cx="160" cy="104" r="10" fill="#FFFFFF"/>`
  ),
  thanksgivingTable: makeBadgeThumb(
    '#7C2D12',
    '#451A03',
    '#F59E0B',
    `<ellipse cx="160" cy="166" rx="112" ry="38" fill="#FEF3C7"/>
     <ellipse cx="160" cy="148" rx="58" ry="34" fill="#B45309"/>
     <circle cx="84" cy="154" r="22" fill="#EA580C"/><circle cx="236" cy="156" r="18" fill="#F59E0B"/>
     <rect x="156" y="70" width="8" height="44" fill="#FEF9C3"/><circle cx="160" cy="64" r="8" fill="#FDE047"/>`
  ),

  // === ANIMALS (13) ===
  buffCat: makeBadgeThumb(
    '#431407',
    '#9A3412',
    '#FDBA74',
    `<path d="M72 152 Q56 106 96 104 Q112 104 114 134" fill="none" stroke="#F97316" stroke-width="24" stroke-linecap="round"/>
     <path d="M248 152 Q264 106 224 104 Q208 104 206 134" fill="none" stroke="#F97316" stroke-width="24" stroke-linecap="round"/>
     <ellipse cx="160" cy="154" rx="54" ry="48" fill="#FB923C"/>
     <polygon points="126,84 120,46 150,70" fill="#EA580C"/><polygon points="194,84 200,46 170,70" fill="#EA580C"/>
     <circle cx="160" cy="96" r="34" fill="#FDBA74"/>
     <circle cx="148" cy="92" r="4.5" fill="#1E293B"/><circle cx="172" cy="92" r="4.5" fill="#1E293B"/>`
  ),
  gymBroDog: makeBadgeThumb(
    '#1E3A8A',
    '#0F172A',
    '#38BDF8',
    `<rect x="52" y="156" width="216" height="12" rx="6" fill="#94A3B8"/>
     <rect x="44" y="136" width="24" height="52" rx="6" fill="#334155"/><rect x="252" y="136" width="24" height="52" rx="6" fill="#334155"/>
     <ellipse cx="160" cy="144" rx="48" ry="44" fill="#D97706"/>
     <circle cx="160" cy="88" r="34" fill="#F59E0B"/>
     <ellipse cx="126" cy="94" rx="12" ry="24" fill="#92400E"/><ellipse cx="194" cy="94" rx="12" ry="24" fill="#92400E"/>
     <rect x="132" y="64" width="56" height="10" rx="5" fill="#EF4444"/>`
  ),
  zombieCat: makeBadgeThumb(
    '#052E16',
    '#1E1B4B',
    '#84CC16',
    `<polygon points="116,96 106,44 148,76" fill="#65A30D"/><polygon points="204,96 214,44 172,76" fill="#65A30D"/>
     <circle cx="160" cy="124" r="56" fill="#84CC16"/>
     <circle cx="138" cy="116" r="10" fill="#FEF08A"/><circle cx="182" cy="116" r="10" fill="#EF4444"/>
     <path d="M134 148 L148 156 L160 148 L172 156 L186 148" fill="none" stroke="#1E293B" stroke-width="4" stroke-linecap="round"/>`
  ),
  astronautCat: makeBadgeThumb(
    '#020617',
    '#1E1B4B',
    '#38BDF8',
    `<circle cx="160" cy="122" r="68" fill="#E2E8F0" stroke="#94A3B8" stroke-width="6"/>
     <circle cx="160" cy="122" r="50" fill="#0F172A"/>
     <polygon points="132,102 128,74 150,90" fill="#FB923C"/><polygon points="188,102 192,74 170,90" fill="#FB923C"/>
     <circle cx="160" cy="124" r="32" fill="#FDBA74"/>
     <circle cx="148" cy="120" r="4" fill="#0F172A"/><circle cx="172" cy="120" r="4" fill="#0F172A"/>
     <path d="M126 96 Q160 72 194 96" fill="none" stroke="#38BDF8" stroke-width="5" opacity="0.5"/>`
  ),
  dragon: makeBadgeThumb(
    '#450A0A',
    '#1C1917',
    '#F97316',
    `<path d="M46 156 Q88 64 152 118 Q214 54 276 142 Q226 132 196 174 L124 174 Q94 138 46 156 Z" fill="#DC2626"/>
     <circle cx="160" cy="120" r="34" fill="#EF4444"/>
     <polygon points="138,94 128,56 152,86" fill="#FDE047"/><polygon points="182,94 192,56 168,86" fill="#FDE047"/>
     <circle cx="148" cy="116" r="5" fill="#FEF08A"/><circle cx="172" cy="116" r="5" fill="#FEF08A"/>`
  ),
  majesticWolf: makeBadgeThumb(
    '#0F172A',
    '#1E3A8A',
    '#BAE6FD',
    `<circle cx="160" cy="84" r="46" fill="#E0F2FE" opacity="0.88"/>
     <polygon points="116,112 108,58 144,90" fill="#475569"/><polygon points="204,112 212,58 176,90" fill="#475569"/>
     <polygon points="160,188 106,116 160,84 214,116" fill="#94A3B8"/>
     <circle cx="142" cy="122" r="5" fill="#38BDF8"/><circle cx="178" cy="122" r="5" fill="#38BDF8"/>`
  ),
  dinosaur: makeBadgeThumb(
    '#064E3B',
    '#14532D',
    '#4ADE80',
    `<path d="M92 192 L116 112 Q128 62 184 64 L224 72 L214 102 L176 102 L192 192 Z" fill="#22C55E"/>
     <circle cx="180" cy="80" r="5" fill="#FEF08A"/>
     <polygon points="122,82 136,64 144,82" fill="#15803D"/><polygon points="104,112 120,98 122,118" fill="#15803D"/>`
  ),
  greatWhiteShark: makeBadgeThumb(
    '#0C4A6E',
    '#082F49',
    '#38BDF8',
    `<path d="M52 136 Q136 62 254 118 Q192 178 52 136 Z" fill="#64748B"/>
     <polygon points="146,84 176,42 186,92" fill="#475569"/>
     <path d="M188 134 L200 124 L210 136 L222 126 L232 136" fill="none" stroke="#FFFFFF" stroke-width="4"/>
     <circle cx="212" cy="108" r="5" fill="#0F172A"/>`
  ),
  wiseOwl: makeBadgeThumb(
    '#1E1B4B',
    '#312E81',
    '#F59E0B',
    `<ellipse cx="160" cy="134" rx="56" ry="66" fill="#92400E"/>
     <circle cx="138" cy="108" r="20" fill="#FEF3C7"/><circle cx="182" cy="108" r="20" fill="#FEF3C7"/>
     <circle cx="138" cy="108" r="9" fill="#0F172A"/><circle cx="182" cy="108" r="9" fill="#0F172A"/>
     <polygon points="160,118 150,136 170,136" fill="#F59E0B"/>`
  ),
  catSunglasses: makeBadgeThumb(
    '#EC4899',
    '#6366F1',
    '#FEF08A',
    `<polygon points="114,94 106,46 146,74" fill="#F97316"/><polygon points="206,94 214,46 174,74" fill="#F97316"/>
     <circle cx="160" cy="126" r="56" fill="#FDBA74"/>
     <rect x="114" y="104" width="42" height="24" rx="6" fill="#0F172A"/><rect x="164" y="104" width="42" height="24" rx="6" fill="#0F172A"/>
     <rect x="154" y="110" width="12" height="6" fill="#0F172A"/>
     <line x1="122" y1="112" x2="142" y2="112" stroke="#38BDF8" stroke-width="3"/>`
  ),
  armoredLion: makeBadgeThumb(
    '#451A03',
    '#1E293B',
    '#FBBF24',
    `<circle cx="160" cy="118" r="68" fill="#B45309"/>
     <circle cx="160" cy="118" r="46" fill="#F59E0B"/>
     <path d="M116 146 L160 198 L204 146 L188 134 L160 162 L132 134 Z" fill="#CBD5E1" stroke="#475569" stroke-width="3"/>
     <circle cx="144" cy="108" r="5" fill="#1E293B"/><circle cx="176" cy="108" r="5" fill="#1E293B"/>`
  ),
  cyberPet: makeBadgeThumb(
    '#090D1F',
    '#1E1B4B',
    '#22D3EE',
    `<rect x="104" y="72" width="112" height="96" rx="28" fill="#1E293B" stroke="#22D3EE" stroke-width="4"/>
     <rect x="122" y="96" width="76" height="36" rx="12" fill="#090D1F"/>
     <circle cx="144" cy="114" r="8" fill="#22D3EE"/><circle cx="176" cy="114" r="8" fill="#EC4899"/>
     <line x1="160" y1="72" x2="160" y2="44" stroke="#22D3EE" stroke-width="4"/><circle cx="160" cy="40" r="7" fill="#EC4899"/>`
  ),
  mythicalBeast: makeBadgeThumb(
    '#3B0764',
    '#0F172A',
    '#F472B6',
    `<path d="M44 134 Q96 42 160 98 Q224 42 276 134 Q224 148 160 186 Q96 148 44 134 Z" fill="#A855F7" opacity="0.85"/>
     <circle cx="160" cy="116" r="36" fill="#FDE68A"/>
     <polygon points="160,42 148,88 172,88" fill="#38BDF8"/>`
  ),

  // === OBJECTS (15) ===
  treasureChest: makeBadgeThumb(
    '#451A03',
    '#1C1917',
    '#FDE047',
    `<rect x="78" y="110" width="164" height="82" rx="10" fill="#92400E" stroke="#F59E0B" stroke-width="5"/>
     <path d="M78 110 Q160 56 242 110 Z" fill="#B45309" stroke="#F59E0B" stroke-width="5"/>
     <circle cx="132" cy="108" r="12" fill="#FDE047"/><circle cx="160" cy="100" r="14" fill="#FBBF24"/><circle cx="188" cy="108" r="12" fill="#FDE047"/>
     <rect x="148" y="128" width="24" height="28" rx="4" fill="#FDE047"/>`
  ),
  glowingCrystal: makeBadgeThumb(
    '#0F172A',
    '#312E81',
    '#38BDF8',
    `<polygon points="160,32 204,104 182,196 138,196 116,104" fill="#38BDF8"/>
     <polygon points="160,32 204,104 160,124" fill="#BAE6FD"/>
     <polygon points="116,104 160,124 138,196" fill="#0284C7"/>
     <polygon points="206,120 236,154 214,196 188,184" fill="#A855F7"/>`
  ),
  magicPotion: makeBadgeThumb(
    '#1E1B4B',
    '#0F172A',
    '#EC4899',
    `<rect x="144" y="42" width="32" height="24" rx="4" fill="#B45309"/>
     <rect x="136" y="64" width="48" height="16" rx="6" fill="#CBD5E1"/>
     <circle cx="160" cy="142" r="56" fill="#FFFFFF" fill-opacity="0.18" stroke="#E2E8F0" stroke-width="4"/>
     <path d="M112 146 A48 48 0 0 0 208 146 Z" fill="#EC4899"/>
     <circle cx="148" cy="134" r="6" fill="#F9A8D4"/><circle cx="174" cy="122" r="4" fill="#FDE047"/>`
  ),
  retroTv: makeBadgeThumb(
    '#334155',
    '#0F172A',
    '#38BDF8',
    `<line x1="138" y1="62" x2="112" y2="28" stroke="#94A3B8" stroke-width="4"/><line x1="182" y1="62" x2="208" y2="28" stroke="#94A3B8" stroke-width="4"/>
     <rect x="68" y="64" width="184" height="128" rx="22" fill="#B45309" stroke="#78350F" stroke-width="4"/>
     <rect x="86" y="82" width="118" height="92" rx="14" fill="#38BDF8"/>
     <circle cx="226" cy="108" r="10" fill="#FDE68A"/><circle cx="226" cy="140" r="10" fill="#FDE68A"/>`
  ),
  neonSign: makeBadgeThumb(
    '#09061A',
    '#1E1B4B',
    '#EC4899',
    `<rect x="52" y="64" width="216" height="112" rx="22" fill="none" stroke="#22D3EE" stroke-width="6"/>
     <path d="M104 120 L146 84 L138 118 L184 118 L142 156 L150 120 Z" fill="#EC4899"/>
     <circle cx="220" cy="120" r="22" fill="none" stroke="#FDE047" stroke-width="5"/>`
  ),
  goldenTrophy: makeBadgeThumb(
    '#1E293B',
    '#451A03',
    '#FDE047',
    `<path d="M106 58 L214 58 L200 132 Q160 162 120 132 Z" fill="#FBBF24"/>
     <path d="M108 72 Q76 76 86 112 Q94 126 118 120" fill="none" stroke="#F59E0B" stroke-width="8"/>
     <path d="M212 72 Q244 76 234 112 Q226 126 202 120" fill="none" stroke="#F59E0B" stroke-width="8"/>
     <rect x="148" y="146" width="24" height="32" fill="#D97706"/><rect x="116" y="176" width="88" height="22" rx="6" fill="#92400E"/>`
  ),
  rocketShip: makeBadgeThumb(
    '#020617',
    '#1E1B4B',
    '#F97316',
    `<path d="M160 32 Q204 82 192 156 L128 156 Q116 82 160 32 Z" fill="#F8FAFC"/>
     <path d="M138 66 Q160 56 182 66 L160 32 Z" fill="#EF4444"/>
     <circle cx="160" cy="104" r="16" fill="#38BDF8" stroke="#64748B" stroke-width="4"/>
     <polygon points="128,132 102,172 132,162" fill="#EF4444"/><polygon points="192,132 218,172 188,162" fill="#EF4444"/>
     <path d="M142 158 Q160 218 178 158 Z" fill="#F97316"/>`
  ),
  epicSword: makeBadgeThumb(
    '#0F172A',
    '#312E81',
    '#67E8F9',
    `<polygon points="160,26 176,144 144,144" fill="#E2E8F0"/>
     <polygon points="160,26 176,144 160,144" fill="#94A3B8"/>
     <rect x="112" y="142" width="96" height="16" rx="6" fill="#F59E0B"/>
     <rect x="150" y="158" width="20" height="44" rx="4" fill="#78350F"/><circle cx="160" cy="208" r="11" fill="#F59E0B"/>`
  ),
  skull: makeBadgeThumb(
    '#09090B',
    '#27272A',
    '#A855F7',
    `<circle cx="160" cy="108" r="56" fill="#F4F4F5"/>
     <rect x="128" y="142" width="64" height="42" rx="12" fill="#F4F4F5"/>
     <circle cx="138" cy="108" r="14" fill="#18181B"/><circle cx="182" cy="108" r="14" fill="#18181B"/>
     <polygon points="160,124 152,140 168,140" fill="#18181B"/>`
  ),
  giftBox: makeBadgeThumb(
    '#FEF2F2',
    '#FEE2E2',
    '#F43F5E',
    `<rect x="92" y="92" width="136" height="106" rx="12" fill="#EF4444"/>
     <rect x="84" y="76" width="152" height="28" rx="8" fill="#DC2626"/>
     <rect x="148" y="76" width="24" height="122" fill="#FDE047"/>
     <ellipse cx="138" cy="64" rx="22" ry="14" fill="#FBBF24"/><ellipse cx="182" cy="64" rx="22" ry="14" fill="#FBBF24"/>`
  ),
  snowGlobe: makeBadgeThumb(
    '#0F172A',
    '#1E3A8A',
    '#BAE6FD',
    `<circle cx="160" cy="112" r="68" fill="#38BDF8" fill-opacity="0.34" stroke="#E0F2FE" stroke-width="4"/>
     <polygon points="160,72 190,140 130,140" fill="#16A34A"/>
     <ellipse cx="160" cy="154" rx="52" ry="16" fill="#FFFFFF"/>
     <rect x="108" y="166" width="104" height="34" rx="10" fill="#92400E"/>`
  ),
  campfire: makeBadgeThumb(
    '#0F172A',
    '#431407',
    '#F97316',
    `<rect x="94" y="168" width="132" height="18" rx="8" fill="#78350F" transform="rotate(-10 160 177)"/>
     <rect x="94" y="168" width="132" height="18" rx="8" fill="#92400E" transform="rotate(10 160 177)"/>
     <path d="M116 170 Q134 84 160 118 Q186 58 204 170 Z" fill="#F97316"/>
     <path d="M134 170 Q160 98 186 170 Z" fill="#FDE047"/>`
  ),
  muscleCar: makeBadgeThumb(
    '#18181B',
    '#7F1D1D',
    '#EF4444',
    `<path d="M46 154 L76 112 L134 94 L214 96 L274 128 L274 162 L46 162 Z" fill="#DC2626"/>
     <polygon points="104,116 140,102 204,104 226,120" fill="#0F172A"/>
     <circle cx="96" cy="162" r="24" fill="#09090B" stroke="#94A3B8" stroke-width="6"/>
     <circle cx="228" cy="162" r="24" fill="#09090B" stroke="#94A3B8" stroke-width="6"/>`
  ),
  vintageEngine: makeBadgeThumb(
    '#1C1917',
    '#44403C',
    '#F59E0B',
    `<rect x="86" y="88" width="148" height="96" rx="14" fill="#78716C" stroke="#D6D3D1" stroke-width="4"/>
     <circle cx="128" cy="136" r="24" fill="#292524" stroke="#F59E0B" stroke-width="5"/>
     <circle cx="192" cy="136" r="24" fill="#292524" stroke="#F59E0B" stroke-width="5"/>
     <rect x="114" y="58" width="92" height="24" rx="6" fill="#A8A29E"/>`
  ),
  gameController: makeBadgeThumb(
    '#1E1B4B',
    '#312E81',
    '#818CF8',
    `<rect x="64" y="82" width="192" height="92" rx="42" fill="#E2E8F0"/>
     <rect x="100" y="114" width="32" height="10" rx="4" fill="#334155"/><rect x="111" y="103" width="10" height="32" rx="4" fill="#334155"/>
     <circle cx="204" cy="106" r="7" fill="#EC4899"/><circle cx="220" cy="122" r="7" fill="#38BDF8"/>
     <circle cx="188" cy="122" r="7" fill="#22C55E"/><circle cx="204" cy="138" r="7" fill="#F59E0B"/>`
  ),

  // === CHARACTERS (10) ===
  superhero: makeBadgeThumb(
    '#1D4ED8',
    '#0F172A',
    '#EF4444',
    `<path d="M92 222 L122 106 L198 106 L228 222 Z" fill="#DC2626"/>
     <circle cx="160" cy="84" r="32" fill="#FDBA74"/>
     <polygon points="160,126 184,144 174,174 146,174 136,144" fill="#FDE047"/>`
  ),
  astronaut: makeBadgeThumb(
    '#020617',
    '#1E3A8A',
    '#38BDF8',
    `<circle cx="160" cy="96" r="46" fill="#F8FAFC"/>
     <ellipse cx="160" cy="96" rx="34" ry="26" fill="#0EA5E9"/>
     <rect x="108" y="144" width="104" height="78" rx="32" fill="#E2E8F0"/>
     <rect x="142" y="162" width="36" height="24" rx="6" fill="#EF4444"/>`
  ),
  zombieChar: makeBadgeThumb(
    '#052E16',
    '#18181B',
    '#84CC16',
    `<circle cx="160" cy="92" r="38" fill="#84CC16"/>
     <circle cx="146" cy="88" r="7" fill="#FEF08A"/><circle cx="174" cy="88" r="7" fill="#EF4444"/>
     <path d="M104 224 L118 142 L202 142 L216 224 Z" fill="#475569"/>`
  ),
  wizard: makeBadgeThumb(
    '#1E1B4B',
    '#3B0764',
    '#A855F7',
    `<polygon points="160,26 216,104 104,104" fill="#4F46E5"/>
     <ellipse cx="160" cy="104" rx="74" ry="14" fill="#6366F1"/>
     <circle cx="160" cy="128" r="28" fill="#FDBA74"/>
     <polygon points="134,142 186,142 160,210" fill="#F8FAFC"/>
     <circle cx="242" cy="76" r="14" fill="#38BDF8"/>`
  ),
  pirate: makeBadgeThumb(
    '#451A03',
    '#0F172A',
    '#F59E0B',
    `<path d="M84 96 Q160 36 236 96 Z" fill="#1E293B"/>
     <circle cx="160" cy="124" r="36" fill="#FDBA74"/>
     <circle cx="144" cy="118" r="10" fill="#0F172A"/><line x1="124" y1="108" x2="196" y2="128" stroke="#0F172A" stroke-width="4"/>
     <path d="M108 224 L122 160 L198 160 L212 224 Z" fill="#991B1B"/>`
  ),
  ninja: makeBadgeThumb(
    '#09090B',
    '#3F0F1C',
    '#EF4444',
    `<circle cx="160" cy="104" r="44" fill="#18181B"/>
     <rect x="122" y="92" width="76" height="20" rx="8" fill="#FDBA74"/>
     <rect x="116" y="76" width="88" height="14" rx="4" fill="#DC2626"/>
     <circle cx="144" cy="102" r="4" fill="#09090B"/><circle cx="176" cy="102" r="4" fill="#09090B"/>
     <path d="M106 224 L122 150 L198 150 L214 224 Z" fill="#18181B"/>`
  ),
  viking: makeBadgeThumb(
    '#1E293B',
    '#451A03',
    '#F97316',
    `<path d="M116 86 Q82 54 102 36" fill="none" stroke="#FEF3C7" stroke-width="12" stroke-linecap="round"/>
     <path d="M204 86 Q238 54 218 36" fill="none" stroke="#FEF3C7" stroke-width="12" stroke-linecap="round"/>
     <path d="M114 102 A46 46 0 0 1 206 102 Z" fill="#94A3B8"/>
     <circle cx="160" cy="122" r="32" fill="#FDBA74"/>
     <polygon points="130,132 190,132 160,206" fill="#B45309"/>`
  ),
  robot: makeBadgeThumb(
    '#0F172A',
    '#1E293B',
    '#38BDF8',
    `<rect x="110" y="62" width="100" height="76" rx="18" fill="#CBD5E1"/>
     <rect x="126" y="84" width="68" height="28" rx="8" fill="#0F172A"/>
     <circle cx="146" cy="98" r="7" fill="#38BDF8"/><circle cx="174" cy="98" r="7" fill="#38BDF8"/>
     <rect x="102" y="148" width="116" height="76" rx="20" fill="#94A3B8"/>`
  ),
  cyberpunkHacker: makeBadgeThumb(
    '#09061A',
    '#3B0764',
    '#22D3EE',
    `<path d="M98 224 L112 92 Q160 44 208 92 L222 224 Z" fill="#1E1B4B"/>
     <circle cx="160" cy="112" r="34" fill="#FDBA74"/>
     <rect x="124" y="100" width="72" height="18" rx="6" fill="#22D3EE"/>
     <line x1="44" y1="64" x2="94" y2="64" stroke="#EC4899" stroke-width="3"/><line x1="226" y1="84" x2="278" y2="84" stroke="#22D3EE" stroke-width="3"/>`
  ),
  fantasyKnight: makeBadgeThumb(
    '#1E293B',
    '#312E81',
    '#FBBF24',
    `<path d="M120 132 L120 84 Q160 40 200 84 L200 132 Z" fill="#CBD5E1"/>
     <rect x="134" y="96" width="52" height="10" rx="4" fill="#0F172A"/>
     <path d="M102 224 L118 144 L202 144 L218 224 Z" fill="#94A3B8"/>
     <rect x="154" y="144" width="12" height="62" fill="#F59E0B"/>`
  ),

  // === SCENES (8) ===
  zombieApocalypse: makeSceneThumb({
    skyTop: '#1C1917',
    skyMid: '#7C2D12',
    skyBot: '#84CC16',
    orbColor: '#FDE047',
    orbX: 224,
    orbY: 66,
    orbR: 26,
    backHill: '#292524',
    midHill: '#1C1917',
    frontHill: '#09090B',
    accentSvg: `<rect x="44" y="92" width="38" height="110" fill="#18181B"/><rect x="234" y="76" width="44" height="126" fill="#18181B"/>
      <polygon points="104,194 114,142 124,194" fill="#65A30D"/><polygon points="184,194 196,136 208,194" fill="#65A30D"/>`,
  }),
  postApocCity: makeSceneThumb({
    skyTop: '#78350F',
    skyMid: '#D97706',
    skyBot: '#FDE68A',
    orbColor: '#FEF3C7',
    orbX: 160,
    orbY: 78,
    orbR: 28,
    backHill: '#57534E',
    midHill: '#44403C',
    frontHill: '#15803D',
    accentSvg: `<polygon points="44,196 44,74 96,96 96,196" fill="#292524"/><polygon points="212,196 212,62 272,88 272,196" fill="#292524"/>`,
  }),
  medievalCastle: makeSceneThumb({
    skyTop: '#1E1B4B',
    skyMid: '#6366F1',
    skyBot: '#FDBA74',
    orbColor: '#FEF08A',
    orbX: 244,
    orbY: 56,
    orbR: 22,
    backHill: '#334155',
    midHill: '#1E293B',
    frontHill: '#0F172A',
    accentSvg: `<rect x="104" y="92" width="112" height="90" fill="#475569"/>
      <rect x="92" y="64" width="28" height="118" fill="#64748B"/><polygon points="88,64 106,36 124,64" fill="#DC2626"/>
      <rect x="200" y="64" width="28" height="118" fill="#64748B"/><polygon points="196,64 214,36 232,64" fill="#DC2626"/>
      <rect x="146" y="138" width="28" height="44" rx="14" fill="#FDE047"/>`,
  }),
  spaceStation: makeBadgeThumb(
    '#020617',
    '#0F172A',
    '#38BDF8',
    `<circle cx="240" cy="182" r="88" fill="#0EA5E9"/>
     <ellipse cx="144" cy="108" rx="76" ry="26" fill="none" stroke="#E2E8F0" stroke-width="14" transform="rotate(-14 144 108)"/>
     <circle cx="144" cy="108" r="18" fill="#F8FAFC"/>
     <rect x="64" y="42" width="38" height="18" fill="#38BDF8" transform="rotate(-14 83 51)"/>`
  ),
  underwaterCity: makeBadgeThumb(
    '#082F49',
    '#020617',
    '#22D3EE',
    `<path d="M56 196 A104 104 0 0 1 264 196 Z" fill="#38BDF8" fill-opacity="0.22" stroke="#67E8F9" stroke-width="4"/>
     <rect x="112" y="128" width="24" height="68" fill="#0EA5E9"/><rect x="148" y="104" width="28" height="92" fill="#22D3EE"/><rect x="186" y="136" width="24" height="60" fill="#818CF8"/>
     <rect y="194" width="320" height="46" fill="#0C4A6E"/>`
  ),
  dragonsLair: makeBadgeThumb(
    '#1C0A00',
    '#450A0A',
    '#F59E0B',
    `<path d="M0 240 L0 0 L320 0 L320 240 L264 240 Q254 74 160 56 Q66 74 56 240 Z" fill="#1C1917"/>
     <path d="M56 218 Q160 132 264 218 L264 240 L56 240 Z" fill="#F59E0B"/>
     <circle cx="142" cy="112" r="7" fill="#EF4444"/><circle cx="178" cy="112" r="7" fill="#EF4444"/>`
  ),
  tropicalResort: makeSceneThumb({
    skyTop: '#0284C7',
    skyMid: '#38BDF8',
    skyBot: '#BAE6FD',
    orbColor: '#FEF08A',
    orbX: 252,
    orbY: 54,
    orbR: 22,
    backHill: '#0EA5E9',
    midHill: '#06B6D4',
    frontHill: '#22D3EE',
    accentSvg: `<rect x="96" y="138" width="128" height="48" rx="6" fill="#FFFFFF"/><polygon points="84,140 160,96 236,140" fill="#D97706"/>`,
  }),
  futuristicMetropolis: makeSceneThumb({
    skyTop: '#0F172A',
    skyMid: '#312E81',
    skyBot: '#06B6D4',
    orbColor: '#A5F3FC',
    orbX: 160,
    orbY: 64,
    orbR: 30,
    backHill: '#1E293B',
    midHill: '#0F172A',
    frontHill: '#020617',
    accentSvg: `<polygon points="160,44 188,196 132,196" fill="#38BDF8" opacity="0.88"/>
      <polygon points="74,88 106,196 42,196" fill="#818CF8" opacity="0.78"/>
      <polygon points="246,78 278,196 214,196" fill="#22D3EE" opacity="0.78"/>
      <ellipse cx="160" cy="134" rx="110" ry="12" fill="none" stroke="#F472B6" stroke-width="3" opacity="0.8"/>`,
  }),
};
