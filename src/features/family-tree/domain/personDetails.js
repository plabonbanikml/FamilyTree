export function parsePersonDetails(input, existing = {}) {
  const year = (value) => {
    if (value === null || value === "") return null;
    const parsed = typeof value === "string" && /^\d{4}$/.test(value) ? Number(value) : value;
    if (!Number.isInteger(parsed) || parsed < 1000 || parsed > new Date().getUTCFullYear()) throw new Error("invalidInput");
    return parsed;
  };
  const birthYear = input.birthYear === undefined ? existing.birthYear ?? null : year(input.birthYear);
  const rawDeathYear = input.deathYear === undefined ? existing.deathYear ?? null : year(input.deathYear);
  const deathYear = input.isDeceased === false ? null : rawDeathYear;
  if (birthYear !== null && deathYear !== null && deathYear < birthYear) throw new Error("invalidInput");
  const isDeceased =
    input.isDeceased === false
      ? false
      : input.isDeceased === undefined
        ? Boolean(existing.isDeceased || deathYear !== null)
        : Boolean(input.isDeceased) || deathYear !== null;
  const biography = input.biography === undefined ? existing.biography ?? null : input.biography;
  if (biography !== null && (typeof biography !== "string" || biography.trim().length > 500)) throw new Error("invalidInput");
  const visibility = input.visibility === undefined ? existing.visibility ?? "FAMILY" : input.visibility;
  if (!["FAMILY", "RESTRICTED"].includes(visibility)) throw new Error("invalidInput");
  return { birthYear, deathYear, isDeceased, biography: biography?.trim() || null, visibility };
}
