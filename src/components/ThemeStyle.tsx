import { themeCss, type Theme } from "@/lib/settings";

/** Applies the administrator's saved colors, fonts and card style to the whole app. */
export function ThemeStyle({ theme }: { theme: Theme }) {
  return <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />;
}
