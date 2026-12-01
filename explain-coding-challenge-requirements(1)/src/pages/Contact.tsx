import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { FormEvent } from "react";
import { ArrowUpRight, AtSign, Check, Copy, Mail, Send } from "lucide-react";
import { Github, Linkedin } from "../components/BrandIcons";
import PageHeader from "../components/PageHeader";
import { profile } from "../data/portfolio";

export default function ContactPage() {
  const [copied, setCopied] = useState("");
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [error, setError] = useState("");
  const [highlight, setHighlight] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  // "Let's talk" opens this page and brings the visitor straight to the message form.
  useEffect(() => {
    if (!(location.state as { focusForm?: boolean } | null)?.focusForm) return;
    const timer = window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      nameRef.current?.focus({ preventScroll: true });
      setHighlight(true);
    }, 450);
    const clear = window.setTimeout(() => setHighlight(false), 2200);
    return () => { window.clearTimeout(timer); window.clearTimeout(clear); };
  }, [location.key, location.state]);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.message.trim()) { setError("Please add your name and a message."); return; }
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) { setError("Please enter a valid email address."); return; }
    setError("");
    const body = `${form.message}\n\nFrom: ${form.name}${form.email ? ` (${form.email})` : ""}`;
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(`Portfolio enquiry from ${form.name}`)}&body=${encodeURIComponent(body)}`;
  };

  const channels = [
    { icon: Mail, label: "Email", value: profile.email, href: `mailto:${profile.email}`, copy: profile.email },
    { icon: Github, label: "GitHub", value: profile.githubLabel, href: profile.github },
    { icon: Linkedin, label: "LinkedIn", value: profile.linkedinLabel, href: profile.linkedin },
    { icon: AtSign, label: "Social", value: profile.handle, copy: profile.handle },
  ];

  return (
    <div className="content-page">
      <PageHeader index="05" label="Contact" title={<>Let&apos;s build <span className="gradient-text">something together.</span></>}>
        Have a project, role or idea in mind? Send a message and I&apos;ll get back to you.
      </PageHeader>

      <div className="contact-grid">
        <section className="channel-list reveal delay-1" aria-label="Contact channels">
          {channels.map(({ icon: Icon, label, value, href, copy: copyValue }) => (
            <div className="glass channel" key={label}>
              <span className="icon-orb"><Icon size={18} /></span>
              <div><small>{label}</small>{href ? <a href={href} target={href.startsWith("mailto") ? undefined : "_blank"} rel="noreferrer">{value}</a> : <strong>{value}</strong>}</div>
              {copyValue ? (
                <button type="button" className="icon-button" onClick={() => copy(copyValue)} aria-label={`Copy ${label}`}>{copied === copyValue ? <Check size={16} /> : <Copy size={16} />}</button>
              ) : href ? <a className="icon-button" href={href} target="_blank" rel="noreferrer" aria-label={`Open ${label}`}><ArrowUpRight size={16} /></a> : null}
            </div>
          ))}
        </section>

        <form ref={formRef} id="message" className={`glass contact-form reveal delay-2 ${highlight ? "is-highlighted" : ""}`} onSubmit={submit} noValidate>
          <h2>Send a message</h2>
          <label>Your name<input ref={nameRef} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" autoComplete="name" /></label>
          <label>Your email <span>(optional)</span><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></label>
          <label>Message<textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell me about your project or idea" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary">Send message <Send size={16} /></button>
          <p className="form-note">Opens your email app with the message ready to send.</p>
        </form>
      </div>
      <div aria-live="polite" className="sr-only">{copied ? `${copied} copied` : ""}</div>
    </div>
  );
}
