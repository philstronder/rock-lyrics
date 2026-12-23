import { useEffect, useRef, useState } from "react";

type Props = {
  query: string;
  setQuery: (q: string) => void;
};

const SpeechRecognition =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export default function SearchBar({ query, setQuery }: Props) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any | null>(null);

  useEffect(() => {
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev: any) => {
      const t = ev.results[0][0].transcript;
      setQuery(t);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    return () => {
      try {
        rec.stop();
      } catch {}
    };
  }, [setQuery]);

  const toggleListen = () => {
    if (!SpeechRecognition) {
      alert("Voice search is not supported in this browser.");
      return;
    }
    const rec = recognitionRef.current;
    if (!rec) return;
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      try {
        rec.start();
        setListening(true);
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <div className="search-bar">
      <input
        aria-label="Search songs"
        placeholder="Search by title or artist"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button className="mic" onClick={toggleListen} title="Voice search">
        {listening ? "🎤 listening..." : "🎤"}
      </button>
    </div>
  );
}
