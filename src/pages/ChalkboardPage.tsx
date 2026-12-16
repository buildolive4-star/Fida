import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SubPageHeader } from '../components/AppChrome';
import { useApp } from '../context/AppContext';
import { ChalkboardCategory, ChalkboardVideoItem } from '../types/app';
import { mapChalkboardCategoryToSloper } from '../utils/sloperEngine';

const CATEGORIES: ('All' | ChalkboardCategory)[] = [
  'All',
  'Kurti Drafting',
  'Blouse & Choli',
  'Sleeve & Collar',
  'Salwar & Bottom',
  'Lehenga & Gown',
  'Pattern Basics',
];

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5];

function extractYouTubeEmbedUrl(url: string): string | null {
  const trimmed = url.trim();
  const patterns = [
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{6,})/,
    /youtu\.be\/([a-zA-Z0-9_-]{6,})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{6,})/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m?.[1]) {
      return `https://www.youtube.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1`;
    }
  }
  return null;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ChalkboardPage: React.FC = () => {
  const { chalkboardVideos, navigate } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<'All' | ChalkboardCategory>('All');
  const [activeId, setActiveId] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [theaterMode, setTheaterMode] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'All') return chalkboardVideos;
    return chalkboardVideos.filter((v) => v.category === selectedCategory);
  }, [chalkboardVideos, selectedCategory]);

  const activeIndex = useMemo(() => {
    if (filteredVideos.length === 0) return -1;
    const idx = filteredVideos.findIndex((v) => v.id === activeId);
    return idx >= 0 ? idx : 0;
  }, [filteredVideos, activeId]);

  const activeVideo: ChalkboardVideoItem | null =
    activeIndex >= 0 ? filteredVideos[activeIndex] : null;

  useEffect(() => {
    if (activeVideo && activeVideo.id !== activeId) {
      setActiveId(activeVideo.id);
    }
  }, [activeVideo, activeId]);

  // Reset player metrics whenever active video changes
  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [activeVideo?.id]);

  // Auto-pause on Android background / security guard event
  useEffect(() => {
    const handleSecurityPause = () => {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    };
    window.addEventListener('ifda-security-pause', handleSecurityPause);
    return () => window.removeEventListener('ifda-security-pause', handleSecurityPause);
  }, []);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.playbackRate = playbackRate;
      void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const skipBy = (delta: number) => {
    const el = videoRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const cycleSpeed = () => {
    const idx = SPEEDS.indexOf(playbackRate);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    setPlaybackRate(next);
    if (videoRef.current) {
      videoRef.current.playbackRate = next;
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const goPrevVideo = () => {
    if (filteredVideos.length <= 1) return;
    const nextIdx = (activeIndex - 1 + filteredVideos.length) % filteredVideos.length;
    setActiveId(filteredVideos[nextIdx].id);
  };

  const goNextVideo = () => {
    if (filteredVideos.length <= 1) return;
    const nextIdx = (activeIndex + 1) % filteredVideos.length;
    setActiveId(filteredVideos[nextIdx].id);
  };

  const ytEmbed = activeVideo ? extractYouTubeEmbedUrl(activeVideo.videoUrl) : null;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="min-h-full bg-[#FAF6F8] pb-8">
      <SubPageHeader
        title="IFDA Chalkboard (9:16)"
        rightAction={
          <button
            type="button"
            onClick={() =>
              navigate('sloper', {
                garment: mapChalkboardCategoryToSloper(activeVideo?.category),
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F9E4EF] text-[#A50050] text-[11px] font-bold hover:bg-[#F3D2E4] transition"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Sloper</span>
          </button>
        }
      />

      {/* Category Filter Strip */}
      <div className="px-3 sm:px-5 pt-3 pb-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 w-max">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-[#183B2B] text-[#F5D372] shadow-sm'
                    : 'bg-white text-[#444] border border-black/10 hover:border-[#183B2B]/40'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {!activeVideo ? (
        <div className="px-4 py-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#183B2B]/10 text-[#183B2B] flex items-center justify-center mx-auto mb-3">
            <Film className="w-7 h-7" />
          </div>
          <p className="text-sm font-bold text-[#181818]">No Chalkboard videos in this category yet</p>
          <p className="text-xs text-[#666] mt-1">
            Switch to &ldquo;All&rdquo; or wait for IFDA faculty to publish new 9:16 drafting lessons.
          </p>
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className="mt-4 px-4 py-2 rounded-xl bg-[#183B2B] text-white text-xs font-bold"
          >
            Show All Chalkboard Videos
          </button>
        </div>
      ) : (
        <div className="px-3 sm:px-5 space-y-4">
          {/* VERTICAL 9:16 CHALKBOARD STAGE */}
          <div
            className={
              theaterMode
                ? 'fixed inset-0 z-50 bg-[#0B1711] flex flex-col items-center justify-center p-2 sm:p-4'
                : 'flex flex-col items-center'
            }
          >
            <div
              onTouchStart={(e) => {
                touchStartYRef.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartYRef.current === null || filteredVideos.length <= 1) return;
                const dy = (e.changedTouches[0]?.clientY ?? touchStartYRef.current) - touchStartYRef.current;
                touchStartYRef.current = null;
                if (dy < -65) goNextVideo();
                if (dy > 65) goPrevVideo();
              }}
              className={`relative w-full aspect-[9/16] rounded-[22px] overflow-hidden border-[6px] border-[#8A613B] bg-[#173A2B] shadow-[0_18px_40px_rgba(14,32,24,0.28)] select-none ${
                theaterMode ? 'max-h-[92dvh] max-w-[calc(92dvh*9/16)]' : 'max-w-[350px] sm:max-w-[380px]'
              }`}
            >
              {/* Top Floating Badge Bar */}
              <div className="absolute top-2.5 inset-x-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-[#F5D372] text-[10px] font-bold tracking-wide">
                  <Sparkles className="w-3 h-3" />
                  {activeVideo.category} · 9:16
                </span>

                <div className="flex items-center gap-1.5 pointer-events-auto">
                  {!ytEmbed && (
                    <button
                      type="button"
                      onClick={cycleSpeed}
                      aria-label="Change playback speed"
                      className="px-2 py-1 rounded-full bg-black/60 backdrop-blur-sm text-white text-[10.5px] font-bold hover:bg-black/80 transition tabular-nums"
                    >
                      {playbackRate}x
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTheaterMode((v) => !v)}
                    aria-label={theaterMode ? 'Exit fullscreen view' : 'Fullscreen 9:16 view'}
                    className="w-7 h-7 rounded-full bg-black/60 backdrop-blur-sm text-white flex items-center justify-center hover:bg-black/80 transition"
                  >
                    {theaterMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Video Surface (Native Vertical 9:16 MP4 or YouTube Shorts Embed) */}
              {ytEmbed ? (
                <iframe
                  key={activeVideo.id}
                  src={ytEmbed}
                  title={activeVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <>
                  <video
                    key={activeVideo.id}
                    ref={videoRef}
                    src={activeVideo.videoUrl}
                    poster={activeVideo.posterUrl}
                    playsInline
                    preload="metadata"
                    muted={isMuted}
                    controlsList="nodownload noplaybackrate"
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={togglePlay}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => {
                      setDuration(e.currentTarget.duration || 0);
                      e.currentTarget.playbackRate = playbackRate;
                    }}
                    className="w-full h-full object-contain bg-[#173A2B] cursor-pointer"
                  />

                  {/* Center Play Overlay When Paused */}
                  {!isPlaying && (
                    <button
                      type="button"
                      onClick={togglePlay}
                      aria-label="Play chalkboard video"
                      className="absolute inset-0 z-10 flex items-center justify-center bg-black/25 transition"
                    >
                      <span className="w-16 h-16 rounded-full bg-[#A50050]/95 text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30 active:scale-95 transition">
                        <Play className="w-7 h-7 fill-white ml-1" />
                      </span>
                    </button>
                  )}

                  {/* Bottom Interactive Chalkboard Controls */}
                  <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-3 pt-6 pb-2.5 space-y-2">
                    {/* Scrubber Progress Bar */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-white/90 tabular-nums shrink-0">
                        {formatSeconds(currentTime)}
                      </span>
                      <input
                        type="range"
                        aria-label="Seek video"
                        min={0}
                        max={duration || 100}
                        step={0.1}
                        value={currentTime}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setCurrentTime(val);
                          if (videoRef.current) videoRef.current.currentTime = val;
                        }}
                        style={{
                          background: `linear-gradient(to right, #F5D372 ${progressPct}%, rgba(255,255,255,0.28) ${progressPct}%)`,
                        }}
                        className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer accent-[#F5D372]"
                      />
                      <span className="text-[10px] font-mono text-white/80 tabular-nums shrink-0">
                        {duration > 0 ? formatSeconds(duration) : activeVideo.duration}
                      </span>
                    </div>

                    {/* Playback Controls Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={togglePlay}
                          aria-label={isPlaying ? 'Pause' : 'Play'}
                          className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                        >
                          {isPlaying ? (
                            <Pause className="w-4 h-4 fill-white" />
                          ) : (
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => skipBy(-10)}
                          aria-label="Rewind 10 seconds"
                          className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => skipBy(10)}
                          aria-label="Forward 10 seconds"
                          className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? 'Unmute' : 'Mute'}
                          className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                        >
                          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Reel Prev / Next Navigation when multiple Chalkboard videos exist */}
            {filteredVideos.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={goPrevVideo}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-black/10 text-xs font-semibold text-[#181818] hover:border-[#A50050] active:scale-95 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev Video
                </button>
                <span className="text-[11px] font-bold text-[#666] tabular-nums">
                  {activeIndex + 1} / {filteredVideos.length}
                </span>
                <button
                  type="button"
                  onClick={goNextVideo}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-black/10 text-xs font-semibold text-[#181818] hover:border-[#A50050] active:scale-95 transition"
                >
                  Next Video
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* ACTIVE CHALKBOARD LESSON INFO & STEP BREAKDOWN */}
          <div className="max-w-xl mx-auto bg-white rounded-2xl border border-[#183B2B]/15 p-4 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#183B2B]">
                  {activeVideo.category} · {activeVideo.instructor}
                </p>
                <h2 className="text-[15px] sm:text-base font-bold text-[#181818] leading-snug mt-0.5">
                  {activeVideo.title}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F9E4EF] text-[#A50050] text-[10.5px] font-bold shrink-0 tabular-nums">
                <Clock className="w-3 h-3" />
                {activeVideo.duration}
              </span>
            </div>

            {activeVideo.description && (
              <p className="text-xs text-[#555] leading-relaxed">{activeVideo.description}</p>
            )}

            {activeVideo.stepsSummary && activeVideo.stepsSummary.length > 0 && (
              <div className="rounded-xl bg-[#183B2B] text-white p-3.5 space-y-2 border-2 border-[#8A613B]/70">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F5D372]">
                  Chalkboard Drafting Steps
                </p>
                <ul className="space-y-1.5">
                  {activeVideo.stepsSummary.map((step, i) => (
                    <li key={i} className="text-[11.5px] text-white/95 leading-snug flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5D372] mt-1.5 shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                navigate('sloper', {
                  garment: mapChalkboardCategoryToSloper(activeVideo.category),
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition"
            >
              <Scissors className="w-4 h-4" />
              Practice This {activeVideo.category.replace(' Drafting', '')} Pattern in Sloper Studio
            </button>
          </div>

          {/* VERTICAL 9:16 CHALKBOARD VIDEO PLAYLIST GRID */}
          {filteredVideos.length > 1 && (
            <div className="max-w-xl mx-auto space-y-2.5 pt-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#555] px-0.5">
                All Chalkboard Tutorials ({filteredVideos.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredVideos.map((vid) => {
                  const selected = vid.id === activeVideo.id;
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => {
                        setActiveId(vid.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`text-left rounded-2xl overflow-hidden bg-[#173A2B] border-2 transition active:scale-[0.98] ${
                        selected
                          ? 'border-[#A50050] ring-2 ring-[#A50050]/25'
                          : 'border-[#8A613B]/60 hover:border-[#A50050]/60'
                      }`}
                    >
                      <div className="relative aspect-[9/16] w-full bg-[#133124] flex flex-col justify-between p-2.5 overflow-hidden">
                        {vid.posterUrl && (
                          <img
                            src={vid.posterUrl}
                            alt={vid.title}
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover opacity-75"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35" />

                        <div className="relative z-10 flex items-center justify-between gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-black/55 text-[#F5D372] text-[9px] font-bold">
                            9:16
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-black/55 text-white text-[9px] font-mono">
                            {vid.duration}
                          </span>
                        </div>

                        <div className="relative z-10 my-auto flex justify-center">
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center ${
                              selected ? 'bg-[#A50050] text-white' : 'bg-white/20 text-white backdrop-blur-xs'
                            }`}
                          >
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </span>
                        </div>

                        <div className="relative z-10">
                          <p className="text-[9.5px] font-bold text-[#F5D372] uppercase tracking-wide truncate">
                            {vid.category}
                          </p>
                          <p className="text-[11px] font-bold text-white leading-tight line-clamp-2 mt-0.5">
                            {vid.title}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
