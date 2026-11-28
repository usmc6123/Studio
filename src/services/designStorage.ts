import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type DesignRecord,
  type DesignRepository,
} from '../types/design';
import { renderThumbnailFromJson } from '../utils/canvasHelpers';

const STORAGE_KEY = 'studio.savedDesigns.v1';
const SEEDED_KEY = 'studio.seeded.v1';

/**
 * Browser-local persistence using localStorage.
 * Stores each design as structured JSON with a rendered preview thumbnail.
 */
export class LocalStorageDesignRepository implements DesignRepository {
  async list(): Promise<DesignRecord[]> {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as DesignRecord[];
      if (!Array.isArray(parsed)) return [];
      return [...parsed].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    } catch {
      return [];
    }
  }

  async getById(id: string): Promise<DesignRecord | null> {
    const items = await this.list();
    return items.find((item) => item.id === id) ?? null;
  }

  async save(design: DesignRecord): Promise<DesignRecord> {
    const items = await this.list();
    const existingIdx = items.findIndex((item) => item.id === design.id);
    const updated: DesignRecord = {
      ...design,
      updatedAt: new Date().toISOString(),
    };

    const next =
      existingIdx >= 0
        ? items.map((item, idx) => (idx === existingIdx ? updated : item))
        : [updated, ...items];

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (err) {
      throw new Error(
        err instanceof DOMException && err.name === 'QuotaExceededError'
          ? 'Browser storage is full. Try deleting an older design or using a smaller image.'
          : 'Unable to save design to browser storage.'
      );
    }

    return updated;
  }

  async delete(id: string): Promise<void> {
    const items = await this.list();
    const next = items.filter((item) => item.id !== id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
}

/**
 * Ready-to-enable HTTP repository for self-hosting with a backend API.
 * Set VITE_STUDIO_API_URL (e.g. https://studio.example.com/api) to switch from
 * localStorage to a server database without changing any UI component.
 */
export class RestApiDesignRepository implements DesignRepository {
  constructor(private readonly baseUrl: string) {}

  async list(): Promise<DesignRecord[]> {
    const res = await fetch(`${this.baseUrl}/designs`);
    if (!res.ok) throw new Error('Failed to load saved designs.');
    return (await res.json()) as DesignRecord[];
  }

  async getById(id: string): Promise<DesignRecord | null> {
    const res = await fetch(`${this.baseUrl}/designs/${encodeURIComponent(id)}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Failed to load design.');
    return (await res.json()) as DesignRecord;
  }

  async save(design: DesignRecord): Promise<DesignRecord> {
    const res = await fetch(`${this.baseUrl}/designs/${encodeURIComponent(design.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(design),
    });
    if (!res.ok) throw new Error('Failed to save design.');
    return (await res.json()) as DesignRecord;
  }

  async delete(id: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/designs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete design.');
  }
}

export function createDesignRepository(): DesignRepository {
  const apiBase = import.meta.env.VITE_STUDIO_API_URL as string | undefined;
  if (apiBase && apiBase.trim().length > 0) {
    return new RestApiDesignRepository(apiBase.replace(/\/$/, ''));
  }
  return new LocalStorageDesignRepository();
}

export function createDesignId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `design-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createPageId(): string {
  return `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Ensures any loaded DesignRecord (including v1 single-page designs) always
 * exposes a valid non-empty DesignPage array.
 */
export function normalizeDesignPages(design: DesignRecord) {
  if (Array.isArray(design.pages) && design.pages.length > 0) {
    return design.pages.map((p, idx) => ({
      id: p.id || createPageId(),
      name: p.name || `Page ${idx + 1}`,
      width: p.width || design.width || DEFAULT_CANVAS_WIDTH,
      height: p.height || design.height || DEFAULT_CANVAS_HEIGHT,
      backgroundColor: p.backgroundColor || design.backgroundColor || '#FFFFFF',
      canvasJson: p.canvasJson || { version: '7.4.0', objects: [], background: '#FFFFFF' },
      thumbnail: p.thumbnail || '',
      objectCount: typeof p.objectCount === 'number' ? p.objectCount : 0,
      durationSec: typeof p.durationSec === 'number' && p.durationSec > 0 ? p.durationSec : 4,
      transition: p.transition || 'none',
    }));
  }

  return [
    {
      id: createPageId(),
      name: 'Page 1',
      width: design.width || DEFAULT_CANVAS_WIDTH,
      height: design.height || DEFAULT_CANVAS_HEIGHT,
      backgroundColor: design.backgroundColor || '#FFFFFF',
      canvasJson: design.canvasJson || { version: '7.4.0', objects: [], background: '#FFFFFF' },
      thumbnail: design.thumbnail || '',
      objectCount: design.objectCount || 0,
      durationSec: 4,
      transition: 'none' as const,
    },
  ];
}

/**
 * Seeds two tasteful editable starter designs on first launch so the workspace
 * and saved-designs gallery are immediately rich and interactive.
 */
export async function ensureStarterDesigns(
  repository: DesignRepository
): Promise<DesignRecord[]> {
  const existing = await repository.list();
  if (existing.length > 0 || window.localStorage.getItem(SEEDED_KEY) === 'true') {
    return existing;
  }

  const now = Date.now();

  const exhibitionJson: Record<string, unknown> = {
    version: '7.4.0',
    background: '#FAF8F5',
    objects: [
      {
        type: 'Rect',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 695,
        top: 300,
        width: 310,
        height: 490,
        fill: '#4F46E5',
        rx: 20,
        ry: 20,
      },
      {
        type: 'Circle',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 695,
        top: 250,
        radius: 96,
        fill: '#EEF2FF',
      },
      {
        type: 'Circle',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 745,
        top: 320,
        radius: 56,
        fill: '#F59E0B',
      },
      {
        type: 'Rect',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 146,
        top: 112,
        width: 140,
        height: 4,
        fill: '#4F46E5',
        rx: 2,
        ry: 2,
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'left',
        originY: 'top',
        left: 76,
        top: 138,
        width: 420,
        text: 'Form & Color\nExhibition',
        fontFamily: 'Bricolage Grotesque',
        fontSize: 64,
        fontWeight: '700',
        lineHeight: 1.04,
        fill: '#0F172A',
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'left',
        originY: 'top',
        left: 76,
        top: 304,
        width: 400,
        text: 'A curated showcase of modern print, geometric composition, and independent visual systems.',
        fontFamily: 'DM Sans',
        fontSize: 19,
        fontWeight: '400',
        lineHeight: 1.5,
        fill: '#475569',
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'left',
        originY: 'top',
        left: 76,
        top: 474,
        width: 360,
        text: 'October 14 – 28   ·   North Gallery, Hall B',
        fontFamily: 'JetBrains Mono',
        fontSize: 14,
        fontWeight: '500',
        fill: '#1E293B',
      },
    ],
  };

  const launchCardJson: Record<string, unknown> = {
    version: '7.4.0',
    background: '#0F172A',
    objects: [
      {
        type: 'Circle',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 760,
        top: 120,
        radius: 170,
        fill: '#312E81',
      },
      {
        type: 'Circle',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 140,
        top: 520,
        radius: 140,
        fill: '#1E293B',
      },
      {
        type: 'Rect',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 450,
        top: 300,
        width: 740,
        height: 440,
        fill: 'rgba(255,255,255,0.03)',
        stroke: '#334155',
        strokeWidth: 1.5,
        rx: 24,
        ry: 24,
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 450,
        top: 195,
        width: 600,
        text: 'Design faster with clear structure.',
        fontFamily: 'Playfair Display',
        fontSize: 54,
        fontWeight: '700',
        textAlign: 'center',
        lineHeight: 1.12,
        fill: '#F8FAFC',
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 450,
        top: 332,
        width: 520,
        text: 'Craft social graphics, announcement cards, and posters directly in your browser and export crisp PNGs anytime.',
        fontFamily: 'DM Sans',
        fontSize: 19,
        fontWeight: '400',
        textAlign: 'center',
        lineHeight: 1.5,
        fill: '#CBD5E1',
      },
      {
        type: 'Rect',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 450,
        top: 438,
        width: 210,
        height: 48,
        fill: '#4F46E5',
        rx: 12,
        ry: 12,
      },
      {
        type: 'Textbox',
        version: '7.4.0',
        originX: 'center',
        originY: 'center',
        left: 450,
        top: 439,
        width: 200,
        text: 'Explore Release',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 16,
        fontWeight: '600',
        textAlign: 'center',
        fill: '#FFFFFF',
      },
    ],
  };

  let exhibitionThumb = '';
  let launchThumb = '';
  try {
    [exhibitionThumb, launchThumb] = await Promise.all([
      renderThumbnailFromJson(exhibitionJson),
      renderThumbnailFromJson(launchCardJson),
    ]);
  } catch {
    // Graceful fallback if offscreen render is unavailable
  }

  const starter1: DesignRecord = {
    id: 'starter-exhibition-poster',
    name: 'Exhibition Poster',
    width: DEFAULT_CANVAS_WIDTH,
    height: DEFAULT_CANVAS_HEIGHT,
    backgroundColor: '#FAF8F5',
    canvasJson: exhibitionJson,
    thumbnail: exhibitionThumb,
    objectCount: 7,
    createdAt: new Date(now - 1000 * 60 * 12).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 4).toISOString(),
  };

  const starter2: DesignRecord = {
    id: 'starter-launch-card',
    name: 'Product Announcement',
    width: DEFAULT_CANVAS_WIDTH,
    height: DEFAULT_CANVAS_HEIGHT,
    backgroundColor: '#0F172A',
    canvasJson: launchCardJson,
    thumbnail: launchThumb,
    objectCount: 7,
    createdAt: new Date(now - 1000 * 60 * 48).toISOString(),
    updatedAt: new Date(now - 1000 * 60 * 25).toISOString(),
  };

  await repository.save(starter2);
  await repository.save(starter1);
  window.localStorage.setItem(SEEDED_KEY, 'true');

  return repository.list();
}
