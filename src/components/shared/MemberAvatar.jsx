import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function derivePersonInitials(person) {
  if (typeof person?.initials === "string" && person.initials.trim()) {
    return person.initials.trim().slice(0, 2).toUpperCase();
  }
  const rawName = person?.name || person?.displayName || "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!name) return "?";
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberAvatar({
  person,
  className = "",
  sizes = "48px",
  sizeClass = "size-10",
  imageClassName = "object-cover",
  variant = "default",
}) {
  const rawSrc = person?.avatar || person?.portrait || "";
  const avatarSrc = typeof rawSrc === "string" && rawSrc.trim() ? rawSrc.trim() : null;
  const alt = person?.name || person?.displayName || "";
  const initials = derivePersonInitials(person);

  if (variant === "compact") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-[11px] font-bold text-primary ${sizeClass} ${className}`}
      >
        {avatarSrc ? (
          <Image
            src={avatarSrc}
            alt={alt}
            fill
            sizes={sizes}
            className={imageClassName}
            unoptimized
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </span>
    );
  }

  if (avatarSrc) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full border border-border bg-primary-soft ${sizeClass} ${className}`}
      >
        <Image
          src={avatarSrc}
          alt={alt}
          fill
          unoptimized
          sizes={sizes}
          className={imageClassName}
        />
      </span>
    );
  }

  return (
    <Avatar size="lg" className={className}>
      <AvatarFallback className="bg-primary-soft font-semibold text-primary">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
