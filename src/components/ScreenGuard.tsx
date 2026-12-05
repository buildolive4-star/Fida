import React, { useEffect, useRef, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { ASSETS } from '../data/mockData';
import { useApp } from '../context/AppContext';

/**
 * Web & WebView Screen Protection Layer
 * Works alongside native Android WindowManager.LayoutParams.FLAG_SECURE
 * (applied in the Android APK build) to deter screenshots, screen recording,
 * unauthorized printing, and media saving across browsers & devices.
 */
export const ScreenGuard: React.FC = () => {
  const { route } = useApp();
  const [privacyShield, setPrivacyShield] = useState(false);
  const [alertReason, setAlertReason] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const pauseAllVideos = () => {
      try {
        document.querySelectorAll('video').forEach((video) => {
          if (!video.paused) video.pause();
        });
      } catch {
        // ignore DOM media pause errors
      }
      window.dispatchEvent(new CustomEvent('ifda-security-pause'));
    };

    const triggerCaptureBlock = (reason: string) => {
      pauseAllVideos();
      setAlertReason(reason);
      setPrivacyShield(true);
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          void navigator.clipboard.writeText('').catch(() => {});
        }
      } catch {
        // ignore clipboard permission errors
      }
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setPrivacyShield(false);
        setAlertReason(null);
      }, 2600);
    };

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key?.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // PrintScreen key
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        triggerCaptureBlock('Screenshots are disabled to protect IFDA content.');
        return;
      }

      // Block DevTools inspection shortcuts (F12, Ctrl/Cmd+Shift+I/J/C, Cmd+Opt+I/J/C)
      if (
        e.key === 'F12' ||
        (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
        (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c'))
      ) {
        e.preventDefault();
        triggerCaptureBlock('Developer inspection is disabled to protect IFDA lectures.');
        return;
      }

      // macOS Cmd+Shift+3/4/5 or Windows/Browser Ctrl/Cmd+Shift+S screenshot/capture
      if (mod && e.shiftKey && (key === '3' || key === '4' || key === '5' || key === 's')) {
        e.preventDefault();
        triggerCaptureBlock('Screen capture shortcuts are disabled in IFDA App.');
        return;
      }

      // Block Print (except on official Certificate Preview)
      if (mod && key === 'p' && route.screen !== 'certificate-preview') {
        e.preventDefault();
        triggerCaptureBlock('Printing protected study material is disabled.');
        return;
      }

      // Block Save Page / View Source outside editable fields
      if (mod && (key === 's' || key === 'u') && !isEditableTarget(e.target)) {
        e.preventDefault();
        triggerCaptureBlock('Saving or exporting protected pages is disabled.');
      }
    };

    // Windows often only fires PrintScreen on keyup
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        triggerCaptureBlock('Screenshots are disabled to protect IFDA content.');
      }
    };

    // App switcher / tab switch / background screen recorder protection
    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseAllVideos();
        if (timerRef.current) window.clearTimeout(timerRef.current);
        setAlertReason('IFDA lecture paused & protected while switching apps or recording.');
        setPrivacyShield(true);
      } else {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setPrivacyShield(false);
          setAlertReason(null);
        }, 250);
      }
    };

    // Pause active lecture playback if window loses focus to a screen recorder or split-screen overlay
    const handleWindowBlur = () => {
      if (route.screen === 'lesson-player') {
        pauseAllVideos();
      }
    };

    // Block right-click save image/video outside form inputs
    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    // Block dragging protected media out of the app
    const handleDragStart = (e: DragEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    // Guard against browser screen-recording via getDisplayMedia (leaves camera/mic WebRTC untouched)
    const mediaDevices = navigator.mediaDevices as
      | (MediaDevices & { __ifdaGuarded?: boolean })
      | undefined;
    let originalGetDisplayMedia: MediaDevices['getDisplayMedia'] | undefined;
    if (mediaDevices && typeof mediaDevices.getDisplayMedia === 'function' && !mediaDevices.__ifdaGuarded) {
      originalGetDisplayMedia = mediaDevices.getDisplayMedia.bind(mediaDevices);
      try {
        Object.defineProperty(mediaDevices, 'getDisplayMedia', {
          configurable: true,
          value: async () => {
            triggerCaptureBlock('Screen recording is blocked inside IFDA App.');
            throw new DOMException('Screen recording is disabled in IFDA App.', 'NotAllowedError');
          },
        });
        mediaDevices.__ifdaGuarded = true;
      } catch {
        // read-only in some browsers
      }
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      if (mediaDevices && originalGetDisplayMedia && mediaDevices.__ifdaGuarded) {
        try {
          Object.defineProperty(mediaDevices, 'getDisplayMedia', {
            configurable: true,
            value: originalGetDisplayMedia,
          });
          mediaDevices.__ifdaGuarded = false;
        } catch {
          // ignore
        }
      }
    };
  }, [route.screen]);

  if (!privacyShield) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-[100] bg-[#09070A] text-white flex flex-col items-center justify-center p-6 text-center select-none"
    >
      <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#D4A017]/60 shadow-2xl mb-5">
        <img
          src={ASSETS.APP_LOGO}
          alt="IFDA Logo"
          className="w-full h-full object-cover"
          draggable={false}
        />
      </div>
      <div className="inline-flex items-center gap-2 text-[#D4A017] text-xs font-bold tracking-[0.18em] uppercase mb-2">
        <ShieldAlert className="w-4 h-4" />
        <span>Screen Protection Active</span>
      </div>
      <h2 className="font-serif text-2xl font-bold text-white">Content Protected</h2>
      <p className="text-xs sm:text-sm text-white/75 max-w-xs mt-2 leading-relaxed">
        {alertReason || 'Screenshots and screen recording are disabled inside IFDA Student App.'}
      </p>
    </div>
  );
};
