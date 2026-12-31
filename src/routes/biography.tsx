import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { useSettings } from "@/hooks/use-settings";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/biography")({
  component: BiographyPage,
});

function BiographyPage() {
  const { identity } = useSettings();
  const { lang, pick } = usePrefs();

  const guruName = pick(
    identity.guruName,
    identity.guruNameHi,
    identity.guruNameBn,
  );

  const biography = pick(
    identity.biographyEn,
    identity.biographyHi,
    identity.biographyBn,
  );

  const title =
    lang === "hi" ? "जीवनी" : lang === "bn" ? "জীবনী" : "Biography";

  const emptyMessage =
    lang === "hi"
      ? "गुरुदेव की जीवनी जल्द ही यहाँ उपलब्ध होगी।"
      : lang === "bn"
        ? "গুরুদেবের জীবনী শীঘ্রই এখানে প্রকাশিত হবে।"
        : "Gurudev's biography will be available here soon.";

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <section className="card-sacred rounded-2xl p-6 sm:p-10">
          <h1 className="mb-8 text-center font-display text-3xl font-semibold">
            {title}
          </h1>

          {identity.guruPhotoUrl ? (
            <div className="mb-7 flex justify-center">
              <img
                src={identity.guruPhotoUrl}
                alt={guruName}
                className="max-h-72 w-auto max-w-full rounded-2xl object-contain shadow-md"
              />
            </div>
          ) : null}

          <h2 className="mb-6 text-center font-display text-2xl font-semibold text-primary">
            {guruName}
          </h2>

          <div className="border-t border-border/70 pt-7">
            <p className="whitespace-pre-wrap text-justify leading-8 text-muted-foreground">
              {biography.trim() || emptyMessage}
            </p>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
