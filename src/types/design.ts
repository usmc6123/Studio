export const DEFAULT_CANVAS_WIDTH = 900;
export const DEFAULT_CANVAS_HEIGHT = 600;

export interface CanvasDimensions {
  width: number;
  height: number;
}

/**
 * Serialized design document persisted as JSON.
 * Structured cleanly so it maps 1:1 to a future REST/SQL backend resource.
 */
export interface DesignRecord {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  /** Fabric.js serialized canvas JSON object */
  canvasJson: Record<string, unknown>;
  /** Compressed PNG/JPEG data URL preview for the saved designs gallery */
  thumbnail: string;
  objectCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Storage repository interface.
 * The app uses LocalStorageDesignRepository by default so it runs standalone,
 * and can be swapped for an HTTP/API implementation without changing UI code.
 */
export interface DesignRepository {
  list(): Promise<DesignRecord[]>;
  getById(id: string): Promise<DesignRecord | null>;
  save(design: DesignRecord): Promise<DesignRecord>;
  delete(id: string): Promise<void>;
}

export type SelectedObjectKind = 'none' | 'text' | 'rect' | 'circle' | 'image' | 'multi' | 'other';

export interface SelectedObjectState {
  kind: SelectedObjectKind;
  count: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  angle: number;
  rx: number;
  // Text-specific properties
  fontFamily: string;
  fontSize: number;
  fontWeight: string | number;
  fontStyle: string;
  underline: boolean;
  textAlign: string;
  // Layer position helpers
  canBringForward: boolean;
  canSendBackward: boolean;
}

export interface LayerItem {
  id: string;
  index: number;
  type: string;
  label: string;
  isSelected: boolean;
}

export type ToastTone = 'default' | 'success' | 'error';

export interface ToastMessage {
  id: string;
  text: string;
  tone: ToastTone;
}

export interface CanvasController {
  addText: (preset: 'heading' | 'subheading' | 'body') => void;
  addRectangle: (rounded?: boolean) => void;
  addCircle: () => void;
  addImageFromFile: (file: File) => Promise<void>;
  setCanvasBackground: (color: string) => void;
  updateSelectedProperty: (prop: string, value: unknown) => void;
  bringForward: () => void;
  sendBackward: () => void;
  bringToFront: () => void;
  sendToBack: () => void;
  duplicateSelected: () => Promise<void>;
  deleteSelected: () => void;
  selectLayerByIndex: (index: number) => void;
  reorderLayer: (fromIndex: number, direction: 'up' | 'down') => void;
  deleteLayerByIndex: (index: number) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  serialize: () => {
    canvasJson: Record<string, unknown>;
    thumbnail: string;
    objectCount: number;
    backgroundColor: string;
  };
  loadDesign: (design: DesignRecord) => Promise<void>;
  resetCanvas: (backgroundColor?: string) => void;
  exportPng: (fileName: string) => void;
}
