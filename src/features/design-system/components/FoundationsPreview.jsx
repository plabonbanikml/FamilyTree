import {
  Heart,
  UsersRound,
  Network,
  CalendarDays,
  MessageCircle,
  ShieldCheck,
  Bell,
  Search,
} from "lucide-react";
import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { Separator } from "@/components/ui/separator";

const SPACING = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];
const ICONS = [
  { icon: Heart, name: "Heart" },
  { icon: UsersRound, name: "Family" },
  { icon: Network, name: "Tree" },
  { icon: CalendarDays, name: "Events" },
  { icon: MessageCircle, name: "Message" },
  { icon: ShieldCheck, name: "Privacy" },
  { icon: Bell, name: "Notification" },
  { icon: Search, name: "Search" },
];

export function FoundationsPreview() {
  return (
    <PreviewSection
      id="foundations"
      title="The details that hold it together"
      description="A 4px rhythm, restrained elevation, and consistent outline icons keep the experience calm and coherent."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-surface p-6">
          <h3 className="mb-6 text-card-heading font-semibold">
            Spacing rhythm
          </h3>
          <div className="flex flex-wrap items-end gap-4">
            {SPACING.map((space) => (
              <div key={space} className="flex flex-col items-center gap-2">
                <div
                  className="w-4 rounded-sm bg-primary-soft"
                  style={{ height: `${space / 16}rem` }}
                />
                <span className="text-caption text-muted-foreground">
                  {space}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-caption text-muted-foreground">
            Values shown in px; implementations use rem.
          </p>
        </div>
        <div className="rounded-lg border bg-surface p-6">
          <h3 className="mb-6 text-card-heading font-semibold">
            Shape & elevation
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              {
                name: "Control · 8",
                radius: "var(--radius-button)",
                shadow: "var(--elevation-none)",
              },
              {
                name: "Card · 12",
                radius: "var(--radius-card)",
                shadow: "var(--elevation-small)",
              },
              {
                name: "Menu · 8",
                radius: "var(--radius-dropdown)",
                shadow: "var(--elevation-medium)",
              },
              {
                name: "Modal · 16",
                radius: "var(--radius-modal)",
                shadow: "var(--elevation-large)",
              },
            ].map(({ name, radius, shadow }) => (
              <div
                key={name}
                className="flex min-h-24 items-center justify-center border bg-surface p-3 text-center text-caption"
                style={{ borderRadius: radius, boxShadow: shadow }}
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-lg border bg-surface p-6">
        <h3 className="mb-6 text-card-heading font-semibold">
          One icon family
        </h3>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-8">
          {ICONS.map(({ icon: Icon, name }) => (
            <div key={name} className="flex flex-col items-center gap-3">
              <Icon aria-hidden="true" className="size-5 text-primary" />
              <span className="text-caption text-muted-foreground">{name}</span>
            </div>
          ))}
        </div>
        <Separator className="my-6" />
        <div className="flex flex-wrap items-center gap-6">
          <Heart aria-hidden="true" className="size-4" />
          <Heart aria-hidden="true" className="size-5" />
          <Heart aria-hidden="true" className="size-6" />
          <p className="text-nav text-muted-foreground">
            16, 20, 24px · 1.75px stroke · Lucide
          </p>
        </div>
      </div>
      <p className="text-nav text-muted-foreground">
        Transitions use 150, 200, or 250ms. Reduced-motion preferences disable
        nonessential movement. Layout breakpoints: 640, 768, 1024, 1280, and
        1536px.
      </p>
    </PreviewSection>
  );
}
