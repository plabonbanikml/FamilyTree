import { useTranslations } from "next-intl";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Card, CardContent } from "@/components/ui/card";

export function AuthCard({ title, description, eyebrow, footer, children, wide = false, sideContent }) {
  const t = useTranslations("Auth.common");
  const formContent = (
    <div className="mx-auto w-full min-w-0 max-w-lg">
      <div className={sideContent ? "mb-6 text-left" : "mb-6 text-center"}>
        {eyebrow && <p className="mb-3 text-caption font-semibold text-brand-accent-foreground">{eyebrow}</p>}
        <h1 className="text-page font-bold">{title}</h1>
        <p className="mt-3 text-body text-muted-foreground">{description}</p>
      </div>
      <Card className="border bg-surface shadow-sm">
        <CardContent className="space-y-5">{children}</CardContent>
      </Card>
      {footer}
      <p className="mt-5 text-center text-caption text-muted-foreground">{t("demoNotice")}</p>
    </div>
  );
  return (
    <main id="main-content">
      <AuthLayout wide={wide} split={Boolean(sideContent)}>
        {sideContent ? <div className="grid items-stretch gap-8 lg:grid-cols-2">
          {sideContent}
          {formContent}
        </div> : formContent}
      </AuthLayout>
    </main>
  );
}
