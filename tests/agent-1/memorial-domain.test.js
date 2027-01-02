import test from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyMemorialState,
  getAcceptedQuorumCount,
  getMemorialStage,
  isMemorialLockedByReport,
} from "../../src/features/memorial/utils.js";

test("memorial consent and quorum determine publication stage", () => {
  const state = createEmptyMemorialState();
  state.consent.publishMemorial = true;
  state.consent.verifierIds = ["verifier-a", "verifier-b"];
  state.protocol.reportSubmitted = true;
  state.protocol.reporterId = "reporter";
  state.protocol.confirmations = [
    { personId: "verifier-a", status: "accepted" },
    { personId: "verifier-b", status: "accepted" },
  ];

  assert.equal(getAcceptedQuorumCount(
    state.protocol.confirmations,
    state.protocol.reporterId,
    state.consent.verifierIds
  ), 2);
  const futureCoolingEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  assert.equal(getMemorialStage({ ...state, protocol: { ...state.protocol, coolingEndsAt: futureCoolingEndsAt } }), "cooling");
  assert.equal(isMemorialLockedByReport(state), true);
});

test("distinct verifier votes are counted once", () => {
  const confirmations = [
    { personId: "verifier-a", status: "accepted" },
    { personId: "verifier-a", status: "accepted" },
    { personId: "reporter", status: "accepted" },
  ];
  assert.equal(
    getAcceptedQuorumCount(confirmations, "reporter", ["verifier-a", "verifier-b"]),
    1
  );
});
