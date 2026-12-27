import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { EYEBROW, FORM_ERROR, PANEL, STEP_DETAIL } from "./classes.ts";
import type { SavedLog } from "./types.ts";

interface FileRowProps {
  file: File | null;
  busy: boolean;
  onFile: (file: File | null) => void;
  onSendFile: () => void;
}

const FileRow = ({ file, busy, onFile, onSendFile }: FileRowProps) => (
  <div className="flex flex-wrap items-center gap-2.5">
    <Label className="relative inline-flex cursor-pointer rounded-lg border border-line bg-transparent px-[13px] py-2 font-semibold hover:bg-raised">
      Wybierz plik JSON
      <Input
        type="file"
        accept=".json,.logs,application/json"
        className="absolute size-px! border-0! p-0! opacity-0"
        onChange={(event) => {
          onFile(event.target.files?.[0] ?? null);
        }}
      />
    </Label>
    <span className="text-xs [overflow-wrap:anywhere] text-text-2">{file ? file.name : "Nie wybrano pliku"}</span>
    <Button disabled={!file || busy} onClick={onSendFile}>
      Wyślij plik
    </Button>
  </div>
);

const TextArea = ({ text, busy, onText }: { text: string; busy: boolean; onText: (text: string) => void }) => (
  <textarea
    className="min-h-[170px] w-full resize-y rounded-[10px] border border-line bg-background px-3 py-2.5 font-mono text-[11.5px] leading-normal text-foreground"
    spellCheck="false"
    placeholder='{"data": {"logs": [...]}}'
    disabled={busy}
    value={text}
    onChange={(event) => {
      onText(event.target.value);
    }}
  />
);

const savedTitle = (entry: SavedLog): string => {
  if (entry.table_id !== null) {
    return `Stół ${entry.table_id}`;
  }
  return entry.id.startsWith("play-") ? "Gra z botem" : entry.id;
};

const savedLabel = (entry: SavedLog) => {
  const title = savedTitle(entry);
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
    <section className="flex flex-col gap-2">
      <div className="text-[10.5px] font-bold tracking-[0.08em] text-text-2 uppercase">Zapisane logi</div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {saved.map((entry) => (
          <li key={entry.id} className="flex items-center justify-between gap-2.5">
            <span className="text-[12.5px] [overflow-wrap:anywhere]">{savedLabel(entry)}</span>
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
  <section className={cn(PANEL, "log-upload flex flex-col gap-3 p-5")}>
    <p className={EYEBROW}>Log BGA</p>
    <h1 className="font-serif text-[32px] leading-[1.15] font-semibold max-[640px]:text-[26px]">Wczytaj log</h1>
    <p className={STEP_DETAIL}>Wyślij plik JSON z logiem partii albo wklej jego treść.</p>
    <FileRow file={props.file} busy={props.busy} onFile={props.onFile} onSendFile={props.onSendFile} />
    <div className="text-[10.5px] font-bold tracking-[0.08em] text-text-2 uppercase">albo wklej treść pliku JSON</div>
    <TextArea text={props.text} busy={props.busy} onText={props.onText} />
    {props.error ? (
      <p className={FORM_ERROR} role="alert">
        {props.error}
      </p>
    ) : null}
    {props.notice ? (
      <output className="block rounded-[9px] bg-accent-soft px-[11px] py-[9px] text-[13px] leading-[1.45] text-foreground">
        {props.notice}
      </output>
    ) : null}
    <div className="flex justify-end gap-2.5">
      <Button disabled={props.busy} onClick={props.onSendText}>
        Wyślij treść
      </Button>
    </div>
    <SavedList saved={props.saved} busy={props.busy} onOpen={props.onOpen} />
  </section>
);
