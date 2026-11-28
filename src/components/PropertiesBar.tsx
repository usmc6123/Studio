import React, { useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalDistributeCenter,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Bold,
  Copy,
  Crop,
  Film,
  Group,
  Italic,
  Layers2,
  Loader2,
  Lock,
  Minus,
  Move,
  Pipette,
  Play,
  Plus,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Underline,
  Ungroup,
  Unlink,
  Unlock,
} from 'lucide-react';
import {
  ANIMATION_PRESETS,
  BLEND_MODES,
  DEFAULT_IMAGE_FILTERS,
  EXPANDED_FONT_FAMILIES,
} from '../data/presets';
import type {
  AlignDirection,
  FillGradientConfig,
  ImageFilterValues,
  ImageMaskKind,
  ObjectAnimationConfig,
  PatternKind,
  SelectedObjectState,
  ShadowConfig,
} from '../types/design';
import { COLOR_SWATCHES } from '../utils/canvasHelpers';

interface PropertiesBarProps {
  selection: SelectedObjectState;
  brandColors: string[];
  customPalette: string[];
  isRemovingBg: boolean;
  onAddCustomPaletteColor: (color: string) => void;
  onUpdateProperty: (prop: string, value: unknown) => void;
  onApplyGradient: (config: FillGradientConfig) => void;
  onApplyPattern: (pattern: PatternKind, fgColor?: string, bgColor?: string) => void;
  onUpdateShadow: (shadow: ShadowConfig) => void;
  onSetBlendMode: (mode: GlobalCompositeOperation) => void;
  onSetTextCurve: (curveAmount: number) => void;
  onApplyImageFilters: (filters: ImageFilterValues) => void;
  onCropImage: (preset: 'reset' | '1:1' | '16:9' | '4:3' | '3:4' | 'zoom-in') => void;
  onApplyImageMask: (mask: ImageMaskKind) => void;
  onSetImageCornerRadius: (radius: number) => void;
  onEditFrameCrop: () => void;
  onDetachFramePhoto: () => void;
  onRemoveBackground: () => void;
  onUpdateAnimation: (anim: Partial<ObjectAnimationConfig>) => void;
  onUpdateVideoTrim: (trimStart: number, trimEnd: number, muted?: boolean) => void;
  onAlign: (direction: AlignDirection) => void;
  onGroup: () => void;
  onUngroup: () => void;
  onToggleLock: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

type OpenPopover =
  | null
  | 'fill'
  | 'stroke'
  | 'spacing'
  | 'effects'
  | 'filters'
  | 'crop'
  | 'align'
  | 'animate'
  | 'video';

export const PropertiesBar: React.FC<PropertiesBarProps> = ({
  selection,
  brandColors,
  customPalette,
  isRemovingBg,
  onAddCustomPaletteColor,
  onUpdateProperty,
  onApplyGradient,
  onApplyPattern,
  onUpdateShadow,
  onSetBlendMode,
  onSetTextCurve,
  onApplyImageFilters,
  onCropImage,
  onApplyImageMask,
  onSetImageCornerRadius,
  onEditFrameCrop,
  onDetachFramePhoto,
  onRemoveBackground,
  onUpdateAnimation,
  onUpdateVideoTrim,
  onAlign,
  onGroup,
  onUngroup,
  onToggleLock,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onDuplicate,
  onDelete,
}) => {
  const [popover, setPopover] = useState<OpenPopover>(null);
  const [fillTab, setFillTab] = useState<'solid' | 'gradient' | 'pattern'>('solid');
  const [gradStart, setGradStart] = useState('#4F46E5');
  const [gradEnd, setGradEnd] = useState('#EC4899');
  const [gradAngle, setGradAngle] = useState(45);
  const [gradType, setGradType] = useState<'linear' | 'radial'>('linear');
  const [patFg, setPatFg] = useState('#4F46E5');
  const [patBg, setPatBg] = useState('#EEF2FF');

  const togglePopover = (key: OpenPopover) => {
    setPopover((prev) => (prev === key ? null : key));
  };

  const handleEyedropper = async (targetProp: 'fill' | 'stroke') => {
    const EyeDropperCtor = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      }
    ).EyeDropper;
    if (!EyeDropperCtor) return;
    try {
      const picker = new EyeDropperCtor();
      const result = await picker.open();
      if (result?.sRGBHex) {
        onUpdateProperty(targetProp, result.sRGBHex);
        onAddCustomPaletteColor(result.sRGBHex);
      }
    } catch {
      // User cancelled eyedropper
    }
  };

  const hasEyeDropper =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { EyeDropper?: unknown }).EyeDropper);

  if (selection.kind === 'none') {
    return (
      <div className="h-12 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-5 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="truncate">
          Select an object to style, animate, or filter it — or right-click the canvas for quick actions.
        </span>
        <div className="hidden xl:flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
          <span>Space + Drag to pan</span>
          <span aria-hidden="true">·</span>
          <span>Double-click text to edit</span>
          <span aria-hidden="true">·</span>
          <span>Drop photos onto frames</span>
        </div>
      </div>
    );
  }

  const isBold =
    selection.fontWeight === 'bold' ||
    selection.fontWeight === '700' ||
    Number(selection.fontWeight) >= 600;
  const isItalic = selection.fontStyle === 'italic';

  const supportsFill =
    selection.kind === 'text' ||
    selection.kind === 'rect' ||
    selection.kind === 'circle' ||
    selection.kind === 'shape';

  return (
    <div className="relative h-12 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-3.5 flex items-center justify-between gap-2 z-20">
      {popover && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setPopover(null)}
          aria-hidden="true"
        />
      )}

      {/* Left: Type-Specific Controls */}
      <div className="flex items-center gap-1.5 min-w-0">
        {/* TEXT CONTROLS */}
        {selection.kind === 'text' && (
          <>
            <select
              aria-label="Font family"
              title="Font family"
              value={selection.fontFamily}
              onChange={(e) => onUpdateProperty('fontFamily', e.target.value)}
              className="h-8 max-w-[146px] px-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer truncate"
            >
              {EXPANDED_FONT_FAMILIES.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>

            <div className="flex items-center h-8 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 overflow-hidden shrink-0">
              <button
                type="button"
                aria-label="Decrease font size"
                title="Decrease font size"
                onClick={() =>
                  onUpdateProperty('fontSize', Math.max(10, selection.fontSize - 2))
                }
                className="px-1.5 h-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-8 text-center font-mono text-xs text-slate-800 dark:text-slate-100 tabular-nums select-none">
                {selection.fontSize}
              </span>
              <button
                type="button"
                aria-label="Increase font size"
                title="Increase font size"
                onClick={() =>
                  onUpdateProperty('fontSize', Math.min(200, selection.fontSize + 2))
                }
                className="px-1.5 h-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100/80 dark:bg-slate-800 rounded-lg border border-slate-200/70 dark:border-slate-700 shrink-0">
              <button
                type="button"
                title="Bold"
                onClick={() => onUpdateProperty('fontWeight', isBold ? '400' : '700')}
                className={`p-1.5 rounded-md cursor-pointer ${
                  isBold
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Italic"
                onClick={() =>
                  onUpdateProperty('fontStyle', isItalic ? 'normal' : 'italic')
                }
                className={`p-1.5 rounded-md cursor-pointer ${
                  isItalic
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Underline"
                onClick={() => onUpdateProperty('underline', !selection.underline)}
                className={`p-1.5 rounded-md cursor-pointer ${
                  selection.underline
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Spacing & Curve Popover */}
            <div className="relative">
              <button
                type="button"
                title="Text alignment, letter/line spacing, and curved arc text"
                onClick={() => togglePopover('spacing')}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  popover === 'spacing' || selection.curveAmount !== 0
                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <span>Type</span>
              </button>

              {popover === 'spacing' && (
                <div className="absolute left-0 top-10 z-30 w-64 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Alignment
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                      {(
                        [
                          { align: 'left', Icon: AlignLeft },
                          { align: 'center', Icon: AlignCenter },
                          { align: 'right', Icon: AlignRight },
                        ] as const
                      ).map(({ align, Icon }) => (
                        <button
                          key={align}
                          type="button"
                          onClick={() => onUpdateProperty('textAlign', align)}
                          className={`py-1.5 rounded-md flex items-center justify-center cursor-pointer ${
                            selection.textAlign === align
                              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        Letter spacing
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {selection.charSpacing}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-80}
                      max={400}
                      step={10}
                      value={selection.charSpacing}
                      onChange={(e) =>
                        onUpdateProperty('charSpacing', Number(e.target.value))
                      }
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        Line height
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {selection.lineHeight.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={2.4}
                      step={0.05}
                      value={selection.lineHeight}
                      onChange={(e) =>
                        onUpdateProperty('lineHeight', Number(e.target.value))
                      }
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                        Curve / Arc Text
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {selection.curveAmount}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      step={5}
                      value={selection.curveAmount}
                      onChange={(e) => onSetTextCurve(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* FILL POPOVER (Solid / Linear & Radial Gradient / Pattern + Eyedropper + Saved Palette) */}
        {supportsFill && (
          <div className="relative">
            <button
              type="button"
              title="Fill color, gradient, or pattern"
              onClick={() => togglePopover('fill')}
              className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <span
                className="w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-600 shrink-0"
                style={{
                  background:
                    selection.fillMode === 'gradient'
                      ? `linear-gradient(135deg, ${gradStart}, ${gradEnd})`
                      : selection.fill,
                }}
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Fill
              </span>
            </button>

            {popover === 'fill' && (
              <div className="absolute left-0 top-10 z-30 w-68 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
                <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-[11px] font-semibold">
                  {(['solid', 'gradient', 'pattern'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFillTab(t)}
                      className={`py-1 rounded-md capitalize cursor-pointer ${
                        fillTab === t
                          ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {fillTab === 'solid' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-6 gap-1.5">
                      {COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => onUpdateProperty('fill', swatch)}
                          className={`w-7 h-7 rounded-md border transition-transform hover:scale-110 cursor-pointer ${
                            selection.fill.toLowerCase() === swatch.toLowerCase()
                              ? 'ring-2 ring-indigo-600 ring-offset-1 dark:ring-offset-slate-900 border-slate-400'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                          style={{ backgroundColor: swatch }}
                        />
                      ))}
                    </div>

                    {brandColors.length > 0 && (
                      <div>
                        <span className="block text-[10px] font-semibold text-slate-400 mb-1">
                          Brand colors
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {brandColors.map((c, idx) => (
                            <button
                              key={`${c}-${idx}`}
                              type="button"
                              onClick={() => onUpdateProperty('fill', c)}
                              className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-semibold text-slate-400">
                          Saved palette
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddCustomPaletteColor(selection.fill)}
                          className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          + Save current
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {customPalette.map((c, idx) => (
                          <button
                            key={`${c}-${idx}`}
                            type="button"
                            onClick={() => onUpdateProperty('fill', c)}
                            className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="color"
                          value={selection.fill.startsWith('#') ? selection.fill : '#111827'}
                          onChange={(e) => onUpdateProperty('fill', e.target.value)}
                          className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                        />
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 uppercase">
                          {selection.fill}
                        </span>
                      </label>

                      {hasEyeDropper && (
                        <button
                          type="button"
                          title="Pick color from screen"
                          onClick={() => void handleEyedropper('fill')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pipette className="w-3 h-3" />
                          Pick
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {fillTab === 'gradient' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['linear', 'radial'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            setGradType(t);
                            onApplyGradient({
                              type: t,
                              colorStart: gradStart,
                              colorEnd: gradEnd,
                              angle: gradAngle,
                            });
                          }}
                          className={`py-1.5 text-xs font-medium rounded-lg border capitalize cursor-pointer ${
                            gradType === t
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer">
                        <input
                          type="color"
                          value={gradStart}
                          onChange={(e) => {
                            setGradStart(e.target.value);
                            onApplyGradient({
                              type: gradType,
                              colorStart: e.target.value,
                              colorEnd: gradEnd,
                              angle: gradAngle,
                            });
                          }}
                          className="w-5 h-5 rounded cursor-pointer bg-transparent"
                        />
                        <span className="text-slate-600 dark:text-slate-300">Start</span>
                      </label>
                      <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer">
                        <input
                          type="color"
                          value={gradEnd}
                          onChange={(e) => {
                            setGradEnd(e.target.value);
                            onApplyGradient({
                              type: gradType,
                              colorStart: gradStart,
                              colorEnd: e.target.value,
                              angle: gradAngle,
                            });
                          }}
                          className="w-5 h-5 rounded cursor-pointer bg-transparent"
                        />
                        <span className="text-slate-600 dark:text-slate-300">End</span>
                      </label>
                    </div>

                    {gradType === 'linear' && (
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span className="text-slate-500">Angle</span>
                          <span className="font-mono tabular-nums text-slate-500">
                            {gradAngle}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={15}
                          value={gradAngle}
                          onChange={(e) => {
                            const a = Number(e.target.value);
                            setGradAngle(a);
                            onApplyGradient({
                              type: gradType,
                              colorStart: gradStart,
                              colorEnd: gradEnd,
                              angle: a,
                            });
                          }}
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-4 gap-1.5 pt-1">
                      {[
                        ['#4F46E5', '#EC4899'],
                        ['#0EA5E9', '#10B981'],
                        ['#F59E0B', '#EF4444'],
                        ['#1E1B4B', '#4F46E5'],
                      ].map(([s, e], i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => {
                            setGradStart(s);
                            setGradEnd(e);
                            onApplyGradient({
                              type: gradType,
                              colorStart: s,
                              colorEnd: e,
                              angle: gradAngle,
                            });
                          }}
                          className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:scale-105 transition-transform"
                          style={{ background: `linear-gradient(135deg, ${s}, ${e})` }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {fillTab === 'pattern' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['dots', 'stripes', 'grid', 'checker'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => onApplyPattern(p, patFg, patBg)}
                          className="py-2 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-xs font-medium capitalize text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer">
                        <input
                          type="color"
                          value={patFg}
                          onChange={(e) => setPatFg(e.target.value)}
                          className="w-5 h-5 rounded cursor-pointer bg-transparent"
                        />
                        <span className="text-slate-600 dark:text-slate-300">Ink</span>
                      </label>
                      <label className="flex items-center gap-2 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] cursor-pointer">
                        <input
                          type="color"
                          value={patBg}
                          onChange={(e) => setPatBg(e.target.value)}
                          className="w-5 h-5 rounded cursor-pointer bg-transparent"
                        />
                        <span className="text-slate-600 dark:text-slate-300">Base</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* STROKE / BORDER / OUTLINE POPOVER (works for shapes, text outlines, images) */}
        {(supportsFill || selection.kind === 'image') && (
          <div className="relative">
            <button
              type="button"
              title="Border / outline stroke"
              onClick={() => togglePopover('stroke')}
              className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <span
                className="w-3.5 h-3.5 rounded-full border-2 shrink-0"
                style={{ borderColor: selection.stroke }}
              />
              <span className="hidden sm:inline">Border</span>
            </button>

            {popover === 'stroke' && (
              <div className="absolute left-0 top-10 z-30 w-60 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      Stroke width
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {selection.strokeWidth}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={selection.strokeWidth}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      onUpdateProperty('strokeWidth', w);
                      if (w > 0 && !selection.stroke) {
                        onUpdateProperty('stroke', '#111827');
                      }
                    }}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                {selection.kind === 'rect' && (
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        Corner radius
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {selection.rx}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={2}
                      value={selection.rx}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        onUpdateProperty('rx', r);
                        onUpdateProperty('ry', r);
                      }}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                )}

                <div className="grid grid-cols-6 gap-1.5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => {
                        onUpdateProperty('stroke', swatch);
                        if (selection.strokeWidth === 0) {
                          onUpdateProperty('strokeWidth', 2);
                        }
                      }}
                      className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer hover:scale-110 transition-transform"
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* IMAGE PHOTO EDITING CONTROLS (Phase 3 + Phase 1 AI Remove BG) */}
        {selection.kind === 'image' && (
          <>
            <div className="relative">
              <button
                type="button"
                title="Live WebGL photo filters"
                onClick={() => togglePopover('filters')}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  popover === 'filters'
                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>

              {popover === 'filters' && (
                <div className="absolute left-0 top-10 z-30 w-72 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Photo Filters
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyImageFilters({ ...DEFAULT_IMAGE_FILTERS })}
                      className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { key: 'grayscale', label: 'B&W' },
                        { key: 'sepia', label: 'Sepia' },
                        { key: 'vintage', label: 'Vintage' },
                        { key: 'invert', label: 'Invert' },
                      ] as const
                    ).map(({ key, label }) => {
                      const active = selection.filters[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            onApplyImageFilters({
                              ...selection.filters,
                              [key]: !active,
                            })
                          }
                          className={`py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                            active
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {(
                    [
                      { key: 'brightness', label: 'Brightness', min: -0.5, max: 0.5, step: 0.02 },
                      { key: 'contrast', label: 'Contrast', min: -0.5, max: 0.5, step: 0.02 },
                      { key: 'saturation', label: 'Saturation', min: -1, max: 1, step: 0.05 },
                      { key: 'blur', label: 'Blur', min: 0, max: 0.5, step: 0.02 },
                    ] as const
                  ).map(({ key, label, min, max, step }) => (
                    <div key={key}>
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <span className="text-slate-600 dark:text-slate-300">{label}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {Math.round(selection.filters[key] * 100)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={selection.filters[key]}
                        onChange={(e) =>
                          onApplyImageFilters({
                            ...selection.filters,
                            [key]: Number(e.target.value),
                          })
                        }
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                title="Crop, shape mask, and rounded corners"
                onClick={() => togglePopover('crop')}
                className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  popover === 'crop' || selection.maskShape !== 'none'
                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Crop & Mask</span>
              </button>

              {popover === 'crop' && (
                <div className="absolute left-0 top-10 z-30 w-68 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Crop Ratio
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: '1:1', label: '1:1' },
                          { id: '16:9', label: '16:9' },
                          { id: '4:3', label: '4:3' },
                          { id: '3:4', label: '3:4' },
                          { id: 'zoom-in', label: 'Zoom In' },
                          { id: 'reset', label: 'Reset' },
                        ] as const
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onCropImage(c.id)}
                          className="py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                      Mask to Shape
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'none', label: 'None' },
                          { id: 'circle', label: 'Circle' },
                          { id: 'rounded', label: 'Rounded' },
                          { id: 'triangle', label: 'Triangle' },
                          { id: 'star', label: 'Star' },
                          { id: 'hex', label: 'Hexagon' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onApplyImageMask(m.id)}
                          className={`py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                            selection.maskShape === m.id
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-600 dark:text-slate-300">
                        Corner radius
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {selection.imageCornerRadius}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={80}
                      step={4}
                      value={selection.imageCornerRadius}
                      onChange={(e) => onSetImageCornerRadius(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            {selection.isFramedPhoto && (
              <>
                <button
                  type="button"
                  onClick={onEditFrameCrop}
                  title="Reposition and zoom photo inside frame (or double-click frame)"
                  className="h-8 px-2.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-xs font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Adjust Photo</span>
                </button>
                <button
                  type="button"
                  onClick={onDetachFramePhoto}
                  title="Detach photo from frame and restore empty placeholder"
                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Detach</span>
                </button>
              </>
            )}

            <button
              type="button"
              disabled={isRemovingBg}
              onClick={onRemoveBackground}
              title="Use Gemini AI to remove background from this photo"
              className="h-8 px-2.5 rounded-lg border border-indigo-200 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 text-xs font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {isRemovingBg ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Scissors className="w-3.5 h-3.5" />
              )}
              <span>Remove BG</span>
            </button>
          </>
        )}

        {/* EMPTY PHOTO FRAME HINT */}
        {selection.kind === 'frame' && (
          <span className="h-8 px-2.5 rounded-lg border border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/40 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 inline-flex items-center whitespace-nowrap">
            Drag any photo from Uploads, Photos, or canvas onto this frame to fill
          </span>
        )}

        {/* VIDEO TRIM POPOVER */}
        {selection.kind === 'video' && selection.videoMeta && (
          <div className="relative">
            <button
              type="button"
              onClick={() => togglePopover('video')}
              className="h-8 px-2.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/60 dark:bg-indigo-950/50 text-xs font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Trim Clip</span>
            </button>
            {popover === 'video' && (
              <div className="absolute left-0 top-10 z-30 w-64 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-2.5">
                <span className="block text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {selection.videoMeta.name}
                </span>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span>Trim start</span>
                    <span className="font-mono tabular-nums">
                      {selection.videoMeta.trimStart.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.5, selection.videoMeta.trimEnd - 0.3)}
                    step={0.1}
                    value={selection.videoMeta.trimStart}
                    onChange={(e) =>
                      onUpdateVideoTrim(
                        Number(e.target.value),
                        selection.videoMeta!.trimEnd
                      )
                    }
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span>Trim end</span>
                    <span className="font-mono tabular-nums">
                      {selection.videoMeta.trimEnd.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={selection.videoMeta.trimStart + 0.3}
                    max={selection.videoMeta.duration}
                    step={0.1}
                    value={selection.videoMeta.trimEnd}
                    onChange={(e) =>
                      onUpdateVideoTrim(
                        selection.videoMeta!.trimStart,
                        Number(e.target.value)
                      )
                    }
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
                <label className="flex items-center justify-between text-xs pt-1 cursor-pointer">
                  <span>Mute audio</span>
                  <input
                    type="checkbox"
                    checked={selection.videoMeta.muted}
                    onChange={(e) =>
                      onUpdateVideoTrim(
                        selection.videoMeta!.trimStart,
                        selection.videoMeta!.trimEnd,
                        e.target.checked
                      )
                    }
                    className="accent-indigo-600"
                  />
                </label>
              </div>
            )}
          </div>
        )}

        {/* EFFECTS POPOVER (Shadow, Opacity, Blend Mode) */}
        <div className="relative">
          <button
            type="button"
            title="Drop shadow, opacity, and blend mode"
            onClick={() => togglePopover('effects')}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              popover === 'effects' || selection.shadow.enabled
                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Layers2 className="w-3.5 h-3.5" />
            <span>Effects</span>
          </button>

          {popover === 'effects' && (
            <div className="absolute left-0 top-10 z-30 w-68 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-medium text-slate-600 dark:text-slate-300">
                    Opacity
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {Math.round(selection.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={Math.round(selection.opacity * 100)}
                  onChange={(e) =>
                    onUpdateProperty('opacity', Number(e.target.value) / 100)
                  }
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Blend mode
                </span>
                <select
                  value={selection.blendMode}
                  onChange={(e) =>
                    onSetBlendMode(e.target.value as GlobalCompositeOperation)
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  {BLEND_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                  <span>Drop shadow</span>
                  <input
                    type="checkbox"
                    checked={selection.shadow.enabled}
                    onChange={(e) =>
                      onUpdateShadow({
                        ...selection.shadow,
                        enabled: e.target.checked,
                      })
                    }
                    className="accent-indigo-600"
                  />
                </label>

                {selection.shadow.enabled && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px]">
                        <span>Blur</span>
                        <span className="font-mono tabular-nums">
                          {selection.shadow.blur}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        step={2}
                        value={selection.shadow.blur}
                        onChange={(e) =>
                          onUpdateShadow({
                            ...selection.shadow,
                            blur: Number(e.target.value),
                          })
                        }
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="block text-[10px] text-slate-500">Offset X</span>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          step={2}
                          value={selection.shadow.offsetX}
                          onChange={(e) =>
                            onUpdateShadow({
                              ...selection.shadow,
                              offsetX: Number(e.target.value),
                            })
                          }
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Offset Y</span>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          step={2}
                          value={selection.shadow.offsetY}
                          onChange={(e) =>
                            onUpdateShadow({
                              ...selection.shadow,
                              offsetY: Number(e.target.value),
                            })
                          }
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ANIMATE POPOVER (Phase 6) */}
        <div className="relative">
          <button
            type="button"
            title="Object entrance & exit animation"
            onClick={() => togglePopover('animate')}
            className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              popover === 'animate' || selection.animation.entrance !== 'none'
                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Play className="w-3 h-3" />
            <span>Animate</span>
          </button>

          {popover === 'animate' && (
            <div className="absolute left-0 top-10 z-30 w-68 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Object Animation
                </span>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Entrance preset
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {ANIMATION_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => onUpdateAnimation({ entrance: p.value })}
                      className={`py-1.5 text-[11px] font-medium rounded-lg border cursor-pointer ${
                        selection.animation.entrance === p.value
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Exit preset
                </span>
                <select
                  value={selection.animation.exit}
                  onChange={(e) =>
                    onUpdateAnimation({
                      exit: e.target.value as ObjectAnimationConfig['exit'],
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  {ANIMATION_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
                    <span>Delay</span>
                    <span className="font-mono tabular-nums">
                      {selection.animation.delay.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.1}
                    value={selection.animation.delay}
                    onChange={(e) =>
                      onUpdateAnimation({ delay: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-slate-500 mb-0.5">
                    <span>Duration</span>
                    <span className="font-mono tabular-nums">
                      {selection.animation.duration.toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    value={selection.animation.duration}
                    onChange={(e) =>
                      onUpdateAnimation({ duration: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ALIGN & DISTRIBUTE POPOVER */}
        <div className="relative">
          <button
            type="button"
            title="Align & distribute objects"
            onClick={() => togglePopover('align')}
            className={`h-8 px-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              popover === 'align'
                ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Align</span>
          </button>

          {popover === 'align' && (
            <div className="absolute left-0 top-10 z-30 w-56 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-2">
              <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Align to {selection.count > 1 ? 'selection' : 'artboard'}
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { dir: 'left', Icon: AlignHorizontalJustifyStart, label: 'Left' },
                    { dir: 'center-h', Icon: AlignHorizontalJustifyCenter, label: 'Center H' },
                    { dir: 'right', Icon: AlignHorizontalJustifyEnd, label: 'Right' },
                    { dir: 'top', Icon: AlignVerticalJustifyStart, label: 'Top' },
                    { dir: 'center-v', Icon: AlignVerticalJustifyCenter, label: 'Middle V' },
                    { dir: 'bottom', Icon: AlignVerticalJustifyEnd, label: 'Bottom' },
                  ] as const
                ).map(({ dir, Icon, label }) => (
                  <button
                    key={dir}
                    type="button"
                    title={label}
                    onClick={() => onAlign(dir)}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
              {selection.count >= 3 && (
                <div className="grid grid-cols-2 gap-1 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onAlign('distribute-h')}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                  >
                    <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
                    Dist H
                  </button>
                  <button
                    type="button"
                    onClick={() => onAlign('distribute-v')}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                  >
                    <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
                    Dist V
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Group/Ungroup, Lock, Layer Ordering, Duplicate, Delete */}
      <div className="flex items-center gap-1 shrink-0">
        {selection.kind === 'multi' && (
          <button
            type="button"
            onClick={onGroup}
            title="Group selection (Ctrl+G)"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Group className="w-3.5 h-3.5" />
            <span>Group</span>
          </button>
        )}

        {selection.kind === 'group' && (
          <button
            type="button"
            onClick={onUngroup}
            title="Ungroup (Ctrl+Shift+G)"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Ungroup className="w-3.5 h-3.5" />
            <span>Ungroup</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLock}
          title={selection.locked ? 'Unlock object' : 'Lock object'}
          aria-label={selection.locked ? 'Unlock object' : 'Lock object'}
          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
            selection.locked
              ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          {selection.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
        </button>

        <div
          className="flex items-center gap-0.5 p-0.5 bg-slate-100/80 dark:bg-slate-800 rounded-lg border border-slate-200/70 dark:border-slate-700"
          role="group"
          aria-label="Layer order"
        >
          <button
            type="button"
            onClick={onBringForward}
            disabled={!selection.canBringForward}
            title="Bring forward (Ctrl+])"
            aria-label="Bring forward"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSendBackward}
            disabled={!selection.canSendBackward}
            title="Send backward (Ctrl+[)"
            aria-label="Send backward"
            className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onBringToFront}
            disabled={!selection.canBringForward}
            title="Bring to front"
            aria-label="Bring to front"
            className="hidden xl:inline-flex p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSendToBack}
            disabled={!selection.canSendBackward}
            title="Send to back"
            aria-label="Send to back"
            className="hidden xl:inline-flex p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onDuplicate}
          title="Duplicate (Ctrl+D)"
          aria-label="Duplicate"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onDelete}
          title="Delete (Del)"
          aria-label="Delete"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-800 whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>
    </div>
  );
};
