"use client";

import { useMemo, useState } from "react";
import { lkr } from "@/lib/format";
import { useBusiness } from "@/lib/business-profile";
import { pawnEstimate, piecePrice, rateCardText } from "@/lib/jeweller-math";
import { hasFeature } from "@/lib/plans";
import { useT } from "./I18nProvider";
import PlanGate, { usePlan } from "./PlanGate";

const KARATS = [24, 22, 21, 18, 14, 9];
const UNITS = [
  ["g", "tools.unitGrams", 1],
  ["sov", "tools.unitSov", 8],
  ["tola", "tools.unitTola", 11.6638],
  ["ozt", "tools.unitTroy", 31.1035],
  ["kg", "tools.unitKg", 1000],
];

const num = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

function Field({ label, hint, children }) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      {children}
      {hint && <small className="tool-hint">{hint}</small>}
    </label>
  );
}

function Result({ label, value, strong }) {
  return (
    <div className={`tool-result${strong ? " tool-result-strong" : ""}`}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

/** Price a finished piece: metal + wastage + making + stones, then margin and tax. */
function PiecePricer({ pureGramPrice }) {
  const { t } = useT();
  const [form, setForm] = useState({
    weight: "8", karat: "22", wastage: "8", making: "1500", makingMode: "gram", stones: "0", margin: "10", tax: "0",
    gramPrice: pureGramPrice ? String(Math.round(pureGramPrice)) : "",
  });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const business = useBusiness();
  const [customer, setCustomer] = useState("");
  const canQuote = hasFeature(usePlan().plan.tier, "quotes");
  const result = useMemo(() => piecePrice({ ...form, gramPrice24: form.gramPrice }), [form]);
  const printQuote = () => {
    const root = document.documentElement;
    root.classList.add("printing-quote");
    const done = () => {
      root.classList.remove("printing-quote");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };
  const quoteRows = [
    [t("tools.goldContent"), result.metal],
    [t("tools.wastageRow"), result.wastage],
    [t("tools.makingRow"), result.making],
    [t("tools.stonesRow"), result.stones],
    [t("tools.marginRow"), result.margin],
    [t("tools.taxRow"), result.tax],
  ];

  return (
    <section className="card panel tool-card" id="piece-pricer">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("tools.priceTitle")}</h2>
          <p className="section-sub">{t("tools.priceSubWeb")}</p>
        </div>
        <span className="badge badge-info">{t("tools.liveRate")}</span>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label={t("tools.weight")}><input type="number" min="0" step="0.01" value={form.weight} onChange={set("weight")} /></Field>
          <Field label={t("tools.purity")}><select value={form.karat} onChange={set("karat")}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K · {(karat / 24 * 100).toFixed(1)}%</option>)}</select></Field>
          <Field label={t("tools.rate24")} hint={t("tools.rateHint")}><input type="number" min="0" step="1" value={form.gramPrice} onChange={set("gramPrice")} /></Field>
          <Field label={t("tools.wastage")}><input type="number" min="0" step="0.5" value={form.wastage} onChange={set("wastage")} /></Field>
          <Field label={t("tools.makingCharge")}><input type="number" min="0" step="100" value={form.making} onChange={set("making")} /></Field>
          <Field label={t("tools.makingBasis")}><select value={form.makingMode} onChange={set("makingMode")}><option value="gram">{t("tools.perGramBasis")}</option><option value="flat">{t("tools.flat")}</option></select></Field>
          <Field label={t("tools.stonesOther")}><input type="number" min="0" step="100" value={form.stones} onChange={set("stones")} /></Field>
          <Field label={t("tools.margin")}><input type="number" min="0" step="0.5" value={form.margin} onChange={set("margin")} /></Field>
          <Field label={t("tools.tax")} hint={t("tools.taxHint")}><input type="number" min="0" step="0.5" value={form.tax} onChange={set("tax")} /></Field>
        </div>
        <div className="tool-results">
          <Result label={t("tools.goldContent")} value={lkr(result.metal)} />
          <Result label={t("tools.wastageRow")} value={lkr(result.wastage)} />
          <Result label={t("tools.makingRow")} value={lkr(result.making)} />
          <Result label={t("tools.stonesRow")} value={lkr(result.stones)} />
          <Result label={t("tools.totalCost")} value={lkr(result.cost)} />
          <Result label={t("tools.marginRow")} value={lkr(result.margin)} />
          <Result label={t("tools.taxRow")} value={lkr(result.tax)} />
          <Result label={t("tools.sellingPrice")} value={lkr(result.total)} strong />
          <p className="tool-foot">{t("tools.perGramFinished", { price: lkr(result.perGram) })}</p>
          <div className="quote-actions">
            <input type="text" value={customer} onChange={(event) => setCustomer(event.target.value)} placeholder={t("quote.customer")} aria-label={t("quote.customer")} />
            {canQuote
              ? <button type="button" className="btn btn-primary" onClick={printQuote}>{t("quote.print")}</button>
              : <a className="btn btn-secondary" href="/pricing">🔒 {t("quote.print")} · {t("plans.pro.name")}</a>}
          </div>
        </div>
      </div>
      <div className="quote-sheet" aria-hidden="true">
        <header className="quote-head">
          <div>
            <h2>{business.name || "AurumWatch LK"}</h2>
            {business.address && <p>{business.address}</p>}
            {business.phone && <p>{business.phone}</p>}
          </div>
          <div className="quote-meta">
            <strong>{t("quote.title")}</strong>
            <span>{new Date().toLocaleDateString("en-GB")}</span>
            {customer && <span>{t("quote.for")}: {customer}</span>}
          </div>
        </header>
        <table className="quote-table">
          <tbody>
            <tr><td>{t("tools.weight")}</td><td>{num(form.weight).toFixed(3)} g · {form.karat}K ({(num(form.karat) / 24 * 100).toFixed(1)}%)</td></tr>
            <tr><td>{t("tools.rate24")}</td><td>{lkr(num(form.gramPrice))}</td></tr>
            {quoteRows.filter(([, value]) => value > 0).map(([label, value]) => <tr key={label}><td>{label}</td><td>{lkr(value)}</td></tr>)}
            <tr className="quote-total"><td>{t("tools.sellingPrice")}</td><td>{lkr(result.total)}</td></tr>
          </tbody>
        </table>
        <p className="quote-note">{t("quote.note")}</p>
      </div>
    </section>
  );
}

/** Old gold exchange: pure content, 22K equivalent and value after the shop's deduction. */
function OldGoldExchange({ pureGramPrice }) {
  const { t } = useT();
  const [form, setForm] = useState({ weight: "10", karat: "22", deduction: "5", gramPrice: pureGramPrice ? String(Math.round(pureGramPrice)) : "" });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const pure = num(form.weight) * num(form.karat) / 24;
  const gross = pure * num(form.gramPrice);
  const deduction = gross * num(form.deduction) / 100;

  return (
    <section className="card panel tool-card" id="old-gold">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("tools.oldTitle")}</h2>
          <p className="section-sub">{t("tools.oldSubWeb")}</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label={t("tools.weight")}><input type="number" min="0" step="0.01" value={form.weight} onChange={set("weight")} /></Field>
          <Field label={t("tools.testedPurity")}><select value={form.karat} onChange={set("karat")}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}</select></Field>
          <Field label={t("tools.deduction")}><input type="number" min="0" max="100" step="0.5" value={form.deduction} onChange={set("deduction")} /></Field>
          <Field label={t("tools.rate24")}><input type="number" min="0" step="1" value={form.gramPrice} onChange={set("gramPrice")} /></Field>
        </div>
        <div className="tool-results">
          <Result label={t("tools.pure24")} value={`${pure.toFixed(3)} g`} />
          <Result label={t("tools.equiv22")} value={`${(pure * 24 / 22).toFixed(3)} g · ${(pure * 24 / 22 / 8).toFixed(2)} ${t("tools.sov")}`} />
          <Result label={t("tools.gross")} value={lkr(gross)} />
          <Result label={t("tools.deduction")} value={`− ${lkr(deduction)}`} />
          <Result label={t("tools.exchange")} value={lkr(gross - deduction)} strong />
        </div>
      </div>
    </section>
  );
}

/** Weight and purity converter between local and international units. */
function UnitConverter() {
  const { t } = useT();
  const [value, setValue] = useState("1");
  const [unit, setUnit] = useState("sov");
  const [fromKarat, setFromKarat] = useState("22");
  const grams = num(value) * (UNITS.find(([key]) => key === unit)?.[2] || 1);
  const pure = grams * num(fromKarat) / 24;

  return (
    <section className="card panel tool-card" id="converter">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("tools.convertTitle")}</h2>
          <p className="section-sub">{t("tools.convertSubWeb")}</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label={t("tools.amount")}><input type="number" min="0" step="0.001" value={value} onChange={(event) => setValue(event.target.value)} /></Field>
          <Field label={t("tools.unit")}><select value={unit} onChange={(event) => setUnit(event.target.value)}>{UNITS.map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</select></Field>
          <Field label={t("tools.purityOf")}><select value={fromKarat} onChange={(event) => setFromKarat(event.target.value)}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}</select></Field>
        </div>
        <div className="tool-results">
          {UNITS.map(([key, label, factor]) => <Result key={key} label={t(label)} value={(grams / factor).toLocaleString("en-US", { maximumFractionDigits: 4 })} />)}
          <p className="tool-foot">{t("tools.samePure")}</p>
          {[24, 22, 18].map((karat) => <Result key={karat} label={t("tools.weightAt", { k: karat })} value={`${(pure * 24 / karat).toFixed(3)} g`} />)}
        </div>
      </div>
    </section>
  );
}

/** Purchase planner: how much gold a budget buys at today's dealer rates. */
function BudgetPlanner({ dealerRates }) {
  const { t } = useT();
  const [budget, setBudget] = useState("1000000");
  const rows = [24, 22, 18].map((karat) => {
    const rate = dealerRates[karat];
    const grams = rate ? num(budget) / (rate / 8) : null;
    return { karat, rate, grams };
  });

  return (
    <section className="card panel tool-card" id="planner">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("tools.planTitle")}</h2>
          <p className="section-sub">{t("tools.planSub")}</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label={t("tools.budget")}><input type="number" min="0" step="10000" value={budget} onChange={(event) => setBudget(event.target.value)} /></Field>
        </div>
        <div className="tool-results">
          {rows.map((row) => (
            <Result
              key={row.karat}
              label={t("tools.planRow", { k: row.karat, rate: row.rate ? lkr(row.rate) : "—" })}
              value={row.grams != null ? `${row.grams.toFixed(2)} g · ${(row.grams / 8).toFixed(2)} ${t("tools.sov")}` : t("tools.noRate")}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/** Today's rate card, ready to send to customers on WhatsApp. */
function RateCard({ dealerRates, today }) {
  const { t } = useT();
  const business = useBusiness();
  const [markup, setMarkup] = useState("0");
  const [copied, setCopied] = useState(false);
  const rates = Object.fromEntries(
    Object.entries(dealerRates).filter(([, rate]) => rate).map(([karat, rate]) => [karat, rate * (1 + num(markup) / 100)]),
  );
  const text = rateCardText({ rates, date: today, business, labels: { title: t("rateCard.heading"), sov: t("tools.sov"), footer: t("rateCard.footer") } });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: the preview can still be copied by hand */ }
  };

  return (
    <section className="card panel tool-card" id="rate-card">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("rateCard.title")}</h2>
          <p className="section-sub">{t("rateCard.sub")}</p>
        </div>
        <span className="badge badge-info">{t("tools.liveRate")}</span>
      </div>
      <div className="tool-grid">
        <div className="rate-card-preview">
          <div className="rate-card-brand">
            <strong>{business.name || "AurumWatch LK"}</strong>
            <span>{today}</span>
          </div>
          {[24, 22, 21, 18].filter((karat) => rates[karat]).map((karat) => (
            <div key={karat} className="rate-card-row">
              <span className="rate-card-karat">{karat}K</span>
              <b>{lkr(rates[karat])}</b>
              <small>{lkr(rates[karat] / 8)} / g</small>
            </div>
          ))}
          {!Object.keys(rates).length && <p className="tool-foot">{t("tools.noRate")}</p>}
          {business.phone && <p className="rate-card-contact">☎ {business.phone}</p>}
        </div>
        <div className="tool-results">
          <Field label={t("rateCard.markup")} hint={t("rateCard.markupHint")}>
            <input type="number" step="0.5" value={markup} onChange={(event) => setMarkup(event.target.value)} />
          </Field>
          <div className="quote-actions">
            <a className="btn btn-primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">{t("rateCard.whatsapp")}</a>
            <button type="button" className="btn btn-secondary" onClick={copy}>{copied ? t("rateCard.copied") : t("rateCard.copy")}</button>
          </div>
          {!business.name && <p className="tool-foot">{t("rateCard.addShop")} <a href="/settings#business">{t("nav.settings")}</a></p>}
        </div>
      </div>
    </section>
  );
}

/** Gold loan (pawning) estimate: advance, interest and the price that would put the loan under water. */
function PawnEstimator({ pureGramPrice }) {
  const { t } = useT();
  const [form, setForm] = useState({ weight: "16", karat: "22", ltv: "75", rate: "18", months: "6", gramPrice: pureGramPrice ? String(Math.round(pureGramPrice)) : "" });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const result = pawnEstimate({ weight: form.weight, karat: form.karat, gramPrice24: form.gramPrice, ltv: form.ltv, annualRate: form.rate, months: form.months });

  return (
    <section className="card panel">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("pawn.title")}</h2>
          <p className="section-sub">{t("pawn.sub")}</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label={t("tools.weight")}><input type="number" min="0" step="0.01" value={form.weight} onChange={set("weight")} /></Field>
          <Field label={t("tools.testedPurity")}><select value={form.karat} onChange={set("karat")}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}</select></Field>
          <Field label={t("pawn.ltv")} hint={t("pawn.ltvHint")}><input type="number" min="0" max="100" step="1" value={form.ltv} onChange={set("ltv")} /></Field>
          <Field label={t("pawn.rate")}><input type="number" min="0" step="0.5" value={form.rate} onChange={set("rate")} /></Field>
          <Field label={t("pawn.months")}><input type="number" min="0" max="60" step="1" value={form.months} onChange={set("months")} /></Field>
          <Field label={t("tools.rate24")}><input type="number" min="0" step="1" value={form.gramPrice} onChange={set("gramPrice")} /></Field>
        </div>
        <div className="tool-results">
          <Result label={t("tools.pure24")} value={`${result.pure.toFixed(3)} g`} />
          <Result label={t("pawn.value")} value={lkr(result.value)} />
          <Result label={t("pawn.monthly")} value={lkr(result.monthly)} />
          <Result label={t("pawn.interest", { months: num(form.months) })} value={lkr(result.interest)} />
          <Result label={t("pawn.redeem")} value={lkr(result.redeem)} />
          <Result label={t("pawn.safety")} value={`${lkr(result.safetyPrice)} / g`} />
          <Result label={t("pawn.advance")} value={lkr(result.advance)} strong />
          <p className={`tool-foot${result.cushion < 0.1 ? " tool-warn" : ""}`}>{t("pawn.cushion", { pct: (result.cushion * 100).toFixed(1) })}</p>
        </div>
      </div>
    </section>
  );
}

/** Copy-paste widget so a jeweller can show today's rates on their own website. */
function EmbedWidget() {
  const { t } = useT();
  const [theme, setTheme] = useState("dark");
  const [copied, setCopied] = useState(false);
  const snippet = `<iframe src="https://aurumwatchlk.vercel.app/api/v1/widget?theme=${theme}" title="Gold rates" width="320" height="250" style="border:0;border-radius:16px" loading="lazy"></iframe>`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* the code box can still be selected by hand */ }
  };

  return (
    <section className="card panel">
      <div className="section-header">
        <div>
          <h2 className="section-title">{t("embed.title")}</h2>
          <p className="section-sub">{t("embed.sub")}</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="embed-preview">
          <iframe key={theme} src={`/api/v1/widget?theme=${theme}`} title={t("embed.title")} width="320" height="250" loading="lazy" />
        </div>
        <div className="tool-results">
          <div className="settings-choices" role="group" aria-label={t("settingsWeb.theme")}>
            {[["dark", t("settingsWeb.dark")], ["light", t("settingsWeb.light")]].map(([key, label]) => (
              <button key={key} type="button" className="btn btn-toggle" aria-pressed={theme === key} onClick={() => setTheme(key)}>{label}</button>
            ))}
          </div>
          <textarea className="embed-code" readOnly rows={4} value={snippet} onFocus={(event) => event.target.select()} aria-label={t("embed.title")} />
          <div className="quote-actions">
            <button type="button" className="btn btn-primary" onClick={copy}>{copied ? t("rateCard.copied") : t("embed.copy")}</button>
          </div>
          <p className="tool-foot">{t("embed.note")}</p>
        </div>
      </div>
    </section>
  );
}

export default function BusinessTools({ pureGramPrice, dealerRates, today }) {
  const { t } = useT();
  return (
    <>
      <nav className="tool-jump" aria-label="Tools on this page">
        <a href="#rate-card">{t("rateCard.jump")}</a>
        <a href="#piece-pricer">{t("tools.jumpPrice")}</a>
        <a href="#old-gold">{t("tools.jumpOld")}</a>
        <a href="#pawn">{t("pawn.jump")}</a>
        <a href="#converter">{t("tools.jumpConvert")}</a>
        <a href="#planner">{t("tools.jumpPlan")}</a>
        <a href="#embed">{t("embed.jump")}</a>
      </nav>
      <RateCard dealerRates={dealerRates} today={today} />
      <PiecePricer pureGramPrice={pureGramPrice} />
      <OldGoldExchange pureGramPrice={pureGramPrice} />
      <div id="pawn" className="tool-card"><PlanGate feature="pawn" title={t("pawn.title")}><PawnEstimator pureGramPrice={pureGramPrice} /></PlanGate></div>
      <UnitConverter />
      <BudgetPlanner dealerRates={dealerRates} />
      <div id="embed" className="tool-card"><PlanGate feature="embed" title={t("embed.title")}><EmbedWidget /></PlanGate></div>
    </>
  );
}
