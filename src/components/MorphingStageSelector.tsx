import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MorphingPopover,
  MorphingPopoverTrigger,
  MorphingPopoverContent,
} from './ui/morphing-popover';
import { STAGES_HIERARCHY, StageHierarchySelection, StageItem } from '../data/stagesData';

interface MorphingStageSelectorProps {
  currentSelection: StageHierarchySelection | null;
  onSelect: (selection: StageHierarchySelection) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export const MorphingStageSelector: React.FC<MorphingStageSelectorProps> = ({
  currentSelection,
  onSelect,
  isOpen: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  className = '',
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  // Hierarchy Navigation state
  const [selectedSuperStage, setSelectedSuperStage] = useState<StageItem | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageItem | null>(null);
  const [selectedSubStage, setSelectedSubStage] = useState<StageItem | null>(null);
  const [selectedSubSubStage, setSelectedSubSubStage] = useState<StageItem | null>(null);

  // Search filter query
  const [searchQuery, setSearchQuery] = useState('');

  // Custom stage input modal
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [customText, setCustomText] = useState('');

  // Reset internal step when opening if needed
  const handleOpenChange = (nextOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(nextOpen);
    }
    controlledOnOpenChange?.(nextOpen);
    if (!nextOpen) {
      setSearchQuery('');
      setIsAddingCustom(false);
      setCustomText('');
    }
  };

  // Flattened search index across all 4 levels
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase().trim();
    const results: {
      superStage: StageItem;
      stage: StageItem;
      subStage: StageItem;
      subSubStage: StageItem;
      fullPath: string;
    }[] = [];

    for (const sup of STAGES_HIERARCHY) {
      for (const stg of sup.children || []) {
        for (const sub of stg.children || []) {
          for (const sss of sub.children || []) {
            if (
              sup.name.toLowerCase().includes(q) ||
              stg.name.toLowerCase().includes(q) ||
              sub.name.toLowerCase().includes(q) ||
              sss.name.toLowerCase().includes(q) ||
              (sss.code && sss.code.toLowerCase().includes(q))
            ) {
              results.push({
                superStage: sup,
                stage: stg,
                subStage: sub,
                subSubStage: sss,
                fullPath: `${sup.name} › ${stg.name} › ${sub.name} › ${sss.name}`,
              });
            }
          }
        }
      }
    }
    return results.slice(0, 15);
  }, [searchQuery]);

  const handleApplySelection = (
    sup: StageItem,
    stg: StageItem,
    sub: StageItem,
    sss: StageItem
  ) => {
    const selection: StageHierarchySelection = {
      superStage: sup.name,
      stage: stg.name,
      subStage: sub.name,
      subSubStage: sss.name,
      fullPath: `${sup.name} › ${stg.name} › ${sub.name} › ${sss.name}`,
    };
    onSelect(selection);
    handleOpenChange(false);
  };

  const handleApplyCustom = () => {
    if (!customText.trim()) return;
    const supName = selectedSuperStage?.name || 'Custom Super Stage';
    const stgName = selectedStage?.name || 'Custom Stage';
    const subName = selectedSubStage?.name || 'Custom Sub-Stage';
    const sssName = customText.trim();

    const selection: StageHierarchySelection = {
      superStage: supName,
      stage: stgName,
      subStage: subName,
      subSubStage: sssName,
      fullPath: `${supName} › ${stgName} › ${subName} › ${sssName}`,
    };
    onSelect(selection);
    setCustomText('');
    setIsAddingCustom(false);
    handleOpenChange(false);
  };

  // Determine current active level
  const currentLevel = selectedSubStage
    ? 4
    : selectedStage
    ? 3
    : selectedSuperStage
    ? 2
    : 1;

  return (
    <MorphingPopover open={isOpen} onOpenChange={handleOpenChange} className={className}>
      {/* Trigger Button: Sleek icon button placed directly below Trade button */}
      <MorphingPopoverTrigger asChild>
        <button
          type="button"
          className="w-11 h-11 rounded-r-2xl bg-black/90 hud-glass border-r border-y border-emerald-400/80 shadow-2xl active:scale-95 transition-all text-emerald-400 hover:text-white flex items-center justify-center cursor-pointer group relative"
          title={
            currentSelection
              ? `Active Stage: ${currentSelection.fullPath}`
              : 'Select Super Stage & Multi-Stage Hierarchy'
          }
        >
          <span className="material-symbols-outlined text-[20px] text-emerald-400 group-hover:scale-110 transition-transform">
            account_tree
          </span>

          {/* Active indicator dot when a stage hierarchy is selected */}
          {currentSelection && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-black animate-pulse" />
          )}
        </button>
      </MorphingPopoverTrigger>

      {/* Morphing Popover Content */}
      <MorphingPopoverContent className="w-[94vw] max-w-[480px] h-[600px] max-h-[88vh] flex flex-col p-0 bg-[#160a08]/98 border border-emerald-500/40 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl text-white overflow-hidden">
        {/* Top Header */}
        <div className="p-3.5 bg-gradient-to-r from-[#2a130f] via-[#210e0b] to-[#1a0a08] border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[18px] text-emerald-400">
                  account_tree
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-black tracking-wider uppercase text-white truncate">
                  Multi-Stage Hierarchy
                </h3>
                <p className="text-[10px] text-emerald-400/80 font-mono truncate">
                  Super Stage › Stage › Sub Stage › Sub-sub Stage
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenChange(false)}
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="mt-2.5 relative">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-white/40">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stages (rebar, PCC, slump, ATT, shuttering)..."
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white placeholder-white/40 focus:outline-none focus:border-emerald-400/60 focus:ring-1 focus:ring-emerald-400/40 font-mono transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-[14px]"
              >
                ✕
              </button>
            )}
          </div>

          {/* Interactive Breadcrumbs Bar */}
          {!searchQuery && (
            <div className="mt-2.5 flex items-center gap-1 text-[10px] font-mono overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedSuperStage(null);
                  setSelectedStage(null);
                  setSelectedSubStage(null);
                  setSelectedSubSubStage(null);
                }}
                className={`px-2 py-0.5 rounded cursor-pointer transition-colors shrink-0 ${
                  currentLevel === 1
                    ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-400/40'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                Super Stage
              </button>

              {selectedSuperStage && (
                <>
                  <span className="text-white/30 text-[10px]">›</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStage(null);
                      setSelectedSubStage(null);
                      setSelectedSubSubStage(null);
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors max-w-[120px] truncate shrink-0 ${
                      currentLevel === 2
                        ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-400/40'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {selectedSuperStage.name}
                  </button>
                </>
              )}

              {selectedStage && (
                <>
                  <span className="text-white/30 text-[10px]">›</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubStage(null);
                      setSelectedSubSubStage(null);
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors max-w-[120px] truncate shrink-0 ${
                      currentLevel === 3
                        ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-400/40'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {selectedStage.name}
                  </button>
                </>
              )}

              {selectedSubStage && (
                <>
                  <span className="text-white/30 text-[10px]">›</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubSubStage(null);
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer transition-colors max-w-[120px] truncate shrink-0 ${
                      currentLevel === 4
                        ? 'bg-emerald-500/30 text-emerald-300 font-bold border border-emerald-400/40'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {selectedSubStage.name}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {/* SEARCH RESULTS VIEW */}
          {searchQuery ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-white/50 px-1">
                <span>Matching Nodes ({searchResults.length})</span>
                <span>Click to select</span>
              </div>
              {searchResults.length === 0 ? (
                <div className="text-center py-10 text-white/50 text-xs">
                  No matching stages found for &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                searchResults.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      handleApplySelection(
                        item.superStage,
                        item.stage,
                        item.subStage,
                        item.subSubStage
                      )
                    }
                    className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/50 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-300 group-hover:text-emerald-200">
                        {item.subSubStage.name}
                      </span>
                      {item.subSubStage.code && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                          {item.subSubStage.code}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-white/50 font-mono mt-1">
                      {item.superStage.name} › {item.stage.name} › {item.subStage.name}
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {/* LEVEL 1: SUPER STAGES */}
              {currentLevel === 1 && (
                <motion.div
                  key="level-1"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-white/70 px-1 uppercase tracking-wider">
                    <span>1. Select Super Stage</span>
                    <span className="text-emerald-400 font-mono text-[10px]">
                      {STAGES_HIERARCHY.length} Categories
                    </span>
                  </div>

                  {STAGES_HIERARCHY.map((sup) => (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() => setSelectedSuperStage(sup)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/40 transition-all cursor-pointer group flex items-start justify-between gap-3 active:scale-[0.99]"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/30">
                          <span className="material-symbols-outlined text-[20px] text-emerald-400">
                            {sup.icon || 'folder'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                              {sup.name}
                            </span>
                            {sup.code && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                                {sup.code}
                              </span>
                            )}
                          </div>
                          {sup.description && (
                            <p className="text-[10px] text-white/50 line-clamp-1 mt-0.5">
                              {sup.description}
                            </p>
                          )}
                          <span className="text-[9px] font-mono text-emerald-400/80 mt-1 inline-block">
                            {sup.children?.length || 0} Stages inside →
                          </span>
                        </div>
                      </div>

                      <span className="material-symbols-outlined text-[18px] text-white/40 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}

              {/* LEVEL 2: STAGES */}
              {currentLevel === 2 && selectedSuperStage && (
                <motion.div
                  key="level-2"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-white/70 px-1 uppercase tracking-wider">
                    <span>2. Select Stage</span>
                    <button
                      type="button"
                      onClick={() => setSelectedSuperStage(null)}
                      className="text-emerald-400 hover:underline text-[10px] font-mono flex items-center gap-0.5"
                    >
                      ← Back to Super Stage
                    </button>
                  </div>

                  {selectedSuperStage.children?.map((stg) => (
                    <button
                      key={stg.id}
                      type="button"
                      onClick={() => setSelectedStage(stg)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/40 transition-all cursor-pointer group flex items-center justify-between gap-3 active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-amber/20 border border-amber/40 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[18px] text-amber">
                            {stg.icon || 'view_list'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white group-hover:text-amber transition-colors">
                              {stg.name}
                            </span>
                            {stg.code && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                                {stg.code}
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] font-mono text-white/50">
                            {stg.children?.length || 0} Sub-stages available
                          </span>
                        </div>
                      </div>

                      <span className="material-symbols-outlined text-[18px] text-white/40 group-hover:text-amber group-hover:translate-x-0.5 transition-all">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}

              {/* LEVEL 3: SUB-STAGES */}
              {currentLevel === 3 && selectedStage && (
                <motion.div
                  key="level-3"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-white/70 px-1 uppercase tracking-wider">
                    <span>3. Select Sub-Stage</span>
                    <button
                      type="button"
                      onClick={() => setSelectedStage(null)}
                      className="text-amber hover:underline text-[10px] font-mono flex items-center gap-0.5"
                    >
                      ← Back to Stages
                    </button>
                  </div>

                  {selectedStage.children?.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubStage(sub)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-accent/40 transition-all cursor-pointer group flex items-center justify-between gap-3 active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[18px] text-accent">
                            alt_route
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white group-hover:text-accent transition-colors">
                              {sub.name}
                            </span>
                            {sub.code && (
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                                {sub.code}
                              </span>
                            )}
                          </div>
                          <span className="text-[9px] font-mono text-white/50">
                            {sub.children?.length || 0} Sub-sub inspection checkpoints
                          </span>
                        </div>
                      </div>

                      <span className="material-symbols-outlined text-[18px] text-white/40 group-hover:text-accent group-hover:translate-x-0.5 transition-all">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}

              {/* LEVEL 4: SUB-SUB STAGES (LEAF SELECTION) */}
              {currentLevel === 4 && selectedSubStage && selectedSuperStage && selectedStage && (
                <motion.div
                  key="level-4"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-white/70 px-1 uppercase tracking-wider">
                    <span>4. Choose Sub-Sub Stage</span>
                    <button
                      type="button"
                      onClick={() => setSelectedSubStage(null)}
                      className="text-accent hover:underline text-[10px] font-mono flex items-center gap-0.5"
                    >
                      ← Back to Sub-Stages
                    </button>
                  </div>

                  {selectedSubStage.children?.map((sss) => {
                    const isSelected =
                      currentSelection?.subSubStage === sss.name &&
                      currentSelection?.subStage === selectedSubStage.name;

                    return (
                      <button
                        key={sss.id}
                        type="button"
                        onClick={() =>
                          handleApplySelection(
                            selectedSuperStage,
                            selectedStage,
                            selectedSubStage,
                            sss
                          )
                        }
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer group flex items-start justify-between gap-3 active:scale-[0.99] ${
                          isSelected
                            ? 'bg-emerald-500/25 border-emerald-400 text-white shadow-lg shadow-emerald-500/10'
                            : 'bg-white/5 hover:bg-emerald-500/15 border-white/10 hover:border-emerald-400/50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span className="material-symbols-outlined text-[18px] text-emerald-400 mt-0.5 shrink-0">
                            {isSelected ? 'check_circle' : 'radio_button_unchecked'}
                          </span>
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white group-hover:text-emerald-300">
                              {sss.name}
                            </span>
                            {sss.code && (
                              <div className="text-[9px] font-mono text-emerald-400/80 mt-0.5">
                                Code: {sss.code}
                              </div>
                            )}
                          </div>
                        </div>

                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30 shrink-0">
                          Apply
                        </span>
                      </button>
                    );
                  })}

                  {/* Add Custom Sub-Sub Stage Option */}
                  <div className="pt-2">
                    {isAddingCustom ? (
                      <div className="p-3 rounded-xl bg-black/60 border border-emerald-400/50 space-y-2">
                        <label className="text-[10px] font-mono text-white/70 block">
                          Enter Custom Sub-Sub Stage:
                        </label>
                        <input
                          type="text"
                          value={customText}
                          onChange={(e) => setCustomText(e.target.value)}
                          placeholder="e.g. Concrete moisture sensor verification"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder-white/40 focus:outline-none focus:border-emerald-400"
                          autoFocus
                        />
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingCustom(false);
                              setCustomText('');
                            }}
                            className="px-2.5 py-1 text-[10px] font-mono text-white/60 hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleApplyCustom}
                            disabled={!customText.trim()}
                            className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-black font-bold text-[10px] uppercase font-mono"
                          >
                            Save & Select
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsAddingCustom(true)}
                        className="w-full py-2.5 px-3 rounded-xl border border-dashed border-white/20 hover:border-emerald-400/60 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-mono flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-400">
                          add_circle
                        </span>
                        <span>+ Add Custom Sub-Sub Stage</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* Bottom Current Selection Status Bar */}
        <div className="p-3 bg-black/80 border-t border-white/10 shrink-0">
          <div className="flex items-center justify-between text-[10px] font-mono text-white/60 mb-1">
            <span className="uppercase tracking-wider">Active Stage Path:</span>
            {currentSelection && (
              <button
                type="button"
                onClick={() => {
                  onSelect({
                    superStage: '',
                    stage: '',
                    subStage: '',
                    subSubStage: '',
                    fullPath: '',
                  });
                  setSelectedSuperStage(null);
                  setSelectedStage(null);
                  setSelectedSubStage(null);
                  setSelectedSubSubStage(null);
                }}
                className="text-red-400 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="p-2 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-emerald-300 truncate">
            {currentSelection?.fullPath ? (
              <span className="font-bold">{currentSelection.fullPath}</span>
            ) : (
              <span className="text-white/40 italic">No stage hierarchy selected yet</span>
            )}
          </div>
        </div>
      </MorphingPopoverContent>
    </MorphingPopover>
  );
};
