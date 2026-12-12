import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallAppModalProps {
  onClose: () => void;
  onShowToast: (message: string, icon?: string) => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({
  onClose,
  onShowToast,
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'qr'>(
    isIOS ? 'ios' : 'android'
  );
  const [isCopied, setIsCopied] = useState(false);

  const currentUrl = window.location.href;

  const handleNativeInstall = async () => {
    if (isInstallable) {
      const success = await install();
      if (success) {
        onShowToast('Installing AK Field Pro to device...', 'install_mobile');
      }
    } else {
      onShowToast('Tap browser menu (⋮) and select "Install app"', 'info');
    }
  };

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl).then(() => {
        setIsCopied(true);
        onShowToast('App URL copied to clipboard', 'content_copy');
        setTimeout(() => setIsCopied(false), 2500);
      });
    }
  };

  const handleDownloadOfflineBundle = () => {
    const manifestData = {
      name: 'AK Field Pro — QA/QC Inspection Camera',
      short_name: 'AK Field Pro',
      start_url: currentUrl,
      display: 'standalone',
      theme_color: '#210e0b',
      background_color: '#000000',
      description: 'Field QA/QC inspection camera with kinetic trade selector & GPS overlay',
      instruction:
        'To build a standalone APK, upload this manifest or link to https://www.pwabuilder.com to download a signed APK package for Android.',
    };

    const blob = new Blob([JSON.stringify(manifestData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AK_Field_Pro_APK_Manifest_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('APK package manifest downloaded', 'download');
  };

  // Generate QR Code matrix via public SVG QR or canvas
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
    currentUrl
  )}&bgcolor=210e0b&color=ffdad4&margin=2`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-gradient-to-b from-[#210e0b] via-[#1a0a08] to-[#120605] border border-white/15 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-[#ffdad4]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#2b1410]/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#ff5540]/20 border border-[#ff5540]/40 flex items-center justify-center text-[#ff5540] shadow-inner">
              <span className="material-symbols-outlined text-[24px]">install_mobile</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-headline text-base font-black text-white tracking-wide">
                  Install AK Field Pro
                </h2>
                {isInstalled && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[9px] font-bold border border-emerald-500/40">
                    INSTALLED
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#ebbbb4]/70 font-sans">
                Android APK &amp; iOS Home Screen App
              </p>
            </div>
          </div>
          <button
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 active:scale-95 transition cursor-pointer"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-3 p-2 bg-black/40 border-b border-white/10 gap-1 shrink-0 text-xs font-bold">
          <button
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'android'
                ? 'bg-[#ff5540] text-black shadow-md font-extrabold'
                : 'text-white/70 hover:bg-white/5'
            }`}
            onClick={() => setActiveTab('android')}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">android</span>
            Android / APK
          </button>
          <button
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'ios'
                ? 'bg-[#ff5540] text-black shadow-md font-extrabold'
                : 'text-white/70 hover:bg-white/5'
            }`}
            onClick={() => setActiveTab('ios')}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">phone_iphone</span>
            iOS (iPhone)
          </button>
          <button
            className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'qr'
                ? 'bg-[#ff5540] text-black shadow-md font-extrabold'
                : 'text-white/70 hover:bg-white/5'
            }`}
            onClick={() => setActiveTab('qr')}
            type="button"
          >
            <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
            Scan QR
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 smooth-scroll-y p-4 space-y-4 text-[12px] leading-relaxed">
          {/* TAB 1: ANDROID / APK */}
          {activeTab === 'android' && (
            <div className="space-y-3.5">
              {/* Direct 1-Tap WebAPK Install Card */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-black/60 border border-emerald-500/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-400 text-[20px]">
                      verified_user
                    </span>
                    <span className="font-bold text-white text-[13px]">
                      Method 1: 1-Tap Direct Android Install
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[9px] font-bold">
                    RECOMMENDED
                  </span>
                </div>
                <p className="text-[11px] text-white/80">
                  Chrome &amp; Edge on Android automatically build and install a native{' '}
                  <strong className="text-emerald-300">WebAPK</strong> with an app drawer icon, splash screen, and full hardware permissions.
                </p>
                <button
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-black font-extrabold text-[12.5px] tracking-wide flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                  onClick={handleNativeInstall}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[19px]">download_for_offline</span>
                  {isInstallable ? 'Install App on This Device Now' : 'Install on Android (WebAPK)'}
                </button>
              </div>

              {/* Manual Browser Step Guide */}
              <div className="p-3 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">touch_app</span>
                  If prompt does not appear automatically:
                </span>
                <ol className="space-y-1.5 text-[11px] text-[#ffdad4]/90 list-decimal list-inside">
                  <li>
                    Open this URL in <strong>Google Chrome</strong> or <strong>Edge</strong> on your phone.
                  </li>
                  <li>
                    Tap the <strong>three dots menu (⋮)</strong> in the top-right corner.
                  </li>
                  <li>
                    Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.
                  </li>
                  <li>
                    The Android system will generate and place the <strong>AK Field Pro APK</strong> on your home screen!
                  </li>
                </ol>
              </div>

              {/* APK Package Download & Builder */}
              <div className="p-3.5 rounded-2xl bg-[#2a1310]/60 border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-[12px] flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[17px]">
                      inventory_2
                    </span>
                    Method 2: Standalone APK &amp; Manifest Bundle
                  </span>
                </div>
                <p className="text-[10.5px] text-white/70">
                  Download the complete PWA manifest package or convert this web app into a signed{' '}
                  <strong>.apk file</strong> for distribution.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 border border-white/10 transition cursor-pointer"
                    onClick={handleDownloadOfflineBundle}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[15px]">file_download</span>
                    Download Package
                  </button>
                  <a
                    href={`https://www.pwabuilder.com?url=${encodeURIComponent(currentUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-2.5 rounded-xl bg-[#ff5540]/20 hover:bg-[#ff5540]/30 active:scale-95 text-[#ffdad4] font-bold text-[11px] flex items-center justify-center gap-1.5 border border-[#ff5540]/40 transition text-center"
                  >
                    <span className="material-symbols-outlined text-[15px]">build_circle</span>
                    Build .APK Online
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: IOS (IPHONE / IPAD) */}
          {activeTab === 'ios' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/40 to-black/60 border border-blue-500/30 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-400 text-[20px]">
                    apple
                  </span>
                  <span className="font-bold text-white text-[13px]">
                    Install on iPhone / iPad (Safari)
                  </span>
                </div>
                <p className="text-[11px] text-white/80">
                  Apple iOS allows installing any web application directly to the Home Screen with zero App Store download.
                </p>
              </div>

              {/* iOS Step-by-Step Instructions */}
              <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#ff5540] text-black font-extrabold flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <span className="font-bold text-white text-[12px] block">Open in Safari</span>
                    <span className="text-[11px] text-white/70">
                      Ensure you are viewing this page in Apple Safari browser.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#ff5540] text-black font-extrabold flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <span className="font-bold text-white text-[12px] flex items-center gap-1">
                      Tap the Share Button
                      <span className="material-symbols-outlined text-[15px] text-blue-400">
                        ios_share
                      </span>
                    </span>
                    <span className="text-[11px] text-white/70">
                      Located in the bottom navigation bar of your iPhone Safari screen.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#ff5540] text-black font-extrabold flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <span className="font-bold text-white text-[12px] flex items-center gap-1">
                      Tap "Add to Home Screen"
                      <span className="material-symbols-outlined text-[15px] text-amber">
                        add_box
                      </span>
                    </span>
                    <span className="text-[11px] text-white/70">
                      Scroll down in the share sheet and tap <strong>Add to Home Screen</strong>.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#ff5540] text-black font-extrabold flex items-center justify-center text-[11px] shrink-0 mt-0.5">
                    4
                  </div>
                  <div>
                    <span className="font-bold text-white text-[12px] block">Tap "Add" in Top-Right</span>
                    <span className="text-[11px] text-white/70">
                      AK Field Pro will appear on your iPhone home screen with the app icon!
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SCAN QR CODE */}
          {activeTab === 'qr' && (
            <div className="space-y-3 flex flex-col items-center text-center">
              <div className="p-3 bg-[#210e0b] rounded-2xl border-2 border-[#ff5540]/40 shadow-xl inline-block">
                <img
                  src={qrCodeUrl}
                  alt="Scan QR code to install AK Field Pro on mobile"
                  className="w-48 h-48 rounded-lg object-contain bg-[#210e0b]"
                  loading="lazy"
                />
              </div>

              <div className="space-y-1">
                <h3 className="font-bold text-white text-xs">
                  Scan with Android or iPhone Camera
                </h3>
                <p className="text-[11px] text-white/70 max-w-xs">
                  Point your mobile phone camera at this QR code to instantly open and install AK Field Pro.
                </p>
              </div>

              {/* Copy URL Strip */}
              <div className="w-full flex items-center gap-1.5 p-1.5 rounded-xl bg-black/60 border border-white/15">
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  className="flex-1 bg-transparent text-[10px] text-amber-300 font-mono px-2 outline-none select-all truncate"
                />
                <button
                  className="py-1.5 px-3 rounded-lg bg-[#ff5540] hover:bg-[#ff5540]/90 active:scale-95 text-black font-extrabold text-[10.5px] flex items-center gap-1 transition cursor-pointer shrink-0"
                  onClick={handleCopyLink}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[13px]">
                    {isCopied ? 'done' : 'content_copy'}
                  </span>
                  {isCopied ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>
          )}

          {/* App Hardware Capabilities Summary Banner */}
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-1.5 text-[10px] text-white/80">
            <span className="font-bold text-amber-400 block uppercase tracking-wider text-[9.5px]">
              Offline Hardware Features Included:
            </span>
            <div className="grid grid-cols-2 gap-1 font-mono text-[9.5px]">
              <span className="text-emerald-400">✓ Full Offline Camera</span>
              <span className="text-emerald-400">✓ Real GPS Telemetry</span>
              <span className="text-emerald-400">✓ Hardware Vault (IndexedDB)</span>
              <span className="text-emerald-400">✓ In-App PDF Dossier</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#170705] border-t border-white/10 flex items-center justify-between shrink-0">
          <span className="text-[10px] font-mono text-white/50">
            PWA Standalone Engine • v2.0
          </span>
          <button
            className="py-1.5 px-4 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs transition cursor-pointer"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
