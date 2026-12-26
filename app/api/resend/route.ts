import { Resend } from "resend";
import { contactSubject } from "@/lib/contact";
import { projectName, recordEvent } from "@/lib/funnel";

export async function POST(request: Request) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret || !process.env.RESEND_API_KEY) {
    return new Response(null, { status: 503 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  let event;
  try {
    event = resend.webhooks.verify({
      payload: await request.text(),
      headers: {
        id: request.headers.get("svix-id") ?? "",
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret,
    });
  } catch {
    return new Response(null, { status: 400 });
  }

  // The subscription is account-wide. Acknowledge unrelated mail silently.
  if (event.type === "email.delivered" &&
      event.data.tags?.source === "portfolio_contact" &&
      event.data.subject.startsWith(contactSubject(""))) {
    // Using the same ID as acceptance also deduplicates webhook retries.
    recordEvent("contact_delivered", projectName(event.data.tags.project), event.data.email_id);
  }
  return new Response(null, { status: 204 });
}
