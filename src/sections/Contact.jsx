import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  TbBrandGithub,
  TbBrandLinkedin,
  TbCheck,
  TbDownload,
  TbLoader2,
  TbMail,
  TbSend,
} from "react-icons/tb";
import SectionHeading from "../components/ui/SectionHeading";
import Reveal from "../components/ui/Reveal";
import { useToast } from "../components/ui/Toast";
import { useCopyEmail } from "../hooks/useCopyEmail";
import CopyStatusIcon from "../components/ui/CopyStatusIcon";
import { EMAILJS } from "../config/emailjs";
import { profile } from "../data/portfolio";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COOLDOWN_MS = 60_000;
const initial = { name: "", email: "", subject: "Job opportunity", message: "", company: "" };

function validate(v) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Please enter your name.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "Please enter a valid email.";
  if (v.message.trim().length < 10) e.message = "A few more words, please (10+ characters).";
  return e;
}

const inputCls =
  "w-full rounded-lg border-[2.5px] bg-field px-4 py-3 text-sm text-ink placeholder:text-muted transition-shadow focus:shadow-brutal-sm focus:outline-none";

const CHIP_FILLS = ["bg-lime", "bg-pink", "bg-yellow", "bg-mint"];
const chipCls = "rounded-md border-2 border-ink p-3 text-xl text-ink";
const contactCard = "card press flex w-full items-center gap-4 p-5 text-left";

const BURST = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 ? 58 : 80;
  const a = (Math.PI / 16) * i;
  return `${(90 + r * Math.cos(a)).toFixed(1)},${(90 + r * Math.sin(a)).toFixed(1)}`;
}).join(" ");

export default function Contact() {
  const toast = useToast();
  const { copied, copy: copyMail } = useCopyEmail();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (values.company) return; // honeypot: bots fill hidden fields
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const last = Number(localStorage.getItem("contact:last") || 0);
    if (Date.now() - last < COOLDOWN_MS) {
      toast("Message already sent. Please wait a minute before sending another.");
      return;
    }

    setStatus("sending");
    try {
      // Loaded on demand so EmailJS isn't in the initial bundle
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.send(
        EMAILJS.serviceId,
        EMAILJS.templateId,
        {
          // keys match the existing EmailJS template
          form_name: values.name.trim(),
          form_email: values.email.trim(),
          to_name: profile.name,
          message: `[${values.subject}]\n\n${values.message.trim()}`,
          reply_to: values.email.trim(),
          subject: values.subject,
        },
        { publicKey: EMAILJS.publicKey }
      );
      localStorage.setItem("contact:last", String(Date.now()));
      setStatus("sent");
      setValues(initial);
    } catch (err) {
      console.error("EmailJS error:", err);
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="py-24 sm:py-32">
      <div className="container-x">
        <div className="grid-bg-on-violet relative overflow-hidden rounded-2xl border-[2.5px] border-ink bg-violet p-5 shadow-brutal-lg sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-14 -right-14 hidden md:block">
            <svg viewBox="0 0 180 180" className="h-48 w-48 animate-wiggle">
              <polygon points={BURST} className="fill-pink stroke-ink" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="relative">
            <SectionHeading
              dark
              index="06"
              eyebrow="Contact"
              title={
                <>
                  Let&apos;s build something <span className="text-gradient highlight-lime">memorable.</span>
                </>
              }
              description="Hiring for a frontend role, or need a fast, animated, CMS-powered website? My inbox is open. I usually reply within 24 hours."
            />

            <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
              <Reveal className="space-y-4">
                <button
                  type="button"
                  onClick={copyMail}
                  aria-label={copied ? `Email ${profile.email}, copied` : `Copy email ${profile.email}`}
                  className={`group ${contactCard}`}
                >
                  <span className={`${chipCls} ${CHIP_FILLS[0]}`}>
                    <TbMail />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-xs uppercase tracking-wider text-muted">
                      Email
                      {copied && <span className="ml-2 font-bold text-success">· Copied</span>}
                    </span>
                    <span className="mt-0.5 block break-all font-medium text-ink">{profile.email}</span>
                  </span>
                  <CopyStatusIcon copied={copied} className="text-ink" />
                </button>
                <a
                  href={profile.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={contactCard}
                >
                  <span className={`${chipCls} ${CHIP_FILLS[1]}`}>
                    <TbBrandLinkedin />
                  </span>
                  <span>
                    <span className="block font-mono text-xs uppercase tracking-wider text-muted">LinkedIn</span>
                    <span className="mt-0.5 block font-medium text-ink">Connect with me</span>
                  </span>
                </a>
                <a
                  href={profile.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={contactCard}
                >
                  <span className={`${chipCls} ${CHIP_FILLS[2]}`}>
                    <TbBrandGithub />
                  </span>
                  <span>
                    <span className="block font-mono text-xs uppercase tracking-wider text-muted">GitHub</span>
                    <span className="mt-0.5 block font-medium text-ink">@PatilPratik16</span>
                  </span>
                </a>
                <a
                  href={profile.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={contactCard}
                >
                  <span className={`${chipCls} ${CHIP_FILLS[3]}`}>
                    <TbDownload />
                  </span>
                  <span>
                    <span className="block font-mono text-xs uppercase tracking-wider text-muted">Resume</span>
                    <span className="mt-0.5 block font-medium text-ink">Download PDF</span>
                  </span>
                </a>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="card relative overflow-hidden bg-paper-2 p-6 sm:p-8">
                  <AnimatePresence mode="wait">
                    {status === "sent" ? (
                      <motion.div
                        key="sent"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex min-h-[420px] flex-col items-center justify-center text-center"
                        role="status"
                      >
                        <span className="grid h-16 w-16 place-items-center rounded-full border-[2.5px] border-ink bg-lime text-3xl text-ink">
                          <TbCheck />
                        </span>
                        <h3 className="mt-6 font-display text-2xl font-extrabold uppercase tracking-tight text-ink">Message sent!</h3>
                        <p className="mt-2 max-w-sm text-ink-soft">Thanks for reaching out. I&apos;ll get back to you soon.</p>
                        <button
                          onClick={() => setStatus("idle")}
                          className="press mt-8 rounded-lg border-[2.5px] border-ink bg-paper-2 px-5 py-2 font-mono text-sm font-bold uppercase text-ink shadow-brutal"
                        >
                          Send another
                        </button>
                      </motion.div>
                    ) : (
                      <motion.form key="form" onSubmit={onSubmit} noValidate className="space-y-5" exit={{ opacity: 0 }}>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Name" error={errors.name} id="c-name">
                            <input
                              id="c-name"
                              autoComplete="name"
                              value={values.name}
                              onChange={set("name")}
                              placeholder="Jane Doe"
                              aria-invalid={!!errors.name}
                              className={`${inputCls} ${errors.name ? "border-red-600" : "border-ink"}`}
                            />
                          </Field>
                          <Field label="Email" error={errors.email} id="c-email">
                            <input
                              id="c-email"
                              type="email"
                              autoComplete="email"
                              value={values.email}
                              onChange={set("email")}
                              placeholder="jane@company.com"
                              aria-invalid={!!errors.email}
                              className={`${inputCls} ${errors.email ? "border-red-600" : "border-ink"}`}
                            />
                          </Field>
                        </div>
                        <Field label="What's this about?" id="c-subject">
                          <div className="flex flex-wrap gap-2" role="radiogroup" id="c-subject">
                            {["Job opportunity", "Freelance project", "Collaboration", "Just saying hi"].map((s) => (
                              <button
                                type="button"
                                key={s}
                                role="radio"
                                aria-checked={values.subject === s}
                                onClick={() => setValues((v) => ({ ...v, subject: s }))}
                                className={`rounded-full border-2 border-ink px-3.5 py-1.5 text-xs font-medium text-ink ${
                                  values.subject === s ? "bg-lime font-bold shadow-brutal-sm" : "bg-paper-2 hover:bg-yellow"
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </Field>
                        <Field label="Message" error={errors.message} id="c-message">
                          <textarea
                            id="c-message"
                            rows={5}
                            value={values.message}
                            onChange={set("message")}
                            placeholder="Tell me about the role or project…"
                            aria-invalid={!!errors.message}
                            className={`${inputCls} resize-none ${errors.message ? "border-red-600" : "border-ink"}`}
                          />
                        </Field>
                        {/* Honeypot: hidden from humans */}
                        <input
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={values.company}
                          onChange={set("company")}
                          className="hidden"
                          aria-hidden="true"
                        />
                        {status === "error" && (
                          <p className="rounded-lg border-2 border-red-700 bg-red-100 px-4 py-3 text-sm text-red-800" role="alert">
                            Something went wrong sending your message. Please email me directly at{" "}
                            <a className="underline" href={`mailto:${profile.email}`}>
                              {profile.email}
                            </a>
                            .
                          </p>
                        )}
                        <button
                          type="submit"
                          disabled={status === "sending"}
                          className="group press inline-flex w-full items-center justify-center gap-2 rounded-lg border-[2.5px] border-ink bg-lime px-6 py-3.5 font-mono text-sm font-bold uppercase tracking-wide text-ink shadow-brutal disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {status === "sending" ? (
                            <>
                              <TbLoader2 className="animate-spin" /> Sending…
                            </>
                          ) : (
                            <>
                              Send message
                              <TbSend className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-0.5" />
                            </>
                          )}
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({ label, error, id, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-mono text-xs font-bold uppercase text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p className="mt-1.5 text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
