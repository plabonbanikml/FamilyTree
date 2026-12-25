import test from "node:test";
import assert from "node:assert/strict";
import { canViewEvent } from "../../src/features/events/domain/visibility.js";
import { buildCarePrescriptionReadWhere, buildCareTaskReadWhere } from "../../src/features/family-care/domain/readAccess.js";
import { canReadCarePrescription, canReadCareTask, hasCareGrant } from "../../src/features/family-care/utils/care.js";

test("invited events allow only organizers, co-organizers, and linked guests", () => {
  const event = {
    visibility: "invited",
    organizerId: "owner",
    coOrganizersJson: ["coordinator"],
    guests: [{ personId: "person-1", userId: null }],
  };
  assert.equal(canViewEvent(event, "outsider", new Set()), false);
  assert.equal(canViewEvent(event, "owner", new Set()), true);
  assert.equal(canViewEvent(event, "coordinator", new Set()), true);
  assert.equal(canViewEvent(event, "guest", new Set(["person-1"])), true);
});

test("care task query stays within active spaces and granted recipients", () => {
  const context = {
    membershipBySpace: new Map([["managed", { role: "ADMIN" }], ["care", { role: "MEMBER" }]]),
    recipientIds: new Set(["self"]),
    acceptedGrants: [{ spaceId: "care", recipientPersonId: "relative", categoriesJson: ["daily"] }],
  };
  const where = buildCareTaskReadWhere(context, ["managed", "care"], "caregiver");
  assert.deepEqual(where.spaceId, { in: ["managed", "care"] });
  assert.equal(where.cancelled, false);
  assert.deepEqual(where.OR, [
    { assignedToUserId: "caregiver" },
    { spaceId: { in: ["managed"] } },
    { recipientPersonId: { in: ["self"] } },
    { spaceId: "care", recipientPersonId: "relative", category: { in: ["daily"] } },
  ]);
});

test("prescription query includes explicit sharing and keeps grant scope narrow", () => {
  const context = {
    membershipBySpace: new Map([["care", { role: "MEMBER" }]]),
    recipientIds: new Set(),
    acceptedGrants: [{ spaceId: "care", recipientPersonId: "relative", categoriesJson: ["medical"] }],
  };
  const where = buildCarePrescriptionReadWhere(context, ["care"], "caregiver");
  assert.deepEqual(where.spaceId, { in: ["care"] });
  assert.deepEqual(where.OR, [
    { sharedWithJson: { array_contains: "caregiver" } },
    { spaceId: "care", recipientPersonId: "relative" },
  ]);
});

test("care grants require the approved recipient and category", () => {
  const grants = [{ spaceId: "care", recipientPersonId: "person-1", categoriesJson: ["daily"] }];
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: "person-1", category: "daily" }), true);
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: "person-2", category: "daily" }), false);
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: "person-1", category: "medical" }), false);
  const context = { userId: "carer", membershipBySpace: new Map([["care", { role: "MEMBER" }]]),
    recipientIds: new Set(), acceptedGrants: grants };
  assert.equal(canReadCareTask(context, { spaceId: "care", recipientPersonId: "person-2", category: "daily" }), false);
  assert.equal(canReadCarePrescription(context, { spaceId: "care", recipientPersonId: "person-1" }), false);
});

test("legacy name-only grants do not cover other names or linked people", () => {
  const grants = [{ spaceId: "care", recipientPersonId: null, recipientName: "Amina",
    categoriesJson: ["medical"] }];
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: null,
    recipientName: "Amina", category: "medical" }), true);
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: null,
    recipientName: "Karim", category: "medical" }), false);
  assert.equal(hasCareGrant(grants, { spaceId: "care", recipientPersonId: "person-1",
    recipientName: "Amina", category: "medical" }), false);
});
