import { Button } from "@/components/ui/button";

import { UploadPanel } from "./review-upload.tsx";
import type { ReviewContext } from "./use-review-context.ts";
import type { UploadLog } from "./use-upload-log.ts";

const UploadDrawer = ({ upload }: { upload: UploadLog }) => {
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
        notice={upload.notice}
        saved={upload.saved}
        onFile={upload.handleSetFile}
        onText={upload.handleSetText}
        onSendFile={upload.handleSendFile}
        onSendText={upload.handleSendText}
        onOpen={upload.handleOpenSaved}
      />
    </div>
  );
};

export const ReviewHeader = ({ review, upload }: { review: ReviewContext; upload: UploadLog }) => (
  <>
    <header className="topbar">
      <div className="topbar-info">
        Runda {review.step.round} · krok {review.index + 1} / {review.total}
      </div>
      <div className="topbar-nav">
        <Button variant="outline" onClick={upload.handleToggle}>
          {upload.open ? "Ukryj wczytywanie" : "Wczytaj log"}
        </Button>
        <Button variant="outline" disabled={review.index === 0} onClick={review.handlePrevious}>
          ← Poprzedni
        </Button>
        <Button variant="outline" disabled={review.index === review.total - 1} onClick={review.handleNext}>
          Następny →
        </Button>
      </div>
    </header>
    <UploadDrawer upload={upload} />
  </>
);
