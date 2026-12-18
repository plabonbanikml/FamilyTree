// RELA describes the associated person in relation to the current individual.
const ASSOCIATION_LABELS = new Map([
  ["stepParent", "step-parent"],
  ["guardian", "guardian"],
  ["reportedSibling", "reported sibling"],
  ["reportedRelative", "reported relative"],
]);
const ASSOCIATION_TYPES = new Map(Array.from(ASSOCIATION_LABELS, ([type, label]) => [label, type]));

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
  const indiIdMap = new Map(persons.map((p, idx) => [p.id, `@I${idx + 1}@`]));
  const personById = new Map(persons.map((p) => [p.id, p]));

  const famGroups = new Map();
  const getOrCreateFam = (parents) => {
    const key = JSON.stringify(parents);
    if (!famGroups.has(key)) {
      famGroups.set(key, {
        id: `@F${famGroups.size + 1}@`,
        parents,
        children: new Map(),
      });
    }
    return famGroups.get(key);
  };

  const childParents = new Map();
  const associations = new Map();
  for (const { from, to, type } of space?.relationships || []) {
    if (!indiIdMap.has(from) || !indiIdMap.has(to)) continue;
    if (type === "partner") {
      getOrCreateFam([from, to].sort());
    } else if (type === "parent" || type === "adoptiveParent") {
      if (!childParents.has(to)) childParents.set(to, new Map());
      childParents.get(to).set(from, type);
    } else if (ASSOCIATION_LABELS.has(type)) {
      if (!associations.has(to)) associations.set(to, []);
      associations.get(to).push({ from, type });
    }
  }

  // PEDI applies to the entire FAMC link. Separate families preserve mixed
  // parentage and avoid creating a partnership just because two people co-parent.
  for (const [childId, parents] of childParents) {
    const ids = Array.from(parents.keys()).sort();
    const couple = ids.length === 2 && famGroups.get(JSON.stringify(ids));
    if (couple && parents.get(ids[0]) === parents.get(ids[1])) {
      couple.children.set(childId, parents.get(ids[0]));
    } else {
      for (const [parentId, type] of parents) {
        getOrCreateFam([parentId]).children.set(childId, type);
      }
    }
  }

  // Track FAMS and FAMC per individual
  const famsByPerson = new Map(persons.map((p) => [p.id, []]));
  const famcByPerson = new Map(persons.map((p) => [p.id, []]));
  for (const fam of famGroups.values()) {
    for (const pid of fam.parents) famsByPerson.get(pid)?.push(fam.id);
    for (const [cid, type] of fam.children) famcByPerson.get(cid).push({ id: fam.id, type });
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
    if (person.visibility === "RESTRICTED") lines.push("1 _FT_VISIBILITY RESTRICTED");
    if (person.gender === "male") lines.push("1 SEX M");
    else if (person.gender === "female") lines.push("1 SEX F");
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
    for (const { id, type } of famcByPerson.get(person.id)) {
      lines.push(`1 FAMC ${id}`);
      if (type === "adoptiveParent") lines.push("2 PEDI adopted");
    }
    for (const { from, type } of associations.get(person.id) || []) {
      lines.push(`1 ASSO ${indiIdMap.get(from)}`, `2 RELA ${ASSOCIATION_LABELS.get(type)}`);
    }
  }

  for (const fam of famGroups.values()) {
    lines.push(`0 ${fam.id} FAM`);
    const [p1, p2] = fam.parents;
    const g1 = personById.get(p1)?.gender;
    const g2 = personById.get(p2)?.gender;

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

    for (const childId of fam.children.keys()) {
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
  let currentSubValue = null;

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
        if (individuals.has(xref)) throw new Error("invalidInput");
        currentRecord = {
          kind: "INDI",
          xref,
          name: "",
          gender: undefined,
          uid: "",
          birthYear: undefined,
          deathYear: undefined,
          biography: "",
          adoptedFamilies: new Set(),
          associations: [],
        };
        individuals.set(xref, currentRecord);
      } else if (tag === "FAM" && xref) {
        if (families.has(xref)) throw new Error("invalidInput");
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
        currentSubValue = value;
        if (tag === "NAME" && !currentRecord.name) {
          currentRecord.name = value.replace(/\//g, "").replace(/\s+/g, " ").trim();
        } else if (tag === "_FT_VISIBILITY") {
          if (!["FAMILY", "RESTRICTED"].includes(value)) throw new Error("invalidInput");
          currentRecord.visibility = value;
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
        if (currentSubTag === "FAMC" && tag === "PEDI" && value.toLowerCase() === "adopted") {
          currentRecord.adoptedFamilies.add(currentSubValue);
        } else if (currentSubTag === "ASSO" && tag === "RELA") {
          const type = ASSOCIATION_TYPES.get(value.toLowerCase());
          if (type) currentRecord.associations.push({ xref: currentSubValue, type });
        } else if (currentSubTag === "BIRT" && tag === "DATE") {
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
      visibility: indi.visibility || "FAMILY",
      birthYear: indi.birthYear,
      deathYear: indi.deathYear,
      biography: indi.biography.trim() || undefined,
    });
    index++;
  }

  const relationships = [];
  const edgeKeys = new Set();
  const pushEdge = (from, to, type) => {
    if (!from || !to) throw new Error("missingPerson");
    if (from === to) throw new Error("selfRelationship");
    const symmetric = ["partner", "reportedSibling", "reportedRelative"].includes(type);
    const key = symmetric ? `${type}:${[from, to].sort().join(":")}` : `${type}:${from}:${to}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    relationships.push({ id: `${spaceId}-e${relationships.length + 1}`, from, to, type });
  };

  for (const fam of families.values()) {
    const husbId = fam.husb ? idMap.get(fam.husb) : null;
    const wifeId = fam.wife ? idMap.get(fam.wife) : null;
    if ((fam.husb && !husbId) || (fam.wife && !wifeId)) throw new Error("missingPerson");
    if (husbId && wifeId) pushEdge(husbId, wifeId, "partner");
    for (const childXref of fam.children) {
      const childId = idMap.get(childXref);
      if (!childId) throw new Error("missingPerson");
      const type = individuals.get(childXref).adoptedFamilies.has(fam.xref) ? "adoptiveParent" : "parent";
      if (husbId) pushEdge(husbId, childId, type);
      if (wifeId) pushEdge(wifeId, childId, type);
    }
  }

  for (const [xref, person] of individuals) {
    for (const association of person.associations) {
      pushEdge(idMap.get(association.xref), idMap.get(xref), association.type);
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
