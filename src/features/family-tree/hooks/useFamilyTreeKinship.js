"use client";

import { useState } from "react";
import { findKinship } from "@/features/family-tree/utils/relationshipCalculator";

export function useFamilyTreeKinship(
  member,
  members,
  selfId,
  highlightedPathIds
) {
  const [compareFromOverride, setCompareFromOverride] = useState(null);
  const fallbackCompareId =
    selfId ||
    members.find((item) => item.id !== member?.id)?.id ||
    member?.id ||
    "";
  const compareFromId =
    compareFromOverride && members.some((item) => item.id === compareFromOverride)
      ? compareFromOverride
      : fallbackCompareId;
  const kinship =
    member && compareFromId ? findKinship(compareFromId, member.id, members) : null;
  const isPathHighlighted =
    Boolean(kinship?.pathIds?.length > 1) &&
    highlightedPathIds.length === kinship.pathIds.length &&
    kinship.pathIds.every((id, idx) => highlightedPathIds[idx] === id);

  return { compareFromId, setCompareFromOverride, kinship, isPathHighlighted };
}
