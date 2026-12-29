import { Button } from "@/components/ui/button.tsx";
import { useT } from "@/lib/i18n/use-t.ts";

interface PagerProps {
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}

export const Pager = ({ page, pageCount, onPage }: PagerProps) => {
  const t = useT();
  const previous = () => {
    onPage(Math.max(0, page - 1));
  };
  const next = () => {
    onPage(Math.min(pageCount - 1, page + 1));
  };
  return (
    <div className="flex items-center gap-3">
      <Button size="sm" variant="outline" disabled={page === 0} onClick={previous}>
        {t("artwork.pager.previous")}
      </Button>
      <span className="text-sm text-muted-foreground tabular-nums">
        {page + 1} / {pageCount}
      </span>
      <Button size="sm" variant="outline" disabled={page >= pageCount - 1} onClick={next}>
        {t("artwork.pager.next")}
      </Button>
    </div>
  );
};
