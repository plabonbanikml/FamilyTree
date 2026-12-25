export const EMERGENCY_CATEGORIES = [
  "hospital",
  "accident",
  "blood",
  "medicine",
  "transport",
  "manpower",
  "financial",
  "missing",
  "other",
];

export function canViewEmergency(emergency, memberId) {
  if (!emergency) return false;
  const coords = Array.isArray(emergency.coordinators)
    ? emergency.coordinators
    : [];
  const participants = Array.isArray(emergency.participants)
    ? emergency.participants
    : [];
  const allowed = Array.isArray(emergency.allowedMemberIds)
    ? emergency.allowedMemberIds
    : [];
  return (
    emergency.visibility === "family" ||
    emergency.authorId === memberId ||
    coords.includes(memberId) ||
    participants.includes(memberId) ||
    allowed.includes(memberId)
  );
}

export function canManageEmergency(emergency, memberId) {
  if (!emergency || !memberId) return false;
  const coords = Array.isArray(emergency.coordinators)
    ? emergency.coordinators
    : [];
  return emergency.authorId === memberId || coords.includes(memberId);
}

export function supportStatus(emergency) {
  const slots = (emergency?.slots || []).filter(
    (slot) => slot.status !== "cancelled"
  );
  const tasks = (emergency?.tasks || []).filter(
    (task) => task.status !== "cancelled"
  );
  const totalSlotsNeed = slots.reduce((sum, s) => sum + Number(s.capacity || 0), 0);
  const totalTasksNeed = tasks.length;
  const totalNeed = totalSlotsNeed + totalTasksNeed;
  if (!totalNeed) return "needed";

  const filledSlots = slots.reduce(
    (sum, s) => sum + (Array.isArray(s.volunteers) ? s.volunteers.length : 0),
    0
  );
  const filledTasks = tasks.filter(
    (t) => t.status === "done" || t.status === "claimed" || t.status === "completed"
  ).length;
  const totalFilled = filledSlots + filledTasks;
  return totalFilled >= totalNeed
    ? "arranged"
    : totalFilled > 0
      ? "partial"
      : "needed";
}

export function isValidShift(start, end) {
  const first = new Date(start).getTime();
  const last = new Date(end).getTime();
  return Number.isFinite(first) && Number.isFinite(last) && last > first;
}

export function hasShiftConflict(
  emergencies,
  memberId,
  start,
  end,
  ignoreSlotId
) {
  const from = new Date(start).getTime();
  const to = new Date(end).getTime();
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return true;
  return (emergencies || []).some(
    (emergency) =>
      emergency.lifecycle === "active" &&
      (emergency.slots || []).some(
        (slot) =>
          slot.id !== ignoreSlotId &&
          (slot.volunteers || []).some(
            (v) => (v.userId || v.id) === memberId && v.status === "accepted"
          ) &&
          from < new Date(slot.end).getTime() &&
          to > new Date(slot.start).getTime()
      )
  );
}

export function joinShift(slot, memberId) {
  const volunteers = Array.isArray(slot?.volunteers) ? slot.volunteers : [];
  if (volunteers.some((person) => (person.userId || person.id) === memberId)) {
    return { ok: false, reason: "duplicate" };
  }
  if (
    volunteers.filter((person) => person.status === "accepted").length >=
    Number(slot.capacity || 1)
  ) {
    return { ok: false, reason: "full" };
  }
  return {
    ok: true,
    slot: {
      ...slot,
      volunteers: [
        ...volunteers,
        { id: memberId, userId: memberId, status: "accepted", duty: "upcoming" },
      ],
    },
  };
}

export function acceptAssignment(emergency, request) {
  if (!request || request.status !== "pending") {
    return { ok: false, reason: "notPending" };
  }
  if (request.kind === "slot") {
    const slot = (emergency.slots || []).find(
      (item) => item.id === request.itemId
    );
    if (!slot || slot.status === "cancelled") {
      return { ok: false, reason: "missing" };
    }
    const result = joinShift(slot, request.targetId);
    if (!result.ok) return result;
    return {
      ok: true,
      emergency: {
        ...emergency,
        slots: (emergency.slots || []).map((item) =>
          item.id === slot.id ? result.slot : item
        ),
      },
    };
  }
  return { ok: true, emergency };
}

export function defaultLocalDateTime(offsetHours) {
  const d = new Date(Date.now() + offsetHours * 3600_000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function taskCoverage(task) {
  if (!task) return 0;
  if (task.status === "done" || task.status === "completed") return 100;
  if (task.status === "claimed" || task.volunteerId) return 100;
  return 0;
}
