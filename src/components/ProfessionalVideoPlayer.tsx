import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Lock,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  ShieldAlert,
  Unlock,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  analyzeMediaUrl,
  getCloudinaryVideoPosterUrl,
  getCloudinaryVideoQualityUrl,
  isCloudinaryVideoUrl,
  VideoQualityOption,
} from '../utils/cloudinary';
import { launchUrlInExternalChrome } from '../utils/paymentApi';
import { SafeImage } from './AppChrome';
import { ForensicWatermark } from './ForensicWatermark';

interface ProfessionalVideoPlayerProps {
  title: string;
  subtitle?: string;
  videoUrl?: string;
  posterUrl?: string;
  watermarkText?: string;
  emptyHint?: string;
  onEnded?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const QUALITIES: { id: VideoQualityOption; label: string }[] = [
  { id: 'auto', label: 'Auto (HD)' },
  { id: '720p', label: '720p HD' },
  { id: '480p', label: '480p SD' },
  { id: '360p', label: '360p Data Saver' },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function getResumeStorageKey(url?: string): string | null {
  if (!url || !url.trim()) return null;
  let hash = 0;
  const clean = url.trim();
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) | 0;
  }
  return `ifda_vid_pos_${Math.abs(hash)}`;
}

function readSavedPosition(url?: string): number {
  const key = getResumeStorageKey(url);
  if (!key) return 0;
  try {
    const raw = localStorage.getItem(key);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 4 ? num : 0;
  } catch {
    return 0;
  }
}

function saveVideoPosition(url: string | undefined, pos: number, total: number) {
  const key = getResumeStorageKey(url);
  if (!key) return;
  try {
    if (total > 0 && pos >= total * 0.96) {
      localStorage.removeItem(key);
    } else if (pos > 4) {
      localStorage.setItem(key, String(Math.floor(pos)));
    }
  } catch {
    // ignore storage quota errors
  }
}

export const ProfessionalVideoPlayer: React.FC<ProfessionalVideoPlayerProps> = ({
  title,
  subtitle,
  videoUrl,
  posterUrl,
  watermarkText,
  emptyHint,
  onEnded,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const seekFeedbackTimerRef = useRef<number | null>(null);
  const lastSavedSecRef = useRef<number>(0);
  const lastTapRef = useRef<{ time: number; zone: 'left' | 'right' | 'center' }>({
    time: 0,
    zone: 'center',
  });
  const pendingSeekTimeRef = useRef<number | null>(null);
  const shouldResumeAfterSwitchRef = useRef<boolean>(false);

  const media = useMemo(() => analyzeMediaUrl(videoUrl), [videoUrl]);
  const derivedPoster =
    posterUrl || getCloudinaryVideoPosterUrl(media?.kind === 'direct-video' ? media.url : undefined);

  const [quality, setQuality] = useState<VideoQualityOption>('auto');
  const [fallbackToRaw, setFallbackToRaw] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [openMenu, setOpenMenu] = useState<'none' | 'speed' | 'quality'>('none');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showRemaining, setShowRemaining] = useState(false);
  const [scrubPreview, setScrubPreview] = useState<{ time: number; pct: number } | null>(null);
  const [resumedFromSec, setResumedFromSec] = useState<number | null>(null);
  const [seekFeedback, setSeekFeedback] = useState<{ dir: 'back' | 'forward'; amount: number } | null>(
    null
  );
  const [hasError, setHasError] = useState(false);
  const [securityBlackout, setSecurityBlackout] = useState(false);

  const effectiveVideoSrc = useMemo(() => {
    if (!media || media.kind !== 'direct-video') return '';
    if (fallbackToRaw) return media.url;
    return getCloudinaryVideoQualityUrl(media.url, quality);
  }, [media, quality, fallbackToRaw]);

  const supportsQualitySwitch = Boolean(
    media?.kind === 'direct-video' && isCloudinaryVideoUrl(media.url)
  );

  // Reset state cleanly when source URL changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
    setIsPlaying(false);
    setIsLocked(false);
    setHasError(false);
    setOpenMenu('none');
    setQuality('auto');
    setFallbackToRaw(false);
    setScrubPreview(null);
    lastSavedSecRef.current = 0;

    const saved = readSavedPosition(videoUrl);
    if (saved > 4) {
      pendingSeekTimeRef.current = saved;
      setResumedFromSec(saved);
    } else {
      pendingSeekTimeRef.current = null;
      setResumedFromSec(null);
    }
  }, [videoUrl]);

  // Auto-hide resume chip after 3.5s
  useEffect(() => {
    if (resumedFromSec === null) return;
    const t = window.setTimeout(() => setResumedFromSec(null), 3500);
    return () => window.clearTimeout(t);
  }, [resumedFromSec]);

  // Listen to native fullscreen & Escape key
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isExpanded) {
        setIsExpanded(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isExpanded]);

  // Auto-pause & blackout shield when tab hides or ScreenGuard detects capture/DevTools attempt
  useEffect(() => {
    let blackoutTimer: number | null = null;
    const pauseAndShield = (autoClearMs?: number) => {
      const v = videoRef.current;
      if (v && !v.paused) {
        v.pause();
      }
      setSecurityBlackout(true);
      if (blackoutTimer) window.clearTimeout(blackoutTimer);
      if (autoClearMs) {
        blackoutTimer = window.setTimeout(() => setSecurityBlackout(false), autoClearMs);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        pauseAndShield();
      } else {
        if (blackoutTimer) window.clearTimeout(blackoutTimer);
        blackoutTimer = window.setTimeout(() => setSecurityBlackout(false), 300);
      }
    };

    const handleSecurityPause = () => {
      pauseAndShield(2600);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ifda-security-pause', handleSecurityPause);
    return () => {
      if (blackoutTimer) window.clearTimeout(blackoutTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ifda-security-pause', handleSecurityPause);
    };
  }, []);

  const scheduleHideControls = useCallback((playingState: boolean) => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (!playingState) {
      setShowControls(true);
      return;
    }
    hideTimerRef.current = window.setTimeout(() => {
      setShowControls(false);
      setOpenMenu('none');
    }, 3200);
  }, []);

  useEffect(() => {
    scheduleHideControls(isPlaying);
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying, scheduleHideControls]);

  const revealControls = useCallback(() => {
    setShowControls(true);
    scheduleHideControls(isPlaying);
  }, [isPlaying, scheduleHideControls]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v || isLocked) return;
    setOpenMenu('none');
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
    revealControls();
  }, [isLocked, revealControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v || isLocked) return;
      const target = Math.max(0, Math.min(v.duration || duration || 0, v.currentTime + delta));
      v.currentTime = target;
      setCurrentTime(target);
      saveVideoPosition(videoUrl, target, v.duration || duration || 0);
      setSeekFeedback((prev) => ({
        dir: delta < 0 ? 'back' : 'forward',
        amount:
          prev && prev.dir === (delta < 0 ? 'back' : 'forward')
            ? prev.amount + Math.abs(delta)
            : Math.abs(delta),
      }));
      if (seekFeedbackTimerRef.current) window.clearTimeout(seekFeedbackTimerRef.current);
      seekFeedbackTimerRef.current = window.setTimeout(() => setSeekFeedback(null), 650);
      revealControls();
    },
    [duration, isLocked, revealControls, videoUrl]
  );

  const handleScrub = (val: number) => {
    const v = videoRef.current;
    if (!v || isLocked) return;
    v.currentTime = val;
    setCurrentTime(val);
    const pct = duration > 0 ? Math.min(96, Math.max(4, (val / duration) * 100)) : 0;
    setScrubPreview({ time: val, pct });
    revealControls();
  };

  const handleSelectSpeed = (rate: number) => {
    const v = videoRef.current;
    setPlaybackRate(rate);
    if (v) v.playbackRate = rate;
    setOpenMenu('none');
    revealControls();
  };

  const handleSelectQuality = (nextQ: VideoQualityOption) => {
    if (nextQ === quality && !fallbackToRaw) {
      setOpenMenu('none');
      return;
    }
    const v = videoRef.current;
    if (v) {
      pendingSeekTimeRef.current = v.currentTime;
      shouldResumeAfterSwitchRef.current = !v.paused;
    }
    setFallbackToRaw(false);
    setQuality(nextQ);
    setOpenMenu('none');
    setIsBuffering(true);
    revealControls();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && v.volume === 0) {
      v.volume = 0.8;
      setVolume(0.8);
    }
    revealControls();
  };

  const handleVolumeChange = (val: number) => {
    const v = videoRef.current;
    setVolume(val);
    if (v) {
      v.volume = val;
      v.muted = val === 0;
    }
    setIsMuted(val === 0);
    revealControls();
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    setOpenMenu('none');
    if (!isExpanded) {
      setIsExpanded(true);
      try {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        }
        const ori = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        await ori?.lock?.('landscape');
      } catch {
        // Portal overlay covers viewport reliably even if native fullscreen or orientation lock is restricted
      }
    } else {
      setIsExpanded(false);
      try {
        const ori = screen.orientation as ScreenOrientation & { unlock?: () => void };
        ori?.unlock?.();
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
    revealControls();
  };

  // Double-tap left/right to seek 10s, single-tap to toggle controls
  const handleVideoSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLocked) {
      revealControls();
      return;
    }
    if (openMenu !== 'none') {
      setOpenMenu('none');
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const zone: 'left' | 'right' | 'center' =
      relX < 0.32 ? 'left' : relX > 0.68 ? 'right' : 'center';
    const now = Date.now();

    if (
      zone !== 'center' &&
      lastTapRef.current.zone === zone &&
      now - lastTapRef.current.time < 320
    ) {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      lastTapRef.current = { time: 0, zone: 'center' };
      seekBy(zone === 'left' ? -10 : 10);
      return;
    }

    lastTapRef.current = { time: now, zone };
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => {
      setShowControls((prev) => {
        const next = !prev;
        if (next) scheduleHideControls(isPlaying);
        return next;
      });
    }, 200);
  };

  // Desktop keyboard shortcuts when player has focus
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (media?.kind !== 'direct-video') return;
    if (e.key === ' ' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
      e.preventDefault();
      seekBy(-10);
    } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
      e.preventDefault();
      seekBy(10);
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      void toggleFullscreen();
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const hudVisible = showControls || !isPlaying;

  const playerNode = (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative select-none bg-[#0B090C] overflow-hidden outline-none group ${
        isExpanded
          ? 'fixed inset-0 z-[100] w-screen h-[100dvh] flex items-center justify-center'
          : 'w-full aspect-video max-h-[460px]'
      }`}
    >
      {/* 1. DIRECT CLOUDINARY / MP4 VIDEO PLAYER */}
      {media?.kind === 'direct-video' && (
        <>
          <video
            key={effectiveVideoSrc}
            ref={videoRef}
            src={effectiveVideoSrc}
            poster={derivedPoster}
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            controlsList="nodownload noplaybackrate noremoteplayback"
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onLoadStart={() => {
              setIsBuffering(true);
              setHasError(false);
            }}
            onLoadedMetadata={() => {
              const v = videoRef.current;
              if (!v) return;
              const dur = v.duration || 0;
              setDuration(dur);
              v.playbackRate = playbackRate;
              v.volume = volume;
              v.muted = isMuted;
              if (pendingSeekTimeRef.current !== null) {
                const safePos =
                  dur > 0 ? Math.min(pendingSeekTimeRef.current, Math.max(0, dur - 2)) : pendingSeekTimeRef.current;
                if (safePos > 0) {
                  v.currentTime = safePos;
                  setCurrentTime(safePos);
                }
                pendingSeekTimeRef.current = null;
                if (shouldResumeAfterSwitchRef.current) {
                  shouldResumeAfterSwitchRef.current = false;
                  void v.play().catch(() => {});
                }
              }
            }}
            onCanPlay={() => setIsBuffering(false)}
            onWaiting={() => setIsBuffering(true)}
            onPlaying={() => {
              setIsBuffering(false);
              setIsPlaying(true);
            }}
            onPlay={() => setIsPlaying(true)}
            onPause={() => {
              setIsPlaying(false);
              const v = videoRef.current;
              if (v) saveVideoPosition(videoUrl, v.currentTime, v.duration || duration);
            }}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (!v) return;
              setCurrentTime(v.currentTime);
              if (v.buffered.length > 0) {
                setBufferedEnd(v.buffered.end(v.buffered.length - 1));
              }
              const floored = Math.floor(v.currentTime);
              if (floored > 0 && Math.abs(floored - lastSavedSecRef.current) >= 4) {
                lastSavedSecRef.current = floored;
                saveVideoPosition(videoUrl, v.currentTime, v.duration || duration);
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              setShowControls(true);
              saveVideoPosition(videoUrl, duration || 1, duration || 1);
              onEnded?.();
            }}
            onError={() => {
              if (!fallbackToRaw && effectiveVideoSrc !== media.url) {
                pendingSeekTimeRef.current = videoRef.current?.currentTime || currentTime || null;
                shouldResumeAfterSwitchRef.current = isPlaying;
                setFallbackToRaw(true);
                setQuality('auto');
                return;
              }
              setIsBuffering(false);
              setIsPlaying(false);
              setHasError(true);
            }}
            className="w-full h-full object-contain bg-black"
          />

          {/* Interactive Gesture Surface (Double-tap seek / Tap show controls) */}
          <div
            onPointerUp={handleVideoSurfacePointerUp}
            className="absolute inset-0 z-10 cursor-pointer"
          />

          {/* Moving Forensic Anti-Piracy Student Watermark */}
          <ForensicWatermark text={watermarkText} />

          {/* Resumed Position Pill */}
          {resumedFromSec !== null && resumedFromSec > 4 && !hasError && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1 rounded-full bg-black/80 border border-[#D4A017]/50 text-white text-[11px] font-semibold shadow-lg">
              <span>Resumed {formatTime(resumedFromSec)}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const v = videoRef.current;
                  if (v) v.currentTime = 0;
                  setCurrentTime(0);
                  setResumedFromSec(null);
                }}
                className="text-[#D4A017] hover:underline font-bold"
              >
                Start Over
              </button>
            </div>
          )}

          {/* Double-Tap Seek Ripple Feedback */}
          {seekFeedback && (
            <div
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-20 px-4 py-2.5 rounded-full bg-black/80 border border-[#D4A017]/40 text-white text-xs font-bold flex items-center gap-1.5 shadow-xl ${
                seekFeedback.dir === 'back' ? 'left-6 sm:left-10' : 'right-6 sm:right-10'
              }`}
            >
              {seekFeedback.dir === 'back' ? (
                <>
                  <RotateCcw className="w-4 h-4 text-[#D4A017]" />
                  -{seekFeedback.amount} sec
                </>
              ) : (
                <>
                  +{seekFeedback.amount} sec
                  <RotateCw className="w-4 h-4 text-[#D4A017]" />
                </>
              )}
            </div>
          )}

          {/* Buffering Spinner */}
          {isBuffering && !hasError && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/25">
              <div className="w-11 h-11 rounded-full border-3 border-white/25 border-t-[#A50050] animate-spin" />
            </div>
          )}

          {/* Screen Locked Minimal Unlock Pill */}
          {isLocked && hudVisible && !hasError && (
            <div className="absolute top-3 left-3 z-30">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsLocked(false);
                  revealControls();
                }}
                className="px-3 py-1.5 rounded-full bg-black/80 border border-[#D4A017]/60 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg"
              >
                <Unlock className="w-3.5 h-3.5 text-[#D4A017]" />
                Tap to Unlock Controls
              </button>
            </div>
          )}

          {/* Error Recovery Overlay */}
          {hasError && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-5 text-center bg-black/88 text-white space-y-3">
              <AlertCircle className="w-9 h-9 text-amber-400" />
              <p className="text-sm font-bold">Unable to stream video inside player</p>
              <p className="text-xs text-white/75 max-w-xs">
                Please check your internet connection and tap Retry Playback to stream inside IFDA Studio.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setHasError(false);
                    setFallbackToRaw(false);
                    setQuality('auto');
                    const v = videoRef.current;
                    if (v) {
                      v.load();
                      void v.play().catch(() => {});
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Playback
                </button>
              </div>
            </div>
          )}

          {/* Cinema HUD Controls Overlay */}
          {!isLocked && (
            <div
              className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 pointer-events-none ${
                hudVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* Top Bar */}
              <div
                className={`bg-gradient-to-b from-black/85 via-black/40 to-transparent px-3.5 pt-3 pb-6 flex items-start justify-between gap-2 ${
                  hudVisible ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#A50050] text-white text-[9.5px] font-bold uppercase tracking-wider shrink-0">
                      IFDA Studio HD
                    </span>
                    {subtitle && (
                      <span className="text-[11px] text-[#F8DDEB] font-medium truncate">
                        {subtitle}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white truncate mt-1 drop-shadow">
                    {title}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsLocked(true);
                    setOpenMenu('none');
                  }}
                  aria-label="Lock player controls"
                  title="Lock screen controls"
                  className="p-1.5 rounded-lg bg-black/45 hover:bg-black/75 border border-white/15 text-white/90 shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Center Play / Seek / Prev / Next Buttons */}
              <div
                className={`flex items-center justify-center gap-4 sm:gap-8 ${
                  hudVisible ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                {onPrev && (
                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPrev();
                    }}
                    aria-label="Previous lecture"
                    className="w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition active:scale-90"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekBy(-10);
                  }}
                  aria-label="Rewind 10 seconds"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex flex-col items-center justify-center transition active:scale-90"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span className="text-[8px] font-bold leading-none mt-0.5">10</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePlay();
                  }}
                  aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#A50050] hover:bg-[#840040] border-2 border-[#D4A017]/80 text-white flex items-center justify-center shadow-[0_8px_24px_rgba(165,0,80,0.55)] transition active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-white" />
                  ) : (
                    <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white ml-0.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    seekBy(10);
                  }}
                  aria-label="Forward 10 seconds"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 text-white flex flex-col items-center justify-center transition active:scale-90"
                >
                  <RotateCw className="w-4 h-4" />
                  <span className="text-[8px] font-bold leading-none mt-0.5">10</span>
                </button>

                {onNext && (
                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={(e) => {
                      e.stopPropagation();
                      onNext();
                    }}
                    aria-label="Next lecture"
                    className="w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 disabled:opacity-30 border border-white/15 text-white flex items-center justify-center transition active:scale-90"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Bottom Control Dock */}
              <div
                onClick={(e) => e.stopPropagation()}
                className={`bg-gradient-to-t from-black/92 via-black/68 to-transparent px-3.5 pt-6 pb-2.5 space-y-2 ${
                  hudVisible ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                {/* Timeline Scrubber with Time Preview Tooltip */}
                <div className="relative h-6 flex items-center group/bar">
                  {scrubPreview && (
                    <div
                      className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-[#181418] border border-[#D4A017]/60 text-white text-[10px] font-mono font-bold shadow-lg"
                      style={{ left: `${scrubPreview.pct}%` }}
                    >
                      {formatTime(scrubPreview.time)}
                    </div>
                  )}
                  <div className="w-full h-1.5 group-hover/bar:h-2 transition-all rounded-full bg-white/25 overflow-hidden relative">
                    <div
                      className="absolute inset-y-0 left-0 bg-white/40 rounded-full"
                      style={{ width: `${bufferedPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#A50050] to-[#D4A017] rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute w-3.5 h-3.5 rounded-full bg-[#D4A017] border-2 border-white shadow -translate-x-1/2"
                    style={{ left: `${progressPct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, duration)}
                    step={0.1}
                    value={Math.min(currentTime, Math.max(1, duration))}
                    onChange={(e) => handleScrub(Number(e.target.value))}
                    onPointerUp={() => setScrubPreview(null)}
                    onMouseUp={() => setScrubPreview(null)}
                    onTouchEnd={() => setScrubPreview(null)}
                    aria-label="Seek video timeline"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>

                {/* Control Buttons Row */}
                <div className="flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="p-1 hover:text-[#D4A017] transition"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                        className="p-1 hover:text-[#D4A017] transition"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={(e) => handleVolumeChange(Number(e.target.value))}
                        aria-label="Volume"
                        className="hidden sm:block w-16 accent-[#D4A017] cursor-pointer h-1"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowRemaining((r) => !r)}
                      title="Tap to toggle remaining time"
                      className="text-[11px] font-mono text-white/95 tabular-nums whitespace-nowrap hover:text-[#D4A017] transition"
                    >
                      {formatTime(currentTime)} <span className="text-white/45">/</span>{' '}
                      {showRemaining && duration > 0
                        ? `-${formatTime(Math.max(0, duration - currentTime))}`
                        : formatTime(duration)}
                    </button>
                  </div>

                  {/* Right: Speed, Quality, PiP, Fullscreen */}
                  <div className="flex items-center gap-1.5 relative">
                    {/* Playback Speed */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setOpenMenu((m) => (m === 'speed' ? 'none' : 'speed'))}
                        className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-mono font-bold transition"
                      >
                        {playbackRate}x
                      </button>
                      {openMenu === 'speed' && (
                        <div className="absolute bottom-9 right-0 bg-[#181418] border border-white/15 rounded-xl p-1.5 shadow-2xl min-w-[96px] space-y-0.5 z-40">
                          <p className="px-2 py-1 text-[10px] font-bold uppercase text-white/50">
                            Speed
                          </p>
                          {SPEEDS.map((spd) => (
                            <button
                              key={spd}
                              type="button"
                              onClick={() => handleSelectSpeed(spd)}
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono flex items-center justify-between ${
                                playbackRate === spd
                                  ? 'bg-[#A50050] text-white font-bold'
                                  : 'text-white/85 hover:bg-white/10'
                              }`}
                            >
                              <span>{spd}x</span>
                              {spd === 1 && <span className="text-[9px] opacity-75">Normal</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quality Switcher (Cloudinary Adaptive) */}
                    {supportsQualitySwitch && (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenu((m) => (m === 'quality' ? 'none' : 'quality'))}
                          className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                        >
                          <Settings className="w-3 h-3" />
                          <span>{quality === 'auto' ? 'HD' : quality}</span>
                        </button>
                        {openMenu === 'quality' && (
                          <div className="absolute bottom-9 right-0 bg-[#181418] border border-white/15 rounded-xl p-1.5 shadow-2xl min-w-[144px] space-y-0.5 z-40">
                            <p className="px-2 py-1 text-[10px] font-bold uppercase text-white/50">
                              Video Quality
                            </p>
                            {QUALITIES.map((q) => (
                              <button
                                key={q.id}
                                type="button"
                                onClick={() => handleSelectQuality(q.id)}
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs ${
                                  quality === q.id
                                    ? 'bg-[#A50050] text-white font-bold'
                                    : 'text-white/85 hover:bg-white/10'
                                }`}
                              >
                                {q.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Fullscreen Toggle */}
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      aria-label={isExpanded ? 'Exit fullscreen' : 'Fullscreen'}
                      className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 transition"
                    >
                      {isExpanded ? (
                        <Minimize className="w-4 h-4" />
                      ) : (
                        <Maximize className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* 2. YOUTUBE / VIMEO / GOOGLE DRIVE EMBED */}
      {(media?.kind === 'youtube' || media?.kind === 'embed') && media.embedUrl && (
        <div className="relative w-full h-full flex flex-col">
          <div className="relative flex-1 w-full overflow-hidden">
            <iframe
              key={media.embedUrl}
              src={media.embedUrl}
              title={title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; fullscreen"
              allowFullScreen
            />
            {/* Shield top title/share bar of YouTube/Drive embeds to prevent URL copying */}
            <div
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute top-0 inset-x-0 h-12 z-20 bg-gradient-to-b from-black/55 to-transparent"
            />
            <ForensicWatermark text={watermarkText} />
          </div>
          <div className="bg-[#120D11] border-t border-white/10 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] text-white/85">
            <span className="truncate font-medium">{title}</span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-[#D4A017]/90 font-semibold hidden sm:inline">
                Protected Stream
              </span>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label={isExpanded ? 'Exit fullscreen' : 'Fullscreen'}
                className="p-1 rounded-md bg-white/10 hover:bg-white/20"
              >
                {isExpanded ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. ZOOM / EXTERNAL RECORDED LECTURE LINK */}
      {media && (media.kind === 'zoom' || media.kind === 'external' || media.kind === 'pdf') && (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
          {posterUrl && (
            <SafeImage
              src={posterUrl}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative z-10 max-w-md space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#A50050] text-white flex items-center justify-center mx-auto shadow-lg">
              <Play className="w-7 h-7 fill-white ml-0.5" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F8DDEB]">
              {media.kind === 'zoom' ? 'Zoom Cloud Recording' : 'Recorded Lecture Link'}
            </p>
            <h2 className="text-base sm:text-lg font-bold leading-snug">{title}</h2>
            <button
              type="button"
              onClick={() => launchUrlInExternalChrome(media.url)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-lg transition"
            >
              <ExternalLink className="w-4 h-4" />
              {media.kind === 'zoom' ? 'Watch Zoom Recording' : 'Open Recorded Video'}
            </button>
          </div>
        </div>
      )}

      {/* 4. NO VIDEO ATTACHED YET */}
      {!media && (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
          {posterUrl && (
            <SafeImage
              src={posterUrl}
              alt={title}
              className="absolute inset-0 w-full h-full object-cover opacity-25"
            />
          )}
          <div className="relative z-10 max-w-md space-y-2">
            <Video className="w-10 h-10 text-[#D4A017] mx-auto" />
            <h2 className="text-base font-bold">{title}</h2>
            <p className="text-xs text-white/80">
              {emptyHint ||
                'Video lecture has not been uploaded yet. Admin can upload MP4/MOV video directly from Admin Panel.'}
            </p>
          </div>
        </div>
      )}
      {/* 5. PLAYER-LEVEL AUTO-BLACKOUT SHIELD (Active even in native Fullscreen portal) */}
      {securityBlackout && (
        <div className="absolute inset-0 z-50 bg-[#070508] text-white flex flex-col items-center justify-center p-6 text-center select-none">
          <ShieldAlert className="w-9 h-9 text-[#D4A017] mb-2" />
          <p className="text-sm font-bold tracking-wide">Playback Paused · Video Protected</p>
          <p className="text-[11px] text-white/65 mt-1 max-w-xs">
            Screen recording, screenshots, and tab switching are restricted on IFDA lectures.
          </p>
        </div>
      )}
    </div>
  );

  if (isExpanded && typeof document !== 'undefined') {
    return (
      <>
        <div className="w-full aspect-video max-h-[460px] bg-black" />
        {createPortal(playerNode, document.body)}
      </>
    );
  }

  return playerNode;
};
