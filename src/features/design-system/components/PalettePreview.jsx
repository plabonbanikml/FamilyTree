import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { StatusBadge } from "@/components/shared/StatusBadge";

const PALETTE = [
  {
    label: "Warm canvas",
    token: "background",
    style: "bg-background",
    light: "#FAF8F5",
    dark: "#18141C",
  },
  {
    label: "Surface",
    token: "surface",
    style: "bg-surface",
    light: "#FFFFFF",
    dark: "#241E29",
  },
  {
    label: "Soft neutral",
    token: "secondary-surface",
    style: "bg-secondary-surface",
    light: "#F3F0EC",
    dark: "#302837",
  },
  {
    label: "Heirloom plum",
    token: "primary",
    style: "bg-primary",
    light: "#67466F",
    dark: "#C4A4D0",
  },
  {
    label: "Soft plum",
    token: "primary-soft",
    style: "bg-primary-soft",
    light: "#F2EAF4",
    dark: "#382C40",
  },
  {
    label: "Antique gold",
    token: "brand-accent",
    style: "bg-brand-accent",
    light: "#C49A6C",
    dark: "#C49A6C",
  },
];

export function PalettePreview() {
  return (
    <PreviewSection
      id="colors"
      title="Color with a quiet confidence"
      description="Warm neutrals make room for family stories. Plum guides interaction; a small touch of gold adds warmth."
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {PALETTE.map(({ label, token, style, light, dark }) => (
          <div
            key={token}
            className="overflow-hidden rounded-lg border bg-surface"
          >
            <div className={`h-24 border-b ${style}`} />
            <div className="space-y-1 p-3">
              <h3 className="text-nav font-semibold">{label}</h3>
              <p className="text-caption text-muted-foreground">
                <span className="dark:hidden">{light}</span>
                <span className="hidden dark:inline">{dark}</span>
              </p>
              <code className="block break-all text-timestamp text-muted-foreground">
                --{token}
              </code>
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border bg-surface p-6">
          <h3 className="mb-4 text-card-heading font-semibold">
            Meaning beyond color
          </h3>
          <div className="flex flex-wrap gap-3">
            {["success", "warning", "danger", "emergency", "information"].map(
              (status) => (
                <StatusBadge key={status} status={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </StatusBadge>
              ),
            )}
          </div>
          <p className="mt-4 text-muted-foreground">
            Every status has a readable label and a distinct icon.
          </p>
        </div>
        <div className="rounded-lg border bg-brand-accent-soft p-6">
          <div aria-hidden="true" className="mb-4 h-1 w-10 bg-brand-accent" />
          <h3 className="text-card-heading font-semibold text-brand-accent-foreground">
            A little warmth goes a long way.
          </h3>
          <p className="mt-3 text-brand-accent-foreground">
            Gold is decorative. This text uses the stronger
            brand-accent-foreground token for readability.
          </p>
        </div>
      </div>
    </PreviewSection>
  );
}
