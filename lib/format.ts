/** Display helpers. All times are shown in Cambodia time (UTC+7). */

const TZ = "Asia/Phnom_Penh";

export function usd(cents: number) {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function riel(amount: number) {
  return `${amount.toLocaleString("en-US")} ៛`;
}

/** The amount in the currency the host actually paid in. */
export function paidAmount(p: { currency: "USD" | "KHR"; amount_usd_cents: number; amount_khr: number }) {
  return p.currency === "USD" ? usd(p.amount_usd_cents) : riel(p.amount_khr);
}

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
}

/** YYYY-MM-DD in Cambodia time, for grouping by day. */
export function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

/** "so***@gmail.com": enough to recognise a host without showing the full address on screen. */
export function maskEmail(email: string | null | undefined) {
  if (!email) return "—";
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 2)}***@${domain}`;
}

export function coupleName(i: { bride_en: string; groom_en: string; bride_km: string; groom_km: string }) {
  const en = [i.groom_en, i.bride_en].filter(Boolean).join(" & ");
  if (en) return en;
  const km = [i.groom_km, i.bride_km].filter(Boolean).join(" & ");
  return km || "Untitled draft";
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
