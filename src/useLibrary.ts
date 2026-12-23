import { useEffect, useRef, useState } from "react";
import {
  canLinkFile,
  downloadLibrary,
  getStoredHandle,
  hasFileAccess,
  mergeLibraries,
  parseLibrary,
  pickExistingFile,
  pickNewFile,
  readLibrary,
  removeSong,
  storeHandle,
  writeLibrary,
} from "./localLibrary";
import type { LibraryData, LibraryFileHandle } from "./localLibrary";
import type { Song } from "./data/lyrics";

const LYRICS_KEY = "rl_saved_lyrics_v1";
const CUSTOM_SONGS_KEY = "rl_custom_songs_v1";
const HIDDEN_SONGS_KEY = "rl_hidden_songs_v1";
const SYNC_KEY = "rl_file_sync_v1";

/** What the linked file is missing, so reconnecting can catch it up. */
type SyncState = {
  synced: boolean;
  deletedIds: string[];
  /** Removed built-in songs were restored. */
  restored?: boolean;
};

export type FileStatus =
  | { state: "none" }
  | { state: "locked"; name: string }
  | { state: "linked"; name: string };

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

function loadSync(): SyncState {
  return load(SYNC_KEY, { synced: false, deletedIds: [] });
}

function loadLocal(): LibraryData {
  return {
    version: 1,
    customSongs: load<Song[]>(CUSTOM_SONGS_KEY, []),
    savedLyrics: load<Record<string, string>>(LYRICS_KEY, {}),
    hiddenSongs: load<string[]>(HIDDEN_SONGS_KEY, []),
  };
}

function saveLocal(data: LibraryData) {
  save(CUSTOM_SONGS_KEY, data.customSongs);
  save(LYRICS_KEY, data.savedLyrics);
  save(HIDDEN_SONGS_KEY, data.hiddenSongs ?? []);
}

function message(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

/**
 * The user's songs and lyrics. localStorage is the working copy; when a file is
 * linked, every change is also written to it, and it is read back on startup.
 */
export function useLibrary() {
  const [library, setLibrary] = useState<LibraryData>(loadLocal);
  const [status, setStatus] = useState<FileStatus>({ state: "none" });
  const [error, setError] = useState<string | null>(null);
  const handleRef = useRef<LibraryFileHandle | null>(null);
  const latestRef = useRef(library);

  const apply = (next: LibraryData) => {
    latestRef.current = next;
    setLibrary(next);
    saveLocal(next);
  };

  const writeOut = async (handle: LibraryFileHandle, data: LibraryData) => {
    await writeLibrary(handle, data);
    // A newer change may have been made while this one was being written.
    if (latestRef.current === data) {
      save(SYNC_KEY, { synced: true, deletedIds: [] });
    }
  };

  const linkTo = (handle: LibraryFileHandle) => {
    handleRef.current = handle;
    setStatus({ state: "linked", name: handle.name });
    setError(null);
  };

  /** Loads a file, adding any changes made here that never reached a file. */
  const loadFrom = async (handle: LibraryFileHandle) => {
    let next = await readLibrary(handle);
    const { synced, deletedIds, restored } = loadSync();
    if (!synced) {
      if (restored) next = { ...next, hiddenSongs: [] };
      next = mergeLibraries(next, latestRef.current);
      next = deletedIds.reduce(removeSong, next);
    }
    apply(next);
    if (!synced) await writeOut(handle, next);
    linkTo(handle);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const handle = canLinkFile ? await getStoredHandle() : null;
      if (!handle || cancelled) return;
      handleRef.current = handle;
      setStatus({ state: "locked", name: handle.name });
      try {
        const allowed = await hasFileAccess(handle, false);
        if (allowed && !cancelled) await loadFrom(handle);
      } catch (e) {
        setError(`Couldn't open ${handle.name}: ${message(e)}`);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Runs once on startup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commit = (next: LibraryData, change?: Partial<SyncState>) => {
    save(SYNC_KEY, { ...loadSync(), ...change, synced: false });
    apply(next);

    const handle = handleRef.current;
    if (!handle || status.state !== "linked") return;
    writeOut(handle, next).catch((e) => {
      setStatus({ state: "locked", name: handle.name });
      setError(`Couldn't save to ${handle.name}: ${message(e)}`);
    });
  };

  /** Runs a button's action, showing any failure instead of losing it. */
  const attempt = (action: () => Promise<void>) => async () => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(message(e));
    }
  };

  return {
    library,
    status,
    error,

    addSong(song: Song, lyrics: string) {
      const current = latestRef.current;
      const { customSongs, savedLyrics } = current;
      commit({
        ...current,
        customSongs: [...customSongs, song],
        savedLyrics: lyrics
          ? { ...savedLyrics, [song.id]: lyrics }
          : savedLyrics,
      });
    },

    saveLyrics(id: string, lyrics: string) {
      const current = latestRef.current;
      commit({
        ...current,
        savedLyrics: { ...current.savedLyrics, [id]: lyrics },
      });
    },

    deleteSong(id: string) {
      const current = latestRef.current;
      if (current.customSongs.some((s) => s.id === id)) {
        commit(removeSong(current, id), {
          deletedIds: [...loadSync().deletedIds, id],
        });
      } else {
        // Built-in songs ship with the app, so they are hidden instead. Their
        // lyrics are kept in case the song is restored.
        commit({
          ...current,
          hiddenSongs: [...(current.hiddenSongs ?? []), id],
        });
      }
    },

    restoreSongs() {
      commit({ ...latestRef.current, hiddenSongs: [] }, { restored: true });
    },

    createFile: attempt(async () => {
      const handle = await pickNewFile();
      if (!handle) return;
      await writeOut(handle, latestRef.current);
      await storeHandle(handle);
      linkTo(handle);
    }),

    openFile: attempt(async () => {
      const handle = await pickExistingFile();
      if (!handle) return;
      if (!(await hasFileAccess(handle, true))) {
        throw new Error(`Permission to edit ${handle.name} was denied.`);
      }
      await loadFrom(handle);
      await storeHandle(handle);
    }),

    reconnect: attempt(async () => {
      const handle = handleRef.current;
      if (!handle) return;
      if (!(await hasFileAccess(handle, true))) {
        throw new Error(`Permission to edit ${handle.name} was denied.`);
      }
      await loadFrom(handle);
    }),

    download: () => downloadLibrary(latestRef.current),

    importCopy: (file: File) =>
      attempt(async () => {
        const imported = parseLibrary(await file.text());
        commit(mergeLibraries(latestRef.current, imported));
      })(),
  };
}
