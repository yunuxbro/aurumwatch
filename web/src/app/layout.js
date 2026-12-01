import "./globals.css";
import Link from "next/link";
import { Figtree, Bricolage_Grotesque } from "next/font/google";
import NavLinks from "@/components/NavLinks";
import Image from "next/image";
import AccountMenu from "@/components/AccountMenu";
import MotionEffects from "@/components/MotionEffects";
import PriceAlertBanner from "@/components/PriceAlertBanner";
import { getData } from "@/lib/data";

// Applied before first paint so the chosen theme never flashes. Dark gold is the default.
const THEME_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem("aw-theme");d.classList.toggle("dark",t!=="light");var p=JSON.parse(localStorage.getItem("aw-prefs")||"{}");d.classList.toggle("reduce-motion",p.motion==="reduced");d.classList.toggle("text-large",p.textSize==="large")}catch(e){document.documentElement.classList.add("dark")}`;

const FOOTER_LINKS = [
  ["Markets", [["/", "Overview"], ["/prices", "Dealer prices"], ["/shops", "Gold shops"], ["/changes", "Market history"]]],
  ["For jewellers", [["/risk", "Stock exposure"], ["/tools", "Business tools"], ["/design", "Design studio"], ["/account", "Your workspace"]]],
  ["Data", [["/health", "Data health & forecast"], ["/data", "Open data & API"], ["/api/v1/summary", "JSON summary"], ["/settings", "Settings & alerts"]]],
];

const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata = {
  title: "AurumWatch LK | Gold prices, risk and tools for Sri Lankan jewellers",
  description: "Live Sri Lankan gold prices, dealer rates, stock risk, machine-learning forecasts and pricing tools for jewellery businesses.",
  icons: { icon: "/aurumwatch-logo.png" },
};

export default function RootLayout({ children }) {
  const market = getData("market_reference") || {};
  const refresh = getData("refresh") || {};
  const guide = market.dealer_reference?.status === "current" ? market.dealer_reference : null;
  const alertPrice = guide?.price_lkr_per_8g || market.lkr_per_8g_22k || null;
  const updated = refresh.finished_at
    ? new Date(refresh.finished_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <div className="ambient" aria-hidden="true"><span /><span /><span /></div>
        <MotionEffects />
        <header className="site-header">
          <div className="site-header-inner">
            <Link href="/" className="brand">
              <Image className="logo-mark" src="/aurumwatch-logo.png" alt="AurumWatch" width={58} height={42} priority />
              <div>
                <div className="brand-name">AurumWatch <span>LK</span></div>
                <div className="brand-sub">Gold intelligence for Sri Lankan jewellers</div>
              </div>
            </Link>

            <nav className="nav" aria-label="Main">
              <NavLinks />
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
              <p>Dated gold prices, stock risk and pricing tools that help Sri Lankan jewellery businesses decide with evidence.</p>
              <p className="footer-status">
                <span className={`footer-pulse ${refresh.status === "success" ? "ok" : "warn"}`} aria-hidden="true" />
                {refresh.status === "success" ? "All data feeds healthy" : "Some data feeds need attention"}
                {updated && <> · updated {updated}</>}
              </p>
            </div>
            {FOOTER_LINKS.map(([heading, links]) => (
              <nav className="footer-col" key={heading} aria-label={heading}>
                <h2>{heading}</h2>
                {links.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
              </nav>
            ))}
          </div>
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} AurumWatch LK. Prices are dated observations and model estimates, not financial advice; AurumWatch never tells you to buy or sell.</p>
            <p>Sources: Yahoo Finance, Central Bank of Sri Lanka, published dealer rates and Sri Lankan news reports.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
