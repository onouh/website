import { expect, test } from "@playwright/test";
import { projects } from "../../content/projects";
import { profile } from "../../content/profile";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("the hero links directly to the documented Oracle pipeline", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "Oracle", exact: true });
  await expect(link).toBeInViewport();
  await link.click();
  await expect(page).toHaveURL(/\/projects\/oracle$/);
  await expect(page.getByRole("heading", { name: "What I built" })).toBeVisible();
  await expect(page.getByText("parameter allocation target")).toBeVisible();
  await expect(page.locator("#outcome + p")).toContainText("76 bytes");
});

test("the featured visuals load in the gallery and in each case study", async ({ page }) => {
  await page.goto("/projects");
  for (const project of projects.filter(p => p.featured)) {
    const image = page.locator(`a[href="/projects/${project.slug}"] .project-card-media img`);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await page.setViewportSize({ width: 320, height: 730 });
  for (const project of projects.filter(p => p.featured)) {
    await page.goto("/projects/" + project.slug);
    const figure = page.locator("main figure");
    await expect(figure.locator("figcaption")).toHaveText(project.thumbnail!.caption);
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(() => figure.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  await page.goto("/projects/omnitaps");
  const demo = page.getByRole("link", { name: "Try the Koffee Kulture menu" });
  await expect(demo).toHaveAttribute("href", "https://omnitaps.vercel.app/demo/koffee-kulture#menu");
  await expect(demo).toHaveAttribute("target", "_blank");
});

test("either address can be copied, with manual selection if clipboard access fails", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          if (sessionStorage.getItem("deny")) throw new Error("denied");
          sessionStorage.setItem("copied", value);
        },
      },
    });
  });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/contact");
  for (const address of [profile.email, profile.secondaryEmail]) {
    const copy = page.getByRole("button", { name: "Copy " + address });
    await copy.click();
    await expect(copy).toHaveText("Copied");
    expect(await page.evaluate(() => sessionStorage.getItem("copied"))).toBe(address);
  }
  await page.evaluate(() => sessionStorage.setItem("deny", "yes"));
  await page.getByRole("button", { name: "Copy " + profile.email }).click();
  const selected = page.getByLabel("Address to copy");
  await expect(selected).toBeFocused();
  await expect(selected).toHaveValue(profile.email);
  expect(await selected.evaluate((el: HTMLInputElement) => el.selectionEnd)).toBe(profile.email.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("project visits and PDF clicks send only the event and recent project", async ({ page }) => {
  const events: unknown[] = [];
  await page.route("**/api/funnel", route => {
    events.push(route.request().postDataJSON());
    return route.fulfill({ status: 204 });
  });
  await page.goto("/projects/veripay");
  await expect.poll(() => events.length).toBe(1);
  await page.goto("/resume");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PDF" }).click();
  await download;
  await expect.poll(() => events).toEqual([
    { event: "case_study_view", project: "veripay" },
    { event: "pdf_download", project: "veripay" },
  ]);
});
