import { useEffect, useState } from 'react';
import { langTag } from './i18n';

export const SOUND_KEY = 'the-kids-quietly-sound';

export type SoundMode = 'on' | 'soft' | 'off';

// C major pentatonic scale across two warm octaves (every note sounds pleasant together)
export const PENTATONIC_NOTES = [
  { id: 'C4', label: 'Do', freq: 261.63, color: '#e07a5f' },
  { id: 'D4', label: 'Re', freq: 293.66, color: '#f2a65a' },
  { id: 'E4', label: 'Mi', freq: 329.63, color: '#eab308' },
  { id: 'G4', label: 'Sol', freq: 392.0, color: '#3d9970' },
  { id: 'A4', label: 'La', freq: 440.0, color: '#5b8def' },
  { id: 'C5', label: 'Do', freq: 523.25, color: '#9b72cf' },
] as const;

let audioCtx: AudioContext | null = null;
let quiet = false;

function stopSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

/** While quiet (the "All done for now" screen), nothing new plays or speaks. */
export function setQuiet(next: boolean): void {
  quiet = next;
  if (next) stopSpeech();
}

export function getSoundMode(): SoundMode {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === 'off' || raw === 'soft' || raw === 'on') return raw;
    return 'on';
  } catch {
    return 'on';
  }
}

export function setSoundMode(mode: SoundMode): void {
  if (mode === 'off') stopSpeech();
  try {
    localStorage.setItem(SOUND_KEY, mode);
  } catch {
    // ignore
  }
}

function getGainScale(): number {
  const mode = getSoundMode();
  if (mode === 'off') return 0;
  return mode === 'soft' ? 0.45 : 1;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Warm marimba-like tone (sine fundamental + soft harmonic overtone). */
export function playMarimba(freq: number, duration = 0.28, delay = 0, gainVal = 0.14): void {
  const scale = getGainScale();
  if (scale <= 0 || quiet) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const hGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, now);

  const peak = Math.max(0.001, gainVal * scale);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  hGain.gain.setValueAtTime(0.0001, now);
  hGain.gain.linearRampToValueAtTime(peak * 0.22, now + 0.008);
  hGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.5);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.02);
  harmonic.stop(now + duration + 0.02);
}

export const kidSfx = {
  tap() {
    playMarimba(392.0, 0.12, 0, 0.1);
  },
  step(index: number) {
    const note = PENTATONIC_NOTES[Math.abs(index) % PENTATONIC_NOTES.length];
    playMarimba(note.freq, 0.26, 0, 0.14);
  },
  /** Gentle wooden wobble—never harsh or scary. */
  gentleNudge() {
    playMarimba(220, 0.14, 0, 0.08);
    playMarimba(196, 0.16, 0.07, 0.07);
  },
  /** Warm ascending pentatonic chime for completing a round. */
  celebrate() {
    playMarimba(261.63, 0.22, 0, 0.12);
    playMarimba(329.63, 0.22, 0.09, 0.13);
    playMarimba(392.0, 0.25, 0.18, 0.14);
    playMarimba(523.25, 0.42, 0.27, 0.15);
  },
  /** Soft lullaby cadence for session wind-down. */
  windDown() {
    playMarimba(392.0, 0.35, 0, 0.1);
    playMarimba(329.63, 0.35, 0.22, 0.09);
    playMarimba(261.63, 0.55, 0.44, 0.09);
  },
};

/** For games that teach a language, whatever language the app is in. */
export const ENGLISH = 'en-US';
export const MANDARIN = 'zh-CN';

/** What to read aloud: one text, or several parts that may be in different languages. */
export type Speech = string | readonly { text: string; lang?: string }[];

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService'>;

/**
 * The best Mandarin voice, or none. Voices kept on the device come first, since the app is used offline,
 * and mainland ones before Taiwan's. Cantonese (zh-HK, yue) also starts with "zh" but is another language.
 */
export function pickMandarinVoice<V extends Voice>(voices: readonly V[]): V | undefined {
  const rank = (v: V) => {
    const lang = v.lang.toLowerCase().replace(/_/g, '-');
    if (!/^(zh|cmn)\b/.test(lang) || /\b(hk|mo|yue)\b/.test(lang)) return 0;
    return (v.localService ? 2 : 0) + (/\btw\b|hant/.test(lang) ? 1 : 2);
  };
  return voices.filter((v) => rank(v) > 0).sort((a, b) => rank(b) - rank(a))[0];
}

function isVoiceMissing(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return true;
  const voices = window.speechSynthesis.getVoices();
  // An empty list only means the browser has not said yet (some never do, but can still speak).
  return voices.length > 0 && !pickMandarinVoice(voices);
}

/** Whether this device is known to have no Mandarin voice. Browsers often list voices a moment late. */
export function useMandarinVoiceMissing(): boolean {
  const [missing, setMissing] = useState(isVoiceMissing);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const check = () => setMissing(isVoiceMissing());
    check();
    window.speechSynthesis.addEventListener?.('voiceschanged', check);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', check);
  }, []);
  return missing;
}

let speakOnFirstTap: (() => void) | null = null;

function dropFirstTap(): void {
  if (speakOnFirstTap) window.removeEventListener('pointerup', speakOnFirstTap, true);
  speakOnFirstTap = null;
}

/**
 * Optional calm Web Speech narration for pre-readers.
 * Browsers may block speech until the page is touched, so a prompt that could not
 * start when a game opened is spoken on the first tap instead.
 */
export function speakCalm(speech: Speech, enabled: boolean, lang: string = langTag()): void {
  if (!speech || !enabled || quiet || getSoundMode() === 'off') return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    dropFirstTap();
    window.speechSynthesis.cancel();
    const parts = typeof speech === 'string' ? [{ text: speech, lang }] : speech.map((s) => ({ lang, ...s }));
    const utters = parts.flatMap((part) => {
      const utter = new SpeechSynthesisUtterance(part.text);
      utter.lang = part.lang;
      if (part.lang === MANDARIN) {
        // Another language's voice would garble it or say nothing.
        if (isVoiceMissing()) return [];
        utter.voice = pickMandarinVoice(window.speechSynthesis.getVoices()) ?? null;
      }
      // Slower in Mandarin, so the tones are easy to hear.
      utter.rate = part.lang === MANDARIN ? 0.75 : 0.92;
      utter.pitch = 1.05;
      utter.volume = getSoundMode() === 'soft' ? 0.5 : 0.9;
      return [utter];
    });
    if (utters.length === 0) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      speakOnFirstTap = () => speakCalm(speech, enabled, lang);
      window.addEventListener('pointerup', speakOnFirstTap, true);
      utters[0].onstart = dropFirstTap;
    }
    for (const utter of utters) window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors on unsupported browsers
  }
}
