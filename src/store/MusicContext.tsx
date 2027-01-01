import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  addAudioFiles,
  clearAllTracks,
  deleteTrack,
  listTracksMeta,
  type StoredTrackMeta,
} from '../services/musicDb';
import {
  soundEngine,
  type MusicMode,
  type SoundEngineSnapshot,
} from '../services/soundEngine';

interface MusicContextValue {
  tracks: StoredTrackMeta[];
  loading: boolean;
  importing: boolean;
  error: string | null;
  mode: MusicMode;
  volume: number;
  switchOnExerciseChange: boolean;
  loopTrackId: string | null;
  currentTrack: StoredTrackMeta | null;
  isPlaying: boolean;
  bagProgress: { current: number; total: number } | null;
  isDucked: boolean;
  libraryOpen: boolean;
  openLibrary: () => void;
  closeLibrary: () => void;
  importFiles: (files: FileList | File[]) => Promise<number>;
  removeTrack: (id: string) => Promise<void>;
  clearLibrary: () => Promise<void>;
  setMode: (mode: MusicMode) => void;
  setVolume: (volume: number) => void;
  setSwitchOnExerciseChange: (enabled: boolean) => void;
  selectLoopTrack: (id: string) => Promise<void>;
  playTrack: (id: string) => Promise<void>;
  togglePlay: () => Promise<void>;
  nextTrack: (crossfade?: boolean) => Promise<void>;
  prevTrack: () => Promise<void>;
  onExerciseChange: () => void;
  duckMusic: (durationMs?: number) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const [tracks, setTracks] = useState<StoredTrackMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [snap, setSnap] = useState<SoundEngineSnapshot>(() => soundEngine.getSnapshot());

  // Subscribe to SoundEngine state updates
  useEffect(() => {
    return soundEngine.subscribe(setSnap);
  }, []);

  // Load IndexedDB tracks once on startup
  useEffect(() => {
    let active = true;
    listTracksMeta()
      .then((list) => {
        if (!active) return;
        setTracks(list);
        soundEngine.setLibrary(list);
      })
      .catch(() => {
        if (active) setError('Bibliothèque locale indisponible.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshTracks = useCallback(async () => {
    const list = await listTracksMeta();
    setTracks(list);
    soundEngine.setLibrary(list);
    return list;
  }, []);

  const importFiles = useCallback(
    async (files: FileList | File[]) => {
      setImporting(true);
      setError(null);
      try {
        const added = await addAudioFiles(files);
        await refreshTracks();
        if (added.length === 0) {
          setError('Aucun fichier audio compatible (.mp3, .m4a, .wav) sélectionné.');
        }
        return added.length;
      } catch {
        setError("Erreur lors de l'import des fichiers audio.");
        return 0;
      } finally {
        setImporting(false);
      }
    },
    [refreshTracks],
  );

  const removeTrack = useCallback(
    async (id: string) => {
      try {
        await deleteTrack(id);
        await refreshTracks();
      } catch {
        setError('Impossible de supprimer ce morceau.');
      }
    },
    [refreshTracks],
  );

  const clearLibrary = useCallback(async () => {
    try {
      soundEngine.stopAll();
      await clearAllTracks();
      await refreshTracks();
    } catch {
      setError('Impossible de vider la bibliothèque.');
    }
  }, [refreshTracks]);

  const setMode = useCallback((mode: MusicMode) => {
    soundEngine.setMode(mode);
  }, []);

  const setVolume = useCallback((volume: number) => {
    soundEngine.setVolume(volume);
  }, []);

  const setSwitchOnExerciseChange = useCallback((enabled: boolean) => {
    soundEngine.setSwitchOnExerciseChange(enabled);
  }, []);

  const selectLoopTrack = useCallback(async (id: string) => {
    await soundEngine.selectLoopTrack(id);
  }, []);

  const playTrack = useCallback(async (id: string) => {
    if (soundEngine.getSnapshot().mode === 'off') {
      soundEngine.setMode('shuffle5');
    }
    await soundEngine.playTrackById(id, 0);
  }, []);

  const togglePlay = useCallback(async () => {
    await soundEngine.togglePlay();
  }, []);

  const nextTrack = useCallback(async (crossfade = false) => {
    await soundEngine.nextTrack(crossfade);
  }, []);

  const prevTrack = useCallback(async () => {
    await soundEngine.prevTrack();
  }, []);

  const onExerciseChange = useCallback(() => {
    soundEngine.onExerciseChange();
  }, []);

  const duckMusic = useCallback((durationMs = 1200) => {
    soundEngine.duckMusic(durationMs);
  }, []);

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === snap.currentTrackId) ?? null,
    [tracks, snap.currentTrackId],
  );

  const bagProgress = useMemo(() => {
    if (snap.mode !== 'shuffle5' || snap.bagSize === 0) return null;
    return { current: Math.min(snap.bagSize, snap.bagIndex + 1), total: snap.bagSize };
  }, [snap.bagIndex, snap.bagSize, snap.mode]);

  const value = useMemo<MusicContextValue>(
    () => ({
      tracks,
      loading,
      importing,
      error,
      mode: snap.mode,
      volume: snap.volume,
      switchOnExerciseChange: snap.switchOnExerciseChange,
      loopTrackId: snap.loopTrackId,
      currentTrack,
      isPlaying: snap.isPlaying,
      bagProgress,
      isDucked: snap.isDucked,
      libraryOpen,
      openLibrary: () => setLibraryOpen(true),
      closeLibrary: () => setLibraryOpen(false),
      importFiles,
      removeTrack,
      clearLibrary,
      setMode,
      setVolume,
      setSwitchOnExerciseChange,
      selectLoopTrack,
      playTrack,
      togglePlay,
      nextTrack,
      prevTrack,
      onExerciseChange,
      duckMusic,
    }),
    [
      tracks,
      loading,
      importing,
      error,
      snap.mode,
      snap.volume,
      snap.switchOnExerciseChange,
      snap.loopTrackId,
      currentTrack,
      snap.isPlaying,
      bagProgress,
      snap.isDucked,
      libraryOpen,
      importFiles,
      removeTrack,
      clearLibrary,
      setMode,
      setVolume,
      setSwitchOnExerciseChange,
      selectLoopTrack,
      playTrack,
      togglePlay,
      nextTrack,
      prevTrack,
      onExerciseChange,
      duckMusic,
    ],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider');
  return ctx;
}
