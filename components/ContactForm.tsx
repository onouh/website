"use client";

import { useActionState, useState } from "react";
import { submitContact, type ContactState } from "@/app/actions/contact";
import { mailtoHref, validateContact } from "@/lib/contact";
import { recentProject, trackEvent } from "@/lib/analytics";

type FieldErrors = ReturnType<typeof validateContact>;

const FIELD_BASE =
  "w-full scroll-mt-24 rounded-[var(--radius)] border bg-[var(--bg-3)] px-3 py-2 text-[var(--text)] transition-[border-color] duration-150 focus-visible:outline-2 focus-visible:outline-[var(--amber)]";
const FIELD_OK = "border-[var(--text-dim)]";
const FIELD_BAD = "border-[var(--error)]";

export function ContactForm() {
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [mountedAt] = useState(() => performance.now());
  const [showResult, setShowResult] = useState(false);
  const [result, action, pending] = useActionState(
    async (_prev: ContactState | null, data: FormData): Promise<ContactState> => {
      data.set("project", recentProject());
      data.set("elapsed", String(performance.now() - mountedAt));
      try {
        return await submitContact(data);
      } catch {
        // A dropped connection may leave delivery uncertain. Preserve the draft.
        return {
          ok: false,
          error: "Couldn’t confirm delivery. Try again or email me directly.",
          mailto: mailtoHref(values.name, values.email, values.message),
        };
      }
    },
    null,
  );
  const state = showResult && !pending ? result : null;
  const [touched, setTouched] = useState<Record<"name" | "email" | "message", boolean>>({
    name: false,
    email: false,
    message: false,
  });
  const [attempted, setAttempted] = useState(false);

  const errors = validateContact(values.name, values.email, values.message);
  const show = (field: keyof FieldErrors) =>
    (touched[field] || attempted) && errors[field] ? errors[field] : undefined;
  const hasClientErrors = Object.keys(errors).length > 0;

  const set = (field: keyof typeof values) => (value: string) => {
    setShowResult(false);
    setValues((v) => ({ ...v, [field]: value }));
  };
  const blur = (field: keyof typeof values) => () =>
    setTouched((t) => ({ ...t, [field]: true }));

  const fieldCls = (field: keyof FieldErrors) =>
    `${FIELD_BASE} ${show(field) ? FIELD_BAD : FIELD_OK}`;

  return (
    <form
      action={action}
      className="contact-form flex max-w-xl flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        setAttempted(true);
        // Let the server action run — it re-validates — but if the client
        // already knows the form is invalid, block the round-trip. The
        // funnel event fires only for submits that actually go through:
        // blocked attempts are validation noise, not conversion intent.
        if (hasClientErrors) {
          event.preventDefault();
          const field = Object.keys(errors)[0];
          event.currentTarget.querySelector<HTMLElement>(`[name="${field}"]`)?.focus();
          return;
        }
        setShowResult(true);
        trackEvent("contact_submit");
      }}
    >
      {/* Honeypot: off-screen, out of the a11y tree and not focusable. Bots
          that fill every named field trip here; humans never see it. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] top-0 h-px w-px overflow-hidden"
      >
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-[var(--text-mid)]">
        <label htmlFor="contact-name">Name</label>
        <input
          type="text"
          id="contact-name"
          name="name"
          autoComplete="name"
          required
          readOnly={pending}
          value={values.name}
          onChange={(e) => set("name")(e.target.value)}
          onBlur={blur("name")}
          aria-invalid={show("name") ? true : undefined}
          aria-describedby={show("name") ? "contact-name-error" : undefined}
          className={fieldCls("name")}
        />
        {show("name") ? (
          <span id="contact-name-error" className="text-xs text-[var(--error)]">
            {errors.name}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-[var(--text-mid)]">
        <label htmlFor="contact-email">Email</label>
        <input
          type="email"
          id="contact-email"
          name="email"
          autoComplete="email"
          required
          readOnly={pending}
          value={values.email}
          onChange={(e) => set("email")(e.target.value)}
          onBlur={blur("email")}
          aria-invalid={show("email") ? true : undefined}
          aria-describedby={show("email") ? "contact-email-error" : undefined}
          className={fieldCls("email")}
        />
        {show("email") ? (
          <span id="contact-email-error" className="text-xs text-[var(--error)]">
            {errors.email}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5 text-sm text-[var(--text-mid)]">
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          required
          readOnly={pending}
          value={values.message}
          onChange={(e) => set("message")(e.target.value)}
          onBlur={blur("message")}
          aria-invalid={show("message") ? true : undefined}
          aria-describedby={show("message") ? "contact-message-error" : undefined}
          className={fieldCls("message")}
        />
        {show("message") ? (
          <span id="contact-message-error" className="text-xs text-[var(--error)]">
            {errors.message}
          </span>
        ) : null}
      </div>

      <button
        type="submit"
        className="btn btn-primary w-fit disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
      >
        {pending ? (
          <>
            <span
              aria-hidden
              className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
            Sending…
          </>
        ) : (
          "Send message"
        )}
      </button>

      {/* One polite live region carries both outcomes; role="status" keeps
          SRs announcing without stealing focus. role="alert" would be
          needlessly interruptive for a form the user just drove. */}
      <div aria-live="polite" role="status">
        {state?.ok ? (
          <p className="flex flex-col gap-1 text-sm text-[var(--amber)]">
            <span>
              {state.sentVia === "resend"
                ? "Message sent. I'll get back to you."
                : state.sentVia === "stored"
                  ? "Saved. If you prefer, you can also email me directly."
                  : "Message received."}
            </span>
            {state.mailto ? (
              <a className="w-fit underline" href={state.mailto}>
                Open mail app
              </a>
            ) : null}
          </p>
        ) : null}
        {state && !state.ok ? (
          <p className="flex flex-col gap-1 text-sm text-[var(--error)]">
            <span>{state.error}</span>
            {state.mailto ? (
              <a className="w-fit underline" href={state.mailto}>
                Email instead
              </a>
            ) : null}
          </p>
        ) : null}
      </div>
    </form>
  );
}
