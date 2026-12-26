import { UploadPanel } from "./review-upload.jsx";

const UploadDrawer = ({ upload }) => {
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
        onFile={upload.handleSetFile}
        onText={upload.handleSetText}
        onSendFile={upload.handleSendFile}
        onSendText={upload.handleSendText}
      />
    </div>
  );
};

export const ReviewHeader = ({ review, upload }) => (
  <>
    <header className="topbar">
      <div className="topbar-info">
        Runda {review.step.round} · krok {review.index + 1} / {review.total}
      </div>
      <div className="topbar-nav">
        <button type="button" className="ghost" onClick={upload.handleToggle}>
          {upload.open ? "Ukryj wczytywanie" : "Wczytaj log"}
        </button>
        <button type="button" className="ghost" disabled={review.index === 0} onClick={review.handlePrevious}>
          ← Poprzedni
        </button>
        <button
          type="button"
          className="ghost"
          disabled={review.index === review.total - 1}
          onClick={review.handleNext}
        >
          Następny →
        </button>
      </div>
    </header>
    <UploadDrawer upload={upload} />
  </>
);
