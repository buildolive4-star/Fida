import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const IOS_PROFILE_DOWNLOAD_PATH = '/download/IFDA-iOS-App.mobileconfig';

export const PWAInstallButton: React.FC<{ variant?: 'drawer' | 'compact' }> = ({
  variant = 'drawer',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#A50050] text-white text-[11px] font-semibold shadow-xs hover:bg-[#840040] transition'
            : 'w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#A50050] to-[#7C003C] hover:opacity-95 shadow-xs transition'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install IFDA App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181818] text-white text-[11px] font-semibold shadow-xs hover:bg-black transition'
              : 'w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#181818] hover:bg-black transition'
          }
        >
          <Smartphone className="w-3.5 h-3.5 text-[#D4A017]" />
          <span>Install on iPhone (iOS)</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-black/10 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A50050]">
                    IFDA Official iOS Install
                  </p>
                  <h3 className="text-base font-bold text-[#181818] mt-0.5">
                    Install IFDA App on iPhone
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close iOS install guide"
                  className="p-1.5 rounded-lg text-[#555] hover:bg-black/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 space-y-2.5">
                <p className="text-xs font-bold text-[#181818]">
                  Option 1: 1-Tap iOS Profile Download (Recommended)
                </p>
                <a
                  href={IOS_PROFILE_DOWNLOAD_PATH}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Download iOS App Profile (.mobileconfig)
                </a>
                <ol className="text-[11px] text-[#555] space-y-1 list-decimal list-inside">
                  <li>
                    Tap <strong>Allow</strong> when Safari asks to download the profile.
                  </li>
                  <li>
                    Open iPhone <strong>Settings → Profile Downloaded → Install</strong>.
                  </li>
                  <li>
                    IFDA full-screen app icon appears on your Home Screen forever!
                  </li>
                </ol>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/10 space-y-1.5">
                <p className="text-xs font-bold text-[#181818] flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-[#A50050]" />
                  Option 2: Safari Add to Home Screen
                </p>
                <p className="text-[11px] text-[#555] leading-relaxed">
                  1. Tap the <strong>Share</strong> icon in Safari toolbar below.
                  <br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#181818] py-2.5 text-xs font-semibold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg no-print">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing cached content</span>
    </div>
  );
};
