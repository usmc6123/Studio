import {
  Canvas,
  FabricObject,
  InteractiveFabricObject,
  StaticCanvas,
  Textbox,
} from 'fabric';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type LayerItem,
  type SelectedObjectKind,
  type SelectedObjectState,
} from '../types/design';

export const FONT_FAMILIES = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Bricolage Grotesque',
  'Playfair Display',
  'Lora',
  'Oswald',
  'JetBrains Mono',
] as const;

export const COLOR_SWATCHES = [
  '#111827',
  '#334155',
  '#64748B',
  '#FFFFFF',
  '#4F46E5',
  '#2563EB',
  '#0891B2',
  '#059669',
  '#D97706',
  '#EA580C',
  '#E11D48',
  '#7C3AED',
] as const;

export const BACKGROUND_SWATCHES = [
  { label: 'Pure White', value: '#FFFFFF' },
  { label: 'Warm Paper', value: '#FAF8F5' },
  { label: 'Cool Mist', value: '#F4F6FA' },
  { label: 'Soft Sand', value: '#F3EFE6' },
  { label: 'Blush Tint', value: '#FDF2F4' },
  { label: 'Slate Ink', value: '#0F172A' },
  { label: 'Deep Indigo', value: '#1E1B4B' },
  { label: 'Forest Slate', value: '#132A24' },
] as const;

/**
 * Applies polished Canva-style selection handles and border defaults to Fabric objects.
 */
export function configureStudioControls(): void {
  InteractiveFabricObject.ownDefaults = {
    ...InteractiveFabricObject.ownDefaults,
    transparentCorners: false,
    cornerColor: '#FFFFFF',
    cornerStrokeColor: '#4F46E5',
    borderColor: '#4F46E5',
    borderScaleFactor: 1.5,
    cornerSize: 10,
    cornerStyle: 'circle',
    padding: 4,
    borderOpacityWhenMoving: 0.65,
  };
}

/**
 * Reads an uploaded image file and resizes overly large images to keep
 * browser JSON persistence fast while preserving crisp visual quality.
 */
export function readAndOptimizeImageFile(file: File, maxDimension = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or SVG).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Unsupported image data format.'));
        return;
      }

      // Preserve SVG or small images directly
      if (file.type === 'image/svg+xml' || file.size < 250 * 1024) {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDimension && height <= maxDimension) {
          resolve(result);
          return;
        }

        const ratio = Math.min(maxDimension / width, maxDimension / height);
        const targetW = Math.round(width * ratio);
        const targetH = Math.round(height * ratio);

        const offscreen = document.createElement('canvas');
        offscreen.width = targetW;
        offscreen.height = targetH;
        const ctx = offscreen.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Preserve transparency for PNG/WebP, otherwise use high-quality JPEG
        const mime = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
        resolve(offscreen.toDataURL(mime, 0.88));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Captures a clean image data URL from a live Fabric canvas at exact logical dimensions
 * regardless of the current viewport zoom level.
 */
export function captureCanvasDataUrl(
  canvas: Canvas,
  options: {
    format: 'png' | 'jpeg';
    multiplier: number;
    quality?: number;
    logicalWidth?: number;
    logicalHeight?: number;
  }
): string {
  const {
    format,
    multiplier,
    quality = 0.92,
    logicalWidth = DEFAULT_CANVAS_WIDTH,
    logicalHeight = DEFAULT_CANVAS_HEIGHT,
  } = options;

  const prevZoom = canvas.getZoom();
  const prevWidth = canvas.getWidth();
  const prevHeight = canvas.getHeight();
  const prevVpt = [...canvas.viewportTransform] as [number, number, number, number, number, number];
  const prevActive = canvas.getActiveObject();

  try {
    canvas.discardActiveObject();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.setDimensions({ width: logicalWidth, height: logicalHeight });
    canvas.renderAll();

    return canvas.toDataURL({
      format,
      multiplier,
      quality,
    });
  } finally {
    canvas.setDimensions({ width: prevWidth, height: prevHeight });
    canvas.setViewportTransform(prevVpt);
    if (prevZoom !== canvas.getZoom()) {
      canvas.setZoom(prevZoom);
    }
    if (prevActive) {
      canvas.setActiveObject(prevActive);
    }
    canvas.renderAll();
  }
}

/**
 * Renders a serialized Fabric JSON payload offscreen to create a crisp thumbnail.
 */
export async function renderThumbnailFromJson(
  canvasJson: Record<string, unknown>,
  width = DEFAULT_CANVAS_WIDTH,
  height = DEFAULT_CANVAS_HEIGHT
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 500)),
    ]);
  }

  const el = document.createElement('canvas');
  const staticCanvas = new StaticCanvas(el, {
    width,
    height,
    renderOnAddRemove: false,
  });

  try {
    await staticCanvas.loadFromJSON(canvasJson);
    staticCanvas.renderAll();
    return staticCanvas.toDataURL({
      format: 'jpeg',
      quality: 0.82,
      multiplier: 0.4,
    });
  } finally {
    await staticCanvas.dispose();
  }
}

export function triggerFileDownload(dataUrl: string, fileName: string): void {
  const sanitized = fileName
    .trim()
    .replace(/[^a-zA-Z0-9-_ ]+/g, '')
    .replace(/\s+/g, '-')
    .toLowerCase();
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${sanitized || 'studio-design'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function getObjectDisplayLabel(obj: FabricObject, fallbackIndex: number): string {
  const rawType = (obj.type || 'object').toLowerCase();
  if (rawType === 'textbox' || rawType === 'i-text' || rawType === 'text') {
    const textVal = ((obj as Textbox).text || '').trim().replace(/\s+/g, ' ');
    if (textVal) {
      return textVal.length > 24 ? `${textVal.slice(0, 24)}…` : textVal;
    }
    return `Text ${fallbackIndex + 1}`;
  }
  if (rawType === 'rect') return `Rectangle ${fallbackIndex + 1}`;
  if (rawType === 'circle') return `Circle ${fallbackIndex + 1}`;
  if (rawType === 'image') return `Image ${fallbackIndex + 1}`;
  return `Layer ${fallbackIndex + 1}`;
}

export function buildLayerList(canvas: Canvas): LayerItem[] {
  const objects = canvas.getObjects();
  const activeObjects = canvas.getActiveObjects();

  return objects
    .map((obj, index) => ({
      id: `${index}-${obj.type}`,
      index,
      type: (obj.type || 'object').toLowerCase(),
      label: getObjectDisplayLabel(obj, index),
      isSelected: activeObjects.includes(obj),
    }))
    .reverse(); // Topmost layer first in UI
}

export function extractSelectionState(canvas: Canvas): SelectedObjectState {
  const empty: SelectedObjectState = {
    kind: 'none',
    count: 0,
    fill: '#111827',
    stroke: '#111827',
    strokeWidth: 0,
    opacity: 1,
    angle: 0,
    rx: 0,
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 32,
    fontWeight: '600',
    fontStyle: 'normal',
    underline: false,
    textAlign: 'left',
    canBringForward: false,
    canSendBackward: false,
  };

  const active = canvas.getActiveObject();
  if (!active) return empty;

  const objects = canvas.getObjects();
  const activeObjects = canvas.getActiveObjects();

  if (activeObjects.length > 1) {
    return {
      ...empty,
      kind: 'multi',
      count: activeObjects.length,
      opacity: typeof active.opacity === 'number' ? active.opacity : 1,
      angle: Math.round(active.angle || 0),
      canBringForward: true,
      canSendBackward: true,
    };
  }

  const rawType = (active.type || '').toLowerCase();
  let kind: SelectedObjectKind = 'other';
  if (rawType === 'textbox' || rawType === 'i-text' || rawType === 'text') kind = 'text';
  else if (rawType === 'rect') kind = 'rect';
  else if (rawType === 'circle') kind = 'circle';
  else if (rawType === 'image') kind = 'image';

  const stackIndex = objects.indexOf(active);
  const fillVal = typeof active.fill === 'string' ? active.fill : '#111827';
  const strokeVal = typeof active.stroke === 'string' && active.stroke ? active.stroke : '#111827';
  const textObj = active as unknown as Partial<Textbox>;
  const rectObj = active as unknown as Partial<{ rx: number }>;

  return {
    kind,
    count: 1,
    fill: fillVal,
    stroke: strokeVal,
    strokeWidth: typeof active.strokeWidth === 'number' ? active.strokeWidth : 0,
    opacity: typeof active.opacity === 'number' ? active.opacity : 1,
    angle: Math.round(active.angle || 0),
    rx: typeof rectObj.rx === 'number' ? rectObj.rx : 0,
    fontFamily: textObj.fontFamily || 'Plus Jakarta Sans',
    fontSize: typeof textObj.fontSize === 'number' ? Math.round(textObj.fontSize) : 32,
    fontWeight: textObj.fontWeight ?? '600',
    fontStyle: textObj.fontStyle || 'normal',
    underline: Boolean(textObj.underline),
    textAlign: textObj.textAlign || 'left',
    canBringForward: stackIndex > -1 && stackIndex < objects.length - 1,
    canSendBackward: stackIndex > 0,
  };
}

export function formatRelativeTime(isoDate: string): string {
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return 'Just now';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 45) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(timestamp)
  );
}
