import test from "node:test";
import assert from "node:assert/strict";
import { notificationHref } from "../../src/features/notifications/client.js";

test("vault notification destinations remain feature-specific", () => {
  const item = {
    kind: "VAULT_ROLE_ASSIGNED",
    space: { id: "space-1" },
  };
  assert.equal(notificationHref(item), "/beneficiary-access");

  item.kind = "VAULT_PASSING_REPORTED";
  assert.equal(notificationHref(item), "/death-vault?space=space-1");
});
