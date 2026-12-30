import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/use-t.ts";
import type { Translate } from "@/lib/i18n/use-t.ts";
import { cn } from "@/lib/utils";

import { EYEBROW, FORM_ERROR, PANEL, STEP_DETAIL } from "./classes.ts";
import type { SavedLog } from "./types.ts";

interface FileRowProps {
  file: File | null;
  busy: boolean;
  onFile: (file: File | null) => void;
  onSendFile: () => void;
}

const FileRow = ({ file, busy, onFile, onSendFile }: FileRowProps) => {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Label className="relative inline-flex cursor-pointer rounded-lg border border-line bg-transparent px-[13px] py-2 font-semibold hover:bg-raised">
        {t("review.upload.chooseFile")}
        <Input
          type="file"
          accept=".json,.logs,application/json"
          className="absolute size-px! border-0! p-0! opacity-0"
          onChange={(event) => {
            onFile(event.target.files?.[0] ?? null);
          }}
        />
      </Label>
      <span className="text-xs [overflow-wrap:anywhere] text-text-2">
        {file ? file.name : t("review.upload.noFile")}
      </span>
      <Button disabled={!file || busy} onClick={onSendFile}>
        {t("review.upload.sendFile")}
      </Button>
    </div>
  );
};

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

const savedTitle = (entry: SavedLog, t: Translate): string => {
  if (entry.table_id !== null) {
    return t("review.upload.savedTable", { id: entry.table_id });
  }
  return entry.kind === "played" ? t("review.upload.savedPlay") : entry.id;
};

const savedLabel = (entry: SavedLog, t: Translate) => {
  const title = savedTitle(entry, t);
  const players = entry.players.join(" vs ");
  return players === "" ? title : `${title} · ${players}`;
};

interface SavedListProps {
  saved: SavedLog[];
  busy: boolean;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

const DeleteButton = ({ id, busy, onDelete }: { id: string; busy: boolean; onDelete: (id: string) => void }) => {
  const t = useT();
  return (
    <Button
      variant="outline"
      size="icon-sm"
      disabled={busy}
      aria-label={t("review.upload.delete")}
      title={t("review.upload.delete")}
      onClick={() => {
        onDelete(id);
      }}
    >
      <Trash2 aria-hidden="true" />
    </Button>
  );
};

interface SavedRowProps {
  entry: SavedLog;
  busy: boolean;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

const SavedRow = ({ entry, busy, onOpen, onDelete }: SavedRowProps) => {
  const t = useT();
  return (
    <li className="flex items-center justify-between gap-2.5">
      <span className="text-[12.5px] [overflow-wrap:anywhere]">{savedLabel(entry, t)}</span>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            onOpen(entry.id);
          }}
        >
          {t("review.upload.open")}
        </Button>
        <DeleteButton id={entry.id} busy={busy} onDelete={onDelete} />
      </div>
    </li>
  );
};

const SavedList = ({ saved, busy, onOpen, onDelete }: SavedListProps) => {
  const t = useT();
  if (saved.length === 0) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2">
      <div className="text-[10.5px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {t("review.upload.savedLogs")}
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {saved.map((entry) => (
          <SavedRow key={entry.id} entry={entry} busy={busy} onOpen={onOpen} onDelete={onDelete} />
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
  onDelete: (id: string) => void;
}

const UploadFeedback = ({ error, notice }: { error: string; notice: string }) => (
  <>
    {error ? (
      <p className={FORM_ERROR} role="alert">
        {error}
      </p>
    ) : null}
    {notice ? (
      <output className="block rounded-[9px] bg-accent-soft px-[11px] py-[9px] text-[13px] leading-[1.45] text-foreground">
        {notice}
      </output>
    ) : null}
  </>
);

export const UploadPanel = (props: UploadPanelProps) => {
  const t = useT();
  return (
    <section className={cn(PANEL, "log-upload flex flex-col gap-3 p-5")}>
      <p className={EYEBROW}>{t("review.upload.bga")}</p>
      <h1 className="font-serif text-[32px] leading-[1.15] font-semibold max-[640px]:text-[26px]">
        {t("review.upload.title")}
      </h1>
      <p className={STEP_DETAIL}>{t("review.upload.lead")}</p>
      <FileRow file={props.file} busy={props.busy} onFile={props.onFile} onSendFile={props.onSendFile} />
      <div className="text-[10.5px] font-bold tracking-[0.08em] text-text-2 uppercase">
        {t("review.upload.pasteLabel")}
      </div>
      <TextArea text={props.text} busy={props.busy} onText={props.onText} />
      <UploadFeedback error={props.error} notice={props.notice} />
      <div className="flex justify-end gap-2.5">
        <Button disabled={props.busy} onClick={props.onSendText}>
          {t("review.upload.sendText")}
        </Button>
      </div>
      <SavedList saved={props.saved} busy={props.busy} onOpen={props.onOpen} onDelete={props.onDelete} />
    </section>
  );
};
