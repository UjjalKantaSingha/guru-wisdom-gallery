import { useEffect, useState } from "react";

import type { Identity } from "@/lib/settings";

/** Opening screen shown briefly when the app starts. */
export function Splash({ identity }: { identity: Identity }) {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    const a = window.setTimeout(() => setPhase("fade"), 1100);
    const b = window.setTimeout(() => setPhase("gone"), 1700);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  if (!identity.showSplash || phase === "gone") return null;
  const image = identity.splashImageUrl || identity.logoUrl || identity.iconUrl || "/icon-512.png";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 transition-opacity duration-500 ${phase === "fade" ? "opacity-0" : "opacity-100"}`}
      style={{ backgroundColor: identity.splashBg }}
    >
      <img src={image} alt="" width={160} height={160} className="size-36 rounded-[2rem] object-cover shadow-2xl" />
      <p className="font-display text-3xl font-semibold text-primary-foreground">{identity.appName}</p>
    </div>
  );
}
