import { ReviewBoard } from "./ReviewBoard.jsx";
import { UploadPanel } from "./ReviewUpload.jsx";
import { useLogSource } from "./useLogSource.js";
import { useReviewQuery } from "./useReviewQuery.js";
import { useUploadLog } from "./useUploadLog.js";

function UploadScreen({ loadError, upload }) {
  return (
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
          onFile={upload.setFile}
          onText={upload.setText}
          onSendFile={upload.sendFile}
          onSendText={upload.sendText}
        />
      </main>
    </div>
  );
}

export function ReviewerApp() {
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
}
