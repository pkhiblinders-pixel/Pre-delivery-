import React, { useState } from 'react';
import { BhaajeCapturedRecord } from '../types';

interface DualCompareModalProps {
  photoA: BhaajeCapturedRecord;
  photoB: BhaajeCapturedRecord;
  onClose: () => void;
}

export const DualCompareModal: React.FC<DualCompareModalProps> = ({
  photoA,
  photoB,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<'sideBySide' | 'splitSlider'>('sideBySide');
  const [stampModeA, setStampModeA] = useState<'stamped' | 'original'>('stamped');
  const [stampModeB, setStampModeB] = useState<'stamped' | 'original'>('stamped');
  const [sliderPos, setSliderPos] = useState<number>(50);

  const imgUrlA =
    stampModeA === 'original' && photoA.originalUrl ? photoA.originalUrl : photoA.stampedUrl || photoA.originalUrl;
  const imgUrlB =
    stampModeB === 'original' && photoB.originalUrl ? photoB.originalUrl : photoB.stampedUrl || photoB.originalUrl;

  const dateA = new Date(photoA.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
  const dateB = new Date(photoB.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div
      className="fixed inset-0 z-50 bg-[#210e0b] text-[#ffdad4] font-sans flex flex-col justify-between max-w-[428px] mx-auto select-none overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Header */}
      <header className="w-full pt-safe bg-[#210e0b]/95 backdrop-blur-xl border-b border-white/10 z-20 shrink-0 shadow-[0_1px_8px_rgba(0,0,0,0.4)]">
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:text-white/80 active:scale-95 transition-all cursor-pointer"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            </button>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber text-[16px]">compare</span>
                Dual Photo Comparison (2)
              </span>
              <span className="text-[9.5px] font-mono text-[#ebbbb4]/70">
                Before vs After • Pre-pour vs Post-pour
              </span>
            </div>
          </div>

          <button
            className="w-8 h-8 rounded-full bg-amber flex items-center justify-center text-black font-bold active:scale-95 transition-transform cursor-pointer"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </header>

      {/* Mode Switcher */}
      <div className="px-4 py-2 bg-[#2b1613]/90 border-b border-white/5 flex items-center justify-between shrink-0">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-black/60 border border-white/10">
          <button
            type="button"
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all cursor-pointer ${
              viewMode === 'sideBySide' ? 'bg-amber text-black font-black shadow-sm' : 'text-[#ebbbb4]/70 hover:text-white'
            }`}
            onClick={() => setViewMode('sideBySide')}
          >
            Side-by-Side Dual
          </button>
          <button
            type="button"
            className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all cursor-pointer ${
              viewMode === 'splitSlider' ? 'bg-amber text-black font-black shadow-sm' : 'text-[#ebbbb4]/70 hover:text-white'
            }`}
            onClick={() => setViewMode('splitSlider')}
          >
            Split Overlay Slider
          </button>
        </div>

        <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          SHA-256 LOCK
        </span>
      </div>

      {/* Main Comparison Canvas */}
      <div className="flex-1 smooth-scroll-y p-3 flex flex-col gap-3">
        {viewMode === 'sideBySide' ? (
          <div className="flex flex-col gap-3">
            {/* Card A */}
            <div className="rounded-2xl bg-[#2f1a17] border border-white/10 p-2.5 flex flex-col gap-2 shadow-xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-primary/20 text-primary font-mono text-[9px] font-bold">
                    PHOTO A (BASELINE)
                  </span>
                  <span className="text-[10.5px] font-bold text-white truncate max-w-[150px]">
                    {photoA.space}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStampModeA((prev) => (prev === 'stamped' ? 'original' : 'stamped'))}
                  className="text-[9.5px] px-2 py-0.5 rounded bg-[#3b2421] text-amber border border-white/10 font-mono font-bold hover:bg-[#472f2b]"
                >
                  {stampModeA === 'stamped' ? 'Stamped' : 'Raw'}
                </button>
              </div>

              <div className="relative w-full h-44 rounded-xl overflow-hidden bg-black/60 border border-white/10">
                <img src={imgUrlA} alt="Photo A" className="w-full h-full object-cover" />
                <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[8.5px] font-mono text-white">
                  {photoA.jobId} • {dateA}
                </div>
              </div>

              <div className="text-[10px] text-[#ebbbb4]/70 font-mono flex items-center justify-between pt-0.5">
                <span>{photoA.unitNo} • {photoA.floor}</span>
                <span className="text-amber font-bold truncate max-w-[150px]">{photoA.activityType}</span>
              </div>
            </div>

            {/* Card B */}
            <div className="rounded-2xl bg-[#2f1a17] border border-white/10 p-2.5 flex flex-col gap-2 shadow-xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold">
                    PHOTO B (RECTIFIED)
                  </span>
                  <span className="text-[10.5px] font-bold text-white truncate max-w-[150px]">
                    {photoB.space}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStampModeB((prev) => (prev === 'stamped' ? 'original' : 'stamped'))}
                  className="text-[9.5px] px-2 py-0.5 rounded bg-[#3b2421] text-amber border border-white/10 font-mono font-bold hover:bg-[#472f2b]"
                >
                  {stampModeB === 'stamped' ? 'Stamped' : 'Raw'}
                </button>
              </div>

              <div className="relative w-full h-44 rounded-xl overflow-hidden bg-black/60 border border-white/10">
                <img src={imgUrlB} alt="Photo B" className="w-full h-full object-cover" />
                <div className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/80 text-[8.5px] font-mono text-white">
                  {photoB.jobId} • {dateB}
                </div>
              </div>

              <div className="text-[10px] text-[#ebbbb4]/70 font-mono flex items-center justify-between pt-0.5">
                <span>{photoB.unitNo} • {photoB.floor}</span>
                <span className="text-emerald-400 font-bold truncate max-w-[150px]">{photoB.activityType}</span>
              </div>
            </div>
          </div>
        ) : (
          /* Split Slider View */
          <div className="flex flex-col gap-3">
            <div className="relative w-full h-72 rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
              {/* Photo B Background */}
              <img src={imgUrlB} alt="Photo B" className="absolute inset-0 w-full h-full object-cover" />

              {/* Photo A Clipped Overlay */}
              <div
                className="absolute inset-0 overflow-hidden border-r-2 border-white shadow-[0_0_15px_#ffffff]"
                style={{ width: `${sliderPos}%` }}
              >
                <img
                  src={imgUrlA}
                  alt="Photo A"
                  className="absolute inset-0 w-full h-full object-cover max-w-none"
                  style={{ width: '100%', height: '100%' }}
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 text-[9px] font-mono font-bold text-primary">
                  A: BASELINE
                </span>
              </div>

              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/80 text-[9px] font-mono font-bold text-emerald-400">
                B: RECTIFIED
              </span>

              {/* Slider Thumb Handle */}
              <div
                className="absolute top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-amber text-black shadow-2xl flex items-center justify-center -translate-x-1/2 pointer-events-none z-20"
                style={{ left: `${sliderPos}%` }}
              >
                <span className="material-symbols-outlined text-[18px]">drag_indicator</span>
              </div>
            </div>

            {/* Slider Control */}
            <div className="px-2">
              <input
                type="range"
                min="0"
                max="100"
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                className="w-full accent-amber cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#ebbbb4]/70 font-mono mt-1">
                <span>◀ Slide Left (Photo A)</span>
                <span>Slide Right (Photo B) ▶</span>
              </div>
            </div>
          </div>
        )}

        {/* Audit Diff Matrix */}
        <div className="rounded-2xl bg-[#2f1a17] border border-white/10 p-3 flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber">
            Comparison Telemetry Log
          </span>
          <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono bg-black/40 p-2.5 rounded-xl border border-white/5">
            <div>
              <span className="text-[#ebbbb4]/60 block text-[8.5px] uppercase">Photo A Timestamp</span>
              <span className="text-white font-bold">{dateA}</span>
            </div>
            <div>
              <span className="text-[#ebbbb4]/60 block text-[8.5px] uppercase">Photo B Timestamp</span>
              <span className="text-emerald-400 font-bold">{dateB}</span>
            </div>
          </div>
          <div className="text-[10px] text-[#ebbbb4]/80 leading-relaxed italic bg-black/30 p-2 rounded-lg border border-white/5">
            Obs A: “{photoA.notes || 'Baseline record'}”
            <br />
            Obs B: “{photoB.notes || 'Rectification / Follow-up verification'}”
          </div>
        </div>
      </div>
    </div>
  );
};
