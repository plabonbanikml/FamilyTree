"use client";

import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function VaultMemberAvatar({ person, sizeClass = "size-9", sizes = "36px", className = "" }) {
  return (
    <MemberAvatar
      person={person}
      variant="compact"
      sizeClass={sizeClass}
      sizes={sizes}
      className={className}
    />
  );
}
