import { SectionHeader } from "@/components/shared/SectionHeader";

export function PreviewSection({ id, title, description, children }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="preview-section min-w-0 space-y-6 border-t pt-10"
    >
      <SectionHeader
        id={`${id}-title`}
        title={title}
        description={description}
      />
      {children}
    </section>
  );
}
