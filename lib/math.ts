export function amortise(principal: number, annual: number, months: number) {
  if (
    ![principal, annual, months].every(Number.isFinite) ||
    principal < 0 ||
    annual < 0 ||
    annual > 100 ||
    !Number.isInteger(months) ||
    months < 1 ||
    months > 600
  )
    throw new Error(
      "Use a positive term of up to 600 months and a rate between 0 and 100%.",
    );
  const rate = annual / 1200,
    monthly = rate
      ? (principal * rate) / -Math.expm1(-months * Math.log1p(rate))
      : principal / months;
  let balance = principal,
    interest = 0;
  const rows = Array.from({ length: months }, (_, i) => {
    const charge = balance * rate;
    const paid =
      i === months - 1 ? balance : Math.min(balance, monthly - charge);
    balance = Math.max(0, balance - paid);
    interest += charge;
    return {
      month: i + 1,
      payment: paid + charge,
      principal: paid,
      interest: charge,
      balance,
    };
  });
  return { monthly, interest, total: principal + interest, rows };
}
export function loan(price: number, down: number) {
  if (![price, down].every(Number.isFinite) || down < 0 || price < down)
    throw new Error(
      "Down payment must be between zero and the purchase price.",
    );
  return price - down;
}
export const factors: Record<string, number> = {
  "sq ft": 1,
  "sq yd (gaj)": 9,
  "sq m": 1 / 0.09290304,
  acres: 43560,
};
export function convert(value: number, from: string, to: string) {
  if (
    !Number.isFinite(value) ||
    value < 0 ||
    !(from in factors) ||
    !(to in factors)
  )
    throw new Error("Enter a valid area.");
  return (value * factors[from]) / factors[to];
}
