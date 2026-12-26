import { UploadPanel } from "./ReviewUpload.jsx";

function UploadDrawer({ upload }) {
  if (!upload.open) {
    return null;
  }
  return (
    <div className="upload-drawer">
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
    </div>
  );
}

export function ReviewHeader({ review, upload }) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-info">
          Runda {review.step.round} · krok {review.index + 1} / {review.total}
        </div>
        <div className="topbar-nav">
          <button type="button" className="ghost" onClick={upload.toggle}>
            {upload.open ? "Ukryj wczytywanie" : "Wczytaj log"}
          </button>
          <button type="button" className="ghost" disabled={review.index === 0} onClick={review.previous}>
            ← Poprzedni
          </button>
          <button type="button" className="ghost" disabled={review.index === review.total - 1} onClick={review.next}>
            Następny →
          </button>
        </div>
      </header>
      <UploadDrawer upload={upload} />
    </>
  );
}
