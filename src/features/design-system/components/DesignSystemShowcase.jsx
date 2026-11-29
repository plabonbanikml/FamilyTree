import Link from "next/link";
import { ShieldCheck, Heart, Network } from "lucide-react";
import { Brand } from "@/components/shared/Brand";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { PalettePreview } from "@/features/design-system/components/PalettePreview";
import { TypographyPreview } from "@/features/design-system/components/TypographyPreview";
import { ControlsPreview } from "@/features/design-system/components/ControlsPreview";
import { FeedbackPreview } from "@/features/design-system/components/FeedbackPreview";
import { OverlayPreview } from "@/features/design-system/components/OverlayPreview";
import { LayoutPreview } from "@/features/design-system/components/LayoutPreview";
import { FoundationsPreview } from "@/features/design-system/components/FoundationsPreview";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "components", label: "Components" },
  { id: "feedback", label: "Feedback & states" },
  { id: "overlays", label: "Overlays" },
  { id: "layouts", label: "Layouts" },
  { id: "foundations", label: "Spacing & details" },
];

export function DesignSystemShowcase() {
  return (
    <>
      <header className="border-b bg-surface">
        <div className="mx-auto flex max-w-[var(--content-max-width)] flex-wrap items-center justify-between gap-4 px-4 py-4 md:px-6 lg:px-8">
          <Brand />
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="secondary">Working draft</Badge>
            <ThemeSwitcher />
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <div className="content-container grid items-start gap-10 xl:grid-cols-[11rem_minmax(0,1fr)]">
        <aside className="hidden xl:sticky xl:top-8 xl:block">
          <p className="mb-4 px-3 text-caption font-medium text-muted-foreground">
            DESIGN FOUNDATION
          </p>
          <nav
            aria-label="Design system sections"
            className="flex flex-col gap-1"
          >
            {SECTIONS.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="flex min-h-11 items-center rounded-md px-3 text-nav text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-8 border-t px-3 pt-6 text-caption text-muted-foreground">
            <p>Modern Heirloom</p>
            <p className="mt-1">FamilyTree · v0.1</p>
          </div>
        </aside>
        <main id="main-content" className="min-w-0 space-y-12 pb-12">
          <section
            id="overview"
            className="preview-section space-y-8"
            aria-label="Modern Heirloom overview"
          >
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/">FamilyTree</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Design system</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <PageHeader
              title="Modern Heirloom"
              eyebrow="THE FAMILYTREE DESIGN SYSTEM"
              description="A modern, private family platform. Warm by nature. Thoughtful in every detail."
            />
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <div className="flex flex-col justify-between rounded-lg border bg-surface p-6 sm:p-8">
                <div>
                  <div
                    className="mb-6 h-1 w-12 bg-brand-accent"
                    aria-hidden="true"
                  />
                  <h2 className="text-hero font-bold">
                    Built around
                    <br />
                    belonging.
                  </h2>
                  <p className="mt-6 max-w-md text-muted-foreground">
                    The foundation for a place where generations connect,
                    memories stay close, and everyday care feels a little
                    easier.
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-nav text-primary">
                  <span className="flex items-center gap-2">
                    <ShieldCheck aria-hidden="true" className="size-5" />
                    Private
                  </span>
                  <span className="flex items-center gap-2">
                    <Heart aria-hidden="true" className="size-5" />
                    Warm
                  </span>
                  <span className="flex items-center gap-2">
                    <Network aria-hidden="true" className="size-5" />
                    Connected
                  </span>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-lg border bg-primary-soft p-6 sm:p-8">
                <div>
                  <Badge
                    variant="outline"
                    className="border-primary text-primary"
                  >
                    The design in a sentence
                  </Badge>
                  <p className="mt-8 text-section font-semibold text-primary">
                    Familiar enough to feel like home.
                    <br />
                    <span className="mt-3 block">
                      Clear enough to make life simpler.
                    </span>
                  </p>
                </div>
                <div className="mt-10">
                  <div
                    className="mb-3 flex h-3 overflow-hidden rounded-sm"
                    aria-label="Approximate color balance: 80 percent neutral, 15 percent plum, 5 percent gold"
                  >
                    <div className="w-4/5 bg-surface" />
                    <div className="w-[15%] bg-primary" />
                    <div className="w-[5%] bg-brand-accent" />
                  </div>
                  <p className="text-caption text-muted-foreground">
                    Neutral first. Plum for purpose. Gold, sparingly.
                  </p>
                </div>
              </div>
            </div>
            <p className="text-nav text-muted-foreground">
              Interactive foundation preview · All family content is fictional ·
              CSE3422 Software Engineering Lab
            </p>
            <nav
              aria-label="Jump to section"
              className="flex flex-wrap gap-2 xl:hidden"
            >
              {SECTIONS.slice(1).map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="inline-flex min-h-11 items-center rounded-md border bg-surface px-3 text-nav hover:bg-accent"
                >
                  {label}
                </a>
              ))}
            </nav>
          </section>
          <PalettePreview />
          <TypographyPreview />
          <ControlsPreview />
          <FeedbackPreview />
          <OverlayPreview />
          <LayoutPreview />
          <FoundationsPreview />
          <footer className="space-y-2 border-t pt-8 text-caption text-muted-foreground">
            <p>Modern Heirloom · FamilyTree UI foundation</p>
            <p>
              This temporary showcase must be removed or access-restricted
              before public production deployment.
            </p>
            <Link
              className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
              href="/"
            >
              Back to the homepage
            </Link>
          </footer>
        </main>
      </div>
    </>
  );
}
