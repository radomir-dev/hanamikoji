import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export const Panel = ({ className, ...props }: ComponentProps<"section">) => (
  <section className={cn("rounded-2xl border border-line bg-surface", className)} {...props} />
);

export const SetupShell = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto max-w-[1460px] px-5 pt-4 pb-10 max-md:flex max-md:h-full max-md:min-h-0 max-md:max-w-none max-md:flex-col max-md:px-2 max-md:pt-2 max-md:pb-2">
    <div className="[zoom:1] max-md:min-h-0 max-md:flex-1 max-md:overflow-hidden lg:[zoom:1.2] xl:[zoom:1.5] 2xl:[zoom:1.7]">
      {children}
    </div>
  </div>
);

export const SectionTitle = ({ title, hint }: { title: ReactNode; hint?: string }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h2 className="font-serif text-lg font-semibold">{title}</h2>
    {hint !== undefined && hint !== "" ? <span className="text-[11px] text-text-2">{hint}</span> : null}
  </div>
);

export const PromptLead = ({ children }: { children: ReactNode }) => (
  <p className="text-[13px] leading-relaxed text-text-2 max-md:truncate">{children}</p>
);

export const FormError = ({ message }: { message: string }) => (
  <p className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-[13px] leading-snug text-ink-red" role="alert">
    {message}
  </p>
);

export const PromptActions = ({ children }: { children: ReactNode }) => (
  <div className="mt-auto flex min-h-10 items-center justify-end gap-2.5 pt-1 max-md:min-h-8 max-md:pt-0">
    {children}
  </div>
);

export const EmptyDash = () => <span className="text-text-2 opacity-[0.65]">—</span>;

export const SlotX = () => (
  <span className="absolute -top-1.5 -right-1.5 grid size-[18px] place-items-center rounded-full bg-foreground text-xs leading-none text-surface">
    ×
  </span>
);
