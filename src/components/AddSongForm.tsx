import React, { useState } from "react";
import type { Song } from "../data/lyrics";
import { escapeHtml } from "../escapeHtml";

type Props = {
  onAdd: (song: Song, lyrics: string) => void;
};

export default function AddSongForm({ onAdd }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [genre, setGenre] = useState("Rock");
  const [lyrics, setLyrics] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !artist.trim()) {
      alert("Please enter both title and artist");
      return;
    }

    const newSong: Song = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      year: parseInt(year) || new Date().getFullYear(),
      genre: genre.trim() || "Rock",
      preview: lyrics.trim().split("\n")[0] || undefined,
    };

    onAdd(newSong, escapeHtml(lyrics.trim()));

    // Reset form
    setTitle("");
    setArtist("");
    setYear(new Date().getFullYear().toString());
    setGenre("Rock");
    setLyrics("");
    setShowForm(false);
  };

  return (
    <div className="add-song-form">
      {!showForm ? (
        <button
          className="add-song-button"
          onClick={() => setShowForm(true)}
          title="Add a new song to your collection"
        >
          + Add Song
        </button>
      ) : (
        <div className="form-container">
          <form onSubmit={handleSubmit}>
            <h3>Add New Song</h3>

            <div className="form-group">
              <label htmlFor="title">Song Title *</label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., My Favorite Song"
              />
            </div>

            <div className="form-group">
              <label htmlFor="artist">Artist *</label>
              <input
                id="artist"
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="e.g., The Band"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="year">Year</label>
                <input
                  id="year"
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  min="1900"
                  max={new Date().getFullYear()}
                />
              </div>

              <div className="form-group">
                <label htmlFor="genre">Genre</label>
                <input
                  id="genre"
                  type="text"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="e.g., Rock"
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="lyrics">Lyrics (optional)</label>
              <textarea
                id="lyrics"
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Paste song lyrics here (stored locally)"
                rows={6}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary">
                Add Song
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  setTitle("");
                  setArtist("");
                  setYear(new Date().getFullYear().toString());
                  setGenre("Rock");
                  setLyrics("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
