import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ExternalLink, LogOut, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/quotes", label: "Quotes" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/daily", label: "Daily quote" },
  { to: "/admin/gallery", label: "Gallery" },
  { to: "/admin/videos", label: "Videos" },
  { to: "/admin/posters", label: "Poster designs" },
  { to: "/admin/appearance", label: "Branding & theme" },
] as const;

// Administrator-only area. The database enforces the same rule on every change, so this
// check only decides what to show.
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.user.id, _role: "admin" });
    return { isAdmin: data === true };
  },
  head: () => ({ meta: [{ title: "Admin Dashboard" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const { isAdmin } = Route.useRouteContext();
  const { identity } = useSettings();
  const { signOut } = useAuth();

  if (!isAdmin) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="card-sacred flex max-w-md flex-col items-center gap-4 p-9 text-center">
          <ShieldAlert className="size-10 text-primary" aria-hidden="true" />
          <h1 className="font-display text-3xl font-semibold">Administrators only</h1>
          <p className="text-muted-foreground">Your account does not have permission to manage this app.</p>
          <Button asChild className="rounded-full">
            <Link to="/">Back to the app</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold">Admin Dashboard</p>
            <p className="truncate text-xs text-muted-foreground">{identity.appName}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link to="/">
                <ExternalLink /> View app
              </Link>
            </Button>
            <Button variant="ghost" size="icon" className="rounded-full" aria-label="Sign out" onClick={() => void signOut()}>
              <LogOut />
            </Button>
          </div>
        </div>
        <nav aria-label="Admin" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/admin" }}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
