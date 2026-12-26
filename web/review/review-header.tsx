import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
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

const HeaderControls = ({ review, upload }: { review: ReviewContext; upload: UploadLog }) => (
  <>
    <span className="topbar-info">
      Runda {review.step.round} · krok {review.index + 1} / {review.total}
    </span>
    <Button variant="outline" onClick={upload.handleToggle}>
      {upload.open ? "Ukryj wczytywanie" : "Wczytaj log"}
    </Button>
    <Button variant="outline" disabled={review.index === 0} onClick={review.handlePrevious}>
      ← Poprzedni
    </Button>
    <Button variant="outline" disabled={review.index === review.total - 1} onClick={review.handleNext}>
      Następny →
    </Button>
  </>
);

export const ReviewHeader = ({ review, upload }: { review: ReviewContext; upload: UploadLog }) => {
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  return (
    <>
      {slot ? createPortal(<HeaderControls review={review} upload={upload} />, slot) : null}
      <UploadDrawer upload={upload} />
    </>
  );
};
