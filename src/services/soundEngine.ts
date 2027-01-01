// Persistent dual-deck HTMLAudio SoundEngine for NizamFit.
// Features:
// - 5-track Fisher-Yates Shuffle Bag (zero duplicates per bag, no immediate repeat across bags)
// - Manual infinite single-track Loop mode & Off/Mute mode
// - Smooth 800ms crossfade between tracks on exercise change
// - Smooth Audio Ducking (~25% volume) during countdown beeps & French voice announcements
// - Lock-screen Media Session API integration for Android/mobile running

import { getTrackBlob, type StoredTrackMeta } from './musicDb';

export type MusicMode = 'shuffle5' | 'loop' | 'off';

export interface MusicPrefs {
  mode: MusicMode;
  volume: number; // 0..1
  switchOnExerciseChange: boolean;
  loopTrackId: string | null;
}

export interface SoundEngineSnapshot {
  mode: MusicMode;
  volume: number;
  switchOnExerciseChange: boolean;
  loopTrackId: string | null;
  currentTrackId: string | null;
  isPlaying: boolean;
  bagIndex: number; // 0-based index in current bag
  bagSize: number;
  isDucked: boolean;
}

const PREFS_STORAGE_KEY = 'nizamfit_music_prefs_v1';

const DEFAULT_PREFS: MusicPrefs = {
  mode: 'shuffle5',
  volume: 0.72,
  switchOnExerciseChange: false,
  loopTrackId: null,
};

function loadMusicPrefs(): MusicPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<MusicPrefs>;
    const mode: MusicMode =
      parsed.mode === 'shuffle5' || parsed.mode === 'loop' || parsed.mode === 'off'
        ? parsed.mode
        : DEFAULT_PREFS.mode;
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(1, parsed.volume))
        : DEFAULT_PREFS.volume;
    return {
      mode,
      volume,
      switchOnExerciseChange: Boolean(parsed.switchOnExerciseChange),
      loopTrackId: typeof parsed.loopTrackId === 'string' ? parsed.loopTrackId : null,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function saveMusicPrefs(prefs: MusicPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Fisher-Yates in-place shuffle returning a new shuffled copy.
 */
function fisherYates<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface AudioDeck {
  el: HTMLAudioElement;
  objectUrl: string | null;
  trackId: string | null;
  gain: number; // 0..1 relative crossfade multiplier
}

type Listener = (snapshot: SoundEngineSnapshot) => void;

class SoundEngine {
  private prefs: MusicPrefs = loadMusicPrefs();
  private library: StoredTrackMeta[] = [];
  private listeners = new Set<Listener>();

  // Dual decks for smooth 800ms crossfades
  private decks: [AudioDeck, AudioDeck] | null = null;
  private activeDeckIdx: 0 | 1 = 0;

  // 5-track Shuffle Bag state
  private shuffleBag: string[] = [];
  private bagPointer = -1;
  private lastPlayedId: string | null = null;
  private playHistory: string[] = [];

  private currentTrackId: string | null = null;
  private isPlaying = false;

  // Ducking & crossfade animation state
  private duckMultiplier = 1;
  private duckTarget = 1;
  private duckRestoreTimer: number | null = null;
  private rampRaf: number | null = null;
  private crossfadeRaf: number | null = null;

  private ensureDecks(): [AudioDeck, AudioDeck] | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.decks) {
      const makeDeck = (idx: 0 | 1): AudioDeck => {
        const el = new Audio();
        el.preload = 'auto';
        el.addEventListener('ended', () => {
          if (this.activeDeckIdx !== idx) return;
          this.handleTrackEnded();
        });
        el.addEventListener('play', () => {
          if (this.activeDeckIdx !== idx) return;
          this.isPlaying = true;
          this.updateMediaSessionState();
          this.emit();
        });
        el.addEventListener('pause', () => {
          if (this.activeDeckIdx !== idx) return;
          if (!el.ended) {
            this.isPlaying = false;
            this.updateMediaSessionState();
            this.emit();
          }
        });
        return { el, objectUrl: null, trackId: null, gain: idx === 0 ? 1 : 0 };
      };
      this.decks = [makeDeck(0), makeDeck(1)];
      this.setupMediaSessionHandlers();
    }
    return this.decks;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): SoundEngineSnapshot {
    return {
      mode: this.prefs.mode,
      volume: this.prefs.volume,
      switchOnExerciseChange: this.prefs.switchOnExerciseChange,
      loopTrackId: this.prefs.loopTrackId,
      currentTrackId: this.currentTrackId,
      isPlaying: this.isPlaying,
      bagIndex: Math.max(0, this.bagPointer),
      bagSize: this.shuffleBag.length,
      isDucked: this.duckTarget < 0.9,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  setLibrary(tracks: StoredTrackMeta[]): void {
    this.library = tracks;
    const validIds = new Set(tracks.map((t) => t.id));

    // Clean stale bag entries
    this.shuffleBag = this.shuffleBag.filter((id) => validIds.has(id));
    if (this.bagPointer >= this.shuffleBag.length) {
      this.bagPointer = this.shuffleBag.length - 1;
    }

    // Keep loopTrackId valid
    if (this.prefs.loopTrackId && !validIds.has(this.prefs.loopTrackId)) {
      this.prefs.loopTrackId = tracks[0]?.id ?? null;
      saveMusicPrefs(this.prefs);
    } else if (!this.prefs.loopTrackId && tracks.length > 0) {
      this.prefs.loopTrackId = tracks[0].id;
      saveMusicPrefs(this.prefs);
    }

    // If current playing track was deleted, stop or advance
    if (this.currentTrackId && !validIds.has(this.currentTrackId)) {
      this.stopAll();
      this.currentTrackId = null;
    }

    this.emit();
  }

  private generateNextShuffleBag(): string[] {
    if (this.library.length === 0) return [];
    const allIds = this.library.map((t) => t.id);
    const bagSize = Math.min(5, allIds.length);

    let candidates = fisherYates(allIds);
    // Avoid immediately repeating the very last track played when library has > 1 tracks
    if (this.lastPlayedId && candidates.length > 1 && candidates[0] === this.lastPlayedId) {
      const swapIdx = candidates.findIndex((id) => id !== this.lastPlayedId);
      if (swapIdx > 0) {
        [candidates[0], candidates[swapIdx]] = [candidates[swapIdx], candidates[0]];
      }
    }

    // Strictly distinct slice of up to 5 tracks
    const bag = candidates.slice(0, bagSize);
    this.shuffleBag = bag;
    this.bagPointer = 0;
    return bag;
  }

  private applyEffectiveVolumes(): void {
    if (!this.decks) return;
    const master = this.prefs.mode === 'off' ? 0 : this.prefs.volume * this.duckMultiplier;
    for (const deck of this.decks) {
      deck.el.volume = Math.max(0, Math.min(1, master * deck.gain));
    }
  }

  private stopDeck(deck: AudioDeck): void {
    deck.el.pause();
    deck.el.loop = false;
    deck.el.src = '';
    if (deck.objectUrl) {
      URL.revokeObjectURL(deck.objectUrl);
      deck.objectUrl = null;
    }
    deck.trackId = null;
    deck.gain = 0;
  }

  stopAll(): void {
    if (this.crossfadeRaf !== null) {
      cancelAnimationFrame(this.crossfadeRaf);
      this.crossfadeRaf = null;
    }
    if (this.decks) {
      this.stopDeck(this.decks[0]);
      this.stopDeck(this.decks[1]);
    }
    this.isPlaying = false;
    this.updateMediaSessionState();
    this.emit();
  }

  async playTrackById(trackId: string, crossfadeMs = 0): Promise<void> {
    if (this.prefs.mode === 'off') return;
    const decks = this.ensureDecks();
    if (!decks) return;

    const blob = await getTrackBlob(trackId);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const shouldCrossfade = crossfadeMs > 0 && this.isPlaying && this.currentTrackId !== null;

    if (this.crossfadeRaf !== null) {
      cancelAnimationFrame(this.crossfadeRaf);
      this.crossfadeRaf = null;
    }

    if (shouldCrossfade) {
      const oldIdx = this.activeDeckIdx;
      const newIdx: 0 | 1 = oldIdx === 0 ? 1 : 0;
      const oldDeck = decks[oldIdx];
      const newDeck = decks[newIdx];

      this.stopDeck(newDeck);
      newDeck.objectUrl = url;
      newDeck.trackId = trackId;
      newDeck.el.src = url;
      newDeck.el.loop = this.prefs.mode === 'loop';
      newDeck.gain = 0;

      this.activeDeckIdx = newIdx;
      this.currentTrackId = trackId;
      this.lastPlayedId = trackId;
      this.pushHistory(trackId);
      this.applyEffectiveVolumes();

      try {
        await newDeck.el.play();
        this.isPlaying = true;
      } catch {
        this.isPlaying = false;
      }

      const startTime = performance.now();
      const startOldGain = oldDeck.gain || 1;
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / crossfadeMs);
        // Smooth equal-power-like curve
        newDeck.gain = Math.sin((t * Math.PI) / 2);
        oldDeck.gain = startOldGain * Math.cos((t * Math.PI) / 2);
        this.applyEffectiveVolumes();
        if (t < 1) {
          this.crossfadeRaf = requestAnimationFrame(step);
        } else {
          this.crossfadeRaf = null;
          this.stopDeck(oldDeck);
          newDeck.gain = 1;
          this.applyEffectiveVolumes();
        }
      };
      this.crossfadeRaf = requestAnimationFrame(step);
    } else {
      const activeDeck = decks[this.activeDeckIdx];
      const otherDeck = decks[this.activeDeckIdx === 0 ? 1 : 0];
      this.stopDeck(otherDeck);
      this.stopDeck(activeDeck);

      activeDeck.objectUrl = url;
      activeDeck.trackId = trackId;
      activeDeck.el.src = url;
      activeDeck.el.loop = this.prefs.mode === 'loop';
      activeDeck.gain = 1;

      this.currentTrackId = trackId;
      this.lastPlayedId = trackId;
      this.pushHistory(trackId);
      this.applyEffectiveVolumes();

      try {
        await activeDeck.el.play();
        this.isPlaying = true;
      } catch {
        this.isPlaying = false;
      }
    }

    this.updateMediaSessionMetadata();
    this.updateMediaSessionState();
    this.emit();
  }

  private pushHistory(trackId: string): void {
    if (this.playHistory[this.playHistory.length - 1] !== trackId) {
      this.playHistory.push(trackId);
      if (this.playHistory.length > 30) this.playHistory.shift();
    }
  }

  private handleTrackEnded(): void {
    if (this.prefs.mode === 'off') return;
    if (this.prefs.mode === 'loop') {
      const decks = this.ensureDecks();
      if (decks) {
        const active = decks[this.activeDeckIdx];
        active.el.currentTime = 0;
        active.el.play().catch(() => undefined);
      }
      return;
    }
    // shuffle5: advance seamlessly to next track in the 5-track bag
    void this.nextTrack(false);
  }

  async togglePlay(): Promise<void> {
    if (this.library.length === 0) return;

    if (this.prefs.mode === 'off') {
      // Switching from Off via Play resumes shuffle5
      this.prefs.mode = 'shuffle5';
      saveMusicPrefs(this.prefs);
    }

    const decks = this.ensureDecks();
    if (!decks) return;
    const active = decks[this.activeDeckIdx];

    if (this.isPlaying && active.trackId) {
      active.el.pause();
      this.isPlaying = false;
      this.updateMediaSessionState();
      this.emit();
      return;
    }

    if (active.trackId && active.el.src) {
      active.el.loop = this.prefs.mode === 'loop';
      this.applyEffectiveVolumes();
      try {
        await active.el.play();
        this.isPlaying = true;
      } catch {
        this.isPlaying = false;
      }
      this.updateMediaSessionState();
      this.emit();
      return;
    }

    // Nothing loaded yet -> start according to mode
    if (this.prefs.mode === 'loop') {
      const targetId = this.prefs.loopTrackId ?? this.library[0].id;
      this.prefs.loopTrackId = targetId;
      saveMusicPrefs(this.prefs);
      await this.playTrackById(targetId, 0);
    } else {
      const bag = this.shuffleBag.length > 0 ? this.shuffleBag : this.generateNextShuffleBag();
      this.bagPointer = Math.max(0, Math.min(this.bagPointer, bag.length - 1));
      if (bag[this.bagPointer]) {
        await this.playTrackById(bag[this.bagPointer], 0);
      }
    }
  }

  async nextTrack(crossfade = false): Promise<void> {
    if (this.library.length === 0 || this.prefs.mode === 'off') return;
    const fadeMs = crossfade ? 800 : 0;

    if (this.prefs.mode === 'loop') {
      // In loop mode, "Next" restarts or steps cleanly to next library track & loops it
      const idx = this.library.findIndex((t) => t.id === (this.prefs.loopTrackId ?? this.currentTrackId));
      const next = this.library[(idx + 1) % this.library.length];
      this.prefs.loopTrackId = next.id;
      saveMusicPrefs(this.prefs);
      await this.playTrackById(next.id, fadeMs);
      return;
    }

    // Mode shuffle5: move pointer through 5-track bag, refill when exhausted
    if (this.shuffleBag.length === 0 || this.bagPointer + 1 >= this.shuffleBag.length) {
      const newBag = this.generateNextShuffleBag();
      if (newBag[0]) {
        await this.playTrackById(newBag[0], fadeMs);
      }
      return;
    }

    this.bagPointer += 1;
    await this.playTrackById(this.shuffleBag[this.bagPointer], fadeMs);
  }

  async prevTrack(): Promise<void> {
    if (this.library.length === 0 || this.prefs.mode === 'off') return;
    const decks = this.ensureDecks();
    if (decks) {
      const active = decks[this.activeDeckIdx];
      if (active.el.currentTime > 3) {
        active.el.currentTime = 0;
        return;
      }
    }

    if (this.playHistory.length >= 2) {
      this.playHistory.pop(); // remove current
      const prevId = this.playHistory.pop();
      if (prevId && this.library.some((t) => t.id === prevId)) {
        await this.playTrackById(prevId, 0);
        return;
      }
    }

    const idx = this.library.findIndex((t) => t.id === this.currentTrackId);
    const prevIdx = idx <= 0 ? this.library.length - 1 : idx - 1;
    await this.playTrackById(this.library[prevIdx].id, 0);
  }

  setMode(mode: MusicMode): void {
    this.prefs.mode = mode;
    saveMusicPrefs(this.prefs);

    if (mode === 'off') {
      this.stopAll();
      return;
    }

    if (this.decks) {
      this.decks[this.activeDeckIdx].el.loop = mode === 'loop';
    }

    if (mode === 'loop' && this.library.length > 0) {
      const target = this.prefs.loopTrackId ?? this.currentTrackId ?? this.library[0].id;
      this.prefs.loopTrackId = target;
      saveMusicPrefs(this.prefs);
      if (this.isPlaying && this.currentTrackId !== target) {
        void this.playTrackById(target, 300);
      }
    } else if (mode === 'shuffle5' && this.library.length > 0 && this.shuffleBag.length === 0) {
      this.generateNextShuffleBag();
    }

    this.applyEffectiveVolumes();
    this.updateMediaSessionMetadata();
    this.emit();
  }

  setVolume(volume: number): void {
    this.prefs.volume = Math.max(0, Math.min(1, volume));
    saveMusicPrefs(this.prefs);
    this.applyEffectiveVolumes();
    this.emit();
  }

  setSwitchOnExerciseChange(enabled: boolean): void {
    this.prefs.switchOnExerciseChange = enabled;
    saveMusicPrefs(this.prefs);
    this.emit();
  }

  async selectLoopTrack(trackId: string): Promise<void> {
    this.prefs.mode = 'loop';
    this.prefs.loopTrackId = trackId;
    saveMusicPrefs(this.prefs);
    await this.playTrackById(trackId, this.isPlaying ? 400 : 0);
  }

  /**
   * Called by WorkoutPlayer whenever moving to a new exercise.
   * Crossfades (800ms) to the next track in the 5-track shuffle bag if enabled.
   */
  onExerciseChange(): void {
    if (
      this.prefs.mode === 'shuffle5' &&
      this.prefs.switchOnExerciseChange &&
      this.isPlaying &&
      this.library.length > 1
    ) {
      void this.nextTrack(true);
    }
  }

  /**
   * Smooth Audio Ducking: lowers music volume to ~25% for durationMs during
   * 3-2-1 countdown beeps or French coach speech, then smoothly restores it.
   */
  duckMusic(durationMs = 1200): void {
    if (!this.isPlaying || this.prefs.mode === 'off') return;

    this.rampDuckTo(0.25, 110);

    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
    }
    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      this.rampDuckTo(1, 360);
    }, Math.max(250, durationMs));
  }

  releaseDuckSoon(delayMs = 120): void {
    if (this.duckRestoreTimer !== null) {
      window.clearTimeout(this.duckRestoreTimer);
    }
    this.duckRestoreTimer = window.setTimeout(() => {
      this.duckRestoreTimer = null;
      this.rampDuckTo(1, 320);
    }, delayMs);
  }

  private rampDuckTo(target: number, durationMs: number): void {
    this.duckTarget = target;
    if (this.rampRaf !== null) {
      cancelAnimationFrame(this.rampRaf);
      this.rampRaf = null;
    }
    const startVal = this.duckMultiplier;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      this.duckMultiplier = startVal + (target - startVal) * t;
      this.applyEffectiveVolumes();
      if (t < 1) {
        this.rampRaf = requestAnimationFrame(tick);
      } else {
        this.rampRaf = null;
        this.emit();
      }
    };
    this.rampRaf = requestAnimationFrame(tick);
    this.emit();
  }

  private setupMediaSessionHandlers(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (!this.isPlaying) void this.togglePlay();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (this.isPlaying) void this.togglePlay();
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        void this.nextTrack(false);
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        void this.prevTrack();
      });
    } catch {
      // Some WebViews restrict certain MediaSession actions
    }
  }

  private updateMediaSessionMetadata(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') {
      return;
    }
    const track = this.library.find((t) => t.id === this.currentTrackId);
    if (!track) return;
    const modeLabel =
      this.prefs.mode === 'loop'
        ? 'Boucle infinie'
        : this.prefs.mode === 'shuffle5'
          ? 'Aléatoire 5×5'
          : 'NizamFit';
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: 'NizamFit · Musique Locale',
        album: modeLabel,
        artwork: [
          {
            src: '/assets/exercises/icon.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
    } catch {
      // ignore
    }
  }

  private updateMediaSessionState(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState =
        this.prefs.mode === 'off' || !this.currentTrackId
          ? 'none'
          : this.isPlaying
            ? 'playing'
            : 'paused';
    } catch {
      // ignore
    }
  }
}

export const soundEngine = new SoundEngine();

/**
 * Convenience export for audio/timer services to gently duck music during cues.
 */
export function duckMusic(durationMs = 1200): void {
  soundEngine.duckMusic(durationMs);
}

export function releaseMusicDuck(delayMs = 140): void {
  soundEngine.releaseDuckSoon(delayMs);
}
