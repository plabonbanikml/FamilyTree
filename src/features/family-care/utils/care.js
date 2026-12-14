const DAY_MS = 86400000;
export const CARE_CATEGORIES = ["medical", "nutrition", "hydration", "physical", "appointment", "wellness", "daily", "custom"];

export function isValidCareRange(start, end) {
  const first = new Date(`${start}T00:00:00`).getTime();
  const last = new Date(`${end}T23:59:59`).getTime();
  return Number.isFinite(first) && Number.isFinite(last) && last >= first;
}

export function canAccessCare(grants, caregiverId, recipientId, category) {
  return grants.some((grant) => grant.caregiverId === caregiverId && grant.recipientId === recipientId && grant.status === "accepted" && grant.categories.includes(category));
}

export function listOccurrences(tasks, from, days = 1) {
  const result = [];
  const first = new Date(`${from}T00:00:00Z`);
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(first.getTime() + offset * DAY_MS).toISOString().slice(0, 10);
    for (const task of tasks) {
      if (task.cancelled || date < task.startDate || date > task.endDate) continue;
      const deltaDays = Math.floor((new Date(`${date}T00:00:00Z`) - new Date(`${task.startDate}T00:00:00Z`)) / DAY_MS);
      const day = new Date(`${date}T00:00:00Z`).getUTCDay();
      const recurring = task.recurrence === "daily" || task.recurrence === "weekly" && deltaDays % 7 === 0 || task.recurrence === "custom" && task.weekdays?.includes(day) || task.recurrence === "once" && deltaDays === 0;
      if (!recurring) continue;
      for (const time of task.times) {
        const existing = task.occurrences.find((item) => item.date === date && item.time === time);
        const status = existing?.status || (date === from && time <= "12:00" ? "due" : "upcoming");
        result.push({ task, date, time, status, occurrenceId: `${task.id}:${date}:${time}`, occurrence: existing });
      }
    }
  }
  return result.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

export function updateOccurrence(tasks, taskId, date, time, status, actorId, now = new Date().toISOString()) {
  if (!["completed", "snoozed", "skipped", "unconfirmed"].includes(status)) return tasks;
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    const exists = task.occurrences.some((item) => item.date === date && item.time === time);
    if (exists && task.occurrences.find((item) => item.date === date && item.time === time).status === status) return task;
    const occurrence = { date, time, status, actorId, confirmedAt: now };
    return { ...task, occurrences: exists ? task.occurrences.map((item) => item.date === date && item.time === time ? occurrence : item) : [...task.occurrences, occurrence] };
  });
}

export function hasScheduleConflict(tasks, candidate) {
  return tasks.some((task) => !task.cancelled && task.id !== candidate.id && task.recipientId === candidate.recipientId && task.category === candidate.category && task.startDate === candidate.startDate && task.times.some((time) => candidate.times.includes(time)) && task.title.trim().toLocaleLowerCase() === candidate.title.trim().toLocaleLowerCase());
}
