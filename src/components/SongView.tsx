import { useState, useEffect, useRef } from "react";
import type { Song } from "../data/lyrics";
import { escapeHtml } from "../escapeHtml";

type Props = {
  song: Song;
  storedLyrics?: string | null;
  onSave: (id: string, lyrics: string) => void;
};

export default function SongView({ song, storedLyrics, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(storedLyrics || "");
  const [pasteError, setPasteError] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setValue(storedLyrics || "");
  }, [storedLyrics]);

  const applyFormatting = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
  };

  const setEditorContent = (html: string) => {
    if (editorRef.current) editorRef.current.innerHTML = html;
  };

  const pasteAndSave = async () => {
    setPasteError(null);
    try {
      const text = (await navigator.clipboard.readText())
        .replace(/\r\n/g, "\n")
        .trim();
      if (text) onSave(song.id, escapeHtml(text));
      else setPasteError("The clipboard is empty. Copy the lyrics first.");
    } catch {
      setPasteError(
        "The browser didn't allow reading the clipboard. Click edit and paste instead."
      );
    }
  };

  const cleanHtml = (html: string): string => {
    // Remove any wrapper divs that contentEditable might add
    // but preserve meaningful formatting
    let cleaned = html;
    // Remove empty paragraphs and divs except those with formatting
    cleaned = cleaned.replace(/<div><br\s*\/?><\/div>/g, '<br/>');
    return cleaned.trim();
  };

  if (!song) return <div className="song-view">Select a song to view</div>;

  return (
    <div className="song-view">
      <h2>{song.title}</h2>
      <div className="meta">
        {song.artist} • {song.year} • {song.genre}
      </div>

      {!editing ? (
        <div className="lyrics-display">
          {value ? (
            <div className="lyrics-content" dangerouslySetInnerHTML={{ __html: value }} />
          ) : (
            <div className="no-lyrics">
              No lyrics saved. Find and copy them on Letras, then come back and
              click "Paste and save".
            </div>
          )}
          <div className="actions">
            <button onClick={() => {
              setEditing(true);
              // Set content after state updates
              setTimeout(() => setEditorContent(value), 0);
            }}>
              Edit lyrics
            </button>
            {!value && (
              <>
              <a
                className="find-lyrics"
                href={`https://www.letras.mus.br/?q=${encodeURIComponent(
                  `${song.artist} ${song.title}`
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                Find lyrics ↗
              </a>
              <button onClick={pasteAndSave}>Paste and save</button>
              </>
            )}
          </div>
          {pasteError && !value && (
            <div className="library-error" role="alert">
              {pasteError}
            </div>
          )}
        </div>
      ) : (
        <div className="lyrics-edit">
          <div className="formatting-toolbar">
            <button 
              title="Bold (Cmd+B)" 
              onClick={() => applyFormatting("bold")}
              className="format-btn"
            >
              <strong>B</strong>
            </button>
            <button 
              title="Italic (Cmd+I)" 
              onClick={() => applyFormatting("italic")}
              className="format-btn"
            >
              <em>I</em>
            </button>
            <button 
              title="Underline (Cmd+U)" 
              onClick={() => applyFormatting("underline")}
              className="format-btn"
            >
              <u>U</u>
            </button>
            <div className="toolbar-divider"></div>
            <button 
              title="Clear formatting" 
              onClick={() => applyFormatting("removeFormat")}
              className="format-btn"
            >
              ✕
            </button>
            <div className="toolbar-divider"></div>
            <select 
              onChange={(e) => {
                if (e.target.value) {
                  applyFormatting("formatBlock", `<${e.target.value}>`);
                  e.target.value = "";
                }
              }}
              defaultValue=""
              className="format-select"
            >
              <option value="" disabled>Heading</option>
              <option value="h1">Heading 1</option>
              <option value="h2">Heading 2</option>
              <option value="h3">Heading 3</option>
            </select>
          </div>
          <div 
            ref={editorRef}
            className="lyrics-editor"
            contentEditable
            suppressContentEditableWarning
            onInput={() => setValue(editorRef.current?.innerHTML || "")}
            data-placeholder="Paste lyrics here (stored locally on this device)"
          />
          <div className="editor-hint">
            💡 Use formatting buttons or keyboard shortcuts (Cmd+B, Cmd+I, Cmd+U)
          </div>
          <div className="actions">
            <button
              onClick={() => {
                const cleaned = cleanHtml(value);
                onSave(song.id, cleaned);
                setEditing(false);
              }}
            >
              Save
            </button>
            <button
              onClick={() => {
                setValue(storedLyrics || "");
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
