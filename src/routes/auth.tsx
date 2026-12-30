import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/auth")({
  loader: async ({ context: { queryClient } }) => {
    const settings = await queryClient.ensureQueryData(settingsQuery);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) => pageHead(loaderData?.appName, "Sign in", "Sign in to save favorite quotes or manage the app."),
  component: AuthPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">This page could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

type View = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { identity } = useSettings();
  const { t, mode } = usePrefs();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [view, setView] = useState<View>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (user) void navigate({ to: "/", replace: true });
  }, [user, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    try {
      if (view === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (view === "signup") {
        if (!name.trim()) throw new Error("Please enter your name.");
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim() },
          },
        });
        if (error) throw error;
        if (!data.session) setNotice(t("checkEmail"));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setNotice(t("resetSent"));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) toast.error(result.error.message);
  }

  const googleTheme =
    mode === "dark"
      ? "border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#131314]/90 hover:text-[#E3E3E3]"
      : "border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]/90 hover:text-[#1F1F1F]";

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="card-sacred w-full max-w-md p-7 sm:p-9">
        <Link to="/" className="flex flex-col items-center gap-3 text-center">
          <img src={identity.logoUrl || identity.icon192Url || "/icon-192.png"} alt="" width={72} height={72} className="size-18 rounded-2xl object-cover shadow-card" />
          <span className="font-display text-3xl font-semibold">{identity.appName}</span>
        </Link>
        <p className="mt-2 text-center text-sm text-muted-foreground">{t("authIntro")}</p>

        {view !== "forgot" ? (
          <div className="mt-6 flex flex-col gap-3">
            <Button type="button" variant="outline" className={`h-11 w-full gap-2.5 px-3 ${googleTheme}`} onClick={() => void oauth("google")}>
              <GoogleLogo />
              {t("continueGoogle")}
            </Button>
            <Button type="button" variant="outline" className="h-11 w-full gap-2.5 px-3" onClick={() => void oauth("lovable")}>
              <LovableMark className="size-[18px]" />
              {t("continueLovable")}
            </Button>
            <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("or")}
              <span className="h-px flex-1 bg-border" />
            </div>
          </div>
        ) : null}

        <form onSubmit={(e) => void submit(e)} className="mt-5 flex flex-col gap-4">
          {view === "signup" ? (
            <div>
              <Label htmlFor="name" className="mb-1.5 block">Name</Label>
              <Input
                id="name"
                type="text"
                autoComplete="name"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11"
              />
            </div>
          ) : null}
          <div>
            <Label htmlFor="email" className="mb-1.5 block">{t("email")}</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-11" />
          </div>
          {view !== "forgot" ? (
            <div>
              <Label htmlFor="password" className="mb-1.5 block">{t("password")}</Label>
              <Input
                id="password"
                type="password"
                autoComplete={view === "signup" ? "new-password" : "current-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
            </div>
          ) : null}
          {notice ? <p role="status" className="rounded-lg bg-accent p-3 text-sm">{notice}</p> : null}
          <Button type="submit" size="lg" className="h-11 w-full rounded-full" disabled={busy}>
            {view === "signin" ? t("signIn") : view === "signup" ? t("createAccount") : t("sendReset")}
          </Button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-2 text-sm">
          {view === "signin" ? (
            <>
              <button type="button" className="text-primary hover:underline" onClick={() => { setView("signup"); setNotice(""); }}>{t("needAccount")}</button>
              <button type="button" className="text-muted-foreground hover:underline" onClick={() => { setView("forgot"); setNotice(""); }}>{t("forgotPassword")}</button>
            </>
          ) : view === "signup" ? (
            <button type="button" className="text-primary hover:underline" onClick={() => { setView("signin"); setNotice(""); }}>{t("haveAccount")}</button>
          ) : (
            <button type="button" className="text-primary hover:underline" onClick={() => { setView("signin"); setNotice(""); }}>{t("backToSignIn")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
