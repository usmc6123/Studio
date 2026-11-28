import React, { useEffect, useRef } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  Crop,
  Files,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Lock,
  Scissors,
  Trash2,
  Ungroup,
  Unlink,
  Unlock,
} from 'lucide-react';
import type { SelectedObjectState } from '../types/design';

export interface ContextMenuState {
  x: number;
  y: number;
  hasSelection: boolean;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  selection: SelectedObjectState;
  hasClipboard: boolean;
  onClose: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onToggleLock: () => void;
  onFlip: (axis: 'x' | 'y') => void;
  onEditFrameCrop: () => void;
  onDetachFramePhoto: () => void;
  onRemoveBackground: () => void;
  onDelete: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  menu,
  selection,
  hasClipboard,
  onClose,
  onCopy,
  onPaste,
  onDuplicate,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onGroup,
  onUngroup,
  onToggleLock,
  onFlip,
  onEditFrameCrop,
  onDetachFramePhoto,
  onRemoveBackground,
  onDelete,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = () => onClose();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const left = Math.min(menu.x, window.innerWidth - 230);
  const top = Math.min(menu.y, window.innerHeight - 360);

  const run = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      onContextMenu={(e) => e.preventDefault()}
      style={{ left, top }}
      className="fixed z-50 w-56 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl text-xs text-slate-700 dark:text-slate-200 select-none"
    >
      {menu.hasSelection && (
        <>
          <button
            type="button"
            onClick={() => run(onCopy)}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Copy className="w-3.5 h-3.5 text-slate-400" />
              Copy
            </span>
            <span className="font-mono text-[10px] text-slate-400">⌘C</span>
          </button>

          <button
            type="button"
            onClick={() => run(onDuplicate)}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Files className="w-3.5 h-3.5 text-slate-400" />
              Duplicate
            </span>
            <span className="font-mono text-[10px] text-slate-400">⌘D</span>
          </button>
        </>
      )}

      <button
        type="button"
        disabled={!hasClipboard}
        onClick={() => run(onPaste)}
        className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <span className="flex items-center gap-2">
          <ClipboardPaste className="w-3.5 h-3.5 text-slate-400" />
          Paste
        </span>
        <span className="font-mono text-[10px] text-slate-400">⌘V</span>
      </button>

      {menu.hasSelection && (
        <>
          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          <button
            type="button"
            disabled={!selection.canBringForward}
            onClick={() => run(onBringForward)}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ArrowUp className="w-3.5 h-3.5 text-slate-400" />
              Bring forward
            </span>
            <span className="font-mono text-[10px] text-slate-400">⌘]</span>
          </button>

          <button
            type="button"
            disabled={!selection.canSendBackward}
            onClick={() => run(onSendBackward)}
            className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ArrowDown className="w-3.5 h-3.5 text-slate-400" />
              Send backward
            </span>
            <span className="font-mono text-[10px] text-slate-400">⌘[</span>
          </button>

          <button
            type="button"
            disabled={!selection.canBringForward}
            onClick={() => run(onBringToFront)}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ArrowUpToLine className="w-3.5 h-3.5 text-slate-400" />
            Bring to front
          </button>

          <button
            type="button"
            disabled={!selection.canSendBackward}
            onClick={() => run(onSendToBack)}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5 text-slate-400" />
            Send to back
          </button>

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          {selection.kind === 'multi' && (
            <button
              type="button"
              onClick={() => run(onGroup)}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Group className="w-3.5 h-3.5 text-slate-400" />
                Group selection
              </span>
              <span className="font-mono text-[10px] text-slate-400">⌘G</span>
            </button>
          )}

          {selection.kind === 'group' && (
            <button
              type="button"
              onClick={() => run(onUngroup)}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Ungroup className="w-3.5 h-3.5 text-slate-400" />
                Ungroup
              </span>
              <span className="font-mono text-[10px] text-slate-400">⇧⌘G</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => run(onToggleLock)}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {selection.locked ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-slate-400" />
                Unlock object
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Lock object
              </>
            )}
          </button>

          <div className="flex items-center gap-1 px-2 py-1">
            <button
              type="button"
              onClick={() => run(() => onFlip('x'))}
              className="flex-1 py-1 px-2 rounded-md flex items-center justify-center gap-1 text-[11px] bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <FlipHorizontal2 className="w-3 h-3" />
              Flip H
            </button>
            <button
              type="button"
              onClick={() => run(() => onFlip('y'))}
              className="flex-1 py-1 px-2 rounded-md flex items-center justify-center gap-1 text-[11px] bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <FlipVertical2 className="w-3 h-3" />
              Flip V
            </button>
          </div>

          {selection.kind === 'image' && (
            <>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              {selection.isFramedPhoto && (
                <>
                  <button
                    type="button"
                    onClick={() => run(onEditFrameCrop)}
                    className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Crop className="w-3.5 h-3.5 text-indigo-500" />
                      Adjust photo in frame
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">2× click</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => run(onDetachFramePhoto)}
                    className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Unlink className="w-3.5 h-3.5 text-slate-400" />
                    Detach photo from frame
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => run(onRemoveBackground)}
                className="w-full px-3 py-1.5 flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-medium hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                AI Remove Background
              </button>
            </>
          )}

          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

          <button
            type="button"
            onClick={() => run(onDelete)}
            className="w-full px-3 py-1.5 flex items-center justify-between text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </span>
            <span className="font-mono text-[10px]">Del</span>
          </button>
        </>
      )}
    </div>
  );
};
