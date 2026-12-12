import React from 'react';
import { FLOOR_LIST, JUMP_FLOORS } from '../data/initialData';

interface FloorDialModalProps {
  currentFloorIndex: number;
  onSelectFloor: (index: number) => void;
  onClose: () => void;
}

export const FloorDialModal: React.FC<FloorDialModalProps> = ({
  currentFloorIndex,
  onSelectFloor,
  onClose,
}) => {
  const currentFloor = FLOOR_LIST[currentFloorIndex];

  const stepFloor = (delta: number) => {
    let next = currentFloorIndex + delta;
    if (next < 0) next = 0;
    if (next >= FLOOR_LIST.length) next = FLOOR_LIST.length - 1;
    onSelectFloor(next);
  };

  const selectFloorByName = (name: string) => {
    const idx = FLOOR_LIST.indexOf(name);
    if (idx !== -1) onSelectFloor(idx);
  };

  return (
    <div
      className="fixed inset-x-3 bottom-20 z-50 max-w-[406px] mx-auto select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full hud-glass-solid rounded-2xl p-4 flex flex-col gap-3 pointer-events-auto border border-amber/50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1.5 text-amber">
            <span className="material-symbols-outlined text-[19px]">stairs</span>
            <span className="text-[12px] font-black uppercase tracking-wider text-white">Floor Selector</span>
            <span className="px-2 py-0.5 rounded bg-amber/20 text-[10px] text-amber font-mono font-bold">
              GF to 100
            </span>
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

        {/* Level display and Steppers */}
        <div className="flex items-center justify-center gap-5 py-1 shrink-0">
          <button
            className="w-11 h-11 rounded-full bg-[#3b2421] active:bg-primary border border-white/15 flex items-center justify-center text-white shadow-lg cursor-pointer hover:border-amber/40 transition-colors active:scale-95"
            onClick={() => stepFloor(-1)}
            type="button"
          >
            <span className="material-symbols-outlined text-[22px]">remove</span>
          </button>
          <div className="flex items-baseline justify-center gap-1.5 px-6 py-2 rounded-xl bg-black/60 border border-amber/40 shadow-inner">
            <span className="text-[16px] font-extrabold text-amber">FL</span>
            <span className="text-[36px] font-black text-amber font-mono leading-none">
              {currentFloor}
            </span>
          </div>
          <button
            className="w-11 h-11 rounded-full bg-[#3b2421] active:bg-primary border border-white/15 flex items-center justify-center text-white shadow-lg cursor-pointer hover:border-amber/40 transition-colors active:scale-95"
            onClick={() => stepFloor(1)}
            type="button"
          >
            <span className="material-symbols-outlined text-[22px]">add</span>
          </button>
        </div>

        {/* Jump Presets */}
        <div className="flex flex-col gap-1 pt-1 shrink-0">
          <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">Jump Presets:</span>
          <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar py-0.5">
            {JUMP_FLOORS.map((f) => (
              <button
                key={f}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer active:scale-95 transition-all ${
                  f === currentFloor
                    ? 'bg-amber text-black font-black shadow-sm'
                    : 'bg-[#3b2421] text-white/80 hover:text-amber'
                }`}
                onClick={() => selectFloorByName(f)}
                type="button"
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Roller List */}
        <div className="flex flex-col gap-1 pt-1">
          <span className="text-[9px] font-bold text-white/50 uppercase tracking-widest">Scroll / Tap Roller:</span>
          <div className="smooth-scroll-y max-h-36 flex flex-col gap-1 p-1 bg-black/40 rounded-xl border border-white/10">
            {FLOOR_LIST.map((f, idx) => {
              const isSel = idx === currentFloorIndex;
              return (
                <button
                  key={f}
                  className={`w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between text-xs font-mono font-bold cursor-pointer transition-colors ${
                    isSel ? 'bg-amber text-black' : 'text-white/80 hover:bg-white/10'
                  }`}
                  onClick={() => onSelectFloor(idx)}
                  type="button"
                >
                  <span>Floor Level {f}</span>
                  <span className={`text-[10px] ${isSel ? 'text-black font-extrabold' : 'text-amber'}`}>
                    FL {f}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
