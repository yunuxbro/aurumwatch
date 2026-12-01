"use client";

import { useEffect, useState } from "react";
import { lkr } from "@/lib/format";
import { useT } from "./I18nProvider";
import LanguageSwitcher from "./LanguageSwitcher";
import { BUSINESS_KEY, EMPTY_BUSINESS, readBusiness, saveBusiness } from "@/lib/business-profile";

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
  const { t } = useT();
  const [theme, setTheme] = useState("dark");
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [alert, setAlert] = useState({ above: "", below: "" });
  const [saved, setSaved] = useState("");
  const [business, setBusiness] = useState(EMPTY_BUSINESS);
  const setBusinessField = (key) => (event) => setBusiness((current) => ({ ...current, [key]: event.target.value }));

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
      setBusiness(readBusiness());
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
    flash(t("settingsWeb.saved"));
  };

  const changePref = (key) => (value) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    writeJson(PREFS_KEY, next);
    applyPrefs(next);
    flash(t("settingsWeb.saved"));
  };

  const saveAlert = (event) => {
    event.preventDefault();
    writeJson(ALERT_KEY, { above: alert.above, below: alert.below, dismissed: null });
    window.dispatchEvent(new Event("aw-alert-change"));
    flash(t("settingsWeb.saved"));
  };

  return (
    <>
      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t("settingsWeb.appearance")}</h2>
            <p className="section-sub">{t("settingsWeb.appearanceSub")}</p>
          </div>
          {saved && <span className="badge badge-success" role="status">{saved}</span>}
        </div>
        <div className="settings-row"><span className="settings-label">{t("nav.language")}</span><LanguageSwitcher variant="full" /></div>
        <Choice label={t("settingsWeb.theme")} value={theme} options={[["dark", t("settingsWeb.dark")], ["light", t("settingsWeb.light")]]} onChange={changeTheme} />
        <Choice label={t("settingsWeb.animations")} value={prefs.motion} options={[["full", t("settingsWeb.full")], ["reduced", t("settingsWeb.reduced")]]} onChange={changePref("motion")} />
        <Choice label={t("settingsWeb.textSize")} value={prefs.textSize} options={[["normal", t("settingsWeb.normal")], ["large", t("settingsWeb.large")]]} onChange={changePref("textSize")} />
      </section>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t("settings.alerts")}</h2>
            <p className="section-sub">
              {t("settingsWeb.alertsSub", { price: currentPrice ? lkr(currentPrice) : t("settingsWeb.unavailable") })}
            </p>
          </div>
        </div>
        <form className="account-form" onSubmit={saveAlert}>
          <div className="studio-field-grid">
            <label className="studio-field"><span>{t("settings.above")}</span><input type="number" min="0" step="500" value={alert.above} onChange={(event) => setAlert((current) => ({ ...current, above: event.target.value }))} placeholder="e.g. 330000" /></label>
            <label className="studio-field"><span>{t("settings.below")}</span><input type="number" min="0" step="500" value={alert.below} onChange={(event) => setAlert((current) => ({ ...current, below: event.target.value }))} placeholder="e.g. 300000" /></label>
          </div>
          <div className="settings-actions">
            <button type="submit" className="btn btn-primary">{t("settings.saveAlert")}</button>
            <button type="button" className="btn btn-secondary" onClick={() => { setAlert({ above: "", below: "" }); writeJson(ALERT_KEY, { above: "", below: "" }); window.dispatchEvent(new Event("aw-alert-change")); flash(t("settingsWeb.saved")); }}>{t("settingsWeb.clear")}</button>
          </div>
        </form>
      </section>

      <section className="card panel" id="business">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t("business.title")}</h2>
            <p className="section-sub">{t("business.sub")}</p>
          </div>
        </div>
        <form className="account-form" onSubmit={(event) => { event.preventDefault(); saveBusiness(business); flash(t("settingsWeb.saved")); }}>
          <div className="studio-field-grid">
            <label className="studio-field"><span>{t("business.name")}</span><input type="text" maxLength={60} value={business.name} onChange={setBusinessField("name")} placeholder="e.g. Lanka Gold House" /></label>
            <label className="studio-field"><span>{t("business.phone")}</span><input type="tel" maxLength={30} value={business.phone} onChange={setBusinessField("phone")} placeholder="e.g. 077 123 4567" /></label>
            <label className="studio-field"><span>{t("business.address")}</span><input type="text" maxLength={120} value={business.address} onChange={setBusinessField("address")} placeholder="e.g. Sea Street, Colombo 11" /></label>
          </div>
          <div className="settings-actions">
            <button type="submit" className="btn btn-primary">{t("business.save")}</button>
          </div>
        </form>
      </section>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t("settingsWeb.privacy")}</h2>
            <p className="section-sub">{t("settingsWeb.privacySub")}</p>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => { try { [PREFS_KEY, ALERT_KEY, BUSINESS_KEY, "aw-theme"].forEach((key) => localStorage.removeItem(key)); } catch { /* nothing stored */ } setPrefs(DEFAULT_PREFS); setAlert({ above: "", below: "" }); setBusiness(EMPTY_BUSINESS); window.dispatchEvent(new Event("aw-business-change")); applyPrefs(DEFAULT_PREFS); changeTheme("dark"); flash(t("settingsWeb.saved")); }}>{t("settingsWeb.reset")}</button>
        </div>
      </section>
    </>
  );
}
