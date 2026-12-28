import { cn } from "@/lib/utils";

export const ArtPlaceholder = ({
  label,
  aspect,
  round = false,
  className,
}: {
  label: string;
  aspect: string;
  round?: boolean;
  className?: string;
}) => (
  <div
    className={cn(
      "grid w-full place-items-center border-2 border-dashed border-line bg-raised p-2 text-center text-xs text-muted-foreground",
      round ? "rounded-full" : "rounded-lg",
      className
    )}
    style={{ aspectRatio: aspect }}
  >
    {label}
  </div>
);
