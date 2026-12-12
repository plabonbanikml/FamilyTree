import { Brand } from "@/components/shared/Brand";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export function AuthLayout({ children, wide = false, split = false }) {
  return (
    <div className="flex min-h-96 flex-col bg-background p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Brand />
        <div className="flex items-center gap-2">
          <ThemeSwitcher compact />
          <LanguageSwitcher />
        </div>
      </header>
      <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-12 ${split ? "max-w-5xl" : wide ? "max-w-xl" : "max-w-md"}`}>
        {children}
      </div>
    </div>
  );
}
