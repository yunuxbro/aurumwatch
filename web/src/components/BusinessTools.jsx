"use client";

import { useMemo, useState } from "react";
import { lkr } from "@/lib/format";
import { useT } from "./I18nProvider";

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
  const result = useMemo(() => {
    const weight = num(form.weight);
    const purity = num(form.karat) / 24;
    const metal = weight * purity * num(form.gramPrice);
    const wastage = metal * num(form.wastage) / 100;
    const making = form.makingMode === "gram" ? num(form.making) * weight : num(form.making);
    const cost = metal + wastage + making + num(form.stones);
    const margin = cost * num(form.margin) / 100;
    const beforeTax = cost + margin;
    const tax = beforeTax * num(form.tax) / 100;
    return { metal, wastage, making, cost, margin, tax, total: beforeTax + tax, perGram: weight > 0 ? (beforeTax + tax) / weight : 0 };
  }, [form]);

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
          <Result label={t("tools.stonesRow")} value={lkr(num(form.stones))} />
          <Result label={t("tools.totalCost")} value={lkr(result.cost)} />
          <Result label={t("tools.marginRow")} value={lkr(result.margin)} />
          <Result label={t("tools.taxRow")} value={lkr(result.tax)} />
          <Result label={t("tools.sellingPrice")} value={lkr(result.total)} strong />
          <p className="tool-foot">{t("tools.perGramFinished", { price: lkr(result.perGram) })}</p>
        </div>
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

export default function BusinessTools({ pureGramPrice, dealerRates }) {
  const { t } = useT();
  return (
    <>
      <nav className="tool-jump" aria-label="Tools on this page">
        <a href="#piece-pricer">{t("tools.jumpPrice")}</a>
        <a href="#old-gold">{t("tools.jumpOld")}</a>
        <a href="#converter">{t("tools.jumpConvert")}</a>
        <a href="#planner">{t("tools.jumpPlan")}</a>
      </nav>
      <PiecePricer pureGramPrice={pureGramPrice} />
      <OldGoldExchange pureGramPrice={pureGramPrice} />
      <UnitConverter />
      <BudgetPlanner dealerRates={dealerRates} />
    </>
  );
}
