import type { ReactNode } from "react";

import { Ornament } from "./Ornament";

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-5 text-center">
      <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h2>
      <Ornament className="mt-2" />
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}
