import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  Dices,
  ExternalLink,
  Ghost,
  Image as ImageIcon,
  Layers,
  Mountain,
  PawPrint,
  Plus,
  RefreshCw,
  Search,
  Shapes,
  Shuffle,
  Snowflake,
  Sparkles,
  User,
  Wand2,
  X,
} from 'lucide-react';
import {
  GEMINI_PRESETS,
  GEMINI_PRESET_CATEGORIES,
  buildGeminiPresetPrompt,
  buildMashupPrompt,
  buildSurpriseMePrompt,
  pickRandomMashupPair,
  type GeminiPresetCategory,
  type GeminiPresetItem,
} from '../data/geminiPresets';

const GEMINI_WEB_URL = 'https://gemini.google.com/app';

interface GeminiPresetsPanelProps {
  onSwitchToInAppAi: () => void;
  onNotify: (text: string, tone?: 'default' | 'success' | 'error') => void;
}

type ActivePromptSource =
  | { kind: 'single'; preset: GeminiPresetItem }
  | { kind: 'surprise'; preset: GeminiPresetItem; styleLabel: string }
  | { kind: 'mashup'; presetA: GeminiPresetItem; presetB: GeminiPresetItem; styleLabel: string };

const CATEGORY_ICONS: Record<
  GeminiPresetCategory,
  React.ComponentType<{ className?: string }>
> = {
  backgrounds: ImageIcon,
  spooky: Ghost,
  holiday: Snowflake,
  animals: PawPrint,
  objects: Shapes,
  characters: User,
  scenes: Mountain,
  textures: Layers,
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const GeminiPresetsPanel: React.FC<GeminiPresetsPanelProps> = ({
  onSwitchToInAppAi,
  onNotify,
}) => {
  const [activeCategory, setActiveCategory] = useState<GeminiPresetCategory>('backgrounds');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectInput, setSubjectInput] = useState('');

  // Prompt output state
  const [promptSource, setPromptSource] = useState<ActivePromptSource | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [activeMood, setActiveMood] = useState('');
  const [copiedJustNow, setCopiedJustNow] = useState(false);

  // Mashup mode state
  const [mashupMode, setMashupMode] = useState(false);
  const [mashupSlotA, setMashupSlotA] = useState<GeminiPresetItem | null>(null);
  const [mashupSlotB, setMashupSlotB] = useState<GeminiPresetItem | null>(null);

  const categoryMeta = useMemo(
    () =>
      GEMINI_PRESET_CATEGORIES.find((c) => c.id === activeCategory) ??
      GEMINI_PRESET_CATEGORIES[0],
    [activeCategory]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visiblePresets = useMemo(() => {
    if (trimmedQuery) {
      return GEMINI_PRESETS.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmedQuery) ||
          p.subtitle.toLowerCase().includes(trimmedQuery) ||
          p.category.toLowerCase().includes(trimmedQuery)
      );
    }
    return GEMINI_PRESETS.filter((p) => p.category === activeCategory);
  }, [activeCategory, trimmedQuery]);

  const { themedPresets, stylePresets } = useMemo(() => {
    const themed = visiblePresets.filter((p) => p.kind === 'themed');
    const styles = visiblePresets.filter((p) => p.kind !== 'themed');
    return { themedPresets: themed, stylePresets: styles };
  }, [visiblePresets]);

  const markCopiedFeedback = () => {
    setCopiedJustNow(true);
    window.setTimeout(() => setCopiedJustNow(false), 2200);
  };

  const copyAndNotify = (prompt: string, successMessage: string) => {
    void copyTextToClipboard(prompt).then((copied) => {
      if (copied) {
        markCopiedFeedback();
        onNotify(successMessage, 'success');
      } else {
        onNotify('Prompt ready below — click Copy to copy it', 'default');
      }
    });
  };

  const generateSingle = (preset: GeminiPresetItem) => {
    const supportsSubject = GEMINI_PRESET_CATEGORIES.find(
      (c) => c.id === preset.category
    )?.supportsSubject;
    const built = buildGeminiPresetPrompt(
      preset,
      supportsSubject ? subjectInput : undefined
    );
    setPromptSource({ kind: 'single', preset });
    setGeneratedPrompt(built.prompt);
    setActiveMood(built.mood);
    setCopiedJustNow(false);
  };

  const handleSurpriseMe = () => {
    const { preset, style, built } = buildSurpriseMePrompt(
      categoryMeta.supportsSubject ? subjectInput : undefined
    );
    setMashupMode(false);
    setActiveCategory(preset.category);
    if (searchQuery) setSearchQuery('');
    setPromptSource({ kind: 'surprise', preset, styleLabel: style.label });
    setGeneratedPrompt(built.prompt);
    setActiveMood(built.mood);
    setCopiedJustNow(false);
  };

  const generateMashup = (
    presetA: GeminiPresetItem,
    presetB: GeminiPresetItem
  ) => {
    const built = buildMashupPrompt(presetA, presetB, subjectInput || undefined);
    setPromptSource({
      kind: 'mashup',
      presetA,
      presetB,
      styleLabel: built.styleLabel || built.style.label,
    });
    setGeneratedPrompt(built.prompt);
    setActiveMood(built.mood);
    setCopiedJustNow(false);
  };

  const handleRandomMashup = () => {
    const [a, b] = pickRandomMashupPair();
    setMashupSlotA(a);
    setMashupSlotB(b);
    generateMashup(a, b);
  };

  const handleCardClick = (preset: GeminiPresetItem) => {
    if (!mashupMode) {
      generateSingle(preset);
      return;
    }

    // In Mashup Mode: clicking selects/deselects Slot #1 and Slot #2 and populates the prompt box
    if (mashupSlotA?.id === preset.id) {
      setMashupSlotA(null);
      return;
    }
    if (mashupSlotB?.id === preset.id) {
      setMashupSlotB(null);
      return;
    }

    if (!mashupSlotA) {
      setMashupSlotA(preset);
      if (mashupSlotB) {
        generateMashup(preset, mashupSlotB);
      }
      return;
    }

    setMashupSlotB(preset);
    generateMashup(mashupSlotA, preset);
  };

  const handleShuffleActive = () => {
    if (!promptSource) return;
    if (promptSource.kind === 'single') {
      generateSingle(promptSource.preset);
    } else if (promptSource.kind === 'surprise') {
      handleSurpriseMe();
    } else {
      generateMashup(promptSource.presetA, promptSource.presetB);
    }
  };

  const handleManualCopy = () => {
    if (!generatedPrompt.trim()) return;
    copyAndNotify(generatedPrompt, 'Prompt copied to clipboard');
  };

  const renderPresetCard = (preset: GeminiPresetItem) => {
    const isSlotA = mashupMode && mashupSlotA?.id === preset.id;
    const isSlotB = mashupMode && mashupSlotB?.id === preset.id;
    const isActiveSingle =
      !mashupMode &&
      ((promptSource?.kind === 'single' && promptSource.preset.id === preset.id) ||
        (promptSource?.kind === 'surprise' && promptSource.preset.id === preset.id));

    return (
      <button
        key={preset.id}
        type="button"
        aria-pressed={isSlotA || isSlotB || isActiveSingle}
        onClick={() => handleCardClick(preset)}
        title={
          mashupMode
            ? isSlotA || isSlotB
              ? `Remove ${preset.name} from Mashup`
              : mashupSlotA
                ? `Combine ${mashupSlotA.name} + ${preset.name}`
                : `Pick ${preset.name} as Mashup #1`
            : `Select ${preset.name} and generate a fresh prompt`
        }
        className={`group flex flex-col rounded-2xl overflow-hidden border bg-white dark:bg-slate-800/80 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer text-left ${
          isSlotA
            ? 'border-fuchsia-500 ring-2 ring-fuchsia-500/30 shadow-sm'
            : isSlotB
              ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-sm'
              : isActiveSingle
                ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-sm'
                : 'border-slate-200/90 dark:border-slate-700/90 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600'
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
          <img
            src={preset.previewUrl}
            alt={`${preset.name} preview`}
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

          {isSlotA || isSlotB ? (
            <div
              className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-white shadow-xs ${
                isSlotA ? 'bg-fuchsia-600' : 'bg-indigo-600'
              }`}
            >
              {isSlotA ? '#1' : '#2'}
            </div>
          ) : isActiveSingle ? (
            <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-indigo-600 text-white shadow-xs flex items-center justify-center">
              <Check className="w-3 h-3" />
            </div>
          ) : mashupMode ? (
            <div className="absolute top-2 right-2 w-6 h-6 rounded-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs shadow-xs flex items-center justify-center text-slate-700 dark:text-slate-200 opacity-0 group-hover:opacity-100 transition-opacity">
              <Plus className="w-3.5 h-3.5" />
            </div>
          ) : null}
        </div>

        <div className="p-2 flex-1 flex flex-col justify-between text-left w-full">
          <span
            className={`text-[11.5px] font-semibold leading-tight transition-colors line-clamp-1 ${
              isActiveSingle
                ? 'text-indigo-600 dark:text-indigo-400'
                : 'text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
            }`}
          >
            {preset.name}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-1">
            {preset.subtitle}
          </span>
        </div>
      </button>
    );
  };

  const promptTitle = useMemo(() => {
    if (!promptSource) return '';
    if (promptSource.kind === 'single') return `${promptSource.preset.name} Prompt`;
    if (promptSource.kind === 'surprise') return `Surprise: ${promptSource.preset.name}`;
    return `${promptSource.presetA.name} + ${promptSource.presetB.name}`;
  }, [promptSource]);

  const promptMetaLine = useMemo(() => {
    if (!promptSource) return activeMood ? `Mood: ${activeMood}` : '';
    if (promptSource.kind === 'surprise') {
      return `${promptSource.styleLabel}${activeMood ? ` · ${activeMood}` : ''}`;
    }
    if (promptSource.kind === 'mashup') {
      return `Mashup · ${promptSource.styleLabel}`;
    }
    return activeMood ? `Mood: ${activeMood}` : '';
  }, [promptSource, activeMood]);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col h-full bg-white dark:bg-slate-900"
    >
      {/* Header + Fun Extras + Category Tabs */}
      <div className="px-3.5 pt-3.5 pb-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-xs">
                <Wand2 className="w-3.5 h-3.5 text-white" />
              </div>
              <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Gemini Presets
              </h2>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                {GEMINI_PRESETS.length}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
              Build vivid prompts for your own{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">
                gemini.google.com
              </span>{' '}
              account — zero API cost.
            </p>
          </div>
        </div>

        {/* Fun Extras: Big Surprise Me Button + Mashup Mode Toggle */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleSurpriseMe}
            title="Pick a random preset + random wild art style and fill the prompt box"
            className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 hover:from-indigo-500 hover:via-violet-500 hover:to-fuchsia-500 text-white text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>Surprise Me</span>
          </button>

          <button
            type="button"
            onClick={() => setMashupMode((prev) => !prev)}
            title="Combine ANY two presets into one gloriously absurd prompt"
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              mashupMode
                ? 'bg-fuchsia-600 border-fuchsia-600 text-white shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-fuchsia-400 hover:text-fuchsia-600 dark:hover:text-fuchsia-400'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Mashup</span>
          </button>
        </div>

        {/* Interactive Mashup Composer Bar */}
        <AnimatePresence initial={false}>
          {mashupMode && (
            <motion.div
              key="mashup-composer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-fuchsia-50 via-violet-50/70 to-indigo-50 dark:from-fuchsia-950/40 dark:via-violet-950/35 dark:to-indigo-950/40 border border-fuchsia-200/80 dark:border-fuchsia-800/60 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10.5px] font-bold text-fuchsia-800 dark:text-fuchsia-300">
                    Pick any 2 presets across any tabs
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleRandomMashup}
                      title="Fill with a random hilarious pair"
                      className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/90 dark:bg-slate-900/80 border border-fuchsia-200 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-100 dark:hover:bg-fuchsia-950 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Dices className="w-2.5 h-2.5" />
                      Random
                    </button>
                    {(mashupSlotA || mashupSlotB) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMashupSlotA(null);
                          setMashupSlotB(null);
                        }}
                        className="px-1.5 py-0.5 rounded-md text-[10px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Two Mashup Slots */}
                <div className="flex items-center gap-1.5">
                  <div
                    className={`flex-1 min-w-0 rounded-xl border px-2 py-1.5 flex items-center gap-1.5 text-[11px] ${
                      mashupSlotA
                        ? 'bg-white dark:bg-slate-900 border-fuchsia-400 text-slate-900 dark:text-white font-semibold'
                        : 'bg-white/60 dark:bg-slate-900/40 border-dashed border-fuchsia-300 dark:border-fuchsia-700 text-slate-400'
                    }`}
                  >
                    {mashupSlotA ? (
                      <>
                        <img
                          src={mashupSlotA.previewUrl}
                          alt=""
                          className="w-5 h-5 rounded-md object-cover shrink-0"
                        />
                        <span className="truncate flex-1">{mashupSlotA.name}</span>
                        <button
                          type="button"
                          onClick={() => setMashupSlotA(null)}
                          aria-label="Clear first mashup preset"
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <span className="truncate">1. Pick first…</span>
                    )}
                  </div>

                  <span className="text-xs font-black text-fuchsia-600 dark:text-fuchsia-400 shrink-0">
                    +
                  </span>

                  <div
                    className={`flex-1 min-w-0 rounded-xl border px-2 py-1.5 flex items-center gap-1.5 text-[11px] ${
                      mashupSlotB
                        ? 'bg-white dark:bg-slate-900 border-indigo-400 text-slate-900 dark:text-white font-semibold'
                        : 'bg-white/60 dark:bg-slate-900/40 border-dashed border-indigo-300 dark:border-indigo-700 text-slate-400'
                    }`}
                  >
                    {mashupSlotB ? (
                      <>
                        <img
                          src={mashupSlotB.previewUrl}
                          alt=""
                          className="w-5 h-5 rounded-md object-cover shrink-0"
                        />
                        <span className="truncate flex-1">{mashupSlotB.name}</span>
                        <button
                          type="button"
                          onClick={() => setMashupSlotB(null)}
                          aria-label="Clear second mashup preset"
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <span className="truncate">2. Pick second…</span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Separate In-App AI quick switch */}
        <button
          type="button"
          onClick={onSwitchToInAppAi}
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-slate-50/80 dark:bg-slate-800/60 hover:border-indigo-300 dark:hover:border-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-indigo-500" />
            <span>Want 1-click auto-insert via API?</span>
          </span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            AI Studio →
          </span>
        </button>

        {/* 8 Category Tabs (4x2 clean grid) */}
        <div
          role="tablist"
          aria-label="Gemini preset categories"
          className="grid grid-cols-4 gap-1 pt-0.5"
        >
          {GEMINI_PRESET_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id];
            const isActive = cat.id === activeCategory && !trimmedQuery;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setActiveCategory(cat.id);
                  if (trimmedQuery) setSearchQuery('');
                }}
                className={`relative px-1.5 py-1.5 rounded-xl text-[10.5px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate w-full text-center leading-tight">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Quick Search across all 116 presets */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search all ${GEMINI_PRESETS.length} presets…`}
            className="w-full pl-8 pr-7 py-1.5 text-[11px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear preset search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body: Optional Subject Input + Preset Cards Grid */}
      <div className="flex-1 overflow-y-auto studio-scroll p-3.5 space-y-3.5">
        <AnimatePresence initial={false} mode="wait">
          {!trimmedQuery && categoryMeta.supportsSubject && (
            <motion.div
              key={`subject-${activeCategory}`}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <label
                  htmlFor="gemini-preset-subject"
                  className="text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                >
                  Subject or Twist ({categoryMeta.label})
                </label>
                {subjectInput && (
                  <button
                    type="button"
                    onClick={() => setSubjectInput('')}
                    className="text-[10px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="gemini-preset-subject"
                type="text"
                value={subjectInput}
                onChange={(e) => setSubjectInput(e.target.value)}
                placeholder={categoryMeta.subjectPlaceholder}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
              {categoryMeta.subjectSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {categoryMeta.subjectSuggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubjectInput(s)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-medium border transition-colors cursor-pointer ${
                        subjectInput === s
                          ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 hover:border-indigo-300 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Preset Cards */}
        <motion.div
          key={trimmedQuery ? `search-${trimmedQuery}` : activeCategory}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="space-y-4"
        >
          {visiblePresets.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                No presets match "{searchQuery}"
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <>
              {themedPresets.length > 0 && (
                <div className="space-y-2">
                  {stylePresets.length > 0 && (
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Themed Presets ({themedPresets.length})
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {themedPresets.map(renderPresetCard)}
                  </div>
                </div>
              )}

              {stylePresets.length > 0 && (
                <div className="space-y-2">
                  {themedPresets.length > 0 && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Art Styles ({stylePresets.length})
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {stylePresets.map(renderPresetCard)}
                  </div>
                </div>
              )}
            </>
          )}
        </motion.div>
      </div>

      {/* Bottom Editable Prompt Card with Explicit Copy prompt + Open Gemini Buttons */}
      <AnimatePresence initial={false}>
        {promptSource && generatedPrompt ? (
          <motion.div
            key="active-prompt-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="shrink-0 p-3.5 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-950/90 space-y-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[11px] font-bold text-slate-900 dark:text-white truncate">
                  {promptTitle}
                </span>
                {promptMetaLine && (
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate capitalize">
                    {promptMetaLine}
                  </span>
                )}
              </div>

              <button
                type="button"
                title="Regenerate with fresh style, mood, color & lighting"
                onClick={handleShuffleActive}
                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Remix</span>
              </button>
            </div>

            <textarea
              aria-label="Editable Gemini prompt"
              rows={3}
              value={generatedPrompt}
              onChange={(e) => setGeneratedPrompt(e.target.value)}
              className="w-full p-2.5 text-[11px] leading-relaxed rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none resize-none studio-scroll select-text"
            />

            {/* Side-by-side explicit actions: Copy prompt + Open Gemini */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleManualCopy}
                className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  copiedJustNow
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                }`}
              >
                {copiedJustNow ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy prompt</span>
                  </>
                )}
              </button>

              <a
                href={GEMINI_WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors"
              >
                <span>Open Gemini</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/70 rounded-xl px-2.5 py-1.5 leading-snug">
              Paste in Gemini, generate, then drag your image back onto the canvas.
            </p>
          </motion.div>
        ) : (
          <div className="shrink-0 px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {mashupMode
                ? 'Mashup mode active — click any two preset cards to build a combined prompt below.'
                : 'Click any preset card or hit Surprise Me to build an editable prompt below — then copy and open Gemini whenever you’re ready.'}
            </p>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
