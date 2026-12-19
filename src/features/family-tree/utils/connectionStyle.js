// Keep connector patterns consistent between the canvas and its minimap.
// Color is supplied by semantic theme tokens so both themes remain readable.
const DASH_PATTERNS = {
  parent: undefined,
  adoptiveParent: "8 4",
  partner: undefined,
  stepParent: "12 5 2 5",
  guardian: "1 5",
  reportedSibling: "10 3 2 3",
  reportedRelative: "4 5",
};

export function getConnectionStyle(type, active = false, highlighted = false) {
  const partner = type === "partner";
  return {
    stroke: highlighted
      ? "var(--brand-accent-foreground)"
      : partner
        ? "var(--brand-accent-foreground)"
        : active
          ? "var(--primary)"
          : "var(--muted-foreground)",
    strokeWidth: highlighted ? 4 : active ? 3 : partner ? 2.25 : 2,
    strokeDasharray: DASH_PATTERNS[type],
  };
}
