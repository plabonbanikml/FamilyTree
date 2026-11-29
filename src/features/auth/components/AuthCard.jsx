import { useTranslations } from "next-intl";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Card, CardContent } from "@/components/ui/card";

export function AuthCard({ title, description, children, wide = false }) {
  const t = useTranslations("Auth.common");
  return (
    <main id="main-content">
      <AuthLayout wide={wide}>
        <div className="mb-6 text-center">
          <p className="mb-3 text-caption font-semibold text-brand-accent-foreground">FamilyTree</p>
          <h1 className="text-page font-bold">{title}</h1>
          <p className="mt-3 text-body text-muted-foreground">{description}</p>
        </div>
        <Card className="border bg-surface shadow-sm">
          <CardContent className="space-y-5">{children}</CardContent>
        </Card>
        <p className="mt-5 text-center text-caption text-muted-foreground">{t("demoNotice")}</p>
      </AuthLayout>
    </main>
  );
}
