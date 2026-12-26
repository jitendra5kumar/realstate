export const leadKinds = ["visit", "callback", "message"] as const;
export type LeadKind = (typeof leadKinds)[number];
export type Lead = { kind: LeadKind; name: string; email: string; phone: string; interest: string; date: string; time: string; message: string };
export type LeadErrors = Partial<Record<keyof Lead, string>>;

export const timeSlots = ["10:00", "11:30", "13:00", "14:30", "16:00", "17:30"];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Shared by the form and the API so both apply the same rules. */
export function parseLead(input: unknown): { lead: Lead; errors: LeadErrors } {
  const o = (input ?? {}) as Record<string, unknown>;
  const lead: Lead = {
    kind: leadKinds.includes(o.kind as LeadKind) ? (o.kind as LeadKind) : "message",
    name: text(o.name, 100),
    email: text(o.email, 160),
    phone: text(o.phone, 40),
    interest: text(o.interest, 160),
    date: text(o.date, 10),
    time: text(o.time, 5),
    message: text(o.message, 2000),
  };
  const errors: LeadErrors = {};
  if (lead.name.length < 2) errors.name = "Enter your name";
  const phoneOk = /^[+()\d\s.-]+$/.test(lead.phone) && lead.phone.replace(/\D/g, "").length >= 7;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email);
  if (lead.kind === "callback" ? !phoneOk : lead.phone && !phoneOk) errors.phone = "Enter a phone number with its country code";
  if (lead.kind !== "callback" ? !emailOk : lead.email && !emailOk) errors.email = "Enter an email address, like name@example.com";
  if (lead.kind === "visit") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(lead.date) || Number.isNaN(Date.parse(lead.date))) errors.date = "Choose a date";
    else if (Date.parse(lead.date) < Date.now() - 86400000) errors.date = "Choose a date in the future";
    if (!timeSlots.includes(lead.time)) errors.time = "Choose a time";
  }
  if (lead.kind === "message" && lead.message.length < 5) errors.message = "Write a short message";
  return { lead, errors };
}
