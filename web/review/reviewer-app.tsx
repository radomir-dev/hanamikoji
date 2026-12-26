import { ReviewBoard } from "./review-board.tsx";
import { UploadPanel } from "./review-upload.tsx";
import { useLogSource } from "./use-log-source.ts";
import { useReviewQuery } from "./use-review-query.ts";
import { useUploadLog } from "./use-upload-log.ts";
import type { UploadLog } from "./use-upload-log.ts";

const UploadScreen = ({ loadError, upload }: { loadError: string; upload: UploadLog }) => (
  <div className="shell">
    <main className="upload-only">
      {loadError ? (
        <p className="form-error" role="alert">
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
      />
    </main>
  </div>
);

export const ReviewerApp = () => {
  const query = useReviewQuery();
  const log = useLogSource(query);
  const upload = useUploadLog(query, log);

  if (log.loading) {
    return <div className="loading">Ładowanie…</div>;
  }
  if (!log.data) {
    return <UploadScreen loadError={log.loadError} upload={upload} />;
  }
  return <ReviewBoard data={log.data} query={query} upload={upload} />;
};
