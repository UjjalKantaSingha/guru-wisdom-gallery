import { Link } from "@tanstack/react-router";
import {
  BookImage,
  BookOpen,
  Heart,
  Home,
  Images,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Quote,
  Sun,
  User,
} from "lucide-react";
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
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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

export function AppShell({ children, hideFooter = false }: { children: ReactNode; hideFooter?: boolean }) {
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
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-full"
                aria-label="Open navigation menu"
              >
                <Menu className="size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[280px] flex-col p-0 sm:w-[320px]">
              <SheetHeader className="border-b border-border/70 px-5 py-5 pr-12 text-left">
                <div className="flex items-center gap-3">
                  <img
                    src={logo}
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <SheetTitle className="truncate font-display text-base">
                      {identity.appName}
                    </SheetTitle>
                    <p className="truncate text-xs text-muted-foreground">
                      {pick(identity.subtitle, identity.subtitleHi, identity.subtitleBn)}
                    </p>
                  </div>
                </div>
              </SheetHeader>

              <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
                {NAV.map((item) => (
                  <SheetClose asChild key={item.to}>
                    <Link
                      to={item.to}
                      activeOptions={{ exact: item.to === "/" }}
                      className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      activeProps={{ className: "bg-accent text-primary" }}
                    >
                      <item.icon className="size-5" />
                      {t(item.key)}
                    </Link>
                  </SheetClose>
                ))}

                {isAdmin ? (
                  <>
                    <DropdownMenuSeparator className="my-3" />
                    <SheetClose asChild>
                      <Link
                        to="/admin"
                        className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      >
                        <LayoutDashboard className="size-5" />
                        {t("admin")}
                      </Link>
                    </SheetClose>
                  </>
                ) : null}

                <SheetClose asChild>
                  <Link
                    to="/biography"
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <BookOpen className="size-5" />
                    {lang === "en" ? "Biography" : lang === "hi" ? "जीवनी" : "জীবনী"}
                  </Link>
                </SheetClose>

                <SheetClose asChild>
                  <Link
                    to="/about"
                    className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <Info className="size-5" />
                    About
                  </Link>
                </SheetClose>
              </nav>

              <div className="border-t border-border/70 p-4 text-xs text-muted-foreground">
                {identity.appName}
              </div>
            </SheetContent>
          </Sheet>

          <Link to="/" className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={logo}
              alt=""
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-xl object-cover shadow-sm"
            />
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-tight text-foreground">
                {identity.appName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {pick(identity.subtitle, identity.subtitleHi, identity.subtitleBn)}
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full px-3 font-semibold"
              aria-label={t("language")}
              onClick={() => setLang(lang === "en" ? "hi" : lang === "hi" ? "bn" : "en")}
            >
              {lang === "en" ? "हिन्दी" : lang === "hi" ? "বাংলা" : "English"}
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
                  <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                    {user.email}
                  </DropdownMenuLabel>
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

      <main className="flex-1 pb-10">{children}</main>

      {!hideFooter ? (
        <footer className="border-t border-border/70 py-6 text-center text-sm text-muted-foreground">
          {identity.appName} · {pick(general.footerEn, general.footerHi, general.footerBn)}
        </footer>
      ) : null}
    </div>
  );
}
