"use client";

import { useFormatter, useTranslations } from "next-intl";
import { MessagesSquare, UserMinus, Users } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FriendCard } from "@/features/friends/components/FriendCard";

export function MyFriendsSection({
  friends,
  hasFriends,
  busyId,
  onRemove,
}) {
  const t = useTranslations("Friends");
  const nav = useTranslations("AppNav");
  const format = useFormatter();

  return (
    <section className="space-y-3.5">
      <h2 className="flex items-center gap-2 text-section font-semibold tracking-tight text-foreground">
        <Users aria-hidden="true" className="size-5 text-primary" />
        {t("tabs.myFriends", { count: format.number(friends.length) })}
      </h2>

      {friends.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {friends.map((friend) => (
            <FriendCard
              key={friend.connectionId}
              person={friend}
              subtitle={t("pointsLabel", {
                points: format.number(friend.points ?? 70),
              })}
            >
              <div className="mt-3.5 flex gap-1.5">
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="h-9 min-w-0 flex-1 rounded-xl px-2 text-caption whitespace-nowrap"
                >
                  <Link
                    href={`/messages?userId=${encodeURIComponent(friend.userId)}`}
                    className="inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <MessagesSquare
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                    <span className="truncate">{nav("messages")}</span>
                  </Link>
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={busyId === friend.connectionId}
                      className="size-9 shrink-0 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={t("removeFriend", { name: friend.name })}
                    >
                      <UserMinus aria-hidden="true" className="size-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        {t("removeFriendTitle", { name: friend.name })}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t("removeFriendDescription")}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={() => onRemove(friend)}
                      >
                        {t("removeAction")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </FriendCard>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-caption text-muted-foreground">
          {hasFriends ? t("noMatches") : t("noFriends")}
        </div>
      )}
    </section>
  );
}
