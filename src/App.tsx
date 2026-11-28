import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { LeftToolbar } from './components/LeftToolbar';
import { PropertiesBar } from './components/PropertiesBar';
import { RightPanel } from './components/RightPanel';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import {
  createDesignId,
  createDesignRepository,
  ensureStarterDesigns,
} from './services/designStorage';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type CanvasController,
  type DesignRecord,
  type LayerItem,
  type SelectedObjectState,
  type ToastMessage,
  type ToastTone,
} from './types/design';

const EMPTY_SELECTION: SelectedObjectState = {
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

export default function App() {
  const repository = useMemo(() => createDesignRepository(), []);
  const canvasRef = useRef<CanvasController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [savedDesigns, setSavedDesigns] = useState<DesignRecord[]>([]);
  const [activeDesignId, setActiveDesignId] = useState<string>(() => createDesignId());
  const [activeCreatedAt, setActiveCreatedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const [designName, setDesignName] = useState<string>('Untitled Design');
  const [canvasBackground, setCanvasBackground] = useState<string>('#FFFFFF');
  const [selection, setSelection] = useState<SelectedObjectState>(EMPTY_SELECTION);
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: ToastTone = 'default') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: String(Date.now()), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Load saved designs on initial mount (seeding starter layouts on first visit)
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const list = await ensureStarterDesigns(repository);
        if (cancelled) return;
        setSavedDesigns(list);

        if (list.length > 0 && canvasRef.current) {
          const initial = list[0];
          setActiveDesignId(initial.id);
          setActiveCreatedAt(initial.createdAt);
          setDesignName(initial.name);
          setCanvasBackground(initial.backgroundColor || '#FFFFFF');
          await canvasRef.current.loadDesign(initial);
          if (!cancelled) {
            setHasUnsavedChanges(false);
          }
        }
      } catch {
        if (!cancelled) {
          notify('Could not load saved designs from storage.', 'error');
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [repository, notify]);

  const handleSaveDesign = useCallback(async () => {
    const controller = canvasRef.current;
    if (!controller) return;

    setIsSaving(true);
    try {
      const snapshot = controller.serialize();
      const record: DesignRecord = {
        id: activeDesignId,
        name: designName.trim() || 'Untitled Design',
        width: DEFAULT_CANVAS_WIDTH,
        height: DEFAULT_CANVAS_HEIGHT,
        backgroundColor: snapshot.backgroundColor,
        canvasJson: snapshot.canvasJson,
        thumbnail: snapshot.thumbnail,
        objectCount: snapshot.objectCount,
        createdAt: activeCreatedAt,
        updatedAt: new Date().toISOString(),
      };

      await repository.save(record);
      const updatedList = await repository.list();
      setSavedDesigns(updatedList);
      setHasUnsavedChanges(false);
      setJustSaved(true);
      notify(`Saved "${record.name}"`, 'success');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save design.';
      notify(message, 'error');
    } finally {
      setIsSaving(false);
    }
  }, [activeCreatedAt, activeDesignId, designName, notify, repository]);

  const handleNewDesign = useCallback(() => {
    const controller = canvasRef.current;
    if (!controller) return;
    const newId = createDesignId();
    const now = new Date().toISOString();

    setActiveDesignId(newId);
    setActiveCreatedAt(now);
    setDesignName('Untitled Design');
    setCanvasBackground('#FFFFFF');
    controller.resetCanvas('#FFFFFF');
    setHasUnsavedChanges(false);
    setJustSaved(false);
    notify('Started a new 900 × 600 artboard');
  }, [notify]);

  const handleOpenDesign = useCallback(
    async (design: DesignRecord) => {
      const controller = canvasRef.current;
      if (!controller) return;
      try {
        setActiveDesignId(design.id);
        setActiveCreatedAt(design.createdAt);
        setDesignName(design.name);
        setCanvasBackground(design.backgroundColor || '#FFFFFF');
        await controller.loadDesign(design);
        setHasUnsavedChanges(false);
        setJustSaved(false);
      } catch {
        notify('Could not reopen this design.', 'error');
      }
    },
    [notify]
  );

  const handleDeleteDesign = useCallback(
    async (id: string) => {
      try {
        await repository.delete(id);
        const remaining = await repository.list();
        setSavedDesigns(remaining);

        if (id === activeDesignId) {
          // Detach active artboard into a fresh unsaved ID while keeping current work intact
          setActiveDesignId(createDesignId());
          setActiveCreatedAt(new Date().toISOString());
          setHasUnsavedChanges(true);
        }
        notify('Design deleted');
      } catch {
        notify('Unable to delete design.', 'error');
      }
    },
    [activeDesignId, notify, repository]
  );

  const handleExportPng = useCallback(() => {
    const controller = canvasRef.current;
    if (!controller) return;
    try {
      controller.exportPng(designName);
      notify(`Exported "${designName || 'studio-design'}.png"`, 'success');
    } catch {
      notify('Could not export PNG. Please try again.', 'error');
    }
  }, [designName, notify]);

  const handleDesignNameChange = useCallback((nextName: string) => {
    setDesignName(nextName);
    setHasUnsavedChanges(true);
    setJustSaved(false);
  }, []);

  const handleDirty = useCallback(() => {
    setHasUnsavedChanges(true);
    setJustSaved(false);
  }, []);

  const handleHistoryChange = useCallback((undoable: boolean, redoable: boolean) => {
    setCanUndo(undoable);
    setCanRedo(redoable);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F2F4F7] text-slate-900">
      <TopBar
        designName={designName}
        onDesignNameChange={handleDesignNameChange}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSaving}
        justSaved={justSaved}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => void canvasRef.current?.undo()}
        onRedo={() => void canvasRef.current?.redo()}
        onNewDesign={handleNewDesign}
        onSaveDesign={() => void handleSaveDesign()}
        onExportPng={handleExportPng}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftToolbar
          canvasBackground={canvasBackground}
          onAddText={(preset) => canvasRef.current?.addText(preset)}
          onAddRectangle={(rounded) => canvasRef.current?.addRectangle(rounded)}
          onAddCircle={() => canvasRef.current?.addCircle()}
          onUploadImage={(file) => void canvasRef.current?.addImageFromFile(file)}
          onChangeBackground={(color) =>
            canvasRef.current?.setCanvasBackground(color)
          }
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <PropertiesBar
            selection={selection}
            onUpdateProperty={(prop, value) =>
              canvasRef.current?.updateSelectedProperty(prop, value)
            }
            onBringForward={() => canvasRef.current?.bringForward()}
            onSendBackward={() => canvasRef.current?.sendBackward()}
            onBringToFront={() => canvasRef.current?.bringToFront()}
            onSendToBack={() => canvasRef.current?.sendToBack()}
            onDuplicate={() => void canvasRef.current?.duplicateSelected()}
            onDelete={() => canvasRef.current?.deleteSelected()}
          />

          <CanvasStage
            ref={canvasRef}
            onSelectionChange={setSelection}
            onLayersChange={setLayers}
            onBackgroundChange={setCanvasBackground}
            onHistoryChange={handleHistoryChange}
            onDirty={handleDirty}
            onSaveShortcut={() => void handleSaveDesign()}
            onNotify={notify}
          />
        </main>

        <RightPanel
          designs={savedDesigns}
          activeDesignId={activeDesignId}
          layers={layers}
          onOpenDesign={(design) => void handleOpenDesign(design)}
          onDeleteDesign={(id) => void handleDeleteDesign(id)}
          onSaveCurrentDesign={() => void handleSaveDesign()}
          onSelectLayer={(idx) => canvasRef.current?.selectLayerByIndex(idx)}
          onReorderLayer={(idx, dir) =>
            canvasRef.current?.reorderLayer(idx, dir)
          }
          onDeleteLayer={(idx) => canvasRef.current?.deleteLayerByIndex(idx)}
        />
      </div>

      <Toast toast={toast} />
    </div>
  );
}
