import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { useSettings } from "@/hooks/use-settings";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/about")({
  component: AboutPage,
});

function AboutPage() {
  const { identity } = useSettings();
  const { pick } = usePrefs();

  const guruName = pick(identity.guruName, identity.guruNameHi);

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <section className="card-sacred rounded-2xl p-6 sm:p-10">
          <h1 className="mb-8 text-center font-display text-3xl font-semibold">
            {pick("About", "परिचय")}
          </h1>

          <h2 className="mb-4 text-center font-display text-2xl font-semibold text-primary">
            {guruName}
          </h2>

          <p className="mb-8 text-center leading-8 text-muted-foreground">
            {pick(
              "Bhakti Ananda Haridas Goswami Maharaj is a devoted spiritual master and guide who inspires people through his teachings of bhakti, devotion, humility, and love for Lord Krishna. His message encourages everyone to follow the path of spiritual wisdom, chant the holy names, and live a life of compassion, simplicity, and devotion.",
              "भक्ति आनंद हरिदास गोस्वामी महाराज एक समर्पित आध्यात्मिक गुरु एवं मार्गदर्शक हैं, जो भक्ति, विनम्रता और भगवान श्रीकृष्ण के प्रति प्रेम की शिक्षाओं से लोगों को प्रेरित करते हैं। उनका संदेश सभी को आध्यात्मिक ज्ञान के मार्ग पर चलने, भगवान के पवित्र नामों का जप करने तथा करुणा, सरलता और भक्ति से परिपूर्ण जीवन जीने के लिए प्रेरित करता है।"
            )}
          </p>

          <div className="border-t border-border/70 pt-7">
            <h3 className="mb-3 font-display text-xl font-semibold">
              {pick("About This App", "इस ऐप के बारे में")}
            </h3>
            <p className="leading-8 text-muted-foreground">
              {pick(
                "This app is created to share the spiritual teachings, daily quotes, photographs, and devotional messages of Gurudev. Its purpose is to help everyone stay connected with Krishna Consciousness and bring spiritual inspiration into daily life.",
                "यह ऐप गुरुदेव की आध्यात्मिक शिक्षाओं, दैनिक सुविचारों, तस्वीरों और भक्ति संदेशों को साझा करने के लिए बनाया गया है। इसका उद्देश्य सभी को कृष्णभावनामृत से जुड़े रहने और दैनिक जीवन में आध्यात्मिक प्रेरणा प्राप्त करने में सहायता करना है।"
              )}
            </p>
          </div>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            {identity.appName}
          </p>
        </section>
      </main>
    </AppShell>
  );
}
