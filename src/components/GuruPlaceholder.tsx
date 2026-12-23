import { cn } from "@/lib/utils";

/** Simple stand-in shown until the administrator uploads the Guru's photograph. */
export function GuruPlaceholder({ className }: { className?: string }) {
  return (
    <div role="img" aria-label="Photo placeholder" className={cn("flex items-end justify-center overflow-hidden bg-secondary", className)}>
      <svg viewBox="0 0 100 100" className="size-full text-primary/60" fill="currentColor" aria-hidden="true">
        <circle cx="50" cy="38" r="17" />
        <path d="M14 100c2-24 17-36 36-36s34 12 36 36z" />
      </svg>
    </div>
  );
}
