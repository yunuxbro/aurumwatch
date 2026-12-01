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

export default function MobileAppPage() {
  const app = getData("mobile_app") || {};
  const ready = Boolean(app.apk_url);

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">Android app</p>
        <h1>AurumWatch on your phone</h1>
        <p>Live gold prices, shop rates, business tools and price alerts in a free Android app. It updates itself: new prices arrive three times a day and new app features install automatically the next time you open it.</p>
      </header>

      <section className="card panel app-download">
        <div className="app-download-main">
          <h2 className="section-title">{ready ? "Download for Android" : "Android app coming soon"}</h2>
          <p className="section-sub">
            {ready
              ? `Version ${app.version} · built ${app.built_at ? new Date(app.built_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : ""} · about ${app.size_mb || "—"} MB`
              : "The installable app is being built. Check back shortly."}
          </p>
          {ready && <a className="btn btn-primary app-download-button" href={app.apk_url}>Download APK</a>}
          <ol className="app-steps">
            <li>Tap <b>Download APK</b> on your Android phone, or scan the QR code.</li>
            <li>Open the downloaded file. If Android asks, allow installs from your browser.</li>
            <li>Open AurumWatch. Updates install automatically from then on.</li>
          </ol>
          <p className="section-sub">iPhone: use this website in Safari and choose <b>Share → Add to Home Screen</b>.</p>
        </div>
        {ready && (
          <div className="app-qr">
            <Image src="/app-qr.png" alt="QR code to download the AurumWatch Android app" width={200} height={200} unoptimized />
            <span>Scan to download</span>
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
