/** Pure calculations behind the business tools (kept separate so they can be tested). */

const finite = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Gold loan (pawning) estimate.
 * Advance = gold value × loan-to-value; simple monthly interest, as Sri Lankan pawn counters quote it.
 * The safety price is the 24K gram price at which the gold is worth only what is owed.
 */
export function pawnEstimate({ weight, karat, gramPrice24, ltv, annualRate, months }) {
  const pure = finite(weight) * finite(karat) / 24;
  const value = pure * finite(gramPrice24);
  const advance = value * finite(ltv) / 100;
  const interest = advance * finite(annualRate) / 100 / 12 * finite(months);
  const redeem = advance + interest;
  const safetyPrice = pure > 0 ? redeem / pure : 0;
  const cushion = finite(gramPrice24) > 0 && pure > 0 ? 1 - safetyPrice / finite(gramPrice24) : 0;
  return { pure, value, advance, interest, redeem, monthly: finite(months) > 0 ? interest / finite(months) : 0, safetyPrice, cushion };
}

/** Finished-piece price: metal + wastage + making + stones, then margin and tax. */
export function piecePrice({ weight, karat, gramPrice24, wastage, making, makingMode, stones, margin, tax }) {
  const grams = finite(weight);
  const metal = grams * finite(karat) / 24 * finite(gramPrice24);
  const wastageValue = metal * finite(wastage) / 100;
  const makingValue = makingMode === "gram" ? finite(making) * grams : finite(making);
  const cost = metal + wastageValue + makingValue + finite(stones);
  const marginValue = cost * finite(margin) / 100;
  const beforeTax = cost + marginValue;
  const taxValue = beforeTax * finite(tax) / 100;
  const total = beforeTax + taxValue;
  return { metal, wastage: wastageValue, making: makingValue, stones: finite(stones), cost, margin: marginValue, tax: taxValue, total, perGram: grams > 0 ? total / grams : 0 };
}

/** Plain-text daily rate card for WhatsApp or SMS. Rates are LKR per 8 g (one sovereign). */
export function rateCardText({ rates, date, business = {}, labels }) {
  const money = (value) => `Rs ${Math.round(value).toLocaleString("en-US")}`;
  const lines = [];
  lines.push(`*${business.name?.trim() || "AurumWatch LK"}* · ${labels.title}`);
  lines.push(date);
  lines.push("");
  [24, 22, 21, 18].forEach((karat) => {
    if (!rates[karat]) return;
    lines.push(`${karat}K: ${money(rates[karat])} / ${labels.sov} · ${money(rates[karat] / 8)} / g`);
  });
  if (business.phone?.trim()) lines.push("", `☎ ${business.phone.trim()}`);
  if (business.address?.trim()) lines.push(business.address.trim());
  lines.push("", labels.footer);
  return lines.join("\n");
}
