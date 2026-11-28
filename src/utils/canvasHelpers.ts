import {
  Canvas,
  Circle,
  Ellipse,
  FabricImage,
  FabricObject,
  Gradient,
  Group,
  InteractiveFabricObject,
  Path,
  Pattern,
  Polygon,
  Rect,
  Shadow,
  StaticCanvas,
  Textbox,
  Triangle,
  filters as fabricFilters,
} from 'fabric';
import { jsPDF } from 'jspdf';
import {
  DEFAULT_ANIMATION,
  DEFAULT_IMAGE_FILTERS,
  DEFAULT_SHADOW,
  EXPANDED_FONT_FAMILIES,
} from '../data/presets';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type DesignPage,
  type ExportFormat,
  type FillGradientConfig,
  type FrameImageCropState,
  type FrameShapeKind,
  type ImageFilterValues,
  type ImageMaskKind,
  type LayerItem,
  type ObjectAnimationConfig,
  type PatternKind,
  type SelectedObjectKind,
  type SelectedObjectState,
  type VideoClipMeta,
} from '../types/design';

export const FONT_FAMILIES = EXPANDED_FONT_FAMILIES;

export const STUDIO_CUSTOM_PROPS = [
  'studioId',
  'studioAnim',
  'studioFrame',
  'studioFrameFilled',
  'studioFrameCrop',
  'studioMask',
  'studioCurve',
  'studioCornerRadius',
  'studioVideoMeta',
  'studioFilterValues',
] as const;

export type StudioFabricObject = FabricObject & {
  studioId?: string;
  studioAnim?: ObjectAnimationConfig;
  studioFrame?: FrameShapeKind;
  studioFrameFilled?: boolean;
  studioFrameCrop?: FrameImageCropState;
  studioMask?: ImageMaskKind;
  studioCurve?: number;
  studioCornerRadius?: number;
  studioVideoMeta?: VideoClipMeta;
  studioFilterValues?: ImageFilterValues;
};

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

export function createObjectId(): string {
  return `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function ensureObjectId(obj: FabricObject): string {
  const s = obj as StudioFabricObject;
  if (!s.studioId) {
    s.studioId = createObjectId();
  }
  return s.studioId;
}

/**
 * Applies polished Canva-style selection handles and ensures custom Studio
 * properties (animations, frames, masks, curves) are always serialized in JSON.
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
  FabricObject.customProperties = Array.from(
    new Set([...(FabricObject.customProperties || []), ...STUDIO_CUSTOM_PROPS])
  );
}

/**
 * Generates regular polygon vertices centered around (0, 0).
 */
export function createPolygonPoints(sides: number, radius: number): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
    pts.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    });
  }
  return pts;
}

/**
 * Generates 5-point (or n-point) star vertices centered around (0, 0).
 */
export function createStarPoints(
  points = 5,
  outerRadius = 85,
  innerRadius = 38
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const step = Math.PI / points;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = i * step - Math.PI / 2;
    pts.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    });
  }
  return pts;
}

export const SPEECH_BUBBLE_SVG_PATH =
  'M 24 0 L 176 0 Q 200 0 200 24 L 200 102 Q 200 126 176 126 L 86 126 L 44 162 L 54 126 L 24 126 Q 0 126 0 102 L 0 24 Q 0 0 24 0 Z';

export const ARROW_SVG_PATH =
  'M 0 24 L 136 24 L 136 0 L 200 40 L 136 80 L 136 56 L 0 56 Z';

export function createArchPath(width = 220, height = 280): string {
  const rx = width / 2;
  const ry = Math.min(width / 2, height);
  return `M 0 ${height} L 0 ${ry} A ${rx} ${ry} 0 0 1 ${width} ${ry} L ${width} ${height} Z`;
}

/**
 * Builds a Fabric.js Path for curved text (arc amount from -100 to 100).
 */
export function createTextCurvePath(width: number, curveAmount: number): Path | undefined {
  if (Math.abs(curveAmount) < 4) return undefined;
  const span = Math.max(180, width);
  const sagitta = (curveAmount / 100) * (span * 0.45);
  const d = `M ${-span / 2} 0 Q 0 ${-sagitta * 2} ${span / 2} 0`;
  const path = new Path(d, {
    visible: false,
    fill: '',
    stroke: '',
  });
  return path;
}

/**
 * Creates a linear or radial Fabric Gradient scaled to an object's bounding box.
 */
export function createObjectGradient(
  obj: FabricObject,
  config: FillGradientConfig
): Gradient<'linear' | 'radial'> {
  const w = obj.width || 200;
  const h = obj.height || 140;

  if (config.type === 'radial') {
    return new Gradient({
      type: 'radial',
      coords: {
        x1: w / 2,
        y1: h / 2,
        r1: 0,
        x2: w / 2,
        y2: h / 2,
        r2: Math.max(w, h) * 0.6,
      },
      colorStops: [
        { offset: 0, color: config.colorStart },
        { offset: 1, color: config.colorEnd },
      ],
    });
  }

  const rad = ((config.angle % 360) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const cx = w / 2;
  const cy = h / 2;
  const halfDiag = Math.max(w, h) / 2;

  return new Gradient({
    type: 'linear',
    coords: {
      x1: cx - dx * halfDiag,
      y1: cy - dy * halfDiag,
      x2: cx + dx * halfDiag,
      y2: cy + dy * halfDiag,
    },
    colorStops: [
      { offset: 0, color: config.colorStart },
      { offset: 1, color: config.colorEnd },
    ],
  });
}

/**
 * Creates a repeating canvas-backed Fabric Pattern fill (dots, stripes, grid, checker).
 */
export function createPatternFill(
  kind: PatternKind,
  fgColor = '#4F46E5',
  bgColor = '#EEF2FF'
): Pattern {
  const size = 24;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const ctx = tile.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = fgColor;
    ctx.strokeStyle = fgColor;

    if (kind === 'dots') {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'stripes') {
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-4, size + 4);
      ctx.lineTo(size + 4, -4);
      ctx.moveTo(-4, 4);
      ctx.lineTo(4, -4);
      ctx.moveTo(size - 4, size + 4);
      ctx.lineTo(size + 4, size - 4);
      ctx.stroke();
    } else if (kind === 'grid') {
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
    } else if (kind === 'checker') {
      ctx.fillRect(0, 0, size / 2, size / 2);
      ctx.fillRect(size / 2, size / 2, size / 2, size / 2);
    }
  }

  return new Pattern({
    source: tile,
    repeat: 'repeat',
  });
}

/**
 * Creates a clean Canva-style landscape sky/cloud/hills placeholder pattern
 * for empty drop-in photo frames. Serializes cleanly via Fabric Pattern.
 */
export function createFramePlaceholderFill(width = 260, height = 260): Pattern {
  const w = Math.max(120, Math.round(width));
  const h = Math.max(120, Math.round(height));
  const tile = document.createElement('canvas');
  tile.width = w;
  tile.height = h;
  const ctx = tile.getContext('2d');
  if (ctx) {
    // Soft sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    sky.addColorStop(0, '#BAE6FD');
    sky.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Subtle cloud
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    const cx = w * 0.62;
    const cy = h * 0.34;
    const cr = Math.min(w, h) * 0.1;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.arc(cx + cr * 0.9, cy + cr * 0.18, cr * 0.78, 0, Math.PI * 2);
    ctx.arc(cx - cr * 0.85, cy + cr * 0.24, cr * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Soft sun dot
    ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
    ctx.beginPath();
    ctx.arc(w * 0.28, h * 0.28, Math.min(w, h) * 0.085, 0, Math.PI * 2);
    ctx.fill();

    // Distant rolling hill
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.3, h * 0.46, w * 0.62, h * 0.68);
    ctx.quadraticCurveTo(w * 0.82, h * 0.8, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Foreground rolling hill
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.24, h * 0.7, w * 0.52, h * 0.78);
    ctx.quadraticCurveTo(w * 0.78, h * 0.54, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  return new Pattern({
    source: tile,
    repeat: 'no-repeat',
  });
}

/**
 * Scales a polygon point set so its exact bounding box fits width x height centered at (0, 0).
 */
function scalePolygonPointsToBox(
  pts: Array<{ x: number; y: number }>,
  boxW: number,
  boxH: number
): Array<{ x: number; y: number }> {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const srcW = Math.max(1e-6, maxX - minX);
  const srcH = Math.max(1e-6, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return pts.map((p) => ({
    x: ((p.x - cx) / srcW) * boxW,
    y: ((p.y - cy) / srcH) * boxH,
  }));
}

/**
 * Creates an empty Canva-style drop-in photo frame placeholder object.
 */
export function createFramePlaceholderObject(
  shape: FrameShapeKind,
  opts: {
    left: number;
    top: number;
    width?: number;
    height?: number;
    angle?: number;
  }
): StudioFabricObject {
  const defaultSize: Record<FrameShapeKind, { w: number; h: number }> = {
    circle: { w: 230, h: 230 },
    rounded: { w: 260, h: 200 },
    arch: { w: 220, h: 270 },
    star: { w: 238, h: 226 },
    hex: { w: 208, h: 236 },
  };
  const targetW = Math.max(40, opts.width ?? defaultSize[shape].w);
  const targetH = Math.max(40, opts.height ?? defaultSize[shape].h);
  const placeholderFill = createFramePlaceholderFill(targetW, targetH);

  let frameObj: FabricObject;
  if (shape === 'circle') {
    frameObj = new Ellipse({
      originX: 'center',
      originY: 'center',
      left: opts.left,
      top: opts.top,
      rx: targetW / 2,
      ry: targetH / 2,
      angle: opts.angle ?? 0,
      fill: placeholderFill,
      stroke: '#6366F1',
      strokeWidth: 2,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    });
  } else if (shape === 'rounded') {
    const r = Math.min(targetW, targetH) * 0.14;
    frameObj = new Rect({
      originX: 'center',
      originY: 'center',
      left: opts.left,
      top: opts.top,
      width: targetW,
      height: targetH,
      rx: r,
      ry: r,
      angle: opts.angle ?? 0,
      fill: placeholderFill,
      stroke: '#6366F1',
      strokeWidth: 2,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    });
  } else if (shape === 'arch') {
    frameObj = new Path(createArchPath(targetW, targetH), {
      originX: 'center',
      originY: 'center',
      left: opts.left,
      top: opts.top,
      angle: opts.angle ?? 0,
      fill: placeholderFill,
      stroke: '#6366F1',
      strokeWidth: 2,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    });
  } else if (shape === 'star') {
    const pts = scalePolygonPointsToBox(createStarPoints(5, 125, 56), targetW, targetH);
    frameObj = new Polygon(pts, {
      originX: 'center',
      originY: 'center',
      left: opts.left,
      top: opts.top,
      angle: opts.angle ?? 0,
      fill: placeholderFill,
      stroke: '#6366F1',
      strokeWidth: 2,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    });
  } else {
    const pts = scalePolygonPointsToBox(createPolygonPoints(6, 118), targetW, targetH);
    frameObj = new Polygon(pts, {
      originX: 'center',
      originY: 'center',
      left: opts.left,
      top: opts.top,
      angle: opts.angle ?? 0,
      fill: placeholderFill,
      stroke: '#6366F1',
      strokeWidth: 2,
      strokeDashArray: [7, 5],
      strokeUniform: true,
    });
  }

  const s = frameObj as StudioFabricObject;
  s.studioId = ensureObjectId(frameObj);
  s.studioFrame = shape;
  s.studioFrameFilled = false;
  return s;
}

/**
 * Builds an exact relative clipPath in a FabricImage's local cropped space
 * (-cropW/2..+cropW/2, -cropH/2..+cropH/2) matching the target photo frame shape.
 */
export function createFrameClipPath(
  shape: FrameShapeKind,
  cropW: number,
  cropH: number,
  cornerRadiusPx?: number,
  coverScale = 1
): FabricObject {
  if (shape === 'circle') {
    return new Ellipse({
      originX: 'center',
      originY: 'center',
      left: 0,
      top: 0,
      rx: cropW / 2,
      ry: cropH / 2,
    });
  }

  if (shape === 'rounded') {
    const minSide = Math.min(cropW, cropH);
    const r =
      typeof cornerRadiusPx === 'number' && cornerRadiusPx > 0
        ? Math.min(minSide / 2, cornerRadiusPx / Math.max(0.01, coverScale))
        : minSide * 0.14;
    return new Rect({
      originX: 'center',
      originY: 'center',
      left: 0,
      top: 0,
      width: cropW,
      height: cropH,
      rx: r,
      ry: r,
    });
  }

  if (shape === 'arch') {
    return new Path(createArchPath(cropW, cropH), {
      originX: 'center',
      originY: 'center',
      left: 0,
      top: 0,
    });
  }

  if (shape === 'star') {
    return new Polygon(scalePolygonPointsToBox(createStarPoints(5, 125, 56), cropW, cropH), {
      originX: 'center',
      originY: 'center',
      left: 0,
      top: 0,
    });
  }

  return new Polygon(scalePolygonPointsToBox(createPolygonPoints(6, 118), cropW, cropH), {
    originX: 'center',
    originY: 'center',
    left: 0,
    top: 0,
  });
}

/**
 * Fits a FabricImage into a frame of size (frameWidth x frameHeight) using
 * exact object-fit: cover + normalized pan/zoom + shape clipPath so the
 * image's bounding box matches the frame bounds 1:1 and serializes cleanly.
 */
export function applyFrameCropToImage(
  img: FabricImage,
  frameShape: FrameShapeKind,
  frameWidth: number,
  frameHeight: number,
  cropState?: Partial<FrameImageCropState>,
  cornerRadiusPx?: number
): FrameImageCropState {
  const orig = img.getOriginalSize();
  const natW = Math.max(1, orig.width || img.width || 400);
  const natH = Math.max(1, orig.height || img.height || 300);

  const fw = Math.max(20, frameWidth);
  const fh = Math.max(20, frameHeight);
  const zoom = Math.max(1, Math.min(4, cropState?.zoom ?? 1));
  const offsetX = Math.max(-1, Math.min(1, cropState?.offsetX ?? 0));
  const offsetY = Math.max(-1, Math.min(1, cropState?.offsetY ?? 0));

  const coverScale = Math.max(fw / natW, fh / natH) * zoom;
  const cropW = Math.min(natW, fw / coverScale);
  const cropH = Math.min(natH, fh / coverScale);
  const maxSlackX = Math.max(0, natW - cropW);
  const maxSlackY = Math.max(0, natH - cropH);

  const cropX = (maxSlackX / 2) * (1 + offsetX);
  const cropY = (maxSlackY / 2) * (1 + offsetY);

  img.set({
    width: cropW,
    height: cropH,
    cropX,
    cropY,
    scaleX: fw / cropW,
    scaleY: fh / cropH,
    dirty: true,
  });

  img.clipPath = createFrameClipPath(
    frameShape,
    cropW,
    cropH,
    cornerRadiusPx,
    coverScale
  );

  const sImg = img as StudioFabricObject;
  sImg.studioFrame = frameShape;
  sImg.studioFrameFilled = true;
  sImg.studioMask = 'none';
  const normalized: FrameImageCropState = { zoom, offsetX, offsetY };
  sImg.studioFrameCrop = normalized;
  img.setCoords();
  return normalized;
}

/**
 * Builds a clipPath shape centered on a FabricImage for masking or corner rounding.
 */
export function createImageClipPath(
  img: FabricImage,
  mask: ImageMaskKind,
  cornerRadius = 0
): FabricObject | undefined {
  const w = img.width || 300;
  const h = img.height || 300;
  const minSide = Math.min(w, h);

  if (mask === 'none' && cornerRadius <= 0) {
    return undefined;
  }

  if (mask === 'none' && cornerRadius > 0) {
    const scaledR = Math.min(minSide / 2, cornerRadius * 2);
    return new Rect({
      originX: 'center',
      originY: 'center',
      width: w,
      height: h,
      rx: scaledR,
      ry: scaledR,
    });
  }

  if (mask === 'circle') {
    return new Circle({
      originX: 'center',
      originY: 'center',
      radius: minSide / 2,
    });
  }

  if (mask === 'rounded') {
    const r = Math.max(minSide * 0.14, cornerRadius * 2);
    return new Rect({
      originX: 'center',
      originY: 'center',
      width: w,
      height: h,
      rx: r,
      ry: r,
    });
  }

  if (mask === 'triangle') {
    return new Triangle({
      originX: 'center',
      originY: 'center',
      width: minSide,
      height: minSide * 0.92,
    });
  }

  if (mask === 'hex') {
    return new Polygon(createPolygonPoints(6, minSide / 2), {
      originX: 'center',
      originY: 'center',
    });
  }

  if (mask === 'star') {
    return new Polygon(createStarPoints(5, minSide / 2, minSide * 0.22), {
      originX: 'center',
      originY: 'center',
    });
  }

  return undefined;
}

/**
 * Applies Fabric.js WebGL/2D image filters cleanly from an ImageFilterValues config.
 */
export function applyFiltersToFabricImage(
  img: FabricImage,
  values: ImageFilterValues
): void {
  const nextFilters: Array<InstanceType<typeof fabricFilters.BaseFilter>> = [];

  if (values.grayscale) nextFilters.push(new fabricFilters.Grayscale());
  if (values.sepia) nextFilters.push(new fabricFilters.Sepia());
  if (values.vintage) nextFilters.push(new fabricFilters.Vintage());
  if (values.invert) nextFilters.push(new fabricFilters.Invert());
  if (Math.abs(values.brightness) > 0.005) {
    nextFilters.push(new fabricFilters.Brightness({ brightness: values.brightness }));
  }
  if (Math.abs(values.contrast) > 0.005) {
    nextFilters.push(new fabricFilters.Contrast({ contrast: values.contrast }));
  }
  if (Math.abs(values.saturation) > 0.005) {
    nextFilters.push(new fabricFilters.Saturation({ saturation: values.saturation }));
  }
  if (values.blur > 0.005) {
    nextFilters.push(new fabricFilters.Blur({ blur: values.blur }));
  }

  img.filters = nextFilters;
  (img as StudioFabricObject).studioFilterValues = { ...values };
  img.applyFilters();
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

      if (file.type === 'image/svg+xml' || file.size < 260 * 1024) {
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

        const mime =
          file.type === 'image/png' || file.type === 'image/webp'
            ? 'image/png'
            : 'image/jpeg';
        resolve(offscreen.toDataURL(mime, 0.88));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Extended export helper supporting PNG, JPG, WebP, transparent background,
 * arbitrary scale multiplier (1x/2x/3x), and selected-object-only export.
 */
export function captureCanvasDataUrl(
  canvas: Canvas,
  options: {
    format: 'png' | 'jpeg' | 'webp';
    multiplier: number;
    quality?: number;
    logicalWidth?: number;
    logicalHeight?: number;
    transparentBackground?: boolean;
    onlySelection?: boolean;
  }
): string {
  const {
    format,
    multiplier,
    quality = 0.92,
    logicalWidth = DEFAULT_CANVAS_WIDTH,
    logicalHeight = DEFAULT_CANVAS_HEIGHT,
    transparentBackground = false,
    onlySelection = false,
  } = options;

  const prevZoom = canvas.getZoom();
  const prevWidth = canvas.getWidth();
  const prevHeight = canvas.getHeight();
  const prevVpt = [...canvas.viewportTransform] as [number, number, number, number, number, number];
  const prevActive = canvas.getActiveObject();
  const prevBg = canvas.backgroundColor;

  try {
    if (onlySelection && prevActive) {
      const dataUrl = prevActive.toDataURL({
        format,
        multiplier,
        quality,
      });
      return dataUrl;
    }

    canvas.discardActiveObject();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.setDimensions({ width: logicalWidth, height: logicalHeight });

    if (transparentBackground && format !== 'jpeg') {
      canvas.backgroundColor = '';
    }
    canvas.renderAll();

    return canvas.toDataURL({
      format,
      multiplier,
      quality,
    });
  } finally {
    canvas.backgroundColor = prevBg;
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
 * Captures clean SVG markup from the live Fabric canvas at exact logical size.
 */
export function captureCanvasSvg(
  canvas: Canvas,
  options: {
    logicalWidth: number;
    logicalHeight: number;
    transparentBackground?: boolean;
  }
): string {
  const prevZoom = canvas.getZoom();
  const prevWidth = canvas.getWidth();
  const prevHeight = canvas.getHeight();
  const prevVpt = [...canvas.viewportTransform] as [number, number, number, number, number, number];
  const prevActive = canvas.getActiveObject();
  const prevBg = canvas.backgroundColor;

  try {
    canvas.discardActiveObject();
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.setDimensions({
      width: options.logicalWidth,
      height: options.logicalHeight,
    });
    if (options.transparentBackground) {
      canvas.backgroundColor = '';
    }
    canvas.renderAll();
    return canvas.toSVG();
  } finally {
    canvas.backgroundColor = prevBg;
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
 * Renders any serialized DesignPage offscreen into a data URL (used for thumbnails & multi-page PDF/ZIP exports).
 */
export async function renderPageToDataUrl(
  page: Pick<DesignPage, 'canvasJson' | 'width' | 'height' | 'backgroundColor'>,
  options: {
    format: 'png' | 'jpeg' | 'webp';
    multiplier: number;
    quality?: number;
    transparentBackground?: boolean;
  }
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
    ]);
  }

  const el = document.createElement('canvas');
  const staticCanvas = new StaticCanvas(el, {
    width: page.width || DEFAULT_CANVAS_WIDTH,
    height: page.height || DEFAULT_CANVAS_HEIGHT,
    renderOnAddRemove: false,
  });

  try {
    await staticCanvas.loadFromJSON(page.canvasJson);
    if (options.transparentBackground && options.format !== 'jpeg') {
      staticCanvas.backgroundColor = '';
    } else if (!staticCanvas.backgroundColor) {
      staticCanvas.backgroundColor = page.backgroundColor || '#FFFFFF';
    }
    staticCanvas.renderAll();
    return staticCanvas.toDataURL({
      format: options.format,
      quality: options.quality ?? 0.92,
      multiplier: options.multiplier,
    });
  } finally {
    await staticCanvas.dispose();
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
  return renderPageToDataUrl(
    {
      canvasJson,
      width,
      height,
      backgroundColor:
        typeof canvasJson.background === 'string' ? canvasJson.background : '#FFFFFF',
    },
    { format: 'jpeg', quality: 0.82, multiplier: Math.min(0.4, 360 / Math.max(width, height)) }
  );
}

/**
 * Exports one or multiple pages into a crisp multi-page PDF download using jsPDF.
 */
export async function exportPagesToPdf(
  pages: DesignPage[],
  fileName: string,
  scale: 1 | 2 | 3 = 2
): Promise<void> {
  if (pages.length === 0) return;

  const first = pages[0];
  const pdf = new jsPDF({
    orientation: first.width >= first.height ? 'landscape' : 'portrait',
    unit: 'px',
    format: [first.width, first.height],
    hotfixes: ['px_scaling'],
  });

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    if (i > 0) {
      pdf.addPage(
        [page.width, page.height],
        page.width >= page.height ? 'landscape' : 'portrait'
      );
    }
    const imgData = await renderPageToDataUrl(page, {
      format: 'jpeg',
      multiplier: Math.min(scale, 2),
      quality: 0.94,
    });
    pdf.addImage(imgData, 'JPEG', 0, 0, page.width, page.height);
  }

  const safe = sanitizeFileName(fileName);
  pdf.save(`${safe}.pdf`);
}

export function sanitizeFileName(fileName: string): string {
  return (
    fileName
      .trim()
      .replace(/[^a-zA-Z0-9-_ ]+/g, '')
      .replace(/\s+/g, '-')
      .toLowerCase() || 'studio-design'
  );
}

export function triggerFileDownload(
  dataUrlOrBlobUrl: string,
  fileName: string,
  extension: ExportFormat | 'webm' | 'mp4' = 'png'
): void {
  const safe = sanitizeFileName(fileName);
  const ext = extension === 'jpeg' ? 'jpg' : extension;
  const link = document.createElement('a');
  link.href = dataUrlOrBlobUrl;
  link.download = `${safe}.${ext}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function triggerTextDownload(
  content: string,
  fileName: string,
  mimeType: string,
  extension: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  triggerFileDownload(url, fileName, extension as ExportFormat);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyDataUrlToClipboard(dataUrl: string): Promise<void> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard image copy is not supported in this browser.');
  }
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
}

export function getObjectDisplayLabel(obj: FabricObject, fallbackIndex: number): string {
  const s = obj as StudioFabricObject;
  if (s.studioVideoMeta?.isVideo) {
    return s.studioVideoMeta.name || `Video ${fallbackIndex + 1}`;
  }
  if (s.studioFrame) {
    return s.studioFrameFilled
      ? `Framed Photo (${s.studioFrame})`
      : `Frame (${s.studioFrame})`;
  }
  const rawType = (obj.type || 'object').toLowerCase();
  if (rawType === 'textbox' || rawType === 'i-text' || rawType === 'text') {
    const textVal = ((obj as Textbox).text || '').trim().replace(/\s+/g, ' ');
    if (textVal) {
      return textVal.length > 22 ? `${textVal.slice(0, 22)}…` : textVal;
    }
    return `Text ${fallbackIndex + 1}`;
  }
  if (rawType === 'group') return `Group (${(obj as Group).getObjects().length})`;
  if (rawType === 'rect') return `Rectangle ${fallbackIndex + 1}`;
  if (rawType === 'circle' || rawType === 'ellipse') return `Circle ${fallbackIndex + 1}`;
  if (rawType === 'triangle') return `Triangle ${fallbackIndex + 1}`;
  if (rawType === 'polygon') return `Polygon ${fallbackIndex + 1}`;
  if (rawType === 'line') return `Line ${fallbackIndex + 1}`;
  if (rawType === 'path') return `Shape ${fallbackIndex + 1}`;
  if (rawType === 'image') return `Image ${fallbackIndex + 1}`;
  return `Layer ${fallbackIndex + 1}`;
}

export function buildLayerList(canvas: Canvas): LayerItem[] {
  const objects = canvas.getObjects();
  const activeObjects = canvas.getActiveObjects();

  return objects
    .map((obj, index) => {
      const s = obj as StudioFabricObject;
      const objectId = ensureObjectId(obj);
      return {
        id: `${objectId}-${index}`,
        objectId,
        index,
        type: s.studioVideoMeta?.isVideo
          ? 'video'
          : s.studioFrame
            ? 'frame'
            : (obj.type || 'object').toLowerCase(),
        label: getObjectDisplayLabel(obj, index),
        isSelected: activeObjects.includes(obj),
        locked: Boolean(obj.lockMovementX && obj.lockMovementY),
        animation: s.studioAnim ? { ...DEFAULT_ANIMATION, ...s.studioAnim } : { ...DEFAULT_ANIMATION },
        isVideo: Boolean(s.studioVideoMeta?.isVideo),
        videoMeta: s.studioVideoMeta,
      };
    })
    .reverse();
}

export function extractSelectionState(canvas: Canvas): SelectedObjectState {
  const empty: SelectedObjectState = {
    kind: 'none',
    count: 0,
    objectId: null,
    fill: '#111827',
    fillMode: 'solid',
    stroke: '#111827',
    strokeWidth: 0,
    opacity: 1,
    angle: 0,
    rx: 0,
    blendMode: 'source-over',
    locked: false,
    shadow: { ...DEFAULT_SHADOW },
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 32,
    fontWeight: '600',
    fontStyle: 'normal',
    underline: false,
    textAlign: 'left',
    charSpacing: 0,
    lineHeight: 1.25,
    curveAmount: 0,
    filters: { ...DEFAULT_IMAGE_FILTERS },
    maskShape: 'none',
    imageCornerRadius: 0,
    isFramedPhoto: false,
    frameShape: undefined,
    animation: { ...DEFAULT_ANIMATION },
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
      locked: activeObjects.every((o) => Boolean(o.lockMovementX && o.lockMovementY)),
      canBringForward: true,
      canSendBackward: true,
    };
  }

  const s = active as StudioFabricObject;
  const rawType = (active.type || '').toLowerCase();
  const isFilledFrame = Boolean(s.studioFrame && s.studioFrameFilled && rawType === 'image');

  let kind: SelectedObjectKind = 'other';
  if (s.studioVideoMeta?.isVideo) kind = 'video';
  else if (isFilledFrame) kind = 'image';
  else if (s.studioFrame) kind = 'frame';
  else if (rawType === 'textbox' || rawType === 'i-text' || rawType === 'text') kind = 'text';
  else if (rawType === 'rect') kind = 'rect';
  else if (rawType === 'circle' || rawType === 'ellipse') kind = 'circle';
  else if (rawType === 'image') kind = 'image';
  else if (rawType === 'group') kind = 'group';
  else if (['triangle', 'polygon', 'line', 'path', 'polyline'].includes(rawType)) {
    kind = 'shape';
  }

  const stackIndex = objects.indexOf(active);
  let fillVal = '#111827';
  let fillMode: 'solid' | 'gradient' | 'pattern' = 'solid';
  if (typeof active.fill === 'string') {
    fillVal = active.fill || '#111827';
  } else if (active.fill && typeof active.fill === 'object') {
    if ('colorStops' in active.fill) {
      fillMode = 'gradient';
      fillVal = (active.fill as Gradient<'linear'>).colorStops?.[0]?.color || '#4F46E5';
    } else {
      fillMode = 'pattern';
      fillVal = '#4F46E5';
    }
  }

  const strokeVal =
    typeof active.stroke === 'string' && active.stroke ? active.stroke : '#111827';
  const textObj = active as unknown as Partial<Textbox>;
  const rectObj = active as unknown as Partial<{ rx: number }>;
  const sh = active.shadow instanceof Shadow ? active.shadow : null;

  return {
    kind,
    count: 1,
    objectId: ensureObjectId(active),
    fill: fillVal,
    fillMode,
    stroke: strokeVal,
    strokeWidth: typeof active.strokeWidth === 'number' ? active.strokeWidth : 0,
    opacity: typeof active.opacity === 'number' ? active.opacity : 1,
    angle: Math.round(active.angle || 0),
    rx: typeof rectObj.rx === 'number' ? rectObj.rx : 0,
    blendMode: (active.globalCompositeOperation || 'source-over') as GlobalCompositeOperation,
    locked: Boolean(active.lockMovementX && active.lockMovementY),
    shadow: sh
      ? {
          enabled: true,
          color: sh.color || 'rgba(15, 23, 42, 0.28)',
          blur: sh.blur ?? 16,
          offsetX: sh.offsetX ?? 0,
          offsetY: sh.offsetY ?? 8,
        }
      : { ...DEFAULT_SHADOW },
    fontFamily: textObj.fontFamily || 'Plus Jakarta Sans',
    fontSize: typeof textObj.fontSize === 'number' ? Math.round(textObj.fontSize) : 32,
    fontWeight: textObj.fontWeight ?? '600',
    fontStyle: textObj.fontStyle || 'normal',
    underline: Boolean(textObj.underline),
    textAlign: textObj.textAlign || 'left',
    charSpacing: typeof textObj.charSpacing === 'number' ? textObj.charSpacing : 0,
    lineHeight: typeof textObj.lineHeight === 'number' ? textObj.lineHeight : 1.25,
    curveAmount: typeof s.studioCurve === 'number' ? s.studioCurve : 0,
    filters: s.studioFilterValues
      ? { ...DEFAULT_IMAGE_FILTERS, ...s.studioFilterValues }
      : { ...DEFAULT_IMAGE_FILTERS },
    maskShape: s.studioMask || 'none',
    imageCornerRadius: s.studioCornerRadius ?? 0,
    isFramedPhoto: isFilledFrame,
    frameShape: s.studioFrame,
    videoMeta: s.studioVideoMeta,
    animation: s.studioAnim
      ? { ...DEFAULT_ANIMATION, ...s.studioAnim }
      : { ...DEFAULT_ANIMATION },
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
