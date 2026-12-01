"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lkr } from "@/lib/format";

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

  useEffect(() => {
    const check = () => {
      const alert = read();
      const above = Number(alert.above), below = Number(alert.below);
      const stamp = `${date}:${price}`;
      if (!price || alert.dismissed === stamp) return setMessage(null);
      if (above > 0 && price > above) return setMessage({ stamp, text: `22K is ${lkr(price)} per 8 g, above your alert level of ${lkr(above)}.` });
      if (below > 0 && price < below) return setMessage({ stamp, text: `22K is ${lkr(price)} per 8 g, below your alert level of ${lkr(below)}.` });
      return setMessage(null);
    };
    const timer = setTimeout(check, 0);
    window.addEventListener("aw-alert-change", check);
    return () => { clearTimeout(timer); window.removeEventListener("aw-alert-change", check); };
  }, [price, date]);

  if (!message) return null;
  const dismiss = () => {
    try { localStorage.setItem(ALERT_KEY, JSON.stringify({ ...read(), dismissed: message.stamp })); } catch { /* hide for this visit */ }
    setMessage(null);
  };
  return (
    <div className="price-alert" role="status">
      <span className="price-alert-dot" aria-hidden="true" />
      <p><b>Price alert.</b> {message.text} <Link href="/settings">Change alert</Link></p>
      <button type="button" className="btn btn-secondary" onClick={dismiss}>Dismiss</button>
    </div>
  );
}
