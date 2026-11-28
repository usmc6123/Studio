import React from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Film,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ANIMATION_PRESETS, PAGE_TRANSITIONS } from '../data/presets';
import type {
  AudioTrackClip,
  DesignPage,
  LayerItem,
  ObjectAnimationConfig,
  PageTransitionKind,
} from '../types/design';

interface TimelinePanelProps {
  pages: DesignPage[];
  activePageIndex: number;
  layers: LayerItem[];
  audioClips: AudioTrackClip[];
  isExpanded: boolean;
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  onToggleExpanded: () => void;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDuplicatePage: (index: number) => void;
  onMovePage: (index: number, dir: 'left' | 'right') => void;
  onDeletePage: (index: number) => void;
  onUpdatePageTiming: (
    index: number,
    patch: { durationSec?: number; transition?: PageTransitionKind }
  ) => void;
  onTogglePlay: () => void;
  onScrub: (timeSec: number) => void;
  onResetPlayhead: () => void;
  onSelectLayer: (index: number) => void;
  onUpdateLayerAnimation: (index: number, anim: Partial<ObjectAnimationConfig>) => void;
  onUpdateAudioClip: (id: string, patch: Partial<AudioTrackClip>) => void;
  onDeleteAudioClip: (id: string) => void;
  onOpenExportVideo: () => void;
}

function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  pages,
  activePageIndex,
  layers,
  audioClips,
  isExpanded,
  isPlaying,
  currentTime,
  totalDuration,
  onToggleExpanded,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onMovePage,
  onDeletePage,
  onUpdatePageTiming,
  onTogglePlay,
  onScrub,
  onResetPlayhead,
  onSelectLayer,
  onUpdateLayerAnimation,
  onUpdateAudioClip,
  onDeleteAudioClip,
  onOpenExportVideo,
}) => {
  const activePage = pages[activePageIndex];

  return (
    <div className="shrink-0 bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 z-20 select-none">
      {/* Compact Multi-Page & Timeline Control Strip */}
      <div className="h-11 px-3 flex items-center justify-between gap-3">
        {/* Page Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll py-1 min-w-0">
          {pages.map((page, idx) => {
            const active = idx === activePageIndex;
            return (
              <div
                key={page.id}
                className={`group flex items-center rounded-lg border transition-colors shrink-0 ${
                  active
                    ? 'border-indigo-400 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPage(idx)}
                  className="px-2.5 py-1 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>Page {idx + 1}</span>
                  <span className="font-mono text-[10px] opacity-65 tabular-nums">
                    {page.durationSec}s
                  </span>
                </button>

                {active && (
                  <div className="flex items-center pr-1 border-l border-indigo-200/70 dark:border-indigo-800">
                    {idx > 0 && (
                      <button
                        type="button"
                        title="Move page left"
                        onClick={() => onMovePage(idx, 'left')}
                        className="p-0.5 text-slate-500 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                    )}
                    {idx < pages.length - 1 && (
                      <button
                        type="button"
                        title="Move page right"
                        onClick={() => onMovePage(idx, 'right')}
                        className="p-0.5 text-slate-500 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Duplicate page"
                      onClick={() => onDuplicatePage(idx)}
                      className="p-0.5 text-slate-500 hover:text-indigo-700 dark:hover:text-indigo-300 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        title="Delete page"
                        onClick={() => onDeletePage(idx)}
                        className="p-0.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onAddPage}
            title="Add new page"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-400 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add page</span>
          </button>
        </div>

        {/* Right: Quick Playback + Timeline Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause animation preview' : 'Play animation preview'}
              className="w-7 h-7 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 text-white flex items-center justify-center cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums hidden sm:inline">
              {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleExpanded}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              isExpanded
                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Timeline</span>
            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Video & Animation Timeline Drawer */}
      {isExpanded && (
        <div className="h-[208px] border-t border-slate-100 dark:border-slate-800 flex flex-col bg-slate-50/70 dark:bg-slate-950/60">
          {/* Scrubber + Scene Timing Bar */}
          <div className="px-4 py-2 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-3 bg-white/80 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={onResetPlayhead}
              title="Reset playhead to start"
              className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={0}
              max={Math.max(0.5, totalDuration)}
              step={0.05}
              value={Math.min(currentTime, totalDuration)}
              onChange={(e) => onScrub(Number(e.target.value))}
              aria-label="Timeline scrubber"
              className="flex-1 accent-indigo-600 cursor-pointer"
            />

            {activePage && (
              <div className="flex items-center gap-2 shrink-0 text-[11px]">
                <label className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <span>Scene</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    step={0.5}
                    value={activePage.durationSec}
                    onChange={(e) =>
                      onUpdatePageTiming(activePageIndex, {
                        durationSec: Math.max(1, Math.min(20, Number(e.target.value) || 4)),
                      })
                    }
                    className="w-12 px-1.5 py-0.5 font-mono tabular-nums rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  />
                  <span>s</span>
                </label>

                <select
                  value={activePage.transition}
                  title="Transition into this page"
                  onChange={(e) =>
                    onUpdatePageTiming(activePageIndex, {
                      transition: e.target.value as PageTransitionKind,
                    })
                  }
                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px]"
                >
                  {PAGE_TRANSITIONS.map((tr) => (
                    <option key={tr.value} value={tr.value}>
                      Transition: {tr.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={onOpenExportVideo}
                  className="px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Export Video
                </button>
              </div>
            )}
          </div>

          {/* Tracks Area: Object Animations + Audio Clips */}
          <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-1.5">
            {layers.length === 0 && audioClips.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Add objects, videos, or audio tracks to animate them across the timeline.
              </div>
            ) : (
              <>
                {layers.map((layer) => {
                  const pageDur = activePage?.durationSec || 4;
                  const leftPct = Math.min(90, (layer.animation.delay / pageDur) * 100);
                  const widthPct = Math.max(
                    12,
                    Math.min(100 - leftPct, (layer.animation.duration / pageDur) * 100)
                  );
                  return (
                    <div
                      key={layer.id}
                      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                        layer.isSelected
                          ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/50'
                          : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectLayer(layer.index)}
                        className="w-36 truncate text-left font-medium text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
                      >
                        {layer.label}
                      </button>

                      <select
                        value={layer.animation.entrance}
                        aria-label={`Animation preset for ${layer.label}`}
                        onChange={(e) =>
                          onUpdateLayerAnimation(layer.index, {
                            entrance: e.target.value as ObjectAnimationConfig['entrance'],
                          })
                        }
                        className="w-24 px-1.5 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
                      >
                        {ANIMATION_PRESETS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>

                      {/* Visual Timing Track Bar */}
                      <div className="flex-1 h-5 rounded-md bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                        <div
                          className={`absolute top-0.5 bottom-0.5 rounded transition-all ${
                            layer.isVideo
                              ? 'bg-amber-500/80'
                              : layer.animation.entrance !== 'none'
                                ? 'bg-indigo-500/85'
                                : 'bg-slate-300 dark:bg-slate-600'
                          }`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${layer.animation.entrance === 'none' ? 100 : widthPct}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px] text-slate-500">
                        <label className="flex items-center gap-1" title="Start delay (seconds)">
                          <span>In</span>
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, pageDur - 0.2)}
                            step={0.1}
                            value={layer.animation.delay}
                            onChange={(e) =>
                              onUpdateLayerAnimation(layer.index, {
                                delay: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-11 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums"
                          />
                        </label>
                        <label className="flex items-center gap-1" title="Animation duration (seconds)">
                          <span>Dur</span>
                          <input
                            type="number"
                            min={0.2}
                            max={5}
                            step={0.1}
                            value={layer.animation.duration}
                            onChange={(e) =>
                              onUpdateLayerAnimation(layer.index, {
                                duration: Math.max(0.2, Number(e.target.value) || 0.7),
                              })
                            }
                            className="w-11 px-1 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 tabular-nums"
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}

                {/* Audio Tracks */}
                {audioClips.map((clip) => (
                  <div
                    key={clip.id}
                    className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/30 text-xs"
                  >
                    <div className="w-36 flex items-center gap-1.5 truncate text-emerald-800 dark:text-emerald-300 font-medium shrink-0">
                      <Music className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{clip.name}</span>
                    </div>

                    <div className="flex-1 h-5 rounded-md bg-emerald-100/80 dark:bg-emerald-950 relative overflow-hidden flex items-center px-2">
                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 tabular-nums">
                        Trim {clip.trimStart.toFixed(1)}s – {clip.trimEnd.toFixed(1)}s
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 font-mono text-[10px]">
                      <input
                        type="number"
                        min={0}
                        max={Math.max(0, clip.trimEnd - 0.2)}
                        step={0.2}
                        title="Audio trim start (s)"
                        value={Number(clip.trimStart.toFixed(1))}
                        onChange={(e) =>
                          onUpdateAudioClip(clip.id, {
                            trimStart: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-11 px-1 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 tabular-nums"
                      />
                      <input
                        type="number"
                        min={clip.trimStart + 0.2}
                        max={clip.duration}
                        step={0.2}
                        title="Audio trim end (s)"
                        value={Number(clip.trimEnd.toFixed(1))}
                        onChange={(e) =>
                          onUpdateAudioClip(clip.id, {
                            trimEnd: Math.min(
                              clip.duration,
                              Math.max(clip.trimStart + 0.2, Number(e.target.value) || clip.duration)
                            ),
                          })
                        }
                        className="w-11 px-1 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 tabular-nums"
                      />
                      <button
                        type="button"
                        title="Remove audio track"
                        onClick={() => onDeleteAudioClip(clip.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
