import { Brand } from "@/components/shared/Brand";
import { PublicNavigation } from "@/components/layout/PublicNavigation";
import { cn } from "@/lib/utils";

export function PublicLayout({ children, fullWidth = false }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="relative z-[var(--z-navigation)] border-b bg-surface">
        <div className="mx-auto flex min-h-20 max-w-[var(--content-max-width)] items-center justify-between gap-1 px-4 sm:gap-2 md:gap-4 md:px-6 lg:px-8">
          <Brand />
          <PublicNavigation />
        </div>
      </header>
      <div className={cn(!fullWidth && "content-container")}>{children}</div>
    </div>
  );
}
