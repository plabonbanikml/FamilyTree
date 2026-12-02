import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export async function SettingsSignIn() {
  const t = await getTranslations("RealSettings");
  return <main id="main-content" className="mx-auto max-w-xl rounded-xl border bg-card p-6 text-center sm:p-10">
    <h1 className="text-page font-bold">{t("signInTitle")}</h1>
    <p className="mt-3 text-body text-muted-foreground">{t("signInDescription")}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild><Link href="/login">{t("signIn")}</Link></Button><Button asChild variant="outline"><Link href="/settings?demo=1">{t("demo")}</Link></Button></div>
  </main>;
}
