import React, { useRef, useState, useEffect, useCallback } from 'react';
import { getSubActivitiesForTrade } from '../data/initialData';

interface KineticSubActivityWheelProps {
  activeTrade: string;
  currentSubActivity: string;
  onSelectSubActivity: (subActivity: string) => void;
  onClose: () => void;
}

export const KineticSubActivityWheel: React.FC<KineticSubActivityWheelProps> = ({
  activeTrade,
  currentSubActivity,
  onSelectSubActivity,
  onClose,
}) => {
  const subActivities = getSubActivitiesForTrade(activeTrade);
  const [customInput, setCustomInput] = useState('');
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [items, setItems] = useState<string[]>(subActivities);

  // Sync if trade changes or custom items added
  useEffect(() => {
    const list = getSubActivitiesForTrade(activeTrade);
    if (currentSubActivity && !list.includes(currentSubActivity)) {
      setItems([currentSubActivity, ...list]);
    } else {
      setItems(list);
    }
  }, [activeTrade, currentSubActivity]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [translateY, setTranslateY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [velocityGlow, setVelocityGlow] = useState(0);
  const [thumbY, setThumbY] = useState(0);
  const [thumbVisible, setThumbVisible] = useState(true);

  const startYRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const currentYRef = useRef(0);
  const animIdRef = useRef<number | null>(null);
  const hasMovedSignificantlyRef = useRef(false);

  const FRICTION = 0.94;
  const SPRING_FACTOR = 0.18;

  const updateThumb = useCallback((y: number) => {
    if (!viewportRef.current || !trackRef.current) return;
    const vHeight = viewportRef.current.clientHeight;
    const tHeight = trackRef.current.scrollHeight;
    if (tHeight <= vHeight) {
      setThumbVisible(false);
      return;
    }
    setThumbVisible(true);
    const trackSpan = tHeight - vHeight;
    const thumbTravel = vHeight - 16 - 48; // 48 is thumb height
    const progress = Math.max(0, Math.min(1, -y / trackSpan));
    setThumbY(progress * thumbTravel);
  }, []);

  const applyTranslate = useCallback(
    (y: number) => {
      currentYRef.current = y;
      setTranslateY(y);
      updateThumb(y);
    },
    [updateThumb]
  );

  const getBounds = useCallback(() => {
    if (!viewportRef.current || !trackRef.current) return { minY: 0, maxY: 0 };
    const vHeight = viewportRef.current.clientHeight;
    const tHeight = trackRef.current.scrollHeight;
    return {
      maxY: 0,
      minY: Math.min(0, vHeight - tHeight - 8),
    };
  }, []);

  const startKineticDeceleration = useCallback(() => {
    const step = () => {
      const { minY, maxY } = getBounds();
      let cur = currentYRef.current;

      if (cur > maxY) {
        const diff = maxY - cur;
        cur += diff * SPRING_FACTOR;
        velocityRef.current *= 0.5;
        applyTranslate(cur);
        if (Math.abs(diff) < 0.5) {
          applyTranslate(maxY);
          setVelocityGlow(0);
          return;
        }
        animIdRef.current = requestAnimationFrame(step);
        return;
      }

      if (cur < minY) {
        const diff = minY - cur;
        cur += diff * SPRING_FACTOR;
        velocityRef.current *= 0.5;
        applyTranslate(cur);
        if (Math.abs(diff) < 0.5) {
          applyTranslate(minY);
          setVelocityGlow(0);
          return;
        }
        animIdRef.current = requestAnimationFrame(step);
        return;
      }

      velocityRef.current *= FRICTION;
      cur += velocityRef.current;
      applyTranslate(cur);

      const speed = Math.abs(velocityRef.current);
      setVelocityGlow(Math.min(1, speed / 25));

      if (speed > 0.3) {
        animIdRef.current = requestAnimationFrame(step);
      } else {
        velocityRef.current = 0;
        setVelocityGlow(0);
      }
    };

    if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    animIdRef.current = requestAnimationFrame(step);
  }, [getBounds, applyTranslate]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    setIsDragging(true);
    hasMovedSignificantlyRef.current = false;
    startYRef.current = e.clientY;
    lastYRef.current = e.clientY;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dy = e.clientY - lastYRef.current;
    const totalDist = Math.abs(e.clientY - startYRef.current);
    if (totalDist > 6) {
      hasMovedSignificantlyRef.current = true;
    }

    const now = performance.now();
    const dt = Math.max(1, now - lastTimeRef.current);
    velocityRef.current = (dy / dt) * 16;
    lastYRef.current = e.clientY;
    lastTimeRef.current = now;

    let target = currentYRef.current + dy;
    const { minY, maxY } = getBounds();
    if (target > maxY) {
      target = maxY + (target - maxY) * 0.35;
    } else if (target < minY) {
      target = minY + (target - minY) * 0.35;
    }

    applyTranslate(target);
    setVelocityGlow(Math.min(1, Math.abs(velocityRef.current) / 20));
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startKineticDeceleration();
  };

  const scrollToIndex = useCallback(
    (index: number, smooth = true) => {
      if (!viewportRef.current || !trackRef.current) return;
      const subItems = trackRef.current.querySelectorAll('.kinetic-sub-item');
      if (!subItems[index]) return;

      const itemEl = subItems[index] as HTMLElement;
      const vH = viewportRef.current.clientHeight;
      const targetY = -(itemEl.offsetTop - vH / 2 + itemEl.clientHeight / 2);

      const { minY, maxY } = getBounds();
      const clamped = Math.max(minY, Math.min(maxY, targetY));

      if (smooth) {
        if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
        const startY = currentYRef.current;
        const dist = clamped - startY;
        const startTime = performance.now();
        const duration = 280;

        const animate = (time: number) => {
          const elapsed = time - startTime;
          const t = Math.min(1, elapsed / duration);
          const easeOut = 1 - Math.pow(1 - t, 3);
          applyTranslate(startY + dist * easeOut);
          if (t < 1) {
            animIdRef.current = requestAnimationFrame(animate);
          } else {
            applyTranslate(clamped);
          }
        };
        animIdRef.current = requestAnimationFrame(animate);
      } else {
        applyTranslate(clamped);
      }
    },
    [getBounds, applyTranslate]
  );

  useEffect(() => {
    const idx = items.indexOf(currentSubActivity);
    if (idx !== -1) {
      scrollToIndex(idx, true);
    }
    return () => {
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    };
  }, [items, currentSubActivity, scrollToIndex]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customInput.trim()) {
      const trimmed = customInput.trim();
      if (!items.includes(trimmed)) {
        setItems([trimmed, ...items]);
      }
      onSelectSubActivity(trimmed);
      setCustomInput('');
      setIsAddingCustom(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 select-none"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/85 backdrop-blur-md" />

      {/* Main Wheel Shell */}
      <div
        className="relative w-full max-w-[370px] bg-[#1a0c09] border border-amber/50 rounded-3xl shadow-[0_0_50px_rgba(245,158,11,0.25)] flex flex-col overflow-hidden text-[#ffdad4] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dynamic Glow Strip */}
        <div
          className="h-1 bg-gradient-to-r from-transparent via-amber to-transparent transition-opacity duration-150"
          style={{ opacity: 0.3 + velocityGlow * 0.7 }}
        />

        {/* Header */}
        <div className="px-4 py-3 bg-[#26120e] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber/20 flex items-center justify-center text-amber border border-amber/40 shadow">
              <span className="material-symbols-outlined text-[19px]">playlist_add_check</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-amber/80">
                {activeTrade}
              </span>
              <h3 className="text-sm font-black text-white tracking-tight flex items-center gap-1.5">
                <span>Select Sub-Activity</span>
                <span className="px-1.5 py-0.2 rounded-full bg-amber/20 text-amber text-[9px] font-mono">
                  {items.length}
                </span>
              </h3>
            </div>
          </div>

          <button
            type="button"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-all active:scale-95"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Active Selection Banner */}
        <div className="px-4 py-2 bg-black/40 border-b border-white/5 flex items-center justify-between text-xs">
          <span className="text-[#ebbbb4]/70 text-[10.5px]">Active Focus:</span>
          <span className="font-bold text-amber truncate max-w-[220px]">
            {currentSubActivity}
          </span>
        </div>

        {/* Custom Sub-Activity Accordion */}
        <div className="px-4 py-2 bg-[#200e0b] border-b border-white/10">
          {!isAddingCustom ? (
            <button
              type="button"
              onClick={() => setIsAddingCustom(true)}
              className="w-full py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-amber/30 text-amber text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 transition-all"
            >
              <span className="material-symbols-outlined text-[15px]">add_circle</span>
              <span>+ Custom Sub-Activity</span>
            </button>
          ) : (
            <form onSubmit={handleAddCustom} className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Type specific site sub-activity..."
                className="flex-1 bg-black/60 border border-amber/50 rounded-xl px-2.5 py-1 text-xs text-white outline-none focus:ring-1 focus:ring-amber"
              />
              <button
                type="submit"
                className="px-2.5 py-1 bg-amber text-black font-bold text-xs rounded-xl cursor-pointer active:scale-95 shadow"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setIsAddingCustom(false)}
                className="text-white/50 text-xs px-1 hover:text-white"
              >
                Cancel
              </button>
            </form>
          )}
        </div>

        {/* Wheel Viewport */}
        <div
          ref={viewportRef}
          className="relative h-64 overflow-hidden touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* Edge vignette gradients */}
          <div className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#1a0c09] to-transparent pointer-events-none z-10" />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#1a0c09] to-transparent pointer-events-none z-10" />

          {/* Kinetic Track */}
          <div
            ref={trackRef}
            className="p-3 flex flex-col gap-1.5 transition-transform duration-75 will-change-transform"
            style={{ transform: `translate3d(0, ${translateY}px, 0)` }}
          >
            {items.map((sub, idx) => {
              const isSel = sub === currentSubActivity;
              return (
                <div
                  key={`${sub}-${idx}`}
                  className={`kinetic-sub-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between border cursor-pointer select-none transition-all ${
                    isSel
                      ? 'bg-amber text-black border-amber shadow-lg shadow-amber/20 scale-[1.01]'
                      : 'bg-black/40 hover:bg-black/60 text-[#ffdad4] border-white/5 hover:border-amber/40'
                  }`}
                  onClick={() => {
                    if (!hasMovedSignificantlyRef.current) {
                      onSelectSubActivity(sub);
                      onClose();
                    }
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        isSel ? 'text-black' : 'text-amber'
                      }`}
                    >
                      {isSel ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    <span className="truncate">{sub}</span>
                  </div>
                  {isSel && (
                    <span className="text-[9.5px] font-mono uppercase font-black tracking-wider bg-black/20 px-1.5 py-0.5 rounded text-black shrink-0">
                      ACTIVE
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Scroll Track Indicator */}
          {thumbVisible && (
            <div className="absolute right-1 top-2 bottom-2 w-1.5 rounded-full bg-white/5 pointer-events-none z-20">
              <div
                className="w-full rounded-full bg-amber/70 transition-transform duration-75 shadow"
                style={{
                  height: '48px',
                  transform: `translate3d(0, ${thumbY}px, 0)`,
                }}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#26120e] border-t border-white/10 flex items-center justify-between">
          <span className="text-[10px] text-[#ebbbb4]/60 font-mono">
            {activeTrade} Workflow
          </span>
          <button
            type="button"
            className="px-4 py-1.5 rounded-xl bg-amber text-black font-black text-xs cursor-pointer shadow active:scale-95 transition-all"
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
