import { Link } from "@tanstack/react-router";
import { BookImage, Heart, Home, Images, LayoutDashboard, LogOut, Moon, Quote, Sun, User } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { usePrefs } from "@/lib/prefs";

const NAV = [
  { to: "/", key: "home", icon: Home },
  { to: "/quotes", key: "quotes", icon: Quote },
  { to: "/photo-quotes", key: "photoQuotes", icon: BookImage },
  { to: "/gallery", key: "gallery", icon: Images },
  { to: "/favorites", key: "favorites", icon: Heart },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const settings = useSettings();
  const { identity, general } = settings;
  const { lang, setLang, mode, setMode, t, pick } = usePrefs();
  const { user, isAdmin, signOut } = useAuth();
  const logo = identity.logoUrl || identity.icon192Url || "/icon-192.png";

  return (
    <div className="relative flex min-h-dvh flex-col">
      {identity.backgroundUrl ? (
        <img
          src={identity.backgroundUrl}
          alt=""
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 size-full object-cover opacity-10"
        />
      ) : null}

      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <img src={logo} alt="" width={40} height={40} className="size-10 shrink-0 rounded-xl object-cover shadow-sm" />
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-tight text-foreground">
                {identity.appName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {pick(identity.subtitle, identity.subtitleHi)}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            <nav aria-label="Main" className="mr-2 hidden items-center gap-1 md:flex">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.to === "/" }}
                  className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  activeProps={{ className: "bg-accent text-primary" }}
                >
                  {t(item.key)}
                </Link>
              ))}
            </nav>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full px-3 font-semibold"
              aria-label={t("language")}
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
            >
              {lang === "en" ? "हिन्दी" : "English"}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              aria-label={mode === "dark" ? t("lightMode") : t("darkMode")}
              onClick={() => setMode(mode === "dark" ? "light" : "dark")}
            >
              {mode === "dark" ? <Sun /> : <Moon />}
            </Button>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" aria-label={t("account")}>
                    <User />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isAdmin ? (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">
                        <LayoutDashboard /> {t("admin")}
                      </Link>
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuItem asChild>
                    <Link to="/favorites">
                      <Heart /> {t("favorites")}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void signOut()}>
                    <LogOut /> {t("signOut")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="ghost" size="icon" className="rounded-full" aria-label={t("signIn")}>
                <Link to="/auth">
                  <User />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-10">{children}</main>

      <footer className="hidden border-t border-border/70 py-6 text-center text-sm text-muted-foreground md:block">
        {identity.appName} · {pick(general.footerEn, general.footerHi)}
      </footer>

      <nav
        aria-label="Main"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="group flex min-w-0 flex-col items-center gap-0.5 py-2 text-center text-[0.65rem] font-medium leading-tight text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-[.text-primary]:bg-accent">
                <item.icon className="size-5" />
              </span>
              {t(item.key)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
