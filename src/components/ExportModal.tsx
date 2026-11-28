import React, { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  Film,
  Loader2,
  X,
} from 'lucide-react';
import type { ExportFormat, ExportOptions, ExportScope } from '../types/design';

interface ExportModalProps {
  open: boolean;
  designName: string;
  pageCount: number;
  hasSelection: boolean;
  isExportingVideo: boolean;
  videoProgress: number;
  onClose: () => void;
  onExportImageOrDoc: (options: ExportOptions) => Promise<void>;
  onCopyClipboard: (transparent: boolean) => Promise<void>;
  onExportVideo: () => Promise<void>;
}

const FORMATS: Array<{ value: ExportFormat; label: string; desc: string }> = [
  { value: 'png', label: 'PNG', desc: 'Crisp lossless, transparency' },
  { value: 'jpeg', label: 'JPG', desc: 'Smaller photo file' },
  { value: 'webp', label: 'WebP', desc: 'Modern web optimized' },
  { value: 'svg', label: 'SVG', desc: 'Scalable vector graphics' },
  { value: 'pdf', label: 'PDF', desc: 'Print & multi-page document' },
];

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  designName,
  pageCount,
  hasSelection,
  isExportingVideo,
  videoProgress,
  onClose,
  onExportImageOrDoc,
  onCopyClipboard,
  onExportVideo,
}) => {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState<1 | 2 | 3>(2);
  const [quality, setQuality] = useState<number>(0.92);
  const [transparentBackground, setTransparentBackground] = useState<boolean>(false);
  const [scope, setScope] = useState<ExportScope>('current');
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const supportsTransparency = format === 'png' || format === 'webp' || format === 'svg';
  const supportsQuality = format === 'jpeg' || format === 'webp';

  const handleRunExport = async () => {
    setIsExporting(true);
    try {
      await onExportImageOrDoc({
        format,
        scale,
        quality,
        transparentBackground: supportsTransparency ? transparentBackground : false,
        scope,
      });
      onClose();
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await onCopyClipboard(transparentBackground);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Notification handled by parent
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export design"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Export Design
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate max-w-[300px]">
              {designName || 'Untitled Design'} · {pageCount}{' '}
              {pageCount === 1 ? 'page' : 'pages'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* File Format Picker */}
          <div>
            <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Format
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFormat(f.value)}
                  className={`py-2 px-1 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    format === f.value
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              {FORMATS.find((f) => f.value === format)?.desc}
            </p>
          </div>

          {/* Scope */}
          <div>
            <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
              Range
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'current', label: 'Current page', disabled: false },
                  { id: 'all', label: `All pages (${pageCount})`, disabled: pageCount < 2 },
                  { id: 'selection', label: 'Selection only', disabled: !hasSelection || format === 'pdf' || format === 'svg' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => setScope(item.id)}
                  className={`py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    scope === item.id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scale & Quality */}
          {format !== 'svg' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                  Resolution Scale
                </span>
                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {([1, 2, 3] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScale(s)}
                      className={`py-1 text-xs font-mono font-semibold rounded-md cursor-pointer ${
                        scale === s
                          ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              {supportsQuality && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Quality
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {Math.round(quality * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1}
                    step={0.02}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer mt-1"
                  />
                </div>
              )}
            </div>
          )}

          {/* Transparent Background Toggle */}
          {supportsTransparency && (
            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 cursor-pointer">
              <div>
                <span className="block text-xs font-medium text-slate-800 dark:text-slate-100">
                  Transparent background
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Omit solid artboard background fill
                </span>
              </div>
              <input
                type="checkbox"
                checked={transparentBackground}
                onChange={(e) => setTransparentBackground(e.target.checked)}
                className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
              />
            </label>
          )}

          {/* Primary Download & Copy Actions */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={isExporting || isExportingVideo}
              onClick={() => void handleRunExport()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Exporting…
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download {format.toUpperCase()}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy()}
              title="Copy current artboard PNG to clipboard"
              className="py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  Copy PNG
                </>
              )}
            </button>
          </div>

          {/* Phase 6: Video Export Section */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Export Animated Video
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Renders animations, video clips & pages to WebM / MP4
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={isExportingVideo || isExporting}
              onClick={() => void onExportVideo()}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isExportingVideo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Rendering video ({Math.round(videoProgress * 100)}%)…
                </>
              ) : (
                <>
                  <Film className="w-4 h-4 text-indigo-400" />
                  Export Video (WebM / MP4)
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
