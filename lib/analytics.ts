import { track } from "@vercel/analytics";
import type { browserEvents } from "@/lib/funnel";

export type FunnelEvent =
  | (typeof browserEvents)[number]
  | "contact_submit"
  | "email_click"
  | "social_click";

export type FunnelProperties = Record<string, string>;

// Attribute an action to the last case study in this tab, without a visitor ID.
const lastProject = "portfolio:last-project";

export function recentProject() {
  try {
    const [slug, at] = (sessionStorage.getItem(lastProject) ?? "").split(":");
    if (slug && Date.now() - Number(at) < 30 * 60_000) return slug;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return "direct";
}

export function trackEvent(event: FunnelEvent, properties?: FunnelProperties) {
  if (event === "case_study_view" && properties?.project) {
    try {
      sessionStorage.setItem(lastProject, properties.project + ":" + Date.now());
    } catch {
      // Tracking must never block page interactions.
    }
  }
  const project = properties?.project ?? recentProject();
  // Hobby lacks custom event dashboards. Mirror only the anonymous actions
  // needed by the report. Form and delivery counts come from the server.
  if (event !== "contact_submit" && event !== "social_click" && event !== "email_click") {
    void fetch("/api/funnel", {
      method: "POST",
      body: JSON.stringify({ event, project }),
      keepalive: true,
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  }
  try {
    track(event, { ...properties, project });
  } catch {
    // Analytics may be blocked.
  }
}
