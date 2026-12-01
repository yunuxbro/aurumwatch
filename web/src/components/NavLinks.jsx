"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "./I18nProvider";

const PRIMARY_NAV = [
  ["/", "nav.overview"],
  ["/prices", "nav.prices"],
  ["/risk", "nav.exposure"],
  ["/tools", "nav.tools"],
  ["/design", "nav.design"],
];

const MORE_NAV = [
  ["/shops", "nav.shops", "nav.shopsHint"],
  ["/changes", "nav.history", "nav.historyHint"],
  ["/health", "nav.health", "nav.healthHint"],
  ["/app", "nav.app", "nav.appHint"],
  ["/data", "nav.data", "nav.dataHint"],
  ["/settings", "nav.settings", "nav.settingsHint"],
];
const MORE_PATHS = MORE_NAV.map(([href]) => href);

export default function NavLinks() {
  const path = usePathname();
  const { t } = useT();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!navRef.current?.contains(event.target)) {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <div ref={navRef} className={`nav-links${mobileOpen ? " nav-links-mobile-open" : ""}`}>
      <button
        type="button"
        className="nav-mobile-trigger"
        aria-expanded={mobileOpen}
        aria-controls="primary-navigation"
        onClick={() => setMobileOpen((open) => !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
          {mobileOpen
            ? <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            : <path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />}
        </svg>
        <span>{mobileOpen ? t("nav.close") : t("nav.menu")}</span>
      </button>
      <div id="primary-navigation" className={`nav-primary-links${mobileOpen ? " nav-primary-links-open" : ""}`}>
        {PRIMARY_NAV.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className={`nav-link${path === href ? " active" : ""}`}
            aria-current={path === href ? "page" : undefined}
            onClick={() => {
              setMoreOpen(false);
              setMobileOpen(false);
            }}
          >
            {t(label)}
          </Link>
        ))}
        <div className={`nav-more${MORE_PATHS.includes(path) ? " nav-more-active" : ""}${moreOpen ? " nav-more-open" : ""}`}>
          <button
            type="button"
            className="nav-link nav-more-trigger"
            aria-expanded={moreOpen}
            aria-haspopup="true"
            onClick={() => setMoreOpen((open) => !open)}
          >
            {t("nav.more")}
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <div
            className={`nav-more-menu${moreOpen ? " nav-more-menu-open" : ""}`}
            aria-hidden={!moreOpen}
            inert={!moreOpen}
          >
            {MORE_NAV.map(([href, label, hint]) => (
              <Link
                key={href}
                href={href}
                className={`nav-more-item${path === href ? " active" : ""}`}
                aria-current={path === href ? "page" : undefined}
                onClick={() => {
                  setMoreOpen(false);
                  setMobileOpen(false);
                }}
              >
                <strong>{t(label)}</strong>
                <span>{t(hint)}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}