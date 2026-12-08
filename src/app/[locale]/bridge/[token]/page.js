import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { findBridgeProfileByToken } from "@/features/emergency-bridge/data/bridgeSeed";
import { ResponderCardPreview } from "@/features/emergency-bridge/components/ResponderCardPreview";

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "EmergencyBridge" });
  return {
    title: t("responder.publicMetaTitle"),
    description: t("responder.publicMetaDesc"),
    robots: { index: false, follow: false },
  };
}

export default async function PublicEmergencyBridgePage({ params }) {
  const { locale, token } = await params;
  const t = await getTranslations({ locale, namespace: "EmergencyBridge" });
  const profile = findBridgeProfileByToken(token);

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-8">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-caption font-bold text-primary">
          <ShieldAlert aria-hidden="true" className="size-4 text-emergency" />
          FamilyTree · Emergency Bridge
        </span>
        <Link
          href="/emergency-bridge"
          className="inline-flex items-center gap-1 text-timestamp font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          {t("responder.backToApp")}
        </Link>
      </div>

      {profile ? (
        <ResponderCardPreview profile={profile} />
      ) : (
        <section className="rounded-2xl border bg-card p-8 text-center">
          <ShieldAlert className="mx-auto size-9 text-emergency" />
          <h1 className="mt-3 text-section font-bold">
            {t("responder.invalidTokenTitle")}
          </h1>
          <p className="mt-2 text-caption text-muted-foreground">
            {t("responder.invalidTokenDesc")}
          </p>
        </section>
      )}
    </main>
  );
}
