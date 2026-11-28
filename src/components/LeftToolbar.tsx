import React, { useRef, useState } from 'react';
import { ImagePlus, Type, Upload } from 'lucide-react';
import { BACKGROUND_SWATCHES } from '../utils/canvasHelpers';

interface LeftToolbarProps {
  canvasBackground: string;
  onAddText: (preset: 'heading' | 'subheading' | 'body') => void;
  onAddRectangle: (rounded?: boolean) => void;
  onAddCircle: () => void;
  onUploadImage: (file: File) => void;
  onChangeBackground: (color: string) => void;
}

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  canvasBackground,
  onAddText,
  onAddRectangle,
  onAddCircle,
  onUploadImage,
  onChangeBackground,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadImage(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadImage(file);
    }
  };

  return (
    <aside className="w-[236px] shrink-0 bg-white border-r border-slate-200/90 flex flex-col overflow-y-auto studio-scroll select-none">
      {/* Text Section */}
      <section className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-900">Text</h2>
          <Type className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onAddText('heading')}
            className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="block font-[family-name:var(--font-sans)] text-[17px] font-bold text-slate-900 group-hover:text-indigo-700 leading-tight">
              Add a heading
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAddText('subheading')}
            className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="block font-[family-name:var(--font-sans)] text-[13.5px] font-semibold text-slate-700 group-hover:text-indigo-700 leading-snug">
              Add a subheading
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAddText('body')}
            className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="block text-xs font-normal text-slate-600 group-hover:text-indigo-700">
              Add body text
            </span>
          </button>
        </div>
      </section>

      {/* Shapes Section */}
      <section className="p-4 border-b border-slate-100">
        <h2 className="text-xs font-semibold text-slate-900 mb-3">Shapes</h2>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onAddRectangle(false)}
            className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Add Rectangle"
          >
            <div className="w-7 h-5 bg-indigo-500/85 group-hover:bg-indigo-600 transition-colors" />
            <span className="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700 whitespace-nowrap">
              Rect
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAddRectangle(true)}
            className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Add Rounded Rectangle"
          >
            <div className="w-7 h-5 rounded-md bg-amber-500/85 group-hover:bg-amber-500 transition-colors" />
            <span className="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700 whitespace-nowrap">
              Card
            </span>
          </button>

          <button
            type="button"
            onClick={onAddCircle}
            className="flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Add Circle"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500/85 group-hover:bg-emerald-600 transition-colors" />
            <span className="text-[11px] font-medium text-slate-600 group-hover:text-indigo-700 whitespace-nowrap">
              Circle
            </span>
          </button>
        </div>
      </section>

      {/* Image Upload Section */}
      <section className="p-4 border-b border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-900">Uploads</h2>
          <ImagePlus className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleDrop}
          className={`w-full py-5 px-3 rounded-xl border border-dashed flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            isDraggingFile
              ? 'border-indigo-500 bg-indigo-50/80 text-indigo-700'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-700'
          }`}
        >
          <div className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
            <Upload className="w-4 h-4 text-indigo-600" />
          </div>
          <div>
            <span className="block text-xs font-semibold text-slate-800">
              Upload image
            </span>
            <span className="block text-[11px] text-slate-500 mt-0.5">
              PNG, JPG, WebP or SVG
            </span>
          </div>
        </button>
      </section>

      {/* Artboard Background Section */}
      <section className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-slate-900">Artboard Color</h2>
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
                aria-label={`Set artboard background to ${swatch.label}`}
                onClick={() => onChangeBackground(swatch.value)}
                className={`h-8 rounded-lg border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isSelected
                    ? 'ring-2 ring-indigo-600 ring-offset-1 border-slate-300'
                    : 'border-slate-200 hover:scale-[1.04]'
                }`}
                style={{ backgroundColor: swatch.value }}
              />
            );
          })}
        </div>

        <label className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 transition-colors cursor-pointer">
          <span className="text-xs font-medium text-slate-700">Custom color</span>
          <div className="flex items-center gap-2">
            <span
              className="w-5 h-5 rounded-md border border-slate-300 shadow-2xs"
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
    </aside>
  );
};
