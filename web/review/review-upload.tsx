import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { EYEBROW, FORM_ERROR, PANEL, STEP_DETAIL } from "./classes.ts";

interface FileRowProps {
  file: File | null;
  busy: boolean;
  onFile: (file: File | null) => void;
  onSendFile: () => void;
}

const FileRow = ({ file, busy, onFile, onSendFile }: FileRowProps) => (
  <div className="flex flex-wrap items-center gap-2.5">
    <Label className="relative inline-flex cursor-pointer rounded-lg border border-line bg-transparent px-[13px] py-2 hover:bg-raised">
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

export interface UploadPanelProps {
  file: File | null;
  text: string;
  busy: boolean;
  error: string;
  onFile: (file: File | null) => void;
  onText: (text: string) => void;
  onSendFile: () => void;
  onSendText: () => void;
}

export const UploadPanel = ({ file, text, busy, error, onFile, onText, onSendFile, onSendText }: UploadPanelProps) => (
  <section className={cn(PANEL, "log-upload flex flex-col gap-3 p-5")}>
    <p className={EYEBROW}>Log BGA</p>
    <h1 className="font-serif text-[32px] leading-[1.15] font-semibold max-[640px]:text-[26px]">Wczytaj log</h1>
    <p className={STEP_DETAIL}>Wyślij plik JSON z logiem partii albo wklej jego treść.</p>
    <FileRow file={file} busy={busy} onFile={onFile} onSendFile={onSendFile} />
    <div className="text-[10.5px] font-bold tracking-[0.08em] text-text-2 uppercase">albo wklej treść pliku JSON</div>
    <TextArea text={text} busy={busy} onText={onText} />
    {error ? (
      <p className={FORM_ERROR} role="alert">
        {error}
      </p>
    ) : null}
    <div className="flex justify-end gap-2.5">
      <Button disabled={busy} onClick={onSendText}>
        Wyślij treść
      </Button>
    </div>
  </section>
);
