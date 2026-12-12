// Pure domain logic and preview fixtures for Death Vault & Beneficiary Access.
// No React, DOM, or browser APIs here so every rule stays unit-testable.

export const VAULT_PEOPLE = [
  {
    id: "owner",
    name: "Sami Hasan",
    relationKey: "owner",
    role: "owner",
    portrait: "/images/family/Ahsan_Habib_gen3.jpg",
    email: "sami.hasan@familytree.demo",
    phone: "+880 1711-000101",
  },
  {
    id: "amina",
    name: "Amina Rahman",
    relationKey: "mother",
    role: "trusted",
    portrait: "/images/family/Aysha_foyez_gen2.jpg",
    email: "amina.rahman@familytree.demo",
    phone: "+880 1711-000102",
  },
  {
    id: "jalal",
    name: "Jalal Rahman",
    relationKey: "grandfather",
    role: "trusted",
    portrait: "/images/family/Ajimuddin_ahmed_1stgen.jpg",
    email: "jalal.rahman@familytree.demo",
    phone: "+880 1711-000103",
  },
  {
    id: "farah",
    name: "Farah Rahman",
    relationKey: "aunt",
    role: "trusted",
    portrait: "/images/family/Fatemabegum_1stgen.jpg",
    email: "farah.rahman@familytree.demo",
    phone: "+880 1711-000104",
  },
  {
    id: "nila",
    name: "Nila Hasan",
    relationKey: "sister",
    role: "trusted-beneficiary",
    portrait: "/images/family/Rukhsana_ahmed_gen3.jpg",
    email: "nila.hasan@familytree.demo",
    phone: "+880 1711-000105",
  },
  {
    id: "tara",
    name: "Tara Hasan",
    relationKey: "sister",
    role: "beneficiary",
    portrait: "/images/family/sufia_hayder_gen3.jpg",
    email: "tara.hasan@familytree.demo",
    phone: "+880 1711-000106",
  },
  {
    id: "rafiq",
    name: "Rafiq Hasan",
    relationKey: "father",
    role: "beneficiary",
    portrait: "/images/family/Faizur_Rahman_Ahmed_gen2.jpg",
    email: "rafiq.hasan@familytree.demo",
    phone: "+880 1711-000107",
  },
  {
    id: "member",
    name: "Imran Hasan",
    relationKey: "cousin",
    role: "member",
    portrait: "/images/family/Nuhash_humayun_gen4.png",
    email: "imran.hasan@familytree.demo",
    phone: "+880 1711-000108",
  },
  {
    id: "reviewer",
    name: "FamilyTree Trust Desk",
    relationKey: "reviewer",
    role: "reviewer",
    portrait: null,
    email: "trust@familytree.demo",
    phone: null,
  },
];

export const VAULT_CATEGORIES = [
  "letters",
  "wishes",
  "property",
  "financial",
  "digital",
  "instructions",
  "memories",
];

export const VAULT_TEMPLATES = [
  {
    id: "tpl-letter",
    category: "letters",
    priority: "keepsake",
    rule: "verified",
    titleKey: "templates.letter.title",
    noteKey: "templates.letter.note",
  },
  {
    id: "tpl-wishes",
    category: "wishes",
    priority: "immediate",
    rule: "verified",
    titleKey: "templates.wishes.title",
    noteKey: "templates.wishes.note",
  },
  {
    id: "tpl-property",
    category: "property",
    priority: "estate",
    rule: "verified",
    titleKey: "templates.property.title",
    noteKey: "templates.property.note",
  },
  {
    id: "tpl-financial",
    category: "financial",
    priority: "estate",
    rule: "verified",
    titleKey: "templates.financial.title",
    noteKey: "templates.financial.note",
  },
  {
    id: "tpl-digital",
    category: "digital",
    priority: "immediate",
    rule: "manual",
    titleKey: "templates.digital.title",
    noteKey: "templates.digital.note",
  },
];

export const INITIAL_VAULT = [
  {
    id: "letter-1",
    title: "A personal letter to Tara & Nila",
    category: "letters",
    priority: "keepsake",
    note: "Dear Tara and Nila, please keep our Friday family dinners alive even when life gets busy. Look after Ammu and Abbu with patience, and open the wooden box in the study whenever you want to read our old Eid postcards together.",
    beneficiaries: ["tara", "nila"],
    rule: "verified",
    releaseDate: null,
    file: null,
    updatedAt: "2026-11-18",
  },
  {
    id: "wishes-1",
    title: "Final wishes, prayers & charity (Wasiyat)",
    category: "wishes",
    priority: "immediate",
    note: "Please keep the janazah simple at the Dhanmondi Mosque and inform Mama Jalal and Aunt Farah immediately. Set aside a modest sadaqah donation for the local village school library in Grandfather's name, and clear any small personal dues listed in the blue ledger.",
    beneficiaries: ["tara", "nila", "rafiq"],
    rule: "verified",
    releaseDate: null,
    file: null,
    updatedAt: "2026-11-20",
  },
  {
    id: "instructions-1",
    title: "First 48 hours — family contacts & checklist",
    category: "instructions",
    priority: "immediate",
    note: "1. Contact family physician Dr. Mahmud (+880 1711-000900) and lawyer Barrister Kamal (+880 1711-000911).\n2. Notify HR at Northbridge Studio regarding final settlement and group life coverage.\n3. Spare apartment keys and original passports are in the top shelf safe.",
    beneficiaries: ["nila", "rafiq"],
    rule: "verified",
    releaseDate: null,
    file: null,
    updatedAt: "2026-11-22",
  },
  {
    id: "property-1",
    title: "Dhanmondi apartment deed & nominee folder",
    category: "property",
    priority: "estate",
    note: "Original mutation papers, Rajuk allotment letter, and flat registration deed are stored inside Locker #412 at BRAC Bank Satmasjid Road branch. Duplicate scanned references are kept in the fireproof pouch inside the home cupboard.",
    beneficiaries: ["rafiq", "nila"],
    rule: "verified",
    releaseDate: null,
    file: { name: "Dhanmondi-Flat-Deed-Reference.pdf", type: "application/pdf", url: null },
    updatedAt: "2026-11-15",
  },
  {
    id: "financial-1",
    title: "Bank accounts, DPS & insurance nominee map",
    category: "financial",
    priority: "estate",
    note: "Primary Salary & Savings: City Bank Dhanmondi (Nominee: Amina Rahman).\nFamily DPS & Education Fund: Eastern Bank (Nominee: Tara Hasan).\nTerm Life Policy #FT-884210: MetLife Bangladesh — contact advisor Farhana for claim submission.",
    beneficiaries: ["tara", "rafiq"],
    rule: "verified",
    releaseDate: null,
    file: { name: "Nominee-Summary-2026.pdf", type: "application/pdf", url: null },
    updatedAt: "2026-11-24",
  },
  {
    id: "digital-1",
    title: "Digital accounts, domains & emergency recovery kit",
    category: "digital",
    priority: "immediate",
    note: "Do not delete the primary Google account before exporting the Family Photos album (2012–2026). Domain renewal for hasanfamily.org is set to auto-renew via Cloudflare. Master password manager emergency sheet is sealed inside the bank locker envelope.",
    beneficiaries: ["nila"],
    rule: "manual",
    releaseDate: null,
    file: null,
    updatedAt: "2026-11-25",
  },
  {
    id: "memory-1",
    title: "Grandma's mango pickle recipe & voice stories",
    category: "memories",
    priority: "keepsake",
    note: "Every summer we promised to write down Dadi's exact mustard oil and sun-dried chili measurements. Make a batch together on Tara's birthday and share a jar with Uncle Imran.",
    beneficiaries: ["tara"],
    rule: "date",
    releaseDate: "2026-12-15",
    file: { name: "family-garden-keepsake.avif", type: "image/avif", url: "/images/editorial/multigen-garden.avif" },
    updatedAt: "2026-11-12",
  },
];

export function createInitialVaultState() {
  return {
    version: 2,
    vaultCreated: true,
    vaultTitle: "Sami Hasan's Legacy Vault",
    pin: "2026",
    accessKey: "FT-VAULT-7K9M-4P2X-8Q1R",
    heartbeatDays: 90,
    lastCheckIn: "2026-12-08",
    coolingDays: 7,
    items: INITIAL_VAULT,
    trustedVerifierIds: ["amina", "jalal", "farah"],
    beneficiaryIds: ["tara", "nila", "rafiq"],
    acceptances: {
      tara: "accepted",
      nila: "pending",
      rafiq: "accepted",
    },
    protocol: {
      reportSubmitted: false,
      reporterId: "member",
      evidenceName: "",
      confirmations: [],
      reviewerDecision: "pending",
      disputed: false,
      coolingComplete: false,
      simulatedDate: "2026-12-06",
      waitUntil: "2026-12-05",
      auditLog: [
        { id: "log-init-1", date: "2026-11-12", actionKey: "audit.vaultCreated", actor: "Sami Hasan" },
        { id: "log-init-2", date: "2026-12-08", actionKey: "audit.heartbeatOk", actor: "Sami Hasan" },
      ],
    },
  };
}

export function getPerson(id) {
  return VAULT_PEOPLE.find((person) => person.id === id) || null;
}

export function isEligibleQuorumVerifier(personId, reporterId, trustedVerifierIds, beneficiaryIds) {
  if (!trustedVerifierIds.includes(personId)) return false;
  if (personId === reporterId) return false;
  // Conflict-of-interest safeguard: anyone who receives assets cannot vote toward quorum.
  if (beneficiaryIds.includes(personId)) return false;
  return true;
}

export function quorumStatus(confirmations, reporterId, trustedVerifierIds = ["amina", "jalal", "farah"], beneficiaryIds = ["tara", "nila", "rafiq"]) {
  const accepted = new Set(
    confirmations
      .filter((item) => item.status === "accepted" && isEligibleQuorumVerifier(item.personId, reporterId, trustedVerifierIds, beneficiaryIds))
      .map((item) => item.personId),
  );
  return accepted.size >= 2;
}

export function getAcceptedQuorumCount(confirmations, reporterId, trustedVerifierIds, beneficiaryIds) {
  return new Set(
    confirmations
      .filter((item) => item.status === "accepted" && isEligibleQuorumVerifier(item.personId, reporterId, trustedVerifierIds, beneficiaryIds))
      .map((item) => item.personId),
  ).size;
}

export function canRelease({ verified, disputed, now, waitUntil, coolingComplete = false, rule, releaseDate, manualApproved }) {
  if (!verified || disputed || rule === "never") return false;
  if (!coolingComplete && now < waitUntil) return false;
  if (rule === "date" && releaseDate && now < releaseDate) return false;
  if (rule === "manual" && !manualApproved) return false;
  return true;
}

export function getProtocolStage(state) {
  const { protocol, trustedVerifierIds, beneficiaryIds } = state;
  if (protocol.disputed) return "frozen";
  if (!protocol.reportSubmitted) return "active";
  const hasQuorum = quorumStatus(protocol.confirmations, protocol.reporterId, trustedVerifierIds, beneficiaryIds);
  const verified = hasQuorum && protocol.reviewerDecision === "approved";
  if (!verified) return "verifying";
  if (!protocol.coolingComplete) return "cooling";
  return "released";
}

export function computeReadiness(state) {
  const checks = [
    { key: "hasLetters", done: state.items.some((item) => item.category === "letters" || item.category === "wishes") },
    { key: "hasEstateDocs", done: state.items.some((item) => item.category === "property" || item.category === "financial") },
    { key: "hasBeneficiaries", done: state.beneficiaryIds.length >= 1 && state.items.every((item) => item.beneficiaries.length > 0) },
    { key: "hasQuorum", done: state.trustedVerifierIds.filter((id) => !state.beneficiaryIds.includes(id)).length >= 2 },
    { key: "hasHeartbeat", done: Boolean(state.lastCheckIn) && state.heartbeatDays > 0 },
  ];
  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  return { checks, completed, total: checks.length, percent };
}

export function getBeneficiaryItems(state, beneficiaryId) {
  const assigned = state.items.filter((item) => item.beneficiaries.includes(beneficiaryId));
  const stage = getProtocolStage(state);
  const verified = stage === "cooling" || stage === "released";
  const accepted = state.acceptances[beneficiaryId] === "accepted";

  const released = assigned.filter((item) =>
    accepted &&
    canRelease({
      verified,
      disputed: state.protocol.disputed,
      now: state.protocol.simulatedDate,
      waitUntil: state.protocol.waitUntil,
      coolingComplete: state.protocol.coolingComplete,
      rule: item.rule,
      releaseDate: item.releaseDate || "",
      manualApproved: item.rule !== "manual" || state.protocol.reviewerDecision === "approved",
    }),
  );

  return { assigned, released, stage, accepted };
}

export function generateAccessKey() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const block = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `FT-VAULT-${block()}-${block()}-${block()}`;
}
