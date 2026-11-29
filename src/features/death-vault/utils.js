export const VAULT_PEOPLE = [
  { id: "owner", name: "Sami Hasan", role: "owner" },
  { id: "amina", name: "Amina Rahman", role: "trusted" },
  { id: "jalal", name: "Jalal Rahman", role: "trusted" },
  { id: "farah", name: "Farah Rahman", role: "trusted" },
  { id: "nila", name: "Nila Hasan", role: "trusted-beneficiary" },
  { id: "tara", name: "Tara Hasan", role: "beneficiary" },
  { id: "reviewer", name: "FamilyTree reviewer", role: "reviewer" },
  { id: "member", name: "Imran Hasan", role: "member" },
];
export const INITIAL_VAULT = [
  { id: "letter-1", title: "A letter for the next chapter", category: "letters", note: "A fictional note about family traditions and stories.", beneficiaries: ["tara", "nila"], rule: "verified", file: null },
  { id: "memory-1", title: "Grandma's recipe memory", category: "memories", note: "Remember to make the mango pickle together.", beneficiaries: ["tara"], rule: "date", releaseDate: "2026-12-15", file: null },
  { id: "instruction-1", title: "Family gathering notes", category: "instructions", note: "A fictional reminder for the annual gathering.", beneficiaries: ["nila"], rule: "manual", file: null },
];
export function quorumStatus(confirmations, reporter) {
  const eligible = new Set(VAULT_PEOPLE.filter((person) => person.role.includes("trusted") && person.id !== reporter && person.id !== "nila").map((person) => person.id));
  return new Set(confirmations.filter((item) => item.status === "accepted" && eligible.has(item.personId)).map((item) => item.personId)).size >= 2;
}
export function canRelease({ verified, disputed, now, waitUntil, rule, releaseDate, manualApproved }) {
  if (!verified || disputed || now < waitUntil || rule === "never") return false;
  if (rule === "date" && now < releaseDate) return false;
  if (rule === "manual" && !manualApproved) return false;
  return true;
}



