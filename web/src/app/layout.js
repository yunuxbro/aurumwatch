import "./globals.css";
import Link from "next/link";
import { Figtree, Bricolage_Grotesque, Noto_Sans_Sinhala, Noto_Sans_Tamil } from "next/font/google";
import NavLinks from "@/components/NavLinks";
import Image from "next/image";
import AccountMenu from "@/components/AccountMenu";
import MotionEffects from "@/components/MotionEffects";
import PriceAlertBanner from "@/components/PriceAlertBanner";
import I18nProvider from "@/components/I18nProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getData } from "@/lib/data";
import { dictionary } from "@/lib/i18n";
import { getT } from "@/lib/i18n-server";

// Applied before first paint so the chosen theme never flashes. Dark gold is the default.
const THEME_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("aw-theme");d.classList.toggle("dark",t!=="light");var p=JSON.parse(localStorage.getItem("aw-prefs")||"{}");d.classList.toggle("reduce-motion",p.motion==="reduced");d.classList.toggle("text-large",p.textSize==="large")}catch(e){document.documentElement.classList.add("dark")}`;

const FOOTER_LINKS = [
  ["footer.markets", [["/", "nav.overview"], ["/prices", "footer.dealerPrices"], ["/shops", "nav.shops"], ["/changes", "nav.history"]]],
  ["footer.forJewellers", [["/risk", "footer.stockExposure"], ["/tools", "footer.businessTools"], ["/design", "nav.design"], ["/account", "footer.workspace"]]],
  ["footer.data", [["/health", "nav.health"], ["/data", "nav.data"], ["/app", "footer.androidApp"], ["/settings", "footer.settingsAlerts"]]],
];

const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const sinhala = Noto_Sans_Sinhala({ subsets: ["sinhala"], weight: ["400", "600", "700"], variable: "--font-sinhala", display: "swap" });
const tamil = Noto_Sans_Tamil({ subsets: ["tamil"], weight: ["400", "600", "700"], variable: "--font-tamil", display: "swap" });

export const metadata = {
  title: "AurumWatch LK | Gold prices, risk and tools for Sri Lankan jewellers",
  description: "Live Sri Lankan gold prices, dealer rates, stock risk, machine-learning forecasts and pricing tools for jewellery businesses, in English, Sinhala and Tamil.",
  icons: { icon: "/aurumwatch-logo.png" },
};

export default async function RootLayout({ children }) {
  const { lang, t } = await getT();
  const market = getData("market_reference") || {};
  const refresh = getData("refresh") || {};
  const guide = market.dealer_reference?.status === "current" ? market.dealer_reference : null;
  const alertPrice = guide?.price_lkr_per_8g || market.lkr_per_8g_22k || null;
  const updated = refresh.finished_at
    ? new Date(refresh.finished_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <html
      lang={lang}
      className={`${body.variable} ${display.variable} ${sinhala.variable} ${tamil.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <I18nProvider lang={lang} dict={dictionary(lang)}>
          <div className="ambient" aria-hidden="true"><span /><span /><span /></div>
          <MotionEffects />
          <header className="site-header">
            <div className="site-header-inner">
              <Link href="/" className="brand">
                <Image className="logo-mark" src="/aurumwatch-logo.png" alt="AurumWatch" width={58} height={42} priority />
                <div>
                  <div className="brand-name">AurumWatch <span>LK</span></div>
                  <div className="brand-sub">{t("brand.sub")}</div>
                </div>
              </Link>

              <nav className="nav" aria-label="Main">
                <NavLinks />
                <LanguageSwitcher />
                <AccountMenu />
              </nav>
            </div>
          </header>

          <main className="site-main">
            <PriceAlertBanner price={alertPrice} date={guide?.rate_date || market.gold_date || ""} />
            {children}
          </main>

          <footer className="site-footer">
            <div className="footer-top">
              <div className="footer-brand">
                <Link href="/" className="brand">
                  <Image className="logo-mark" src="/aurumwatch-logo.png" alt="" width={46} height={33} />
                  <div className="brand-name">AurumWatch <span>LK</span></div>
                </Link>
                <p>{t("footer.tagline")}</p>
                <p className="footer-status">
                  <span className={`footer-pulse ${refresh.status === "success" ? "ok" : "warn"}`} aria-hidden="true" />
                  {refresh.status === "success" ? t("footer.healthy") : t("footer.attention")}
                  {updated && <> · {t("footer.updated", { when: updated })}</>}
                </p>
                <LanguageSwitcher variant="full" />
              </div>
              {FOOTER_LINKS.map(([heading, links]) => (
                <nav className="footer-col" key={heading} aria-label={t(heading)}>
                  <h2>{t(heading)}</h2>
                  {links.map(([href, label]) => <Link key={href} href={href}>{t(label)}</Link>)}
                </nav>
              ))}
            </div>
            <div className="footer-bottom">
              <p>{t("footer.rights", { year: new Date().getFullYear() })}</p>
              <p>{t("footer.sources")}</p>
            </div>
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
