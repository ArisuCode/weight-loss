import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  FolderPlus,
  Loader2,
  Music2,
  Pause,
  Play,
  Repeat1,
  Shuffle,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMusic } from '../store/MusicContext';
import type { MusicMode } from '../services/soundEngine';
import { formatBytes, formatTrackDuration } from '../services/musicDb';
import { triggerHaptic } from '../services/native';

export function MusicLibraryModal() {
  const {
    tracks,
    importing,
    error,
    mode,
    volume,
    switchOnExerciseChange,
    loopTrackId,
    currentTrack,
    isPlaying,
    bagProgress,
    libraryOpen,
    closeLibrary,
    importFiles,
    removeTrack,
    clearLibrary,
    setMode,
    setVolume,
    setSwitchOnExerciseChange,
    selectLoopTrack,
    playTrack,
    togglePlay,
  } = useMusic();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!libraryOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [libraryOpen]);

  if (!libraryOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const count = await importFiles(files);
    e.target.value = '';
    if (count > 0) {
      triggerHaptic('success');
      setImportNotice(`${count} morceau${count > 1 ? 'x' : ''} importé${count > 1 ? 's' : ''} en local.`);
      window.setTimeout(() => setImportNotice(null), 3500);
    }
  };

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 4500);
      return;
    }
    triggerHaptic('heavy');
    await clearLibrary();
    setConfirmClear(false);
  };

  const modes: { id: MusicMode; label: string; desc: string; Icon: typeof Shuffle }[] = [
    { id: 'shuffle5', label: '5-Aléatoire', desc: 'Lot 5 sans doublon', Icon: Shuffle },
    { id: 'loop', label: 'Boucle', desc: '1 titre infini', Icon: Repeat1 },
    { id: 'off', label: 'Coupé', desc: 'Bips & voix seuls', Icon: VolumeX },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Bibliothèque musicale locale"
      onClick={closeLibrary}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="card-oled flex max-h-[90dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#1F2A3C] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
              <Music2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                SoundEngine · 100 % Hors-ligne
              </span>
              <h2 className="truncate text-base font-extrabold text-white">
                Musique locale ({tracks.length})
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeLibrary}
            aria-label="Fermer la bibliothèque musicale"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#243247] bg-[#0A0F15] text-slate-300 active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain touch-pan-y p-4 pb-[max(28px,env(safe-area-inset-bottom))]"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {/* Mode selector */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Mode de lecture
            </span>
            <div className="grid grid-cols-3 gap-2">
              {modes.map(({ id, label, desc, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setMode(id);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-center transition-all active:scale-95 ${
                      active
                        ? id === 'off'
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                          : id === 'loop'
                            ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                            : 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                        : 'border-[#243247] bg-[#0A0F15] text-slate-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-extrabold leading-tight">{label}</span>
                    <span className="text-[9px] opacity-80 leading-tight">{desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Independent Music Volume + Crossfade on exercise change */}
          <div className="space-y-3 rounded-2xl border border-[#1F2A3C] bg-[#0A0F15]/90 p-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                  Volume musique (indépendant)
                </span>
                <span className="tabular-nums font-bold text-emerald-300">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                aria-label="Volume de la musique locale"
                className="w-full accent-emerald-400"
              />
              <p className="text-[10px] text-slate-500">
                Baisse auto à ~25 % (Audio Ducking) pendant les bips 3-2-1 et la voix du coach.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setSwitchOnExerciseChange(!switchOnExerciseChange);
              }}
              className="flex w-full items-center justify-between gap-3 border-t border-[#1F2A3C] pt-3 text-left"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200">
                  Changer de titre à chaque exercice
                </div>
                <div className="text-[10px] text-slate-400">
                  Crossfade fluide 800 ms en mode 5-Aléatoire
                </div>
              </div>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  switchOnExerciseChange ? 'bg-emerald-500' : 'bg-[#1F2A3C]'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    switchOnExerciseChange ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Import Files Trigger (Direct click for Capacitor Android WebView compatibility) */}
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.wav"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                triggerHaptic('medium');
                fileInputRef.current?.click();
              }}
              className="btn-emerald-glow flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-xs font-extrabold disabled:opacity-60 active:scale-[0.98]"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importation en cours…
                </>
              ) : (
                <>
                  <FolderPlus className="h-4 w-4" />
                  Importer des MP3 / M4A / WAV du téléphone
                </>
              )}
            </button>

            {importNotice && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-3 py-2 text-center text-xs font-semibold text-emerald-200">
                {importNotice}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-center text-xs font-medium text-rose-200">
                {error}
              </div>
            )}
          </div>

          {/* Track List or Empty State */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Titres stockés dans IndexedDB
                {bagProgress ? ` · Lot ${bagProgress.current}/${bagProgress.total}` : ''}
              </span>
              {tracks.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  className={`text-[11px] font-bold ${
                    confirmClear ? 'text-rose-300' : 'text-slate-400 hover:text-rose-400'
                  }`}
                >
                  {confirmClear ? 'Confirmer tout vider ?' : 'Vider'}
                </button>
              )}
            </div>

            {tracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#26344A] bg-[#090D14]/70 px-4 py-8 text-center">
                <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#131A26] text-slate-500">
                  <Music2 className="h-6 w-6" />
                </div>
                <p className="text-sm font-extrabold text-slate-200">Aucun MP3 importé</p>
                <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-slate-400">
                  Ajoute tes propres morceaux depuis ton téléphone. Tout reste stocké localement dans IndexedDB, 100 % hors-ligne.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {tracks.map((track) => {
                  const isCurrent = currentTrack?.id === track.id;
                  const isLoopTarget = mode === 'loop' && loopTrackId === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center gap-2.5 rounded-2xl border p-2.5 transition-colors ${
                        isCurrent
                          ? 'border-emerald-400/50 bg-emerald-500/12'
                          : isLoopTarget
                            ? 'border-cyan-400/45 bg-cyan-500/10'
                            : 'border-[#1F2A3C] bg-[#0B111C]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          if (isCurrent) {
                            void togglePlay();
                          } else if (mode === 'loop') {
                            void selectLoopTrack(track.id);
                          } else {
                            void playTrack(track.id);
                          }
                        }}
                        aria-label={isCurrent && isPlaying ? `Mettre en pause ${track.title}` : `Lire ${track.title}`}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isCurrent && isPlaying
                            ? 'btn-emerald-glow'
                            : 'border border-[#243247] bg-[#131A26] text-emerald-300'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-100">{track.title}</div>
                        <div className="tabular-nums text-[10px] text-slate-400">
                          {formatTrackDuration(track.durationSec)} · {formatBytes(track.sizeBytes)}
                          {isLoopTarget ? ' · En boucle ∞' : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          void selectLoopTrack(track.id);
                        }}
                        title="Mettre ce titre en boucle infinie"
                        aria-label={`Boucler ${track.title}`}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          isLoopTarget
                            ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                            : 'border-[#243247] bg-[#131A26] text-slate-400 hover:text-cyan-300'
                        }`}
                      >
                        <Repeat1 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          void removeTrack(track.id);
                        }}
                        aria-label={`Supprimer ${track.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#243247] bg-[#131A26] text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
