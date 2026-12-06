import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward, Loader2, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { DEVELOPER_CREDITS } from '../../data/developerConfig';
import { useGameStore } from '../../store/useGameStore';

const INTRO_VIDEO_SRC = '/videos/game-intro.mp4';

/**
 * Full-screen cinematic MP4 intro player for ZOMBIE SURVIVAL CHALLENGE.
 * - Preserves aspect ratio cleanly on desktop, tablet, and mobile (portrait & landscape)
 * - Handles browser autoplay restrictions (auto-falls back to muted playback with manual Sound On toggle)
 * - Smooth fade-in and fade-out into Main Menu on end or Skip
 * - Guarantees fallback exit to Main Menu if video fails or stalls
 */
export const OpeningIntro: React.FC = () => {
  const finishIntro = useGameStore((s) => s.finishIntro);
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const exitToMenu = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setFadingOut(true);
    try {
      videoRef.current?.pause();
    } catch {
      // Ignore
    }
    window.setTimeout(() => {
      finishIntro();
    }, 520);
  }, [finishIntro]);

  useEffect(() => {
    soundEngine.stopAmbience();
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    const startPlayback = async () => {
      try {
        video.currentTime = 0;
        video.muted = false;
        setIsMuted(false);
        await video.play();
      } catch {
        if (cancelled) return;
        // Fallback for strict browser autoplay policies: start muted and allow manual unmute
        try {
          video.muted = true;
          setIsMuted(true);
          await video.play();
        } catch {
          if (!cancelled) {
            setBuffering(false);
          }
        }
      }
    };

    startPlayback();

    // Non-blocking startup watchdog: never trap user indefinitely if CDN/network stalls
    const watchdog = window.setTimeout(() => {
      if (!completedRef.current && video.readyState < 2 && video.paused) {
        setErrorMsg('Intro video timed out — entering Main Menu...');
        window.setTimeout(exitToMenu, 1100);
      }
    }, 10000);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        soundEngine.play('uiClick');
        exitToMenu();
      } else if (e.code === 'KeyM') {
        if (videoRef.current) {
          const next = !videoRef.current.muted;
          videoRef.current.muted = next;
          setIsMuted(next);
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
      window.removeEventListener('keydown', onKey);
    };
  }, [exitToMenu]);

  const toggleSound = async () => {
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !v.muted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
    if (v.paused) {
      try {
        await v.play();
      } catch {
        // Ignore
      }
    }
  };

  return (
    <div
      className={`fixed inset-0 z-40 bg-black flex items-center justify-center overflow-hidden select-none touch-play-surface transition-opacity duration-500 ${
        fadingOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Fullscreen Aspect-Ratio Preserving Intro Video */}
      <video
        ref={videoRef}
        src={INTRO_VIDEO_SRC}
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        onCanPlay={() => setBuffering(false)}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => {
          setBuffering(false);
          setIsPlaying(true);
        }}
        onEnded={exitToMenu}
        onError={() => {
          setBuffering(false);
          setErrorMsg('Unable to load intro video — continuing to Main Menu...');
          window.setTimeout(exitToMenu, 1200);
        }}
        className={`w-full h-full object-contain bg-black transition-opacity duration-700 ${
          isPlaying ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Buffering / Loading Fallback Backdrop */}
      {buffering && !errorMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950/90 pointer-events-none px-6 text-center">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
          <div className="font-display text-xl sm:text-2xl font-bold uppercase tracking-widest text-white">
            {DEVELOPER_CREDITS.gameTitle}
          </div>
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-zinc-400">
            Loading Cinematic Intro...
          </div>
        </div>
      )}

      {/* Video Error Graceful Fallback Message */}
      {errorMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/95 px-6 text-center space-y-2">
          <div className="font-display text-2xl font-bold uppercase text-red-400">
            {DEVELOPER_CREDITS.gameTitle}
          </div>
          <p className="text-xs sm:text-sm text-zinc-300">{errorMsg}</p>
        </div>
      )}

      {/* Top/Bottom Safe-Area Controls (Always Accessible on Desktop & Mobile) */}
      <div
        className="fixed inset-x-0 top-0 p-4 sm:p-6 flex items-center justify-between gap-3 pointer-events-none"
        style={{
          paddingTop: 'max(1rem, env(safe-area-inset-top))',
          paddingLeft: 'max(1rem, env(safe-area-inset-left))',
          paddingRight: 'max(1rem, env(safe-area-inset-right))',
        }}
      >
        {/* Sound On/Off Button */}
        <button
          onClick={toggleSound}
          className={`pointer-events-auto flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border backdrop-blur-md text-xs font-bold uppercase tracking-wider shadow-lg transition active:scale-95 ${
            isMuted
              ? 'bg-red-950/85 hover:bg-red-900 border-red-500/80 text-white animate-pulse'
              : 'bg-zinc-900/80 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
          }`}
          aria-label={isMuted ? 'Enable sound' : 'Mute sound'}
        >
          {isMuted ? (
            <>
              <VolumeX className="w-4 h-4 text-red-400" />
              <span>Sound Off • Tap to Unmute</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <span>Sound On</span>
            </>
          )}
        </button>

        {/* Skip Intro Button */}
        <button
          onClick={() => {
            soundEngine.play('uiClick');
            exitToMenu();
          }}
          className="pointer-events-auto flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-700 backdrop-blur-md text-xs font-bold uppercase tracking-wider text-zinc-100 shadow-lg active:scale-95 transition"
        >
          <span>Skip Intro</span>
          <FastForward className="w-4 h-4 text-red-400" />
        </button>
      </div>
    </div>
  );
};
