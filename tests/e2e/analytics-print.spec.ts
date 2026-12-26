import { expect, test } from "@playwright/test";

/**
 * PLAN.md items 5 + 6: funnel analytics and the /resume print stylesheet.
 *
 * Analytics: capture calls at the Vercel browser API boundary. Only
 * deployments load Vercel's collection scripts. Client-blocked contact
 * attempts must not emit a submission event.
 *
 * Print: Ctrl+P on /resume must produce a clean document — screen chrome
 * (curtain, nav, footer, download button) suppressed, light ink-friendly
 * theme forced, Motion's inline opacity/transform styles neutralized.
 */

/** Read events collected by the test browser. */
async function readVaq(page: import("@playwright/test").Page): Promise<string> {
  return page.evaluate(() => {
    const w = window as unknown as { vaq?: unknown[] };
    return JSON.stringify(w.vaq ?? []);
  });
}

test.describe("funnel analytics", () => {
  test.beforeEach(async ({ context }) => {
    // Exercise the real click handlers without launching a mail app or
    // waiting for a popup that the browser may suppress.
    await context.addInitScript(() => {
      const events: unknown[] = [];
      Object.assign(window, {
        vaq: events,
        va: (...args: unknown[]) => events.push(args),
      });
      document.addEventListener("click", (event) => {
        if (event.target instanceof Element &&
            event.target.closest('a[target="_blank"], a[href^="mailto:"]')) {
          event.preventDefault();
        }
      });
    });
  });

  test("social + email + pdf clicks queue their events", async ({ page }) => {
    await page.goto("/");
    await page.locator('a[href*="linkedin"]').first().click();
    expect(await readVaq(page)).toContain("social_click");

    // Footer email (mailto:) — no navigation, pure event.
    await page.locator('footer a[href^="mailto:"]').first().click();
    expect(await readVaq(page)).toContain("email_click");

    // Resume PDF download.
    await page.goto("/resume");
    const download = page.waitForEvent("download");
    await page.getByRole("link", { name: "Download PDF" }).click();
    expect((await download).suggestedFilename()).toBe("omar-nouh-resume.pdf");
    expect(await readVaq(page)).toContain("pdf_download");
  });

  test("contact_submit fires only when the action actually runs", async ({
    page,
  }) => {
    await page.goto("/contact");

    // Invalid submit is blocked client-side: no event, no round-trip.
    await page.getByRole("button", { name: /send message/i }).click();
    expect(await readVaq(page)).not.toContain("contact_submit");

    // Valid submit reaches the server action: the event queues.
    await page.getByLabel(/name/i).fill("Analytics Probe");
    await page.getByLabel("Email", { exact: true }).fill("probe@example.com");
    await page
      .getByLabel(/message/i)
      .fill("Verifying the contact_submit funnel event fires.");
    await page.getByRole("button", { name: /send message/i }).click();
    expect(await readVaq(page)).toContain("contact_submit");
  });
});

test.describe("resume print stylesheet", () => {
  test("print media strips chrome and forces the light document theme", async ({
    page,
  }) => {
    await page.emulateMedia({ media: "print" });
    await page.goto("/resume");

    await expect(page.locator("#intro-curtain")).toBeHidden();
    await expect(page.locator(".site-nav")).toBeHidden();
    await expect(page.locator("footer")).toBeHidden();
    await expect(page.locator("a[download]:visible")).toHaveCount(0);

    // Ink-friendly: pinned black-on-white regardless of the on-screen theme.
    const body = await page.evaluate(() => {
      const cs = getComputedStyle(document.body);
      return { color: cs.color, background: cs.backgroundColor };
    });
    expect(body.color).toBe("rgb(0, 0, 0)");
    expect(body.background).toBe("rgb(255, 255, 255)");
  });

  test("screen rendering is untouched by the print rules", async ({ page }) => {
    await page.goto("/resume");
    await expect(page.locator(".site-nav")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  });
});
