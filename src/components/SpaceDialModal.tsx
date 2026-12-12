import React from 'react';
import { ALL_SPACES } from '../data/initialData';

interface SpaceDialModalProps {
  currentSpaceIndex: number;
  onSelectSpace: (index: number) => void;
  onClose: () => void;
}

export const SpaceDialModal: React.FC<SpaceDialModalProps> = ({
  currentSpaceIndex,
  onSelectSpace,
  onClose,
}) => {
  const currentSpace = ALL_SPACES[currentSpaceIndex];

  return (
    <div
      className="fixed inset-x-3 bottom-20 z-50 max-w-[406px] mx-auto select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full hud-glass-solid rounded-2xl p-4 flex flex-col gap-3 pointer-events-auto border border-accent/50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1.5 text-accent">
            <span className="material-symbols-outlined text-[19px]">meeting_room</span>
            <span className="text-[12px] font-bold uppercase tracking-wider text-white">Space / Room</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3.5 py-1 rounded-lg bg-amber text-black text-[12px] font-bold shadow-md cursor-pointer active:scale-95 transition-transform"
              onClick={onClose}
              type="button"
            >
              Done
            </button>
            <button
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer active:scale-95 transition-transform"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        </div>

        {/* Selected Space Banner */}
        <div className="flex flex-col items-center justify-center py-2 px-3 rounded-xl bg-black/50 border border-white/10 text-center shrink-0">
          <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">Selected Space</span>
          <span className="text-[17px] font-black text-amber leading-tight truncate mt-0.5">
            {currentSpace}
          </span>
        </div>

        {/* Space List */}
        <div className="smooth-scroll-y max-h-44 flex flex-col gap-1.5 pr-1">
          {ALL_SPACES.map((sp, idx) => {
            const isSel = idx === currentSpaceIndex;
            return (
              <button
                key={sp}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between border cursor-pointer transition-all active:scale-[0.98] ${
                  isSel
                    ? 'bg-accent text-[#00285b] border-accent font-extrabold shadow-sm'
                    : 'bg-black/40 text-white/80 border-white/10 hover:bg-white/10 hover:border-white/20'
                }`}
                onClick={() => onSelectSpace(idx)}
                type="button"
              >
                <span>{sp}</span>
                <span className="material-symbols-outlined text-[16px]">
                  {isSel ? 'check_circle' : 'chevron_right'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
