import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function FeedAvatar({ person, className = "" }) {
  return (
    <Avatar size="lg" className={className}>
      <AvatarFallback className="bg-primary-soft font-semibold text-primary">
        {person.initials}
      </AvatarFallback>
    </Avatar>
  );
}
