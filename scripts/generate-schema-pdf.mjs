import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SCHEMA_PATH = path.join(ROOT, "prisma", "schema.prisma");
const DOCS_DIR = path.join(ROOT, "docs");
const HTML_OUT = path.join(DOCS_DIR, "FamilyTree_Database_Schema_Diagram.html");
const PDF_OUT = path.join(DOCS_DIR, "FamilyTree_Database_Schema_Diagram.pdf");

const DOMAINS = [
  {
    id: "auth",
    title: "1. Authentication, Identity & User Profile",
    color: "#67466F",
    soft: "#F6F0F8",
    hubs: ["User"],
    models: ["User", "UserSettings", "UserProfile", "ProfileImage", "AuthSession", "AuthAccount", "AuthVerification", "AuthRateLimit"],
  },
  {
    id: "tree",
    title: "2. Family Space, Tree Graph & Governance",
    color: "#2E6F5E",
    soft: "#EEF7F4",
    hubs: ["FamilySpace", "User"],
    models: ["FamilySpace", "Membership", "Invitation", "Person", "Relationship", "RelationshipProposal", "PersonClaim", "MergeEvent", "AuditLog", "Notification"],
  },
  {
    id: "events",
    title: "3. Family Events & Celebrations",
    color: "#B4692D",
    soft: "#FDF5EE",
    hubs: ["FamilyEvent", "FamilySpace", "User"],
    models: ["FamilyEvent", "EventGuest", "EventTask", "EventExpense", "EventContribution", "EventPoll", "EventComment", "CelebrationWish"],
  },
  {
    id: "social",
    title: "4. Social Feed & Verified Friends",
    color: "#2C5E9E",
    soft: "#EFF5FC",
    hubs: ["SocialPost", "FamilySpace", "User"],
    models: ["SocialPost", "SocialComment", "SocialReaction", "FriendConnection"],
  },
  {
    id: "messaging",
    title: "5. Family Messaging & Live Rooms",
    color: "#7C4D8B",
    soft: "#F7F1FA",
    hubs: ["ChatThread", "FamilySpace", "User"],
    models: ["ChatThread", "ChatParticipant", "ChatMessage", "ChatSendBucket"],
  },
  {
    id: "emergency",
    title: "6. Emergency Feed & Emergency Bridge QR",
    color: "#B83B4B",
    soft: "#FDF1F3",
    hubs: ["EmergencyAlert", "EmergencyBridgeCard", "FamilySpace", "User"],
    models: ["EmergencyAlert", "EmergencySlot", "EmergencyUpdate", "EmergencyComment", "EmergencyAssignmentRequest", "EmergencyTask", "EmergencyBridgeCard", "EmergencyBridgeLog"],
  },
  {
    id: "care",
    title: "7. Family Care & Elder Support",
    color: "#1F7A7A",
    soft: "#EDF8F8",
    hubs: ["CareTask", "CarePrescription", "FamilySpace", "User"],
    models: ["CareAccessGrant", "CarePrescription", "CareTask", "CareOccurrence"],
  },
];

function parseSchema(src) {
  const models = new Map();
  const modelRegex = /model\s+(\w+)\s*\{([\s\S]*?)\n\}/g;
  let match;
  while ((match = modelRegex.exec(src)) !== null) {
    const name = match[1];
    const body = match[2];
    const fields = [];
    const relations = [];
    const compositePk = new Set();

    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//")) continue;
      if (line.startsWith("@@id(")) {
        const m = line.match(/@@id\(\[([^\]]+)\]\)/);
        if (m) m[1].split(",").forEach((s) => compositePk.add(s.trim()));
        continue;
      }
      if (line.startsWith("@@")) continue;

      const parts = line.split(/\s+/);
      if (parts.length < 2) continue;
      const fieldName = parts[0];
      const fieldType = parts[1];
      const rest = parts.slice(2).join(" ");

      const relMatch = rest.match(/@relation\(([^)]*)\)/);
      if (relMatch && relMatch[1].includes("fields:")) {
        const fMatch = relMatch[1].match(/fields:\s*\[([^\]]+)\]/);
        const rMatch = relMatch[1].match(/references:\s*\[([^\]]+)\]/);
        const delMatch = relMatch[1].match(/onDelete:\s*(\w+)/);
        if (fMatch && rMatch) {
          relations.push({
            fromModel: name,
            fromField: fMatch[1].trim(),
            toModel: fieldType.replace(/[?[\]]/g, ""),
            toField: rMatch[1].trim(),
            onDelete: delMatch ? delMatch[1] : "Restrict",
          });
        }
        continue;
      }

      if (
        fieldType.endsWith("[]") ||
        (/^[A-Z]/.test(fieldType) &&
          !["String", "Int", "Float", "Boolean", "DateTime", "Json", "Bytes", "BigInt", "Decimal"].includes(fieldType.replace("?", "")) &&
          rest.includes("@relation"))
      ) {
        continue;
      }

      const isPk = rest.includes("@id") || compositePk.has(fieldName);
      const isUnique = rest.includes("@unique");
      const isNullable = fieldType.endsWith("?");

      fields.push({
        name: fieldName,
        type: fieldType.replace("?", ""),
        isPk,
        isUnique,
        isNullable,
        isFk: false,
      });
    }

    const fkSet = new Set(relations.flatMap((r) => r.fromField.split(",").map((s) => s.trim())));
    for (const f of fields) {
      if (compositePk.has(f.name)) f.isPk = true;
      if (fkSet.has(f.name)) f.isFk = true;
    }

    models.set(name, { name, fields, relations });
  }
  return models;
}

function esc(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderModelCard(model, domain, isExternal = false) {
  const shownFields = isExternal ? model.fields.slice(0, 4) : model.fields.slice(0, 12);
  const extraCount = model.fields.length - shownFields.length;
  const rows = shownFields
    .map((f) => {
      const badges = [
        f.isPk ? `<span class="badge pk">PK</span>` : "",
        f.isFk ? `<span class="badge fk">FK</span>` : "",
        f.isUnique && !f.isPk ? `<span class="badge uq">UQ</span>` : "",
      ]
        .filter(Boolean)
        .join("");
      return `<tr>
        <td class="col-name">${badges}<span>${esc(f.name)}</span></td>
        <td class="col-type">${esc(f.type)}${f.isNullable ? "?" : ""}</td>
      </tr>`;
    })
    .join("");

  const extraRow = extraCount > 0
    ? `<tr><td colspan="2" class="more-cols">+ ${extraCount} more columns</td></tr>`
    : "";

  const headerBg = isExternal ? "#4B4453" : domain.color;
  return `<div class="table-card ${isExternal ? "external-hub" : ""}" data-model="${esc(model.name)}" style="border-color:${headerBg}">
    <div class="table-head" style="background:${headerBg}">
      <span>${esc(model.name)}${isExternal ? " (Hub)" : ""}</span>
      <span class="col-count">${model.fields.length} cols</span>
    </div>
    <table class="col-table"><tbody>${rows}${extraRow}</tbody></table>
  </div>`;
}

function buildHtml(models) {
  const totalModels = models.size;
  const allRelations = [...models.values()].flatMap((m) => m.relations);

  const assigned = new Set(DOMAINS.flatMap((d) => d.models));
  const extra = [...models.keys()].filter((k) => !assigned.has(k));
  if (extra.length) DOMAINS[0].models.push(...extra);

  const domainSections = DOMAINS.map((domain) => {
    const domainModels = domain.models.map((n) => models.get(n)).filter(Boolean);
    const domainModelNames = new Set(domainModels.map((m) => m.name));
    const domainRels = domainModels.flatMap((m) => m.relations);

    // Top row = hub / parent models (including external hubs referenced by this domain)
    const referencedExternal = [...new Set(domainRels.map((r) => r.toModel).filter((t) => !domainModelNames.has(t)))];
    const topNames = [...new Set([...domain.hubs, ...referencedExternal])].filter((n) => models.has(n));
    const topSet = new Set(topNames);
    const childModels = domainModels.filter((m) => !topSet.has(m.name));

    const topHtml = topNames
      .map((n) => renderModelCard(models.get(n), domain, !domainModelNames.has(n)))
      .join("\n");
    const childHtml = childModels.map((m) => renderModelCard(m, domain, false)).join("\n");

    const edgesJson = JSON.stringify(
      domainRels.map((r) => ({
        from: r.fromModel,
        to: r.toModel,
        label: r.fromField,
      })),
    ).replace(/</g, "\\u003c");

    return `<section class="domain-section">
      <div class="domain-banner" style="background:${domain.soft}; border-left: 5px solid ${domain.color}">
        <h2 style="color:${domain.color}">${esc(domain.title)} — Entity Relationship Diagram</h2>
        <span class="domain-meta">${domainModels.length} tables &middot; ${domainRels.length} FK lines</span>
      </div>
      <div class="er-stage" data-color="${domain.color}" data-edges='${edgesJson}'>
        <svg class="er-svg" xmlns="http://www.w3.org/2000/svg"></svg>
        <div class="er-row er-parents">${topHtml}</div>
        <div class="er-row er-children">${childHtml}</div>
      </div>
    </section>`;
  }).join("\n");

  const summaryRows = DOMAINS.map((d) => {
    const list = d.models.filter((m) => models.has(m));
    return `<tr>
      <td><span class="dot" style="background:${d.color}"></span><strong>${esc(d.title)}</strong></td>
      <td style="text-align:center;font-weight:700">${list.length}</td>
      <td style="font-size:10.5px;color:#4a4452">${list.map(esc).join(", ")}</td>
    </tr>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>FamilyTree — Database ER Schema Diagram</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    background: #FAF8F5;
    color: #26212A;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .cover-page { page-break-after: always; display: flex; flex-direction: column; gap: 12px; }
  .hero {
    background: linear-gradient(135deg, #67466F 0%, #4A3052 100%);
    color: #fff;
    border-radius: 14px;
    padding: 18px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .hero h1 { margin: 0; font-size: 23px; }
  .hero p { margin: 4px 0 0; font-size: 11.5px; opacity: 0.9; }
  .stats-row { display: flex; gap: 10px; }
  .stat-pill { background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.25); border-radius: 10px; padding: 7px 14px; text-align: center; min-width: 82px; }
  .stat-pill .num { font-size: 18px; font-weight: 800; color: #F2D6B3; }
  .stat-pill .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 0.6px; }
  .overview-grid { display: grid; grid-template-columns: 1.15fr 1fr; gap: 14px; align-items: start; }
  .panel { background: #fff; border: 1px solid #E5DFD7; border-radius: 12px; padding: 12px 15px; }
  .panel h3 { margin: 0 0 8px; font-size: 12px; color: #67466F; text-transform: uppercase; letter-spacing: 0.5px; }
  .summary-table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  .summary-table th { text-align: left; background: #F5F1EC; padding: 5px 8px; border-bottom: 1px solid #E0D8CE; font-size: 9.5px; text-transform: uppercase; color: #5C5364; }
  .summary-table td { padding: 5px 8px; border-bottom: 1px solid #EFEAE3; vertical-align: top; }
  .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
  .legend-bar { display: flex; gap: 14px; align-items: center; font-size: 10px; color: #554D5D; background: #fff; border: 1px solid #E5DFD7; border-radius: 10px; padding: 7px 14px; }

  .domain-section { page-break-before: always; }
  .domain-banner { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; border-radius: 10px; margin-bottom: 10px; }
  .domain-banner h2 { margin: 0; font-size: 14px; }
  .domain-meta { font-size: 10.5px; font-weight: 600; color: #5C5364; }

  .er-stage {
    position: relative;
    background: #FFFFFF;
    border: 1px solid #E5DFD7;
    border-radius: 12px;
    padding: 16px 14px 18px;
    min-height: 540px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 56px;
  }
  .er-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 1;
  }
  .er-row {
    position: relative;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: flex-start;
    gap: 14px;
  }
  .table-card {
    width: 195px;
    background: #fff;
    border: 1.5px solid #67466F;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 5px rgba(38,33,42,0.08);
  }
  .table-card.external-hub {
    border-style: dashed;
    background: #FAF8F5;
  }
  .table-head {
    color: #fff;
    padding: 4px 8px;
    font-size: 10px;
    font-weight: 700;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .col-count { font-size: 8.5px; opacity: 0.85; font-weight: 500; }
  .col-table { width: 100%; border-collapse: collapse; font-size: 8.5px; }
  .col-table tr { border-bottom: 1px solid #F2EDE7; }
  .col-table tr:last-child { border-bottom: none; }
  .col-table td { padding: 2px 6px; }
  .col-name { font-weight: 600; color: #26212A; white-space: nowrap; }
  .col-type { text-align: right; color: #6F6578; font-family: Consolas, monospace; font-size: 8px; }
  .more-cols { text-align: center; color: #7C7286; font-style: italic; font-size: 8px; background: #FAF8F5; }
  .badge { display: inline-block; font-size: 7px; font-weight: 800; padding: 0.5px 3px; border-radius: 3px; margin-right: 3px; }
  .badge.pk { background: #F5E6C8; color: #8A5A12; border: 1px solid #DFC28B; }
  .badge.fk { background: #EFE4F3; color: #67466F; border: 1px solid #D4BDDD; }
  .badge.uq { background: #E0F2F1; color: #1B6B63; border: 1px solid #A8DAD4; }
</style>
</head>
<body>

<div class="cover-page">
  <div class="hero">
    <div>
      <h1>FamilyTree — Relational Database ER Schema Diagram</h1>
      <p>MariaDB 10.11 (XAMPP) &middot; Prisma ORM v7.10.1 &middot; 46 Normalized Tables &middot; Full Crow&apos;s-Foot / 1:N ER Connectors</p>
    </div>
    <div class="stats-row">
      <div class="stat-pill"><div class="num">${totalModels}</div><div class="lbl">Tables</div></div>
      <div class="stat-pill"><div class="num">${allRelations.length}</div><div class="lbl">FK Lines</div></div>
      <div class="stat-pill"><div class="num">7</div><div class="lbl">ER Pages</div></div>
    </div>
  </div>

  <div class="overview-grid">
    <div class="panel">
      <h3>High-Level Entity-Relationship Architecture (Hub &amp; Spoke)</h3>
      <svg viewBox="0 0 640 330" width="100%" height="315" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#67466F" />
          </marker>
        </defs>
        <line x1="210" y1="165" x2="410" y2="165" stroke="#67466F" stroke-width="2.2" marker-end="url(#arr)" marker-start="url(#arr)" />
        <text x="310" y="156" text-anchor="middle" font-size="9.5" fill="#67466F" font-weight="700">Membership (N:M)</text>
        <line x1="130" y1="78" x2="130" y2="132" stroke="#67466F" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="130" y1="198" x2="130" y2="252" stroke="#2C5E9E" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="495" y1="132" x2="495" y2="78" stroke="#2E6F5E" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="430" y1="132" x2="317" y2="78" stroke="#B4692D" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="440" y1="198" x2="305" y2="252" stroke="#7C4D8B" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="495" y1="198" x2="465" y2="252" stroke="#B83B4B" stroke-width="1.8" marker-end="url(#arr)" />
        <line x1="555" y1="198" x2="585" y2="252" stroke="#1F7A7A" stroke-width="1.8" marker-end="url(#arr)" />

        <rect x="35" y="18" width="190" height="58" rx="10" fill="#F6F0F8" stroke="#67466F" stroke-width="1.8" />
        <text x="130" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="#67466F">Auth &amp; Profile (7)</text>
        <text x="130" y="56" text-anchor="middle" font-size="9" fill="#4A4452">Session, Account, Profile, Image</text>

        <rect x="240" y="18" width="155" height="58" rx="10" fill="#FDF5EE" stroke="#B4692D" stroke-width="1.8" />
        <text x="317" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="#B4692D">Events &amp; Wishes (8)</text>
        <text x="317" y="56" text-anchor="middle" font-size="9" fill="#4A4452">Event, Guest, Task, Poll, Wish</text>

        <rect x="410" y="18" width="195" height="58" rx="10" fill="#EEF7F4" stroke="#2E6F5E" stroke-width="1.8" />
        <text x="507" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="#2E6F5E">Family Tree Graph (9)</text>
        <text x="507" y="56" text-anchor="middle" font-size="9" fill="#4A4452">Person, Relationship, Proposal</text>

        <rect x="50" y="134" width="160" height="62" rx="12" fill="#67466F" />
        <text x="130" y="160" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">User (Core Hub)</text>
        <text x="130" y="178" text-anchor="middle" font-size="9.5" fill="#F2D6B3">PK: id (UUID) &middot; email (UQ)</text>

        <rect x="412" y="134" width="175" height="62" rx="12" fill="#2E6F5E" />
        <text x="499" y="160" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">FamilySpace (Hub)</text>
        <text x="499" y="178" text-anchor="middle" font-size="9.5" fill="#D5EFE7">PK: id (UUID) &middot; ownerId (FK)</text>

        <rect x="20" y="254" width="185" height="58" rx="10" fill="#EFF5FC" stroke="#2C5E9E" stroke-width="1.8" />
        <text x="112" y="276" text-anchor="middle" font-size="11" font-weight="700" fill="#2C5E9E">Social &amp; Friends (4)</text>
        <text x="112" y="292" text-anchor="middle" font-size="9" fill="#4A4452">SocialPost, Comment, Reaction</text>

        <rect x="218" y="254" width="165" height="58" rx="10" fill="#F7F1FA" stroke="#7C4D8B" stroke-width="1.8" />
        <text x="300" y="276" text-anchor="middle" font-size="11" font-weight="700" fill="#7C4D8B">Messaging &amp; Rooms (4)</text>
        <text x="300" y="292" text-anchor="middle" font-size="9" fill="#4A4452">Thread, Participant, Message</text>

        <rect x="396" y="254" width="128" height="58" rx="10" fill="#FDF1F3" stroke="#B83B4B" stroke-width="1.8" />
        <text x="460" y="276" text-anchor="middle" font-size="10.5" font-weight="700" fill="#B83B4B">Emergency (8)</text>
        <text x="460" y="292" text-anchor="middle" font-size="8.5" fill="#4A4452">Alert, Slot, Bridge QR</text>

        <rect x="534" y="254" width="96" height="58" rx="10" fill="#EDF8F8" stroke="#1F7A7A" stroke-width="1.8" />
        <text x="582" y="276" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1F7A7A">Care (4)</text>
        <text x="582" y="292" text-anchor="middle" font-size="8.5" fill="#4A4452">Grant, Rx, Task</text>
      </svg>
    </div>

    <div class="panel">
      <h3>Domain Breakdown (All ${totalModels} MariaDB Tables)</h3>
      <table class="summary-table">
        <thead><tr><th>Domain</th><th style="text-align:center">Tables</th><th>Models Included</th></tr></thead>
        <tbody>${summaryRows}</tbody>
      </table>
    </div>
  </div>

  <div class="legend-bar">
    <strong>ER Legend:</strong>
    <span><span class="badge pk">PK</span> Primary Key</span>
    <span><span class="badge fk">FK</span> Foreign Key</span>
    <span><span class="badge uq">UQ</span> Unique</span>
    <span><b>1 &mdash;&mdash;&gt; N</b> Parent-to-Child Foreign Key Line</span>
    <span style="border:1px dashed #4B4453;padding:1px 5px;border-radius:4px">Dashed Box</span> External Hub Table
  </div>
</div>

${domainSections}

<script>
  (function drawAllErLines() {
    const NS = "http://www.w3.org/2000/svg";
    document.querySelectorAll(".er-stage").forEach((stage, stageIdx) => {
      const svg = stage.querySelector(".er-svg");
      const color = stage.dataset.color || "#67466F";
      const edges = JSON.parse(stage.dataset.edges || "[]");
      const stageRect = stage.getBoundingClientRect();
      svg.setAttribute("viewBox", "0 0 " + stageRect.width + " " + stageRect.height);

      const defs = document.createElementNS(NS, "defs");
      const marker = document.createElementNS(NS, "marker");
      const markerId = "er-arr-" + stageIdx;
      marker.setAttribute("id", markerId);
      marker.setAttribute("viewBox", "0 0 10 10");
      marker.setAttribute("refX", "8");
      marker.setAttribute("refY", "5");
      marker.setAttribute("markerWidth", "6");
      marker.setAttribute("markerHeight", "6");
      marker.setAttribute("orient", "auto");
      const arrowPath = document.createElementNS(NS, "path");
      arrowPath.setAttribute("d", "M 0 1 L 10 5 L 0 9 z");
      arrowPath.setAttribute("fill", color);
      marker.appendChild(arrowPath);
      defs.appendChild(marker);
      svg.appendChild(defs);

      const cardMap = new Map();
      stage.querySelectorAll(".table-card[data-model]").forEach((el) => {
        const r = el.getBoundingClientRect();
        cardMap.set(el.dataset.model, {
          left: r.left - stageRect.left,
          right: r.right - stageRect.left,
          top: r.top - stageRect.top,
          bottom: r.bottom - stageRect.top,
          cx: (r.left + r.right) / 2 - stageRect.left,
          cy: (r.top + r.bottom) / 2 - stageRect.top,
        });
      });

      const pairCount = new Map();
      edges.forEach((edge, idx) => {
        const child = cardMap.get(edge.from);
        const parent = cardMap.get(edge.to);
        if (!child || !parent || edge.from === edge.to) return;

        const key = edge.from + "->" + edge.to;
        const offsetIdx = pairCount.get(key) || 0;
        pairCount.set(key, offsetIdx + 1);
        const spread = (offsetIdx - 0.5) * 14;

        let x1 = parent.cx + spread;
        let y1 = parent.bottom;
        let x2 = child.cx + spread;
        let y2 = child.top;

        if (Math.abs(parent.cy - child.cy) < 40) {
          // Same row horizontal connection
          if (parent.cx < child.cx) {
            x1 = parent.right;
            y1 = parent.cy + spread;
            x2 = child.left;
            y2 = child.cy + spread;
          } else {
            x1 = parent.left;
            y1 = parent.cy + spread;
            x2 = child.right;
            y2 = child.cy + spread;
          }
        } else if (parent.cy > child.cy) {
          y1 = parent.top;
          y2 = child.bottom;
        }

        const midY = (y1 + y2) / 2 + ((idx % 5) - 2) * 5;
        const path = document.createElementNS(NS, "path");
        const d =
          Math.abs(parent.cy - child.cy) < 40
            ? "M " + x1 + " " + y1 + " C " + (x1 + x2) / 2 + " " + (y1 - 18) + ", " + (x1 + x2) / 2 + " " + (y2 - 18) + ", " + x2 + " " + y2
            : "M " + x1 + " " + y1 + " C " + x1 + " " + midY + ", " + x2 + " " + midY + ", " + x2 + " " + y2;

        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", color);
        path.setAttribute("stroke-width", "1.5");
        path.setAttribute("stroke-opacity", "0.78");
        path.setAttribute("marker-end", "url(#" + markerId + ")");
        svg.appendChild(path);

        // Start dot ("1" side on parent)
        const dot = document.createElementNS(NS, "circle");
        dot.setAttribute("cx", x1);
        dot.setAttribute("cy", y1);
        dot.setAttribute("r", "3");
        dot.setAttribute("fill", color);
        svg.appendChild(dot);

        // Cardinality label "1:N" near child end
        const lx = x2 + (x1 < x2 ? -14 : 6);
        const ly = y2 + (y1 < y2 ? -5 : 11);
        const lbl = document.createElementNS(NS, "text");
        lbl.setAttribute("x", lx);
        lbl.setAttribute("y", ly);
        lbl.setAttribute("font-size", "8");
        lbl.setAttribute("font-weight", "700");
        lbl.setAttribute("fill", color);
        lbl.textContent = "N";
        svg.appendChild(lbl);
      });
    });
  })();
</script>

</body>
</html>`;
}

function main() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  const schemaSrc = fs.readFileSync(SCHEMA_PATH, "utf8");
  const models = parseSchema(schemaSrc);
  const html = buildHtml(models);
  fs.writeFileSync(HTML_OUT, html, "utf8");
  console.log(`Generated ER HTML with SVG lines: ${HTML_OUT} (${models.size} models)`);

  const browserCandidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ];
  const browser = browserCandidates.find((p) => fs.existsSync(p));
  if (!browser) throw new Error("Microsoft Edge or Chrome not found for PDF rendering.");

  const fileUrl = pathToFileURL(HTML_OUT).href;
  const res = spawnSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      "--virtual-time-budget=3000",
      `--print-to-pdf=${PDF_OUT}`,
      fileUrl,
    ],
    { stdio: "inherit" },
  );
  if (res.status !== 0 || !fs.existsSync(PDF_OUT)) {
    throw new Error(`PDF generation failed (exit ${res.status})`);
  }
  const sizeKb = Math.round(fs.statSync(PDF_OUT).size / 1024);
  console.log(`Generated ER Diagram PDF: ${PDF_OUT} (${sizeKb} KB)`);
}

main();
