// IndexedDB persistence layer for local user-imported audio tracks.
// Stores raw Blob binary data strictly in IndexedDB (never localStorage, never Git).

export interface StoredTrackMeta {
  id: string;
  title: string;
  durationSec: number;
  sizeBytes: number;
  mimeType: string;
  addedAt: number;
}

interface StoredTrackRecord extends StoredTrackMeta {
  blob: Blob;
}

const DB_NAME = 'nizamfit_music_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

let dbPromise: Promise<IDBDatabase> | null = null;

function openMusicDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB non supporté sur cet appareil.'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('addedAt', 'addedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error("Impossible d'ouvrir la base audio locale."));
      };
    });
  }
  return dbPromise;
}

export function cleanTrackTitle(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const withoutLeadingNum = withoutExt.replace(/^\s*\d{1,3}[\s._-]+/, '');
  const normalized = withoutLeadingNum
    .replace(/[_]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return normalized.length > 0 ? normalized : 'Piste audio';
}

export function formatTrackDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '--:--';
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Ko';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      resolve(0);
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.preload = 'metadata';

    let settled = false;
    const finish = (dur: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.src = '';
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(dur) && dur > 0 ? Math.round(dur) : 0);
    };

    const timeoutId = window.setTimeout(() => finish(0), 4000);
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish(0);
    audio.src = url;
  });
}

export async function listTracksMeta(): Promise<StoredTrackMeta[]> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const records = (req.result as StoredTrackRecord[]) ?? [];
      const metas: StoredTrackMeta[] = records
        .map(({ id, title, durationSec, sizeBytes, mimeType, addedAt }) => ({
          id,
          title,
          durationSec,
          sizeBytes,
          mimeType,
          addedAt,
        }))
        .sort((a, b) => a.addedAt - b.addedAt);
      resolve(metas);
    };
    req.onerror = () => reject(req.error ?? new Error('Erreur de lecture IndexedDB.'));
  });
}

export async function getTrackBlob(id: string): Promise<Blob | null> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(id);
    req.onsuccess = () => {
      const record = req.result as StoredTrackRecord | undefined;
      resolve(record?.blob ?? null);
    };
    req.onerror = () => reject(req.error ?? new Error('Erreur de chargement du fichier audio.'));
  });
}

export async function addAudioFiles(files: FileList | File[]): Promise<StoredTrackMeta[]> {
  const list = Array.from(files).filter((f) => {
    const typeOk = f.type.startsWith('audio/');
    const nameOk = /\.(mp3|m4a|wav|ogg|aac|flac|webm)$/i.test(f.name);
    return typeOk || nameOk;
  });
  if (list.length === 0) return [];

  const db = await openMusicDb();
  const added: StoredTrackMeta[] = [];

  for (const file of list) {
    // Materialize ArrayBuffer -> standalone Blob so Android WebView content:// URIs never expire
    const buffer = await file.arrayBuffer();
    const mimeType = file.type || 'audio/mpeg';
    const blob = new Blob([buffer], { type: mimeType });
    const durationSec = await probeAudioDuration(blob);
    const now = Date.now();
    const record: StoredTrackRecord = {
      id: `trk-${now}-${Math.random().toString(36).slice(2, 8)}`,
      title: cleanTrackTitle(file.name),
      durationSec,
      sizeBytes: blob.size,
      mimeType,
      addedAt: now,
      blob,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Erreur d'enregistrement audio."));
    });

    added.push({
      id: record.id,
      title: record.title,
      durationSec: record.durationSec,
      sizeBytes: record.sizeBytes,
      mimeType: record.mimeType,
      addedAt: record.addedAt,
    });
  }

  return added;
}

export async function deleteTrack(id: string): Promise<void> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Impossible de supprimer la piste.'));
  });
}

export async function clearAllTracks(): Promise<void> {
  const db = await openMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Impossible de vider la bibliothèque.'));
  });
}
