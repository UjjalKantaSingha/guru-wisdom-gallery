import { cn } from "@/lib/utils";

/** Small lotus divider used between sections. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-center justify-center gap-3 text-gold", className)}>
      <span className="h-px w-12 bg-linear-to-r from-transparent to-gold" />
      <svg viewBox="0 0 48 24" className="h-4 w-8" fill="currentColor">
        <path d="M24 2c3 4 4.5 8 4.5 12S27 21 24 22c-3-1-4.500-4-4.500-8S21 6 24 2z" />
        <path d="M11 8c4.500 1 8 3.500 9.500 7.500 1 2.500.5 5-.5 6-4-.5-7-3-8.500-6.500C10.500 12.500 10.500 10 11 8z" opacity=".75" />
        <path d="M37 8c-4.500 1-8 3.500-9.500 7.500-1 2.500-.5 5 .5 6 4-.5 7-3 8.500-6.500C37.500 12.500 37.500 10 37 8z" opacity=".75" />
        <path d="M2 15c4-.5 8 .5 11 3 1.500 1.300 2.500 3 2.500 4-4.500.500-8.500-.800-11-3.500C3 17.300 2.300 16 2 15z" opacity=".5" />
        <path d="M46 15c-4-.5-8 .5-11 3-1.500 1.300-2.500 3-2.500 4 4.500.500 8.500-.800 11-3.500C45 17.300 45.700 16 46 15z" opacity=".5" />
      </svg>
      <span className="h-px w-12 bg-linear-to-l from-transparent to-gold" />
    </div>
  );
}
