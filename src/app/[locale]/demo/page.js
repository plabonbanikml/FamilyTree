import { notFound, redirect } from "next/navigation";

export const instant = false;

export default async function DemoPage({ params }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { locale } = await params;
  redirect(locale === "bn" ? "/bn/dashboard" : "/dashboard");
}
