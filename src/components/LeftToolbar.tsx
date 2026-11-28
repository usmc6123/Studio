import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  ImagePlus,
  LayoutTemplate,
  Loader2,
  Music,
  Palette,
  Plus,
  Scissors,
  Search,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { CURATED_STOCK_PACK, EXPANDED_FONT_FAMILIES } from '../data/presets';
import { STUDIO_TEMPLATES } from '../data/templates';
import {
  generateAiArtwork,
  generateDesignFromDescription,
  generateMagicWrite,
  searchStockPhotos,
} from '../services/aiService';
import type {
  AiDesignLayoutResult,
  AiMagicWriteResult,
  BrandKit,
  DragPayload,
  FrameShapeKind,
  ShapeKind,
  StockPhotoItem,
  StudioTemplate,
} from '../types/design';
import { BACKGROUND_SWATCHES, readAndOptimizeImageFile } from '../utils/canvasHelpers';
import { GeminiPresetsPanel } from './GeminiPresetsPanel';

export type LeftRailTab =
  | 'elements'
  | 'text'
  | 'presets'
  | 'ai'
  | 'uploads'
  | 'photos'
  | 'templates'
  | 'brand';

interface LeftToolbarProps {
  canvasWidth: number;
  canvasHeight: number;
  canvasBackground: string;
  hasSelectedImage: boolean;
  isRemovingBg: boolean;
  brandKit: BrandKit;
  onUpdateBrandKit: (next: BrandKit) => void;
  onAddText: (
    preset: 'heading' | 'subheading' | 'body' | 'curved',
    options?: { text?: string; fontFamily?: string; fill?: string }
  ) => void;
  onAddShape: (kind: ShapeKind) => void;
  onAddFrame: (shape: FrameShapeKind) => void;
  onUploadImage: (file: File) => void;
  onAddImageUrl: (url: string) => void;
  onUploadVideo: (file: File) => void;
  onUploadAudio: (file: File) => void;
  onChangeBackground: (color: string) => void;
  onApplyTemplate: (template: StudioTemplate) => void;
  onApplyAiLayout: (layout: AiDesignLayoutResult) => void;
  onRemoveBackground: () => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

const RAIL_ITEMS: Array<{
  id: LeftRailTab;
  label: string;
  title?: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'elements', label: 'Elements', Icon: Shapes },
  { id: 'text', label: 'Text', Icon: Type },
  {
    id: 'presets',
    label: 'Presets',
    title: 'Gemini Presets — launch in gemini.google.com',
    Icon: Wand2,
  },
  { id: 'ai', label: 'AI Studio', title: 'In-App AI Studio (1-click auto-insert)', Icon: Sparkles },
  { id: 'uploads', label: 'Uploads', Icon: Upload },
  { id: 'photos', label: 'Photos', Icon: Camera },
  { id: 'templates', label: 'Templates', Icon: LayoutTemplate },
  { id: 'brand', label: 'Brand', Icon: Palette },
];

const SHAPE_BUTTONS: Array<{
  kind: ShapeKind;
  label: string;
  svg: React.ReactNode;
}> = [
  {
    kind: 'rect',
    label: 'Rect',
    svg: <rect x="4" y="6" width="20" height="16" fill="currentColor" />,
  },
  {
    kind: 'rounded-rect',
    label: 'Rounded',
    svg: <rect x="4" y="6" width="20" height="16" rx="5" fill="currentColor" />,
  },
  {
    kind: 'circle',
    label: 'Circle',
    svg: <circle cx="14" cy="14" r="9" fill="currentColor" />,
  },
  {
    kind: 'line',
    label: 'Line',
    svg: (
      <line
        x1="4"
        y1="20"
        x2="24"
        y2="8"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    ),
  },
  {
    kind: 'arrow',
    label: 'Arrow',
    svg: (
      <path
        d="M4 11H16V7L24 14L16 21V17H4V11Z"
        fill="currentColor"
      />
    ),
  },
  {
    kind: 'triangle',
    label: 'Triangle',
    svg: <polygon points="14,5 24,22 4,22" fill="currentColor" />,
  },
  {
    kind: 'polygon',
    label: 'Hexagon',
    svg: <polygon points="14,4 23,9 23,19 14,24 5,19 5,9" fill="currentColor" />,
  },
  {
    kind: 'star',
    label: 'Star',
    svg: (
      <polygon
        points="14,3 17,10 25,11 19,16 21,24 14,20 7,24 9,16 3,11 11,10"
        fill="currentColor"
      />
    ),
  },
  {
    kind: 'speech-bubble',
    label: 'Bubble',
    svg: (
      <path
        d="M5 6H23C24.1 6 25 6.9 25 8V18C25 19.1 24.1 20 23 20H13L8 24V20H5C3.9 20 3 19.1 3 18V8C3 6.9 3.9 6 5 6Z"
        fill="currentColor"
      />
    ),
  },
];

const FRAME_BUTTONS: Array<{ kind: FrameShapeKind; label: string }> = [
  { kind: 'circle', label: 'Circle' },
  { kind: 'rounded', label: 'Card' },
  { kind: 'arch', label: 'Arch' },
  { kind: 'star', label: 'Star' },
  { kind: 'hex', label: 'Hex' },
];

interface UploadedImageItem {
  id: string;
  name: string;
  dataUrl: string;
}

const UPLOADS_STORAGE_KEY = 'studio.uploads.v1';

function loadSavedUploads(): UploadedImageItem[] {
  try {
    const raw = window.localStorage.getItem(UPLOADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UploadedImageItem =>
        Boolean(item && typeof item.id === 'string' && typeof item.dataUrl === 'string')
    );
  } catch {
    return [];
  }
}

function saveUploads(items: UploadedImageItem[]): void {
  try {
    window.localStorage.setItem(UPLOADS_STORAGE_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // Ignore localStorage quota exceeded; in-memory uploads remain active for the session
  }
}

function startStudioDrag(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData('application/x-studio-drag', JSON.stringify(payload));
  if (payload.kind === 'image-url' || payload.kind === 'brand-logo') {
    e.dataTransfer.setData('application/x-studio-photo', '1');
  }
  e.dataTransfer.effectAllowed = 'copy';
}

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  canvasWidth,
  canvasHeight,
  canvasBackground,
  hasSelectedImage,
  isRemovingBg,
  brandKit,
  onUpdateBrandKit,
  onAddText,
  onAddShape,
  onAddFrame,
  onUploadImage,
  onAddImageUrl,
  onUploadVideo,
  onUploadAudio,
  onChangeBackground,
  onApplyTemplate,
  onApplyAiLayout,
  onRemoveBackground,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<LeftRailTab>('elements');
  const [drawerOpen, setDrawerOpen] = useState(true);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImageItem[]>(() =>
    loadSavedUploads()
  );

  const handleUploadImageFiles = async (files: FileList | File[]) => {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const added: UploadedImageItem[] = [];
    for (const file of imageFiles) {
      try {
        const dataUrl = await readAndOptimizeImageFile(file);
        added.push({
          id: `up-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name || 'Uploaded image',
          dataUrl,
        });
      } catch {
        onNotify(`Could not read "${file.name}"`, 'error');
      }
    }

    if (added.length > 0) {
      setUploadedImages((prev) => {
        const next = [...added, ...prev].slice(0, 24);
        saveUploads(next);
        return next;
      });
      onNotify(
        added.length === 1
          ? 'Uploaded — drag onto any frame or click to place'
          : `${added.length} photos uploaded — drag onto any frame`,
        'success'
      );
    }
  };

  const handleDeleteUploadedImage = (id: string) => {
    setUploadedImages((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveUploads(next);
      return next;
    });
  };

  // AI Studio state
  const [aiImagePrompt, setAiImagePrompt] = useState('');
  const [aiImageStyle, setAiImageStyle] = useState('editorial illustration');
  const [aiImageRatio, setAiImageRatio] = useState<'1:1' | '16:9' | '4:3' | '3:4'>('1:1');
  const [isGenImage, setIsGenImage] = useState(false);

  const [magicPrompt, setMagicPrompt] = useState('');
  const [magicTone, setMagicTone] = useState('modern');
  const [isMagicWriting, setIsMagicWriting] = useState(false);
  const [magicResult, setMagicResult] = useState<AiMagicWriteResult | null>(null);

  const [designPrompt, setDesignPrompt] = useState('');
  const [isGeneratingDesign, setIsGeneratingDesign] = useState(false);

  // Stock photos state
  const [stockQuery, setStockQuery] = useState('');
  const [stockItems, setStockItems] = useState<StockPhotoItem[]>(CURATED_STOCK_PACK);
  const [stockProvider, setStockProvider] = useState<'pexels' | 'unsplash' | 'curated'>('curated');
  const [isSearchingStock, setIsSearchingStock] = useState(false);

  // Templates filter
  const [templateCat, setTemplateCat] = useState<string>('All');
  const [newBrandColor, setNewBrandColor] = useState('#6366F1');

  const filteredTemplates = useMemo(() => {
    if (templateCat === 'All') return STUDIO_TEMPLATES;
    return STUDIO_TEMPLATES.filter((t) => t.category === templateCat);
  }, [templateCat]);

  const handleStockSearch = async (queryText: string) => {
    setIsSearchingStock(true);
    try {
      const result = await searchStockPhotos(queryText || 'minimal design');
      setStockProvider(result.provider);
      if (result.items.length > 0) {
        setStockItems(result.items);
      } else {
        const q = queryText.trim().toLowerCase();
        const filtered = q
          ? CURATED_STOCK_PACK.filter((item) =>
              item.title.toLowerCase().includes(q)
            )
          : CURATED_STOCK_PACK;
        setStockItems(filtered.length > 0 ? filtered : CURATED_STOCK_PACK);
      }
    } finally {
      setIsSearchingStock(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'photos' && stockProvider === 'curated' && !stockQuery) {
      void handleStockSearch('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleGenerateAiImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiImagePrompt.trim()) return;
    setIsGenImage(true);
    try {
      const res = await generateAiArtwork(aiImagePrompt.trim(), aiImageStyle, aiImageRatio);
      onAddImageUrl(res.dataUrl);
      onNotify('AI artwork added to artboard', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'AI generation failed.', 'error');
    } finally {
      setIsGenImage(false);
    }
  };

  const handleMagicWriteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magicPrompt.trim()) return;
    setIsMagicWriting(true);
    try {
      const res = await generateMagicWrite(magicPrompt.trim(), magicTone);
      setMagicResult(res);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Magic Write failed.', 'error');
    } finally {
      setIsMagicWriting(false);
    }
  };

  const handleDescribeDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!designPrompt.trim()) return;
    setIsGeneratingDesign(true);
    try {
      const layout = await generateDesignFromDescription(
        designPrompt.trim(),
        canvasWidth,
        canvasHeight
      );
      onApplyAiLayout(layout);
      onNotify(`Generated "${layout.name || 'AI Layout'}"`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not generate design.', 'error');
    } finally {
      setIsGeneratingDesign(false);
    }
  };

  const handleBrandLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndOptimizeImageFile(file, 640);
      onUpdateBrandKit({ ...brandKit, logoDataUrl: dataUrl });
      onNotify('Brand logo saved', 'success');
    } catch {
      onNotify('Could not read logo image.', 'error');
    }
  };

  return (
    <aside className="flex shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 select-none z-20">
      {/* Compact Icon Rail */}
      <nav
        aria-label="Studio tools"
        className="w-[64px] shrink-0 border-r border-slate-100 dark:border-slate-800 flex flex-col items-center py-2.5 gap-1 bg-slate-50/70 dark:bg-slate-950/60"
      >
        {RAIL_ITEMS.map(({ id, label, title, Icon }) => {
          const active = activeTab === id && drawerOpen;
          return (
            <button
              key={id}
              type="button"
              title={title || label}
              onClick={() => {
                if (activeTab === id && drawerOpen) {
                  setDrawerOpen(false);
                } else {
                  setActiveTab(id);
                  setDrawerOpen(true);
                }
              }}
              className={`w-12 py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                active
                  ? id === 'presets'
                    ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium leading-none">{label}</span>
            </button>
          );
        })}

        <div className="mt-auto pt-2">
          <button
            type="button"
            title={drawerOpen ? 'Collapse tool drawer' : 'Expand tool drawer'}
            aria-label={drawerOpen ? 'Collapse tool drawer' : 'Expand tool drawer'}
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {drawerOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </nav>

      {/* Expandable Tool Drawer */}
      {drawerOpen && (
        <div
          className={`${
            activeTab === 'presets'
              ? 'w-[344px] overflow-hidden'
              : 'w-[268px] overflow-y-auto studio-scroll'
          } shrink-0 flex flex-col transition-[width] duration-200 ease-out`}
        >
          {/* GEMINI PRESETS TAB (Zero-cost gemini.google.com launcher) */}
          {activeTab === 'presets' && (
            <GeminiPresetsPanel
              onSwitchToInAppAi={() => setActiveTab('ai')}
              onNotify={onNotify}
            />
          )}

          {/* 1. ELEMENTS TAB */}
          {activeTab === 'elements' && (
            <>
              <section className="p-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Shapes
                  </h2>
                  <span className="text-[11px] text-slate-400">Click or drag</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {SHAPE_BUTTONS.map(({ kind, label, svg }) => (
                    <button
                      key={kind}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        startStudioDrag(e, { kind: 'shape', value: kind, label })
                      }
                      onClick={() => onAddShape(kind)}
                      title={`Add ${label} (click or drag to canvas)`}
                      className="flex flex-col items-center justify-center gap-1.5 py-2.5 px-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/50 hover:border-indigo-300 dark:hover:border-indigo-600 transition-all cursor-pointer group"
                    >
                      <svg
                        width="26"
                        height="26"
                        viewBox="0 0 28 28"
                        className="text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform"
                        aria-hidden="true"
                      >
                        {svg}
                      </svg>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="p-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Photo Frames
                  </h2>
                  <span className="text-[11px] text-slate-400">Drop photo inside</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2.5 leading-snug">
                  Place a frame, then drag any photo onto it to fill & clip automatically.
                </p>

                <div className="grid grid-cols-5 gap-1.5">
                  {FRAME_BUTTONS.map(({ kind, label }) => (
                    <button
                      key={kind}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        startStudioDrag(e, { kind: 'frame', value: kind, label })
                      }
                      onClick={() => onAddFrame(kind)}
                      title={`Add ${label} photo frame`}
                      className="flex flex-col items-center gap-1 py-2 px-1 rounded-lg border border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
                    >
                      <div
                        className={`w-6 h-6 bg-indigo-200/80 dark:bg-indigo-800/80 border border-indigo-400 dark:border-indigo-500 ${
                          kind === 'circle'
                            ? 'rounded-full'
                            : kind === 'arch'
                              ? 'rounded-t-full'
                              : kind === 'rounded'
                                ? 'rounded-md'
                                : 'rounded-xs'
                        }`}
                      />
                      <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Artboard Color
                  </h2>
                  <span className="font-mono text-[11px] text-slate-400 uppercase tabular-nums">
                    {canvasBackground}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 mb-3">
                  {BACKGROUND_SWATCHES.map((swatch) => {
                    const isSelected =
                      canvasBackground.toLowerCase() === swatch.value.toLowerCase();
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        title={swatch.label}
                        onClick={() => onChangeBackground(swatch.value)}
                        className={`h-8 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-indigo-600 ring-offset-1 dark:ring-offset-slate-900 border-slate-300'
                            : 'border-slate-200 dark:border-slate-700 hover:scale-[1.04]'
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    );
                  })}
                </div>

                <label className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Custom background
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-5 h-5 rounded-md border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: canvasBackground }}
                    />
                    <input
                      type="color"
                      value={canvasBackground.startsWith('#') ? canvasBackground : '#FFFFFF'}
                      onChange={(e) => onChangeBackground(e.target.value)}
                      className="sr-only"
                    />
                  </div>
                </label>
              </section>
            </>
          )}

          {/* 2. TEXT TAB */}
          {activeTab === 'text' && (
            <div className="p-4 space-y-4">
              <div>
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
                  Text Styles
                </h2>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      startStudioDrag(e, { kind: 'text', value: 'heading' })
                    }
                    onClick={() => onAddText('heading')}
                    className="w-full text-left px-3 py-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 hover:border-indigo-300 transition-all cursor-pointer"
                  >
                    <span className="block font-[family-name:var(--font-sans)] text-[18px] font-bold text-slate-900 dark:text-white leading-tight">
                      Add a heading
                    </span>
                  </button>

                  <button
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      startStudioDrag(e, { kind: 'text', value: 'subheading' })
                    }
                    onClick={() => onAddText('subheading')}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 hover:border-indigo-300 transition-all cursor-pointer"
                  >
                    <span className="block text-[14px] font-semibold text-slate-700 dark:text-slate-200">
                      Add a subheading
                    </span>
                  </button>

                  <button
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      startStudioDrag(e, { kind: 'text', value: 'body' })
                    }
                    onClick={() => onAddText('body')}
                    className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-indigo-50/60 dark:hover:bg-indigo-950/50 hover:border-indigo-300 transition-all cursor-pointer"
                  >
                    <span className="block text-xs text-slate-600 dark:text-slate-300">
                      Add body text
                    </span>
                  </button>

                  <button
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      startStudioDrag(e, { kind: 'text', value: 'curved' })
                    }
                    onClick={() => onAddText('curved')}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/40 hover:bg-indigo-50 dark:hover:bg-indigo-950/70 transition-all cursor-pointer"
                  >
                    <span className="block text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                      Curved Arc Text
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Adjust bend angle in the top properties bar
                    </span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Curated Font Pairings
                </h3>
                <div className="space-y-2">
                  {[
                    { title: 'Editorial Serif', font: 'Playfair Display', sample: 'Timeless Form' },
                    { title: 'Bold Poster', font: 'Archivo Black', sample: 'IMPACT NOW' },
                    { title: 'Handwritten Script', font: 'Caveat', sample: 'Studio Notes' },
                    { title: 'Modern Mono', font: 'JetBrains Mono', sample: 'EDITION 04' },
                  ].map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() =>
                        onAddText('heading', {
                          text: item.sample,
                          fontFamily: item.font,
                        })
                      }
                      className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600 bg-white dark:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <span
                        className="block text-base text-slate-900 dark:text-white leading-tight"
                        style={{ fontFamily: item.font }}
                      >
                        {item.sample}
                      </span>
                      <span className="block text-[10px] text-slate-400 mt-0.5">
                        {item.font}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. AI STUDIO TAB (In-App API 1-Click Generation) */}
          {activeTab === 'ai' && (
            <div className="p-4 space-y-5">
              {/* Quick cross-link to zero-cost Gemini Presets launcher */}
              <button
                type="button"
                onClick={() => setActiveTab('presets')}
                className="w-full px-2.5 py-2 rounded-xl border border-indigo-200/80 dark:border-indigo-800/80 bg-indigo-50/60 dark:bg-indigo-950/40 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-semibold text-indigo-800 dark:text-indigo-200">
                    Prefer your own Gemini account?
                  </span>
                  <span className="block text-[10px] text-indigo-600/90 dark:text-indigo-400 truncate">
                    Open Gemini Presets (zero API cost)
                  </span>
                </div>
                <Wand2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              </button>

              {/* AI Image Generator */}
              <section>
                <div className="flex items-center gap-1.5 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                    AI Image Generator
                  </h2>
                </div>
                <form onSubmit={handleGenerateAiImage} className="space-y-2">
                  <textarea
                    rows={2}
                    value={aiImagePrompt}
                    onChange={(e) => setAiImagePrompt(e.target.value)}
                    placeholder="e.g., Minimalist mountain sunrise badge with warm coral gradients"
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      value={aiImageStyle}
                      onChange={(e) => setAiImageStyle(e.target.value)}
                      className="px-2 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <option value="editorial illustration">Editorial</option>
                      <option value="minimal geometric">Geometric</option>
                      <option value="botanical organic">Botanical</option>
                      <option value="modern icon emblem">Emblem</option>
                    </select>
                    <select
                      value={aiImageRatio}
                      onChange={(e) =>
                        setAiImageRatio(e.target.value as '1:1' | '16:9' | '4:3' | '3:4')
                      }
                      className="px-2 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <option value="1:1">1:1 Square</option>
                      <option value="16:9">16:9 Wide</option>
                      <option value="4:3">4:3 Card</option>
                      <option value="3:4">3:4 Poster</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={isGenImage || !aiImagePrompt.trim()}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isGenImage ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Generating…
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5" />
                        Generate & Place
                      </>
                    )}
                  </button>
                </form>
              </section>

              {/* Magic Write */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 mb-2">
                  <Wand2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                    Magic Write
                  </h2>
                </div>
                <form onSubmit={handleMagicWriteSubmit} className="space-y-2">
                  <input
                    type="text"
                    value={magicPrompt}
                    onChange={(e) => setMagicPrompt(e.target.value)}
                    placeholder="Topic: e.g., Coffee shop weekend opening"
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={magicTone}
                      onChange={(e) => setMagicTone(e.target.value)}
                      className="flex-1 px-2 py-1.5 text-[11px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      <option value="modern">Modern</option>
                      <option value="bold">Bold</option>
                      <option value="playful">Playful</option>
                      <option value="editorial">Editorial</option>
                      <option value="luxury">Minimal Luxury</option>
                    </select>
                    <button
                      type="submit"
                      disabled={isMagicWriting || !magicPrompt.trim()}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {isMagicWriting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        'Write'
                      )}
                    </button>
                  </div>
                </form>

                {magicResult && (
                  <div className="mt-2.5 space-y-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => onAddText('heading', { text: magicResult.headline })}
                      className="w-full text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 hover:border-indigo-400 transition-colors cursor-pointer"
                    >
                      <span className="block text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                        Insert Headline
                      </span>
                      <span className="block text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                        {magicResult.headline}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAddText('subheading', { text: magicResult.subheading })
                      }
                      className="w-full text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 hover:border-indigo-400 transition-colors cursor-pointer"
                    >
                      <span className="block text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                        Insert Subheading
                      </span>
                      <span className="block text-xs text-slate-700 dark:text-slate-200 mt-0.5">
                        {magicResult.subheading}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddText('body', { text: magicResult.body })}
                      className="w-full text-left p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 hover:border-indigo-400 transition-colors cursor-pointer"
                    >
                      <span className="block text-[10px] font-medium text-indigo-600 dark:text-indigo-400">
                        Insert Body Copy
                      </span>
                      <span className="block text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                        {magicResult.body}
                      </span>
                    </button>
                  </div>
                )}
              </section>

              {/* Describe a Design */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Describe a Design
                </h2>
                <form onSubmit={handleDescribeDesign} className="space-y-2">
                  <textarea
                    rows={2}
                    value={designPrompt}
                    onChange={(e) => setDesignPrompt(e.target.value)}
                    placeholder="e.g., Dark emerald launch poster for a wireless synthesizer with gold accents"
                    className="w-full px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                  <button
                    type="submit"
                    disabled={isGeneratingDesign || !designPrompt.trim()}
                    className="w-full py-2 px-3 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 disabled:opacity-50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isGeneratingDesign ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Building layout…
                      </>
                    ) : (
                      'Generate Starting Layout'
                    )}
                  </button>
                </form>
              </section>

              {/* AI Background Remover */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-1.5">
                  AI Background Remover
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2 leading-snug">
                  Select any uploaded photo on the canvas to isolate the subject cleanly.
                </p>
                <button
                  type="button"
                  disabled={!hasSelectedImage || isRemovingBg}
                  onClick={onRemoveBackground}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isRemovingBg ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Removing background…
                    </>
                  ) : (
                    <>
                      <Scissors className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      Remove Selected Photo BG
                    </>
                  )}
                </button>
              </section>
            </div>
          )}

          {/* 4. UPLOADS & MEDIA TAB (Images, Video, Audio) */}
          {activeTab === 'uploads' && (
            <div className="p-4 space-y-4">
              <input
                ref={imageInputRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void handleUploadImageFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadVideo(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/wav,audio/ogg,audio/mp4"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadAudio(f);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(false);
                  const files = Array.from(e.dataTransfer.files || []);
                  if (files.length === 0) return;
                  const imgs = files.filter((f) => f.type.startsWith('image/'));
                  if (imgs.length > 0) {
                    void handleUploadImageFiles(imgs);
                  }
                  for (const f of files) {
                    if (f.type.startsWith('video/')) onUploadVideo(f);
                    else if (f.type.startsWith('audio/')) onUploadAudio(f);
                  }
                }}
                className={`w-full py-5 px-3 rounded-xl border border-dashed flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer ${
                  isDraggingFile
                    ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/50'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-indigo-400'
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Upload photos from device
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    PNG, JPG, WebP, SVG · Drag onto frames
                  </span>
                </div>
              </button>

              {uploadedImages.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Your Photos ({uploadedImages.length})
                    </span>
                    <span>Drag onto frame</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {uploadedImages.map((item) => (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) =>
                          startStudioDrag(e, {
                            kind: 'image-url',
                            value: item.dataUrl,
                            label: item.name,
                          })
                        }
                        onClick={() => onAddImageUrl(item.dataUrl)}
                        title={`${item.name} — drag onto a frame or click to add`}
                        className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-grab active:cursor-grabbing"
                      >
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          draggable={false}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200 pointer-events-none"
                        />
                        <button
                          type="button"
                          title="Remove from uploads"
                          aria-label={`Remove ${item.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUploadedImage(item.id);
                          }}
                          className="absolute top-1 right-1 p-1 rounded-md bg-slate-900/70 text-white opacity-0 group-hover:opacity-100 hover:bg-rose-600 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Video & Audio Clips
                </h2>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <Film className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Import video clip
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      MP4 / WebM · Plays & trims on canvas
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <Music className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                      Import audio track
                    </span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                      MP3 / WAV · Syncs with timeline
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* 5. STOCK PHOTOS TAB (Phase 3) */}
          {activeTab === 'photos' && (
            <div className="p-4 flex flex-col gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleStockSearch(stockQuery);
                }}
                className="relative"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={stockQuery}
                  onChange={(e) => setStockQuery(e.target.value)}
                  placeholder="Search Pexels / Unsplash / Studio…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </form>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  {stockProvider === 'pexels'
                    ? 'Pexels Stock'
                    : stockProvider === 'unsplash'
                      ? 'Unsplash Stock'
                      : 'Studio Curated Pack'}
                </span>
                <span>Drag onto canvas or frame</span>
              </div>

              {isSearchingStock ? (
                <div className="py-10 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {stockItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      draggable
                      onDragStart={(e) =>
                        startStudioDrag(e, {
                          kind: 'image-url',
                          value: item.fullUrl,
                          label: item.title,
                        })
                      }
                      onClick={() => onAddImageUrl(item.fullUrl)}
                      title={`${item.title} by ${item.author} — click or drag`}
                      className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 cursor-pointer"
                    >
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity text-left">
                        <span className="block text-[10px] font-medium text-white truncate">
                          {item.title}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {stockProvider === 'curated' && (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                  Tip: Set PEXELS_API_KEY or UNSPLASH_ACCESS_KEY on your server to enable live stock photography search.
                </p>
              )}
            </div>
          )}

          {/* 6. TEMPLATES TAB (Phase 4 — 12 built-in editable templates) */}
          {activeTab === 'templates' && (
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap gap-1">
                {['All', 'Social', 'Poster', 'YouTube', 'Business', 'Marketing', 'Editorial'].map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateCat(cat)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        templateCat === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onApplyTemplate(tpl)}
                    className="group text-left rounded-xl border border-slate-200/90 dark:border-slate-700 overflow-hidden hover:border-indigo-400 dark:hover:border-indigo-500 transition-all cursor-pointer bg-white dark:bg-slate-800/60"
                  >
                    <div
                      className="h-24 p-3 flex flex-col justify-between relative overflow-hidden"
                      style={{ backgroundColor: tpl.backgroundColor }}
                    >
                      <div
                        className="w-16 h-16 rounded-full opacity-25 absolute -right-4 -bottom-4"
                        style={{ backgroundColor: tpl.accentColor }}
                      />
                      <span
                        className="text-[10px] font-mono uppercase tracking-wider opacity-75"
                        style={{
                          color:
                            tpl.backgroundColor === '#FFFFFF' ||
                            tpl.backgroundColor === '#FAF8F5' ||
                            tpl.backgroundColor === '#F3EFE6' ||
                            tpl.backgroundColor === '#EEF2FF' ||
                            tpl.backgroundColor === '#FFFBEB' ||
                            tpl.backgroundColor === '#F8FAFC'
                              ? '#334155'
                              : '#E2E8F0',
                        }}
                      >
                        {tpl.category} · {tpl.width}×{tpl.height}
                      </span>
                      <span
                        className="text-sm font-bold leading-tight relative z-10"
                        style={{
                          color:
                            tpl.backgroundColor === '#FFFFFF' ||
                            tpl.backgroundColor === '#FAF8F5' ||
                            tpl.backgroundColor === '#F3EFE6' ||
                            tpl.backgroundColor === '#EEF2FF' ||
                            tpl.backgroundColor === '#FFFBEB' ||
                            tpl.backgroundColor === '#F8FAFC'
                              ? '#0F172A'
                              : '#FFFFFF',
                        }}
                      >
                        {tpl.name}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 7. BRAND KIT TAB (Phase 4) */}
          {activeTab === 'brand' && (
            <div className="p-4 space-y-5">
              <section>
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Brand Logo
                </h2>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleBrandLogoUpload}
                  className="hidden"
                />
                {brandKit.logoDataUrl ? (
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 space-y-2">
                    <div
                      draggable
                      onDragStart={(e) =>
                        startStudioDrag(e, {
                          kind: 'brand-logo',
                          value: brandKit.logoDataUrl!,
                          label: 'Brand Logo',
                        })
                      }
                      onClick={() => onAddImageUrl(brandKit.logoDataUrl!)}
                      title="Click or drag logo onto canvas"
                      className="h-20 rounded-lg studio-checkerboard flex items-center justify-center p-2 cursor-pointer"
                    >
                      <img
                        src={brandKit.logoDataUrl}
                        alt="Saved brand logo"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onAddImageUrl(brandKit.logoDataUrl!)}
                        className="flex-1 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer"
                      >
                        Add to canvas
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBrandKit({ ...brandKit, logoDataUrl: null })
                        }
                        title="Remove logo"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="w-full py-4 px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    Upload brand logo
                  </button>
                )}
              </section>

              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                  Brand Colors
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                  Click any swatch to set artboard background or save your brand palette.
                </p>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {brandKit.colors.map((c, idx) => (
                    <div key={`${c}-${idx}`} className="relative group">
                      <button
                        type="button"
                        title={`Apply ${c} to artboard`}
                        onClick={() => onChangeBackground(c)}
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs cursor-pointer hover:scale-105 transition-transform"
                        style={{ backgroundColor: c }}
                      />
                      {brandKit.colors.length > 1 && (
                        <button
                          type="button"
                          title="Remove color"
                          onClick={() =>
                            onUpdateBrandKit({
                              ...brandKit,
                              colors: brandKit.colors.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-900 text-white text-[10px] hidden group-hover:flex items-center justify-center cursor-pointer"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newBrandColor}
                    onChange={(e) => setNewBrandColor(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!brandKit.colors.includes(newBrandColor)) {
                        onUpdateBrandKit({
                          ...brandKit,
                          colors: [...brandKit.colors, newBrandColor],
                        });
                      }
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add brand color
                  </button>
                </div>
              </section>

              <section className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Brand Fonts
                </h2>
                {(
                  [
                    { key: 'heading', label: 'Heading', preset: 'heading' },
                    { key: 'subheading', label: 'Subheading', preset: 'subheading' },
                    { key: 'body', label: 'Body', preset: 'body' },
                  ] as const
                ).map(({ key, label, preset }) => (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {label}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onAddText(preset, {
                            fontFamily: brandKit.fonts[key],
                            fill: brandKit.colors[0],
                          })
                        }
                        className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Insert
                      </button>
                    </div>
                    <select
                      value={brandKit.fonts[key]}
                      onChange={(e) =>
                        onUpdateBrandKit({
                          ...brandKit,
                          fonts: { ...brandKit.fonts, [key]: e.target.value },
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    >
                      {EXPANDED_FONT_FAMILIES.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </section>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
