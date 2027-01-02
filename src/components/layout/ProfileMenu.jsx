"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import {
  Languages,
  LogOut,
  Settings,
  Shield,
  Sun,
  UserRound,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { navigateToLocale } from "@/i18n/changeLocale";
import { authClient } from "@/features/auth/authClient";
import { subscribeToProfileUpdates } from "@/features/profile/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const subscribe = () => () => {};

export function ProfileMenu() {
  const t = useTranslations("Shell");
  const themeText = useTranslations("Theme");
  const languageText = useTranslations("Language");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const { data: session, isPending } = authClient.useSession();
  const [updatedProfile, setUpdatedProfile] = useState(null);
  const [fetchedAvatar, setFetchedAvatar] = useState({ userId: null, url: null });
  const [open, setOpen] = useState(false);

  const sessionUserId = session?.user?.id || null;
  const sessionUserImage = session?.user?.image || null;

  useEffect(
    () => subscribeToProfileUpdates((event) => setUpdatedProfile(event.detail)),
    []
  );

  useEffect(() => {
    if (!sessionUserId || sessionUserImage) return undefined;
    const controller = new AbortController();
    fetch("/api/profile", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted) {
          setFetchedAvatar({
            userId: sessionUserId,
            url: data?.images?.avatar || null,
          });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [sessionUserId, sessionUserImage]);

  const waitingForFallbackAvatar = Boolean(
    sessionUserId &&
      !sessionUserImage &&
      updatedProfile?.id !== sessionUserId &&
      fetchedAvatar.userId !== sessionUserId
  );

  if (!mounted || isPending || waitingForFallbackAvatar) {
    return (
      <span
        aria-hidden="true"
        className="inline-block size-9 shrink-0 animate-pulse rounded-full bg-secondary-surface"
      />
    );
  }

  const realUser = session?.user || null;
  if (!realUser) return null;

  const name =
    (updatedProfile?.id === realUser.id && updatedProfile.name
      ? updatedProfile.name
      : realUser.name) ||
    realUser.email?.split("@")[0] ||
    "";
  const avatarSrc =
    updatedProfile?.id === realUser.id && updatedProfile.avatar !== undefined
      ? updatedProfile.avatar
      : realUser.image ||
        (fetchedAvatar.userId === realUser.id ? fetchedAvatar.url : null);
  const secondary = realUser.email || "";
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => Array.from(part)[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?";

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("profileMenu")}
        >
          <Avatar className="size-9">
            {avatarSrc && (
              <AvatarImage src={avatarSrc} alt={name} className="object-cover" />
            )}
            <AvatarFallback
              delayMs={avatarSrc ? 250 : 0}
              className="bg-primary-soft text-caption font-semibold text-primary"
            >
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <span
            className="block text-nav font-semibold"
            lang={/[\u0980-\u09ff]/.test(name) ? "bn" : "en"}
          >
            {name}
          </span>
          <span
            className="block truncate text-caption font-normal text-muted-foreground"
            lang="en"
          >
            {secondary}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserRound aria-hidden="true" className="size-4" />
            {t("myProfile")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings aria-hidden="true" className="size-4" />
            {t("accountSettings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/privacy-security">
            <Shield aria-hidden="true" className="size-4" />
            {t("privacySecurity")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        {/* Inline 1-click Appearance selector (no hover-gap submenu) */}
        <div className="space-y-1.5 px-2 py-1.5">
          <p className="flex items-center gap-1.5 text-[0.72rem] font-medium text-muted-foreground">
            <Sun aria-hidden="true" className="size-3.5" />
            {themeText("appearance")}
          </p>
          <div className="grid grid-cols-3 gap-1">
            {["light", "dark", "system"].map((value) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTheme(value);
                    setOpen(false);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-[0.7rem] font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary-surface text-foreground hover:bg-hover"
                  }`}
                >
                  {themeText(value)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline 1-click Language selector (no hover-gap submenu) */}
        <div className="space-y-1.5 px-2 py-1.5">
          <p className="flex items-center gap-1.5 text-[0.72rem] font-medium text-muted-foreground">
            <Languages aria-hidden="true" className="size-3.5" />
            {languageText("label")}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {[
              { code: "en", label: "English", lang: "en" },
              { code: "bn", label: "বাংলা", lang: "bn" },
            ].map((entry) => {
              const active = locale === entry.code;
              return (
                <button
                  key={entry.code}
                  type="button"
                  lang={entry.lang}
                  aria-pressed={active}
                  onClick={() => {
                    setOpen(false);
                    if (entry.code !== locale) {
                      navigateToLocale(entry.code, pathname);
                    }
                  }}
                  className={`rounded-lg px-2 py-1.5 text-[0.72rem] font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary-surface text-foreground hover:bg-hover"
                  }`}
                >
                  {entry.label}
                </button>
              );
            })}
          </div>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={async () => {
            const result = await authClient.signOut();
            if (!result.error) {
              router.push("/login");
              router.refresh();
            }
          }}
        >
          <LogOut aria-hidden="true" className="size-4" />
          {t("logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
