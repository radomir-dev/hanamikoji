import { createPortal } from "react-dom";

import { NAV_SLOT_ID } from "@/components/app-nav.tsx";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/use-t.ts";

import { UploadPanel } from "./review-upload.tsx";
import type { ReviewContext } from "./use-review-context.ts";
import type { UploadLog } from "./use-upload-log.ts";

const UploadDrawer = ({ upload }: { upload: UploadLog }) => {
  if (!upload.open) {
    return null;
  }
  return (
    <div className="upload-drawer absolute top-1.5 right-5 z-30 max-h-[calc(100vh-90px)] w-[min(560px,calc(100%-40px))] overflow-y-auto rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.28)]">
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
    </div>
  );
};

const HeaderControls = ({ review, upload }: { review: ReviewContext; upload: UploadLog }) => {
  const t = useT();
  return (
    <>
      <span className="topbar-info rounded-[9px] bg-accent-soft px-[11px] py-[7px] font-mono text-xs text-primary">
        {t("review.header.roundStep", { round: review.step.round, step: review.index + 1, total: review.total })}
      </span>
      <Button variant="outline" onClick={upload.handleToggle}>
        {upload.open ? t("review.header.hideUpload") : t("review.header.showUpload")}
      </Button>
      <Button variant="outline" disabled={review.index === 0} onClick={review.handlePrevious}>
        {t("review.header.previous")}
      </Button>
      <Button variant="outline" disabled={review.index === review.total - 1} onClick={review.handleNext}>
        {t("review.header.next")}
      </Button>
    </>
  );
};

export const ReviewHeader = ({ review, upload }: { review: ReviewContext; upload: UploadLog }) => {
  const slot = document.querySelector(`#${NAV_SLOT_ID}`);
  return (
    <>
      {slot ? createPortal(<HeaderControls review={review} upload={upload} />, slot) : null}
      <UploadDrawer upload={upload} />
    </>
  );
};
