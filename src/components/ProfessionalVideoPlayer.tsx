import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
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
import { SafeImage } from './AppChrome';

interface ProfessionalVideoPlayerProps {
  title: string;
  subtitle?: string;
  videoUrl?: string;
  posterUrl?: string;
  watermarkText?: string;
  emptyHint?: string;
  onEnded?: () => void;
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

export const ProfessionalVideoPlayer: React.FC<ProfessionalVideoPlayerProps> = ({
  title,
  subtitle,
  videoUrl,
  posterUrl,
  watermarkText,
  emptyHint,
  onEnded,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<number | null>(null);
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
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [openMenu, setOpenMenu] = useState<'none' | 'speed' | 'quality'>('none');
  const [isExpanded, setIsExpanded] = useState(false);
  const [seekFeedback, setSeekFeedback] = useState<'back' | 'forward' | null>(null);
  const [hasError, setHasError] = useState(false);

  const effectiveVideoSrc = useMemo(() => {
    if (!media || media.kind !== 'direct-video') return '';
    return getCloudinaryVideoQualityUrl(media.url, quality);
  }, [media, quality]);

  const supportsQualitySwitch = Boolean(
    media?.kind === 'direct-video' && isCloudinaryVideoUrl(media.url)
  );

  // Reset state cleanly when source URL changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setBufferedEnd(0);
    setIsPlaying(false);
    setHasError(false);
    setOpenMenu('none');
    setQuality('auto');
    pendingSeekTimeRef.current = null;
  }, [videoUrl]);

  // Listen to native fullscreen changes
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isExpanded) {
        // Only sync down if browser exited native fullscreen
        setIsExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [isExpanded]);

  const scheduleHideControls = useCallback(
    (playingState: boolean) => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (!playingState) {
        setShowControls(true);
        return;
      }
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
        setOpenMenu('none');
      }, 3200);
    },
    []
  );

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
    if (!v) return;
    setOpenMenu('none');
    if (v.paused) {
      void v.play().catch(() => {});
    } else {
      v.pause();
    }
    revealControls();
  }, [revealControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      const target = Math.max(0, Math.min(v.duration || duration || 0, v.currentTime + delta));
      v.currentTime = target;
      setCurrentTime(target);
      setSeekFeedback(delta < 0 ? 'back' : 'forward');
      window.setTimeout(() => setSeekFeedback(null), 550);
      revealControls();
    },
    [duration, revealControls]
  );

  const handleScrub = (val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = val;
    setCurrentTime(val);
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
    if (nextQ === quality) {
      setOpenMenu('none');
      return;
    }
    const v = videoRef.current;
    if (v) {
      pendingSeekTimeRef.current = v.currentTime;
      shouldResumeAfterSwitchRef.current = !v.paused;
    }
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
      } catch {
        // Fallback: fixed full-viewport cinema overlay stays active via isExpanded
      }
    } else {
      setIsExpanded(false);
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
    revealControls();
  };

  // Double-tap left/right to seek 10s, single-tap to toggle controls/play
  const handleVideoSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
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
      now - lastTapRef.current.time < 300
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
    }, 220);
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

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative select-none bg-[#0B090C] overflow-hidden outline-none group ${
        isExpanded
          ? 'fixed inset-0 z-50 w-screen h-screen flex items-center justify-center'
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
            controlsList="nodownload"
            disablePictureInPicture
            onLoadStart={() => {
              setIsBuffering(true);
              setHasError(false);
            }}
            onLoadedMetadata={() => {
              const v = videoRef.current;
              if (!v) return;
              setDuration(v.duration || 0);
              v.playbackRate = playbackRate;
              v.volume = volume;
              v.muted = isMuted;
              if (pendingSeekTimeRef.current !== null) {
                v.currentTime = pendingSeekTimeRef.current;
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
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (!v) return;
              setCurrentTime(v.currentTime);
              if (v.buffered.length > 0) {
                setBufferedEnd(v.buffered.end(v.buffered.length - 1));
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              setShowControls(true);
              onEnded?.();
            }}
            onError={() => {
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

          {/* Anti-Piracy Floating Student Watermark */}
          {watermarkText && (
            <div className="pointer-events-none absolute top-11 right-3 z-20 px-2.5 py-1 rounded-md bg-black/45 border border-white/10 text-[10px] font-mono text-white/65 tracking-wide">
              {watermarkText}
            </div>
          )}

          {/* Double-Tap Seek Ripple Feedback */}
          {seekFeedback && (
            <div
              className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-20 px-4 py-2.5 rounded-full bg-black/75 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 shadow-xl ${
                seekFeedback === 'back' ? 'left-8' : 'right-8'
              }`}
            >
              {seekFeedback === 'back' ? (
                <>
                  <RotateCcw className="w-4 h-4 text-[#D4A017]" />
                  -10 sec
                </>
              ) : (
                <>
                  +10 sec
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

          {/* Error Recovery Overlay */}
          {hasError && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-5 text-center bg-black/85 text-white space-y-3">
              <AlertCircle className="w-9 h-9 text-amber-400" />
              <p className="text-sm font-bold">Unable to stream video right now</p>
              <p className="text-xs text-white/70 max-w-xs">
                Check your internet connection or try switching quality to Auto (HD).
              </p>
              <button
                type="button"
                onClick={() => {
                  setHasError(false);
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
          )}

          {/* Cinema HUD Controls Overlay */}
          <div
            className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-200 pointer-events-none ${
              showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {/* Top Bar */}
            <div className="bg-gradient-to-b from-black/80 via-black/35 to-transparent px-3.5 pt-3 pb-6 flex items-start justify-between gap-2 pointer-events-auto">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-[#A50050] text-white text-[9.5px] font-bold uppercase tracking-wider">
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
            </div>

            {/* Center Play / Seek Buttons */}
            <div className="flex items-center justify-center gap-6 sm:gap-10 pointer-events-auto">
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
            </div>

            {/* Bottom Control Dock */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3.5 pt-6 pb-2.5 space-y-2 pointer-events-auto"
            >
              {/* Timeline Scrubber */}
              <div className="relative h-5 flex items-center group/bar">
                <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden relative">
                  <div
                    className="absolute inset-y-0 left-0 bg-white/40 rounded-full"
                    style={{ width: `${bufferedPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-[#A50050] rounded-full"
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
                  aria-label="Seek video timeline"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              {/* Control Buttons Row */}
              <div className="flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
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

                  <span className="text-[11px] font-mono text-white/90 tabular-nums whitespace-nowrap">
                    {formatTime(currentTime)} <span className="text-white/45">/</span>{' '}
                    {formatTime(duration)}
                  </span>
                </div>

                {/* Right: Speed, Quality, Fullscreen */}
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
                      <div className="absolute bottom-9 right-0 bg-[#181418] border border-white/15 rounded-xl p-1.5 shadow-2xl min-w-[92px] space-y-0.5 z-40">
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
                        <div className="absolute bottom-9 right-0 bg-[#181418] border border-white/15 rounded-xl p-1.5 shadow-2xl min-w-[138px] space-y-0.5 z-40">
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
        </>
      )}

      {/* 2. YOUTUBE / VIMEO / GOOGLE DRIVE EMBED */}
      {(media?.kind === 'youtube' || media?.kind === 'embed') && media.embedUrl && (
        <div className="relative w-full h-full">
          <iframe
            key={media.embedUrl}
            src={media.embedUrl}
            title={title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
          {watermarkText && (
            <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-md bg-black/60 border border-white/15 text-[10px] font-mono text-white/75">
              {watermarkText}
            </div>
          )}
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
            <a
              href={media.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-lg transition"
            >
              <ExternalLink className="w-4 h-4" />
              {media.kind === 'zoom' ? 'Watch Zoom Recording' : 'Open Recorded Video'}
            </a>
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
    </div>
  );
};
