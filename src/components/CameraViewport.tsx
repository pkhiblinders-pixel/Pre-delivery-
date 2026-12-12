import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle, useCallback } from 'react';
import { CAMERA_SITE_FEEDS } from '../data/initialData';
import { MorphingStageSelector } from './MorphingStageSelector';
import { StageHierarchySelection } from '../data/stagesData';

export interface CameraViewportHandle {
  captureSnapshot: () => string;
  flipCameraFacing: () => void;
  isRealCameraActive: () => boolean;
  requestCameraAccess: () => Promise<boolean>;
}

interface CameraViewportProps {
  zoom: number;
  mode: 'PHOTO' | 'VIDEO';
  isRecording: boolean;
  recordingSeconds: number;
  feedIndex: number;
  flashMode: 'off' | 'on' | 'auto';
  gridEnabled: boolean;
  currentTrade?: string;
  currentSubActivity?: string;
  currentStageSelection?: StageHierarchySelection | null;
  isStageSelectorOpen?: boolean;
  onOpenStageSelector?: () => void;
  onCloseStageSelector?: () => void;
  onSelectStageHierarchy?: (selection: StageHierarchySelection) => void;
  onFlipFeed: () => void;
  onOpenTradeWheel: () => void;
  onOpenSubActivity?: () => void;
  onOpenFloorDial?: () => void;
  onOpenSpaceDial?: () => void;
  onToggleFlash: () => void;
  onToggleGrid: () => void;
}

export const CameraViewport = forwardRef<CameraViewportHandle, CameraViewportProps>(
  (
    {
      zoom,
      mode,
      isRecording,
      recordingSeconds,
      feedIndex,
      flashMode,
      gridEnabled,
      currentTrade,
      currentSubActivity,
      currentStageSelection,
      isStageSelectorOpen,
      onOpenStageSelector,
      onCloseStageSelector,
      onSelectStageHierarchy,
      onFlipFeed,
      onOpenTradeWheel,
      onOpenSubActivity,
      onOpenFloorDial,
      onOpenSpaceDial,
      onToggleFlash,
      onToggleGrid,
    },
    ref
  ) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const [useRealCamera, setUseRealCamera] = useState(false);
    const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
    const [cameraPermissionStatus, setCameraPermissionStatus] = useState<'prompt' | 'granted' | 'denied' | 'requesting'>('prompt');
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [focusPoint, setFocusPoint] = useState<{ x: number; y: number; visible: boolean } | null>(null);

    // Stop current media tracks
    const stopCurrentStream = useCallback(() => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // ignore
          }
        });
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }, []);

    // Start phone camera with resilient progressive constraints
    const initCamera = useCallback(async (facing: 'environment' | 'user' = 'environment'): Promise<boolean> => {
      setCameraPermissionStatus('requesting');
      setCameraError(null);
      stopCurrentStream();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('getUserMedia is not supported on this browser/environment');
        setCameraPermissionStatus('denied');
        setCameraError('Camera API not supported in this browser');
        setUseRealCamera(false);
        return false;
      }

      // Progression of constraints:
      // Mobile safe: Avoid min constraints that throw OverconstrainedError in portrait mobile orientations
      const constraintCandidates: MediaStreamConstraints[] = [
        {
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        },
        {
          video: {
            facingMode: { ideal: facing },
          },
          audio: false,
        },
        {
          video: {
            facingMode: facing,
          },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      let acquiredStream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of constraintCandidates) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
          if (acquiredStream) break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (acquiredStream) {
        streamRef.current = acquiredStream;
        if (videoRef.current) {
          const video = videoRef.current;
          video.srcObject = acquiredStream;
          video.setAttribute('playsinline', 'true');
          video.setAttribute('webkit-playsinline', 'true');
          video.muted = true;
          video.onloadedmetadata = () => {
            video.play().catch((playErr) => {
              console.warn('Video auto-play deferred until user interaction:', playErr);
            });
          };
          video.play().catch(() => {});
        }
        setUseRealCamera(true);
        setCameraPermissionStatus('granted');
        setCameraError(null);

        // Apply torch if enabled and supported
        try {
          const track = acquiredStream.getVideoTracks()[0];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const capabilities = (track?.getCapabilities?.() || {}) as any;
          if (capabilities.torch && flashMode === 'on') {
            track.applyConstraints({
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              advanced: [{ torch: true } as any],
            });
          }
        } catch {
          // ignore torch capability error
        }
        return true;
      } else {
        const errorName = (lastErr as Error)?.name || '';
        if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
          setCameraPermissionStatus('denied');
          setCameraError('Camera access denied. Please allow camera in phone settings.');
        } else if (errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError') {
          setCameraPermissionStatus('denied');
          setCameraError('No physical camera device detected on this system.');
        } else {
          setCameraPermissionStatus('denied');
          setCameraError('Could not initialize camera. Tap Enable Camera to retry.');
        }
        setUseRealCamera(false);
        return false;
      }
    }, [flashMode, stopCurrentStream]);

    // Flip between rear and front lens
    const flipCameraFacing = useCallback(() => {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      if (useRealCamera) {
        initCamera(nextFacing);
      } else {
        onFlipFeed();
      }
    }, [facingMode, useRealCamera, initCamera, onFlipFeed]);

    // Attempt starting camera on mount
    useEffect(() => {
      initCamera(facingMode);
      return () => {
        stopCurrentStream();
      };
    }, [initCamera, facingMode, stopCurrentStream]);

    // Handle torch constraint updates when flashMode changes
    useEffect(() => {
      if (useRealCamera && streamRef.current) {
        try {
          const track = streamRef.current.getVideoTracks()[0];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const capabilities = (track?.getCapabilities?.() || {}) as any;
          if (capabilities.torch) {
            track.applyConstraints({
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              advanced: [{ torch: flashMode === 'on' } as any],
            });
          }
        } catch {
          // torch not supported on this track
        }
      }
    }, [flashMode, useRealCamera]);

    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        if (useRealCamera && videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          const w = video.videoWidth || 1280;
          const h = video.videoHeight || 720;
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // If using front camera, mirror image back for natural perspective
            if (facingMode === 'user') {
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(video, 0, 0, w, h);
            return canvas.toDataURL('image/jpeg', 0.92);
          }
        }
        // Fallback to active simulated site feed
        return CAMERA_SITE_FEEDS[feedIndex % CAMERA_SITE_FEEDS.length].url;
      },
      flipCameraFacing,
      isRealCameraActive: () => useRealCamera,
      requestCameraAccess: async () => await initCamera(facingMode),
    }));

    const activeSiteFeedUrl = CAMERA_SITE_FEEDS[feedIndex % CAMERA_SITE_FEEDS.length].url;

    const formatTimer = (secs: number) => {
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // Tap to focus animation & trigger video play on touch (iOS Safari requirement)
    const handleTapToFocus = (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setFocusPoint({ x, y, visible: true });
      setTimeout(() => {
        setFocusPoint((prev) => (prev ? { ...prev, visible: false } : null));
      }, 1500);

      if (!useRealCamera && cameraPermissionStatus !== 'requesting') {
        initCamera(facingMode);
      } else if (videoRef.current && videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
      }
    };

    return (
      <div
        className="apple-viewfinder absolute inset-0 z-0 overflow-hidden bg-black select-none pointer-events-auto cursor-crosshair"
        onClick={handleTapToFocus}
      >
        <canvas ref={canvasRef} className="hidden" />

        {/* ALWAYS RENDERED VIDEO ELEMENT so ref is never null and stream binds immediately */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out pointer-events-none ${
            useRealCamera ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
          }`}
          style={{
            transform: `scale(${zoom}) ${facingMode === 'user' ? 'scaleX(-1)' : ''}`,
          }}
        />

        {/* Fallback Construction Feed when real camera is inactive */}
        {!useRealCamera && (
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-300 ease-out pointer-events-none"
            style={{
              backgroundImage: `url("${activeSiteFeedUrl}")`,
              transform: `scale(${zoom})`,
            }}
          />
        )}

        {/* Cinematic Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30 pointer-events-none" />

        {/* Optical Rule-of-Thirds Grid */}
        {gridEnabled && (
          <>
            <div className="absolute inset-0 pointer-events-none opacity-20 z-0 flex flex-col justify-between">
              <div className="h-1/3 w-full border-b border-white" />
              <div className="h-1/3 w-full border-b border-white" />
              <div className="h-1/3 w-full" />
            </div>
            <div className="absolute inset-0 pointer-events-none opacity-20 z-0 flex justify-between">
              <div className="w-1/3 h-full border-r border-white" />
              <div className="w-1/3 h-full border-r border-white" />
              <div className="w-1/3 h-full" />
            </div>
          </>
        )}

        {/* Camera Permission / Recovery Banner if real camera isn't active */}
        {!useRealCamera && (
          <div className="apple-camera-permission absolute inset-x-4 z-40 flex items-center justify-between p-2.5 rounded-xl bg-[#210e0b]/90 border border-primary/50 text-white shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2 min-w-0">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0 animate-pulse">
                videocam
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[11px] font-bold text-white truncate">
                  {cameraPermissionStatus === 'requesting'
                    ? 'Connecting to Phone Camera...'
                    : cameraPermissionStatus === 'denied'
                    ? 'Camera Permission Required'
                    : 'Real Camera Standby'}
                </span>
                <span className="text-[9px] text-[#ebbbb4]/70 font-mono truncate">
                  {cameraError || 'Tap to grant camera access for live field survey'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                initCamera(facingMode);
              }}
              className="px-2.5 py-1 rounded-lg bg-primary hover:bg-[#ff6957] text-[#5c0000] font-black text-[10px] uppercase shrink-0 active:scale-95 transition-all shadow-md cursor-pointer ml-2"
            >
              Enable Camera
            </button>
          </div>
        )}

        {/* Real Camera Active Status Pill */}
        {useRealCamera && (
          <div className="apple-camera-live absolute left-4 z-30 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/75 border border-emerald-400/40 text-emerald-400 font-mono text-[9px] font-bold backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            <span>LIVE HARDWARE LENS ({facingMode === 'environment' ? 'REAR' : 'FRONT'})</span>
          </div>
        )}

        {/* Tap Focus Ring Indicator */}
        {focusPoint && focusPoint.visible && (
          <div
            className="absolute w-16 h-16 border-2 border-amber rounded-lg pointer-events-none animate-ping duration-300 z-30 -translate-x-1/2 -translate-y-1/2"
            style={{ top: focusPoint.y, left: focusPoint.x }}
          />
        )}

        {/* Quick Lens Auxiliary Buttons (Right Side) */}
        <div className="apple-lens-tools absolute right-3 z-30 flex flex-col gap-2 pointer-events-auto">
          {/* Flip Lens (Front / Rear) */}
          <button
            className="w-9 h-9 rounded-full bg-black/70 hud-glass border border-white/20 flex items-center justify-center text-white hover:text-amber active:scale-95 transition-transform cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              flipCameraFacing();
            }}
            title={useRealCamera ? `Flip Lens (${facingMode === 'environment' ? 'Front' : 'Rear'})` : 'Cycle Construction Feed'}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              {useRealCamera ? 'flip_camera_ios' : 'cameraswitch'}
            </span>
          </button>

          {/* Flash Mode Toggle */}
          <button
            className="w-9 h-9 rounded-full bg-black/70 hud-glass border border-white/20 flex items-center justify-center text-white hover:text-amber active:scale-95 transition-transform cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlash();
            }}
            title="Toggle Flash / Torch"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">
              {flashMode === 'on' ? 'flash_on' : flashMode === 'auto' ? 'flash_auto' : 'flash_off'}
            </span>
          </button>

          {/* Grid Toggle */}
          <button
            className={`w-9 h-9 rounded-full bg-black/70 hud-glass border flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              gridEnabled ? 'border-amber text-amber' : 'border-white/20 text-white/60 hover:text-white'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleGrid();
            }}
            title="Toggle Rule-of-Thirds Grid"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">grid_4x4</span>
          </button>
        </div>

        {/* Left Quick Action Keys (Icon-only: FL, Trade) */}
        <div className="apple-field-rail absolute left-2 top-1/2 -translate-y-1/2 z-30 pointer-events-auto flex flex-col gap-2">
          {onOpenFloorDial && (
            <button
              className="w-11 h-11 rounded-r-2xl bg-black/90 hud-glass border-r border-y border-amber/70 shadow-2xl active:scale-95 transition-all text-amber hover:text-white flex items-center justify-center cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onOpenFloorDial();
              }}
              title="Select Floor"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px] text-amber">stairs</span>
            </button>
          )}
          <button
            className="w-11 h-11 rounded-r-2xl bg-black/90 hud-glass border-r border-y border-primary/70 shadow-2xl active:scale-95 transition-all text-primary hover:text-white flex items-center justify-center cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onOpenTradeWheel();
            }}
            title={currentTrade ? `Trade: ${currentTrade}` : 'Select Trade'}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">construction</span>
          </button>

          {/* Staging Hierarchy Feature below Trade Activity */}
          {onSelectStageHierarchy && (
            <MorphingStageSelector
              isOpen={isStageSelectorOpen}
              onOpenChange={(open) => {
                if (open) {
                  onOpenStageSelector?.();
                } else {
                  onCloseStageSelector?.();
                }
              }}
              currentSelection={currentStageSelection ?? null}
              onSelect={onSelectStageHierarchy}
            />
          )}
        </div>

        {/* Right Quick Action Keys (Icon-only: Space/Staircase, Sub-Activity) */}
        <div className="apple-field-rail absolute right-2 top-1/2 -translate-y-1/2 z-30 pointer-events-auto flex flex-col gap-2">
          {onOpenSpaceDial && (
            <button
              className="w-11 h-11 rounded-l-2xl bg-black/90 hud-glass border-l border-y border-accent/70 shadow-2xl active:scale-95 transition-all text-accent hover:text-white flex items-center justify-center cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSpaceDial();
              }}
              title="Select Space / Staircase"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px] text-accent">meeting_room</span>
            </button>
          )}
          <button
            className="w-11 h-11 rounded-l-2xl bg-black/90 hud-glass border-l border-y border-amber/70 shadow-2xl active:scale-95 transition-all text-amber hover:text-white flex items-center justify-center cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenSubActivity) onOpenSubActivity();
            }}
            title={currentSubActivity ? `Sub-Activity: ${currentSubActivity}` : 'Select Sub-Activity'}
            type="button"
          >
            <span className="material-symbols-outlined text-[20px] text-amber">playlist_add_check</span>
          </button>
        </div>

        {/* Central Viewfinder Reticle */}
        <div className="hidden">
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Corner brackets */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/70" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/70" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/70" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/70" />

            {/* Inner frame */}
            <div className="w-32 h-32 border border-white/30 rounded-sm" />

            {/* Center optical target dot */}
            <div className="w-2 h-2 rounded-full bg-white/60 shadow-[0_0_6px_rgba(255,255,255,0.8)]" />
          </div>
        </div>

        {/* Video Mode Real-time HUD Recording Indicator */}
        {mode === 'VIDEO' && (
          <div className="apple-record-status absolute inset-x-0 z-30 flex flex-col items-center gap-1 pointer-events-none">
            {isRecording ? (
              <div className="px-3.5 py-1.5 rounded-full bg-red-600/90 text-white font-mono text-xs font-black flex items-center gap-2 shadow-2xl animate-pulse border border-white/30">
                <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
                <span>REC {formatTimer(recordingSeconds)}</span>
                <span className="text-[10px] text-white/80 font-sans font-bold"></span>
              </div>
            ) : (
              <div className="px-3 py-1 rounded-full bg-black/80 hud-glass text-white/80 font-mono text-[10px] font-bold flex items-center gap-1.5 border border-white/10">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span>VIDEO STANDBY</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
);
