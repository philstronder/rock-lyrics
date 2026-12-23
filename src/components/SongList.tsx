import React, { useState } from "react";
import type { Song } from "../data/lyrics";

type Props = {
  songs: Song[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
  savedLyrics: Record<string, string>;
  onDelete?: (id: string) => void;
};

export default function SongList({
  songs,
  selectedId,
  onSelect,
  savedLyrics,
  onDelete,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  React.useEffect(() => {
    // when selection changes externally, auto-expand the selected song
    if (selectedId) setExpandedId(selectedId);
  }, [selectedId]);

  function handleClick(id: string) {
    onSelect(id);
    setExpandedId((cur) => (cur === id ? null : id));
  }

  function isCustomSong(id: string): boolean {
    return id.startsWith("custom-");
  }

  return (
    <div className="song-list">
      {songs.map((s) => {
        const isExpanded = expandedId === s.id;
        const isCustom = isCustomSong(s.id);
        const hasLyrics = Boolean(savedLyrics[s.id]);
        return (
          <div
            key={s.id}
            className={`song-item ${selectedId === s.id ? "selected" : ""} ${
              isExpanded ? "expanded" : ""
            } ${isCustom ? "custom" : ""} ${hasLyrics ? "" : "no-saved-lyrics"}`}
            title={hasLyrics ? undefined : "No lyrics saved yet"}
          >
            <div className="song-button-wrapper">
              <button className="song-button" onClick={() => handleClick(s.id)}>
                <div className="song-title">{s.title}</div>
                <div className="song-meta">
                  {s.artist} • {s.year} • {s.genre}
                </div>
              </button>
              {onDelete && (
                <button
                  className="delete-button"
                  onClick={() => {
                    if (
                      confirm(
                        isCustom
                          ? `Delete "${s.title}" by ${s.artist}? This cannot be undone.`
                          : `Remove "${s.title}" by ${s.artist} from the list? You can restore it later.`
                      )
                    ) {
                      onDelete(s.id);
                    }
                  }}
                  title="Delete this song"
                  aria-label={`Delete ${s.title}`}
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

