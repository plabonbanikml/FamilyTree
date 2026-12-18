import { inferGender } from "./relationshipCalculator.js";

function formatGedcomName(rawName) {
  const cleaned = String(rawName || "Unknown").trim().replace(/\//g, "");
  const parts = cleaned.split(/\s+/);
  if (parts.length <= 1) return cleaned;
  const surname = parts.pop();
  return `${parts.join(" ")} /${surname}/`;
}

function extractYear(dateString) {
  const match = String(dateString || "").match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return match ? Number(match[1]) : undefined;
}

/**
 * Exports a FamilyTree workspace space into a standards-compliant GEDCOM 5.5.1 string.
 */
export function exportSpaceToGedcom(space) {
  const persons = (space?.persons || []).filter((p) => !p.draft);
  const relationships = space?.relationships || [];
  const indiIdMap = new Map(persons.map((p, idx) => [p.id, `@I${idx + 1}@`]));
  const personById = new Map(persons.map((p) => [p.id, p]));

  // Build GEDCOM FAM records from partner and parent relationships
  const famGroups = new Map();
  const getOrCreateFam = (parentA, parentB) => {
    const sorted = [parentA, parentB].filter(Boolean).sort();
    const key = sorted.join("|");
    if (!famGroups.has(key)) {
      famGroups.set(key, {
        id: `@F${famGroups.size + 1}@`,
        parents: sorted,
        children: new Set(),
      });
    }
    return famGroups.get(key);
  };

  for (const edge of relationships) {
    if (edge.type === "partner" && indiIdMap.has(edge.from) && indiIdMap.has(edge.to)) {
      getOrCreateFam(edge.from, edge.to);
    }
  }

  // Group children by their parent set
  const childParents = new Map();
  for (const edge of relationships) {
    if ((edge.type === "parent" || edge.type === "adoptiveParent") && indiIdMap.has(edge.from) && indiIdMap.has(edge.to)) {
      const list = childParents.get(edge.to) || [];
      if (!list.includes(edge.from)) list.push(edge.from);
      childParents.set(edge.to, list);
    }
  }

  for (const [childId, parentList] of childParents.entries()) {
    const [firstParent, secondParent, ...additionalParents] = parentList;
    getOrCreateFam(firstParent, secondParent).children.add(childId);
    for (const parentId of additionalParents) {
      getOrCreateFam(parentId, null).children.add(childId);
    }
  }

  // Track FAMS and FAMC per individual
  const famsByPerson = new Map(persons.map((p) => [p.id, []]));
  const famcByPerson = new Map(persons.map((p) => [p.id, []]));
  for (const fam of famGroups.values()) {
    for (const pid of fam.parents) famsByPerson.get(pid)?.push(fam.id);
    for (const cid of fam.children) famcByPerson.get(cid)?.push(fam.id);
  }

  const lines = [
    "0 HEAD",
    "1 SOUR FamilyTree",
    "2 NAME FamilyTree Modern Heirloom",
    "2 VERS 1.0",
    "1 GEDC",
    "2 VERS 5.5.1",
    "2 FORM LINEAGE-LINKED",
    "1 CHAR UTF-8",
    `1 NOTE Exported from ${String(space?.name || "FamilyTree").replace(/\r?\n/g, " ")}`,
  ];

  for (const person of persons) {
    const xref = indiIdMap.get(person.id);
    lines.push(`0 ${xref} INDI`);
    lines.push(`1 NAME ${formatGedcomName(person.name)}`);
    const gender = person.gender || inferGender(person);
    if (gender === "male") lines.push("1 SEX M");
    else if (gender === "female") lines.push("1 SEX F");
    if (person.uid) lines.push(`1 REFN ${person.uid}`);
    if (person.birthYear) {
      lines.push("1 BIRT");
      lines.push(`2 DATE ${person.birthYear}`);
    }
    if (person.deathYear) {
      lines.push("1 DEAT");
      lines.push(`2 DATE ${person.deathYear}`);
    }
    if (person.biography) {
      const noteLines = String(person.biography).split(/\r?\n/);
      lines.push(`1 NOTE ${noteLines[0]}`);
      for (const extra of noteLines.slice(1)) {
        lines.push(`2 CONT ${extra}`);
      }
    }
    for (const fid of famsByPerson.get(person.id) || []) lines.push(`1 FAMS ${fid}`);
    for (const fid of famcByPerson.get(person.id) || []) lines.push(`1 FAMC ${fid}`);
  }

  for (const fam of famGroups.values()) {
    lines.push(`0 ${fam.id} FAM`);
    const [p1, p2] = fam.parents;
    const g1 = p1 ? personById.get(p1)?.gender || inferGender(personById.get(p1)) : null;
    const g2 = p2 ? personById.get(p2)?.gender || inferGender(personById.get(p2)) : null;

    if (p1 && p2) {
      if (g1 === "female" && g2 !== "female") {
        lines.push(`1 HUSB ${indiIdMap.get(p2)}`);
        lines.push(`1 WIFE ${indiIdMap.get(p1)}`);
      } else {
        lines.push(`1 HUSB ${indiIdMap.get(p1)}`);
        lines.push(`1 WIFE ${indiIdMap.get(p2)}`);
      }
    } else if (p1) {
      lines.push(`1 ${g1 === "female" ? "WIFE" : "HUSB"} ${indiIdMap.get(p1)}`);
    }

    for (const childId of fam.children) {
      lines.push(`1 CHIL ${indiIdMap.get(childId)}`);
    }
  }

  lines.push("0 TRLR");
  return lines.join("\n") + "\n";
}

/**
 * Parses a GEDCOM 5.5.1 (.ged) string into a FamilyTree space object.
 */
export function parseGedcomToSpace(gedcomText, fallbackName = "Imported Family", ownerAccountId = "demo-user-001") {
  const rawLines = String(gedcomText || "").split(/\r?\n/);
  const individuals = new Map();
  const families = new Map();

  let currentRecord = null;
  let currentSubTag = null;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Z0-9_]+)(?:\s+(.*))?$/i);
    if (!match) continue;
    const level = Number(match[1]);
    const xref = match[2] || null;
    const tag = match[3].toUpperCase();
    const value = (match[4] || "").trim();

    if (level === 0) {
      currentSubTag = null;
      if (tag === "INDI" && xref) {
        currentRecord = {
          kind: "INDI",
          xref,
          name: "",
          gender: undefined,
          uid: "",
          birthYear: undefined,
          deathYear: undefined,
          biography: "",
        };
        individuals.set(xref, currentRecord);
      } else if (tag === "FAM" && xref) {
        currentRecord = { kind: "FAM", xref, husb: null, wife: null, children: [] };
        families.set(xref, currentRecord);
      } else {
        currentRecord = null;
      }
      continue;
    }

    if (!currentRecord) continue;

    if (currentRecord.kind === "INDI") {
      if (level === 1) {
        currentSubTag = tag;
        if (tag === "NAME" && !currentRecord.name) {
          currentRecord.name = value.replace(/\//g, "").replace(/\s+/g, " ").trim();
        } else if (tag === "SEX") {
          const upper = value.toUpperCase();
          if (upper.startsWith("M")) currentRecord.gender = "male";
          else if (upper.startsWith("F")) currentRecord.gender = "female";
        } else if (tag === "REFN" && value) {
          currentRecord.uid = value;
        } else if (tag === "NOTE" && value) {
          currentRecord.biography = currentRecord.biography ? `${currentRecord.biography}\n${value}` : value;
        }
      } else if (level === 2) {
        if (currentSubTag === "BIRT" && tag === "DATE") {
          currentRecord.birthYear = extractYear(value);
        } else if (currentSubTag === "DEAT" && tag === "DATE") {
          currentRecord.deathYear = extractYear(value);
        } else if (currentSubTag === "NOTE" && (tag === "CONT" || tag === "CONC")) {
          currentRecord.biography += tag === "CONT" ? `\n${value}` : value;
        }
      }
    } else if (currentRecord.kind === "FAM" && level === 1) {
      if (tag === "HUSB" && value) currentRecord.husb = value;
      else if (tag === "WIFE" && value) currentRecord.wife = value;
      else if (tag === "CHIL" && value) currentRecord.children.push(value);
    }
  }

  if (individuals.size === 0) {
    throw new Error("gedcomEmpty");
  }

  const spaceId = `ged-${Date.now().toString(36)}`;
  const idMap = new Map();
  const persons = [];
  let index = 1;

  for (const [xref, indi] of individuals.entries()) {
    const id = `${spaceId}-p${index}`;
    idMap.set(xref, id);
    const displayName = indi.name || `Member ${index}`;
    persons.push({
      id,
      uid: indi.uid || `FT-GED-${String(index).padStart(3, "0")}`,
      name: displayName,
      lang: /[\u0980-\u09ff]/.test(displayName) ? "bn" : "en",
      draft: false,
      revision: 0,
      gender: indi.gender,
      birthYear: indi.birthYear,
      deathYear: indi.deathYear,
      biography: indi.biography.trim() || undefined,
    });
    index++;
  }

  // Link the first individual to ownerAccountId only if no explicit account link exists?
  // Leave accountId unset so the user can view neutral roles or use Compare From in the Relationship Calculator.
  const relationships = [];
  const edgeKeys = new Set();
  const pushEdge = (from, to, type) => {
    if (!from || !to || from === to) return;
    const key = type === "partner" ? `partner:${[from, to].sort().join(":")}` : `${type}:${from}:${to}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    relationships.push({ id: `${spaceId}-e${relationships.length + 1}`, from, to, type });
  };

  for (const fam of families.values()) {
    const husbId = fam.husb ? idMap.get(fam.husb) : null;
    const wifeId = fam.wife ? idMap.get(fam.wife) : null;
    if (husbId && wifeId) pushEdge(husbId, wifeId, "partner");
    for (const childXref of fam.children) {
      const childId = idMap.get(childXref);
      if (!childId) continue;
      if (husbId) pushEdge(husbId, childId, "parent");
      if (wifeId) pushEdge(wifeId, childId, "parent");
    }
  }

  const cleanSpaceName = String(fallbackName || "Imported Family").replace(/\.ged$/i, "").trim() || "Imported Family";

  return {
    id: spaceId,
    name: cleanSpaceName,
    lang: /[\u0980-\u09ff]/.test(cleanSpaceName) ? "bn" : "en",
    ownerId: ownerAccountId,
    imported: true,
    memberships: [{ accountId: ownerAccountId, status: "active", role: "owner" }],
    persons,
    relationships,
    graphRevision: 0,
    proposals: [],
    audit: [],
    claims: [],
    invites: [],
  };
}
