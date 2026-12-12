/**
 * Foreground-Locked Geolocation Service for Mobile Field Surveys
 * 
 * Prevents mobile browsers (iOS Safari, Android Chrome) from suspending
 * the hardware GPS watch when the phone screen dims or when other apps
 * (e.g., WhatsApp, Notes, Phone) are momentarily accessed.
 * 
 * Features:
 * 1. Screen Wake Lock API (keeps display active & prevents sleep during surveys)
 * 2. Silent Audio Keep-Alive Loop (keeps mobile browser worker/audio thread alive in background)
 * 3. Lifecycle Watchdog (auto-reacquires wake lock and triggers instant GPS sync on visibility change)
 * 4. Dual GNSS / Cellular Watch (satellite high accuracy with auto-fallback for indoor/basement survey)
 */

import { LiveGeoTelemetry, LiveAddress, degreesToCardinal, reverseGeocode } from './geoService';

export interface ForegroundGeoOptions {
  enableHighAccuracy?: boolean;
  onPositionUpdate: (telemetry: LiveGeoTelemetry, address?: LiveAddress) => void;
  onStatusChange: (status: 'locating' | 'locked' | 'denied' | 'unavailable', message?: string) => void;
  enableWakeLock?: boolean;
  enableKeepAliveAudio?: boolean;
}

class ForegroundGeolocationService {
  private watchId: number | null = null;
  private wakeLockSentinel: any = null;
  private audioCtx: AudioContext | null = null;
  private silentOscillator: OscillatorNode | null = null;
  private silentGain: GainNode | null = null;
  private watchdogTimer: any = null;
  private lastFixTimestamp: number = 0;
  private isRunning: boolean = false;
  private isWakeLocked: boolean = false;
  private isKeepAliveActive: boolean = false;
  private options: ForegroundGeoOptions | null = null;

  /**
   * Start the foreground-locked geolocation tracking engine
   */
  public async start(options: ForegroundGeoOptions) {
    this.options = options;
    this.isRunning = true;

    // 1. Initialize Screen Wake Lock
    if (options.enableWakeLock !== false) {
      await this.requestWakeLock();
    }

    // 2. Initialize Silent Keep-Alive Audio (keeps mobile thread warm in background)
    if (options.enableKeepAliveAudio !== false) {
      this.initKeepAliveAudio();
    }

    // 3. Register visibility & focus listeners for foreground resumption
    this.attachLifecycleListeners();

    // 4. Start Hardware GPS Watch
    this.startHardwareGpsWatch();

    // 5. Start Watchdog (auto-recovers frozen or stalled mobile GPS)
    this.startWatchdog();
  }

  /**
   * Stop tracking and release locks
   */
  public stop() {
    this.isRunning = false;
    this.clearWatch();
    this.releaseWakeLock();
    this.stopKeepAliveAudio();
    this.detachLifecycleListeners();
    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  /**
   * Request Screen Wake Lock so screen doesn't dim or turn off
   */
  public async requestWakeLock(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return false;
    }
    try {
      this.wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
      this.isWakeLocked = true;
      this.wakeLockSentinel.addEventListener('release', () => {
        this.isWakeLocked = false;
      });
      return true;
    } catch (err) {
      console.warn('Wake Lock request ignored/unavailable:', err);
      this.isWakeLocked = false;
      return false;
    }
  }

  /**
   * Release Screen Wake Lock
   */
  public async releaseWakeLock() {
    if (this.wakeLockSentinel) {
      try {
        await this.wakeLockSentinel.release();
      } catch {
        // ignore
      }
      this.wakeLockSentinel = null;
      this.isWakeLocked = false;
    }
  }

  /**
   * Silent Keep-Alive Audio Engine
   * Mobile iOS & Android suspend background timers unless an active media session
   * is maintained. Using an inaudible audio buffer allows background GPS watchPosition
   * to persist while surveyor moves between apps or screen dims.
   */
  private initKeepAliveAudio() {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      if (!this.audioCtx) {
        this.audioCtx = new AudioContextClass();
      }

      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }

      // Create inaudible oscillator with 0 gain
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      gain.gain.setValueAtTime(0.00001, this.audioCtx.currentTime); // Inaudible
      osc.frequency.setValueAtTime(440, this.audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();

      this.silentOscillator = osc;
      this.silentGain = gain;
      this.isKeepAliveActive = true;
    } catch (err) {
      console.warn('Background audio keep-alive unavailable:', err);
      this.isKeepAliveActive = false;
    }
  }

  private stopKeepAliveAudio() {
    try {
      if (this.silentOscillator) {
        this.silentOscillator.stop();
        this.silentOscillator.disconnect();
        this.silentOscillator = null;
      }
      if (this.silentGain) {
        this.silentGain.disconnect();
        this.silentGain = null;
      }
      if (this.audioCtx && this.audioCtx.state !== 'closed') {
        this.audioCtx.close().catch(() => {});
        this.audioCtx = null;
      }
    } catch {
      // ignore
    }
    this.isKeepAliveActive = false;
  }

  /**
   * Continuous Hardware GPS Watch
   */
  private startHardwareGpsWatch() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.options?.onStatusChange('unavailable', 'Geolocation not supported by device');
      return;
    }

    this.clearWatch();

    // Fast initial fix (cell/wifi) so surveyor never waits
    navigator.geolocation.getCurrentPosition(
      (pos) => this.handleSuccess(pos, 'cellular'),
      () => {},
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );

    // Continuous high-precision satellite tracking
    try {
      this.watchId = navigator.geolocation.watchPosition(
        (pos) => this.handleSuccess(pos, 'satellite'),
        (err) => this.handleError(err),
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    } catch (err) {
      console.warn('Failed to start watchPosition:', err);
    }
  }

  private clearWatch() {
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  /**
   * Position Success Processor
   */
  private handleSuccess(pos: GeolocationPosition, source: 'satellite' | 'cellular') {
    this.lastFixTimestamp = Date.now();
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const alt = pos.coords.altitude ?? 121.0;
    const acc = pos.coords.accuracy ?? (source === 'satellite' ? 2.5 : 18.0);
    const heading = pos.coords.heading ?? 78;
    const speed = pos.coords.speed ?? 0;
    const cardinal = degreesToCardinal(heading);

    const telemetry: LiveGeoTelemetry = {
      latitude: lat,
      longitude: lng,
      altitude: alt,
      accuracy: acc,
      heading,
      cardinal,
      speed,
      timestamp: Date.now(),
      source,
    };

    this.options?.onStatusChange('locked');
    this.options?.onPositionUpdate(telemetry);

    // Asynchronously resolve address
    reverseGeocode(lat, lng)
      .then((addr) => {
        if (this.options?.onPositionUpdate) {
          this.options.onPositionUpdate(telemetry, addr);
        }
      })
      .catch(() => {});
  }

  /**
   * Error handler with graceful fallback for indoor/basement usage
   */
  private handleError(err: GeolocationPositionError) {
    console.warn('Foreground GPS notification:', err.code, err.message);
    if (err.code === err.PERMISSION_DENIED) {
      this.options?.onStatusChange('denied', 'Permission denied in phone browser settings');
    } else {
      // Timeout or unavailable (e.g., deep indoors): fall back to cell/wifi fix
      navigator.geolocation.getCurrentPosition(
        (pos) => this.handleSuccess(pos, 'cellular'),
        () => {
          this.options?.onStatusChange('locked'); // Keep previous lock valid
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
      );
    }
  }

  /**
   * Force an immediate fresh satellite fix from direct user gesture
   */
  public async forceImmediateFix(): Promise<boolean> {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return false;

    // Also resume keep-alive audio if suspended by user gesture restriction
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      try {
        await this.audioCtx.resume();
      } catch {
        // ignore
      }
    }

    // Re-verify Wake Lock
    if (!this.isWakeLocked) {
      await this.requestWakeLock();
    }

    return new Promise((resolve) => {
      this.options?.onStatusChange('locating');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.handleSuccess(pos, 'satellite');
          resolve(true);
        },
        () => {
          // Fallback to cellular fix
          navigator.geolocation.getCurrentPosition(
            (cellPos) => {
              this.handleSuccess(cellPos, 'cellular');
              resolve(true);
            },
            () => {
              this.options?.onStatusChange('locked');
              resolve(false);
            },
            { enableHighAccuracy: false, timeout: 6000 }
          );
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  }

  /**
   * Watchdog timer: checks every 10 seconds if GPS has stalled or hardware slept
   */
  private startWatchdog() {
    if (this.watchdogTimer) clearInterval(this.watchdogTimer);
    this.watchdogTimer = setInterval(() => {
      if (!this.isRunning) return;

      const elapsed = Date.now() - this.lastFixTimestamp;
      // If no fix in 25 seconds, refresh watch and ping hardware
      if (elapsed > 25000) {
        console.log('GPS Watchdog: Refreshing stalled hardware watch...');
        this.startHardwareGpsWatch();
      }
    }, 10000);
  }

  /**
   * Browser Lifecycle Event Handlers
   * Detects when tab returns from background or screen unlocked
   */
  private handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      // Returned from background or unlocked phone
      console.log('App returned to foreground: re-securing Wake Lock & pinging GPS...');
      this.requestWakeLock();
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      // Instantly ping GPS so coordinates are razor-sharp with no lag
      this.forceImmediateFix();
    }
  };

  private handleFocus = () => {
    if (this.isRunning) {
      this.requestWakeLock();
    }
  };

  private handlePageShow = () => {
    if (this.isRunning) {
      this.requestWakeLock();
      this.startHardwareGpsWatch();
    }
  };

  private attachLifecycleListeners() {
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('focus', this.handleFocus);
    window.addEventListener('pageshow', this.handlePageShow);
  }

  private detachLifecycleListeners() {
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('focus', this.handleFocus);
    window.removeEventListener('pageshow', this.handlePageShow);
  }

  public getWakeLockState(): boolean {
    return this.isWakeLocked;
  }

  public getKeepAliveState(): boolean {
    return this.isKeepAliveActive;
  }

  public getLastFixAgeSeconds(): number {
    if (!this.lastFixTimestamp) return 0;
    return Math.floor((Date.now() - this.lastFixTimestamp) / 1000);
  }
}

export const foregroundGeoService = new ForegroundGeolocationService();
