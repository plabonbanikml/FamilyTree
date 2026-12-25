import test from "node:test";
import assert from "node:assert/strict";
import {
  canAccessCare,
  isValidCareRange,
  listOccurrences,
} from "../../src/features/family-care/utils/care.js";
import {
  getDefaultEventRange,
  isValidEventRange,
} from "../../src/features/events/utils/events.js";

test("care access requires accepted category-specific grant", () => {
  const grants = [
    {
      caregiverId: "caregiver-1",
      recipientPersonId: "person-1",
      status: "accepted",
      categories: ["medical"],
    },
  ];
  assert.equal(canAccessCare(grants, "caregiver-1", "person-1", "medical"), true);
  assert.equal(canAccessCare(grants, "caregiver-1", "person-1", "daily"), false);
});

test("care ranges and occurrences remain valid", () => {
  assert.equal(isValidCareRange("2026-12-24", "2026-12-25"), true);
  assert.equal(isValidCareRange("2026-12-25", "2026-12-24"), false);
  const occurrences = listOccurrences(
    [
      {
        id: "task-1",
        cancelled: false,
        startDate: "2026-12-24",
        endDate: "2026-12-24",
        recurrence: "once",
        weekdays: [],
        times: ["09:00"],
      },
    ],
    "2026-12-24",
    1
  );
  assert.equal(occurrences.length, 1);
});

test("event range helpers return finite ordered dates", () => {
  const range = getDefaultEventRange();
  assert.ok(Number.isFinite(new Date(range.start).getTime()));
  assert.ok(Number.isFinite(new Date(range.end).getTime()));
  assert.ok(new Date(range.end) >= new Date(range.start));
  assert.equal(isValidEventRange(range.start, range.end), true);
});
