import React, { useState } from 'react';

interface UnitEditModalProps {
  currentUnit: string;
  onSave: (unit: string) => void;
  onClose: () => void;
}

export const UnitEditModal: React.FC<UnitEditModalProps> = ({
  currentUnit,
  onSave,
  onClose,
}) => {
  const [val, setVal] = useState(currentUnit);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = val.trim() || '402';
    onSave(clean);
  };

  return (
    <div
      className="fixed inset-x-3 top-24 z-50 max-w-[406px] mx-auto select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full hud-glass-solid rounded-2xl p-4 flex flex-col gap-3 shadow-2xl border border-amber/50 pointer-events-auto">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <span className="text-[12px] font-extrabold uppercase tracking-wider text-white">
            Edit Unit / Flat / Villa
          </span>
          <button
            className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer active:scale-95 transition-transform"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>
        <form onSubmit={handleSave} className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-amber font-extrabold text-xs">
              #
            </span>
            <input
              type="text"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder="e.g. 402, 501, Penthouse A"
              className="w-full bg-black/70 border border-amber/50 focus:border-amber rounded-xl pl-7 pr-3 py-2 text-sm font-mono font-bold text-amber focus:outline-none"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-amber text-black text-xs font-black shadow-lg cursor-pointer active:scale-95 transition-transform"
          >
            Save
          </button>
        </form>
      </div>
    </div>
  );
};
