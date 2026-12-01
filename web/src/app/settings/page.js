import { getData } from "@/lib/data";
import SettingsPanel from "@/components/SettingsPanel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings | AurumWatch LK" };

export default function SettingsPage() {
  const market = getData("market_reference") || {};
  const currentPrice = market.dealer_reference?.price_lkr_per_8g || market.lkr_per_8g_22k || null;
  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">Preferences</p>
        <h1>Settings</h1>
        <p>Choose how AurumWatch looks and set price alerts. No account needed.</p>
      </header>
      <SettingsPanel currentPrice={currentPrice} />
    </div>
  );
}
