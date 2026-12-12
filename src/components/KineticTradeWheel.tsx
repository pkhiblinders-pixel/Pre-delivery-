import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ALL_TRADES } from '../data/initialData';

interface KineticTradeWheelProps {
  currentTradeIndex: number;
  onSelectTrade: (index: number) => void;
  onClose: () => void;
}

export const getTradeIcon = (tradeName: string): string => {
  if (tradeName.includes('Tiling')) return 'grid_view';
  if (tradeName.includes('Waterproofing')) return 'water_drop';
  if (tradeName.includes('Brickwork')) return 'dashboard';
  if (tradeName.includes('Plastering')) return 'format_paint';
  if (tradeName.includes('Painting')) return 'brush';
  if (tradeName.includes('Electrical')) return 'bolt';
  if (tradeName.includes('Plumbing')) return 'faucet';
  if (tradeName.includes('HVAC')) return 'mode_fan';
  if (tradeName.includes('Steel')) return 'foundation';
  if (tradeName.includes('Concrete')) return 'architecture';
  if (tradeName.includes('Carpentry')) return 'handyman';
  if (tradeName.includes('Fire')) return 'local_fire_department';
  if (tradeName.includes('Landscaping')) return 'yard';
  return 'construction';
};

export const KineticTradeWheel: React.FC<KineticTradeWheelProps> = ({
  currentTradeIndex,
  onSelectTrade,
  onClose,
}) => {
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

      if (Math.abs(velocityRef.current) > 0.15) {
        cur += velocityRef.current;
        velocityRef.current *= FRICTION;
        applyTranslate(cur);
        setVelocityGlow(Math.min(Math.abs(velocityRef.current) / 20, 1));
        animIdRef.current = requestAnimationFrame(step);
      } else {
        velocityRef.current = 0;
        setVelocityGlow(0);
      }
    };

    if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    animIdRef.current = requestAnimationFrame(step);
  }, [applyTranslate, getBounds]);

  const scrollToIndex = useCallback(
    (index: number, smooth = true) => {
      if (!viewportRef.current || !trackRef.current) return;
      const items = trackRef.current.querySelectorAll('.kinetic-trade-item');
      const target = items[index] as HTMLElement;
      if (!target) return;

      const vHeight = viewportRef.current.clientHeight;
      const targetCenter = target.offsetTop + target.offsetHeight / 2;
      let targetY = vHeight / 2 - targetCenter;

      const { minY, maxY } = getBounds();
      if (targetY > maxY) targetY = maxY;
      if (targetY < minY) targetY = minY;

      if (!smooth) {
        applyTranslate(targetY);
        return;
      }

      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
      const startY = currentYRef.current;
      const distance = targetY - startY;
      const startTime = performance.now();
      const duration = 300;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        applyTranslate(startY + distance * ease);

        if (progress < 1) {
          animIdRef.current = requestAnimationFrame(animate);
        }
      };

      animIdRef.current = requestAnimationFrame(animate);
    },
    [applyTranslate, getBounds]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToIndex(currentTradeIndex, true);
    }, 40);
    return () => {
      clearTimeout(timer);
      if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    };
  }, [currentTradeIndex, scrollToIndex]);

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
    const clientY = e.clientY;
    const delta = clientY - lastYRef.current;
    const now = performance.now();
    const dt = Math.max(now - lastTimeRef.current, 1);

    if (Math.abs(clientY - startYRef.current) > 6) {
      hasMovedSignificantlyRef.current = true;
    }

    const { minY, maxY } = getBounds();
    let targetY = currentYRef.current + delta;
    if (targetY > maxY || targetY < minY) {
      targetY = currentYRef.current + delta * 0.32;
    }

    velocityRef.current = (delta / dt) * 16.6;
    lastYRef.current = clientY;
    lastTimeRef.current = now;
    applyTranslate(targetY);
    setVelocityGlow(Math.min(Math.abs(velocityRef.current) / 25, 1));
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startKineticDeceleration();
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (animIdRef.current) cancelAnimationFrame(animIdRef.current);
    velocityRef.current = -e.deltaY * 0.35;
    applyTranslate(currentYRef.current + velocityRef.current);
    startKineticDeceleration();
  };

  const selectedTrade = ALL_TRADES[currentTradeIndex];

  return (
    <div
      className="fixed inset-x-3 bottom-20 z-50 max-w-[406px] mx-auto select-none"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full hud-glass-solid rounded-2xl p-4 flex flex-col gap-2 pointer-events-auto border border-primary/50 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-1.5 text-primary">
            <span className="material-symbols-outlined text-[20px]">construction</span>
            <span className="text-[12px] font-black uppercase tracking-wider text-white">Trade / Activity</span>
            <span className="px-2 py-0.5 rounded-full bg-primary/20 text-primary font-mono text-[9px] font-bold">
              13 TRADES
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3.5 py-1 rounded-lg bg-primary text-[#5c0000] text-[12px] font-black shadow-md cursor-pointer active:scale-95 transition-transform"
              onClick={onClose}
              type="button"
            >
              Done
            </button>
            <button
              className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:text-white active:scale-95 cursor-pointer transition-transform"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        </div>

        {/* Current Selected Banner */}
        <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-gradient-to-r from-black/70 via-black/50 to-black/70 border border-primary/30 shrink-0">
          <div className="flex flex-col min-w-0">
            <span className="text-[17px] font-black text-amber leading-tight truncate">
              {selectedTrade}
            </span>
          </div>
          <span className="px-2 py-1 rounded bg-[#3b2421] text-secondary font-mono text-[10px] font-extrabold uppercase shrink-0 border border-white/10">
            STAMP READY
          </span>
        </div>

        {/* Interactive Kinetic Scroll Container */}
        <div className="relative w-full overflow-hidden rounded-xl bg-black/45 border border-white/10 shadow-inner">
          {/* Top Gradient Fade */}
          <div className="pointer-events-none absolute top-0 inset-x-0 h-6 bg-gradient-to-b from-[#1c0c0a] to-transparent z-20"></div>

          {/* Velocity glow indicator */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-primary/80 transition-opacity duration-150 z-30 shadow-[0_0_8px_#ff5540]"
            style={{ opacity: velocityGlow }}
          ></div>

          {/* Custom tactile scrollbar rail */}
          <div className="absolute right-1 top-2 bottom-2 w-1 rounded-full bg-white/5 z-20 pointer-events-none">
            {thumbVisible && (
              <div
                className="w-full bg-primary/70 rounded-full transition-transform duration-75 shadow-[0_0_6px_rgba(255,85,64,0.6)]"
                style={{
                  height: '28%',
                  transform: `translate3d(0, ${thumbY}px, 0)`,
                }}
              />
            )}
          </div>

          {/* Kinetic Viewport */}
          <div
            ref={viewportRef}
            className="relative w-full h-[188px] overflow-hidden kinetic-wheel-container"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
          >
            <div
              ref={trackRef}
              className="w-full flex flex-col gap-1.5 px-2.5 py-1 will-change-transform"
              style={{ transform: `translate3d(0, ${translateY}px, 0)` }}
            >
              {ALL_TRADES.map((tr, idx) => {
                const isSel = idx === currentTradeIndex;
                return (
                  <div
                    key={tr}
                    className={`kinetic-trade-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between border cursor-pointer select-none transition-all ${
                      isSel
                        ? 'bg-amber text-black border-amber font-extrabold shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                        : 'bg-black/55 text-white/85 border-white/10 hover:bg-white/10 hover:border-white/20'
                    }`}
                    onClick={() => {
                      if (!hasMovedSignificantlyRef.current) {
                        onSelectTrade(idx);
                      }
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          isSel ? 'text-black' : 'text-primary'
                        } shrink-0`}
                      >
                        {getTradeIcon(tr)}
                      </span>
                      <span className="truncate">{tr}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSel && (
                        <span className="px-1.5 py-0.5 rounded bg-black/20 text-black text-[9px] font-mono font-black">
                          ACTIVE
                        </span>
                      )}
                      <span
                        className={`material-symbols-outlined text-[17px] ${
                          isSel ? 'text-black font-bold' : 'text-white/40'
                        }`}
                      >
                        {isSel ? 'check_circle' : 'chevron_right'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Gradient Fade */}
          <div className="pointer-events-none absolute bottom-0 inset-x-0 h-6 bg-gradient-to-t from-[#1c0c0a] to-transparent z-20"></div>
        </div>
      </div>
    </div>
  );
};
