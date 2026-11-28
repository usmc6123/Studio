import React, { useEffect, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  FilePlus2,
  Grid3X3,
  Hand,
  Magnet,
  Moon,
  Redo2,
  Ruler,
  Save,
  Sparkles,
  Sun,
  Undo2,
} from 'lucide-react';
import { CANVAS_SIZE_PRESETS } from '../data/presets';
import type { CanvasViewSettings } from '../types/design';

interface TopBarProps {
  designName: string;
  onDesignNameChange: (name: string) => void;
  canvasWidth: number;
  canvasHeight: number;
  onResizeCanvas: (width: number, height: number, magicReflow: boolean) => void;
  viewSettings: CanvasViewSettings;
  onUpdateViewSettings: (patch: Partial<CanvasViewSettings>) => void;
  isDark: boolean;
  onToggleDark: () => void;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  justSaved: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNewDesign: () => void;
  onSaveDesign: () => void;
  onOpenExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  designName,
  onDesignNameChange,
  canvasWidth,
  canvasHeight,
  onResizeCanvas,
  viewSettings,
  onUpdateViewSettings,
  isDark,
  onToggleDark,
  hasUnsavedChanges,
  isSaving,
  justSaved,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNewDesign,
  onSaveDesign,
  onOpenExport,
}) => {
  const [draftName, setDraftName] = useState(designName);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [customW, setCustomW] = useState(String(canvasWidth));
  const [customH, setCustomH] = useState(String(canvasHeight));
  const [magicReflow, setMagicReflow] = useState(true);

  useEffect(() => {
    setDraftName(designName);
  }, [designName]);

  useEffect(() => {
    setCustomW(String(canvasWidth));
    setCustomH(String(canvasHeight));
  }, [canvasWidth, canvasHeight]);

  const commitName = () => {
    const trimmed = draftName.trim();
    if (!trimmed) {
      setDraftName(designName);
      return;
    }
    if (trimmed !== designName) {
      onDesignNameChange(trimmed);
    }
  };

  const applyCustomResize = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(200, Math.min(3000, Number(customW) || canvasWidth));
    const h = Math.max(200, Math.min(3000, Number(customH) || canvasHeight));
    onResizeCanvas(w, h, magicReflow);
    setResizeOpen(false);
  };

  return (
    <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 px-3.5 flex items-center justify-between gap-3 z-30">
      {/* Left Zone: Studio Wordmark + Editable Design Name + Undo/Redo */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0 select-none">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <rect x="3" y="3" width="8.5" height="8.5" rx="2" fill="#FFFFFF" />
              <rect
                x="8.5"
                y="8.5"
                width="8.5"
                height="8.5"
                rx="2"
                fill="#FFFFFF"
                fillOpacity="0.55"
              />
            </svg>
          </div>
          <span className="font-[family-name:var(--font-sans)] text-[16px] font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Studio
          </span>
        </div>

        <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-1.5 min-w-0">
          <input
            type="text"
            value={draftName}
            aria-label="Design name"
            title="Click to rename design"
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              else if (e.key === 'Escape') {
                setDraftName(designName);
                e.currentTarget.blur();
              }
            }}
            className="w-36 sm:w-48 px-2 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 bg-transparent rounded-lg border border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-950 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all truncate"
            placeholder="Untitled Design"
          />

          <span className="hidden xl:inline text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
            {isSaving
              ? 'Saving…'
              : justSaved && !hasUnsavedChanges
                ? 'Saved'
                : hasUnsavedChanges
                  ? 'Unsaved'
                  : 'Saved'}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-0.5 bg-slate-100/80 dark:bg-slate-800/90 p-0.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70 ml-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Center Zone: Resize / Magic Resize + Canvas View Toggles */}
      <div className="hidden lg:flex items-center gap-2 shrink-0">
        <div className="relative">
          <button
            type="button"
            onClick={() => setResizeOpen((prev) => !prev)}
            title="Resize canvas or use Magic Resize"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="font-mono tabular-nums">
              {canvasWidth} × {canvasHeight}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {resizeOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setResizeOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute left-1/2 -translate-x-1/2 top-10 z-40 w-80 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Canvas Size & Magic Resize
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={magicReflow}
                      onChange={(e) => setMagicReflow(e.target.checked)}
                      className="rounded accent-indigo-600"
                    />
                    <Sparkles className="w-3 h-3" />
                    Auto-reflow
                  </label>
                </div>

                <form onSubmit={applyCustomResize} className="flex items-center gap-2 mb-3">
                  <input
                    type="number"
                    min={200}
                    max={3000}
                    value={customW}
                    onChange={(e) => setCustomW(e.target.value)}
                    aria-label="Custom width"
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <span className="text-xs text-slate-400">×</span>
                  <input
                    type="number"
                    min={200}
                    max={3000}
                    value={customH}
                    onChange={(e) => setCustomH(e.target.value)}
                    aria-label="Custom height"
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Apply
                  </button>
                </form>

                <div className="max-h-56 overflow-y-auto studio-scroll space-y-1 border-t border-slate-100 dark:border-slate-800 pt-2">
                  {CANVAS_SIZE_PRESETS.map((preset) => {
                    const active =
                      preset.width === canvasWidth && preset.height === canvasHeight;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onResizeCanvas(preset.width, preset.height, magicReflow);
                          setResizeOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span>{preset.name}</span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {preset.width} × {preset.height}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Grid / Rulers / Snap / Pan controls */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100/80 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70">
          <button
            type="button"
            title="Toggle alignment grid"
            aria-label="Toggle grid"
            onClick={() => onUpdateViewSettings({ showGrid: !viewSettings.showGrid })}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewSettings.showGrid
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Toggle pixel rulers"
            aria-label="Toggle rulers"
            onClick={() => onUpdateViewSettings({ showRulers: !viewSettings.showRulers })}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewSettings.showRulers
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Toggle smart alignment snapping"
            aria-label="Toggle snapping"
            onClick={() => onUpdateViewSettings({ snapEnabled: !viewSettings.snapEnabled })}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewSettings.snapEnabled
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Pan canvas (or hold Space + drag)"
            aria-label="Toggle pan tool"
            onClick={() => onUpdateViewSettings({ panMode: !viewSettings.panMode })}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              viewSettings.panMode
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Zone: Theme Toggle + New / Save / Export */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleDark}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onNewDesign}
          title="Start a blank design"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>New</span>
        </button>

        <button
          type="button"
          onClick={onSaveDesign}
          disabled={isSaving}
          title="Save design (Ctrl+S)"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-[0.99] disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          {justSaved && !hasUnsavedChanges ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Save className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          )}
          <span>{justSaved && !hasUnsavedChanges ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          title="Export PNG, JPG, WebP, SVG, PDF, or Video"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg shadow-xs hover:bg-indigo-700 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
