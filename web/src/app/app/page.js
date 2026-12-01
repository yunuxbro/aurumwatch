import { getT } from "@/lib/i18n-server";
import Image from "next/image";
import { getData } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mobile app | AurumWatch LK" };

const FEATURES = [
  ["Live prices", "24K, 22K and 18K benchmarks, the dealer guide and an interactive 1-year chart."],
  ["Gold shops", "Every tracked shop's latest buying and selling rates, with freshness and source links."],
  ["Business tools", "Price a piece, value old gold and convert sovereigns, tola and troy ounces."],
  ["Risk and forecast", "7- and 14-day value range for your stock and the honest model comparison."],
  ["Price alerts", "A phone notification when 22K crosses the level you choose."],
  ["Works offline", "The last prices stay available without a connection."],
];

export default async function MobileAppPage() {
  const { t } = await getT();
  const app = getData("mobile_app") || {};
  const ready = Boolean(app.apk_url);

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">{t("appPage.kicker")}</p>
        <h1>{t("appPage.title")}</h1>
        <p>{t("appPage.sub")}</p>
      </header>

      <section className="card panel app-download">
        <div className="app-download-main">
          <h2 className="section-title">{ready ? t("appPage.download") : t("appPage.soon")}</h2>
          <p className="section-sub">
            {ready
              ? t("appPage.meta", { v: app.version, date: app.built_at ? new Date(app.built_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "" })
              : "The installable app is being built. Check back shortly."}
          </p>
          {ready && <a className="btn btn-primary app-download-button" href={app.apk_url}>{t("appPage.button")}</a>}
          <ol className="app-steps">
            <li>{t("appPage.step1")}</li>
            <li>{t("appPage.step2")}</li>
            <li>{t("appPage.step3")}</li>
          </ol>
          <p className="section-sub">{t("appPage.iphone")}</p>
        </div>
        {ready && (
          <div className="app-qr">
            <Image src="/app-qr.png" alt="QR code to download the AurumWatch Android app" width={200} height={200} unoptimized />
            <span>{t("appPage.scan")}</span>
          </div>
        )}
      </section>

      <section className="feature-grid">
        {FEATURES.map(([title, text]) => (
          <article className="card panel" key={title}>
            <h2 className="section-title">{title}</h2>
            <p className="section-sub">{text}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
