export const DATASET_CATEGORIES = [
  "notes",
  "photos",
  "videos",
  "achievements",
  "chapters",
];

export const TRUSTED_VERIFIERS = [
  { id: "amina", name: "Amina Rahman", relationKey: "relations.sister" },
  { id: "jalal", name: "Jalal Uddin", relationKey: "relations.brother" },
  { id: "farah", name: "Farah Karim", relationKey: "relations.daughter" },
];

export const GUIDED_PROMPTS = [
  { id: "childhood", category: "chapters", year: "1988" },
  { id: "milestone", category: "achievements", year: "2012" },
  { id: "advice", category: "notes", year: "2026" },
  { id: "videoMessage", category: "videos", year: "2026" },
];

export const INITIAL_ARCHIVE_ITEMS = [
  {
    id: "arc-1",
    category: "chapters",
    title: "Growing up beside the Shitalakshya river",
    year: "1994",
    summary:
      "Monsoon evenings on the veranda with grandfather's radio, learning patience, honesty, and the value of keeping family close even when life gets busy.",
    visibility: "memorial",
    allowAi: true,
    mediaType: "none",
    mediaUrl: null,
    mediaName: "",
  },
  {
    id: "arc-2",
    category: "achievements",
    title: "First in the family to complete a university engineering degree",
    year: "2011",
    summary:
      "Graduated with distinction and helped establish a scholarship fund for younger cousins pursuing higher education.",
    visibility: "memorial",
    allowAi: true,
    mediaType: "none",
    mediaUrl: null,
    mediaName: "",
  },
  {
    id: "arc-3",
    category: "photos",
    title: "Eid morning family gathering on the rooftop",
    year: "2023",
    summary:
      "All three generations smiling together after morning prayers — one of my favorite memories to leave behind.",
    visibility: "memorial",
    allowAi: true,
    mediaType: "image",
    mediaUrl: "/images/editorial/festival-lights.jpg",
    mediaName: "eid-rooftop-2023.jpg",
  },
  {
    id: "arc-4",
    category: "notes",
    title: "A letter of gratitude for my children",
    year: "2025",
    summary:
      "Never let small misunderstandings grow into distance. Call each other on ordinary Sundays, share meals, and look after the elders with kindness.",
    visibility: "memorial",
    allowAi: true,
    mediaType: "none",
    mediaUrl: null,
    mediaName: "",
  },
  {
    id: "arc-5",
    category: "videos",
    title: "Short Sunday message for future grandchildren",
    year: "2026",
    summary:
      "A two-minute recorded message sharing our family's favorite proverb and wishing strength and joy to everyone who watches it later.",
    visibility: "private",
    allowAi: false,
    mediaType: "video",
    mediaUrl: null,
    mediaName: "sunday-message-draft.mp4",
  },
];

export const INITIAL_CONSENT = {
  publishMemorial: true,
  autoPostToFamily: true,
  allowAiCompanion: true,
  audience: "family",
  verifiers: ["amina", "jalal"],
  farewellHeadline: "Carry our love, stories, and kindness forward together.",
};

export const INITIAL_FAMILY_MEMORIALS = [
  {
    id: "mem-abdul-karim",
    name: "Abdul Karim Chowdhury",
    years: "1942 – 2021",
    relationKey: "relations.grandfather",
    portrait: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
    epitaph: "A quiet teacher whose kindness shaped three generations.",
    publishedBySystem: true,
    publishedDate: "2021-11-14",
    aiEnabled: true,
    candles: 28,
    dataset: [
      {
        id: "ak-1",
        category: "chapters",
        year: "1965",
        title: "Starting a village school library",
        summary:
          "Collected 200 books from friends in Dhaka and opened a free reading room for village students after school hours.",
        allowAi: true,
        visibility: "memorial",
      },
      {
        id: "ak-2",
        category: "achievements",
        year: "1984",
        title: "District Best Headmaster Recognition",
        summary:
          "Honored for 25 years of dedicated mathematics and Bengali literature teaching across three public schools.",
        allowAi: true,
        visibility: "memorial",
      },
      {
        id: "ak-3",
        category: "notes",
        year: "2019",
        title: "My note to the family before I rest",
        summary:
          "Do not mourn me in silence—gather for tea, read a poem aloud, and forgive one another quickly. That is the greatest prayer you can offer me.",
        allowAi: true,
        visibility: "memorial",
      },
      {
        id: "ak-4",
        category: "photos",
        year: "2018",
        title: "Winter afternoon in the courtyard garden",
        summary:
          "Tending his favorite jasmine plants with his grandchildren beside him.",
        mediaType: "image",
        mediaUrl: "/images/editorial/multigen-garden.avif",
        allowAi: true,
        visibility: "memorial",
      },
    ],
    tributes: [
      {
        id: "trib-1",
        author: "Amina Rahman",
        relation: "Granddaughter",
        date: "2025-11-14",
        message:
          "Every time I open a Bengali novel on a rainy afternoon, I still hear your calm voice explaining the verses.",
      },
      {
        id: "trib-2",
        author: "Jalal Uddin",
        relation: "Son",
        date: "2025-11-15",
        message:
          "Your library still inspires students in the village. Thank you for teaching us to serve quietly.",
      },
    ],
  },
];

export function computeDatasetStats(items) {
  const byCategory = Object.fromEntries(
    DATASET_CATEGORIES.map((cat) => [cat, items.filter((item) => item.category === cat).length])
  );
  const memorialCount = items.filter((item) => item.visibility === "memorial").length;
  const aiCount = items.filter((item) => item.visibility === "memorial" && item.allowAi).length;
  const coveredCategories = DATASET_CATEGORIES.filter((cat) => byCategory[cat] > 0).length;
  const readiness = Math.min(
    100,
    Math.round((Math.min(memorialCount, 5) / 5) * 60 + (coveredCategories / DATASET_CATEGORIES.length) * 40)
  );
  return {
    total: items.length,
    memorialCount,
    aiCount,
    byCategory,
    readiness,
  };
}

export function buildAiBiography(items, locale) {
  const consented = items.filter((item) => item.visibility === "memorial" && item.allowAi);
  if (!consented.length) return null;

  const sorted = [...consented].sort((a, b) => Number(a.year || 0) - Number(b.year || 0));
  const achievements = sorted.filter((item) => item.category === "achievements");
  const notes = sorted.filter((item) => item.category === "notes");
  const chapters = sorted.filter((item) => item.category === "chapters");

  if (locale === "bn") {
    const parts = [];
    if (chapters.length) {
      parts.push(`জীবনের অধ্যায় (${chapters[0].year || ""}): ${chapters[0].title} — ${chapters[0].summary}`);
    }
    if (achievements.length) {
      parts.push(`উল্লেখযোগ্য অর্জন (${achievements[0].year || ""}): ${achievements[0].title} — ${achievements[0].summary}`);
    }
    if (notes.length) {
      parts.push(`পরিবারের জন্য রেখে যাওয়া বার্তা: “${notes[0].summary}”`);
    }
    if (!parts.length) {
      parts.push(sorted.map((item) => `${item.title}: ${item.summary}`).slice(0, 2).join(" "));
    }
    return {
      sourceCount: consented.length,
      paragraphs: parts,
    };
  }

  const parts = [];
  if (chapters.length) {
    parts.push(`Life Chapter (${chapters[0].year || ""}): ${chapters[0].title} — ${chapters[0].summary}`);
  }
  if (achievements.length) {
    parts.push(`Key Milestone (${achievements[0].year || ""}): ${achievements[0].title} — ${achievements[0].summary}`);
  }
  if (notes.length) {
    parts.push(`In their own words: "${notes[0].summary}"`);
  }
  if (!parts.length) {
    parts.push(sorted.map((item) => `${item.title}: ${item.summary}`).slice(0, 2).join(" "));
  }
  return {
    sourceCount: consented.length,
    paragraphs: parts,
  };
}

export function answerFromDataset(question, items, locale) {
  const consented = items.filter((item) => item.visibility === "memorial" && item.allowAi);
  const cleaned = question.trim().toLowerCase();
  if (!cleaned || !consented.length) return null;

  const tokens = cleaned.split(/\s+/).filter((word) => word.length > 2);
  const scored = consented
    .map((item) => {
      const haystack = `${item.title} ${item.summary} ${item.category} ${item.year || ""}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) score += 2;
      }
      if (cleaned.includes("achiev") || cleaned.includes("award") || cleaned.includes("অর্জন")) {
        if (item.category === "achievements") score += 3;
      }
      if (cleaned.includes("note") || cleaned.includes("advice") || cleaned.includes("message") || cleaned.includes("উপদেশ") || cleaned.includes("চিঠি")) {
        if (item.category === "notes") score += 3;
      }
      if (cleaned.includes("story") || cleaned.includes("life") || cleaned.includes("school") || cleaned.includes("গল্প") || cleaned.includes("জীবন")) {
        if (item.category === "chapters") score += 2;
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
          ? `সংরক্ষিত dataset-এ এই প্রশ্নের সরাসরি তথ্য পাওয়া যায়নি। তবে তাঁর অনুমোদিত একটি স্মৃতি হলো— "${fallback.title}": ${fallback.summary}`
          : `No direct match was found in the consented dataset. Here is one preserved memory instead — "${fallback.title}": ${fallback.summary}`,
      sources: [fallback],
    };
  }

  const topMatches = scored.filter((entry) => entry.score > 0).slice(0, 2).map((entry) => entry.item);
  return {
    grounded: true,
    answer: topMatches.map((item) => `${item.title} (${item.year || "—"}): ${item.summary}`).join(" "),
    sources: topMatches,
  };
}
