import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActiveSelection,
  Canvas,
  Circle,
  FabricImage,
  FabricObject,
  Group,
  Line,
  Path,
  Polygon,
  Rect,
  Shadow,
  Textbox,
  Triangle,
  WebGLFilterBackend,
  setFilterBackend,
} from 'fabric';
import { ImagePlus, Maximize2, Minus, Plus } from 'lucide-react';
import { DEFAULT_ANIMATION } from '../data/presets';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type AiDesignLayoutResult,
  type AlignDirection,
  type CanvasController,
  type CanvasViewSettings,
  type DesignRecord,
  type DragPayload,
  type ExportOptions,
  type FillGradientConfig,
  type FrameShapeKind,
  type ImageFilterValues,
  type ImageMaskKind,
  type LayerItem,
  type ObjectAnimationConfig,
  type PatternKind,
  type SelectedObjectState,
  type ShadowConfig,
  type ShapeKind,
} from '../types/design';
import {
  ARROW_SVG_PATH,
  SPEECH_BUBBLE_SVG_PATH,
  applyFiltersToFabricImage,
  buildLayerList,
  captureCanvasDataUrl,
  captureCanvasSvg,
  configureStudioControls,
  copyDataUrlToClipboard,
  createArchPath,
  createImageClipPath,
  createObjectGradient,
  createPatternFill,
  createPolygonPoints,
  createStarPoints,
  createTextCurvePath,
  ensureObjectId,
  exportPagesToPdf,
  extractSelectionState,
  readAndOptimizeImageFile,
  triggerFileDownload,
  triggerTextDownload,
  type StudioFabricObject,
} from '../utils/canvasHelpers';
import { ContextMenu, type ContextMenuState } from './ContextMenu';

interface CanvasStageProps {
  canvasWidth: number;
  canvasHeight: number;
  viewSettings: CanvasViewSettings;
  selection: SelectedObjectState;
  onSelectionChange: (state: SelectedObjectState) => void;
  onLayersChange: (layers: LayerItem[]) => void;
  onBackgroundChange: (color: string) => void;
  onDimensionsChange: (width: number, height: number) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onDirty: () => void;
  onSaveShortcut: () => void;
  onRemoveBackgroundRequest: () => void;
  onAudioFileDrop: (file: File) => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

interface SmartGuide {
  axis: 'x' | 'y';
  pos: number; // logical canvas px
}

interface BaseTransform {
  left: number;
  top: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  angle: number;
}

const SHAPE_ACCENTS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E', '#8B5CF6'];
const MAX_HISTORY = 45;
const SNAP_THRESHOLD = 7;

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

export const CanvasStage = forwardRef<CanvasController, CanvasStageProps>(
  (
    {
      canvasWidth,
      canvasHeight,
      viewSettings,
      selection,
      onSelectionChange,
      onLayersChange,
      onBackgroundChange,
      onDimensionsChange,
      onHistoryChange,
      onDirty,
      onSaveShortcut,
      onRemoveBackgroundRequest,
      onAudioFileDrop,
      onNotify,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const artboardRef = useRef<HTMLDivElement | null>(null);
    const canvasElRef = useRef<HTMLCanvasElement | null>(null);
    const fabricRef = useRef<Canvas | null>(null);

    const logicalSizeRef = useRef({ width: canvasWidth, height: canvasHeight });
    const historyRef = useRef<string[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const isRestoringRef = useRef<boolean>(false);
    const placementStepRef = useRef<number>(0);
    const clipboardRef = useRef<FabricObject | null>(null);
    const viewSettingsRef = useRef<CanvasViewSettings>(viewSettings);
    const animBaseMapRef = useRef<Map<string, BaseTransform>>(new Map());
    const videoElementsRef = useRef<Set<HTMLVideoElement>>(new Set());
    const videoRafRef = useRef<number | null>(null);

    const [fitZoom, setFitZoom] = useState<number>(1);
    const [manualZoom, setManualZoom] = useState<number | null>(null);
    const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [isSpacePanning, setIsSpacePanning] = useState<boolean>(false);
    const [isDraggingPan, setIsDraggingPan] = useState<boolean>(false);
    const panDragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(
      null
    );

    const [isDroppingFile, setIsDroppingFile] = useState<boolean>(false);
    const [guides, setGuides] = useState<SmartGuide[]>([]);
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
    const [hasClipboard, setHasClipboard] = useState<boolean>(false);

    const effectiveZoom = manualZoom ?? fitZoom;
    const isPanningActive = viewSettings.panMode || isSpacePanning;

    useEffect(() => {
      logicalSizeRef.current = { width: canvasWidth, height: canvasHeight };
    }, [canvasWidth, canvasHeight]);

    useEffect(() => {
      viewSettingsRef.current = viewSettings;
    }, [viewSettings]);

    const callbacksRef = useRef({
      onSelectionChange,
      onLayersChange,
      onBackgroundChange,
      onDimensionsChange,
      onHistoryChange,
      onDirty,
      onSaveShortcut,
      onRemoveBackgroundRequest,
      onAudioFileDrop,
      onNotify,
    });

    useEffect(() => {
      callbacksRef.current = {
        onSelectionChange,
        onLayersChange,
        onBackgroundChange,
        onDimensionsChange,
        onHistoryChange,
        onDirty,
        onSaveShortcut,
        onRemoveBackgroundRequest,
        onAudioFileDrop,
        onNotify,
      };
    });

    const syncUiFromCanvas = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      callbacksRef.current.onSelectionChange(extractSelectionState(canvas));
      callbacksRef.current.onLayersChange(buildLayerList(canvas));
      const bg =
        typeof canvas.backgroundColor === 'string' && canvas.backgroundColor
          ? canvas.backgroundColor
          : '#FFFFFF';
      callbacksRef.current.onBackgroundChange(bg);
    }, []);

    const notifyHistoryState = useCallback(() => {
      const idx = historyIndexRef.current;
      const len = historyRef.current.length;
      callbacksRef.current.onHistoryChange(idx > 0, idx >= 0 && idx < len - 1);
    }, []);

    const recordSnapshot = useCallback(
      (markDirty = true) => {
        const canvas = fabricRef.current;
        if (!canvas || isRestoringRef.current) return;

        const snapshot = JSON.stringify(canvas.toJSON());
        const currentStack = historyRef.current;
        const currentIdx = historyIndexRef.current;

        if (currentIdx >= 0 && currentStack[currentIdx] === snapshot) {
          return;
        }

        const nextStack = currentStack.slice(0, currentIdx + 1);
        nextStack.push(snapshot);
        if (nextStack.length > MAX_HISTORY) {
          nextStack.shift();
        }

        historyRef.current = nextStack;
        historyIndexRef.current = nextStack.length - 1;
        notifyHistoryState();

        if (markDirty) {
          callbacksRef.current.onDirty();
        }
      },
      [notifyHistoryState]
    );

    const resetHistoryToCurrent = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const snapshot = JSON.stringify(canvas.toJSON());
      historyRef.current = [snapshot];
      historyIndexRef.current = 0;
      notifyHistoryState();
    }, [notifyHistoryState]);

    const applyZoomToCanvas = useCallback((zoomVal: number) => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const { width, height } = logicalSizeRef.current;
      const clamped = Math.max(0.2, Math.min(2.5, zoomVal));
      canvas.setDimensions({
        width: Math.round(width * clamped),
        height: Math.round(height * clamped),
      });
      canvas.setZoom(clamped);
      canvas.renderAll();
    }, []);

    // Video frame rendering loop when videos exist on the canvas
    const ensureVideoRenderLoop = useCallback(() => {
      if (videoRafRef.current !== null) return;
      const tick = () => {
        const canvas = fabricRef.current;
        if (!canvas || videoElementsRef.current.size === 0) {
          videoRafRef.current = null;
          return;
        }
        let anyPlaying = false;
        videoElementsRef.current.forEach((v) => {
          if (!v.paused && !v.ended) anyPlaying = true;
        });
        if (anyPlaying) {
          canvas.requestRenderAll();
        }
        videoRafRef.current = window.requestAnimationFrame(tick);
      };
      videoRafRef.current = window.requestAnimationFrame(tick);
    }, []);

    // Initialize Fabric.js Canvas once
    useEffect(() => {
      const el = canvasElRef.current;
      if (!el) return;

      configureStudioControls();

      // Enable Fabric WebGL filter backend with graceful fallback
      try {
        setFilterBackend(new WebGLFilterBackend());
      } catch {
        // Fallback to Canvas2dFilterBackend automatically
      }

      const canvas = new Canvas(el, {
        width: logicalSizeRef.current.width,
        height: logicalSizeRef.current.height,
        backgroundColor: '#FFFFFF',
        preserveObjectStacking: true,
        selectionColor: 'rgba(79, 70, 229, 0.09)',
        selectionBorderColor: '#4F46E5',
        selectionLineWidth: 1.5,
      });

      fabricRef.current = canvas;

      const handleSelection = () => syncUiFromCanvas();
      const handleMutation = () => {
        setGuides([]);
        if (isRestoringRef.current) return;
        syncUiFromCanvas();
        recordSnapshot(true);
      };

      // Smart Alignment Guides & Snapping during drag
      canvas.on('object:moving', (evt) => {
        if (!viewSettingsRef.current.snapEnabled || !evt.target) {
          setGuides([]);
          return;
        }

        const moving = evt.target;
        const { width: cw, height: ch } = logicalSizeRef.current;
        const movingBounds = moving.getBoundingRect();
        const zoom = canvas.getZoom() || 1;
        const mLeft = movingBounds.left / zoom;
        const mTop = movingBounds.top / zoom;
        const mW = movingBounds.width / zoom;
        const mH = movingBounds.height / zoom;
        const mCx = mLeft + mW / 2;
        const mCy = mTop + mH / 2;
        const mRight = mLeft + mW;
        const mBottom = mTop + mH;

        const targetXs: number[] = [0, cw / 2, cw];
        const targetYs: number[] = [0, ch / 2, ch];

        canvas.getObjects().forEach((other) => {
          if (other === moving || !other.visible) return;
          const b = other.getBoundingRect();
          const ol = b.left / zoom;
          const ot = b.top / zoom;
          const ow = b.width / zoom;
          const oh = b.height / zoom;
          targetXs.push(ol, ol + ow / 2, ol + ow);
          targetYs.push(ot, ot + oh / 2, ot + oh);
        });

        let snapDx = 0;
        let bestXDist = SNAP_THRESHOLD + 1;
        let guideX: number | null = null;

        for (const tx of targetXs) {
          for (const mx of [mLeft, mCx, mRight]) {
            const d = Math.abs(tx - mx);
            if (d < bestXDist) {
              bestXDist = d;
              snapDx = tx - mx;
              guideX = tx;
            }
          }
        }

        let snapDy = 0;
        let bestYDist = SNAP_THRESHOLD + 1;
        let guideY: number | null = null;

        for (const ty of targetYs) {
          for (const my of [mTop, mCy, mBottom]) {
            const d = Math.abs(ty - my);
            if (d < bestYDist) {
              bestYDist = d;
              snapDy = ty - my;
              guideY = ty;
            }
          }
        }

        const nextGuides: SmartGuide[] = [];
        if (guideX !== null && bestXDist <= SNAP_THRESHOLD) {
          moving.set('left', (moving.left ?? 0) + snapDx);
          nextGuides.push({ axis: 'x', pos: guideX });
        }
        if (guideY !== null && bestYDist <= SNAP_THRESHOLD) {
          moving.set('top', (moving.top ?? 0) + snapDy);
          nextGuides.push({ axis: 'y', pos: guideY });
        }

        setGuides(nextGuides);
      });

      canvas.on('mouse:up', () => setGuides([]));
      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', handleSelection);
      canvas.on('object:modified', handleMutation);
      canvas.on('text:changed', () => {
        if (!isRestoringRef.current) {
          callbacksRef.current.onLayersChange(buildLayerList(canvas));
          callbacksRef.current.onDirty();
        }
      });
      canvas.on('text:editing:exited', handleMutation);

      resetHistoryToCurrent();
      syncUiFromCanvas();

      let disposed = false;
      if (typeof document !== 'undefined' && 'fonts' in document) {
        void document.fonts.ready.then(() => {
          if (disposed || fabricRef.current !== canvas) return;
          canvas.getObjects().forEach((obj) => {
            if ('initDimensions' in obj && typeof obj.initDimensions === 'function') {
              (obj as Textbox).initDimensions();
            }
            obj.setCoords();
          });
          canvas.requestRenderAll();
        });
      }

      return () => {
        disposed = true;
        if (videoRafRef.current !== null) {
          window.cancelAnimationFrame(videoRafRef.current);
          videoRafRef.current = null;
        }
        videoElementsRef.current.forEach((v) => v.pause());
        videoElementsRef.current.clear();
        fabricRef.current = null;
        void canvas.dispose();
      };
    }, [recordSnapshot, resetHistoryToCurrent, syncUiFromCanvas]);

    // Observe workspace viewport to compute optimal fit zoom automatically
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const updateFit = () => {
        const rect = container.getBoundingClientRect();
        const padX = viewSettings.showRulers ? 104 : 72;
        const padY = viewSettings.showRulers ? 112 : 84;
        const availW = Math.max(220, rect.width - padX);
        const availH = Math.max(180, rect.height - padY);
        const scale = Math.min(availW / canvasWidth, availH / canvasHeight, 1);
        const rounded = Math.max(0.25, Math.floor(scale * 100) / 100);
        setFitZoom(rounded);
      };

      updateFit();
      const observer = new ResizeObserver(updateFit);
      observer.observe(container);
      return () => observer.disconnect();
    }, [canvasWidth, canvasHeight, viewSettings.showRulers]);

    // Keep Fabric zoom & dimensions in sync
    useEffect(() => {
      applyZoomToCanvas(effectiveZoom);
    }, [effectiveZoom, canvasWidth, canvasHeight, applyZoomToCanvas]);

    const getNextCenterOffset = () => {
      const step = placementStepRef.current % 6;
      placementStepRef.current += 1;
      return (step - 2) * 18;
    };

    const getPlacementPos = (pos?: { left: number; top: number }) => {
      if (pos) return pos;
      const offset = getNextCenterOffset();
      return {
        left: logicalSizeRef.current.width / 2 + offset,
        top: logicalSizeRef.current.height / 2 + offset,
      };
    };

    /**
     * Checks if a drop coordinate lands inside an existing Frame placeholder on the canvas.
     */
    const findFrameAtPoint = (x: number, y: number): StudioFabricObject | null => {
      const canvas = fabricRef.current;
      if (!canvas) return null;
      const zoom = canvas.getZoom() || 1;
      const objects = [...canvas.getObjects()].reverse();
      for (const obj of objects) {
        const s = obj as StudioFabricObject;
        if (!s.studioFrame) continue;
        const b = obj.getBoundingRect();
        const l = b.left / zoom;
        const t = b.top / zoom;
        const w = b.width / zoom;
        const h = b.height / zoom;
        if (x >= l && x <= l + w && y >= t && y <= t + h) {
          return s;
        }
      }
      return null;
    };

    const placeImageIntoFrameOrCanvas = useCallback(
      async (dataUrlOrSrc: string, pos?: { left: number; top: number }, notifyMsg?: string) => {
        const canvas = fabricRef.current;
        if (!canvas) return;

        const img = await FabricImage.fromURL(dataUrlOrSrc, { crossOrigin: 'anonymous' });
        const naturalW = img.width || 400;
        const naturalH = img.height || 300;
        const frameTarget = pos ? findFrameAtPoint(pos.left, pos.top) : null;

        if (frameTarget) {
          const zoom = canvas.getZoom() || 1;
          const b = frameTarget.getBoundingRect();
          const fw = b.width / zoom;
          const fh = b.height / zoom;
          const fCx = b.left / zoom + fw / 2;
          const fCy = b.top / zoom + fh / 2;
          const coverScale = Math.max(fw / naturalW, fh / naturalH);

          img.set({
            originX: 'center',
            originY: 'center',
            left: fCx,
            top: fCy,
            scaleX: coverScale,
            scaleY: coverScale,
          });

          const frameShape = frameTarget.studioFrame!;
          const maskMap: Record<FrameShapeKind, ImageMaskKind> = {
            circle: 'circle',
            rounded: 'rounded',
            arch: 'rounded',
            star: 'star',
            hex: 'hex',
          };

          const sImg = img as StudioFabricObject;
          sImg.studioId = ensureObjectId(img);
          sImg.studioMask = maskMap[frameShape];

          if (frameShape === 'arch') {
            const minS = Math.min(naturalW, naturalH);
            img.clipPath = new Path(createArchPath(minS * 0.85, minS), {
              originX: 'center',
              originY: 'center',
            });
          } else {
            img.clipPath = createImageClipPath(img, maskMap[frameShape], 18);
          }

          const stackIdx = canvas.getObjects().indexOf(frameTarget);
          canvas.remove(frameTarget);
          if (stackIdx >= 0) {
            canvas.insertAt(stackIdx, img);
          } else {
            canvas.add(img);
          }
          canvas.setActiveObject(img);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
          callbacksRef.current.onNotify('Photo fitted into frame', 'success');
          return;
        }

        const { width: cw, height: ch } = logicalSizeRef.current;
        const maxW = cw * 0.55;
        const maxH = ch * 0.58;
        const scale = Math.min(maxW / naturalW, maxH / naturalH, 1);
        const place = getPlacementPos(pos);

        img.set({
          originX: 'center',
          originY: 'center',
          left: place.left,
          top: place.top,
          scaleX: scale,
          scaleY: scale,
        });
        ensureObjectId(img);

        canvas.add(img);
        canvas.setActiveObject(img);
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
        if (notifyMsg) {
          callbacksRef.current.onNotify(notifyMsg, 'success');
        }
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    const addImageFromFile = useCallback(
      async (file: File, pos?: { left: number; top: number }) => {
        try {
          const dataUrl = await readAndOptimizeImageFile(file);
          await placeImageIntoFrameOrCanvas(dataUrl, pos, 'Image added to artboard');
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unable to add image to canvas.';
          callbacksRef.current.onNotify(message, 'error');
        }
      },
      [placeImageIntoFrameOrCanvas]
    );

    const addImageFromUrl = useCallback(
      async (url: string, pos?: { left: number; top: number }) => {
        try {
          await placeImageIntoFrameOrCanvas(url, pos, 'Added to artboard');
        } catch {
          callbacksRef.current.onNotify('Could not load image onto canvas.', 'error');
        }
      },
      [placeImageIntoFrameOrCanvas]
    );

    const addVideoFromFile = useCallback(
      async (file: File) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        try {
          const objectUrl = URL.createObjectURL(file);
          const video = document.createElement('video');
          video.src = objectUrl;
          video.crossOrigin = 'anonymous';
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.preload = 'auto';

          await new Promise<void>((resolve, reject) => {
            video.onloadeddata = () => resolve();
            video.onerror = () => reject(new Error('Unsupported video format.'));
          });

          video.width = video.videoWidth || 640;
          video.height = video.videoHeight || 360;
          video.currentTime = 0.05;

          const { width: cw, height: ch } = logicalSizeRef.current;
          const scale = Math.min((cw * 0.55) / video.width, (ch * 0.55) / video.height, 1);

          const fabricVideo = new FabricImage(video, {
            originX: 'center',
            originY: 'center',
            left: cw / 2,
            top: ch / 2,
            scaleX: scale,
            scaleY: scale,
            objectCaching: false,
          });

          const s = fabricVideo as StudioFabricObject;
          s.studioId = ensureObjectId(fabricVideo);
          s.studioVideoMeta = {
            isVideo: true,
            name: file.name,
            duration: Math.max(1, Number(video.duration) || 5),
            trimStart: 0,
            trimEnd: Math.max(1, Number(video.duration) || 5),
            muted: true,
          };

          videoElementsRef.current.add(video);
          ensureVideoRenderLoop();

          canvas.add(fabricVideo);
          canvas.setActiveObject(fabricVideo);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
          callbacksRef.current.onNotify(`Video "${file.name}" added to canvas`, 'success');
        } catch (err) {
          callbacksRef.current.onNotify(
            err instanceof Error ? err.message : 'Unable to load video clip.',
            'error'
          );
        }
      },
      [ensureVideoRenderLoop, recordSnapshot, syncUiFromCanvas]
    );

    const addText = useCallback(
      (
        preset: 'heading' | 'subheading' | 'body' | 'curved',
        options?: {
          text?: string;
          fontFamily?: string;
          left?: number;
          top?: number;
          fill?: string;
        }
      ) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const pos = getPlacementPos(
          options?.left !== undefined && options?.top !== undefined
            ? { left: options.left, top: options.top }
            : undefined
        );
        const bg =
          typeof canvas.backgroundColor === 'string'
            ? canvas.backgroundColor.toLowerCase()
            : '#ffffff';
        const isDarkBg = ['#0f172a', '#1e1b4b', '#132a24', '#000000', '#111827'].includes(bg);
        const textColor = options?.fill || (isDarkBg ? '#F8FAFC' : '#0F172A');

        const configs = {
          heading: {
            text: options?.text || 'Add a bold heading',
            fontSize: 48,
            fontWeight: '700',
            fontFamily: options?.fontFamily || 'Bricolage Grotesque',
            width: 440,
            curve: 0,
          },
          subheading: {
            text: options?.text || 'Supporting subheading line',
            fontSize: 28,
            fontWeight: '600',
            fontFamily: options?.fontFamily || 'Plus Jakarta Sans',
            width: 380,
            curve: 0,
          },
          body: {
            text:
              options?.text ||
              'Double-click to edit this paragraph and shape your layout message.',
            fontSize: 18,
            fontWeight: '400',
            fontFamily: options?.fontFamily || 'DM Sans',
            width: 360,
            curve: 0,
          },
          curved: {
            text: options?.text || 'CURVED STUDIO TYPOGRAPHY',
            fontSize: 34,
            fontWeight: '700',
            fontFamily: options?.fontFamily || 'Syne',
            width: 420,
            curve: 55,
          },
        }[preset];

        const textbox = new Textbox(configs.text, {
          originX: 'center',
          originY: 'center',
          left: pos.left,
          top: pos.top,
          width: configs.width,
          fontSize: configs.fontSize,
          fontWeight: configs.fontWeight,
          fontFamily: configs.fontFamily,
          fill: textColor,
          lineHeight: 1.25,
          textAlign: configs.curve ? 'center' : 'left',
          ...(configs.curve
            ? {
                path: createTextCurvePath(configs.width, configs.curve),
                pathAlign: 'center',
              }
            : {}),
        });

        const s = textbox as StudioFabricObject;
        s.studioId = ensureObjectId(textbox);
        if (configs.curve) s.studioCurve = configs.curve;

        canvas.add(textbox);
        canvas.setActiveObject(textbox);
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    const addShape = useCallback(
      (kind: ShapeKind, pos?: { left: number; top: number }) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const p = getPlacementPos(pos);
        const accent = SHAPE_ACCENTS[placementStepRef.current % SHAPE_ACCENTS.length];
        let obj: FabricObject;

        switch (kind) {
          case 'rect':
            obj = new Rect({
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              width: 200,
              height: 140,
              fill: accent,
            });
            break;
          case 'rounded-rect':
            obj = new Rect({
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              width: 240,
              height: 160,
              fill: accent,
              rx: 20,
              ry: 20,
            });
            break;
          case 'circle':
            obj = new Circle({
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              radius: 75,
              fill: accent,
            });
            break;
          case 'line':
            obj = new Line([-120, 0, 120, 0], {
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              stroke: accent,
              strokeWidth: 5,
              strokeLineCap: 'round',
            });
            break;
          case 'arrow':
            obj = new Path(ARROW_SVG_PATH, {
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              fill: accent,
            });
            break;
          case 'triangle':
            obj = new Triangle({
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              width: 170,
              height: 150,
              fill: accent,
            });
            break;
          case 'polygon':
            obj = new Polygon(createPolygonPoints(6, 82), {
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              fill: accent,
            });
            break;
          case 'star':
            obj = new Polygon(createStarPoints(5, 86, 38), {
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              fill: accent,
            });
            break;
          case 'speech-bubble':
            obj = new Path(SPEECH_BUBBLE_SVG_PATH, {
              originX: 'center',
              originY: 'center',
              left: p.left,
              top: p.top,
              fill: accent,
            });
            break;
        }

        ensureObjectId(obj);
        canvas.add(obj);
        canvas.setActiveObject(obj);
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    const addFrame = useCallback(
      (shape: FrameShapeKind, pos?: { left: number; top: number }) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const p = getPlacementPos(pos);

        // Distinctive sky/cloud landscape placeholder fill so users instantly recognize a drop Frame
        const patternFill = createPatternFill('grid', '#94A3B8', '#E2E8F0');
        let frameObj: FabricObject;

        if (shape === 'circle') {
          frameObj = new Circle({
            originX: 'center',
            originY: 'center',
            left: p.left,
            top: p.top,
            radius: 115,
            fill: patternFill,
            stroke: '#6366F1',
            strokeWidth: 2,
            strokeDashArray: [8, 6],
          });
        } else if (shape === 'rounded') {
          frameObj = new Rect({
            originX: 'center',
            originY: 'center',
            left: p.left,
            top: p.top,
            width: 260,
            height: 200,
            rx: 28,
            ry: 28,
            fill: patternFill,
            stroke: '#6366F1',
            strokeWidth: 2,
            strokeDashArray: [8, 6],
          });
        } else if (shape === 'arch') {
          frameObj = new Path(createArchPath(220, 270), {
            originX: 'center',
            originY: 'center',
            left: p.left,
            top: p.top,
            fill: patternFill,
            stroke: '#6366F1',
            strokeWidth: 2,
            strokeDashArray: [8, 6],
          });
        } else if (shape === 'star') {
          frameObj = new Polygon(createStarPoints(5, 125, 56), {
            originX: 'center',
            originY: 'center',
            left: p.left,
            top: p.top,
            fill: patternFill,
            stroke: '#6366F1',
            strokeWidth: 2,
            strokeDashArray: [8, 6],
          });
        } else {
          frameObj = new Polygon(createPolygonPoints(6, 118), {
            originX: 'center',
            originY: 'center',
            left: p.left,
            top: p.top,
            fill: patternFill,
            stroke: '#6366F1',
            strokeWidth: 2,
            strokeDashArray: [8, 6],
          });
        }

        const s = frameObj as StudioFabricObject;
        s.studioId = ensureObjectId(frameObj);
        s.studioFrame = shape;

        canvas.add(frameObj);
        canvas.setActiveObject(frameObj);
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
        callbacksRef.current.onNotify('Frame added — drop any photo onto it to fill', 'default');
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    const restoreSnapshot = useCallback(
      async (jsonStr: string) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        isRestoringRef.current = true;
        try {
          const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
          await canvas.loadFromJSON(parsed);
          applyZoomToCanvas(effectiveZoom);
          canvas.discardActiveObject();
          canvas.renderAll();
          syncUiFromCanvas();
        } finally {
          isRestoringRef.current = false;
        }
      },
      [applyZoomToCanvas, effectiveZoom, syncUiFromCanvas]
    );

    const undo = useCallback(async () => {
      if (historyIndexRef.current <= 0) return;
      historyIndexRef.current -= 1;
      await restoreSnapshot(historyRef.current[historyIndexRef.current]);
      notifyHistoryState();
      callbacksRef.current.onDirty();
    }, [notifyHistoryState, restoreSnapshot]);

    const redo = useCallback(async () => {
      if (historyIndexRef.current >= historyRef.current.length - 1) return;
      historyIndexRef.current += 1;
      await restoreSnapshot(historyRef.current[historyIndexRef.current]);
      notifyHistoryState();
      callbacksRef.current.onDirty();
    }, [notifyHistoryState, restoreSnapshot]);

    const deleteSelected = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;

      canvas.discardActiveObject();
      activeObjects.forEach((obj) => {
        const s = obj as StudioFabricObject;
        if (s.studioVideoMeta?.isVideo && obj instanceof FabricImage) {
          const el = obj.getElement();
          if (el instanceof HTMLVideoElement) {
            el.pause();
            videoElementsRef.current.delete(el);
          }
        }
        canvas.remove(obj);
      });
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const copySelected = useCallback(async () => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (!active) return;
      clipboardRef.current = await active.clone();
      setHasClipboard(true);
      callbacksRef.current.onNotify('Copied to clipboard');
    }, []);

    const pasteClipboard = useCallback(async () => {
      const canvas = fabricRef.current;
      if (!canvas || !clipboardRef.current) return;
      const cloned = await clipboardRef.current.clone();
      canvas.discardActiveObject();

      cloned.set({
        left: (cloned.left ?? 100) + 26,
        top: (cloned.top ?? 100) + 26,
      });

      if (cloned instanceof ActiveSelection) {
        cloned.canvas = canvas;
        cloned.forEachObject((obj) => {
          (obj as StudioFabricObject).studioId = undefined;
          ensureObjectId(obj);
          canvas.add(obj);
        });
        cloned.setCoords();
      } else {
        (cloned as StudioFabricObject).studioId = undefined;
        ensureObjectId(cloned);
        canvas.add(cloned);
      }

      clipboardRef.current.set({
        left: (clipboardRef.current.left ?? 100) + 26,
        top: (clipboardRef.current.top ?? 100) + 26,
      });

      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const duplicateSelected = useCallback(async () => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (!active) return;

      const cloned = await active.clone();
      canvas.discardActiveObject();

      cloned.set({
        left: (cloned.left ?? 0) + 24,
        top: (cloned.top ?? 0) + 24,
      });

      if (cloned instanceof ActiveSelection) {
        cloned.canvas = canvas;
        cloned.forEachObject((obj) => {
          (obj as StudioFabricObject).studioId = undefined;
          ensureObjectId(obj);
          canvas.add(obj);
        });
        cloned.setCoords();
      } else {
        (cloned as StudioFabricObject).studioId = undefined;
        ensureObjectId(cloned);
        canvas.add(cloned);
      }

      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const groupSelected = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (!(active instanceof ActiveSelection)) return;
      const items = active.removeAll();
      canvas.discardActiveObject();
      items.forEach((item) => canvas.remove(item));
      const group = new Group(items);
      ensureObjectId(group);
      canvas.add(group);
      canvas.setActiveObject(group);
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const ungroupSelected = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const active = canvas.getActiveObject();
      if (!(active instanceof Group)) return;
      const items = active.removeAll();
      canvas.remove(active);
      items.forEach((item) => {
        ensureObjectId(item);
        canvas.add(item);
      });
      const sel = new ActiveSelection(items, { canvas });
      canvas.setActiveObject(sel);
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const toggleLockSelected = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      const shouldLock = !activeObjects.every(
        (o) => Boolean(o.lockMovementX && o.lockMovementY)
      );
      activeObjects.forEach((obj) => {
        obj.set({
          lockMovementX: shouldLock,
          lockMovementY: shouldLock,
          lockRotation: shouldLock,
          lockScalingX: shouldLock,
          lockScalingY: shouldLock,
          hasControls: !shouldLock,
        });
      });
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const bringForward = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      [...activeObjects].reverse().forEach((obj) => canvas.bringObjectForward(obj));
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const sendBackward = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      activeObjects.forEach((obj) => canvas.sendObjectBackwards(obj));
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const bringToFront = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      activeObjects.forEach((obj) => canvas.bringObjectToFront(obj));
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const sendToBack = useCallback(() => {
      const canvas = fabricRef.current;
      if (!canvas) return;
      const activeObjects = canvas.getActiveObjects();
      if (activeObjects.length === 0) return;
      [...activeObjects].reverse().forEach((obj) => canvas.sendObjectToBack(obj));
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    const flipSelected = useCallback(
      (axis: 'x' | 'y') => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length === 0) return;
        activeObjects.forEach((obj) => {
          if (axis === 'x') obj.set('flipX', !obj.flipX);
          else obj.set('flipY', !obj.flipY);
        });
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    const alignSelected = useCallback(
      (direction: AlignDirection) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        const activeObjects = canvas.getActiveObjects();
        if (activeObjects.length === 0) return;

        const zoom = canvas.getZoom() || 1;
        const { width: cw, height: ch } = logicalSizeRef.current;

        const getLogicalBox = (o: FabricObject) => {
          const b = o.getBoundingRect();
          return {
            left: b.left / zoom,
            top: b.top / zoom,
            width: b.width / zoom,
            height: b.height / zoom,
          };
        };

        if (
          (direction === 'distribute-h' || direction === 'distribute-v') &&
          activeObjects.length >= 3
        ) {
          const entries = activeObjects.map((o) => ({ obj: o, box: getLogicalBox(o) }));
          if (direction === 'distribute-h') {
            entries.sort((a, b) => a.box.left - b.box.left);
            const first = entries[0].box.left;
            const lastRight = entries[entries.length - 1].box.left + entries[entries.length - 1].box.width;
            const totalW = entries.reduce((sum, e) => sum + e.box.width, 0);
            const gap = (lastRight - first - totalW) / (entries.length - 1);
            let cursor = first;
            entries.forEach((e) => {
              const delta = cursor - e.box.left;
              e.obj.set('left', (e.obj.left ?? 0) + delta);
              e.obj.setCoords();
              cursor += e.box.width + gap;
            });
          } else {
            entries.sort((a, b) => a.box.top - b.box.top);
            const first = entries[0].box.top;
            const lastBottom = entries[entries.length - 1].box.top + entries[entries.length - 1].box.height;
            const totalH = entries.reduce((sum, e) => sum + e.box.height, 0);
            const gap = (lastBottom - first - totalH) / (entries.length - 1);
            let cursor = first;
            entries.forEach((e) => {
              const delta = cursor - e.box.top;
              e.obj.set('top', (e.obj.top ?? 0) + delta);
              e.obj.setCoords();
              cursor += e.box.height + gap;
            });
          }
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
          return;
        }

        // Single object aligns to artboard; multiple align to shared selection bounds
        const boxes = activeObjects.map(getLogicalBox);
        const refLeft = activeObjects.length === 1 ? 0 : Math.min(...boxes.map((b) => b.left));
        const refTop = activeObjects.length === 1 ? 0 : Math.min(...boxes.map((b) => b.top));
        const refRight =
          activeObjects.length === 1
            ? cw
            : Math.max(...boxes.map((b) => b.left + b.width));
        const refBottom =
          activeObjects.length === 1
            ? ch
            : Math.max(...boxes.map((b) => b.top + b.height));
        const refCx = (refLeft + refRight) / 2;
        const refCy = (refTop + refBottom) / 2;

        activeObjects.forEach((obj, i) => {
          const b = boxes[i];
          if (direction === 'left') obj.set('left', (obj.left ?? 0) + (refLeft - b.left));
          if (direction === 'center-h')
            obj.set('left', (obj.left ?? 0) + (refCx - (b.left + b.width / 2)));
          if (direction === 'right')
            obj.set('left', (obj.left ?? 0) + (refRight - (b.left + b.width)));
          if (direction === 'top') obj.set('top', (obj.top ?? 0) + (refTop - b.top));
          if (direction === 'center-v')
            obj.set('top', (obj.top ?? 0) + (refCy - (b.top + b.height / 2)));
          if (direction === 'bottom')
            obj.set('top', (obj.top ?? 0) + (refBottom - (b.top + b.height)));
          obj.setCoords();
        });

        canvas.getActiveObject()?.setCoords();
        canvas.requestRenderAll();
        syncUiFromCanvas();
        recordSnapshot(true);
      },
      [recordSnapshot, syncUiFromCanvas]
    );

    // Global keyboard shortcuts (including Space-to-pan, Group/Ungroup, Copy/Paste, Layer order)
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
        ) {
          return;
        }

        const canvas = fabricRef.current;
        if (!canvas) return;

        const active = canvas.getActiveObject();
        const isEditingText =
          active && 'isEditing' in active && Boolean((active as Textbox).isEditing);

        const mod = e.metaKey || e.ctrlKey;

        if (mod && e.key.toLowerCase() === 's') {
          e.preventDefault();
          callbacksRef.current.onSaveShortcut();
          return;
        }

        if (isEditingText) return;

        if (e.code === 'Space' && !e.repeat) {
          e.preventDefault();
          setIsSpacePanning(true);
          return;
        }

        if (mod && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) void redo();
          else void undo();
          return;
        }

        if (mod && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          void redo();
          return;
        }

        if (mod && e.key.toLowerCase() === 'c') {
          if (canvas.getActiveObject()) {
            e.preventDefault();
            void copySelected();
          }
          return;
        }

        if (mod && e.key.toLowerCase() === 'v') {
          if (clipboardRef.current) {
            e.preventDefault();
            void pasteClipboard();
          }
          return;
        }

        if (mod && e.key.toLowerCase() === 'd') {
          e.preventDefault();
          void duplicateSelected();
          return;
        }

        if (mod && e.key.toLowerCase() === 'g') {
          e.preventDefault();
          if (e.shiftKey) ungroupSelected();
          else groupSelected();
          return;
        }

        if (mod && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          const unlocked = canvas
            .getObjects()
            .filter((o) => !(o.lockMovementX && o.lockMovementY));
          if (unlocked.length > 0) {
            const sel = new ActiveSelection(unlocked, { canvas });
            canvas.setActiveObject(sel);
            canvas.requestRenderAll();
            syncUiFromCanvas();
          }
          return;
        }

        if (mod && e.key === ']') {
          e.preventDefault();
          bringForward();
          return;
        }

        if (mod && e.key === '[') {
          e.preventDefault();
          sendBackward();
          return;
        }

        if (e.key === 'Delete' || e.key === 'Backspace') {
          if (canvas.getActiveObjects().length > 0) {
            e.preventDefault();
            deleteSelected();
          }
          return;
        }

        if (
          active &&
          !active.lockMovementX &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowUp') active.set('top', (active.top ?? 0) - step);
          if (e.key === 'ArrowDown') active.set('top', (active.top ?? 0) + step);
          if (e.key === 'ArrowLeft') active.set('left', (active.left ?? 0) - step);
          if (e.key === 'ArrowRight') active.set('left', (active.left ?? 0) + step);
          active.setCoords();
          canvas.requestRenderAll();
          recordSnapshot(true);
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') {
          setIsSpacePanning(false);
          setIsDraggingPan(false);
          panDragStartRef.current = null;
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
      };
    }, [
      bringForward,
      copySelected,
      deleteSelected,
      duplicateSelected,
      groupSelected,
      pasteClipboard,
      recordSnapshot,
      redo,
      sendBackward,
      syncUiFromCanvas,
      undo,
      ungroupSelected,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        addText,
        addRectangle: (rounded = false, pos) =>
          addShape(rounded ? 'rounded-rect' : 'rect', pos),
        addCircle: (pos) => addShape('circle', pos),
        addShape,
        addFrame,
        addImageFromFile,
        addImageFromUrl,
        addVideoFromFile,

        applyAiLayout(layout: AiDesignLayoutResult) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            canvas.clear();
            canvas.backgroundColor = layout.backgroundColor || '#FFFFFF';
            const { width: cw, height: ch } = logicalSizeRef.current;

            for (const el of layout.elements || []) {
              const left = Math.max(0, Math.min(cw, Number(el.left) || cw / 2));
              const top = Math.max(0, Math.min(ch, Number(el.top) || ch / 2));
              let obj: FabricObject;

              if (el.kind === 'circle') {
                obj = new Circle({
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  radius: Math.max(12, Number(el.radius) || 60),
                  fill: el.fill || '#4F46E5',
                  stroke: el.stroke,
                  strokeWidth: el.strokeWidth ?? 0,
                  opacity: el.opacity ?? 1,
                  angle: el.angle ?? 0,
                });
              } else if (el.kind === 'triangle') {
                obj = new Triangle({
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  width: Number(el.width) || 140,
                  height: Number(el.height) || 120,
                  fill: el.fill || '#4F46E5',
                  opacity: el.opacity ?? 1,
                  angle: el.angle ?? 0,
                });
              } else if (el.kind === 'star') {
                const r = Number(el.radius) || 65;
                obj = new Polygon(createStarPoints(5, r, r * 0.44), {
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  fill: el.fill || '#F59E0B',
                  opacity: el.opacity ?? 1,
                  angle: el.angle ?? 0,
                });
              } else if (el.kind === 'line') {
                const w = Number(el.width) || 180;
                obj = new Line([-w / 2, 0, w / 2, 0], {
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  stroke: el.fill || '#4F46E5',
                  strokeWidth: Math.max(2, Number(el.strokeWidth) || 4),
                  opacity: el.opacity ?? 1,
                  angle: el.angle ?? 0,
                });
              } else if (el.kind === 'text') {
                obj = new Textbox(el.text || 'Headline', {
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  width: Math.max(140, Math.min(cw - 48, Number(el.width) || 420)),
                  fontFamily: el.fontFamily || 'Bricolage Grotesque',
                  fontSize: Math.max(14, Math.min(130, Number(el.fontSize) || 36)),
                  fontWeight: el.fontWeight || '700',
                  textAlign: (el.textAlign as 'left' | 'center' | 'right') || 'left',
                  fill: el.fill || '#0F172A',
                  opacity: el.opacity ?? 1,
                  lineHeight: 1.18,
                });
              } else {
                obj = new Rect({
                  originX: 'center',
                  originY: 'center',
                  left,
                  top,
                  width: Number(el.width) || 220,
                  height: Number(el.height) || 140,
                  fill: el.fill || '#4F46E5',
                  stroke: el.stroke,
                  strokeWidth: el.strokeWidth ?? 0,
                  rx: el.rx ?? 12,
                  ry: el.rx ?? 12,
                  opacity: el.opacity ?? 1,
                  angle: el.angle ?? 0,
                });
              }

              ensureObjectId(obj);
              canvas.add(obj);
            }

            applyZoomToCanvas(effectiveZoom);
            canvas.renderAll();
          } finally {
            isRestoringRef.current = false;
          }
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        setCanvasBackground(color: string) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          canvas.backgroundColor = color;
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        updateSelectedProperty(prop: string, value: unknown) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;

          activeObjects.forEach((obj) => {
            obj.set(prop as keyof FabricObject, value as never);
            obj.setCoords();
          });

          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        applyFillGradient(config: FillGradientConfig) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            obj.set('fill', createObjectGradient(obj, config));
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        applyPatternFill(pattern: PatternKind, fgColor?: string, bgColor?: string) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          const pat = createPatternFill(pattern, fgColor, bgColor);
          activeObjects.forEach((obj) => {
            obj.set('fill', pat);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        updateShadow(shadow: ShadowConfig) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            if (!shadow.enabled) {
              obj.set('shadow', null);
            } else {
              obj.set(
                'shadow',
                new Shadow({
                  color: shadow.color,
                  blur: shadow.blur,
                  offsetX: shadow.offsetX,
                  offsetY: shadow.offsetY,
                })
              );
            }
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        setBlendMode(mode: GlobalCompositeOperation) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            obj.set('globalCompositeOperation', mode);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        setTextCurve(curveAmount: number) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!active) return;
          const rawType = (active.type || '').toLowerCase();
          if (!['textbox', 'i-text', 'text'].includes(rawType)) return;
          const tb = active as Textbox;
          const s = active as StudioFabricObject;
          s.studioCurve = curveAmount;
          const curvePath = createTextCurvePath(tb.width || 320, curveAmount);
          tb.set({
            path: curvePath,
            pathAlign: 'center',
          });
          tb.initDimensions();
          tb.setCoords();
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        applyImageFilters(filterValues: ImageFilterValues) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return;
          applyFiltersToFabricImage(active, filterValues);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        cropSelectedImage(preset) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return;

          const el = active.getElement() as HTMLImageElement;
          const natW = el?.naturalWidth || el?.width || active.width || 400;
          const natH = el?.naturalHeight || el?.height || active.height || 300;

          if (preset === 'reset') {
            active.set({
              cropX: 0,
              cropY: 0,
              width: natW,
              height: natH,
            });
          } else if (preset === 'zoom-in') {
            const curW = active.width || natW;
            const curH = active.height || natH;
            const nextW = Math.max(80, curW * 0.84);
            const nextH = Math.max(80, curH * 0.84);
            active.set({
              cropX: (active.cropX || 0) + (curW - nextW) / 2,
              cropY: (active.cropY || 0) + (curH - nextH) / 2,
              width: nextW,
              height: nextH,
            });
          } else {
            const ratioMap: Record<'1:1' | '16:9' | '4:3' | '3:4', number> = {
              '1:1': 1,
              '16:9': 16 / 9,
              '4:3': 4 / 3,
              '3:4': 3 / 4,
            };
            const targetRatio = ratioMap[preset];
            const natRatio = natW / natH;
            let cropW = natW;
            let cropH = natH;
            if (natRatio > targetRatio) {
              cropW = Math.round(natH * targetRatio);
            } else {
              cropH = Math.round(natW / targetRatio);
            }
            active.set({
              cropX: Math.round((natW - cropW) / 2),
              cropY: Math.round((natH - cropH) / 2),
              width: cropW,
              height: cropH,
            });
          }

          // Re-sync mask clipPath if active
          const s = active as StudioFabricObject;
          if (s.studioMask && s.studioMask !== 'none') {
            active.clipPath = createImageClipPath(
              active,
              s.studioMask,
              s.studioCornerRadius ?? 0
            );
          }

          active.setCoords();
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        applyImageMask(mask: ImageMaskKind) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return;
          const s = active as StudioFabricObject;
          s.studioMask = mask;
          active.clipPath = createImageClipPath(active, mask, s.studioCornerRadius ?? 0);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        setImageCornerRadius(radius: number) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return;
          const s = active as StudioFabricObject;
          s.studioCornerRadius = radius;
          active.clipPath = createImageClipPath(active, s.studioMask || 'none', radius);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        getSelectedImageDataUrl() {
          const canvas = fabricRef.current;
          if (!canvas) return null;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return null;
          const el = active.getElement() as HTMLImageElement | HTMLCanvasElement;
          const w = (el as HTMLImageElement).naturalWidth || el.width || active.width || 400;
          const h = (el as HTMLImageElement).naturalHeight || el.height || active.height || 300;
          const maxSide = 1024;
          const ratio = Math.min(maxSide / w, maxSide / h, 1);
          const off = document.createElement('canvas');
          off.width = Math.round(w * ratio);
          off.height = Math.round(h * ratio);
          const ctx = off.getContext('2d');
          if (!ctx) return null;
          ctx.drawImage(el, 0, 0, off.width, off.height);
          return off.toDataURL('image/png');
        },

        async replaceSelectedImageSource(dataUrl: string) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage)) return;
          const prevW = active.getScaledWidth();
          const prevH = active.getScaledHeight();
          await active.setSrc(dataUrl, { crossOrigin: 'anonymous' });
          if (active.width && active.height) {
            active.set({
              scaleX: prevW / active.width,
              scaleY: prevH / active.height,
            });
          }
          active.setCoords();
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        bringForward,
        sendBackward,
        bringToFront,
        sendToBack,
        groupSelected,
        ungroupSelected,
        toggleLockSelected,
        alignSelected,
        flipSelected,
        copySelected,
        pasteClipboard,
        duplicateSelected,
        deleteSelected,

        selectLayerByIndex(index: number) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const obj = canvas.getObjects()[index];
          if (!obj) return;
          canvas.setActiveObject(obj);
          canvas.requestRenderAll();
          syncUiFromCanvas();
        },

        reorderLayer(fromIndex: number, direction: 'up' | 'down') {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const obj = canvas.getObjects()[fromIndex];
          if (!obj) return;
          if (direction === 'up') canvas.bringObjectForward(obj);
          else canvas.sendObjectBackwards(obj);
          canvas.setActiveObject(obj);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        toggleLayerLockByIndex(index: number) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const obj = canvas.getObjects()[index];
          if (!obj) return;
          const shouldLock = !(obj.lockMovementX && obj.lockMovementY);
          obj.set({
            lockMovementX: shouldLock,
            lockMovementY: shouldLock,
            lockRotation: shouldLock,
            lockScalingX: shouldLock,
            lockScalingY: shouldLock,
            hasControls: !shouldLock,
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        deleteLayerByIndex(index: number) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const obj = canvas.getObjects()[index];
          if (!obj) return;
          canvas.discardActiveObject();
          canvas.remove(obj);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        undo,
        redo,

        resizeCanvas(nextW: number, nextH: number, magicReflow: boolean) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const prevW = logicalSizeRef.current.width;
          const prevH = logicalSizeRef.current.height;
          const safeW = Math.max(200, Math.min(3000, Math.round(nextW)));
          const safeH = Math.max(200, Math.min(3000, Math.round(nextH)));

          if (magicReflow && prevW > 0 && prevH > 0) {
            const sx = safeW / prevW;
            const sy = safeH / prevH;
            const uniform = Math.min(sx, sy);

            canvas.getObjects().forEach((obj) => {
              const rawType = (obj.type || '').toLowerCase();
              obj.set({
                left: (obj.left ?? 0) * sx,
                top: (obj.top ?? 0) * sy,
              });

              if (rawType === 'textbox') {
                const tb = obj as Textbox;
                const nextFontSize = Math.max(
                  12,
                  Math.round((tb.fontSize || 24) * Math.sqrt(sx * sy))
                );
                const nextBoxW = Math.max(
                  120,
                  Math.min(safeW - 48, (tb.width || 300) * sx)
                );
                tb.set({
                  fontSize: nextFontSize,
                  width: nextBoxW,
                });
                tb.initDimensions();
              } else {
                obj.set({
                  scaleX: (obj.scaleX ?? 1) * uniform,
                  scaleY: (obj.scaleY ?? 1) * uniform,
                });
              }
              obj.setCoords();
            });
          }

          logicalSizeRef.current = { width: safeW, height: safeH };
          callbacksRef.current.onDimensionsChange(safeW, safeH);
          setManualZoom(null);
          applyZoomToCanvas(effectiveZoom);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        serialize() {
          const canvas = fabricRef.current;
          const { width, height } = logicalSizeRef.current;
          if (!canvas) {
            return {
              canvasJson: { version: '7.4.0', objects: [], background: '#FFFFFF' },
              thumbnail: '',
              objectCount: 0,
              backgroundColor: '#FFFFFF',
              width,
              height,
            };
          }

          const canvasJson = canvas.toJSON() as Record<string, unknown>;
          const thumbnail = captureCanvasDataUrl(canvas, {
            format: 'jpeg',
            quality: 0.8,
            multiplier: Math.min(0.4, 360 / Math.max(width, height)),
            logicalWidth: width,
            logicalHeight: height,
          });
          const bg =
            typeof canvas.backgroundColor === 'string' && canvas.backgroundColor
              ? canvas.backgroundColor
              : '#FFFFFF';

          return {
            canvasJson,
            thumbnail,
            objectCount: canvas.getObjects().length,
            backgroundColor: bg,
            width,
            height,
          };
        },

        async loadDesign(design: DesignRecord) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            const w = design.width || DEFAULT_CANVAS_WIDTH;
            const h = design.height || DEFAULT_CANVAS_HEIGHT;
            logicalSizeRef.current = { width: w, height: h };
            callbacksRef.current.onDimensionsChange(w, h);
            canvas.discardActiveObject();
            await canvas.loadFromJSON(design.canvasJson);
            if (!canvas.backgroundColor && design.backgroundColor) {
              canvas.backgroundColor = design.backgroundColor;
            }
            canvas.getObjects().forEach((o) => ensureObjectId(o));
            applyZoomToCanvas(effectiveZoom);
            canvas.renderAll();
            syncUiFromCanvas();
            resetHistoryToCurrent();
          } finally {
            isRestoringRef.current = false;
          }
        },

        async loadCanvasState(state) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            logicalSizeRef.current = { width: state.width, height: state.height };
            callbacksRef.current.onDimensionsChange(state.width, state.height);
            canvas.discardActiveObject();
            await canvas.loadFromJSON(state.canvasJson);
            if (!canvas.backgroundColor && state.backgroundColor) {
              canvas.backgroundColor = state.backgroundColor;
            }
            canvas.getObjects().forEach((o) => ensureObjectId(o));
            applyZoomToCanvas(effectiveZoom);
            canvas.renderAll();
            syncUiFromCanvas();
            resetHistoryToCurrent();
          } finally {
            isRestoringRef.current = false;
          }
        },

        resetCanvas(
          backgroundColor = '#FFFFFF',
          width = DEFAULT_CANVAS_WIDTH,
          height = DEFAULT_CANVAS_HEIGHT
        ) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            logicalSizeRef.current = { width, height };
            callbacksRef.current.onDimensionsChange(width, height);
            canvas.clear();
            canvas.backgroundColor = backgroundColor;
            setManualZoom(null);
            setPanOffset({ x: 0, y: 0 });
            applyZoomToCanvas(effectiveZoom);
            canvas.renderAll();
            syncUiFromCanvas();
            resetHistoryToCurrent();
          } finally {
            isRestoringRef.current = false;
          }
        },

        exportPng(fileName: string) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const { width, height } = logicalSizeRef.current;
          const dataUrl = captureCanvasDataUrl(canvas, {
            format: 'png',
            multiplier: 2,
            logicalWidth: width,
            logicalHeight: height,
          });
          triggerFileDownload(dataUrl, fileName, 'png');
        },

        async exportWithOptions(fileName: string, options: ExportOptions) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const { width, height } = logicalSizeRef.current;
          const onlySelection = options.scope === 'selection';

          if (onlySelection && !canvas.getActiveObject()) {
            throw new Error('Select an object on the artboard first to export selection only.');
          }

          if (options.format === 'svg') {
            const svg = captureCanvasSvg(canvas, {
              logicalWidth: width,
              logicalHeight: height,
              transparentBackground: options.transparentBackground,
            });
            triggerTextDownload(svg, fileName, 'image/svg+xml;charset=utf-8', 'svg');
            return;
          }

          if (options.format === 'pdf') {
            const snap = canvas.toJSON() as Record<string, unknown>;
            await exportPagesToPdf(
              [
                {
                  id: 'current',
                  name: fileName,
                  width,
                  height,
                  backgroundColor:
                    typeof canvas.backgroundColor === 'string'
                      ? canvas.backgroundColor
                      : '#FFFFFF',
                  canvasJson: snap,
                  thumbnail: '',
                  objectCount: canvas.getObjects().length,
                  durationSec: 4,
                  transition: 'none',
                },
              ],
              fileName,
              options.scale
            );
            return;
          }

          const dataUrl = captureCanvasDataUrl(canvas, {
            format: options.format,
            multiplier: options.scale,
            quality: options.quality,
            logicalWidth: width,
            logicalHeight: height,
            transparentBackground: options.transparentBackground,
            onlySelection,
          });
          triggerFileDownload(dataUrl, fileName, options.format);
        },

        async copyCanvasToClipboard(transparent = false) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const { width, height } = logicalSizeRef.current;
          const dataUrl = captureCanvasDataUrl(canvas, {
            format: 'png',
            multiplier: 2,
            logicalWidth: width,
            logicalHeight: height,
            transparentBackground: transparent,
          });
          await copyDataUrlToClipboard(dataUrl);
        },

        getCanvasElement() {
          return fabricRef.current?.getElement() ?? null;
        },

        updateSelectedAnimation(anim: Partial<ObjectAnimationConfig>) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            const s = obj as StudioFabricObject;
            s.studioAnim = {
              ...DEFAULT_ANIMATION,
              ...(s.studioAnim || {}),
              ...anim,
            };
          });
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        updateLayerAnimationByIndex(index: number, anim: Partial<ObjectAnimationConfig>) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const obj = canvas.getObjects()[index];
          if (!obj) return;
          const s = obj as StudioFabricObject;
          s.studioAnim = {
            ...DEFAULT_ANIMATION,
            ...(s.studioAnim || {}),
            ...anim,
          };
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        updateVideoTrim(trimStart: number, trimEnd: number, muted?: boolean) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!active) return;
          const s = active as StudioFabricObject;
          if (!s.studioVideoMeta?.isVideo) return;
          s.studioVideoMeta = {
            ...s.studioVideoMeta,
            trimStart: Math.max(0, trimStart),
            trimEnd: Math.max(trimStart + 0.2, Math.min(s.studioVideoMeta.duration, trimEnd)),
            muted: muted ?? s.studioVideoMeta.muted,
          };
          if (active instanceof FabricImage) {
            const el = active.getElement();
            if (el instanceof HTMLVideoElement) {
              el.muted = s.studioVideoMeta.muted;
              el.currentTime = s.studioVideoMeta.trimStart;
            }
          }
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        previewTimelineAt(timeSec: number, pageDurationSec: number, isPlaying: boolean) {
          const canvas = fabricRef.current;
          if (!canvas) return;

          canvas.getObjects().forEach((obj) => {
            const s = obj as StudioFabricObject;
            const id = ensureObjectId(obj);
            if (!animBaseMapRef.current.has(id)) {
              animBaseMapRef.current.set(id, {
                left: obj.left ?? 0,
                top: obj.top ?? 0,
                scaleX: obj.scaleX ?? 1,
                scaleY: obj.scaleY ?? 1,
                opacity: obj.opacity ?? 1,
                angle: obj.angle ?? 0,
              });
            }
            const base = animBaseMapRef.current.get(id)!;

            // Sync embedded video clips
            if (s.studioVideoMeta?.isVideo && obj instanceof FabricImage) {
              const el = obj.getElement();
              if (el instanceof HTMLVideoElement) {
                const trimS = s.studioVideoMeta.trimStart;
                const trimE = s.studioVideoMeta.trimEnd;
                const clipLen = Math.max(0.2, trimE - trimS);
                const targetVideoT = trimS + (timeSec % clipLen);
                if (isPlaying) {
                  if (el.paused) void el.play().catch(() => {});
                  if (Math.abs(el.currentTime - targetVideoT) > 0.35) {
                    el.currentTime = targetVideoT;
                  }
                } else {
                  if (!el.paused) el.pause();
                  el.currentTime = targetVideoT;
                }
              }
            }

            const anim = s.studioAnim || DEFAULT_ANIMATION;
            let left = base.left;
            let top = base.top;
            let scaleX = base.scaleX;
            let scaleY = base.scaleY;
            let opacity = base.opacity;

            if (anim.entrance !== 'none') {
              const localT = (timeSec - anim.delay) / Math.max(0.15, anim.duration);
              if (localT <= 0) {
                opacity = 0;
              } else if (localT < 1) {
                const e = anim.entrance === 'pop' ? easeOutBack(localT) : easeOutCubic(localT);
                const inv = 1 - e;
                opacity = base.opacity * Math.min(1, localT * 1.35);
                if (anim.entrance === 'slide-up') top = base.top + 85 * inv;
                if (anim.entrance === 'rise') top = base.top + 36 * inv;
                if (anim.entrance === 'slide-left') left = base.left + 110 * inv;
                if (anim.entrance === 'slide-right') left = base.left - 110 * inv;
                if (anim.entrance === 'pan') left = base.left - 48 * inv;
                if (anim.entrance === 'zoom' || anim.entrance === 'pop') {
                  const sc = Math.max(0.05, 0.35 + 0.65 * e);
                  scaleX = base.scaleX * sc;
                  scaleY = base.scaleY * sc;
                }
              }
            }

            if (anim.exit !== 'none') {
              const exitDur = Math.max(0.2, Math.min(anim.duration, pageDurationSec * 0.4));
              const exitStart = Math.max(0, pageDurationSec - exitDur);
              if (timeSec > exitStart) {
                const p = Math.min(1, (timeSec - exitStart) / exitDur);
                const e = easeOutCubic(p);
                opacity *= Math.max(0, 1 - e);
                if (anim.exit === 'slide-up' || anim.exit === 'rise') top -= 60 * e;
                if (anim.exit === 'slide-left') left -= 90 * e;
                if (anim.exit === 'slide-right' || anim.exit === 'pan') left += 90 * e;
                if (anim.exit === 'zoom' || anim.exit === 'pop') {
                  scaleX *= Math.max(0.05, 1 - 0.5 * e);
                  scaleY *= Math.max(0.05, 1 - 0.5 * e);
                }
              }
            }

            obj.set({ left, top, scaleX, scaleY, opacity });
          });

          canvas.renderAll();
        },

        resetTimelinePreview() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          videoElementsRef.current.forEach((v) => v.pause());
          if (animBaseMapRef.current.size === 0) return;

          canvas.getObjects().forEach((obj) => {
            const id = ensureObjectId(obj);
            const base = animBaseMapRef.current.get(id);
            if (base) {
              obj.set(base);
              obj.setCoords();
            }
          });
          animBaseMapRef.current.clear();
          canvas.renderAll();
        },
      }),
      [
        addFrame,
        addImageFromFile,
        addImageFromUrl,
        addShape,
        addText,
        addVideoFromFile,
        alignSelected,
        applyZoomToCanvas,
        bringForward,
        bringToFront,
        copySelected,
        deleteSelected,
        duplicateSelected,
        effectiveZoom,
        flipSelected,
        groupSelected,
        pasteClipboard,
        recordSnapshot,
        redo,
        resetHistoryToCurrent,
        sendBackward,
        sendToBack,
        syncUiFromCanvas,
        toggleLockSelected,
        undo,
        ungroupSelected,
      ]
    );

    // Converts a browser pointer event to logical Fabric canvas coordinates
    const clientPointToLogical = (clientX: number, clientY: number) => {
      const box = artboardRef.current?.getBoundingClientRect();
      if (!box) {
        return {
          left: logicalSizeRef.current.width / 2,
          top: logicalSizeRef.current.height / 2,
        };
      }
      const x = (clientX - box.left) / effectiveZoom;
      const y = (clientY - box.top) / effectiveZoom;
      return {
        left: Math.max(20, Math.min(logicalSizeRef.current.width - 20, x)),
        top: Math.max(20, Math.min(logicalSizeRef.current.height - 20, y)),
      };
    };

    const handleWorkspaceDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDroppingFile(false);

      const dropPos = clientPointToLogical(e.clientX, e.clientY);

      // 1. Check internal Studio drag payload (from LeftDrawer elements/stock/brand)
      const studioRaw = e.dataTransfer.getData('application/x-studio-drag');
      if (studioRaw) {
        try {
          const payload = JSON.parse(studioRaw) as DragPayload;
          if (payload.kind === 'shape') {
            addShape(payload.value as ShapeKind, dropPos);
          } else if (payload.kind === 'frame') {
            addFrame(payload.value as FrameShapeKind, dropPos);
          } else if (payload.kind === 'text') {
            addText(payload.value as 'heading' | 'subheading' | 'body' | 'curved', {
              left: dropPos.left,
              top: dropPos.top,
            });
          } else if (payload.kind === 'image-url' || payload.kind === 'brand-logo') {
            void addImageFromUrl(payload.value, dropPos);
          }
          return;
        } catch {
          // Fall through to file drop
        }
      }

      // 2. OS file drop (images, videos, audio)
      const files = Array.from(e.dataTransfer.files || []);
      for (const file of files) {
        if (file.type.startsWith('image/')) {
          void addImageFromFile(file, dropPos);
        } else if (file.type.startsWith('video/')) {
          void addVideoFromFile(file);
        } else if (file.type.startsWith('audio/')) {
          callbacksRef.current.onAudioFileDrop(file);
        }
      }
    };

    const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      const canvas = fabricRef.current;
      if (!canvas) return;
      const targetInfo = canvas.findTarget(e.nativeEvent);
      const target = targetInfo?.target;
      if (target && !canvas.getActiveObjects().includes(target)) {
        canvas.setActiveObject(target);
        canvas.requestRenderAll();
        syncUiFromCanvas();
      }
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        hasSelection: canvas.getActiveObjects().length > 0,
      });
    };

    const handlePanMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isPanningActive || e.button !== 0) return;
      e.preventDefault();
      setIsDraggingPan(true);
      panDragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        origX: panOffset.x,
        origY: panOffset.y,
      };
    };

    const handlePanMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isDraggingPan || !panDragStartRef.current) return;
      const dx = e.clientX - panDragStartRef.current.x;
      const dy = e.clientY - panDragStartRef.current.y;
      setPanOffset({
        x: panDragStartRef.current.origX + dx,
        y: panDragStartRef.current.origY + dy,
      });
    };

    const handlePanMouseUp = () => {
      if (isDraggingPan) {
        setIsDraggingPan(false);
        panDragStartRef.current = null;
      }
    };

    const scaledW = Math.round(canvasWidth * effectiveZoom);
    const scaledH = Math.round(canvasHeight * effectiveZoom);

    // Compute ruler ticks every 100 logical px
    const hTicks = [];
    for (let x = 0; x <= canvasWidth; x += 100) hTicks.push(x);
    const vTicks = [];
    for (let y = 0; y <= canvasHeight; y += 100) vTicks.push(y);

    return (
      <div
        ref={containerRef}
        onMouseDown={handlePanMouseDown}
        onMouseMove={handlePanMouseMove}
        onMouseUp={handlePanMouseUp}
        onMouseLeave={handlePanMouseUp}
        onDragOver={(e) => {
          if (
            e.dataTransfer.types.includes('Files') ||
            e.dataTransfer.types.includes('application/x-studio-drag')
          ) {
            e.preventDefault();
            setIsDroppingFile(true);
          }
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) {
            setIsDroppingFile(false);
          }
        }}
        onDrop={handleWorkspaceDrop}
        className={`relative flex-1 studio-workspace-bg overflow-hidden flex items-center justify-center p-8 ${
          isPanningActive
            ? isDraggingPan
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : ''
        }`}
      >
        {/* Artboard + Rulers + Grid + Smart Guides Wrapper */}
        <div
          className="relative shrink-0"
          style={{
            transform: `translate3d(${panOffset.x}px, ${panOffset.y}px, 0)`,
          }}
        >
          {/* Optional Top & Left Pixel Rulers */}
          {viewSettings.showRulers && (
            <>
              <div
                aria-hidden="true"
                className="absolute -top-6 left-0 h-5 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-t-md overflow-hidden select-none pointer-events-none"
                style={{ width: scaledW }}
              >
                {hTicks.map((t) => (
                  <div
                    key={t}
                    style={{ left: Math.round(t * effectiveZoom) }}
                    className="absolute top-0 h-full border-l border-slate-300 dark:border-slate-700 pl-1 font-mono text-[9px] text-slate-400 tabular-nums leading-4"
                  >
                    {t}
                  </div>
                ))}
              </div>

              <div
                aria-hidden="true"
                className="absolute top-0 -left-7 w-6 bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 rounded-l-md overflow-hidden select-none pointer-events-none"
                style={{ height: scaledH }}
              >
                {vTicks.map((t) => (
                  <div
                    key={t}
                    style={{ top: Math.round(t * effectiveZoom) }}
                    className="absolute left-0 w-full border-t border-slate-300 dark:border-slate-700 pt-0.5 text-center font-mono text-[8px] text-slate-400 tabular-nums leading-none"
                  >
                    {t}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Live Fabric Artboard */}
          <div
            ref={artboardRef}
            onContextMenu={handleContextMenu}
            className={`relative studio-artboard-shadow bg-white rounded-[3px] overflow-hidden ${
              isPanningActive ? 'pointer-events-none' : ''
            }`}
            style={{ width: scaledW, height: scaledH }}
          >
            <canvas ref={canvasElRef} />

            {/* Optional Alignment Grid Overlay */}
            {viewSettings.showGrid && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(79,70,229,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(79,70,229,0.14) 1px, transparent 1px)',
                  backgroundSize: `${Math.max(12, Math.round(50 * effectiveZoom))}px ${Math.max(12, Math.round(50 * effectiveZoom))}px`,
                }}
              />
            )}

            {/* Smart Alignment Guides */}
            {guides.map((g, idx) =>
              g.axis === 'x' ? (
                <div
                  key={`gx-${idx}`}
                  aria-hidden="true"
                  style={{ left: Math.round(g.pos * effectiveZoom) }}
                  className="absolute top-0 bottom-0 w-px bg-fuchsia-500 shadow-[0_0_0_0.5px_rgba(217,70,239,0.4)] pointer-events-none z-20"
                />
              ) : (
                <div
                  key={`gy-${idx}`}
                  aria-hidden="true"
                  style={{ top: Math.round(g.pos * effectiveZoom) }}
                  className="absolute left-0 right-0 h-px bg-fuchsia-500 shadow-[0_0_0_0.5px_rgba(217,70,239,0.4)] pointer-events-none z-20"
                />
              )
            )}
          </div>
        </div>

        {/* Drag-and-Drop Overlay */}
        {isDroppingFile && (
          <div className="absolute inset-4 z-30 rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 pointer-events-none">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-indigo-200 dark:border-indigo-700 flex items-center justify-center">
              <ImagePlus className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
              Drop onto artboard or inside a frame
            </p>
          </div>
        )}

        {/* Zoom & Pan Reset Controls */}
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 px-1.5 py-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200/90 dark:border-slate-700 rounded-xl shadow-sm">
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() =>
              setManualZoom((prev) =>
                Math.max(0.25, Math.round(((prev ?? fitZoom) - 0.1) * 100) / 100)
              )
            }
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Reset zoom & pan to fit"
            onClick={() => {
              setManualZoom(null);
              setPanOffset({ x: 0, y: 0 });
            }}
            className="px-2 py-1 rounded-lg font-mono text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 tabular-nums transition-colors cursor-pointer whitespace-nowrap"
          >
            {Math.round(effectiveZoom * 100)}%
          </button>

          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() =>
              setManualZoom((prev) =>
                Math.min(2.2, Math.round(((prev ?? fitZoom) + 0.1) * 100) / 100)
              )
            }
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {(manualZoom !== null || panOffset.x !== 0 || panOffset.y !== 0) && (
            <button
              type="button"
              title="Fit artboard to viewport"
              aria-label="Fit artboard to viewport"
              onClick={() => {
                setManualZoom(null);
                setPanOffset({ x: 0, y: 0 });
              }}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer border-l border-slate-200 dark:border-slate-700 ml-0.5 pl-2"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right-Click Context Menu */}
        <ContextMenu
          menu={contextMenu}
          selection={selection}
          hasClipboard={hasClipboard}
          onClose={() => setContextMenu(null)}
          onCopy={() => void copySelected()}
          onPaste={() => void pasteClipboard()}
          onDuplicate={() => void duplicateSelected()}
          onBringForward={bringForward}
          onSendBackward={sendBackward}
          onBringToFront={bringToFront}
          onSendToBack={sendToBack}
          onGroup={groupSelected}
          onUngroup={ungroupSelected}
          onToggleLock={toggleLockSelected}
          onFlip={flipSelected}
          onRemoveBackground={onRemoveBackgroundRequest}
          onDelete={deleteSelected}
        />
      </div>
    );
  }
);

CanvasStage.displayName = 'CanvasStage';
