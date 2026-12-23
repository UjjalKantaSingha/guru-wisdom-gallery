import { Link } from "@tanstack/react-router";
import { Brush, Copy, Facebook, Heart, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFavorites } from "@/hooks/use-favorites";
import { useSettings } from "@/hooks/use-settings";
import type { Category, Quote } from "@/lib/data";
import { usePrefs } from "@/lib/prefs";
import { facebookUrl, shareOrCopy, whatsappUrl } from "@/lib/share";
import { cn } from "@/lib/utils";

export function QuoteCard({
  quote,
  categories,
  variant = "card",
  className,
}: {
  quote: Quote;
  categories?: Category[];
  variant?: "card" | "feature";
  className?: string;
}) {
  const { identity } = useSettings();
  const { t, pick } = usePrefs();
  const { isFavorite, toggle } = useFavorites();
  const text = pick(quote.text_en, quote.text_hi);
  const guru = pick(identity.guruName, identity.guruNameHi);
  const category = categories?.find((c) => c.id === quote.category_id);
  const fav = isFavorite(quote.id);
  const feature = variant === "feature";
  const shareText = `\u201C${text}\u201D\n\u2014 ${guru}\n\n${identity.appName}`;

  async function share() {
    const r = await shareOrCopy(shareText, identity.appName);
    if (r === "copied") toast.success(t("copied"));
    if (r === "failed") toast.error(t("shareFailed"));
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareText);
      toast.success(t("copied"));
    } catch {
      toast.error(t("shareFailed"));
    }
  }

  const iconBtn = feature
    ? "rounded-full text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
    : "rounded-full text-muted-foreground hover:text-primary";

  return (
    <article
      className={cn(
        "relative flex flex-col overflow-hidden p-6",
        feature ? "bg-sacred rounded-[calc(var(--radius)+10px)] shadow-card sm:p-10" : "card-sacred",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "font-display text-6xl leading-none",
          feature ? "text-primary-foreground/50" : "text-gold",
        )}
      >
        {"\u201C"}
      </span>
      <blockquote
        className={cn(
          "-mt-4 flex-1 font-display font-medium leading-snug",
          feature ? "text-2xl sm:text-4xl" : "text-xl sm:text-2xl",
        )}
      >
        {text}
      </blockquote>
      <p className={cn("mt-4 text-sm font-medium", feature ? "text-primary-foreground/85" : "text-primary")}>
        {"\u2014"} {guru}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2">
        {category ? (
          <span
            className={cn(
              "truncate rounded-full px-3 py-1 text-xs font-medium",
              feature ? "bg-primary-foreground/15" : "bg-secondary text-secondary-foreground",
            )}
          >
            {pick(category.name_en, category.name_hi)}
          </span>
        ) : (
          <span />
        )}
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            className={iconBtn}
            aria-label={fav ? t("removeFavorite") : t("addFavorite")}
            aria-pressed={fav}
            onClick={() => toggle(quote.id)}
          >
            <Heart className={fav ? "fill-current" : ""} />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className={iconBtn} aria-label={t("share")}>
                <Share2 />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => void share()}>
                <Share2 /> {t("shareVia")}
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={whatsappUrl(shareText)} target="_blank" rel="noreferrer">
                  <MessageCircle /> {t("whatsapp")}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => window.open(facebookUrl(window.location.origin, shareText), "_blank", "noopener")}
              >
                <Facebook /> {t("facebook")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void copy()}>
                <Copy /> {t("copy")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button asChild variant="ghost" size="icon" className={iconBtn} aria-label={t("makePoster")}>
            <Link to="/poster" search={{ quote: quote.id }}>
              <Brush />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
