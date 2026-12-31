import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { useSettings } from "@/hooks/use-settings";
import { settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/")({
  loader: async ({ context: { queryClient } }) => {
    const settings = await queryClient.ensureQueryData(settingsQuery);
    return {
      appName: settings.identity.appName,
      subtitle: settings.identity.subtitle,
    };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "", loaderData?.subtitle ?? "Spiritual wisdom and teachings."),
  component: HomePage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">This page could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function HomePage() {
  const settings = useSettings();
  const { identity, home } = settings;
  const { lang, setLang, t, pick } = usePrefs();

  const guru = pick(identity.guruName, identity.guruNameHi, identity.guruNameBn);
  const guruTitle = pick(identity.guruTitle, identity.guruTitleHi, identity.guruTitleBn);
  const introduction = pick(identity.introEn, identity.introHi, identity.introBn);
  const showBanner = home.showBanner && identity.bannerUrl !== "";

  return (
    <AppShell hideFooter>
      <section className="relative isolate pb-12 sm:pb-16">
        {showBanner ? (
          <div className="relative h-52 overflow-hidden sm:h-72 lg:h-96">
            <img
              src={identity.bannerUrl}
              alt=""
              fetchPriority="high"
              width={1600}
              height={900}
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-background" />
          </div>
        ) : (
          <div className="h-10" />
        )}

        <div className={`mx-auto flex max-w-3xl flex-col items-center px-5 text-center ${showBanner ? "-mt-20 sm:-mt-24" : ""}`}>
          <img
            src={identity.logoUrl || identity.icon192Url || "/icon-192.png"}
            alt={guru}
            width={176}
            height={176}
            className="ring-gold relative size-36 rounded-full object-cover sm:size-44"
          />

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            {guruTitle}
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-foreground sm:text-5xl">
            {guru}
          </h1>

          <div className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {introduction.split("\n").map((paragraph, index) => (
              <p key={index} className={index > 0 ? "mt-3" : ""}>
                {paragraph}
              </p>
            ))}
          </div>

          <div role="group" aria-label={t("language")} className="mt-7 inline-flex rounded-full border border-border bg-card p-1 shadow-sm">
            {(["en", "hi", "bn"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {{ en: "English", hi: "हिन्दी", bn: "বাংলা" }[l]}
              </button>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
