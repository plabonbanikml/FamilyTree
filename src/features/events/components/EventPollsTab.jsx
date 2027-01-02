"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  castPollVote,
  formatLocalizedNumber,
} from "@/features/events/utils/events";

export function EventPollsTab({
  polls,
  meId,
  locale,
  pollQuestion,
  onPollQuestionChange,
  pollOptions,
  onPollOptionsChange,
  onAddPoll,
  onUpdate,
  onPersist,
  canManage = false,
}) {
  const t = useTranslations("Events");

  return (
    <div className="space-y-4">
      {canManage && (
        <form
          onSubmit={onAddPoll}
          className="grid gap-2.5 rounded-2xl border border-border bg-surface p-5 shadow-2xs"
        >
          <h2 className="text-sm font-bold text-foreground">{t("createPoll")}</h2>
          <Input
            value={pollQuestion}
            onChange={(e) => onPollQuestionChange(e.target.value)}
            placeholder={t("pollQuestion")}
            aria-label={t("pollQuestion")}
            className="rounded-xl text-xs"
          />
          <Input
            value={pollOptions}
            onChange={(e) => onPollOptionsChange(e.target.value)}
            placeholder={t("pollOptionsHint")}
            aria-label={t("pollOptionsHint")}
            className="rounded-xl text-xs"
          />
          <Button type="submit" size="sm" className="justify-self-end rounded-xl text-xs">
            {t("createPoll")}
          </Button>
        </form>
      )}
      {polls.map((poll) => {
        const voterIds = Array.isArray(poll.voterIds) ? poll.voterIds : [];
        const total = voterIds.length;
        const hasVoted = voterIds.includes(meId);
        return (
          <section
            key={poll.id}
            className="rounded-2xl border border-border bg-surface p-5 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">
                {poll.question}
              </h2>
              {canManage && !poll.closed && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onUpdate({
                      polls: polls.map((item) =>
                        item.id === poll.id ? { ...item, closed: true } : item
                      ),
                    });
                    onPersist?.({ action: "closePoll", pollId: poll.id });
                  }}
                  className="rounded-xl text-xs"
                >
                  {t("closePoll")}
                </Button>
              )}
            </div>
            {poll.options.map((option) => {
              const votes = Array.isArray(option.votes)
                ? option.votes.length
                : 0;
              const pct = total ? Math.round((votes / total) * 100) : 0;
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={poll.closed || hasVoted}
                  onClick={() => {
                    onUpdate({
                      polls: polls.map((item) =>
                        item.id === poll.id
                          ? { ...item, ...castPollVote(item, option.id, meId) }
                          : item
                      ),
                    });
                    onPersist?.({
                      action: "votePoll",
                      pollId: poll.id,
                      optionId: option.id,
                    });
                  }}
                  className="mt-3 block w-full rounded-xl border border-border p-3 text-left transition hover:border-primary/40 disabled:cursor-default"
                >
                  <span className="flex justify-between text-xs font-medium text-foreground">
                    <span>{option.label}</span>
                    <span className="tabular-nums">
                      {formatLocalizedNumber(pct, locale)}%
                    </span>
                  </span>
                  <Progress value={pct} className="mt-2" />
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {t("votes", { count: formatLocalizedNumber(votes, locale) })}
                  </span>
                </button>
              );
            })}
            <p className="mt-2.5 text-[11px] text-muted-foreground">
              {poll.closed
                ? t("pollClosed")
                : hasVoted
                  ? t("alreadyVoted")
                  : t("voteOnce")}
            </p>
          </section>
        );
      })}
    </div>
  );
}
