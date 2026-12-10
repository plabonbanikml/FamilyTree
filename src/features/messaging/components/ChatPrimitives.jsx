import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function ChatAvatar({ person, className = "size-12" }) {
  return (
    <Avatar className={className}>
      <AvatarFallback className={`${person?.color || "bg-primary-soft text-primary"} text-nav font-semibold`}>
        {person?.initials || "?"}
      </AvatarFallback>
    </Avatar>
  );
}
