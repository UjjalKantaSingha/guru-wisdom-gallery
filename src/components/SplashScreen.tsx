
import { useEffect, useRef } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);

  const finishSplash = () => {
    if (completedRef.current) return;
    completedRef.current = true;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    sessionStorage.setItem("guru-splash-seen", "true");
    onComplete();
  };

  useEffect(() => {
    if (sessionStorage.getItem("guru-splash-seen") === "true") {
      finishSplash();
      return;
    }

    timerRef.current = setTimeout(finishSplash, 2500);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    event.currentTarget.setPointerCapture(event.pointerId);

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#f7f0e5] select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerUp={finishSplash}
      onPointerCancel={finishSplash}
      onContextMenu={(event) => event.preventDefault()}
      aria-label="Bhakti Ananda Haridas Goswami Maharaj welcome screen"
    >
      <img
        src="/splash-gurudev.webp.png"
        alt="Bhakti Ananda Haridas Goswami Maharaj"
        className="h-full w-full object-contain"
        draggable={false}
      />
    </div>
  );
}
