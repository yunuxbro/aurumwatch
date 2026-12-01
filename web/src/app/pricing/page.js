import { getT } from "@/lib/i18n-server";
import { getCurrentPlan } from "@/lib/server-plan";
import PricingPlans from "@/components/PricingPlans";

export const dynamic = "force-dynamic";
export const metadata = { title: "Plans | AurumWatch LK" };

export default async function PricingPage() {
  const { t } = await getT();
  const plan = await getCurrentPlan();
  const initial = { signedIn: Boolean(plan), plan: plan || { tier: "free", trial_used: false } };

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">{t("plans.kicker")}</p>
        <h1>{t("plans.title")}</h1>
        <p>{t("plans.sub")}</p>
      </header>
      <PricingPlans initial={initial} />
    </div>
  );
}
