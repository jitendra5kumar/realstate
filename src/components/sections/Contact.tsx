"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import terrace from "../../../public/posters/tour-terrace.webp";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarDays, Mail, MessageCircle, Phone } from "lucide-react";
import { properties } from "@/data/properties";
import { site, whatsappLink } from "@/data/site";
import { parseLead, timeSlots, type Lead, type LeadErrors, type LeadKind } from "@/lib/leads";
import { useUi } from "@/lib/store";

const kinds: { id: LeadKind; label: string; submit: string; Icon: typeof Mail }[] = [
  { id: "visit", label: "Schedule a visit", submit: "Request this visit", Icon: CalendarDays },
  { id: "callback", label: "Request a callback", submit: "Request a callback", Icon: Phone },
  { id: "message", label: "Send a message", submit: "Send message", Icon: Mail },
];
const done: Record<LeadKind, string> = {
  visit: "We have your request. A member of the sales team will confirm the time with you.",
  callback: "We have your number. Someone from the sales team will call you.",
  message: "We have your message and will reply by email.",
};

function Field({ name, label, error, children }: { name: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="mb-1.5 block">{label}</label>
      {children}
      {error && <p id={`e-${name}`} className="mt-1.5 text-[0.95rem] text-[#f4b39b]">{error}</p>}
    </div>
  );
}

const blank = { name: "", email: "", phone: "", date: "", time: "", message: "" };

export function Contact() {
  const enquiry = useUi((s) => s.enquiry);
  const [kind, setKind] = useState<LeadKind>("visit");
  const [form, setForm] = useState(blank);
  const [chosen, setChosen] = useState<string | null>(null);
  const [errors, setErrors] = useState<LeadErrors>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [minDate, setMinDate] = useState("");
  const el = useRef<HTMLFormElement>(null);
  const interest = chosen ?? enquiry?.label ?? "";

  useEffect(() => {
    // The earliest date depends on the visitor's clock, so it is set after mount.
    const d = new Date(Date.now() + 86400000);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  }, []);
  // A new enquiry from elsewhere on the page replaces an earlier manual choice.
  const [seen, setSeen] = useState(enquiry);
  if (seen !== enquiry) {
    setSeen(enquiry);
    setChosen(null);
    if (state === "sent") setState("idle");
  }

  const bind = (name: keyof typeof blank) => ({
    id: `f-${name}`, name, value: form[name], className: "field",
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `e-${name}` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [name]: e.target.value }));
      if (errors[name]) setErrors((x) => ({ ...x, [name]: undefined }));
    },
  });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const company = new FormData(e.currentTarget).get("company");
    const { lead, errors: found } = parseLead({ ...form, kind, interest });
    setErrors(found);
    const first = Object.keys(found)[0] as keyof Lead | undefined;
    if (first) {
      el.current?.querySelector<HTMLElement>(`#f-${first}`)?.focus();
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...lead, company }) });
      if (res.status === 422) {
        setErrors((await res.json()).errors);
        setState("idle");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setState("sent");
      setForm(blank);
    } catch {
      setState("failed");
    }
  }

  const current = kinds.find((k) => k.id === kind)!;
  const wa = whatsappLink(interest ? `Hello, I would like to know more about ${interest}.` : `Hello, I would like to know more about ${site.development}.`);
  const names = properties.map((p) => p.name);

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden bg-coal-2">
      <div className="grid lg:grid-cols-[0.85fr_1fr]">
        <div className="relative min-h-[26rem] lg:min-h-full">
          <Image src={terrace} placeholder="blur" alt="" fill sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(23_21_18/0.94),rgb(23_21_18/0.35))]" />
          <div className="relative flex h-full min-h-[26rem] flex-col justify-end gap-6 px-[clamp(1.25rem,4vw,3.5rem)] py-12">
            <h2 id="contact-title" className="title max-w-[12ch]">Come and see it in person</h2>
            <p className="max-w-[40ch] text-ivory-2">The sales pavilion has the full scale model, material samples and a furnished show home. {site.hours}.</p>
            <div className="flex flex-wrap gap-3">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-gold"><MessageCircle size={19} strokeWidth={1.5} aria-hidden />Chat on WhatsApp</a>
              <a href={`tel:${site.phoneDisplay.replace(/[^+\d]/g, "")}`} className="btn btn-line"><Phone size={18} strokeWidth={1.5} aria-hidden />{site.phoneDisplay}</a>
            </div>
          </div>
        </div>
        <div className="px-[clamp(1.25rem,5vw,5rem)] py-[clamp(3rem,7vw,6rem)]">
          <div role="group" aria-label="How can we help?" className="grid gap-1 rounded-[3px] bg-coal p-1 sm:grid-cols-3">
            {kinds.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setErrors({}); setState("idle"); }} className={`chip flex items-center justify-center gap-2 px-2 ${kind === id ? "bg-gold text-coal" : "hover:bg-coal-3"}`}><Icon size={17} strokeWidth={1.5} aria-hidden />{label}</button>)}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {state === "sent" ? (
              <motion.div key="sent" role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-20">
                <p className="font-display text-4xl">Thank you</p>
                <p className="mt-3 max-w-[40ch] text-ivory-2">{done[kind]}</p>
                <button type="button" className="btn btn-line mt-8" onClick={() => setState("idle")}>Send another request</button>
              </motion.div>
            ) : (
              <motion.form key="form" ref={el} noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 grid gap-5">
                <Field name="interest" label="I am interested in">
                  <select id="f-interest" className="field" value={interest} onChange={(e) => setChosen(e.target.value)}>
                    <option value="">{site.development} in general</option>
                    {interest && !names.includes(interest) && <option value={interest}>{interest}</option>}
                    {names.map((n) => <option key={n}>{n}</option>)}
                  </select>
                </Field>
                <Field name="name" label="Name" error={errors.name}><input {...bind("name")} autoComplete="name" /></Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field name="email" label={kind === "callback" ? "Email (optional)" : "Email"} error={errors.email}><input {...bind("email")} type="email" autoComplete="email" /></Field>
                  <Field name="phone" label={kind === "callback" ? "Phone" : "Phone (optional)"} error={errors.phone}><input {...bind("phone")} type="tel" autoComplete="tel" /></Field>
                </div>
                {kind === "visit" && (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field name="date" label="Date" error={errors.date}><input {...bind("date")} type="date" min={minDate} /></Field>
                    <Field name="time" label="Time" error={errors.time}><select {...bind("time")}><option value="">Choose a time</option>{timeSlots.map((t) => <option key={t}>{t}</option>)}</select></Field>
                  </div>
                )}
                {kind !== "callback" && <Field name="message" label={kind === "message" ? "Message" : "Anything we should prepare? (optional)"} error={errors.message}><textarea {...bind("message")} rows={kind === "message" ? 5 : 3} /></Field>}
                <div className="absolute -left-[9999px]" aria-hidden="true"><label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label></div>
                {state === "failed" && <p role="alert" className="border border-[#f0a184]/50 p-4 text-ivory">Your request did not go through. Try again, or <a href={wa} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">message us on WhatsApp</a>.</p>}
                <button type="submit" disabled={state === "sending"} className="btn btn-gold mt-1 w-full disabled:opacity-70 sm:w-auto sm:justify-self-start">{state === "sending" ? "Sending" : current.submit}</button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
