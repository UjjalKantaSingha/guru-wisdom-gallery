import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/reset-password")({
  loader: async ({ context: { queryClient } }) => {
    const settings = await queryClient.ensureQueryData(settingsQuery);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) => pageHead(loaderData?.appName, "Reset password", "Choose a new password for your account."),
  component: ResetPasswordPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">This page could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function ResetPasswordPage() {
  const { t } = usePrefs();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    // The emailed link opens this page with a recovery session.
    if (window.location.hash.includes("type=recovery")) setRecovery(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("passwordUpdated"));
    void navigate({ to: "/", replace: true });
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <form onSubmit={(e) => void submit(e)} className="card-sacred flex w-full max-w-md flex-col gap-4 p-7 sm:p-9">
        <h1 className="text-center font-display text-3xl font-semibold">{t("setPassword")}</h1>
        {recovery ? (
          <>
            <div>
              <Label htmlFor="new-password" className="mb-1.5 block">{t("newPassword")}</Label>
              <Input id="new-password" type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="h-11" />
            </div>
            <Button type="submit" size="lg" className="h-11 rounded-full" disabled={busy}>{t("setPassword")}</Button>
          </>
        ) : (
          <p className="text-center text-sm text-muted-foreground">{t("resetSent")}</p>
        )}
      </form>
    </div>
  );
}
