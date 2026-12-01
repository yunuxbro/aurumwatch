"use client";

import { useMemo, useState } from "react";
import { lkr } from "@/lib/format";

const KARATS = [24, 22, 21, 18, 14, 9];
const UNITS = [
  ["g", "Grams", 1],
  ["sov", "Sovereigns / pawn (8 g)", 8],
  ["tola", "Tola (11.664 g)", 11.6638],
  ["ozt", "Troy ounces (31.103 g)", 31.1035],
  ["kg", "Kilograms", 1000],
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
          <h2 className="section-title">Jewellery price calculator</h2>
          <p className="section-sub">Price a finished piece from today&rsquo;s gold rate. Example charges are filled in; set your own shop rates.</p>
        </div>
        <span className="badge badge-info">Live rate</span>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label="Piece weight (g)"><input type="number" min="0" step="0.01" value={form.weight} onChange={set("weight")} /></Field>
          <Field label="Purity"><select value={form.karat} onChange={set("karat")}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K · {(karat / 24 * 100).toFixed(1)}%</option>)}</select></Field>
          <Field label="24K gold rate (LKR / g)" hint="Pre-filled from today’s dealer guide"><input type="number" min="0" step="1" value={form.gramPrice} onChange={set("gramPrice")} /></Field>
          <Field label="Wastage / loss (%)"><input type="number" min="0" step="0.5" value={form.wastage} onChange={set("wastage")} /></Field>
          <Field label="Making charge (LKR)"><input type="number" min="0" step="100" value={form.making} onChange={set("making")} /></Field>
          <Field label="Making charge basis"><select value={form.makingMode} onChange={set("makingMode")}><option value="gram">Per gram</option><option value="flat">Flat per piece</option></select></Field>
          <Field label="Stones and other materials (LKR)"><input type="number" min="0" step="100" value={form.stones} onChange={set("stones")} /></Field>
          <Field label="Profit margin (%)"><input type="number" min="0" step="0.5" value={form.margin} onChange={set("margin")} /></Field>
          <Field label="Tax (%)" hint="Enter the rate that applies to your business"><input type="number" min="0" step="0.5" value={form.tax} onChange={set("tax")} /></Field>
        </div>
        <div className="tool-results">
          <Result label="Gold content" value={lkr(result.metal)} />
          <Result label="Wastage" value={lkr(result.wastage)} />
          <Result label="Making charge" value={lkr(result.making)} />
          <Result label="Stones and materials" value={lkr(num(form.stones))} />
          <Result label="Total cost" value={lkr(result.cost)} />
          <Result label="Margin" value={lkr(result.margin)} />
          <Result label="Tax" value={lkr(result.tax)} />
          <Result label="Selling price" value={lkr(result.total)} strong />
          <p className="tool-foot">{lkr(result.perGram)} per gram of finished piece</p>
        </div>
      </div>
    </section>
  );
}

/** Old gold exchange: pure content, 22K equivalent and value after the shop's deduction. */
function OldGoldExchange({ pureGramPrice }) {
  const [form, setForm] = useState({ weight: "10", karat: "22", deduction: "5", gramPrice: pureGramPrice ? String(Math.round(pureGramPrice)) : "" });
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const pure = num(form.weight) * num(form.karat) / 24;
  const gross = pure * num(form.gramPrice);
  const deduction = gross * num(form.deduction) / 100;

  return (
    <section className="card panel tool-card" id="old-gold">
      <div className="section-header">
        <div>
          <h2 className="section-title">Old gold exchange</h2>
          <p className="section-sub">Value a customer&rsquo;s old jewellery by its pure gold content, less your melting and testing deduction.</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label="Weight (g)"><input type="number" min="0" step="0.01" value={form.weight} onChange={set("weight")} /></Field>
          <Field label="Tested purity"><select value={form.karat} onChange={set("karat")}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}</select></Field>
          <Field label="Deduction (%)"><input type="number" min="0" max="100" step="0.5" value={form.deduction} onChange={set("deduction")} /></Field>
          <Field label="24K gold rate (LKR / g)"><input type="number" min="0" step="1" value={form.gramPrice} onChange={set("gramPrice")} /></Field>
        </div>
        <div className="tool-results">
          <Result label="Pure gold (24K)" value={`${pure.toFixed(3)} g`} />
          <Result label="22K equivalent" value={`${(pure * 24 / 22).toFixed(3)} g · ${(pure * 24 / 22 / 8).toFixed(2)} sov`} />
          <Result label="Gross value" value={lkr(gross)} />
          <Result label="Deduction" value={`− ${lkr(deduction)}`} />
          <Result label="Exchange value" value={lkr(gross - deduction)} strong />
        </div>
      </div>
    </section>
  );
}

/** Weight and purity converter between local and international units. */
function UnitConverter() {
  const [value, setValue] = useState("1");
  const [unit, setUnit] = useState("sov");
  const [fromKarat, setFromKarat] = useState("22");
  const grams = num(value) * (UNITS.find(([key]) => key === unit)?.[2] || 1);
  const pure = grams * num(fromKarat) / 24;

  return (
    <section className="card panel tool-card" id="converter">
      <div className="section-header">
        <div>
          <h2 className="section-title">Weight and purity converter</h2>
          <p className="section-sub">Convert between grams, sovereigns, tola and troy ounces, and see the equivalent weight at each purity.</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label="Amount"><input type="number" min="0" step="0.001" value={value} onChange={(event) => setValue(event.target.value)} /></Field>
          <Field label="Unit"><select value={unit} onChange={(event) => setUnit(event.target.value)}>{UNITS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
          <Field label="Purity of this gold"><select value={fromKarat} onChange={(event) => setFromKarat(event.target.value)}>{KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}</select></Field>
        </div>
        <div className="tool-results">
          {UNITS.map(([key, label, factor]) => <Result key={key} label={label} value={(grams / factor).toLocaleString("en-US", { maximumFractionDigits: 4 })} />)}
          <p className="tool-foot">Same pure gold at other purities</p>
          {[24, 22, 18].map((karat) => <Result key={karat} label={`${karat}K weight`} value={`${(pure * 24 / karat).toFixed(3)} g`} />)}
        </div>
      </div>
    </section>
  );
}

/** Purchase planner: how much gold a budget buys at today's dealer rates. */
function BudgetPlanner({ dealerRates }) {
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
          <h2 className="section-title">Purchase planner</h2>
          <p className="section-sub">See how much gold a restocking budget buys at today&rsquo;s best published dealer selling rate for each purity.</p>
        </div>
      </div>
      <div className="tool-grid">
        <div className="studio-field-grid">
          <Field label="Budget (LKR)"><input type="number" min="0" step="10000" value={budget} onChange={(event) => setBudget(event.target.value)} /></Field>
        </div>
        <div className="tool-results">
          {rows.map((row) => (
            <Result
              key={row.karat}
              label={`${row.karat}K at ${row.rate ? lkr(row.rate) : "—"} / 8 g`}
              value={row.grams != null ? `${row.grams.toFixed(2)} g · ${(row.grams / 8).toFixed(2)} sov` : "No current rate"}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function BusinessTools({ pureGramPrice, dealerRates }) {
  return (
    <>
      <nav className="tool-jump" aria-label="Tools on this page">
        <a href="#piece-pricer">Price a piece</a>
        <a href="#old-gold">Old gold exchange</a>
        <a href="#converter">Converter</a>
        <a href="#planner">Purchase planner</a>
      </nav>
      <PiecePricer pureGramPrice={pureGramPrice} />
      <OldGoldExchange pureGramPrice={pureGramPrice} />
      <UnitConverter />
      <BudgetPlanner dealerRates={dealerRates} />
    </>
  );
}
