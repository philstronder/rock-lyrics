import { canLinkFile } from "../localLibrary";
import type { useLibrary } from "../useLibrary";

type Props = Pick<
  ReturnType<typeof useLibrary>,
  | "status"
  | "error"
  | "createFile"
  | "openFile"
  | "reconnect"
  | "download"
  | "importCopy"
>;

export default function LibraryFile({
  status,
  error,
  createFile,
  openFile,
  reconnect,
  download,
  importCopy,
}: Props) {
  return (
    <div className="library-file">
      {!canLinkFile ? (
        <>
          <span>
            This browser can't save to a file automatically. Download a copy to
            keep your songs.
          </span>
          <button onClick={download}>Download copy</button>
          <label className="import-button">
            Import copy
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) importCopy(file);
                e.target.value = "";
              }}
            />
          </label>
        </>
      ) : status.state === "linked" ? (
        <>
          <span>
            Saving to <strong>{status.name}</strong>
          </span>
          <button onClick={openFile}>Open another file</button>
        </>
      ) : status.state === "locked" ? (
        <>
          <span>
            Not saving to <strong>{status.name}</strong> yet. Reconnect to load
            it and save your changes.
          </span>
          <button onClick={reconnect}>Reconnect</button>
          <button onClick={openFile}>Open another file</button>
        </>
      ) : (
        <>
          <span>Your songs are only stored in this browser.</span>
          <button onClick={createFile}>Save to a file</button>
          <button onClick={openFile}>Open existing file</button>
        </>
      )}
      {error && (
        <div className="library-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
