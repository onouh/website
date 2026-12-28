import { expect, test, type Request } from "@playwright/test";
import { profile } from "../../content/profile";
import { filterProjects } from "../../content/projects";

test("public contact links match the profile on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const route of ["/contact", "/about", "/resume"]) {
    await page.goto(route);
    for (const phone of profile.phones) {
      const choice = page.getByRole("radio", { name: new RegExp(`^${phone.region}`) });
      await choice.check();
      await expect(choice).toBeChecked();
      if (route === "/resume") {
        const file = phone.region === "USA" ? "/omar-nouh-resume-usa.pdf" : "/omar-nouh-resume.pdf";
        await expect(page.getByRole("link", { name: "Download PDF" })).toHaveAttribute("href", file);
        const pdf = await page.request.get(file);
        expect(pdf.status()).toBe(200);
        expect(pdf.headers()["content-type"]).toContain("application/pdf");
      }
      for (const area of ["main", "footer"]) {
        const links = page.locator(area);
        await expect(links.locator('a[href^="tel:"]:visible')).toHaveText([phone.display]);
        await expect(links.locator('a[href^="tel:"]:visible')).toHaveAttribute("href", `tel:${phone.tel}`);
        await expect(links.getByText(phone.location, { exact: true })).toBeVisible();
        for (const address of [profile.email, profile.secondaryEmail]) {
          await expect(links.locator(`a[href="mailto:${address}"]`)).toBeVisible();
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
  }
});

test("location follows navigation and reload without clearing a contact draft", async ({ page }) => {
  await page.goto("/");
  const usa = page.getByRole("radio", { name: /^USA/ });
  const eg = page.getByRole("radio", { name: /^EG/ });
  await expect(eg).toBeChecked();
  await eg.press("ArrowLeft");
  await expect(usa).toBeChecked();
  await expect(page.getByRole("main").getByText("Providence, Rhode Island", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Get in touch", exact: true }).first().click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(usa).toBeChecked();
  await page.reload();
  await expect(usa).toBeChecked();
  const message = page.getByLabel("Message");
  await message.fill("Draft to keep when switching contacts.");
  await eg.check();
  await expect(page.locator('main a[href^="tel:"]:visible')).toHaveAttribute("href", "tel:+201200063055");
  await expect(message).toHaveValue("Draft to keep when switching contacts.");
  await page.reload();
  await expect(eg).toBeChecked();
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
  });

  test("first paint hydrates cleanly and the drawer releases the page", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/");
    const open = page.getByRole("button", { name: "Open menu" });
    await open.click();
    await expect(page.locator("#mobile-nav a").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
    await expect(page.locator("#mobile-nav")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    const hero = await page.locator("h1").boundingBox();
    expect(hero!.x).toBeGreaterThanOrEqual(16);
    expect(errors).toEqual([]);
  });

  test("a desktop resize releases the mobile focus trap and scroll lock", async ({ page }) => {
    await page.goto("/resume");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
    await page.setViewportSize({ width: 1024, height: 740 });
    await expect(page.locator("#mobile-nav")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
  });

  test("the visible slide matches its tab and opens the intended case study", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".carousel-auto-toggle")).toBeHidden();
    const selected = page.getByRole("tab", { selected: true });
    // press() can dispatch a key before a server-rendered tab is enabled.
    await expect(selected).toBeEnabled();
    await selected.press("ArrowRight");
    await expect(selected).toBeFocused();
    const card = page.getByRole("tabpanel").getByRole("link");
    await expect(card).toHaveAttribute("href", "/projects/oracle");
    const box = await card.boundingBox();
    expect(Math.abs(box!.x + box!.width / 2 - 195)).toBeLessThan(2);
    await card.click();
    await expect(page).toHaveURL(/\/projects\/oracle$/);
  });

  test("filter links preserve results on Back, Forward and reload", async ({ page, browserName }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    // WebKit can report cancelled prefetches as page errors on a hard reload.
    const prefetches = new Set<Request>();
    if (browserName === "webkit") {
      page.on("request", request => {
        if (request.headers()["next-router-prefetch"]) prefetches.add(request);
      });
      page.on("requestfinished", request => prefetches.delete(request));
      page.on("requestfailed", request => prefetches.delete(request));
    }
    await page.goto("/projects?filter=os");
    const filters = page.getByRole("group", { name: "Filter projects" });
    const cards = page.locator("main a[href^='/projects/']");
    const mlTitles = filterProjects("ml").map(project => project.name);
    await expect(cards).toHaveCount(1);
    await filters.getByText("ML", { exact: true }).click();
    await expect(page).toHaveURL(/filter=ml$/);
    await expect(cards.locator("h2")).toHaveText(mlTitles);
    await page.goBack();
    await expect(filters.getByText("OS", { exact: true })).toHaveAttribute("aria-current", "true");
    await expect(cards).toHaveCount(1);
    await page.goForward();
    await expect(cards.locator("h2")).toHaveText(mlTitles);
    await expect.poll(() => prefetches.size).toBe(0);
    await page.reload();
    await expect(cards.locator("h2")).toHaveText(mlTitles);
    await expect(filters.getByText("ML", { exact: true })).toHaveAttribute("aria-current", "true");
    expect(errors).toEqual([]);
  });
});

test("project previews use project-specific text and images", async ({ page, request }) => {
  const images = [];
  for (const slug of ["veripay", "oracle"]) {
    await page.goto(`/projects/${slug}`);
    const name = await page.locator("h1").innerText();
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    for (const [attr, prefix] of [["property", "og"], ["name", "twitter"]]) {
      const meta = (field: string) => page.locator(`meta[${attr}="${prefix}:${field}"]`);
      await expect(meta("title")).toHaveAttribute("content", `${name} — Omar Nouh`);
      await expect(meta("description")).toHaveAttribute("content", description!);
    }
    const response = await request.get(`/projects/${slug}/opengraph-image`);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain("image/png");
    images.push(await response.body());
  }
  expect(images[0].equals(images[1])).toBe(false);
});

test.describe("static HTML", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } });

  test("text, navigation and contact details remain reachable", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    await expect(page.locator("h1").locator("..")).toHaveCSS("opacity", "1");
    const contact = page.locator('header a[href="/contact"]');
    await expect(contact).toBeVisible();
    await contact.press("Enter");
    await expect(page).toHaveURL(/\/contact$/);
    for (const address of [profile.email, profile.secondaryEmail]) {
      await expect(page.locator(`main a[href="mailto:${address}"]`)).toBeVisible();
    }
    await page.getByRole("radio", { name: /^USA/ }).check();
    await expect(page.locator('main a[href^="tel:"]:visible')).toHaveAttribute("href", "tel:+15035065006");
    await expect(page.locator("form")).toBeHidden();
  });
});
