export function slotAllowed(date: string, slot: string, now = Date.now()) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !["10:00", "13:00", "16:00"].includes(slot)
  )
    return false;
  const stamp = Date.parse(date + "T" + slot + ":00+05:30");
  return (
    Number.isFinite(stamp) &&
    stamp > now &&
    new Date(stamp + 19800000).toISOString().slice(0, 10) === date
  );
}
export function checkForm(d: Record<string, string>) {
  if (!["owner", "visit", "callback", "requirement"].includes(d.kind))
    return "Choose a valid enquiry type.";
  if (d.trap) return "Unable to submit.";
  if (!d.name?.trim() || d.name.trim().length < 2) return "Enter your name.";
  if (!/^\+[1-9]\d{6,14}$/.test((d.phone || "").replace(/[ ()-]/g, "")))
    return "Include a country code, for example +91 followed by your number.";
  if (d.consent !== "yes") return "Please confirm that we may contact you.";
  if (d.kind === "visit" && (!d.location || !slotAllowed(d.date, d.slot)))
    return "Choose a property or area and a future time window in India.";
  if (
    d.kind === "owner" &&
    (!d.location ||
      !d.type ||
      !["Sale", "Rental"].includes(d.intent) ||
      !d.basis ||
      !Number.isFinite(Number(d.area)) ||
      !Number.isFinite(Number(d.amount)) ||
      !(Number(d.area) > 0) ||
      !(Number(d.amount) > 0))
  )
    return "Enter the property locality, type, area, basis and expected amount.";
  return "";
}
