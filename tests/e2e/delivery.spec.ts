import { expect, test } from "@playwright/test";
import { Webhook } from "standardwebhooks";
import { POST as receive } from "../../app/api/resend/route";
import { POST as browser } from "../../app/api/funnel/route";
import { contactSubject } from "../../lib/contact";
import { randomBytes } from "node:crypto";

// Exercise the route functions in this worker, with no network access.
test("only verified portfolio delivery events count, without contact details", async () => {
  const secret = "whsec_" + randomBytes(32).toString("base64");
  const key = process.env.RESEND_API_KEY;
  const oldSecret = process.env.RESEND_WEBHOOK_SECRET;
  const original = console.info;
  const logs: string[] = [];
  try {
    process.env.RESEND_API_KEY = "test-only";
    process.env.RESEND_WEBHOOK_SECRET = secret;
    console.info = (...args) => logs.push(args.join(" "));
    const deliver = (source: string, type = "email.delivered") => {
      const now = new Date();
      const body = JSON.stringify({
        type,
        data: {
          subject: contactSubject("Private"),
          email_id: "test-mail",
          tags: { source, project: "oracle" },
        },
      });
      return receive(new Request("https://example.com/api/resend", {
        method: "POST", body,
        headers: {
          "svix-id": "msg_test",
          "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
          "svix-signature": new Webhook(secret).sign("msg_test", now, body),
        },
      }));
    };
    expect((await deliver("other")).status).toBe(204);
    expect((await deliver("portfolio_contact", "email.sent")).status).toBe(204);
    expect(logs).toHaveLength(0);
    expect((await deliver("portfolio_contact")).status).toBe(204);
    expect(logs).toEqual(['portfolio-funnel {"event":"contact_delivered","project":"oracle","id":"test-mail"}']);
    const attempt = await browser(new Request("https://example.com/api/funnel", {
      method: "POST", headers: { "sec-fetch-site": "same-origin" },
      body: JSON.stringify({ event: "contact_delivered" }),
    }));
    expect(attempt.status).toBe(400);
    expect(logs).toHaveLength(1);
  } finally {
    console.info = original;
    if (key === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = key;
    if (oldSecret === undefined) delete process.env.RESEND_WEBHOOK_SECRET;
    else process.env.RESEND_WEBHOOK_SECRET = oldSecret;
  }
});
