import { getT } from "@/lib/i18n-server";
import { getData } from "@/lib/data";
import SettingsPanel from "@/components/SettingsPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings | AurumWatch LK" };

export default async function SettingsPage() {
  const { t } = await getT();
  const market = getData("market_reference") || {};
  const currentPrice = market.dealer_reference?.price_lkr_per_8g || market.lkr_per_8g_22k || null;
  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">{t("settingsWeb.kicker")}</p>
        <h1>{t("nav.settings")}</h1>
        <p>{t("settingsWeb.sub")}</p>
      </header>
      <SettingsPanel currentPrice={currentPrice} />
    </div>
  );
}
