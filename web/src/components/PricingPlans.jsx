"use client";

import Link from "next/link";
import { useState } from "react";
import { COMPARISON, PLANS, TRIAL_DAYS } from "@/lib/plans";
import { useT } from "./I18nProvider";
import { startTrial, usePlan } from "./PlanGate";

const rupees = (value) => `Rs ${value.toLocaleString("en-US")}`;

function Tick({ on }) {
  return on
    ? <svg className="plan-tick" viewBox="0 0 20 20" width="18" height="18" aria-label="✓"><path d="m5 10.5 3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    : <span className="plan-dash" aria-label="—">—</span>;
}

export default function PricingPlans({ initial }) {
  const { t } = useT();
  const { signedIn, plan } = usePlan(initial);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const trial = async () => {
    setBusy(true);
    setMessage("");
    try {
      await startTrial();
      setMessage(t("plans.trialStarted", { days: TRIAL_DAYS }));
    } catch (problem) {
      setMessage(problem.message);
    } finally {
      setBusy(false);
    }
  };

  const action = (id) => {
    if (plan.tier === id) return <span className="btn btn-secondary plan-current">{t("plans.current")}</span>;
    if (id === "free") return <Link className="btn btn-secondary" href="/prices">{t("plans.free.cta")}</Link>;
    if (!signedIn) return <Link className="btn btn-primary" href="/login?mode=sign_up">{t("plans.signUpTrial")}</Link>;
    if (id === "pro" && !plan.trial_used && plan.tier === "free") {
      return <button type="button" className="btn btn-primary" disabled={busy} onClick={trial}>{busy ? "…" : t("plans.startTrial")}</button>;
    }
    return <span className="btn btn-secondary plan-soon" aria-disabled="true">{t("plans.paySoon")}</span>;
  };

  return (
    <>
      <div className="plan-billing" role="group" aria-label={t("plans.billing")}>
        <button type="button" className="btn btn-toggle" aria-pressed={!yearly} onClick={() => setYearly(false)}>{t("plans.monthly")}</button>
        <button type="button" className="btn btn-toggle" aria-pressed={yearly} onClick={() => setYearly(true)}>{t("plans.yearly")} <span className="plan-save">{t("plans.save")}</span></button>
      </div>

      {plan.tier !== "free" && plan.expires_at && (
        <p className="plan-status" role="status">
          {t(plan.status === "trial" ? "plans.trialUntil" : "plans.activeUntil", { plan: t(`plans.${plan.tier}.name`), date: plan.expires_at.slice(0, 10) })}
        </p>
      )}
      {message && <p className="plan-status" role="status">{message}</p>}

      <div className="plan-grid">
        {PLANS.map(({ id, priceLkr, yearlyLkr, highlight }) => (
          <article key={id} className={`card plan-card${highlight ? " plan-card-featured" : ""}${plan.tier === id ? " plan-card-current" : ""}`}>
            {highlight && <span className="plan-ribbon">{t("plans.popular")}</span>}
            <h2>{t(`plans.${id}.name`)}</h2>
            <p className="plan-tagline">{t(`plans.${id}.tagline`)}</p>
            <p className="plan-price">
              <b>{rupees(priceLkr ? (yearly ? yearlyLkr : priceLkr) : 0)}</b>
              <span>/ {yearly ? t("plans.year") : t("plans.month")}</span>
            </p>
            <ul className="plan-points">
              {COMPARISON.filter((row) => row[PLANS.findIndex((p) => p.id === id) + 1]).map(([key]) => <li key={key}><Tick on />{t(key)}</li>)}
            </ul>
            <div className="plan-action">{action(id)}</div>
          </article>
        ))}
      </div>

      <section className="card panel">
        <h2 className="section-title">{t("plans.compare")}</h2>
        <div className="table-scroll">
          <table className="plan-table">
            <thead>
              <tr><th scope="col">{t("plans.feature")}</th>{PLANS.map(({ id }) => <th key={id} scope="col">{t(`plans.${id}.name`)}</th>)}</tr>
            </thead>
            <tbody>
              {COMPARISON.map(([key, ...cells]) => (
                <tr key={key}><th scope="row">{t(key)}</th>{cells.map((on, index) => <td key={index}><Tick on={on} /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tool-foot">{t("plans.note")}</p>
      </section>
    </>
  );
}
