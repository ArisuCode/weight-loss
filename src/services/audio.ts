// Native Web Audio API synthesizer + optional French speechSynthesis coach.
// Zero external MP3 files required — works 100% offline.
import { duckMusic, releaseMusicDuck } from './soundEngine';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay blocks until next user gesture
    });
  }
  return audioCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  frequency: number,
  durationSec: number,
  volume = 0.16,
  type: OscillatorType = 'sine',
  delaySec = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

/**
 * Clean 3-2-1 countdown beep. Pass final=true for higher pitch "GO / End".
 */
export function playCountdownBeep(final = false): void {
  duckMusic(final ? 950 : 750);
  if (final) {
    playTone(880, 0.22, 0.2, 'triangle', 0);
  } else {
    playTone(520, 0.12, 0.14, 'sine', 0);
  }
}

/**
 * Distinct energetic "GO!" double-tone cue when the get-ready countdown finishes.
 */
export function playGoBeep(): void {
  duckMusic(1050);
  playTone(880, 0.13, 0.2, 'triangle', 0); // A5
  playTone(1174.66, 0.25, 0.22, 'triangle', 0.1); // D6
}

/**
 * Pleasant emerald chime when rest ends or a set finishes.
 */
export function playRestEndChime(): void {
  duckMusic(1100);
  playTone(587.33, 0.18, 0.16, 'sine', 0); // D5
  playTone(880, 0.28, 0.18, 'sine', 0.12); // A5
}

/**
 * Soft metronome tick for controlled tempo (eccentric / pause / concentric).
 */
export function playTempoTick(phase: 'down' | 'hold' | 'up'): void {
  if (phase === 'up') {
    playTone(740, 0.11, 0.13, 'triangle', 0);
  } else if (phase === 'hold') {
    playTone(480, 0.07, 0.09, 'sine', 0);
  } else {
    playTone(360, 0.08, 0.1, 'sine', 0);
  }
}

/**
 * Triumphant chord when completing a workout or daily prayer check-in.
 */
export function playSuccessChime(): void {
  duckMusic(1300);
  playTone(523.25, 0.2, 0.15, 'sine', 0); // C5
  playTone(659.25, 0.22, 0.15, 'sine', 0.1); // E5
  playTone(783.99, 0.34, 0.16, 'sine', 0.2); // G5
}

/**
 * French coach voice using browser/webview speechSynthesis API.
 */
export function speakFr(text: string, rate = 1.04): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    // Estimate utterance duration as safety fallback for ducking restore
    const estimatedMs = Math.max(1400, Math.min(6000, text.length * 75));
    duckMusic(estimatedMs);
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'fr-FR';
    utter.rate = rate;
    utter.pitch = 1.0;
    utter.volume = 0.92;
    utter.onend = () => releaseMusicDuck(140);
    utter.onerror = () => releaseMusicDuck(140);
    const voices = synth.getVoices();
    const frVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
    if (frVoice) utter.voice = frVoice;
    synth.speak(utter);
  } catch {
    // Silent fallback if TTS unavailable
  }
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}
