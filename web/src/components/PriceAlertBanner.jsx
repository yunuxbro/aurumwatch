"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lkr } from "@/lib/format";
import { useT } from "./I18nProvider";

const ALERT_KEY = "aw-alert";

function read() {
  try {
    return JSON.parse(localStorage.getItem(ALERT_KEY) || "null") || {};
  } catch {
    return {};
  }
}

/** Shows a banner when the 22K dealer guide crosses a level the user set in Settings. */
export default function PriceAlertBanner({ price, date }) {
  const [message, setMessage] = useState(null);
  const { t } = useT();

  useEffect(() => {
    const check = () => {
      const alert = read();
      const above = Number(alert.above), below = Number(alert.below);
      const stamp = `${date}:${price}`;
      if (!price || alert.dismissed === stamp) return setMessage(null);
      if (above > 0 && price > above) return setMessage({ stamp, text: t("alertBanner.above", { price: lkr(price), level: lkr(above) }) });
      if (below > 0 && price < below) return setMessage({ stamp, text: t("alertBanner.below", { price: lkr(price), level: lkr(below) }) });
      return setMessage(null);
    };
    const timer = setTimeout(check, 0);
    window.addEventListener("aw-alert-change", check);
    return () => { clearTimeout(timer); window.removeEventListener("aw-alert-change", check); };
  }, [price, date, t]);

  if (!message) return null;
  const dismiss = () => {
    try { localStorage.setItem(ALERT_KEY, JSON.stringify({ ...read(), dismissed: message.stamp })); } catch { /* hide for this visit */ }
    setMessage(null);
  };
  return (
    <div className="price-alert" role="status">
      <span className="price-alert-dot" aria-hidden="true" />
      <p><b>{t("alertBanner.title")}</b> {message.text} <Link href="/settings">{t("alertBanner.change")}</Link></p>
      <button type="button" className="btn btn-secondary" onClick={dismiss}>{t("alertBanner.dismiss")}</button>
    </div>
  );
}
