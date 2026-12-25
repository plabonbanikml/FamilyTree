import { MemberAvatar } from "@/components/shared/MemberAvatar";

export function FeedAvatar({ person, className = "", sizes = "48px" }) {
  return (
    <MemberAvatar
      person={person}
      className={className}
      sizes={sizes}
    />
  );
}
