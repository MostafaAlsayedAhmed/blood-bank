import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getOptionalAuthContext } from "@/server/auth/dal";
import { LoginForm } from "@/features/auth/components/login-form";
import { LanguageSwitcher } from "@/features/i18n/components/language-switcher";
import { BrandMark } from "@/components/shared/brand-mark";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function LoginPage() {
  if (await getOptionalAuthContext()) redirect("/dashboard");
  const t = await getTranslations();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[radial-gradient(ellipse_at_top,var(--primary-subtle),transparent_60%)] px-4 py-12">
      <LanguageSwitcher />
      <div className="flex flex-col items-center gap-3">
        <BrandMark className="size-12 rounded-2xl" />
        <p className="font-extrabold tracking-tight">{t("app.name")}</p>
      </div>
      <Card className="w-full max-w-sm shadow-lg shadow-foreground/5">
        <CardHeader>
          <CardTitle className="text-xl font-extrabold">{t("login.title")}</CardTitle>
          <CardDescription>{t("login.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
