import test from "node:test";
import assert from "node:assert/strict";
import { removedMemorialMedia } from "../../src/features/memorial/domain/mediaSelection.js";

test("editing text retains existing memorial media and removes only omitted files", () => {
  const existing = [
    { id: "one", storageKey: "one.jpg" },
    { id: "two", storageKey: "two.jpg" },
  ];
  const incoming = [
    { id: "one", url: "/api/memorial/media/one" },
    { id: "new", url: "data:image/png;base64,AAA=" },
  ];
  assert.deepEqual(removedMemorialMedia(existing, incoming), [existing[1]]);
  assert.deepEqual(removedMemorialMedia(existing, [incoming[0]]), [existing[1]]);
  assert.deepEqual(removedMemorialMedia(existing, []), existing);
});
