import { useTranslations } from "next-intl";
import { AuthLayout } from "@/components/layout/AuthLayout";

export default function Loading() {
  const t = useTranslations("Auth.common");
  return <main id="main-content"><AuthLayout><p role="status" className="text-center text-muted-foreground">{t("working")}</p></AuthLayout></main>;
}
