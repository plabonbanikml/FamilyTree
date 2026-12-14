import fs from "node:fs";

const schema = fs.readFileSync("prisma/schema.prisma", "utf8");
const models = [...schema.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)]
  .map((match) => ({ name: match[1], body: match[2] }));
const modelNames = new Set(models.map((model) => model.name));
const modelByName = new Map(models.map((model) => [model.name, model]));
const pages = [
  {
    title: "Identity, Family Space, and Tree",
    models: ["User", "UserSettings", "UserProfile", "ProfileImage", "AuthSession", "AuthAccount", "AuthVerification", "AuthRateLimit", "FamilySpace", "Membership", "Person", "Relationship", "Invitation", "JoinAttemptBucket", "PersonClaim", "RelationshipProposal", "AuditEvent", "Notification"],
  },
  {
    title: "Social, Communication, and Events",
    models: ["User", "FamilySpace", "Membership", "Notification", "ChatThread", "ChatParticipant", "ChatMessage", "ChatSendBucket", "FamilyEvent", "EventGuest", "EventTask", "EventExpense", "EventContribution", "EventPoll", "EventComment", "SocialPost", "SocialComment", "SocialReaction", "FriendConnection", "CelebrationWish"],
  },
  {
    title: "Emergency, Bridge, and Family Care",
    models: ["User", "FamilySpace", "Membership", "Person", "Notification", "EmergencyAlert", "EmergencySlot", "EmergencyUpdate", "EmergencyComment", "EmergencyAssignmentRequest", "EmergencyTask", "EmergencyBridgeCard", "EmergencyBridgeLog", "CareAccessGrant", "CarePrescription", "CareTask", "CareOccurrence"],
  },
];
const parsedModels = new Map();
const parseField = (line) => line.match(/^(\w+)\s+([\w]+)(\[\])?(\?)?\s*(.*)$/);
const listValues = (text, name) => {
  const match = text.match(new RegExp(name + ":\\s*\\[([^\\]]+)\\]"));
  return match ? match[1].split(",").map((value) => value.trim()) : [];
};

for (const model of models) {
  const compositeIds = [...model.body.matchAll(/@@id\(\[([^\]]+)\]/g)]
    .flatMap((match) => match[1].split(",").map((value) => value.trim()));
  const uniqueSets = [...model.body.matchAll(/@@(?:unique|id)\(\[([^\]]+)\]/g)]
    .map((match) => match[1].split(",").map((value) => value.trim()).sort().join(","));
  const fields = [];
  const scalars = new Map();
  const foreignKeys = new Set();
  const relations = [];

  for (const rawLine of model.body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
    const match = parseField(line);
    if (!match) continue;
    const [, name, type, isList, isOptional, attributes] = match;

    if (modelNames.has(type)) {
      const fkFields = listValues(attributes, "fields");
      const references = listValues(attributes, "references");
      if (fkFields.length) {
        fkFields.forEach((field) => foreignKeys.add(field));
        relations.push({
          name,
          target: type,
          fkFields,
          optional: Boolean(isOptional),
          relationName: attributes.match(/@relation\("([^"]+)"/)?.[1] || null,
          unique: uniqueSets.includes(fkFields.slice().sort().join(",")) ||
            (fkFields.length === 1 && scalars.get(fkFields[0])?.unique),
        });
      }
      continue;
    }
    if (isList) continue;

    const dbType = attributes.match(/@db\.(\w+)(?:\(([^)]+)\))?/);
    const sqlType = dbType ? dbType[1].toLowerCase() : ({
      String: "string", Int: "int", BigInt: "bigint", Float: "float", Decimal: "decimal",
      Boolean: "boolean", DateTime: "datetime", Json: "json", Bytes: "bytes",
    }[type] || type.toLowerCase());
    const field = {
      name,
      sqlType,
      physicalType: dbType?.[2] ? sqlType + "(" + dbType[2] + ")" : sqlType,
      optional: Boolean(isOptional),
      primary: attributes.includes("@id") || compositeIds.includes(name),
      unique: attributes.includes("@unique"),
    };
    fields.push(field);
    scalars.set(name, field);
  }
  parsedModels.set(model.name, { fields, foreignKeys, relations });
}

for (const model of models) {
  for (const relation of parsedModels.get(model.name).relations) {
    const inverse = modelByName.get(relation.target).body.split(/\r?\n/)
      .map((line) => parseField(line.trim()))
      .find((match) => {
        if (!match || match[2] !== model.name) return false;
        const inverseName = match[5].match(/@relation\("([^"]+)"/)?.[1] || null;
        return relation.relationName ? inverseName === relation.relationName : true;
      });
    relation.inverseIsList = Boolean(inverse?.[3]);
    relation.inverseOptional = Boolean(inverse?.[4]);
  }
}

const missing = models.map((model) => model.name)
  .filter((name) => !pages.some((page) => page.models.includes(name)));
if (missing.length) throw new Error("ERD pages omit models: " + missing.join(", "));

const codeMark = String.fromCharCode(96);
const fence = codeMark.repeat(3);
const diagrams = pages.map((page) => {
  const included = new Set(page.models);
  const lines = ["### " + page.title, "", fence + "mermaid", "erDiagram"];
  for (const modelName of page.models) {
    const model = parsedModels.get(modelName);
    lines.push("  " + modelName + " {");
    for (const field of model.fields) {
      const markers = [];
      if (field.primary) markers.push("PK");
      if (model.foreignKeys.has(field.name)) markers.push("FK");
      if (field.unique) markers.push("UK");
      const comment = field.physicalType + "; " + (field.optional ? "optional" : "required");
      lines.push("    " + field.sqlType + " " + field.name +
        (markers.length ? " " + markers.join(", ") : "") + " \"" + comment + "\"");
    }
    lines.push("  }");
  }
  for (const sourceName of page.models) {
    for (const relation of parsedModels.get(sourceName).relations) {
      if (!included.has(relation.target)) continue;
      const parentCardinality = relation.optional ? "o|" : "||";
      const childCardinality = relation.inverseIsList ? "o{" : relation.inverseOptional ? "o|" : "||";
      const label = relation.fkFields.length > 1
        ? relation.name + " (" + relation.fkFields.join("+") + ")"
        : relation.name;
      lines.push("  " + relation.target + " " + parentCardinality + "--" +
        childCardinality + " " + sourceName + " : " + label);
    }
  }
  lines.push(fence, "");
  return lines.join("\n");
});

const relationshipCount = [...parsedModels.values()]
  .reduce((count, model) => count + model.relations.length, 0);
const document = [
  "# FamilyTree Database ERD",
  "",
  "This is a source-grounded ERD snapshot of prisma/schema.prisma, split by domain for readability. Shared identity and family-space tables repeat where a domain needs them.",
  "",
  "**Schema coverage:** " + models.length + " models and " + relationshipCount +
    " declared foreign-key relationships. Fields show database types, PK/FK/UK markers, and nullability. Composite foreign keys list all participating columns.",
  "",
  "> This is a schema diagram, not a copy of database rows. prisma/schema.prisma remains authoritative if this generated snapshot becomes stale.",
  "",
  ...diagrams,
].join("\n");

fs.writeFileSync("docs/architecture/DATABASE_ERD.md", document, "utf8");
console.log(JSON.stringify({ models: models.length, relationships: relationshipCount, diagrams: pages.length }));
