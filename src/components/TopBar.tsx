import React, { useEffect, useState } from 'react';
import {
  Check,
  Download,
  FilePlus2,
  Redo2,
  Save,
  Undo2,
} from 'lucide-react';
import { DEFAULT_CANVAS_HEIGHT, DEFAULT_CANVAS_WIDTH } from '../types/design';

interface TopBarProps {
  designName: string;
  onDesignNameChange: (name: string) => void;
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  justSaved: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onNewDesign: () => void;
  onSaveDesign: () => void;
  onExportPng: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  designName,
  onDesignNameChange,
  hasUnsavedChanges,
  isSaving,
  justSaved,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onNewDesign,
  onSaveDesign,
  onExportPng,
}) => {
  const [draftName, setDraftName] = useState(designName);

  useEffect(() => {
    setDraftName(designName);
  }, [designName]);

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

  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200/90 px-4 flex items-center justify-between gap-4 z-20">
      {/* Left Zone: Studio Wordmark + Editable Design Name */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5 shrink-0 select-none">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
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
          <span className="font-[family-name:var(--font-sans)] text-[16px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Studio
          </span>
        </div>

        <div className="h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={draftName}
            aria-label="Design name"
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setDraftName(designName);
                e.currentTarget.blur();
              }
            }}
            className="w-48 sm:w-60 px-2.5 py-1.5 text-sm font-medium text-slate-900 bg-transparent rounded-lg border border-transparent hover:bg-slate-100/80 hover:border-slate-200/80 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all truncate"
            placeholder="Untitled Design"
          />

          <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap shrink-0">
            {isSaving
              ? 'Saving…'
              : justSaved && !hasUnsavedChanges
                ? 'Saved'
                : hasUnsavedChanges
                  ? 'Unsaved changes'
                  : 'Saved'}
          </span>
        </div>
      </div>

      {/* Center Zone: History & Artboard Dimensions */}
      <div className="hidden lg:flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-0.5 bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/70">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {DEFAULT_CANVAS_WIDTH} × {DEFAULT_CANVAS_HEIGHT} px
        </span>
      </div>

      {/* Right Zone: New / Save / Export PNG */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onNewDesign}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
          <span>New</span>
        </button>

        <button
          type="button"
          onClick={onSaveDesign}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99] disabled:opacity-60 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {justSaved && !hasUnsavedChanges ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Save className="w-3.5 h-3.5 text-slate-500" />
          )}
          <span>{justSaved && !hasUnsavedChanges ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onExportPng}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg shadow-xs hover:bg-indigo-700 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PNG</span>
        </button>
      </div>
    </header>
  );
};
