import { useEffect, useMemo, useState } from "react";
import "./App.css";
import SONGS from "./data/lyrics";
import type { Song } from "./data/lyrics";
import SearchBar from "./components/SearchBar";
import SongList from "./components/SongList";
import SongView from "./components/SongView";
import AddSongForm from "./components/AddSongForm";
import LibraryFile from "./components/LibraryFile";
import { useLibrary } from "./useLibrary";

function App() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const {
    library,
    addSong,
    saveLyrics,
    deleteSong,
    restoreSongs,
    ...libraryFile
  } = useLibrary();
  const { customSongs, savedLyrics, hiddenSongs = [] } = library;

  const onAddSong = (song: Song, lyrics: string) => {
    addSong(song, lyrics);
    setSelectedId(song.id);
  };

  const builtInSongs = SONGS.filter((s) => !hiddenSongs.includes(s.id));
  const removedCount = SONGS.length - builtInSongs.length;
  const allSongs = [...builtInSongs, ...customSongs];

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedQuery) return allSongs;
    return allSongs.filter((s) =>
      `${s.title} ${s.artist}`.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery, allSongs]);

  useEffect(() => {
    if (!selectedId && filtered.length > 0) setSelectedId(filtered[0].id);
    // keep selectedId if it still exists in filtered
    if (selectedId && !filtered.find((f) => f.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? null);
    }
  }, [filtered]);

  const selectedSong = allSongs.find((s) => s.id === selectedId) || null;

  return (
    <div id="root">
      <header>
        <h1>Rock Lyrics — 80s & 90s Catalog</h1>
        <p className="sub">
          Search by title or artist, or use voice.
        </p>
      </header>

      <LibraryFile {...libraryFile} />

      <SearchBar query={query} setQuery={setQuery} />

      <div className="layout">
        <aside className="left">
          <AddSongForm onAdd={onAddSong} />
          <SongList
            songs={filtered}
            selectedId={selectedId}
            onSelect={(id) => setSelectedId(id)}
            savedLyrics={savedLyrics}
            onDelete={deleteSong}
          />
          {removedCount > 0 && (
            <button className="restore-button" onClick={restoreSongs}>
              Restore {removedCount} removed{" "}
              {removedCount === 1 ? "song" : "songs"}
            </button>
          )}
        </aside>
        <main className="right">
          {selectedSong ? (
            <SongView
              key={selectedSong.id}
              song={selectedSong}
              storedLyrics={savedLyrics[selectedSong.id] || null}
              onSave={saveLyrics}
            />
          ) : (
            <div className="empty">No song selected</div>
          )}
        </main>
      </div>

      <footer>
        <small>
          Lyrics are stored locally on the device. Paste copyrighted lyrics
          yourself.
        </small>
      </footer>
    </div>
  );
}

export default App;
