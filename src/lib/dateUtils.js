export function toIsoDate(value) {
  return value ? value.toISOString().slice(0, 10) : null;
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function addDaysIso(dateStr, days) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00Z`) : new Date();
  if (Number.isNaN(base.getTime())) return todayIso();
  base.setUTCDate(base.getUTCDate() + Number(days || 0));
  return toIsoDate(base);
}
