import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { SavedLog } from "./types.ts";

interface FileRowProps {
  file: File | null;
  busy: boolean;
  onFile: (file: File | null) => void;
  onSendFile: () => void;
}

const FileRow = ({ file, busy, onFile, onSendFile }: FileRowProps) => (
  <div className="upload-row">
    <Label className="ghost upload-file">
      Wybierz plik JSON
      <Input
        type="file"
        accept=".json,.logs,application/json"
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
        }}
      />
    </Label>
    <span className="upload-file-name">{file ? file.name : "Nie wybrano pliku"}</span>
    <Button disabled={!file || busy} onClick={onSendFile}>
      Wyślij plik
    </Button>
  </div>
);

const TextArea = ({ text, busy, onText }: { text: string; busy: boolean; onText: (text: string) => void }) => (
  <textarea
    className="upload-text"
    spellCheck="false"
    placeholder='{"data": {"logs": [...]}}'
    disabled={busy}
    value={text}
    onChange={(event) => {
      onText(event.target.value);
    }}
  />
);

const savedLabel = (entry: SavedLog) => {
  const title = entry.table_id === null ? entry.id : `Stół ${entry.table_id}`;
  const players = entry.players.join(" vs ");
  return players === "" ? title : `${title} · ${players}`;
};

interface SavedListProps {
  saved: SavedLog[];
  busy: boolean;
  onOpen: (id: string) => void;
}

const SavedList = ({ saved, busy, onOpen }: SavedListProps) => {
  if (saved.length === 0) {
    return null;
  }
  return (
    <section className="saved-logs">
      <div className="upload-divider">Zapisane logi</div>
      <ul className="saved-list">
        {saved.map((entry) => (
          <li key={entry.id} className="saved-row">
            <span className="saved-name">{savedLabel(entry)}</span>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                onOpen(entry.id);
              }}
            >
              Otwórz
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export interface UploadPanelProps {
  file: File | null;
  text: string;
  busy: boolean;
  error: string;
  notice: string;
  saved: SavedLog[];
  onFile: (file: File | null) => void;
  onText: (text: string) => void;
  onSendFile: () => void;
  onSendText: () => void;
  onOpen: (id: string) => void;
}

export const UploadPanel = (props: UploadPanelProps) => (
  <section className="log-upload">
    <p className="eyebrow">Log BGA</p>
    <h1>Wczytaj log</h1>
    <p className="step-detail">Wyślij plik JSON z logiem partii albo wklej jego treść.</p>
    <FileRow file={props.file} busy={props.busy} onFile={props.onFile} onSendFile={props.onSendFile} />
    <div className="upload-divider">albo wklej treść pliku JSON</div>
    <TextArea text={props.text} busy={props.busy} onText={props.onText} />
    {props.error ? (
      <p className="form-error" role="alert">
        {props.error}
      </p>
    ) : null}
    {props.notice ? <output className="upload-notice">{props.notice}</output> : null}
    <div className="upload-actions">
      <Button disabled={props.busy} onClick={props.onSendText}>
        Wyślij treść
      </Button>
    </div>
    <SavedList saved={props.saved} busy={props.busy} onOpen={props.onOpen} />
  </section>
);
