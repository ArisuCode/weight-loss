import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ListMusic,
  Music2,
  Pause,
  Play,
  Repeat1,
  Shuffle,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMusic } from '../store/MusicContext';
import type { MusicMode } from '../services/soundEngine';
import { triggerHaptic } from '../services/native';

interface MiniMusicBarProps {
  variant?: 'lobby' | 'player';
  className?: string;
}

const MODE_ORDER: MusicMode[] = ['shuffle5', 'loop', 'off'];

export function MiniMusicBar({ variant = 'lobby', className = '' }: MiniMusicBarProps) {
  const {
    tracks,
    mode,
    volume,
    currentTrack,
    isPlaying,
    bagProgress,
    openLibrary,
    setMode,
    setVolume,
    togglePlay,
    nextTrack,
  } = useMusic();

  const [expanded, setExpanded] = useState(false);

  const cycleMode = () => {
    triggerHaptic('light');
    const idx = MODE_ORDER.indexOf(mode);
    const next = MODE_ORDER[(idx + 1) % MODE_ORDER.length];
    setMode(next);
  };

  const modeBadge =
    mode === 'shuffle5'
      ? {
          label: bagProgress ? `5-Aléa ${bagProgress.current}/${bagProgress.total}` : '5-Aléa',
          Icon: Shuffle,
          cls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
        }
      : mode === 'loop'
        ? {
            label: 'Boucle',
            Icon: Repeat1,
            cls: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300',
          }
        : {
            label: 'Off',
            Icon: VolumeX,
            cls: 'border-amber-400/35 bg-amber-500/12 text-amber-300',
          };

  const ModeIcon = modeBadge.Icon;
  const hasTracks = tracks.length > 0;
  const titleText = !hasTracks
    ? 'Aucun MP3 importé'
    : mode === 'off'
      ? 'Musique coupée'
      : currentTrack?.title ?? `${tracks.length} titre${tracks.length > 1 ? 's' : ''} prêts`;

  return (
    <div
      className={`rounded-2xl border border-[#243247] bg-[#0F1724]/92 backdrop-blur-md transition-all ${
        variant === 'player' ? 'px-2.5 py-1.5' : 'px-3 py-2'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        {/* Left: Play/Pause or Import CTA + Track info */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {hasTracks ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void togglePlay();
              }}
              aria-label={isPlaying ? 'Pause musique' : 'Lire musique'}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform active:scale-90 ${
                isPlaying && mode !== 'off'
                  ? 'btn-emerald-glow'
                  : 'border border-[#26344A] bg-[#090D14] text-emerald-300'
              }`}
            >
              {isPlaying && mode !== 'off' ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                openLibrary();
              }}
              aria-label="Ouvrir la bibliothèque musicale"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/12 text-emerald-300 active:scale-90"
            >
              <Music2 className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              if (!hasTracks) openLibrary();
              else setExpanded((e) => !e);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-bold text-slate-100">{titleText}</span>
              {isPlaying && mode !== 'off' && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {!hasTracks ? 'Touche pour importer tes MP3' : `Volume ${Math.round(volume * 100)}%`}
            </div>
          </button>
        </div>

        {/* Right: Next + Quick mode pill + Expand/Library */}
        <div className="flex shrink-0 items-center gap-1">
          {hasTracks && mode !== 'off' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void nextTrack(false);
              }}
              aria-label="Titre suivant"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#243247] bg-[#090D14] text-slate-200 active:scale-90"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={cycleMode}
            aria-label={`Changer le mode musique (actuel : ${modeBadge.label})`}
            className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2 text-[10px] font-extrabold transition-colors active:scale-95 ${modeBadge.cls}`}
          >
            <ModeIcon className="h-3 w-3" />
            <span>{modeBadge.label}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              openLibrary();
            }}
            aria-label="Bibliothèque musicale"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#243247] bg-[#090D14] text-slate-300 hover:text-emerald-300 active:scale-90"
          >
            <ListMusic className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-label={expanded ? 'Replier contrôles volume' : 'Déplier contrôles volume'}
            className="flex h-8 w-7 items-center justify-center rounded-xl text-slate-400 hover:text-slate-200"
          >
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable quick controls: 3 mode buttons + independent music volume */}
      {expanded && (
        <div className="mt-2.5 space-y-2.5 border-t border-[#1F2A3C] pt-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'shuffle5', label: '5-Aléatoire' },
              { id: 'loop', label: 'Boucle' },
              { id: 'off', label: 'Coupé (Off)' },
            ] as { id: MusicMode; label: string }[]).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setMode(m.id);
                }}
                className={`rounded-lg border py-1.5 text-[11px] font-bold transition-colors ${
                  mode === m.id
                    ? m.id === 'off'
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : m.id === 'loop'
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-[#1F2A3C] bg-[#090D14] text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <Volume2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              aria-label="Volume musique"
              className="flex-1 accent-emerald-400"
            />
            <span className="tabular-nums w-8 text-right text-[11px] font-bold text-slate-300">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
