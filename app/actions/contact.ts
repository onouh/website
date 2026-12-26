"use server";

import { mkdir, appendFile } from "node:fs/promises";
import { join } from "node:path";
import { contactSubject, mailtoHref, validateContact } from "@/lib/contact";
import { projectName, recordEvent } from "@/lib/funnel";
import { profile } from "@/content/profile";

export type ContactState = {
  ok: boolean;
  error?: string;
  mailto?: string;
  sentVia?: "resend" | "stored" | "skip";
};

const MIN_FILL_MS = 3000;

export async function submitContact(formData: FormData): Promise<ContactState> {
  if (String(formData.get("website") ?? "").trim()) {
    return { ok: true, sentVia: "skip" };
  }
  // Compare an elapsed interval, never timestamps from different machines.
  const elapsed = Number(formData.get("elapsed"));
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return { ok: false, error: "Please wait a few seconds and send again." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  const errors = validateContact(name, email, message);
  const error = errors.name ?? errors.email ?? errors.message;
  if (error) return { ok: false, error };

  const project = projectName(formData.get("project"));
  recordEvent("contact_submit", project);
  const mailto = mailtoHref(name, email, message);
  const subject = contactSubject(name);
  const text = `${message}\n\n— ${name} <${email}>`;

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(apiKey);
      // The default Resend sender only accepts its own account inbox.
      // A verified sender can deliver to both addresses directly.
      const recipients = process.env.CONTACT_TO_EMAIL
        ?.split(",")
        .map(address => address.trim())
        .filter(Boolean);
      const to = recipients?.length
        ? [...new Set(recipients)]
        : process.env.CONTACT_FROM_EMAIL
          ? [profile.email, profile.secondaryEmail]
          : [profile.secondaryEmail];
      const from =
        process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>";
      const { data, error } = await resend.emails.send({
        tags: [
          { name: "source", value: "portfolio_contact" },
          { name: "project", value: project },
        ],
        from,
        to,
        replyTo: email,
        subject,
        text,
      });
      if (error || !data?.id) {
        return {
          ok: false,
          error: "Could not send just now. Use the email fallback.",
          mailto,
        };
      }
      recordEvent("contact_accepted", project, data.id);
      return { ok: true, sentVia: "resend" };
    } catch {
      return {
        ok: false,
        error: "Could not send just now. Use the email fallback.",
        mailto,
      };
    }
  }

  // No Resend key. A local file store is a real delivery only where the
  // filesystem is actually writable (local dev). On serverless the cwd is
  // read-only, so the write throws — and instead of pretending success we
  // surface the mailto path as the truthful outcome.
  try {
    const dir = join(process.cwd(), ".data");
    await mkdir(dir, { recursive: true });
    await appendFile(
      join(dir, "contact.jsonl"),
      `${JSON.stringify({ name, email, message, at: new Date().toISOString() })}\n`,
    );
    return { ok: true, sentVia: "stored", mailto };
  } catch {
    return {
      ok: false,
      error:
        "Direct email isn't enabled on this instance. Email me with the link below.",
      mailto,
    };
  }
}
