import { getTranslations } from "next-intl/server";
import { MessageCircleMore } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export async function MessagingSignIn() {
  const t = await getTranslations("MessagingReal");
  return <main id="main-content" className="mx-auto max-w-xl rounded-xl border bg-card p-6 text-center sm:p-10">
    <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-xl bg-primary-soft text-primary"><MessageCircleMore aria-hidden="true" className="size-7" /></div>
    <h1 className="text-page font-bold">{t("signInTitle")}</h1>
    <p className="mt-3 text-body text-muted-foreground">{t("signInDescription")}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3"><Button asChild><Link href="/login">{t("signIn")}</Link></Button><Button asChild variant="outline"><Link href="/messages?demo=1">{t("demo")}</Link></Button></div>
  </main>;
}
