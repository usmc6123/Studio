import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Bold,
  Copy,
  Italic,
  Minus,
  Plus,
  Trash2,
  Underline,
} from 'lucide-react';
import type { SelectedObjectState } from '../types/design';
import { COLOR_SWATCHES, FONT_FAMILIES } from '../utils/canvasHelpers';

interface PropertiesBarProps {
  selection: SelectedObjectState;
  onUpdateProperty: (prop: string, value: unknown) => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

interface ColorPickerPopoverProps {
  label: string;
  color: string;
  onChange: (value: string) => void;
}

const ColorPickerButton: React.FC<ColorPickerPopoverProps> = ({
  label,
  color,
  onChange,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={label}
        aria-label={label}
        className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <span
          className="w-4 h-4 rounded-sm border border-slate-300/90 shrink-0"
          style={{ backgroundColor: color }}
        />
        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
          {label}
        </span>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-10 z-40 w-52 p-3 bg-white rounded-xl border border-slate-200 shadow-lg">
            <div className="grid grid-cols-6 gap-1.5 mb-2.5">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    onChange(swatch);
                    setOpen(false);
                  }}
                  aria-label={`Select color ${swatch}`}
                  className={`w-6 h-6 rounded-md border transition-transform hover:scale-110 cursor-pointer ${
                    color.toLowerCase() === swatch.toLowerCase()
                      ? 'ring-2 ring-indigo-600 ring-offset-1 border-slate-400'
                      : 'border-slate-200'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>

            <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 cursor-pointer">
              <span className="text-xs text-slate-600">Custom hex</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] text-slate-500 uppercase">
                  {color}
                </span>
                <input
                  type="color"
                  value={color.startsWith('#') ? color : '#111827'}
                  onChange={(e) => onChange(e.target.value)}
                  className="w-6 h-6 rounded border-0 p-0 bg-transparent cursor-pointer"
                />
              </div>
            </label>
          </div>
        </>
      )}
    </div>
  );
};

export const PropertiesBar: React.FC<PropertiesBarProps> = ({
  selection,
  onUpdateProperty,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onDuplicate,
  onDelete,
}) => {
  if (selection.kind === 'none') {
    return (
      <div className="h-12 shrink-0 bg-white border-b border-slate-200/80 px-5 flex items-center justify-between gap-4 text-xs text-slate-500">
        <span className="truncate">
          Select an object on the artboard to style, reorder, or transform it.
        </span>
        <div className="hidden md:flex items-center gap-3 text-[11px] text-slate-400 whitespace-nowrap shrink-0">
          <span>Double-click text to edit</span>
          <span aria-hidden="true">·</span>
          <span>Drop image onto canvas</span>
          <span aria-hidden="true">·</span>
          <span>Delete key removes selection</span>
        </div>
      </div>
    );
  }

  const isBold =
    selection.fontWeight === 'bold' ||
    selection.fontWeight === '700' ||
    Number(selection.fontWeight) >= 600;
  const isItalic = selection.fontStyle === 'italic';

  return (
    <div className="h-12 shrink-0 bg-white border-b border-slate-200/80 px-4 flex items-center justify-between gap-3 overflow-x-auto">
      {/* Left: Type-Specific Controls */}
      <div className="flex items-center gap-2 shrink-0">
        {selection.kind === 'text' && (
          <>
            <select
              aria-label="Font family"
              value={selection.fontFamily}
              onChange={(e) => onUpdateProperty('fontFamily', e.target.value)}
              className="h-8 px-2.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              {FONT_FAMILIES.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>

            <div className="flex items-center h-8 border border-slate-200 rounded-lg bg-white overflow-hidden">
              <button
                type="button"
                aria-label="Decrease font size"
                onClick={() =>
                  onUpdateProperty('fontSize', Math.max(10, selection.fontSize - 2))
                }
                className="px-2 h-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-9 text-center font-mono text-xs text-slate-800 tabular-nums select-none">
                {selection.fontSize}
              </span>
              <button
                type="button"
                aria-label="Increase font size"
                onClick={() =>
                  onUpdateProperty('fontSize', Math.min(180, selection.fontSize + 2))
                }
                className="px-2 h-full text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            <ColorPickerButton
              label="Color"
              color={selection.fill}
              onChange={(val) => onUpdateProperty('fill', val)}
            />

            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100/80 rounded-lg border border-slate-200/70">
              <button
                type="button"
                title="Bold"
                aria-label="Toggle bold"
                onClick={() =>
                  onUpdateProperty('fontWeight', isBold ? '400' : '700')
                }
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  isBold
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Italic"
                aria-label="Toggle italic"
                onClick={() =>
                  onUpdateProperty('fontStyle', isItalic ? 'normal' : 'italic')
                }
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  isItalic
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Underline"
                aria-label="Toggle underline"
                onClick={() => onUpdateProperty('underline', !selection.underline)}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  selection.underline
                    ? 'bg-white text-indigo-700 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden xl:flex items-center gap-0.5 p-0.5 bg-slate-100/80 rounded-lg border border-slate-200/70">
              {(
                [
                  { align: 'left', Icon: AlignLeft, label: 'Align left' },
                  { align: 'center', Icon: AlignCenter, label: 'Align center' },
                  { align: 'right', Icon: AlignRight, label: 'Align right' },
                ] as const
              ).map(({ align, Icon, label }) => (
                <button
                  key={align}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => onUpdateProperty('textAlign', align)}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    selection.textAlign === align
                      ? 'bg-white text-indigo-700 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </>
        )}

        {(selection.kind === 'rect' || selection.kind === 'circle') && (
          <>
            <ColorPickerButton
              label="Fill"
              color={selection.fill}
              onChange={(val) => onUpdateProperty('fill', val)}
            />

            <ColorPickerButton
              label="Border"
              color={selection.stroke}
              onChange={(val) => {
                onUpdateProperty('stroke', val);
                if (selection.strokeWidth === 0) {
                  onUpdateProperty('strokeWidth', 2);
                }
              }}
            />

            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 bg-white">
              <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                Stroke
              </span>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                aria-label="Stroke width"
                value={selection.strokeWidth}
                onChange={(e) =>
                  onUpdateProperty('strokeWidth', Number(e.target.value))
                }
                className="w-16 accent-indigo-600 cursor-pointer"
              />
              <span className="font-mono text-[11px] text-slate-700 tabular-nums w-5 text-right">
                {selection.strokeWidth}
              </span>
            </div>

            {selection.kind === 'rect' && (
              <div className="hidden xl:flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 bg-white">
                <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  Radius
                </span>
                <input
                  type="range"
                  min={0}
                  max={64}
                  step={2}
                  aria-label="Corner radius"
                  value={selection.rx}
                  onChange={(e) => {
                    const radius = Number(e.target.value);
                    onUpdateProperty('rx', radius);
                    onUpdateProperty('ry', radius);
                  }}
                  className="w-16 accent-indigo-600 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-slate-700 tabular-nums w-5 text-right">
                  {selection.rx}
                </span>
              </div>
            )}
          </>
        )}

        {(selection.kind === 'image' ||
          selection.kind === 'multi' ||
          selection.kind === 'other') && (
          <span className="text-xs font-medium text-slate-700 whitespace-nowrap px-1">
            {selection.kind === 'multi'
              ? `${selection.count} objects selected`
              : selection.kind === 'image'
                ? 'Image selected'
                : 'Object selected'}
          </span>
        )}

        {/* Opacity control for all single/multi selections */}
        <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 bg-white">
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
            Opacity
          </span>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            aria-label="Opacity"
            value={Math.round(selection.opacity * 100)}
            onChange={(e) =>
              onUpdateProperty('opacity', Number(e.target.value) / 100)
            }
            className="w-16 accent-indigo-600 cursor-pointer"
          />
          <span className="font-mono text-[11px] text-slate-700 tabular-nums w-8 text-right">
            {Math.round(selection.opacity * 100)}%
          </span>
        </div>
      </div>

      {/* Right: Layer Reordering, Duplicate, Delete */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          className="flex items-center gap-0.5 p-0.5 bg-slate-100/80 rounded-lg border border-slate-200/70"
          role="group"
          aria-label="Layer order"
        >
          <button
            type="button"
            onClick={onBringForward}
            disabled={!selection.canBringForward}
            title="Bring Forward"
            aria-label="Bring forward"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Forward</span>
          </button>
          <button
            type="button"
            onClick={onSendBackward}
            disabled={!selection.canSendBackward}
            title="Send Back"
            aria-label="Send backward"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-md text-slate-700 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">Back</span>
          </button>
          <button
            type="button"
            onClick={onBringToFront}
            disabled={!selection.canBringForward}
            title="Bring to Front"
            aria-label="Bring to front"
            className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ArrowUpToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onSendToBack}
            disabled={!selection.canSendBackward}
            title="Send to Back"
            aria-label="Send to back"
            className="p-1.5 rounded-md text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onDuplicate}
          title="Duplicate (Ctrl+D)"
          aria-label="Duplicate selected object"
          className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onDelete}
          title="Delete (Del)"
          aria-label="Delete selected object"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
};
