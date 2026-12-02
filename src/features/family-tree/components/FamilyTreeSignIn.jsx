import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export async function FamilyTreeSignIn() {
  const t = await getTranslations("FamilyTreeEntry");
  return <main id="main-content" className="mx-auto max-w-xl rounded-xl border bg-card p-6 text-center sm:p-10">
    <h1 className="text-page font-bold">{t("title")}</h1>
    <p className="mt-3 text-body text-muted-foreground">{t("description")}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Button asChild><Link href="/login">{t("login")}</Link></Button>
      <Button asChild variant="outline"><Link href="/family-tree?demo=1">{t("demo")}</Link></Button>
    </div>
  </main>;
}
