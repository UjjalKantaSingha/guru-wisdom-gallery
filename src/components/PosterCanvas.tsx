import { useEffect, useRef, type RefObject } from "react";

import { drawPoster, loadImage, POSTER_ASPECTS, type PosterAspect, type PosterConfig } from "@/lib/poster";
import { cn } from "@/lib/utils";

/** Paints a quote poster. Pass canvasRef to read the finished image for download or sharing. */
export function PosterCanvas({
  config,
  text,
  attribution,
  footer,
  aspect,
  backgroundUrl,
  canvasRef,
  className,
}: {
  config: PosterConfig;
  text: string;
  attribution: string;
  footer: string;
  aspect: PosterAspect;
  /** Overrides the design's own background with a chosen photograph. */
  backgroundUrl?: string | undefined;
  canvasRef?: RefObject<HTMLCanvasElement | null>;
  className?: string;
}) {
  const own = useRef<HTMLCanvasElement | null>(null);
  const ref = canvasRef ?? own;
  const { w, h } = POSTER_ASPECTS[aspect];
  const imageUrl = backgroundUrl || (config.bgType === "image" ? config.bgImage : "");

  useEffect(() => {
    let cancelled = false;
    async function paint() {
      const canvas = ref.current;
      if (!canvas) return;
      const sample = text || "A";
      const [image] = await Promise.all([
        imageUrl ? loadImage(imageUrl).catch(() => null) : Promise.resolve(null),
        document.fonts.load(`600 48px "${config.fontFamily}"`, sample).catch(() => []),
        document.fonts.load(`600 48px "Tiro Devanagari Hindi"`, sample).catch(() => []),
        document.fonts.load(`700 48px "Cormorant Garamond"`).catch(() => []),
      ]);
      if (cancelled) return;
      drawPoster(canvas, { config, text, attribution, footer, width: w, height: h, image });
    }
    void paint();
    return () => {
      cancelled = true;
    };
  }, [ref, config, text, attribution, footer, w, h, imageUrl]);

  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      role="img"
      aria-label="Poster preview"
      className={cn("h-auto w-full rounded-xl shadow-card", className)}
      style={{ aspectRatio: `${w} / ${h}` }}
    />
  );
}
