export function canViewEmergency(emergency, memberId) {
  return emergency.visibility === "family" || emergency.coordinators.includes(memberId) || emergency.participants.includes(memberId) || emergency.allowedMemberIds.includes(memberId);
}

export function canManageEmergency(emergency, memberId) {
  return emergency.coordinators.includes(memberId);
}

export function supportStatus(emergency) {
  const slots = emergency.slots.filter((slot) => slot.status !== "cancelled");
  const tasks = emergency.tasks.filter((task) => task.status !== "cancelled");
  const needs = [...slots.map((slot) => slot.capacity), ...tasks.map((task) => task.required)];
  if (!needs.length) return "needed";
  const filled = [...slots.map((slot) => slot.volunteers.filter((person) => person.status === "accepted").length), ...tasks.map((task) => task.status === "completed" ? task.required : task.volunteers.filter((person) => person.status === "accepted").length)];
  const totalNeed = needs.reduce((sum, value) => sum + value, 0);
  const totalFilled = filled.reduce((sum, value) => sum + value, 0);
  return totalFilled >= totalNeed ? "arranged" : totalFilled > 0 ? "partial" : "needed";
}

export function isValidShift(start, end) {
  const first = new Date(start).getTime();
  const last = new Date(end).getTime();
  return Number.isFinite(first) && Number.isFinite(last) && last > first;
}

export function hasShiftConflict(emergencies, memberId, start, end, ignoreSlotId) {
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return true;
  return emergencies.some((emergency) => emergency.lifecycle === "active" && emergency.slots.some((slot) => slot.id !== ignoreSlotId && slot.volunteers.some((volunteer) => volunteer.id === memberId && volunteer.status === "accepted") && from < new Date(slot.end).getTime() && to > new Date(slot.start).getTime()));
}

export function joinShift(slot, memberId) {
  if (slot.volunteers.some((person) => person.id === memberId)) return { ok: false, reason: "duplicate" };
  if (slot.volunteers.filter((person) => person.status === "accepted").length >= slot.capacity) return { ok: false, reason: "full" };
  return { ok: true, slot: { ...slot, volunteers: [...slot.volunteers, { id: memberId, status: "accepted", duty: "upcoming" }] } };
}

export function acceptAssignment(emergency, request) {
  if (!request || request.status !== "pending") return { ok: false, reason: "notPending" };
  if (request.kind === "slot") {
    const slot = emergency.slots.find((item) => item.id === request.itemId);
    if (!slot || slot.status === "cancelled") return { ok: false, reason: "missing" };
    const result = joinShift(slot, request.targetId);
    if (!result.ok) return result;
    return { ok: true, emergency: { ...emergency, slots: emergency.slots.map((item) => item.id === slot.id ? result.slot : item) } };
  }
  const task = emergency.tasks.find((item) => item.id === request.itemId);
  if (!task || ["completed", "cancelled"].includes(task.status)) return { ok: false, reason: "missing" };
  if (task.volunteers.some((person) => person.id === request.targetId)) return { ok: false, reason: "duplicate" };
  if (task.volunteers.filter((person) => person.status === "accepted").length >= task.required) return { ok: false, reason: "full" };
  return { ok: true, emergency: { ...emergency, tasks: emergency.tasks.map((item) => item.id === task.id ? { ...item, volunteers: [...item.volunteers, { id: request.targetId, status: "accepted" }], status: "assigned" } : item) } };
}

export function taskCoverage(task) {
  if (task.status === "completed") return 100;
  return Math.min(100, Math.round(task.volunteers.filter((person) => person.status === "accepted").length / task.required * 100));
}
export const EMERGENCY_CATEGORIES = ["hospital", "blood", "transport", "medicine", "financial", "missing", "manpower", "accident", "other"];
