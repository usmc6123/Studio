export const DEFAULT_CANVAS_WIDTH = 900;
export const DEFAULT_CANVAS_HEIGHT = 600;

export interface CanvasDimensions {
  width: number;
  height: number;
}

export type ShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'circle'
  | 'line'
  | 'arrow'
  | 'triangle'
  | 'polygon'
  | 'star'
  | 'speech-bubble';

export type FrameShapeKind = 'circle' | 'rounded' | 'arch' | 'star' | 'hex';

export type ImageMaskKind = 'none' | 'circle' | 'rounded' | 'triangle' | 'star' | 'hex';

export type PatternKind = 'dots' | 'stripes' | 'grid' | 'checker';

export type AlignDirection =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'distribute-h'
  | 'distribute-v';

export type AnimationPreset =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-left'
  | 'slide-right'
  | 'zoom'
  | 'pop'
  | 'pan'
  | 'rise';

export type PageTransitionKind = 'none' | 'fade' | 'slide' | 'zoom';

export interface ObjectAnimationConfig {
  entrance: AnimationPreset;
  exit: AnimationPreset;
  delay: number; // seconds from page start
  duration: number; // seconds
}

export interface ImageFilterValues {
  grayscale: boolean;
  sepia: boolean;
  vintage: boolean;
  invert: boolean;
  brightness: number; // -0.6 to 0.6
  contrast: number; // -0.6 to 0.6
  saturation: number; // -1 to 1
  blur: number; // 0 to 0.6
}

export interface ShadowConfig {
  enabled: boolean;
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
}

export interface FillGradientConfig {
  type: 'linear' | 'radial';
  colorStart: string;
  colorEnd: string;
  angle: number; // degrees for linear
}

export interface AudioTrackClip {
  id: string;
  name: string;
  dataUrl: string;
  duration: number;
  startTime: number; // timeline start seconds
  trimStart: number;
  trimEnd: number;
  volume: number;
}

export interface VideoClipMeta {
  isVideo: true;
  name: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  muted: boolean;
}

export interface DesignPage {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  canvasJson: Record<string, unknown>;
  thumbnail: string;
  objectCount: number;
  durationSec: number;
  transition: PageTransitionKind;
}

/**
 * Serialized design document persisted as JSON.
 * Backward compatible with v1 single-page records while supporting multi-page designs & audio tracks.
 */
export interface DesignRecord {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  /** Primary page Fabric.js serialized canvas JSON (kept for v1 backward compatibility) */
  canvasJson: Record<string, unknown>;
  /** Compressed JPEG data URL preview for the saved designs gallery */
  thumbnail: string;
  objectCount: number;
  /** Multi-page document array (Phase 4) */
  pages?: DesignPage[];
  /** Optional audio tracks for timeline/video export (Phase 6) */
  audioClips?: AudioTrackClip[];
  createdAt: string;
  updatedAt: string;
}

export interface DesignRepository {
  list(): Promise<DesignRecord[]>;
  getById(id: string): Promise<DesignRecord | null>;
  save(design: DesignRecord): Promise<DesignRecord>;
  delete(id: string): Promise<void>;
}

export interface BrandKit {
  colors: string[];
  fonts: {
    heading: string;
    subheading: string;
    body: string;
  };
  logoDataUrl: string | null;
  brandName: string;
}

export interface CanvasSizePreset {
  id: string;
  name: string;
  category: 'Social' | 'Video' | 'Print' | 'Standard';
  width: number;
  height: number;
}

export interface StudioTemplate {
  id: string;
  name: string;
  category: 'Social' | 'Poster' | 'YouTube' | 'Business' | 'Marketing' | 'Editorial';
  width: number;
  height: number;
  backgroundColor: string;
  accentColor: string;
  canvasJson: Record<string, unknown>;
}

export interface StockPhotoItem {
  id: string;
  title: string;
  author: string;
  thumbUrl: string;
  fullUrl: string;
  width: number;
  height: number;
  source: 'pexels' | 'unsplash' | 'curated';
}

export interface AiMagicWriteResult {
  headline: string;
  subheading: string;
  body: string;
  cta: string;
  alternatives: string[];
}

export interface AiDesignElement {
  kind: 'rect' | 'circle' | 'triangle' | 'star' | 'line' | 'text';
  left: number;
  top: number;
  width?: number;
  height?: number;
  radius?: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  rx?: number;
  opacity?: number;
  angle?: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  textAlign?: string;
}

export interface AiDesignLayoutResult {
  name: string;
  backgroundColor: string;
  elements: AiDesignElement[];
}

export type SelectedObjectKind =
  | 'none'
  | 'text'
  | 'rect'
  | 'circle'
  | 'shape'
  | 'frame'
  | 'image'
  | 'video'
  | 'group'
  | 'multi'
  | 'other';

export interface FrameImageCropState {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface SelectedObjectState {
  kind: SelectedObjectKind;
  count: number;
  objectId: string | null;
  fill: string;
  fillMode: 'solid' | 'gradient' | 'pattern';
  stroke: string;
  strokeWidth: number;
  opacity: number;
  angle: number;
  rx: number;
  blendMode: GlobalCompositeOperation;
  locked: boolean;
  shadow: ShadowConfig;
  // Text-specific
  fontFamily: string;
  fontSize: number;
  fontWeight: string | number;
  fontStyle: string;
  underline: boolean;
  textAlign: string;
  charSpacing: number;
  lineHeight: number;
  curveAmount: number;
  // Image / Video / Frame
  filters: ImageFilterValues;
  maskShape: ImageMaskKind;
  imageCornerRadius: number;
  isFramedPhoto: boolean;
  frameShape?: FrameShapeKind;
  videoMeta?: VideoClipMeta;
  // Animation
  animation: ObjectAnimationConfig;
  // Layer ordering
  canBringForward: boolean;
  canSendBackward: boolean;
}

export interface LayerItem {
  id: string;
  objectId: string;
  index: number;
  type: string;
  label: string;
  isSelected: boolean;
  locked: boolean;
  animation: ObjectAnimationConfig;
  isVideo?: boolean;
  videoMeta?: VideoClipMeta;
}

export type ExportFormat = 'png' | 'jpeg' | 'webp' | 'svg' | 'pdf';
export type ExportScope = 'current' | 'all' | 'selection';

export interface ExportOptions {
  format: ExportFormat;
  scale: 1 | 2 | 3;
  quality: number; // 0.5 - 1.0
  transparentBackground: boolean;
  scope: ExportScope;
}

export interface CanvasViewSettings {
  showGrid: boolean;
  showRulers: boolean;
  snapEnabled: boolean;
  panMode: boolean;
}

export type ToastTone = 'default' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  text: string;
  tone: ToastTone;
}

export interface DragPayload {
  kind: 'text' | 'shape' | 'frame' | 'image-url' | 'brand-logo';
  value: string;
  label?: string;
}

export interface CanvasController {
  // Creation (Phase 1-3)
  addText: (
    preset: 'heading' | 'subheading' | 'body' | 'curved',
    options?: {
      text?: string;
      fontFamily?: string;
      left?: number;
      top?: number;
      fill?: string;
    }
  ) => void;
  addRectangle: (rounded?: boolean, pos?: { left: number; top: number }) => void;
  addCircle: (pos?: { left: number; top: number }) => void;
  addShape: (kind: ShapeKind, pos?: { left: number; top: number }) => void;
  addFrame: (shape: FrameShapeKind, pos?: { left: number; top: number }) => void;
  addImageFromFile: (file: File, pos?: { left: number; top: number }) => Promise<void>;
  addImageFromUrl: (url: string, pos?: { left: number; top: number }) => Promise<void>;
  addVideoFromFile: (file: File) => Promise<void>;
  applyAiLayout: (layout: AiDesignLayoutResult) => void;

  // Styling & Properties (Phase 2)
  setCanvasBackground: (color: string) => void;
  updateSelectedProperty: (prop: string, value: unknown) => void;
  applyFillGradient: (config: FillGradientConfig) => void;
  applyPatternFill: (pattern: PatternKind, fgColor?: string, bgColor?: string) => void;
  updateShadow: (shadow: ShadowConfig) => void;
  setBlendMode: (mode: GlobalCompositeOperation) => void;
  setTextCurve: (curveAmount: number) => void;

  // Photo Editing & AI Background Removal (Phase 1 & 3)
  applyImageFilters: (filters: ImageFilterValues) => void;
  cropSelectedImage: (preset: 'reset' | '1:1' | '16:9' | '4:3' | '3:4' | 'zoom-in') => void;
  applyImageMask: (mask: ImageMaskKind) => void;
  setImageCornerRadius: (radius: number) => void;
  getSelectedImageDataUrl: () => string | null;
  replaceSelectedImageSource: (dataUrl: string) => Promise<void>;
  editSelectedFrameCrop: () => void;
  detachSelectedFramePhoto: () => Promise<void>;

  // Objects, Grouping, Alignment, Clipboard (Phase 2)
  bringForward: () => void;
  sendBackward: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  groupSelected: () => void;
  ungroupSelected: () => void;
  toggleLockSelected: () => void;
  alignSelected: (direction: AlignDirection) => void;
  flipSelected: (axis: 'x' | 'y') => void;
  copySelected: () => Promise<void>;
  pasteClipboard: () => Promise<void>;
  duplicateSelected: () => Promise<void>;
  deleteSelected: () => void;

  // Layers
  selectLayerByIndex: (index: number) => void;
  reorderLayer: (fromIndex: number, direction: 'up' | 'down') => void;
  toggleLayerLockByIndex: (index: number) => void;
  deleteLayerByIndex: (index: number) => void;

  // History
  undo: () => Promise<void>;
  redo: () => Promise<void>;

  // Sizing & Magic Resize (Phase 4)
  resizeCanvas: (width: number, height: number, magicReflow: boolean) => void;

  // Serialization & Persistence
  serialize: () => {
    canvasJson: Record<string, unknown>;
    thumbnail: string;
    objectCount: number;
    backgroundColor: string;
    width: number;
    height: number;
  };
  loadDesign: (design: DesignRecord) => Promise<void>;
  loadCanvasState: (state: {
    canvasJson: Record<string, unknown>;
    width: number;
    height: number;
    backgroundColor: string;
  }) => Promise<void>;
  resetCanvas: (backgroundColor?: string, width?: number, height?: number) => void;

  // Exports (Phase 5)
  exportPng: (fileName: string) => void;
  exportWithOptions: (fileName: string, options: ExportOptions) => Promise<void>;
  copyCanvasToClipboard: (transparent?: boolean) => Promise<void>;
  getCanvasElement: () => HTMLCanvasElement | null;

  // Animation & Timeline (Phase 6)
  updateSelectedAnimation: (anim: Partial<ObjectAnimationConfig>) => void;
  updateLayerAnimationByIndex: (index: number, anim: Partial<ObjectAnimationConfig>) => void;
  updateVideoTrim: (trimStart: number, trimEnd: number, muted?: boolean) => void;
  previewTimelineAt: (timeSec: number, pageDurationSec: number, isPlaying: boolean) => void;
  resetTimelinePreview: () => void;
}
