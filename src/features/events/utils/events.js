export const EVENT_CATEGORIES = [
  "birthday",
  "wedding",
  "anniversary",
  "gathering",
  "religious",
  "trip",
  "meeting",
  "other",
];

export const EVENT_COVER_PRESETS = [
  { id: "garden", labelKey: "coverPresets.garden", src: "/images/editorial/multigen-garden.avif" },
  { id: "birthday", labelKey: "coverPresets.birthday", src: "/images/editorial/birthday-candles.jpg" },
  { id: "wedding", labelKey: "coverPresets.wedding", src: "/images/editorial/wedding-portrait.jpg" },
  { id: "lights", labelKey: "coverPresets.lights", src: "/images/editorial/festival-lights.jpg" },
  { id: "trip", labelKey: "coverPresets.trip", src: "/images/editorial/beach-family.jpg" },
];

export const MAX_COVER_INLINE_BYTES = 512 * 1024;
export const ALLOWED_IMAGE_ACCEPT = ".png,.jpg,.jpeg,.webp";

export function getDefaultCover(category) {
  if (category === "birthday") return "/images/editorial/birthday-candles.jpg";
  if (category === "wedding" || category === "anniversary") return "/images/editorial/wedding-portrait.jpg";
  if (category === "religious") return "/images/editorial/festival-lights.jpg";
  if (category === "trip") return "/images/editorial/beach-family.jpg";
  return "/images/editorial/multigen-garden.avif";
}

export function toLocalDateTimeInput(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getDefaultEventRange() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  start.setHours(12, 0, 0, 0);
  const end = new Date(start);
  end.setHours(16, 0, 0, 0);
  return {
    start: toLocalDateTimeInput(start),
    end: toLocalDateTimeInput(end),
  };
}

export function formatLocalizedNumber(value, locale) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return String(value ?? "");
  try {
    return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(num);
  } catch {
    return String(num);
  }
}

export function getInitials(name) {
  if (!name || typeof name !== "string") return "FM";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "FM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function findEventMember(members = [], id) {
  if (!id || !Array.isArray(members)) return null;
  return members.find((m) => m.id === id || m.userId === id) || null;
}

export function isValidEventRange(start, end) {
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  return Number.isFinite(startTime) && Number.isFinite(endTime) && endTime >= startTime;
}

export function rsvpCount(event, status) {
  return (event?.guests || []).filter((guest) => guest.rsvp === status).length;
}

export function expenseTotal(event) {
  return (event?.expenses || []).reduce((total, expense) => total + Number(expense.amount || 0), 0);
}

export function contributionTotal(event) {
  return (event?.contributions || []).reduce((total, contribution) => total + Number(contribution.amount || 0), 0);
}

export function taskProgress(event) {
  const tasks = event?.tasks || [];
  return tasks.length ? Math.round((tasks.filter((task) => task.done).length / tasks.length) * 100) : 0;
}

export function castPollVote(poll, optionId, memberId) {
  const voterIds = Array.isArray(poll?.voterIds) ? poll.voterIds : [];
  if (poll.closed || voterIds.includes(memberId) || !poll.options.some((option) => option.id === optionId)) {
    return poll;
  }
  return {
    ...poll,
    voterIds: [...voterIds, memberId],
    options: poll.options.map((option) =>
      option.id === optionId
        ? { ...option, votes: [...(option.votes || []), memberId] }
        : option,
    ),
  };
}
