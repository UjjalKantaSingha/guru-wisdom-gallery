import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { DICT, type TKey } from "./i18n";
import type { Lang } from "./settings";

type Mode = "light" | "dark";

interface PrefsValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
  t: (key: TKey) => string;
  /** Returns the text for the current language, falling back to the other one. */
  pick: (en: string, hi: string, bn?: string) => string;
}

const PrefsContext = createContext<PrefsValue | null>(null);

// Language and light/dark are per-device display choices, so they stay on the device.
const LANG_KEY = "dq-lang";
const MODE_KEY = "dq-mode";

export function PrefsProvider({
  defaultLang,
  defaultMode,
  children,
}: {
  defaultLang: Lang;
  defaultMode: Mode;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(defaultLang);
  const [mode, setModeState] = useState<Mode>(defaultMode);

  useEffect(() => {
    const l = window.localStorage.getItem(LANG_KEY);
    if (l === "en" || l === "hi" || l === "bn") setLangState(l);
    const m = window.localStorage.getItem(MODE_KEY);
    if (m === "light" || m === "dark") setModeState(m);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", mode === "dark");
  }, [mode]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    window.localStorage.setItem(LANG_KEY, l);
    setLangState(l);
  }, []);
  const setMode = useCallback((m: Mode) => {
    window.localStorage.setItem(MODE_KEY, m);
    setModeState(m);
  }, []);

  const value = useMemo<PrefsValue>(
    () => ({
      lang,
      setLang,
      mode,
      setMode,
      t: (key) => DICT[lang][key],
      pick: (enText, hiText, bnText) =>
  lang === "bn"
    ? bnText || enText || hiText
    : lang === "hi"
      ? hiText || enText || bnText || ""
      : enText || hiText || bnText || "",
    }),
    [lang, mode, setLang, setMode],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsValue {
  const v = useContext(PrefsContext);
  if (!v) throw new Error("usePrefs must be used inside PrefsProvider");
  return v;
}
