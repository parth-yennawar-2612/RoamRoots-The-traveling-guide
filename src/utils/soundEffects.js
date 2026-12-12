/**
 * Soothing Web Audio API sound synthesizer for RoamRoot.
 * Produces warm, low-volume chimes for the startup animation and soft
 * marimba/water-drop ticks for every interactive click, toggle, and check.
 */

let audioCtx = null;
let soundEnabled = true;
let lastTickMs = 0;
let lastSliderTickMs = 0;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

export function setSoundEffectsEnabled(enabled) {
  soundEnabled = Boolean(enabled);
}

export function isSoundEffectsEnabled() {
  return soundEnabled;
}

export function isAudioUnlocked() {
  const ctx = getAudioContext();
  return Boolean(ctx && ctx.state === 'running');
}

export async function unlockAudioContext() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

function playWarmTone(
  ctx,
  {
    freq = 528,
    startTime = ctx.currentTime,
    duration = 0.25,
    peakGain = 0.05,
    type = 'sine',
    filterFreq = 1800,
    attack = 0.008,
    harmonicGain = 0.14,
  } = {},
) {
  try {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    // Subtle soft octave-up shimmer for warmth
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);
    filter.Q.setValueAtTime(0.7, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    harmGain.gain.setValueAtTime(harmonicGain, startTime);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + duration + 0.02);
    harmonic.stop(startTime + duration + 0.02);
  } catch {
    // Ignore Web Audio scheduling errors
  }
}

/**
 * Gentle, royal ascending chime for the starting welcome animation.
 * Returns true if audio played immediately, false if browser autoplay kept context suspended.
 */
export async function playStartupSound() {
  if (!soundEnabled) return true;
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  if (ctx.state !== 'running') return false;

  const now = ctx.currentTime + 0.03;
  // Warm Cmaj9 celestial arpeggio: C5, E5, G5, B5, D6
  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
  notes.forEach((freq, idx) => {
    playWarmTone(ctx, {
      freq,
      startTime: now + idx * 0.115,
      duration: idx === notes.length - 1 ? 1.15 : 0.72,
      peakGain: idx === notes.length - 1 ? 0.055 : 0.045,
      type: 'sine',
      filterFreq: 2200,
      attack: 0.018,
      harmonicGain: 0.16,
    });
  });

  // Soft warm root pad underneath
  playWarmTone(ctx, {
    freq: 261.63,
    startTime: now,
    duration: 1.4,
    peakGain: 0.032,
    type: 'triangle',
    filterFreq: 900,
    attack: 0.06,
    harmonicGain: 0.05,
  });

  return true;
}

/**
 * Reassuring 3-note chime played when tapping the Proceed button.
 */
export async function playProceedSound() {
  if (!soundEnabled) return;
  const unlocked = await unlockAudioContext();
  const ctx = getAudioContext();
  if (!ctx || !unlocked) return;

  const now = ctx.currentTime + 0.01;
  // G5 -> B5 -> D6 soft resolving chime
  const notes = [783.99, 987.77, 1174.66];
  notes.forEach((freq, idx) => {
    playWarmTone(ctx, {
      freq,
      startTime: now + idx * 0.085,
      duration: idx === notes.length - 1 ? 0.65 : 0.42,
      peakGain: 0.05,
      type: 'sine',
      filterFreq: 2100,
      attack: 0.012,
      harmonicGain: 0.12,
    });
  });
}

/**
 * Ultra-soothing soft wooden/crystal tick for clicks, toggles, tabs, and checkboxes.
 * @param {'tick' | 'check-on' | 'check-off' | 'nav' | 'slider'} variant
 */
export async function playSoothingTick(variant = 'tick') {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }
  if (ctx.state !== 'running') return;

  const now = ctx.currentTime;

  if (variant === 'check-on') {
    playWarmTone(ctx, {
      freq: 659.25, // E5
      startTime: now,
      duration: 0.09,
      peakGain: 0.04,
      type: 'sine',
      filterFreq: 1600,
      attack: 0.005,
      harmonicGain: 0.08,
    });
    playWarmTone(ctx, {
      freq: 880.0, // A5
      startTime: now + 0.045,
      duration: 0.14,
      peakGain: 0.042,
      type: 'sine',
      filterFreq: 1800,
      attack: 0.006,
      harmonicGain: 0.1,
    });
    return;
  }

  if (variant === 'check-off') {
    playWarmTone(ctx, {
      freq: 523.25, // C5
      startTime: now,
      duration: 0.085,
      peakGain: 0.036,
      type: 'sine',
      filterFreq: 1300,
      attack: 0.005,
      harmonicGain: 0.06,
    });
    return;
  }

  if (variant === 'slider') {
    playWarmTone(ctx, {
      freq: 540,
      startTime: now,
      duration: 0.045,
      peakGain: 0.022,
      type: 'sine',
      filterFreq: 1200,
      attack: 0.003,
      harmonicGain: 0.04,
    });
    return;
  }

  if (variant === 'nav') {
    playWarmTone(ctx, {
      freq: 698.46, // F5 soft chime tick
      startTime: now,
      duration: 0.095,
      peakGain: 0.038,
      type: 'sine',
      filterFreq: 1650,
      attack: 0.005,
      harmonicGain: 0.09,
    });
    return;
  }

  // Default soothing tap (warm pentatonic E5/F#5 feel)
  playWarmTone(ctx, {
    freq: 620,
    startTime: now,
    duration: 0.075,
    peakGain: 0.036,
    type: 'sine',
    filterFreq: 1500,
    attack: 0.004,
    harmonicGain: 0.07,
  });
}

/**
 * Installs global capture-phase listeners so every button, tab, link, toggle,
 * checkbox, select, and slider tick plays a soothing sound automatically.
 */
export function attachGlobalTickSounds() {
  if (typeof document === 'undefined') return () => {};

  const handleClick = (event) => {
    if (!soundEnabled) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.closest('[data-sound-custom="true"]')) return;

    const interactive = target.closest(
      'button, a, summary, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], [role="checkbox"], label',
    );
    if (!interactive) return;
    if (interactive.hasAttribute('disabled') || interactive.getAttribute('aria-disabled') === 'true') {
      return;
    }

    // If clicking a label for a checkbox/radio, let handleChange play check-on/check-off cleanly
    if (interactive.tagName === 'LABEL') {
      const inputInside = interactive.querySelector('input[type="checkbox"], input[type="radio"]');
      if (inputInside) return;
    }

    const nowMs = performance.now();
    if (nowMs - lastTickMs < 45) return;
    lastTickMs = nowMs;

    const isNav = Boolean(interactive.closest('nav, aside'));
    void playSoothingTick(isNav ? 'nav' : 'tick');
  };

  const handleChange = (event) => {
    if (!soundEnabled) return;
    const target = event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement
      ? event.target
      : null;
    if (!target || target.disabled) return;
    if (target.closest('[data-sound-custom="true"]')) return;

    const nowMs = performance.now();
    if (nowMs - lastTickMs < 45) return;
    lastTickMs = nowMs;

    if (target instanceof HTMLInputElement && target.type === 'checkbox') {
      void playSoothingTick(target.checked ? 'check-on' : 'check-off');
      return;
    }

    if (target instanceof HTMLInputElement && target.type === 'radio') {
      void playSoothingTick('check-on');
      return;
    }

    if (target instanceof HTMLSelectElement) {
      void playSoothingTick('nav');
    }
  };

  const handleInput = (event) => {
    if (!soundEnabled) return;
    const target = event.target instanceof HTMLInputElement ? event.target : null;
    if (!target || target.type !== 'range' || target.disabled) return;

    const nowMs = performance.now();
    if (nowMs - lastSliderTickMs < 95) return;
    lastSliderTickMs = nowMs;
    void playSoothingTick('slider');
  };

  document.addEventListener('click', handleClick, true);
  document.addEventListener('change', handleChange, true);
  document.addEventListener('input', handleInput, true);

  return () => {
    document.removeEventListener('click', handleClick, true);
    document.removeEventListener('change', handleChange, true);
    document.removeEventListener('input', handleInput, true);
  };
}
