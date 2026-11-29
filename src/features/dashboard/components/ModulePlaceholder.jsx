import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function ModulePlaceholder({ titleKey }) {
  const t = useTranslations("Placeholder");
  const nav = useTranslations("AppNav");
  return (
    <main id="main-content" className="mx-auto max-w-2xl space-y-6 py-8">
      <p className="text-caption font-semibold text-brand-accent-foreground">FamilyTree</p>
      <h1 className="text-page font-bold">{nav(titleKey)}</h1>
      <Card className="border bg-surface shadow-none">
        <CardContent className="space-y-4">
          <p className="text-caption font-semibold text-primary">{t("title")}</p>
          <p className="text-body text-muted-foreground">{t("description")}</p>
          <p className="text-caption text-muted-foreground">{t("noAction")}</p>
          <Button asChild variant="outline"><Link href="/dashboard">{t("back")}</Link></Button>
        </CardContent>
      </Card>
    </main>
  );
}
