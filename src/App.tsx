import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { LeftToolbar } from './components/LeftToolbar';
import { PropertiesBar } from './components/PropertiesBar';
import { RightPanel } from './components/RightPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { Toast } from './components/Toast';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_ANIMATION,
  DEFAULT_IMAGE_FILTERS,
  DEFAULT_SHADOW,
} from './data/presets';
import {
  analyzeImageBackground,
  applyAiBackgroundRemoval,
} from './services/aiService';
import {
  loadBrandKit,
  loadCustomPalette,
  saveBrandKit,
  saveCustomPalette,
} from './services/brandKitStorage';
import {
  createDesignId,
  createDesignRepository,
  createPageId,
  ensureStarterDesigns,
  normalizeDesignPages,
} from './services/designStorage';
import {
  DEFAULT_CANVAS_HEIGHT,
  DEFAULT_CANVAS_WIDTH,
  type AiDesignLayoutResult,
  type AudioTrackClip,
  type BrandKit,
  type CanvasController,
  type CanvasViewSettings,
  type DesignPage,
  type DesignRecord,
  type ExportOptions,
  type LayerItem,
  type PageTransitionKind,
  type SelectedObjectState,
  type StudioTemplate,
  type ToastMessage,
  type ToastTone,
} from './types/design';
import {
  exportPagesToPdf,
  renderPageToDataUrl,
  triggerFileDownload,
} from './utils/canvasHelpers';

const THEME_STORAGE_KEY = 'studio.theme.v1';

const EMPTY_SELECTION: SelectedObjectState = {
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
  animation: { ...DEFAULT_ANIMATION },
  canBringForward: false,
  canSendBackward: false,
};

function createBlankPage(
  index: number,
  width = DEFAULT_CANVAS_WIDTH,
  height = DEFAULT_CANVAS_HEIGHT,
  backgroundColor = '#FFFFFF'
): DesignPage {
  return {
    id: createPageId(),
    name: `Page ${index + 1}`,
    width,
    height,
    backgroundColor,
    canvasJson: { version: '7.4.0', objects: [], background: backgroundColor },
    thumbnail: '',
    objectCount: 0,
    durationSec: 4,
    transition: 'none',
  };
}

export default function App() {
  const repository = useMemo(() => createDesignRepository(), []);
  const canvasRef = useRef<CanvasController | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const audioPlayersRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const playbackRafRef = useRef<number | null>(null);

  // Dark Mode state (persisted)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Document & Multi-Page state
  const [savedDesigns, setSavedDesigns] = useState<DesignRecord[]>([]);
  const [activeDesignId, setActiveDesignId] = useState<string>(() => createDesignId());
  const [activeCreatedAt, setActiveCreatedAt] = useState<string>(() =>
    new Date().toISOString()
  );
  const [designName, setDesignName] = useState<string>('Untitled Design');
  const [pages, setPages] = useState<DesignPage[]>(() => [createBlankPage(0)]);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [audioClips, setAudioClips] = useState<AudioTrackClip[]>([]);

  // Live Canvas state
  const [canvasWidth, setCanvasWidth] = useState<number>(DEFAULT_CANVAS_WIDTH);
  const [canvasHeight, setCanvasHeight] = useState<number>(DEFAULT_CANVAS_HEIGHT);
  const [canvasBackground, setCanvasBackground] = useState<string>('#FFFFFF');
  const [selection, setSelection] = useState<SelectedObjectState>(EMPTY_SELECTION);
  const [layers, setLayers] = useState<LayerItem[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);

  // Workspace view settings (Grid, Rulers, Smart Snap, Pan)
  const [viewSettings, setViewSettings] = useState<CanvasViewSettings>({
    showGrid: false,
    showRulers: false,
    snapEnabled: true,
    panMode: false,
  });

  // Brand Kit & Saved Palette
  const [brandKit, setBrandKit] = useState<BrandKit>(() => loadBrandKit());
  const [customPalette, setCustomPalette] = useState<string[]>(() =>
    loadCustomPalette()
  );

  // Export & Timeline state
  const [exportOpen, setExportOpen] = useState(false);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const activePageIdxRef = useRef(activePageIndex);
  activePageIdxRef.current = activePageIndex;
  const audioClipsRef = useRef(audioClips);
  audioClipsRef.current = audioClips;

  const totalDuration = useMemo(
    () => Math.max(1, pages.reduce((sum, p) => sum + (p.durationSec || 4), 0)),
    [pages]
  );

  const notify = useCallback((text: string, tone: ToastTone = 'default') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: String(Date.now()), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Stops timeline playback cleanly and restores base object transforms
  const stopPlayback = useCallback(() => {
    if (playbackRafRef.current !== null) {
      window.cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = null;
    }
    audioPlayersRef.current.forEach((a) => a.pause());
    setIsPlaying(false);
    canvasRef.current?.resetTimelinePreview();
  }, []);

  /**
   * Captures the live Fabric canvas into the active DesignPage entry and returns
   * the synchronized full pages array.
   */
  const syncActivePageSnapshot = useCallback((): DesignPage[] => {
    const controller = canvasRef.current;
    const currentPages = pagesRef.current;
    const idx = activePageIdxRef.current;
    if (!controller || !currentPages[idx]) return currentPages;

    controller.resetTimelinePreview();
    const snap = controller.serialize();
    const updated = currentPages.map((p, i) =>
      i === idx
        ? {
            ...p,
            width: snap.width,
            height: snap.height,
            backgroundColor: snap.backgroundColor,
            canvasJson: snap.canvasJson,
            thumbnail: snap.thumbnail,
            objectCount: snap.objectCount,
          }
        : p
    );
    pagesRef.current = updated;
    setPages(updated);
    return updated;
  }, []);

  // Bootstrap initial saved designs
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const list = await ensureStarterDesigns(repository);
        if (cancelled) return;
        setSavedDesigns(list);

        if (list.length > 0 && canvasRef.current) {
          const initial = list[0];
          const normalized = normalizeDesignPages(initial);
          setActiveDesignId(initial.id);
          setActiveCreatedAt(initial.createdAt);
          setDesignName(initial.name);
          setPages(normalized);
          setActivePageIndex(0);
          setAudioClips(initial.audioClips || []);
          setCanvasWidth(normalized[0].width);
          setCanvasHeight(normalized[0].height);
          setCanvasBackground(normalized[0].backgroundColor || '#FFFFFF');
          await canvasRef.current.loadCanvasState(normalized[0]);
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
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (playbackRafRef.current !== null) window.cancelAnimationFrame(playbackRafRef.current);
      audioPlayersRef.current.forEach((a) => a.pause());
    };
  }, [repository, notify]);

  const handleSaveDesign = useCallback(async () => {
    const controller = canvasRef.current;
    if (!controller) return;
    stopPlayback();

    setIsSaving(true);
    try {
      const syncedPages = syncActivePageSnapshot();
      const firstPage = syncedPages[0];
      const totalObjects = syncedPages.reduce((sum, p) => sum + p.objectCount, 0);

      const record: DesignRecord = {
        id: activeDesignId,
        name: designName.trim() || 'Untitled Design',
        width: firstPage.width,
        height: firstPage.height,
        backgroundColor: firstPage.backgroundColor,
        canvasJson: firstPage.canvasJson,
        thumbnail: firstPage.thumbnail,
        objectCount: totalObjects,
        pages: syncedPages,
        audioClips: audioClipsRef.current,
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
      notify(err instanceof Error ? err.message : 'Unable to save design.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [
    activeCreatedAt,
    activeDesignId,
    designName,
    notify,
    repository,
    stopPlayback,
    syncActivePageSnapshot,
  ]);

  const handleNewDesign = useCallback(() => {
    const controller = canvasRef.current;
    if (!controller) return;
    stopPlayback();

    const newId = createDesignId();
    const now = new Date().toISOString();
    const blank = createBlankPage(0);

    setActiveDesignId(newId);
    setActiveCreatedAt(now);
    setDesignName('Untitled Design');
    setPages([blank]);
    setActivePageIndex(0);
    setAudioClips([]);
    setCanvasWidth(DEFAULT_CANVAS_WIDTH);
    setCanvasHeight(DEFAULT_CANVAS_HEIGHT);
    setCanvasBackground('#FFFFFF');
    controller.resetCanvas('#FFFFFF', DEFAULT_CANVAS_WIDTH, DEFAULT_CANVAS_HEIGHT);
    setCurrentTime(0);
    setHasUnsavedChanges(false);
    setJustSaved(false);
    notify('Started a new 900 × 600 artboard');
  }, [notify, stopPlayback]);

  const handleOpenDesign = useCallback(
    async (design: DesignRecord) => {
      const controller = canvasRef.current;
      if (!controller) return;
      stopPlayback();
      try {
        const normalized = normalizeDesignPages(design);
        setActiveDesignId(design.id);
        setActiveCreatedAt(design.createdAt);
        setDesignName(design.name);
        setPages(normalized);
        setActivePageIndex(0);
        setAudioClips(design.audioClips || []);
        setCanvasWidth(normalized[0].width);
        setCanvasHeight(normalized[0].height);
        setCanvasBackground(normalized[0].backgroundColor || '#FFFFFF');
        await controller.loadCanvasState(normalized[0]);
        setCurrentTime(0);
        setHasUnsavedChanges(false);
        setJustSaved(false);
      } catch {
        notify('Could not reopen this design.', 'error');
      }
    },
    [notify, stopPlayback]
  );

  const handleDeleteDesign = useCallback(
    async (id: string) => {
      try {
        await repository.delete(id);
        const remaining = await repository.list();
        setSavedDesigns(remaining);
        if (id === activeDesignId) {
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

  // Multi-page operations (Phase 4)
  const handleSelectPage = useCallback(
    async (targetIdx: number) => {
      if (targetIdx === activePageIdxRef.current) return;
      stopPlayback();
      const synced = syncActivePageSnapshot();
      const target = synced[targetIdx];
      if (!target || !canvasRef.current) return;
      setActivePageIndex(targetIdx);
      setCanvasWidth(target.width);
      setCanvasHeight(target.height);
      setCanvasBackground(target.backgroundColor);
      await canvasRef.current.loadCanvasState(target);
    },
    [stopPlayback, syncActivePageSnapshot]
  );

  const handleAddPage = useCallback(async () => {
    stopPlayback();
    const synced = syncActivePageSnapshot();
    const nextPage = createBlankPage(synced.length, canvasWidth, canvasHeight, '#FFFFFF');
    const nextPages = [...synced, nextPage];
    setPages(nextPages);
    setActivePageIndex(nextPages.length - 1);
    setCanvasBackground('#FFFFFF');
    canvasRef.current?.resetCanvas('#FFFFFF', canvasWidth, canvasHeight);
    setHasUnsavedChanges(true);
    notify(`Added Page ${nextPages.length}`);
  }, [canvasHeight, canvasWidth, notify, stopPlayback, syncActivePageSnapshot]);

  const handleDuplicatePage = useCallback(
    async (idx: number) => {
      stopPlayback();
      const synced = syncActivePageSnapshot();
      const source = synced[idx];
      if (!source) return;
      const copy: DesignPage = {
        ...source,
        id: createPageId(),
        name: `${source.name} Copy`,
        canvasJson: JSON.parse(JSON.stringify(source.canvasJson)) as Record<string, unknown>,
      };
      const nextPages = [
        ...synced.slice(0, idx + 1),
        copy,
        ...synced.slice(idx + 1),
      ];
      setPages(nextPages);
      setActivePageIndex(idx + 1);
      await canvasRef.current?.loadCanvasState(copy);
      setHasUnsavedChanges(true);
      notify('Duplicated page');
    },
    [notify, stopPlayback, syncActivePageSnapshot]
  );

  const handleMovePage = useCallback(
    (idx: number, dir: 'left' | 'right') => {
      const targetIdx = dir === 'left' ? idx - 1 : idx + 1;
      const synced = syncActivePageSnapshot();
      if (targetIdx < 0 || targetIdx >= synced.length) return;
      const next = [...synced];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      setPages(next);
      setActivePageIndex(targetIdx);
      setHasUnsavedChanges(true);
    },
    [syncActivePageSnapshot]
  );

  const handleDeletePage = useCallback(
    async (idx: number) => {
      const synced = syncActivePageSnapshot();
      if (synced.length <= 1) return;
      stopPlayback();
      const next = synced.filter((_, i) => i !== idx);
      const nextIdx = Math.min(idx, next.length - 1);
      setPages(next);
      setActivePageIndex(nextIdx);
      await canvasRef.current?.loadCanvasState(next[nextIdx]);
      setHasUnsavedChanges(true);
      notify('Page deleted');
    },
    [notify, stopPlayback, syncActivePageSnapshot]
  );

  const handleUpdatePageTiming = useCallback(
    (idx: number, patch: { durationSec?: number; transition?: PageTransitionKind }) => {
      setPages((prev) =>
        prev.map((p, i) => (i === idx ? { ...p, ...patch } : p))
      );
      setHasUnsavedChanges(true);
    },
    []
  );

  // Template application (Phase 4)
  const handleApplyTemplate = useCallback(
    async (tpl: StudioTemplate) => {
      stopPlayback();
      const controller = canvasRef.current;
      if (!controller) return;
      setDesignName(tpl.name);
      setCanvasWidth(tpl.width);
      setCanvasHeight(tpl.height);
      setCanvasBackground(tpl.backgroundColor);
      await controller.loadCanvasState({
        canvasJson: tpl.canvasJson,
        width: tpl.width,
        height: tpl.height,
        backgroundColor: tpl.backgroundColor,
      });
      setHasUnsavedChanges(true);
      notify(`Loaded template "${tpl.name}"`, 'success');
    },
    [notify, stopPlayback]
  );

  // AI Design Layout (Phase 1)
  const handleApplyAiLayout = useCallback(
    (layout: AiDesignLayoutResult) => {
      stopPlayback();
      if (layout.name) setDesignName(layout.name);
      canvasRef.current?.applyAiLayout(layout);
      setHasUnsavedChanges(true);
    },
    [stopPlayback]
  );

  // AI Background Remover (Phase 1)
  const handleRemoveBackground = useCallback(async () => {
    const controller = canvasRef.current;
    if (!controller) return;
    const dataUrl = controller.getSelectedImageDataUrl();
    if (!dataUrl) {
      notify('Select an image on the artboard first.', 'error');
      return;
    }

    setIsRemovingBg(true);
    try {
      const analysis = await analyzeImageBackground(dataUrl);
      const cleaned = await applyAiBackgroundRemoval(dataUrl, analysis);
      await controller.replaceSelectedImageSource(cleaned);
      notify(
        `Background removed (${analysis.subjectLabel || 'subject isolated'})`,
        'success'
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Background removal failed.',
        'error'
      );
    } finally {
      setIsRemovingBg(false);
    }
  }, [notify]);

  // Audio Clip Upload (Phase 6)
  const handleUploadAudio = useCallback(
    (file: File) => {
      if (!file.type.startsWith('audio/')) {
        notify('Please upload an MP3, WAV, or OGG audio file.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const audioEl = new Audio(dataUrl);
        audioEl.onloadedmetadata = () => {
          const dur = Math.max(1, Number(audioEl.duration) || 8);
          const clip: AudioTrackClip = {
            id: `audio-${Date.now().toString(36)}`,
            name: file.name,
            dataUrl,
            duration: dur,
            startTime: 0,
            trimStart: 0,
            trimEnd: dur,
            volume: 0.85,
          };
          setAudioClips((prev) => [...prev, clip]);
          setTimelineExpanded(true);
          setHasUnsavedChanges(true);
          notify(`Audio track "${file.name}" added to timeline`, 'success');
        };
      };
      reader.readAsDataURL(file);
    },
    [notify]
  );

  // Brand Kit & Custom Palette persistence
  const handleUpdateBrandKit = useCallback((next: BrandKit) => {
    setBrandKit(next);
    saveBrandKit(next);
  }, []);

  const handleAddCustomPaletteColor = useCallback(
    (color: string) => {
      if (!color.startsWith('#')) return;
      setCustomPalette((prev) => {
        if (prev.some((c) => c.toLowerCase() === color.toLowerCase())) return prev;
        const next = [color, ...prev].slice(0, 24);
        saveCustomPalette(next);
        return next;
      });
      notify(`Saved ${color.toUpperCase()} to palette`);
    },
    [notify]
  );

  // Phase 5: Multi-format & Multi-page Export
  const handleExportWithOptions = useCallback(
    async (options: ExportOptions) => {
      const controller = canvasRef.current;
      if (!controller) return;
      stopPlayback();

      try {
        if (options.scope === 'all') {
          const allPages = syncActivePageSnapshot();
          if (options.format === 'pdf') {
            await exportPagesToPdf(allPages, designName, options.scale);
            notify(`Exported ${allPages.length}-page PDF`, 'success');
            return;
          }
          if (options.format === 'svg') {
            await controller.exportWithOptions(designName, {
              ...options,
              scope: 'current',
            });
            notify('Exported SVG', 'success');
            return;
          }
          for (let i = 0; i < allPages.length; i++) {
            const dataUrl = await renderPageToDataUrl(allPages[i], {
              format: options.format,
              multiplier: options.scale,
              quality: options.quality,
              transparentBackground: options.transparentBackground,
            });
            triggerFileDownload(
              dataUrl,
              `${designName || 'studio'}-page-${i + 1}`,
              options.format
            );
          }
          notify(
            `Exported ${allPages.length} ${options.format.toUpperCase()} files`,
            'success'
          );
          return;
        }

        await controller.exportWithOptions(designName, options);
        notify(`Exported ${options.format.toUpperCase()}`, 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Export failed.', 'error');
      }
    },
    [designName, notify, stopPlayback, syncActivePageSnapshot]
  );

  const handleCopyClipboard = useCallback(
    async (transparent: boolean) => {
      try {
        await canvasRef.current?.copyCanvasToClipboard(transparent);
        notify('Copied artboard PNG to clipboard', 'success');
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Could not copy image to clipboard.',
          'error'
        );
        throw err;
      }
    },
    [notify]
  );

  // Resolves global timeline time to { pageIdx, localTime, pageDuration }
  const resolveTimelinePosition = useCallback((globalTime: number, list: DesignPage[]) => {
    let cursor = 0;
    for (let i = 0; i < list.length; i++) {
      const dur = list[i].durationSec || 4;
      if (globalTime <= cursor + dur || i === list.length - 1) {
        return {
          pageIdx: i,
          localTime: Math.max(0, Math.min(dur, globalTime - cursor)),
          pageDuration: dur,
        };
      }
      cursor += dur;
    }
    return { pageIdx: 0, localTime: 0, pageDuration: 4 };
  }, []);

  // Scrubber handler (Phase 6)
  const handleScrub = useCallback(
    async (timeSec: number) => {
      setCurrentTime(timeSec);
      const list = pagesRef.current;
      const pos = resolveTimelinePosition(timeSec, list);
      if (pos.pageIdx !== activePageIdxRef.current && canvasRef.current) {
        const synced = syncActivePageSnapshot();
        setActivePageIndex(pos.pageIdx);
        await canvasRef.current.loadCanvasState(synced[pos.pageIdx]);
      }
      canvasRef.current?.previewTimelineAt(pos.localTime, pos.pageDuration, false);
    },
    [resolveTimelinePosition, syncActivePageSnapshot]
  );

  // Timeline Play/Pause (Phase 6)
  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    syncActivePageSnapshot();
    const list = pagesRef.current;
    const total = Math.max(1, list.reduce((s, p) => s + (p.durationSec || 4), 0));
    let startOffset = currentTime >= total - 0.05 ? 0 : currentTime;
    const wallStart = performance.now() - startOffset * 1000;
    let switchingPage = false;

    // Start synced audio tracks
    audioClipsRef.current.forEach((clip) => {
      let player = audioPlayersRef.current.get(clip.id);
      if (!player) {
        player = new Audio(clip.dataUrl);
        audioPlayersRef.current.set(clip.id, player);
      }
      player.volume = clip.volume;
      const targetAudioTime = clip.trimStart + Math.max(0, startOffset - clip.startTime);
      if (targetAudioTime < clip.trimEnd) {
        player.currentTime = targetAudioTime;
        void player.play().catch(() => {});
      }
    });

    setIsPlaying(true);

    const step = () => {
      const elapsed = (performance.now() - wallStart) / 1000;
      if (elapsed >= total) {
        setCurrentTime(0);
        stopPlayback();
        return;
      }

      setCurrentTime(elapsed);

      // Enforce audio trim end
      audioClipsRef.current.forEach((clip) => {
        const player = audioPlayersRef.current.get(clip.id);
        if (player && player.currentTime >= clip.trimEnd) {
          player.pause();
        }
      });

      const pos = resolveTimelinePosition(elapsed, pagesRef.current);
      if (pos.pageIdx !== activePageIdxRef.current && !switchingPage && canvasRef.current) {
        switchingPage = true;
        setActivePageIndex(pos.pageIdx);
        void canvasRef.current
          .loadCanvasState(pagesRef.current[pos.pageIdx])
          .then(() => {
            switchingPage = false;
          });
      } else if (!switchingPage) {
        canvasRef.current?.previewTimelineAt(pos.localTime, pos.pageDuration, true);
      }

      playbackRafRef.current = window.requestAnimationFrame(step);
    };

    playbackRafRef.current = window.requestAnimationFrame(step);
  }, [currentTime, isPlaying, resolveTimelinePosition, stopPlayback, syncActivePageSnapshot]);

  // Phase 6: Export Animated Video (MediaRecorder on live Fabric canvas stream)
  const handleExportVideo = useCallback(async () => {
    const controller = canvasRef.current;
    const canvasEl = controller?.getCanvasElement();
    if (!controller || !canvasEl || typeof MediaRecorder === 'undefined') {
      notify('Video recording is not supported in this browser.', 'error');
      return;
    }

    stopPlayback();
    const allPages = syncActivePageSnapshot();
    const totalSec = Math.max(1, allPages.reduce((s, p) => s + (p.durationSec || 4), 0));

    const mimeCandidates = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    setIsExportingVideo(true);
    setVideoProgress(0);

    try {
      // Load page 0 before recording
      if (activePageIdxRef.current !== 0) {
        setActivePageIndex(0);
        await controller.loadCanvasState(allPages[0]);
      }

      const stream = canvasEl.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 5_000_000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start(100);

      let elapsed = 0;
      const frameMs = 33; // ~30fps real-time recording
      let loadedPage = 0;

      while (elapsed < totalSec) {
        const pos = resolveTimelinePosition(elapsed, allPages);
        if (pos.pageIdx !== loadedPage) {
          loadedPage = pos.pageIdx;
          setActivePageIndex(pos.pageIdx);
          await controller.loadCanvasState(allPages[pos.pageIdx]);
        }
        controller.previewTimelineAt(pos.localTime, pos.pageDuration, true);
        setVideoProgress(Math.min(1, elapsed / totalSec));
        await new Promise((r) => window.setTimeout(r, frameMs));
        elapsed += frameMs / 1000;
      }

      recorder.stop();
      const blob = await donePromise;
      controller.resetTimelinePreview();
      const url = URL.createObjectURL(blob);
      triggerFileDownload(url, designName || 'studio-video', ext);
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
      notify(`Exported animated ${ext.toUpperCase()} video`, 'success');
      setExportOpen(false);
    } catch (err) {
      controller.resetTimelinePreview();
      notify(err instanceof Error ? err.message : 'Video export failed.', 'error');
    } finally {
      setIsExportingVideo(false);
      setVideoProgress(0);
    }
  }, [designName, notify, resolveTimelinePosition, stopPlayback, syncActivePageSnapshot]);

  const handleDirty = useCallback(() => {
    setHasUnsavedChanges(true);
    setJustSaved(false);
  }, []);

  const handleHistoryChange = useCallback((undoable: boolean, redoable: boolean) => {
    setCanUndo(undoable);
    setCanRedo(redoable);
  }, []);

  const handleDimensionsChange = useCallback((w: number, h: number) => {
    setCanvasWidth(w);
    setCanvasHeight(h);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F2F4F7] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <TopBar
        designName={designName}
        onDesignNameChange={(next) => {
          setDesignName(next);
          handleDirty();
        }}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        onResizeCanvas={(w, h, magic) => {
          stopPlayback();
          canvasRef.current?.resizeCanvas(w, h, magic);
          notify(
            magic ? `Magic resized to ${w} × ${h}` : `Resized canvas to ${w} × ${h}`,
            'success'
          );
        }}
        viewSettings={viewSettings}
        onUpdateViewSettings={(patch) =>
          setViewSettings((prev) => ({ ...prev, ...patch }))
        }
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        hasUnsavedChanges={hasUnsavedChanges}
        isSaving={isSaving}
        justSaved={justSaved}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => void canvasRef.current?.undo()}
        onRedo={() => void canvasRef.current?.redo()}
        onNewDesign={handleNewDesign}
        onSaveDesign={() => void handleSaveDesign()}
        onOpenExport={() => setExportOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftToolbar
          canvasWidth={canvasWidth}
          canvasHeight={canvasHeight}
          canvasBackground={canvasBackground}
          hasSelectedImage={selection.kind === 'image'}
          isRemovingBg={isRemovingBg}
          brandKit={brandKit}
          onUpdateBrandKit={handleUpdateBrandKit}
          onAddText={(preset, opts) => canvasRef.current?.addText(preset, opts)}
          onAddShape={(kind) => canvasRef.current?.addShape(kind)}
          onAddFrame={(shape) => canvasRef.current?.addFrame(shape)}
          onUploadImage={(file) => void canvasRef.current?.addImageFromFile(file)}
          onAddImageUrl={(url) => void canvasRef.current?.addImageFromUrl(url)}
          onUploadVideo={(file) => void canvasRef.current?.addVideoFromFile(file)}
          onUploadAudio={handleUploadAudio}
          onChangeBackground={(color) =>
            canvasRef.current?.setCanvasBackground(color)
          }
          onApplyTemplate={(tpl) => void handleApplyTemplate(tpl)}
          onApplyAiLayout={handleApplyAiLayout}
          onRemoveBackground={() => void handleRemoveBackground()}
          onNotify={notify}
        />

        <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <PropertiesBar
            selection={selection}
            brandColors={brandKit.colors}
            customPalette={customPalette}
            isRemovingBg={isRemovingBg}
            onAddCustomPaletteColor={handleAddCustomPaletteColor}
            onUpdateProperty={(prop, val) =>
              canvasRef.current?.updateSelectedProperty(prop, val)
            }
            onApplyGradient={(cfg) => canvasRef.current?.applyFillGradient(cfg)}
            onApplyPattern={(pat, fg, bg) =>
              canvasRef.current?.applyPatternFill(pat, fg, bg)
            }
            onUpdateShadow={(sh) => canvasRef.current?.updateShadow(sh)}
            onSetBlendMode={(mode) => canvasRef.current?.setBlendMode(mode)}
            onSetTextCurve={(amt) => canvasRef.current?.setTextCurve(amt)}
            onApplyImageFilters={(f) => canvasRef.current?.applyImageFilters(f)}
            onCropImage={(preset) => canvasRef.current?.cropSelectedImage(preset)}
            onApplyImageMask={(mask) => canvasRef.current?.applyImageMask(mask)}
            onSetImageCornerRadius={(r) =>
              canvasRef.current?.setImageCornerRadius(r)
            }
            onEditFrameCrop={() => canvasRef.current?.editSelectedFrameCrop()}
            onDetachFramePhoto={() =>
              void canvasRef.current?.detachSelectedFramePhoto()
            }
            onRemoveBackground={() => void handleRemoveBackground()}
            onUpdateAnimation={(anim) =>
              canvasRef.current?.updateSelectedAnimation(anim)
            }
            onUpdateVideoTrim={(s, e, m) =>
              canvasRef.current?.updateVideoTrim(s, e, m)
            }
            onAlign={(dir) => canvasRef.current?.alignSelected(dir)}
            onGroup={() => canvasRef.current?.groupSelected()}
            onUngroup={() => canvasRef.current?.ungroupSelected()}
            onToggleLock={() => canvasRef.current?.toggleLockSelected()}
            onBringForward={() => canvasRef.current?.bringForward()}
            onSendBackward={() => canvasRef.current?.sendBackward()}
            onBringToFront={() => canvasRef.current?.bringToFront()}
            onSendToBack={() => canvasRef.current?.sendToBack()}
            onDuplicate={() => void canvasRef.current?.duplicateSelected()}
            onDelete={() => canvasRef.current?.deleteSelected()}
          />

          <CanvasStage
            ref={canvasRef}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            viewSettings={viewSettings}
            selection={selection}
            onSelectionChange={setSelection}
            onLayersChange={setLayers}
            onBackgroundChange={setCanvasBackground}
            onDimensionsChange={handleDimensionsChange}
            onHistoryChange={handleHistoryChange}
            onDirty={handleDirty}
            onSaveShortcut={() => void handleSaveDesign()}
            onRemoveBackgroundRequest={() => void handleRemoveBackground()}
            onAudioFileDrop={handleUploadAudio}
            onNotify={notify}
          />

          <TimelinePanel
            pages={pages}
            activePageIndex={activePageIndex}
            layers={layers}
            audioClips={audioClips}
            isExpanded={timelineExpanded}
            isPlaying={isPlaying}
            currentTime={currentTime}
            totalDuration={totalDuration}
            onToggleExpanded={() => setTimelineExpanded((prev) => !prev)}
            onSelectPage={(i) => void handleSelectPage(i)}
            onAddPage={() => void handleAddPage()}
            onDuplicatePage={(i) => void handleDuplicatePage(i)}
            onMovePage={handleMovePage}
            onDeletePage={(i) => void handleDeletePage(i)}
            onUpdatePageTiming={handleUpdatePageTiming}
            onTogglePlay={handleTogglePlay}
            onScrub={(t) => void handleScrub(t)}
            onResetPlayhead={() => {
              stopPlayback();
              setCurrentTime(0);
            }}
            onSelectLayer={(idx) => canvasRef.current?.selectLayerByIndex(idx)}
            onUpdateLayerAnimation={(idx, anim) =>
              canvasRef.current?.updateLayerAnimationByIndex(idx, anim)
            }
            onUpdateAudioClip={(id, patch) => {
              setAudioClips((prev) =>
                prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
              );
              handleDirty();
            }}
            onDeleteAudioClip={(id) => {
              const p = audioPlayersRef.current.get(id);
              if (p) {
                p.pause();
                audioPlayersRef.current.delete(id);
              }
              setAudioClips((prev) => prev.filter((c) => c.id !== id));
              handleDirty();
            }}
            onOpenExportVideo={() => setExportOpen(true)}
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
          onToggleLayerLock={(idx) =>
            canvasRef.current?.toggleLayerLockByIndex(idx)
          }
          onDeleteLayer={(idx) => canvasRef.current?.deleteLayerByIndex(idx)}
        />
      </div>

      <ExportModal
        open={exportOpen}
        designName={designName}
        pageCount={pages.length}
        hasSelection={selection.kind !== 'none'}
        isExportingVideo={isExportingVideo}
        videoProgress={videoProgress}
        onClose={() => setExportOpen(false)}
        onExportImageOrDoc={handleExportWithOptions}
        onCopyClipboard={handleCopyClipboard}
        onExportVideo={handleExportVideo}
      />

      <Toast toast={toast} />
    </div>
  );
}
