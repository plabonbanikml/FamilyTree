// Pure domain logic for Digital Memorial.
// Zero mock data, React, DOM, or browser APIs so every rule stays unit-testable.

export const DATASET_CATEGORIES = [
  "notes",
  "photos",
  "videos",
  "achievements",
  "chapters",
];

export const GUIDED_PROMPTS = [
  { id: "childhood", category: "chapters", year: "" },
  { id: "milestone", category: "achievements", year: "" },
  { id: "advice", category: "notes", year: String(new Date().getFullYear()) },
  { id: "videoMessage", category: "videos", year: String(new Date().getFullYear()) },
];

export const MAX_IMAGES_PER_ENTRY = 3;
export const MAX_VIDEO_PER_ENTRY = 1;
export const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
export const MAX_INLINE_PREVIEW_BYTES = 512 * 1024;
export const REPORT_EXPIRY_DAYS = 30;
export const MAX_TITLE_CHARS = 120;
export const MAX_SUMMARY_CHARS = 2000;
export const ALLOWED_IMAGE_ACCEPT = ".png,.jpg,.jpeg,.webp";
export const ALLOWED_VIDEO_ACCEPT = ".mp4,.webm,.mov";

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(dateStr, days) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  if (Number.isNaN(base.getTime())) return todayIso();
  base.setUTCDate(base.getUTCDate() + Number(days || 0));
  return base.toISOString().slice(0, 10);
}

export function getInitials(name) {
  if (!name || typeof name !== "string") return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getPersonFromMembers(members, id) {
  if (!Array.isArray(members) || !id) return null;
  return members.find((person) => person.id === id || person.personId === id) || null;
}

export function formatNumber(value, locale) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return String(value ?? "");
  try {
    return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US").format(num);
  } catch {
    return String(num);
  }
}

export function formatYear(value, locale) {
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value ?? "");
  try {
    return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", {
      useGrouping: false,
    }).format(num);
  } catch {
    return String(value ?? "");
  }
}

export function generateInviteToken() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const block = () =>
    Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `${block()}-${block()}`;
}

export function createEmptyMemorialState(ownerName = "", ownerPortrait = null) {
  const today = todayIso();
  return {
    version: 1,
    memorialCreated: false,
    stage: "active",
    spaceId: "",
    spaceName: "",
    displayName: ownerName || "",
    portrait: ownerPortrait || null,
    epitaph: "",
    items: [],
    // M2: Strict Opt-In defaults — everything starts OFF / private
    consent: {
      publishMemorial: false,
      autoPostToFamily: false,
      allowAiCompanion: false,
      audience: "family",
      inviteToken: "",
      coolingDays: 7,
      farewellHeadline: "",
      verifierIds: [],
    },
    protocol: {
      reportSubmitted: false,
      reporterId: null,
      evidence: null,
      reportedAt: null,
      expiresAt: null,
      confirmations: [],
      disputed: false,
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      simulatedDate: today,
      publishedAt: null,
      auditLog: [],
    },
    candlesByUser: {},
    tributes: [],
  };
}

export function isReportExpired(protocol, nowDateStr = todayIso()) {
  if (!protocol?.reportSubmitted || !protocol.expiresAt) return false;
  return nowDateStr > protocol.expiresAt;
}

export function isEligibleVerifier(personId, reporterId, verifierIds = []) {
  if (!personId) return false;
  if (!verifierIds.includes(personId)) return false;
  if (reporterId && personId === reporterId) return false;
  return true;
}

export function getAcceptedQuorumCount(confirmations = [], reporterId = null, verifierIds = []) {
  return new Set(
    confirmations
      .filter(
        (entry) =>
          entry.status === "accepted" &&
          isEligibleVerifier(entry.personId, reporterId, verifierIds),
      )
      .map((entry) => entry.personId),
  ).size;
}

export function hasQuorum(confirmations = [], reporterId = null, verifierIds = []) {
  return getAcceptedQuorumCount(confirmations, reporterId, verifierIds) >= 2;
}

export function getMemorialStage(state) {
  const protocol = state?.protocol || {};
  const verifierIds = state?.consent?.verifierIds || [];

  if (protocol.disputed) return "frozen";
  if (!protocol.reportSubmitted) return "active";
  if (isReportExpired(protocol, protocol.simulatedDate || todayIso())) return "active";

  const quorumMet = hasQuorum(protocol.confirmations, protocol.reporterId, verifierIds);
  if (!quorumMet) return "verifying";

  const simDate = protocol.simulatedDate || todayIso();
  const coolingFinished =
    Boolean(protocol.coolingComplete) ||
    (Boolean(protocol.coolingEndsAt) && simDate >= protocol.coolingEndsAt);

  if (!coolingFinished) return "cooling";
  return "published";
}

export function isMemorialLockedByReport(state) {
  const stage = getMemorialStage(state);
  return stage === "verifying" || stage === "cooling" || stage === "published";
}

export function sortTimelineChronologically(items = []) {
  return [...items].sort((a, b) => {
    const yearA = Number.parseInt(String(a?.year || ""), 10);
    const yearB = Number.parseInt(String(b?.year || ""), 10);
    const hasA = Number.isFinite(yearA);
    const hasB = Number.isFinite(yearB);
    if (hasA && hasB && yearA !== yearB) return yearA - yearB;
    if (hasA && !hasB) return -1;
    if (!hasA && hasB) return 1;
    return String(a?.updatedAt || "").localeCompare(String(b?.updatedAt || ""));
  });
}

export function computeDatasetStats(items = []) {
  const byCategory = Object.fromEntries(
    DATASET_CATEGORIES.map((cat) => [cat, items.filter((item) => item.category === cat).length]),
  );
  const memorialCount = items.filter((item) => item.visibility === "memorial").length;
  const aiCount = items.filter((item) => item.visibility === "memorial" && item.allowAi).length;
  const privateCount = items.filter((item) => item.visibility !== "memorial").length;
  const coveredCategories = DATASET_CATEGORIES.filter((cat) => byCategory[cat] > 0).length;
  const readiness = Math.min(
    100,
    Math.round(
      (Math.min(memorialCount, 5) / 5) * 60 +
        (coveredCategories / DATASET_CATEGORIES.length) * 40,
    ),
  );
  return {
    total: items.length,
    memorialCount,
    aiCount,
    privateCount,
    byCategory,
    readiness,
  };
}

export function normalizeEntryMedia(entry) {
  if (!entry) return [];
  if (Array.isArray(entry.media)) return entry.media;
  return [];
}

// M3: Strictly grounded biography — never fabricates or impersonates.
export function buildAiBiography(items = [], locale = "en") {
  const consented = items.filter((item) => item.visibility === "memorial" && item.allowAi);
  if (!consented.length) return null;

  const sorted = sortTimelineChronologically(consented);
  const chapters = sorted.filter((item) => item.category === "chapters");
  const achievements = sorted.filter((item) => item.category === "achievements");
  const notes = sorted.filter((item) => item.category === "notes");

  if (locale === "bn") {
    const parts = [];
    if (chapters.length) {
      const y = chapters[0].year ? ` (${formatYear(chapters[0].year, "bn")})` : "";
      parts.push(`জীবনের অধ্যায়${y}: ${chapters[0].title} — ${chapters[0].summary}`);
    }
    if (achievements.length) {
      const y = achievements[0].year ? ` (${formatYear(achievements[0].year, "bn")})` : "";
      parts.push(`উল্লেখযোগ্য অর্জন${y}: ${achievements[0].title} — ${achievements[0].summary}`);
    }
    if (notes.length) {
      parts.push(`তাঁর রেখে যাওয়া লেখা থেকে: “${notes[0].summary}”`);
    }
    if (!parts.length) {
      parts.push(
        sorted
          .slice(0, 2)
          .map((item) => `${item.title}: ${item.summary}`)
          .join(" "),
      );
    }
    return {
      sourceCount: consented.length,
      sources: [chapters[0], achievements[0], notes[0]].filter(Boolean).length
        ? [chapters[0], achievements[0], notes[0]].filter(Boolean)
        : sorted.slice(0, 2),
      paragraphs: parts,
    };
  }

  const parts = [];
  if (chapters.length) {
    const y = chapters[0].year ? ` (${chapters[0].year})` : "";
    parts.push(`Life chapter${y}: ${chapters[0].title} — ${chapters[0].summary}`);
  }
  if (achievements.length) {
    const y = achievements[0].year ? ` (${achievements[0].year})` : "";
    parts.push(`Milestone${y}: ${achievements[0].title} — ${achievements[0].summary}`);
  }
  if (notes.length) {
    parts.push(`From their own preserved words: "${notes[0].summary}"`);
  }
  if (!parts.length) {
    parts.push(
      sorted
        .slice(0, 2)
        .map((item) => `${item.title}: ${item.summary}`)
        .join(" "),
    );
  }
  return {
    sourceCount: consented.length,
    sources: [chapters[0], achievements[0], notes[0]].filter(Boolean).length
      ? [chapters[0], achievements[0], notes[0]].filter(Boolean)
      : sorted.slice(0, 2),
    paragraphs: parts,
  };
}

// M3: Cited Q&A strictly from AI-consented entries — never impersonates.
export function answerFromDataset(question, items = [], locale = "en") {
  const consented = items.filter((item) => item.visibility === "memorial" && item.allowAi);
  const cleaned = String(question || "").trim().toLowerCase();
  if (!cleaned || !consented.length) return null;

  const tokens = cleaned.split(/\s+/).filter((word) => word.length > 2);
  const scored = consented
    .map((item) => {
      const haystack = `${item.title} ${item.summary} ${item.category} ${item.year || ""}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 2;
      }
      if (/achiev|award|milestone|অর্জন|সাফল্য/.test(cleaned) && item.category === "achievements") {
        score += 3;
      }
      if (/note|advice|message|letter|উপদেশ|চিঠি|বার্তা/.test(cleaned) && item.category === "notes") {
        score += 3;
      }
      if (/story|life|childhood|chapter|গল্প|জীবন|শৈশব|অধ্যায়/.test(cleaned) && item.category === "chapters") {
        score += 2;
      }
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score === 0) {
    const fallback = consented[0];
    return {
      grounded: false,
      answer:
        locale === "bn"
          ? `অনুমোদিত আর্কাইভে এই প্রশ্নের সরাসরি তথ্য পাওয়া যায়নি। তবে সংরক্ষিত একটি স্মৃতি হলো — “${fallback.title}”: ${fallback.summary}`
          : `No direct match was found in the consented archive. Here is a preserved entry instead — "${fallback.title}": ${fallback.summary}`,
      sources: [fallback],
    };
  }

  const topMatches = scored
    .filter((entry) => entry.score > 0)
    .slice(0, 2)
    .map((entry) => entry.item);

  return {
    grounded: true,
    answer: topMatches
      .map((item) => {
        const yearLabel = item.year ? formatYear(item.year, locale) : "—";
        return `${item.title} (${yearLabel}): ${item.summary}`;
      })
      .join(" "),
    sources: topMatches,
  };
}
