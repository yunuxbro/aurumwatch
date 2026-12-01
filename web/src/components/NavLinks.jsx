"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useT } from "./I18nProvider";

/** Line icons (24 × 24, stroke = currentColor). */
const ICONS = {
  overview: "M3 12 12 4l9 8M5 10v10h5v-6h4v6h5V10",
  prices: "M3 17l5-5 4 4 8-8M15 8h5v5",
  exposure: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4",
  tools: "M4 4h16v16H4zM8 8h3M8 12h8M8 16h8M14.5 6.5v3M13 8h3",
  design: "M12 3l3 6 6 .9-4.5 4.3 1 6.3L12 17.6 6.5 20.5l1-6.3L3 9.9 9 9z",
  shops: "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6",
  history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2",
  health: "M3 12h4l3 7 4-14 3 7h4",
  app: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm4 17h2",
  data: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  plans: "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Zm2 11h14",
  account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z",
};

export function NavIcon({ name, size = 17 }) {
  return (
    <svg className="nav-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const PRIMARY_NAV = [
  ["/", "nav.overview", "overview"],
  ["/prices", "nav.prices", "prices"],
  ["/risk", "nav.exposure", "exposure"],
  ["/tools", "nav.tools", "tools"],
  ["/design", "nav.design", "design"],
];

const MORE_NAV = [
  ["/shops", "nav.shops", "nav.shopsHint", "shops"],
  ["/changes", "nav.history", "nav.historyHint", "history"],
  ["/health", "nav.health", "nav.healthHint", "health"],
  ["/app", "nav.app", "nav.appHint", "app"],
  ["/data", "nav.data", "nav.dataHint", "data"],
  ["/settings", "nav.settings", "nav.settingsHint", "settings"],
  ["/pricing", "nav.plans", "nav.plansHint", "plans"],
];
const MORE_PATHS = MORE_NAV.map(([href]) => href);

export default function NavLinks() {
  const path = usePathname();
  const { t } = useT();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [indicator, setIndicator] = useState(null);
  const navRef = useRef(null);
  const railRef = useRef(null);

  const close = useCallback(() => {
    setMoreOpen(false);
    setMobileOpen(false);
  }, []);

  // Slide the gold indicator under the active (or hovered) item.
  const moveIndicator = useCallback((element) => {
    const rail = railRef.current;
    if (!rail || !element) return setIndicator(null);
    const railBox = rail.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    setIndicator({ left: box.left - railBox.left, width: box.width });
  }, []);

  const activeElement = useCallback(
    () => railRef.current?.querySelector('[data-active="true"]') || null,
    [],
  );

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => moveIndicator(activeElement()));
    return () => cancelAnimationFrame(frame);
  }, [path, t, moveIndicator, activeElement]);

  useEffect(() => {
    const onResize = () => moveIndicator(activeElement());
    const onPointer = (event) => {
      const inside = navRef.current?.contains(event.target) || (event.target instanceof Element && event.target.closest("#nav-sheet"));
      if (!inside) close();
    };
    const onKey = (event) => { if (event.key === "Escape") close(); };
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [close, moveIndicator, activeElement]);

  // Lock page scroll while the full-screen mobile menu is open.
  useEffect(() => {
    document.documentElement.classList.toggle("nav-sheet-open", mobileOpen);
    return () => document.documentElement.classList.remove("nav-sheet-open");
  }, [mobileOpen]);

  const moreActive = MORE_PATHS.includes(path);
  // The sheet is rendered into <body>: the capsule's backdrop-filter would otherwise
  // become the containing block for position:fixed and trap the sheet inside it.
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);

  return (
    <div ref={navRef} className="nav-links">
      {/* Desktop capsule rail */}
      <div ref={railRef} className="nav-rail" onMouseLeave={() => moveIndicator(activeElement())}>
        <span
          className={`nav-indicator${indicator ? " nav-indicator-visible" : ""}`}
          style={indicator ? { transform: `translateX(${indicator.left}px)`, width: indicator.width } : undefined}
          aria-hidden="true"
        />
        {PRIMARY_NAV.map(([href, label, icon]) => {
          const active = path === href;
          return (
            <Link
              key={href}
              href={href}
              className={`nav-link${active ? " active" : ""}`}
              aria-current={active ? "page" : undefined}
              data-active={active}
              onMouseEnter={(event) => moveIndicator(event.currentTarget)}
              onFocus={(event) => moveIndicator(event.currentTarget)}
              onClick={close}
            >
              <NavIcon name={icon} />
              <span>{t(label)}</span>
            </Link>
          );
        })}
        <div className={`nav-more${moreActive ? " nav-more-active" : ""}${moreOpen ? " nav-more-open" : ""}`}>
          <button
            type="button"
            className={`nav-link nav-more-trigger${moreActive ? " active" : ""}`}
            data-active={moreActive}
            aria-expanded={moreOpen}
            aria-haspopup="true"
            onMouseEnter={(event) => moveIndicator(event.currentTarget)}
            onClick={() => setMoreOpen((open) => !open)}
          >
            <span>{t("nav.more")}</span>
            <svg className="nav-chevron" aria-hidden="true" viewBox="0 0 16 16" fill="none">
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <div className={`nav-more-menu${moreOpen ? " nav-more-menu-open" : ""}`} aria-hidden={!moreOpen} inert={!moreOpen}>
            {MORE_NAV.map(([href, label, hint, icon]) => (
              <Link
                key={href}
                href={href}
                className={`nav-more-item${path === href ? " active" : ""}`}
                aria-current={path === href ? "page" : undefined}
                onClick={close}
              >
                <span className="nav-more-icon"><NavIcon name={icon} size={18} /></span>
                <span className="nav-more-text">
                  <strong>{t(label)}</strong>
                  <small>{t(hint)}</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile: menu button + full-screen sheet */}
      <button
        type="button"
        className={`nav-mobile-trigger${mobileOpen ? " is-open" : ""}`}
        aria-expanded={mobileOpen}
        aria-controls="nav-sheet"
        aria-label={mobileOpen ? t("nav.close") : t("nav.menu")}
        onClick={() => setMobileOpen((open) => !open)}
      >
        <span /><span /><span />
      </button>
      {hydrated && createPortal(
      <div id="nav-sheet" className={`nav-sheet${mobileOpen ? " nav-sheet-open" : ""}`} aria-hidden={!mobileOpen} inert={!mobileOpen}>
        <nav className="nav-sheet-inner" aria-label={t("nav.menu")}>
          {[...PRIMARY_NAV.map(([href, label, icon]) => [href, label, null, icon]), ...MORE_NAV].map(([href, label, hint, icon], index) => (
            <Link
              key={href}
              href={href}
              className={`nav-sheet-link${path === href ? " active" : ""}`}
              aria-current={path === href ? "page" : undefined}
              style={{ "--i": index }}
              onClick={close}
            >
              <span className="nav-more-icon"><NavIcon name={icon} size={20} /></span>
              <span className="nav-more-text">
                <strong>{t(label)}</strong>
                {hint && <small>{t(hint)}</small>}
              </span>
            </Link>
          ))}
          <Link href="/account" className={`nav-sheet-link nav-sheet-account${path === "/account" ? " active" : ""}`} style={{ "--i": PRIMARY_NAV.length + MORE_NAV.length }} onClick={close}>
            <span className="nav-more-icon"><NavIcon name="account" size={20} /></span>
            <span className="nav-more-text"><strong>{t("account.signIn")} · {t("footer.workspace")}</strong></span>
          </Link>
        </nav>
      </div>,
        document.body,
      )}
    </div>
  );
}
