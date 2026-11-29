import { UsersRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function ChatAvatar({ person, className = "size-12" }) {
  return <Avatar className={className}><AvatarFallback className={`${person?.color || "bg-primary-soft text-primary"} text-nav font-semibold`}>{person?.initials || "?"}</AvatarFallback></Avatar>;
}

export function OnlineDot({ online }) {
  return <span aria-label={online ? "Online" : undefined} className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface ${online ? "bg-success" : "bg-muted-foreground/50"}`} />;
}

export function GroupMark() {
  return <UsersRound aria-hidden="true" className="size-4" />;
}
