import { useT } from "@/lib/i18n/use-t.ts";

import { CONTAINER, FORM_ERROR } from "./classes.ts";
import { ReviewBoard } from "./review-board.tsx";
import { UploadPanel } from "./review-upload.tsx";
import { useLogSource } from "./use-log-source.ts";
import { useReviewQuery } from "./use-review-query.ts";
import { useUploadLog } from "./use-upload-log.ts";
import type { UploadLog } from "./use-upload-log.ts";

const UploadScreen = ({ loadError, upload }: { loadError: string; upload: UploadLog }) => (
  <div className={CONTAINER}>
    <main className="mx-auto max-w-[820px]">
      {loadError ? (
        <p className={FORM_ERROR} role="alert">
          {loadError}
        </p>
      ) : null}
      <UploadPanel
        file={upload.file}
        text={upload.text}
        busy={upload.busy}
        error={upload.error}
        notice={upload.notice}
        saved={upload.saved}
        onFile={upload.handleSetFile}
        onText={upload.handleSetText}
        onSendFile={upload.handleSendFile}
        onSendText={upload.handleSendText}
        onOpen={upload.handleOpenSaved}
        onDelete={upload.handleDeleteSaved}
      />
    </main>
  </div>
);

export const ReviewerApp = () => {
  const t = useT();
  const query = useReviewQuery();
  const log = useLogSource(query);
  const upload = useUploadLog(query, log);

  if (log.loading) {
    return <div className="px-6 py-16 text-center text-text-2">{t("common.loading")}</div>;
  }
  if (!log.data) {
    return <UploadScreen loadError={log.loadError} upload={upload} />;
  }
  return <ReviewBoard data={log.data} query={query} upload={upload} />;
};
