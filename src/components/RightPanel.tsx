import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle as CircleIcon,
  Film,
  FolderOpen,
  Frame,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  Search,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import type { DesignRecord, LayerItem } from '../types/design';
import { formatRelativeTime } from '../utils/canvasHelpers';

interface RightPanelProps {
  designs: DesignRecord[];
  activeDesignId: string | null;
  layers: LayerItem[];
  onOpenDesign: (design: DesignRecord) => void;
  onDeleteDesign: (id: string) => void;
  onSaveCurrentDesign: () => void;
  onSelectLayer: (index: number) => void;
  onReorderLayer: (index: number, direction: 'up' | 'down') => void;
  onToggleLayerLock: (index: number) => void;
  onDeleteLayer: (index: number) => void;
}

type PanelTab = 'designs' | 'layers';

export const RightPanel: React.FC<RightPanelProps> = ({
  designs,
  activeDesignId,
  layers,
  onOpenDesign,
  onDeleteDesign,
  onSaveCurrentDesign,
  onSelectLayer,
  onReorderLayer,
  onToggleLayerLock,
  onDeleteLayer,
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>('designs');
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const filteredDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return designs;
    return designs.filter((d) => d.name.toLowerCase().includes(q));
  }, [designs, searchQuery]);

  const renderLayerIcon = (type: string) => {
    if (type === 'textbox' || type === 'i-text' || type === 'text') {
      return <Type className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />;
    }
    if (type === 'circle') {
      return <CircleIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    }
    if (type === 'image') {
      return <ImageIcon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
    }
    if (type === 'video') {
      return <Film className="w-3.5 h-3.5 text-rose-500 shrink-0" />;
    }
    if (type === 'frame') {
      return <Frame className="w-3.5 h-3.5 text-indigo-500 shrink-0" />;
    }
    if (type === 'group') {
      return <Group className="w-3.5 h-3.5 text-violet-500 shrink-0" />;
    }
    return <Square className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />;
  };

  return (
    <aside className="w-[274px] shrink-0 bg-white dark:bg-slate-900 border-l border-slate-200/90 dark:border-slate-800 flex flex-col overflow-hidden">
      {/* Segmented Panel Switcher */}
      <div className="p-3 border-b border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100/90 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('designs')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'designs'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Saved ({designs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('layers')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'layers'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Layers ({layers.length})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Saved Designs */}
      {activeTab === 'designs' && (
        <div className="flex-1 flex flex-col min-h-0">
          {designs.length > 2 && (
            <div className="px-3 pt-3 pb-1">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter saved designs…"
                  aria-label="Filter saved designs"
                  className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-3">
            {filteredDesigns.length === 0 ? (
              <div className="py-10 px-4 text-center flex flex-col items-center">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                  <FolderOpen className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {designs.length === 0 ? 'No saved designs yet' : 'No matching designs'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {designs.length === 0
                    ? 'Save your current artboard to reopen, edit, or export it later.'
                    : 'Try a different design name.'}
                </p>
                {designs.length === 0 && (
                  <button
                    type="button"
                    onClick={onSaveCurrentDesign}
                    className="mt-4 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
                  >
                    Save current design
                  </button>
                )}
              </div>
            ) : (
              filteredDesigns.map((design) => {
                const isActive = design.id === activeDesignId;
                const isConfirmingDelete = pendingDeleteId === design.id;
                const pageCount = design.pages?.length ?? 1;

                return (
                  <article
                    key={design.id}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      isActive
                        ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                        : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setPendingDeleteId(null);
                        onOpenDesign(design);
                      }}
                      className="w-full text-left block cursor-pointer"
                    >
                      <div
                        className="w-full aspect-[3/2] border-b border-slate-100 dark:border-slate-800 overflow-hidden flex items-center justify-center"
                        style={{ backgroundColor: design.backgroundColor || '#FFFFFF' }}
                      >
                        {design.thumbnail ? (
                          <img
                            src={design.thumbnail}
                            alt={`Preview of ${design.name}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400">
                            {design.width} × {design.height}
                          </span>
                        )}
                      </div>

                      <div className="px-3 pt-2.5 pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {design.name}
                          </h3>
                          {isActive && (
                            <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                              Open
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>
                            {pageCount > 1
                              ? `${pageCount} pages`
                              : `${design.objectCount} ${design.objectCount === 1 ? 'object' : 'objects'}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeTime(design.updatedAt)}</span>
                        </div>
                      </div>
                    </button>

                    <div className="px-3 py-2 border-t border-slate-100/90 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/50 dark:bg-slate-950/40">
                      {isConfirmingDelete ? (
                        <div className="w-full flex items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                            Delete design?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPendingDeleteId(null);
                                onDeleteDesign(design.id);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenDesign(design)}
                            className="text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
                          >
                            {isActive ? 'Currently editing' : 'Open design'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(design.id)}
                            title={`Delete ${design.name}`}
                            aria-label={`Delete ${design.name}`}
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Layers Inspector */}
      {activeTab === 'layers' && (
        <div className="flex-1 overflow-y-auto studio-scroll p-3">
          {layers.length === 0 ? (
            <div className="py-10 px-4 text-center flex flex-col items-center">
              <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                <Layers className="w-5 h-5 text-slate-400" />
              </div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Artboard is empty
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Add shapes, text, frames, or photos from the left studio tools.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {layers.map((layer) => {
                const isTopMost = layer.index === layers.length - 1;
                const isBottomMost = layer.index === 0;

                return (
                  <li
                    key={layer.id}
                    className={`group flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border transition-colors ${
                      layer.isSelected
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-700 text-indigo-950 dark:text-indigo-100'
                        : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectLayer(layer.index)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {renderLayerIcon(layer.type)}
                      <span className="text-xs font-medium truncate">
                        {layer.label}
                      </span>
                      {layer.animation.entrance !== 'none' && (
                        <Sparkles
                          className="w-3 h-3 text-indigo-500 shrink-0"
                          aria-label="Animated layer"
                        />
                      )}
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0 opacity-75 group-hover:opacity-100">
                      <button
                        type="button"
                        title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                        onClick={() => onToggleLayerLock(layer.index)}
                        className={`p-1 rounded cursor-pointer ${
                          layer.locked
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        {layer.locked ? (
                          <Lock className="w-3 h-3" />
                        ) : (
                          <Unlock className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isTopMost}
                        title="Bring forward"
                        onClick={() => onReorderLayer(layer.index, 'up')}
                        className="p-1 rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isBottomMost}
                        title="Send backward"
                        onClick={() => onReorderLayer(layer.index, 'down')}
                        className="p-1 rounded text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete layer"
                        onClick={() => onDeleteLayer(layer.index)}
                        className="p-1 rounded text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
};
