export const CARE_CATEGORIES = [
  "medical",
  "nutrition",
  "hydration",
  "physical",
  "appointment",
  "wellness",
  "daily",
  "custom",
];

const VALID_CATEGORIES = new Set(CARE_CATEGORIES);

export function normalizedCareCategories(value) {
  if (!Array.isArray(value) || value.length === 0) return ["daily"];
  return [...new Set(value.filter((category) => VALID_CATEGORIES.has(category)))];
}

export function hasCareGrant(grants, { spaceId, recipientPersonId, recipientName, category }) {
  if (!VALID_CATEGORIES.has(category)) return false;
  const name = String(recipientName || "").trim();
  return grants.some((grant) => {
    if (grant.spaceId !== spaceId || !Array.isArray(grant.categoriesJson) ||
        !grant.categoriesJson.includes(category)) return false;
    if (grant.recipientPersonId) return grant.recipientPersonId === recipientPersonId;
    return !recipientPersonId && Boolean(name) && grant.recipientName === name;
  });
}

export function canReadCareTask(context, task) {
  return ["OWNER", "ADMIN"].includes(context.membershipBySpace.get(task.spaceId)?.role) ||
    task.assignedToUserId === context.userId ||
    context.recipientIds.has(task.recipientPersonId) ||
    hasCareGrant(context.acceptedGrants, task);
}

export function canReadCarePrescription(context, prescription) {
  return ["OWNER", "ADMIN"].includes(context.membershipBySpace.get(prescription.spaceId)?.role) ||
    context.recipientIds.has(prescription.recipientPersonId) ||
    (Array.isArray(prescription.sharedWithJson) &&
      prescription.sharedWithJson.includes(context.userId)) ||
    hasCareGrant(context.acceptedGrants, { ...prescription, category: "medical" });
}

const DAY_MS = 86400000;

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(baseIso, days) {
  return new Date(new Date(`${baseIso}T00:00:00Z`).getTime() + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function isValidCareRange(start, end) {
  const first = new Date(`${start}T00:00:00`).getTime();
  const last = new Date(`${end}T23:59:59`).getTime();
  return Number.isFinite(first) && Number.isFinite(last) && last >= first;
}

export function canAccessCare(grants, caregiverId, recipientId, category) {
  return (grants || []).some(
    (grant) =>
      grant.caregiverId === caregiverId &&
      (grant.recipientPersonId || grant.recipientId) === recipientId &&
      grant.status === "accepted" &&
      Array.isArray(grant.categories) &&
      grant.categories.includes(category)
  );
}

export function listOccurrences(tasks, from, days = 1) {
  const result = [];
  const first = new Date(`${from}T00:00:00Z`);
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(first.getTime() + offset * DAY_MS)
      .toISOString()
      .slice(0, 10);
    for (const task of tasks || []) {
      if (task.cancelled || date < task.startDate || date > task.endDate) continue;
      const deltaDays = Math.floor(
        (new Date(`${date}T00:00:00Z`) -
          new Date(`${task.startDate}T00:00:00Z`)) /
          DAY_MS
      );
      const day = new Date(`${date}T00:00:00Z`).getUTCDay();
      const recurring =
        task.recurrence === "daily" ||
        (task.recurrence === "weekly" && deltaDays % 7 === 0) ||
        (task.recurrence === "custom" && task.weekdays?.includes(day)) ||
        (task.recurrence === "once" && deltaDays === 0);
      if (!recurring) continue;
      for (const time of task.times || []) {
        const existing = (task.occurrences || []).find(
          (item) => item.date === date && item.time === time
        );
        const status =
          existing?.status ||
          (date < todayIso || (date === todayIso && time <= nowTime)
            ? "due"
            : "upcoming");
        result.push({
          task,
          date,
          time,
          status,
          occurrenceId: `${task.id}:${date}:${time}`,
          occurrence: existing,
        });
      }
    }
  }
  return result.sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
}

export function updateOccurrence(
  tasks,
  taskId,
  date,
  time,
  status,
  actorId,
  now = new Date().toISOString()
) {
  if (!["completed", "snoozed", "skipped", "unconfirmed"].includes(status)) {
    return tasks;
  }
  return (tasks || []).map((task) => {
    if (task.id !== taskId) return task;
    const occ = Array.isArray(task.occurrences) ? task.occurrences : [];
    const existing = occ.find(
      (item) => item.date === date && item.time === time
    );
    if (existing && existing.status === status) return task;
    const nextOcc = { date, time, status, actorId, confirmedAt: now };
    return {
      ...task,
      occurrences: existing
        ? occ.map((item) =>
            item.date === date && item.time === time ? nextOcc : item
          )
        : [...occ, nextOcc],
    };
  });
}

export function hasScheduleConflict(tasks, candidate) {
  return (tasks || []).some(
    (task) =>
      !task.cancelled &&
      task.id !== candidate.id &&
      (task.recipientPersonId || task.recipientName) ===
        (candidate.recipientPersonId || candidate.recipientName) &&
      task.category === candidate.category &&
      task.startDate === candidate.startDate &&
      (task.times || []).some((time) => (candidate.times || []).includes(time)) &&
      task.title.trim().toLocaleLowerCase() ===
        candidate.title.trim().toLocaleLowerCase()
  );
}
