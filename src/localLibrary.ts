import type { Song } from "./data/lyrics";

export type LibraryData = {
  version: 1;
  customSongs: Song[];
  savedLyrics: Record<string, string>;
  /** Built-in songs removed from the list. Missing in older files. */
  hiddenSongs?: string[];
};

// The File System Access API pieces that TypeScript's DOM lib doesn't include.
type PermissionMode = { mode: "read" | "readwrite" };
export type LibraryFileHandle = FileSystemFileHandle & {
  queryPermission(options: PermissionMode): Promise<PermissionState>;
  requestPermission(options: PermissionMode): Promise<PermissionState>;
};

type PickerOptions = {
  suggestedName?: string;
  types: Array<{ description: string; accept: Record<string, string[]> }>;
};

interface FilePickerWindow {
  showSaveFilePicker?: (options: PickerOptions) => Promise<LibraryFileHandle>;
  showOpenFilePicker?: (options: PickerOptions) => Promise<LibraryFileHandle[]>;
}

const FILE_NAME = "rock-lyrics-library.json";
const FILE_TYPES = [
  {
    description: "Rock Lyrics library",
    accept: { "application/json": [".json"] },
  },
];

const HANDLE_DB = "rock-lyrics-library";
const HANDLE_STORE = "handles";
const HANDLE_KEY = "data-file";

const picker = window as unknown as FilePickerWindow;

/** False in Safari and Firefox, which can only download and import a copy. */
export const canLinkFile = Boolean(
  picker.showSaveFilePicker && picker.showOpenFilePicker
);

// --- Remembering the chosen file between visits ---

function openHandleDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(HANDLE_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(HANDLE_STORE)) {
        db.createObjectStore(HANDLE_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getStoredHandle(): Promise<LibraryFileHandle | null> {
  try {
    const db = await openHandleDatabase();
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(HANDLE_STORE, "readonly");
      const request = transaction.objectStore(HANDLE_STORE).get(HANDLE_KEY);
      request.onsuccess = () =>
        resolve((request.result as LibraryFileHandle) || null);
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function storeHandle(handle: LibraryFileHandle): Promise<void> {
  const db = await openHandleDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(HANDLE_STORE, "readwrite");
    transaction.objectStore(HANDLE_STORE).put(handle, HANDLE_KEY);
    transaction.oncomplete = () => {
      db.close();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error);
  });
}

// --- Picking a file (each of these must be called from a click) ---

/** Asks where to create a new library file. Null if the user cancels. */
export async function pickNewFile(): Promise<LibraryFileHandle | null> {
  return ignoreCancel(async () =>
    picker.showSaveFilePicker!({ suggestedName: FILE_NAME, types: FILE_TYPES })
  );
}

/** Asks for an existing library file. Null if the user cancels. */
export async function pickExistingFile(): Promise<LibraryFileHandle | null> {
  return ignoreCancel(async () => {
    const [handle] = await picker.showOpenFilePicker!({ types: FILE_TYPES });
    return handle;
  });
}

async function ignoreCancel<T>(pick: () => Promise<T>): Promise<T | null> {
  try {
    return await pick();
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return null;
    throw e;
  }
}

/** Browsers only show the permission prompt when `ask` follows a click. */
export async function hasFileAccess(
  handle: LibraryFileHandle,
  ask: boolean
): Promise<boolean> {
  const options: PermissionMode = { mode: "readwrite" };
  if ((await handle.queryPermission(options)) === "granted") return true;
  return ask && (await handle.requestPermission(options)) === "granted";
}

// --- Reading and writing ---

/** Throws on anything that isn't a library, so it never gets overwritten. */
export function parseLibrary(text: string): LibraryData {
  if (!text.trim()) return { version: 1, customSongs: [], savedLyrics: {} };

  let data: Partial<LibraryData> | null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON.");
  }
  const valid =
    data?.version === 1 &&
    Array.isArray(data.customSongs) &&
    data.customSongs.every(
      (s) =>
        typeof s?.id === "string" &&
        typeof s.title === "string" &&
        typeof s.artist === "string"
    ) &&
    typeof data.savedLyrics === "object" &&
    data.savedLyrics !== null &&
    Object.values(data.savedLyrics).every((l) => typeof l === "string") &&
    (data.hiddenSongs === undefined ||
      (Array.isArray(data.hiddenSongs) &&
        data.hiddenSongs.every((id) => typeof id === "string")));
  if (!valid) throw new Error("The file is not a Rock Lyrics library.");
  return data as LibraryData;
}

export async function readLibrary(
  handle: LibraryFileHandle
): Promise<LibraryData> {
  return parseLibrary(await (await handle.getFile()).text());
}

// Writes run one at a time so an older save can't land after a newer one.
let lastWrite: Promise<void> = Promise.resolve();

export function writeLibrary(
  handle: LibraryFileHandle,
  data: LibraryData
): Promise<void> {
  const write = lastWrite.then(async () => {
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(data, null, 2));
    await writable.close();
  });
  lastWrite = write.catch(() => {});
  return write;
}

/** Combines two libraries; `winner` is kept where both have the same song. */
export function mergeLibraries(
  base: LibraryData,
  winner: LibraryData
): LibraryData {
  const songs = new Map(base.customSongs.map((s) => [s.id, s]));
  winner.customSongs.forEach((s) => songs.set(s.id, s));
  return {
    version: 1,
    customSongs: [...songs.values()],
    savedLyrics: { ...base.savedLyrics, ...winner.savedLyrics },
    hiddenSongs: [
      ...new Set([...(base.hiddenSongs ?? []), ...(winner.hiddenSongs ?? [])]),
    ],
  };
}

export function removeSong(data: LibraryData, id: string): LibraryData {
  const savedLyrics = { ...data.savedLyrics };
  delete savedLyrics[id];
  return {
    ...data,
    customSongs: data.customSongs.filter((s) => s.id !== id),
    savedLyrics,
  };
}

export function downloadLibrary(data: LibraryData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
