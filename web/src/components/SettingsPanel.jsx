"use client";

import { useEffect, useState } from "react";
import { lkr } from "@/lib/format";

export const PREFS_KEY = "aw-prefs";
export const ALERT_KEY = "aw-alert";

const DEFAULT_PREFS = { motion: "full", textSize: "normal" };

export function readJson(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value && typeof value === "object" ? { ...fallback, ...value } : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Settings still apply for this visit when storage is unavailable.
  }
}

export function applyPrefs(prefs) {
  const root = document.documentElement;
  root.classList.toggle("reduce-motion", prefs.motion === "reduced");
  root.classList.toggle("text-large", prefs.textSize === "large");
}

function Choice({ label, value, options, onChange }) {
  return (
    <div className="settings-row">
      <span className="settings-label">{label}</span>
      <div className="settings-choices" role="group" aria-label={label}>
        {options.map(([key, text]) => (
          <button key={key} type="button" className="btn btn-toggle" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

export default function SettingsPanel({ currentPrice }) {
  const [theme, setTheme] = useState("dark");
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [alert, setAlert] = useState({ above: "", below: "" });
  const [saved, setSaved] = useState("");

  useEffect(() => {
    // Read stored settings after mount (localStorage is browser-only).
    const timer = setTimeout(() => {
      try {
        setTheme(localStorage.getItem("aw-theme") === "light" ? "light" : "dark");
      } catch {
        setTheme("dark");
      }
      setPrefs(readJson(PREFS_KEY, DEFAULT_PREFS));
      setAlert(readJson(ALERT_KEY, { above: "", below: "" }));
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const flash = (text) => {
    setSaved(text);
    setTimeout(() => setSaved(""), 2200);
  };

  const changeTheme = (value) => {
    setTheme(value);
    try { localStorage.setItem("aw-theme", value); } catch { /* applies for this visit */ }
    document.documentElement.classList.toggle("dark", value === "dark");
    window.dispatchEvent(new Event("aw-theme-change"));
    flash("Theme saved");
  };

  const changePref = (key) => (value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    writeJson(PREFS_KEY, next);
    applyPrefs(next);
    flash("Preference saved");
  };

  const saveAlert = (event) => {
    event.preventDefault();
    writeJson(ALERT_KEY, { above: alert.above, below: alert.below, dismissed: null });
    window.dispatchEvent(new Event("aw-alert-change"));
    flash(alert.above || alert.below ? "Price alert saved" : "Price alert cleared");
  };

  return (
    <>
      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Appearance</h2>
            <p className="section-sub">Saved on this device. Signed-in users can also keep their theme in their account.</p>
          </div>
          {saved && <span className="badge badge-success" role="status">{saved}</span>}
        </div>
        <Choice label="Theme" value={theme} options={[["dark", "Dark gold"], ["light", "Ivory"]]} onChange={changeTheme} />
        <Choice label="Animations" value={prefs.motion} options={[["full", "Full"], ["reduced", "Reduced"]]} onChange={changePref("motion")} />
        <Choice label="Text size" value={prefs.textSize} options={[["normal", "Normal"], ["large", "Large"]]} onChange={changePref("textSize")} />
      </section>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Price alerts</h2>
            <p className="section-sub">
              Get a banner on any page when the 22K dealer guide crosses your level. Today&rsquo;s guide: <b>{currentPrice ? lkr(currentPrice) : "unavailable"}</b> per 8 g.
              The mobile app can also send phone notifications.
            </p>
          </div>
        </div>
        <form className="account-form" onSubmit={saveAlert}>
          <div className="studio-field-grid">
            <label className="studio-field"><span>Alert me when 22K rises above (LKR / 8 g)</span><input type="number" min="0" step="500" value={alert.above} onChange={(event) => setAlert((current) => ({ ...current, above: event.target.value }))} placeholder="e.g. 330000" /></label>
            <label className="studio-field"><span>Alert me when 22K falls below (LKR / 8 g)</span><input type="number" min="0" step="500" value={alert.below} onChange={(event) => setAlert((current) => ({ ...current, below: event.target.value }))} placeholder="e.g. 300000" /></label>
          </div>
          <div className="settings-actions">
            <button type="submit" className="btn btn-primary">Save alert</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setAlert({ above: "", below: "" }); writeJson(ALERT_KEY, { above: "", below: "" }); window.dispatchEvent(new Event("aw-alert-change")); flash("Price alert cleared"); }}>Clear</button>
          </div>
        </form>
      </section>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Privacy and data</h2>
            <p className="section-sub">Calculators run in your browser and store nothing. Settings and alerts stay on this device. Account uploads are private and never train the public models.</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => { try { [PREFS_KEY, ALERT_KEY, "aw-theme"].forEach((key) => localStorage.removeItem(key)); } catch { /* nothing stored */ } setPrefs(DEFAULT_PREFS); setAlert({ above: "", below: "" }); applyPrefs(DEFAULT_PREFS); changeTheme("dark"); flash("Device settings reset"); }}>Reset this device</button>
        </div>
      </section>
    </>
  );
}
