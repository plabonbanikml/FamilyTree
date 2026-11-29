import { PreviewSection } from "@/features/design-system/components/PreviewSection";
import { BENGALI_SAMPLE } from "@/mocks/designSystem";

const SCALE = [
  ["Hero", "48 / 700", "text-hero font-bold"],
  ["Page", "28 / 700", "text-page font-bold"],
  ["Section", "22 / 600", "text-section font-semibold"],
  ["Card", "18 / 600", "text-card-heading font-semibold"],
  ["Body · post · chat · input", "16 / 400", "text-body"],
  ["Navigation", "15 / 500", "text-nav font-medium"],
  ["Button", "15 / 600", "text-nav font-semibold"],
  ["Caption", "13 / 400", "text-caption"],
  ["Timestamp", "12 / 400", "text-timestamp"],
];

export function TypographyPreview() {
  return (
    <PreviewSection
      id="typography"
      title="Familiar, in every word"
      description="System typography for English. Bundled Noto Sans Bengali for Bangla. Natural spacing and a clear, readable hierarchy."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-surface p-4 sm:p-6">
          {SCALE.map(([name, size, className]) => (
            <div key={name} className="border-b py-4 last:border-0">
              <div className="mb-2 flex flex-wrap justify-between gap-2 text-caption text-muted-foreground">
                <span>{name}</span>
                <span>{size}</span>
              </div>
              <p className={className}>Our story, together.</p>
            </div>
          ))}
        </div>
        <div className="space-y-6">
          <article className="rounded-lg border bg-surface p-6">
            <p className="mb-4 text-caption font-medium text-primary">
              ENGLISH · 1.5 LINE HEIGHT
            </p>
            <h3 className="text-section font-semibold">
              The everyday is worth remembering.
            </h3>
            <p className="mt-4">
              A familiar recipe. A story told over tea. The people who make a
              place feel like home. Keep the moments that matter close.
            </p>
            <p className="mt-4 text-caption text-muted-foreground">
              Fictional family content · Typography sample
            </p>
          </article>
          <article className="rounded-lg border bg-surface p-6">
            <p className="mb-4 text-caption font-medium text-primary">
              বাংলা · 1.7 LINE HEIGHT
            </p>
            <div lang="bn">
              <h3 className="text-section font-semibold">
                আমাদের পরিবার, আমাদের গল্প
              </h3>
              <p className="mt-4">{BENGALI_SAMPLE}</p>
              <p className="mt-4">
                স্মৃতি, ভালোবাসা এবং আন্তরিকতার বন্ধনে সবাইকে কাছে রাখার একটি
                ব্যক্তিগত জায়গা।
              </p>
            </div>
          </article>
          <p className="text-caption text-muted-foreground">
            Hero, page, and section headings scale down on smaller screens. Text
            uses rem units and respects browser zoom.
          </p>
        </div>
      </div>
    </PreviewSection>
  );
}
