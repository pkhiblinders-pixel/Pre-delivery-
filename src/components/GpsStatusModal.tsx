import React, { useState } from 'react';
import { LiveGeoTelemetry, LiveAddress } from '../utils/geoService';

interface GpsStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  liveGeo: LiveGeoTelemetry | null;
  liveAddress: LiveAddress | null;
  gpsStatus: 'locating' | 'locked' | 'denied' | 'unavailable';
  foregroundLockActive?: boolean;
  onToggleForegroundLock?: () => void;
  onForceRefreshGps: () => void;
  onQuickNetworkFix: () => void;
  onManualCoordinatesSet: (lat: number, lng: number) => void;
}

export const GpsStatusModal: React.FC<GpsStatusModalProps> = ({
  isOpen,
  onClose,
  liveGeo,
  liveAddress,
  gpsStatus,
  foregroundLockActive = true,
  onToggleForegroundLock,
  onForceRefreshGps,
  onQuickNetworkFix,
  onManualCoordinatesSet,
}) => {
  const [isManualEditing, setIsManualEditing] = useState(false);
  const [manualLat, setManualLat] = useState<string>(liveGeo ? liveGeo.latitude.toString() : '17.4504');
  const [manualLng, setManualLng] = useState<string>(liveGeo ? liveGeo.longitude.toString() : '78.3808');
  const [showTroubleshooting, setShowTroubleshooting] = useState(gpsStatus === 'denied');

  if (!isOpen) return null;

  const handleApplyManual = () => {
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      onManualCoordinatesSet(lat, lng);
      setIsManualEditing(false);
      onClose();
    }
  };

  const isSecure = typeof window !== 'undefined' ? window.isSecureContext : true;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#1e0a07] border border-amber/40 rounded-2xl shadow-[0_0_40px_rgba(245,158,11,0.2)] overflow-hidden flex flex-col text-[#ffdad4] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-[#2b120d] border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              gpsStatus === 'locked'
                ? 'bg-emerald-500/20 text-emerald-400'
                : gpsStatus === 'denied'
                ? 'bg-red-500/20 text-red-400'
                : 'bg-amber/20 text-amber'
            }`}>
              <span className="material-symbols-outlined text-[20px]">
                {gpsStatus === 'locked' ? 'satellite_alt' : gpsStatus === 'denied' ? 'location_off' : 'location_searching'}
              </span>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Mobile GPS &amp; Spatial Telemetry</h3>
              <span className="text-[10px] font-mono text-[#ebbbb4]/70">
                {gpsStatus === 'locked'
                  ? `Active Fix • ${liveGeo?.source?.toUpperCase() || 'HARDWARE'}`
                  : gpsStatus === 'denied'
                  ? 'Access Blocked in Browser'
                  : 'Acquiring Satellites...'}
              </span>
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

        {/* Status Alert if Denied or Non-Secure */}
        {!isSecure && (
          <div className="mx-4 mt-3 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] text-amber shrink-0 mt-0.5">info</span>
            <p>
              Mobile browsers require an HTTPS connection for native GPS chip access. Network and cellular geocoding are active.
            </p>
          </div>
        )}

        {gpsStatus === 'denied' && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs text-red-200 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-bold text-white">
              <span className="material-symbols-outlined text-[18px] text-red-400">warning</span>
              Location Permission Denied in Phone Browser
            </div>
            <p className="text-[11px] text-[#ebbbb4]/80 leading-relaxed">
              Safari or Chrome has blocked location access for this site. Tap below to follow quick mobile browser permission steps, or use Instant Network Geocoding.
            </p>
            <button
              type="button"
              onClick={() => setShowTroubleshooting(!showTroubleshooting)}
              className="text-[11px] font-bold text-amber underline self-start cursor-pointer"
            >
              {showTroubleshooting ? 'Hide Step-by-Step Guide' : 'View Mobile Permission Steps'}
            </button>
          </div>
        )}

        {/* Foreground-Locked Service Hardware Status */}
        <div className="mx-4 mt-3 p-3 rounded-xl bg-[#26100c] border border-emerald-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              foregroundLockActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-gray-500/20 text-gray-400'
            }`}>
              <span className="material-symbols-outlined text-[18px]">
                {foregroundLockActive ? 'screen_lock_rotation' : 'screen_lock_portrait'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-white tracking-wide">Foreground GPS Lock</span>
                <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold ${
                  foregroundLockActive
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-white/10 text-gray-400'
                }`}>
                  {foregroundLockActive ? 'ACTIVE' : 'OFF'}
                </span>
              </div>
              <p className="text-[10px] text-[#ebbbb4]/70 mt-0.5 leading-tight">
                Wake lock on • Hardware GPS persists across app switches &amp; dimming
              </p>
            </div>
          </div>
          {onToggleForegroundLock && (
            <button
              type="button"
              onClick={onToggleForegroundLock}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all active:scale-95 ${
                foregroundLockActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {foregroundLockActive ? 'Locked' : 'Enable'}
            </button>
          )}
        </div>

        {/* Live Metrics Display */}
        <div className="p-4 space-y-3">
          <div className="bg-black/50 border border-white/10 rounded-xl p-3 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between border-b border-white/5 pb-1">
              <span className="text-[#ebbbb4]/60">Latitude:</span>
              <span className="font-bold text-emerald-400">{liveGeo?.latitude.toFixed(6)}°</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-1">
              <span className="text-[#ebbbb4]/60">Longitude:</span>
              <span className="font-bold text-emerald-400">{liveGeo?.longitude.toFixed(6)}°</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-1">
              <span className="text-[#ebbbb4]/60">Accuracy Tolerance:</span>
              <span className="font-bold text-amber">±{liveGeo?.accuracy.toFixed(1)} meters</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-1">
              <span className="text-[#ebbbb4]/60">Altitude / Speed:</span>
              <span className="text-white">{liveGeo?.altitude.toFixed(1)}m MSL • {liveGeo?.speed.toFixed(1)} m/s</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#ebbbb4]/60">Heading:</span>
              <span className="text-white">{liveGeo?.heading.toFixed(0)}° ({liveGeo?.cardinal})</span>
            </div>
          </div>

          {liveAddress && (
            <div className="bg-[#2a1310] border border-white/5 rounded-xl p-2.5 text-[11px] flex items-start gap-2">
              <span className="material-symbols-outlined text-[15px] text-primary shrink-0 mt-0.5">location_on</span>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-white truncate">{liveAddress.formattedAddress}</span>
                <span className="text-[10px] text-[#ebbbb4]/60">{liveAddress.city}, {liveAddress.state}</span>
              </div>
            </div>
          )}

          {/* Manual Coordinate Calibration Drawer */}
          {isManualEditing ? (
            <div className="p-3 bg-black/60 rounded-xl border border-amber/40 space-y-2.5 animate-in fade-in">
              <span className="text-[11px] font-bold text-amber flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">edit_location_alt</span>
                Indoor / Basement Coordinate Override
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[9.5px] text-gray-300 block mb-0.5">Latitude (°N):</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    className="w-full bg-[#1e0a07] border border-white/20 rounded px-2 py-1 text-white font-mono text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9.5px] text-gray-300 block mb-0.5">Longitude (°E):</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    className="w-full bg-[#1e0a07] border border-white/20 rounded px-2 py-1 text-white font-mono text-xs outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsManualEditing(false)}
                  className="px-2.5 py-1 text-[11px] text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyManual}
                  className="px-3 py-1 bg-amber text-black font-bold text-xs rounded-lg active:scale-95 shadow cursor-pointer"
                >
                  Apply Coordinates
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onForceRefreshGps}
                className="flex-1 py-2 rounded-xl bg-primary hover:bg-[#ff6957] text-[#5c0000] font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">my_location</span>
                <span>Scan Hardware GPS</span>
              </button>

              <button
                type="button"
                onClick={onQuickNetworkFix}
                className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                title="Quick Network Location"
              >
                <span className="material-symbols-outlined text-[16px] text-cyan-400">cell_tower</span>
                <span>Cell/WiFi Fix</span>
              </button>

              <button
                type="button"
                onClick={() => setIsManualEditing(true)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber font-bold active:scale-95 transition-all cursor-pointer"
                title="Manually Set Coordinates"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
              </button>
            </div>
          )}

          {/* Troubleshooting Guide Accordion */}
          {showTroubleshooting && (
            <div className="p-3 bg-black/40 rounded-xl border border-white/10 space-y-2 text-[10.5px] leading-relaxed">
              <div className="font-bold text-amber uppercase tracking-wider text-[9.5px]">
                How to enable Location in Mobile Browsers:
              </div>
              <div>
                <strong className="text-white">iPhone Safari:</strong>
                <p className="text-[#ebbbb4]/70">
                  Tap the <code className="bg-white/10 px-1 rounded text-white">aA</code> icon on the address bar → <em>Website Settings</em> → <em>Location</em> → Select <em>Allow</em>. Then refresh the page.
                </p>
              </div>
              <div>
                <strong className="text-white">Android Chrome:</strong>
                <p className="text-[#ebbbb4]/70">
                  Tap the padlock icon 🔒 in the address bar → <em>Permissions</em> → <em>Location</em> → Toggle on to <em>Allow</em>.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
