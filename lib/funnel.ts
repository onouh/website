import { getProject } from "@/content/projects";

// Browser events have a separate allowlist. Only the contact action and
// verified Resend events can contribute mail counts.
export const browserEvents = ["case_study_view", "pdf_download", "demo_open", "email_copy"] as const;
type Event = (typeof browserEvents)[number] | "contact_submit" | "contact_accepted" | "contact_delivered";

export function projectName(value: unknown) {
  return typeof value === "string" ? getProject(value)?.slug ?? "direct" : "direct";
}

export function recordEvent(event: Event, project: string, id: string = crypto.randomUUID()) {
  // No address, subject, message, personal identifiers or free-form properties.
  console.info("portfolio-funnel", JSON.stringify({ event, project, id }));
}
