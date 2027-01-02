"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  contributionTotal,
  expenseTotal,
} from "@/features/events/utils/events";

export function EventFinanceTab({
  budget,
  expenses,
  contributions,
  expense,
  onExpenseChange,
  onAddExpense,
  contribution,
  onContributionChange,
  onAddContribution,
  money,
  onUpdate,
  onPersist,
  canManage = false,
}) {
  const t = useTranslations("Events");

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("budget")}
        </h2>
        <p className="mt-2 text-2xl font-bold text-foreground">
          {money(budget || 0)}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("spent")} {money(expenseTotal({ expenses }))} · {t("remaining")}{" "}
          {money(Math.max(0, (budget || 0) - expenseTotal({ expenses })))}
        </p>
        <Progress
          value={
            budget
              ? Math.min(100, (expenseTotal({ expenses }) / budget) * 100)
              : 0
          }
          className="mt-3"
        />
        {canManage && (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const nextBudget = Number(e.currentTarget.elements.budget.value);
                if (nextBudget >= 0) {
                  onUpdate({ budget: nextBudget });
                  onPersist?.({ action: "updateBudget", budget: nextBudget });
                }
              }}
              className="mt-4 flex gap-2"
            >
              <Input
                name="budget"
                type="number"
                min="0"
                defaultValue={budget || 0}
                aria-label={t("estimatedBudget")}
                className="rounded-xl text-xs"
              />
              <Button type="submit" variant="outline" className="rounded-xl text-xs">
                {t("save")}
              </Button>
            </form>
            <form
              onSubmit={onAddExpense}
              className="mt-3 grid gap-2 sm:grid-cols-[1fr_8.5rem_auto]"
            >
              <Input
                value={expense.name}
                onChange={(e) =>
                  onExpenseChange({ ...expense, name: e.target.value })
                }
                placeholder={t("expenseName")}
                aria-label={t("expenseName")}
                className="rounded-xl text-xs"
              />
              <Input
                type="number"
                min="1"
                value={expense.amount}
                onChange={(e) =>
                  onExpenseChange({ ...expense, amount: e.target.value })
                }
                placeholder={t("amountBdt")}
                aria-label={t("amountBdt")}
                className="rounded-xl text-xs"
              />
              <Button
                type="submit"
                size="icon"
                className="rounded-xl"
                aria-label={t("addExpense")}
              >
                <Plus aria-hidden="true" className="size-4" />
              </Button>
            </form>
          </>
        )}
        <ul className="mt-3 divide-y divide-border">
          {expenses.map((item) => (
            <li key={item.id} className="flex justify-between gap-2 py-2 text-xs">
              <span>
                {item.name}
                <small className="block text-[11px] text-muted-foreground">
                  {t(`paymentStates.${item.status || "pending"}`)}
                </small>
              </span>
              <span className="font-semibold tabular-nums">
                {money(item.amount)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
        <h2 className="text-card-heading font-semibold text-foreground">
          {t("contributions")}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("contributionTotal")} {money(contributionTotal({ contributions }))}
        </p>
        {canManage && (
          <form onSubmit={onAddContribution} className="mt-4 flex gap-2">
            <Input
              type="number"
              min="1"
              value={contribution}
              onChange={(e) => onContributionChange(e.target.value)}
              placeholder={t("amountBdt")}
              aria-label={t("amountBdt")}
              className="rounded-xl text-xs"
            />
            <Button type="submit" className="rounded-xl text-xs">
              {t("recordContribution")}
            </Button>
          </form>
        )}
        <ul className="mt-3 divide-y divide-border">
          {contributions.map((item, i) => (
            <li
              key={item.id || `${item.memberName}-${i}`}
              className="flex justify-between py-2 text-xs"
            >
              <span>
                {item.memberName || t("you")} ·{" "}
                {t(`paymentStates.${item.status || "pending"}`)}
              </span>
              <span className="font-semibold tabular-nums">
                {money(item.amount)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
