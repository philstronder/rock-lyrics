const STORAGE_KEY = "preview_rl_saved";
let songs = [];
let saved = {};

function el(q) {
  return document.querySelector(q);
}

async function load() {
  songs = await fetch("data/lyrics.json").then((r) => r.json());
  saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  renderList(songs);
}

function normalized(s) {
  return String(s).toLowerCase();
}

function renderList(list) {
  const container = el("#list");
  container.innerHTML = "";
  list.forEach((s) => {
    const b = document.createElement("div");
    b.className = "song";
    b.innerHTML = `<div class="title">${s.title}</div><div class="meta">${s.artist} • ${s.year} • ${s.genre}</div>`;
    b.onclick = () => selectSong(s.id);
    if (s.id === el("#list").dataset.selected) b.classList.add("selected");
    container.appendChild(b);
  });
}

function selectSong(id) {
  el("#list").dataset.selected = id;
  renderList(songs.filter((s) => true));
  const s = songs.find((x) => x.id === id);
  const view = el("#view");
  view.innerHTML = "";
  const node = document.createElement("div");
  node.className = "view";
  node.innerHTML = `<h2>${s.title}</h2><div class="meta">${s.artist} • ${s.year} • ${s.genre}</div>`;
  // Prefer saved lyrics -> embedded lyrics in JSON -> preview text
  const lyrics = saved[id] || s.lyrics || "";
  const pre = document.createElement("div");
  if (lyrics) {
    pre.innerHTML = `<pre>${escapeHtml(lyrics)}</pre>`;
    node.appendChild(pre);
    const actions = document.createElement("div");
    actions.className = "actions";
    const edit = document.createElement("button");
    edit.className = "action";
    edit.textContent = "Edit / Paste lyrics";
    edit.onclick = () => editLyrics(id, lyrics);
    actions.appendChild(edit);
    node.appendChild(actions);
  } else {
    const no = document.createElement("div");
    no.className = "no-lyrics";
    no.textContent = "No lyrics saved. Click edit to paste lyrics.";
    node.appendChild(no);
    const actions = document.createElement("div");
    actions.className = "actions";
    const edit = document.createElement("button");
    edit.className = "action";
    edit.textContent = "Edit / Paste lyrics";
    edit.onclick = () => editLyrics(id, lyrics);
    actions.appendChild(edit);
    node.appendChild(actions);
  }
  view.appendChild(node);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function editLyrics(id, current) {
  const view = el("#view");
  view.innerHTML = "";
  const node = document.createElement("div");
  node.className = "view";
  const ta = document.createElement("textarea");
  ta.value = current || "";
  node.appendChild(ta);
  const actions = document.createElement("div");
  actions.className = "actions";
  const save = document.createElement("button");
  save.className = "action";
  save.textContent = "Save";
  save.onclick = () => {
    saved[id] = ta.value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    selectSong(id);
  };
  const cancel = document.createElement("button");
  cancel.className = "action";
  cancel.textContent = "Cancel";
  cancel.onclick = () => selectSong(id);
  actions.appendChild(save);
  actions.appendChild(cancel);
  node.appendChild(actions);
  view.appendChild(node);
}

function applySearch(q) {
  const t = normalized(q);
  if (!t) return renderList(songs);
  const filtered = songs.filter((s) => {
    const hay = normalized(
      s.title +
        " " +
        s.artist +
        " " +
        s.genre +
        " " +
        s.year +
        " " +
        (s.preview || "") +
        " " +
        (saved[s.id] || "")
    );
    return hay.includes(t);
  });
  renderList(filtered);
}

function setupVoice() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = el("#mic");
  if (!SpeechRecognition) {
    mic.onclick = () => {
      const input = el("#search");
      input.focus();
      alert("Use the iPad keyboard mic (dictation) or type to search.");
    };
    return;
  }
  let rec = null;
  mic.onclick = () => {
    if (!rec) {
      rec = new SpeechRecognition();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const t = ev.results[0][0].transcript;
        el("#search").value = t;
        applySearch(t);
      };
      rec.onend = () => {
        mic.textContent = "🎤";
        rec = null;
      };
      mic.textContent = "🎤 listening...";
      rec.start();
    }
  };
}

function focusSearchHint() {
  const input = el("#search");
  input.focus();
}

function bind() {
  el("#search").addEventListener("input", (e) => applySearch(e.target.value));
  el("#search").addEventListener("focus", () => {
    /* for iPad user to tap dictation mic */
  });
  setupVoice();
}

load().then(() => {
  bind();
  focusSearchHint();
});
