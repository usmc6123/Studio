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
  Rect,
  Textbox,
} from 'fabric';
import { ImagePlus, Maximize2, Minus, Plus } from 'lucide-react';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type CanvasController,
  type DesignRecord,
  type LayerItem,
  type SelectedObjectState,
} from '../types/design';
import {
  buildLayerList,
  captureCanvasDataUrl,
  configureStudioControls,
  extractSelectionState,
  readAndOptimizeImageFile,
  triggerFileDownload,
} from '../utils/canvasHelpers';

interface CanvasStageProps {
  onSelectionChange: (state: SelectedObjectState) => void;
  onLayersChange: (layers: LayerItem[]) => void;
  onBackgroundChange: (color: string) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onDirty: () => void;
  onSaveShortcut: () => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

const SHAPE_ACCENTS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E', '#8B5CF6'];
const MAX_HISTORY = 40;

export const CanvasStage = forwardRef<CanvasController, CanvasStageProps>(
  (
    {
      onSelectionChange,
      onLayersChange,
      onBackgroundChange,
      onHistoryChange,
      onDirty,
      onSaveShortcut,
      onNotify,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasElRef = useRef<HTMLCanvasElement | null>(null);
    const fabricRef = useRef<Canvas | null>(null);

    const historyRef = useRef<string[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const isRestoringRef = useRef<boolean>(false);
    const placementStepRef = useRef<number>(0);

    const [fitZoom, setFitZoom] = useState<number>(1);
    const [manualZoom, setManualZoom] = useState<number | null>(null);
    const [isDroppingFile, setIsDroppingFile] = useState<boolean>(false);

    const effectiveZoom = manualZoom ?? fitZoom;

    // Keep latest callbacks in refs to avoid re-initializing Fabric canvas
    const callbacksRef = useRef({
      onSelectionChange,
      onLayersChange,
      onBackgroundChange,
      onHistoryChange,
      onDirty,
      onSaveShortcut,
      onNotify,
    });

    useEffect(() => {
      callbacksRef.current = {
        onSelectionChange,
        onLayersChange,
        onBackgroundChange,
        onHistoryChange,
        onDirty,
        onSaveShortcut,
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
      const clamped = Math.max(0.25, Math.min(2, zoomVal));
      canvas.setDimensions({
        width: Math.round(DEFAULT_CANVAS_WIDTH * clamped),
        height: Math.round(DEFAULT_CANVAS_HEIGHT * clamped),
      });
      canvas.setZoom(clamped);
      canvas.renderAll();
    }, []);

    // Initialize Fabric.js Canvas once on mount
    useEffect(() => {
      const el = canvasElRef.current;
      if (!el) return;

      configureStudioControls();

      const canvas = new Canvas(el, {
        width: DEFAULT_CANVAS_WIDTH,
        height: DEFAULT_CANVAS_HEIGHT,
        backgroundColor: '#FFFFFF',
        preserveObjectStacking: true,
        selectionColor: 'rgba(79, 70, 229, 0.08)',
        selectionBorderColor: '#4F46E5',
        selectionLineWidth: 1.5,
      });

      fabricRef.current = canvas;

      const handleSelection = () => syncUiFromCanvas();
      const handleMutation = () => {
        if (isRestoringRef.current) return;
        syncUiFromCanvas();
        recordSnapshot(true);
      };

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
        const availW = Math.max(240, rect.width - 72);
        const availH = Math.max(200, rect.height - 84);
        const scale = Math.min(
          availW / DEFAULT_CANVAS_WIDTH,
          availH / DEFAULT_CANVAS_HEIGHT,
          1
        );
        const rounded = Math.max(0.35, Math.floor(scale * 100) / 100);
        setFitZoom(rounded);
      };

      updateFit();
      const observer = new ResizeObserver(updateFit);
      observer.observe(container);
      return () => observer.disconnect();
    }, []);

    // Keep Fabric zoom in sync whenever effectiveZoom updates
    useEffect(() => {
      applyZoomToCanvas(effectiveZoom);
    }, [effectiveZoom, applyZoomToCanvas]);

    // Helper for slight placement cascade so repeated adds are clearly visible
    const getNextCenterOffset = () => {
      const step = placementStepRef.current % 6;
      placementStepRef.current += 1;
      return (step - 2) * 18;
    };

    const addImageFromFile = useCallback(
      async (file: File) => {
        const canvas = fabricRef.current;
        if (!canvas) return;
        try {
          const dataUrl = await readAndOptimizeImageFile(file);
          const img = await FabricImage.fromURL(dataUrl);
          const naturalW = img.width || 400;
          const naturalH = img.height || 300;
          const maxSide = 440;
          const scale = Math.min(maxSide / naturalW, maxSide / naturalH, 1);

          const offset = getNextCenterOffset();
          img.set({
            originX: 'center',
            originY: 'center',
            left: DEFAULT_CANVAS_WIDTH / 2 + offset,
            top: DEFAULT_CANVAS_HEIGHT / 2 + offset,
            scaleX: scale,
            scaleY: scale,
          });

          canvas.add(img);
          canvas.setActiveObject(img);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
          callbacksRef.current.onNotify('Image added to artboard', 'success');
        } catch (err) {
          const message =
            err instanceof Error ? err.message : 'Unable to add image to canvas.';
          callbacksRef.current.onNotify(message, 'error');
        }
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
      activeObjects.forEach((obj) => canvas.remove(obj));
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
          canvas.add(obj);
        });
        cloned.setCoords();
      } else {
        canvas.add(cloned);
      }

      canvas.setActiveObject(cloned);
      canvas.requestRenderAll();
      syncUiFromCanvas();
      recordSnapshot(true);
    }, [recordSnapshot, syncUiFromCanvas]);

    // Global keyboard shortcuts (Delete, Undo/Redo, Duplicate, Save, Nudge)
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

        if (mod && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            void redo();
          } else {
            void undo();
          }
          return;
        }

        if (mod && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          void redo();
          return;
        }

        if (mod && e.key.toLowerCase() === 'd') {
          e.preventDefault();
          void duplicateSelected();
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

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }, [deleteSelected, duplicateSelected, recordSnapshot, redo, undo]);

    useImperativeHandle(
      ref,
      () => ({
        addText(preset) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const offset = getNextCenterOffset();
          const bg =
            typeof canvas.backgroundColor === 'string'
              ? canvas.backgroundColor.toLowerCase()
              : '#ffffff';
          const isDarkBg = ['#0f172a', '#1e1b4b', '#132a24', '#000000'].includes(bg);
          const textColor = isDarkBg ? '#F8FAFC' : '#0F172A';

          const configs = {
            heading: {
              text: 'Add a bold heading',
              fontSize: 48,
              fontWeight: '700',
              fontFamily: 'Bricolage Grotesque',
              width: 440,
            },
            subheading: {
              text: 'Supporting subheading line',
              fontSize: 28,
              fontWeight: '600',
              fontFamily: 'Plus Jakarta Sans',
              width: 380,
            },
            body: {
              text: 'Double-click to edit this paragraph and shape your layout message.',
              fontSize: 18,
              fontWeight: '400',
              fontFamily: 'DM Sans',
              width: 360,
            },
          }[preset];

          const textbox = new Textbox(configs.text, {
            originX: 'center',
            originY: 'center',
            left: DEFAULT_CANVAS_WIDTH / 2 + offset,
            top: DEFAULT_CANVAS_HEIGHT / 2 + offset,
            width: configs.width,
            fontSize: configs.fontSize,
            fontWeight: configs.fontWeight,
            fontFamily: configs.fontFamily,
            fill: textColor,
            lineHeight: 1.25,
          });

          canvas.add(textbox);
          canvas.setActiveObject(textbox);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        addRectangle(rounded = false) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const offset = getNextCenterOffset();
          const accent =
            SHAPE_ACCENTS[placementStepRef.current % SHAPE_ACCENTS.length];

          const rect = new Rect({
            originX: 'center',
            originY: 'center',
            left: DEFAULT_CANVAS_WIDTH / 2 + offset,
            top: DEFAULT_CANVAS_HEIGHT / 2 + offset,
            width: rounded ? 240 : 200,
            height: rounded ? 160 : 140,
            fill: accent,
            rx: rounded ? 18 : 0,
            ry: rounded ? 18 : 0,
          });

          canvas.add(rect);
          canvas.setActiveObject(rect);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        addCircle() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const offset = getNextCenterOffset();
          const accent =
            SHAPE_ACCENTS[(placementStepRef.current + 2) % SHAPE_ACCENTS.length];

          const circle = new Circle({
            originX: 'center',
            originY: 'center',
            left: DEFAULT_CANVAS_WIDTH / 2 + offset,
            top: DEFAULT_CANVAS_HEIGHT / 2 + offset,
            radius: 75,
            fill: accent,
          });

          canvas.add(circle);
          canvas.setActiveObject(circle);
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        addImageFromFile,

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

        bringForward() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          // Move from top-most down so relative order is preserved
          [...activeObjects].reverse().forEach((obj) => {
            canvas.bringObjectForward(obj);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        sendBackward() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            canvas.sendObjectBackwards(obj);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        bringToFront() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          activeObjects.forEach((obj) => {
            canvas.bringObjectToFront(obj);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

        sendToBack() {
          const canvas = fabricRef.current;
          if (!canvas) return;
          const activeObjects = canvas.getActiveObjects();
          if (activeObjects.length === 0) return;
          [...activeObjects].reverse().forEach((obj) => {
            canvas.sendObjectToBack(obj);
          });
          canvas.requestRenderAll();
          syncUiFromCanvas();
          recordSnapshot(true);
        },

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
          if (direction === 'up') {
            canvas.bringObjectForward(obj);
          } else {
            canvas.sendObjectBackwards(obj);
          }
          canvas.setActiveObject(obj);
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

        serialize() {
          const canvas = fabricRef.current;
          if (!canvas) {
            return {
              canvasJson: { version: '7.4.0', objects: [], background: '#FFFFFF' },
              thumbnail: '',
              objectCount: 0,
              backgroundColor: '#FFFFFF',
            };
          }

          const canvasJson = canvas.toJSON() as Record<string, unknown>;
          const thumbnail = captureCanvasDataUrl(canvas, {
            format: 'jpeg',
            quality: 0.82,
            multiplier: 0.4,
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
          };
        },

        async loadDesign(design: DesignRecord) {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            canvas.discardActiveObject();
            await canvas.loadFromJSON(design.canvasJson);
            if (!canvas.backgroundColor && design.backgroundColor) {
              canvas.backgroundColor = design.backgroundColor;
            }
            applyZoomToCanvas(effectiveZoom);
            canvas.renderAll();
            syncUiFromCanvas();
            resetHistoryToCurrent();
          } finally {
            isRestoringRef.current = false;
          }
        },

        resetCanvas(backgroundColor = '#FFFFFF') {
          const canvas = fabricRef.current;
          if (!canvas) return;
          isRestoringRef.current = true;
          try {
            canvas.clear();
            canvas.backgroundColor = backgroundColor;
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
          const dataUrl = captureCanvasDataUrl(canvas, {
            format: 'png',
            multiplier: 2,
          });
          triggerFileDownload(dataUrl, fileName);
        },
      }),
      [
        addImageFromFile,
        applyZoomToCanvas,
        deleteSelected,
        duplicateSelected,
        effectiveZoom,
        recordSnapshot,
        redo,
        resetHistoryToCurrent,
        syncUiFromCanvas,
        undo,
      ]
    );

    const handleWorkspaceDrop = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDroppingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith('image/')) {
        void addImageFromFile(file);
      }
    };

    return (
      <div
        ref={containerRef}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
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
        className="relative flex-1 studio-workspace-bg overflow-auto flex items-center justify-center p-8"
      >
        {/* Artboard Container */}
        <div
          className="studio-artboard-shadow bg-white rounded-[3px] overflow-hidden shrink-0 transition-shadow"
          style={{
            width: Math.round(DEFAULT_CANVAS_WIDTH * effectiveZoom),
            height: Math.round(DEFAULT_CANVAS_HEIGHT * effectiveZoom),
          }}
        >
          <canvas ref={canvasElRef} />
        </div>

        {/* Drag-and-drop image overlay */}
        {isDroppingFile && (
          <div className="absolute inset-4 z-30 rounded-2xl border-2 border-dashed border-indigo-500 bg-indigo-50/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2 pointer-events-none">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-indigo-200 flex items-center justify-center">
              <ImagePlus className="w-6 h-6 text-indigo-600" />
            </div>
            <p className="text-sm font-semibold text-indigo-900">
              Drop image to place on artboard
            </p>
          </div>
        )}

        {/* Zoom Controls */}
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-[304px] z-20 flex items-center gap-1 px-1.5 py-1 bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-xl shadow-sm">
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() =>
              setManualZoom((prev) =>
                Math.max(0.35, Math.round(((prev ?? fitZoom) - 0.1) * 100) / 100)
              )
            }
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Fit to screen"
            onClick={() => setManualZoom(null)}
            className="px-2 py-1 rounded-lg font-mono text-xs font-medium text-slate-700 hover:bg-slate-100 tabular-nums transition-colors cursor-pointer whitespace-nowrap"
          >
            {Math.round(effectiveZoom * 100)}%
          </button>

          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() =>
              setManualZoom((prev) =>
                Math.min(1.8, Math.round(((prev ?? fitZoom) + 0.1) * 100) / 100)
              )
            }
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          {manualZoom !== null && (
            <button
              type="button"
              title="Reset zoom to fit"
              aria-label="Fit artboard to viewport"
              onClick={() => setManualZoom(null)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer border-l border-slate-200 ml-0.5 pl-2"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }
);

CanvasStage.displayName = 'CanvasStage';
