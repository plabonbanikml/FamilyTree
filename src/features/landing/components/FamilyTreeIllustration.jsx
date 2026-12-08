"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Sparkles } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LANDING_TREE_NODES } from "@/features/landing/content";

const GENERATION_FILTERS = ["all", 1, 2, 3, 4];
const SIBLING_X = [235, 540, 685, 830, 975, 1120];

export function FamilyTreeIllustration() {
  const t = useTranslations("Landing.tree");
  const format = useFormatter();
  const [selectedId, setSelectedId] = useState("humayun");
  const [generationFilter, setGenerationFilter] = useState("all");

  const selectedMember = LANDING_TREE_NODES.find((node) => node.id === selectedId) || LANDING_TREE_NODES[0];
  const connectedIds = new Set([selectedMember.id, ...selectedMember.relatedIds]);
  const relatedMembers = LANDING_TREE_NODES.filter((node) => selectedMember.relatedIds.includes(node.id));

  function handleGenerationChange(gen) {
    setGenerationFilter(gen);
    if (gen !== "all" && selectedMember.generation !== gen) {
      const preferredId = gen === 1 ? "ajimuddin" : gen === 3 ? "humayun" : null;
      const firstInGen =
        (preferredId && LANDING_TREE_NODES.find((node) => node.id === preferredId)) ||
        LANDING_TREE_NODES.find((node) => node.generation === gen);
      if (firstInGen) setSelectedId(firstInGen.id);
    }
  }

  return (
    <figure className="min-w-0 text-left" aria-label={t("ariaLabel")}>
      <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-secondary-surface/60 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-2 rounded-full bg-brand-accent" aria-hidden="true" />
            <span className="text-caption font-semibold text-primary">{t("eyebrow")}</span>
            <span className="rounded-full border bg-card px-2.5 py-0.5 text-timestamp text-muted-foreground">
              {t("generations")}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("filterLabel")}>
            {GENERATION_FILTERS.map((gen) => {
              const active = generationFilter === gen;
              return (
                <button
                  key={String(gen)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleGenerationChange(gen)}
                  className={`min-h-8 rounded-full px-3 text-timestamp font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {gen === "all" ? t("filterAll") : t("filterGen", { count: format.number(gen) })}
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full overflow-x-auto bg-background">
          <div className="relative mx-auto h-[524px] w-[1200px]">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1] h-full w-full text-[#C8BCCB] dark:text-primary/45"
              viewBox="0 0 1200 524"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {/* Gen 1 -> Gen 2: Ajimuddin & Fatema -> Faizur Rahman */}
              <path d="M 390 63 H 450 M 420 63 V 138" />
              <circle cx="420" cy="63" r="4" fill="currentColor" stroke="none" />

              {/* Gen 1 -> Gen 2: Abul Hossain & Khairunnesa -> Aysha Foyez */}
              <path d="M 750 63 H 810 M 780 63 V 138" />
              <circle cx="780" cy="63" r="4" fill="currentColor" stroke="none" />

              {/* Gen 2 -> Gen 3: Faizur & Aysha -> 6 children bracket */}
              <path d="M 480 189 H 720 M 600 189 V 248 M 235 248 H 1120" />
              <circle cx="600" cy="189" r="4" fill="currentColor" stroke="none" />
              {SIBLING_X.map((x) => (
                <path key={x} d={`M ${x} 248 V 264`} />
              ))}

              {/* Gen 3: Gultekin <-> Humayun (dashed former marriage with // divorce marker) */}
              <path d="M 135 315 H 175" strokeDasharray="5 4" />
              <rect x="145" y="305" width="20" height="20" rx="10" fill="var(--background)" stroke="none" />
              <path d="M 151 321 L 155 309 M 156 321 L 160 309" strokeWidth="2" />

              {/* Gen 3: Humayun <-> Shawon (solid marriage line) */}
              <path d="M 295 315 H 330" />

              {/* Gen 3 -> Gen 4: strictly from midpoint of Gultekin-Humayun dashed line to Nuhash */}
              <path d="M 155 325 V 406" />
              <circle cx="155" cy="325" r="3.5" fill="currentColor" stroke="none" />
            </svg>

            {LANDING_TREE_NODES.map((member) => {
              const isSelected = member.id === selectedMember.id;
              const isConnected = connectedIds.has(member.id);
              const matchesFilter = generationFilter === "all" || member.generation === generationFilter;
              const dimmed = !matchesFilter || (generationFilter === "all" && !isConnected);
              const memberName = t(`members.${member.id}.name`);
              const memberRole = t(`members.${member.id}.role`);

              return (
                <button
                  key={member.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(member.id)}
                  style={{ left: `${member.x}px`, top: `${member.y}px` }}
                  className={`group absolute z-10 flex w-[120px] -translate-x-1/2 flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-all duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
                    isSelected
                      ? "scale-[1.03] border-primary bg-primary-soft shadow-md ring-2 ring-primary/35"
                      : "bg-card shadow-sm hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                  } ${dimmed ? "opacity-45" : "opacity-100"}`}
                >
                  <Avatar className="size-11 ring-2 ring-background" aria-hidden="true">
                    <AvatarImage src={member.portrait} alt="" className="object-cover object-top" />
                    <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">
                      {member.initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="mt-1.5 w-full truncate text-[0.74rem] leading-snug font-semibold text-foreground">
                    {memberName}
                  </span>
                  <span className="mt-0.5 w-full truncate text-[0.68rem] leading-tight text-muted-foreground">
                    {memberRole}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t bg-card px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5 sm:items-center">
              <Image
                src={selectedMember.portrait}
                alt={t(`members.${selectedMember.id}.name`)}
                width={64}
                height={64}
                className="size-14 shrink-0 rounded-full border-2 border-primary/30 object-cover object-top sm:size-16"
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-card-heading font-bold text-foreground">
                    {t(`members.${selectedMember.id}.name`)}
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-timestamp font-medium text-primary">
                    {t(`members.${selectedMember.id}.role`)} · {t("filterGen", { count: format.number(selectedMember.generation) })}
                  </span>
                </div>
                <p className="max-w-2xl text-caption text-muted-foreground">
                  {t(`members.${selectedMember.id}.bio`)}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 lg:items-end">
              <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                <span className="inline-flex items-center gap-1 text-timestamp font-medium text-muted-foreground">
                  <Sparkles aria-hidden="true" className="size-3.5 text-brand-accent-foreground" />
                  {t("connectedTo")}
                </span>
                {relatedMembers.slice(0, 4).map((relative) => (
                  <button
                    key={relative.id}
                    type="button"
                    onClick={() => {
                      setGenerationFilter("all");
                      setSelectedId(relative.id);
                    }}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-full border bg-secondary-surface px-2.5 py-1 text-timestamp font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft"
                  >
                    <Image
                      src={relative.portrait}
                      alt=""
                      width={18}
                      height={18}
                      className="size-4.5 rounded-full object-cover object-top"
                    />
                    <span>{t(`members.${relative.id}.shortName`)}</span>
                  </button>
                ))}
              </div>

              <Button asChild size="sm" variant="outline" className="w-fit">
                <Link href="/family-tree">
                  {t("tryTree")}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-caption text-muted-foreground">
        {t("caption")} · {t("interactiveHint")}
      </figcaption>
    </figure>
  );
}
