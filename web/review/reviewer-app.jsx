import { ReviewBoard } from "./review-board.jsx";
import { UploadPanel } from "./review-upload.jsx";
import { useLogSource } from "./use-log-source.js";
import { useReviewQuery } from "./use-review-query.js";
import { useUploadLog } from "./use-upload-log.js";

const UploadScreen = ({ loadError, upload }) => (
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
        onFile={upload.handleSetFile}
        onText={upload.handleSetText}
        onSendFile={upload.handleSendFile}
        onSendText={upload.handleSendText}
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
