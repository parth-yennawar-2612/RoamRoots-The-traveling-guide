import { useEffect, useRef, useState } from 'react';
import { Sparkles, ArrowRight, Volume2 } from 'lucide-react';
import roamrootLogo from '../assets/roamroot-logo.jpg';
import { playProceedSound, playStartupSound } from '../utils/soundEffects';

export default function RoyalIntroSplash({ onFinish = () => {} }) {
  const [exiting, setExiting] = useState(false);
  const [soundPlayed, setSoundPlayed] = useState(false);
  const finishTimerRef = useRef(null);
  const soundPlayedRef = useRef(false);

  useEffect(() => {
    let active = true;

    const triggerStartupAudio = async () => {
      const played = await playStartupSound();
      if (active && played) {
        soundPlayedRef.current = true;
        setSoundPlayed(true);
      }
      return played;
    };

    void triggerStartupAudio();

    // If browser autoplay blocked AudioContext before first gesture, play the
    // starting animation chime on the user's first tap/key press on the intro.
    const handleFirstGesture = (e) => {
      if (soundPlayedRef.current) return;
      if (e.target instanceof Element && e.target.closest('[data-proceed-btn="true"]')) {
        return;
      }
      void triggerStartupAudio();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    return () => {
      active = false;
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
      }
    };
  }, []);

  const handleReplayStartupSound = async () => {
    const played = await playStartupSound();
    if (played) {
      soundPlayedRef.current = true;
      setSoundPlayed(true);
    }
  };

  const handleProceed = () => {
    if (exiting) return;
    void playProceedSound();
    setExiting(true);
    finishTimerRef.current = setTimeout(() => {
      onFinish();
    }, 600);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="RoamRoot Royal Welcome Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
      style={{
        backgroundColor: 'var(--bg)',
        backgroundImage: 'var(--sky-gradient)',
      }}
    >
      {/* Royal rotating outer halo rings */}
      <div
        aria-hidden="true"
        className="uw-royal-ring pointer-events-none absolute h-80 w-80 rounded-full border border-dashed sm:h-[420px] sm:w-[420px]"
        style={{ borderColor: 'color-mix(in srgb, var(--primary) 38%, transparent)' }}
      />
      <div
        aria-hidden="true"
        className="uw-royal-ring-reverse pointer-events-none absolute h-64 w-64 rounded-full border sm:h-84 sm:w-84"
        style={{ borderColor: 'color-mix(in srgb, var(--secondary) 28%, transparent)' }}
      />
      <div
        aria-hidden="true"
        className="uw-royal-glow pointer-events-none absolute h-72 w-72 rounded-full blur-3xl"
        style={{ background: 'color-mix(in srgb, var(--primary) 28%, transparent)' }}
      />

      {/* Royal Crest & Logo Reveal */}
      <div className="relative z-10 flex flex-col items-center">
        <div
          className="uw-royal-crest flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 bg-white p-1 shadow-2xl sm:h-36 sm:w-36"
          style={{
            borderColor: 'var(--primary)',
            boxShadow:
              '0 24px 60px -12px rgba(234, 179, 8, 0.55), 0 0 0 8px color-mix(in srgb, var(--primary) 16%, transparent)',
          }}
        >
          <img
            src={roamrootLogo}
            alt="RoamRoot Official Logo"
            className="h-full w-full rounded-2xl object-cover scale-115"
          />
        </div>

        {/* Royal Wordmark */}
        <div className="uw-royal-title mt-7">
          <div
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-[0.22em] uppercase"
            style={{
              borderColor: 'color-mix(in srgb, var(--primary) 45%, transparent)',
              backgroundColor: 'color-mix(in srgb, var(--surface) 80%, transparent)',
              color: 'var(--primary)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome Aboard</span>
          </div>

          <h1
            className="font-display mt-3 text-4xl font-extrabold tracking-[0.14em] sm:text-6xl"
            style={{ color: 'var(--text)' }}
          >
            ROAM<span style={{ color: 'var(--primary)' }}>ROOT</span>
          </h1>
        </div>

        {/* Sweeping Golden Horizon Rule */}
        <div
          className="uw-royal-rule my-4 h-0.5 w-48 rounded-full sm:w-72"
          style={{
            background:
              'linear-gradient(90deg, transparent, var(--primary), var(--secondary), transparent)',
          }}
        />

        <p
          className="uw-royal-subtitle text-xs font-bold tracking-[0.26em] uppercase sm:text-sm"
          style={{ color: 'var(--muted)' }}
        >
          Travel Guide &amp; Trip Planner
        </p>

        <div className="uw-royal-subtitle mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            data-proceed-btn="true"
            data-sound-custom="true"
            onClick={handleProceed}
            disabled={exiting}
            aria-label="Proceed to RoamRoot"
            className="uw-btn-3d inline-flex cursor-pointer items-center gap-2.5 rounded-full px-8 py-3 text-sm font-extrabold tracking-wide uppercase"
          >
            <span>Proceed</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-sound-custom="true"
            onClick={handleReplayStartupSound}
            className="uw-btn-3d-soft inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-[11px] font-bold"
          >
            <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
            <span>{soundPlayed ? 'Replay Welcome Sound' : 'Play Welcome Sound'}</span>
          </button>

          <span className="text-[11px] font-medium" style={{ color: 'var(--muted)' }}>
            Tap Proceed to enter the website
          </span>
        </div>
      </div>
    </div>
  );
}
