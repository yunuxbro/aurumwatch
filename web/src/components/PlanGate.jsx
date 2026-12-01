"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { hasFeature, requiredTier } from "@/lib/plans";
import { useT } from "./I18nProvider";

// One request per page load, shared by every gate on the page.
let planRequest = null;
const listeners = new Set();

function fetchPlan() {
  if (!planRequest) {
    planRequest = fetch("/api/account/plan", { credentials: "same-origin" })
      .then(async (response) => {
        if (response.status === 401) return { signedIn: false, plan: { tier: "free", trial_used: false } };
        if (!response.ok) throw new Error("plan");
        return { signedIn: true, plan: (await response.json()).plan };
      })
      .catch(() => ({ signedIn: false, plan: { tier: "free", trial_used: false } }));
  }
  return planRequest;
}

export function refreshPlan() {
  planRequest = null;
  fetchPlan().then((state) => listeners.forEach((listener) => listener(state)));
}

/** { loading, signedIn, plan } for the current visitor. */
export function usePlan(initial) {
  const [state, setState] = useState(initial ? { loading: false, ...initial } : { loading: true, signedIn: false, plan: { tier: "free" } });
  useEffect(() => {
    let alive = true;
    const update = (next) => { if (alive) setState({ loading: false, ...next }); };
    listeners.add(update);
    if (!initial) fetchPlan().then(update);
    return () => {
      alive = false;
      listeners.delete(update);
    };
  }, [initial]);
  return state;
}

export async function startTrial() {
  const response = await fetch("/api/account/plan", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "trial" }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Could not start the trial.");
  refreshPlan();
  return body.plan;
}

/** Shown in place of a paid feature. */
export function LockedFeature({ feature, title, signedIn, trialUsed }) {
  const { t } = useT();
  const tier = requiredTier(feature);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const trial = async () => {
    setBusy(true);
    setError("");
    try {
      await startTrial();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card panel plan-lock">
      <div className="plan-lock-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
      </div>
      <div className="plan-lock-body">
        <span className={`plan-chip plan-chip-${tier}`}>{t(`plans.${tier}.name`)}</span>
        <h2 className="section-title">{title}</h2>
        <p className="section-sub">{t("plans.lockedSub", { plan: t(`plans.${tier}.name`) })}</p>
        <div className="quote-actions">
          {!signedIn && <Link className="btn btn-primary" href="/login?mode=sign_up">{t("plans.signUpTrial")}</Link>}
          {signedIn && !trialUsed && tier === "pro" && <button type="button" className="btn btn-primary" disabled={busy} onClick={trial}>{busy ? "…" : t("plans.startTrial")}</button>}
          <Link className="btn btn-secondary" href="/pricing">{t("plans.seePlans")}</Link>
        </div>
        {error && <p className="tool-foot tool-warn" role="alert">{error}</p>}
      </div>
    </section>
  );
}

/** Renders children only when the visitor's plan includes the feature. */
export default function PlanGate({ feature, title, initial, children }) {
  const { loading, signedIn, plan } = usePlan(initial);
  if (loading) return <section className="card panel plan-loading" aria-busy="true" />;
  if (hasFeature(plan.tier, feature)) return children;
  return <LockedFeature feature={feature} title={title} signedIn={signedIn} trialUsed={plan.trial_used} />;
}
