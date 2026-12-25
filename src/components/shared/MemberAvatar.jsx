import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { derivePersonInitials } from "@/lib/personInitials";

export { derivePersonInitials };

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
