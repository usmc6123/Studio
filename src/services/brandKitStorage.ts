import type { BrandKit } from '../types/design';

const BRAND_KIT_KEY = 'studio.brandKit.v1';
const CUSTOM_PALETTE_KEY = 'studio.customPalette.v1';

const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: 'My Brand',
  colors: ['#4F46E5', '#0F172A', '#F59E0B', '#10B981', '#F8FAFC'],
  fonts: {
    heading: 'Bricolage Grotesque',
    subheading: 'Plus Jakarta Sans',
    body: 'DM Sans',
  },
  logoDataUrl: null,
};

const DEFAULT_CUSTOM_PALETTE: string[] = [
  '#4F46E5',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#0F172A',
  '#FAF8F5',
];

export function loadBrandKit(): BrandKit {
  try {
    const raw = window.localStorage.getItem(BRAND_KIT_KEY);
    if (!raw) return DEFAULT_BRAND_KIT;
    const parsed = JSON.parse(raw) as Partial<BrandKit>;
    return {
      brandName: parsed.brandName || DEFAULT_BRAND_KIT.brandName,
      colors:
        Array.isArray(parsed.colors) && parsed.colors.length > 0
          ? parsed.colors
          : DEFAULT_BRAND_KIT.colors,
      fonts: {
        heading: parsed.fonts?.heading || DEFAULT_BRAND_KIT.fonts.heading,
        subheading: parsed.fonts?.subheading || DEFAULT_BRAND_KIT.fonts.subheading,
        body: parsed.fonts?.body || DEFAULT_BRAND_KIT.fonts.body,
      },
      logoDataUrl: typeof parsed.logoDataUrl === 'string' ? parsed.logoDataUrl : null,
    };
  } catch {
    return DEFAULT_BRAND_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  try {
    window.localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(kit));
  } catch {
    // Storage quota error ignored gracefully
  }
}

export function loadCustomPalette(): string[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_PALETTE_KEY);
    if (!raw) return DEFAULT_CUSTOM_PALETTE;
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CUSTOM_PALETTE;
  } catch {
    return DEFAULT_CUSTOM_PALETTE;
  }
}

export function saveCustomPalette(colors: string[]): void {
  try {
    window.localStorage.setItem(CUSTOM_PALETTE_KEY, JSON.stringify(colors.slice(0, 24)));
  } catch {
    // Ignore storage error
  }
}
