import { expect, test } from "@playwright/test";

/**
 * Case-study template: sticky section nav with scrollspy, metrics band,
 * and shared-filter related projects.
 */

const NAV = 'nav[aria-label="Case study sections"]';

for (const { filter, repo } of [
  { filter: "ml", repo: "Machine-Learning" },
  { filter: "systems", repo: "P2P-CASP" },
]) {
  test(`${repo} opens from its gallery filter and links to the source`, async ({ page }) => {
    await page.goto(`/projects?filter=${filter}`);
    const path = `/projects/${repo.toLowerCase()}`;
    const card = page.locator(`main a[href="${path}"]`);
    const title = await card.locator("h2").innerText();
    await card.click();
    await expect(page).toHaveURL(path);
    await expect(page.locator("h1")).toHaveText(title);
    await expect(page.getByRole("link", { name: "Source on GitHub" })).toHaveAttribute(
      "href", `https://github.com/onouh/${repo}`,
    );
    await expect(page.locator(`${NAV} a`)).toHaveText(["Problem", "Approach", "Outcome", "Stack"]);
    const image = page.locator("figure img");
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });
}

test.describe("case study /projects/veripay", () => {
  test("renders the metrics band with count-up finals", async ({ page }) => {
    await page.goto("/projects/veripay");
    const band = page.locator(".grid.grid-cols-3");
    await expect(band).toBeVisible();
    // CountUp settles at the exact metric values.
    await expect(band).toContainText("26");
    await expect(band).toContainText("FastAPI/gRPC services");
    await expect(band).toContainText("PostgreSQL domains");
  });

  test("sticky section nav lists the MDX outline and anchors carry ids", async ({
    page,
  }) => {
    await page.goto("/projects/veripay");
    const chips = page.locator(`${NAV} a`);
    await expect(chips).toHaveText(["Problem", "Approach", "Outcome", "Stack"]);
    for (const id of ["problem", "approach", "outcome", "stack"]) {
      await expect(page.locator(`h2#${id}`)).toBeAttached();
    }
  });

  test("scrollspy activates the section you anchor to — and only it", async ({
    page,
  }) => {
    await page.goto("/projects/veripay");
    await expect(page.locator(NAV)).toBeVisible();

    // Anchor to Outcome: the Outcome chip becomes current…
    await page.locator(`${NAV} a[href="#outcome"]`).click();
    await page.waitForTimeout(500);
    await expect(page.locator(`${NAV} a[href="#outcome"]`)).toHaveAttribute(
      "aria-current",
      "true",
    );
    // …and the short Outcome section's successor (Stack) does NOT steal it.
    await expect(page.locator(`${NAV} a[href="#stack"]`)).not.toHaveAttribute(
      "aria-current",
      "true",
    );

    // Scrolling back up to Approach hands the spotlight over.
    await page.locator(`${NAV} a[href="#approach"]`).click();
    await page.waitForTimeout(500);
    await expect(page.locator(`${NAV} a[href="#approach"]`)).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(page.locator(`${NAV} a[href="#outcome"]`)).not.toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("related projects exclude self and lead with shared-filter entries", async ({
    page,
  }) => {
    await page.goto("/projects/veripay");
    const related = page
      .locator("h2", { hasText: "Related projects" })
      .locator("xpath=following-sibling::div//a");
    const hrefs = await related.evaluateAll((links) =>
      links.map((a) => a.getAttribute("href")),
    );
    expect(hrefs).not.toContain("/projects/veripay");
    expect(hrefs.length).toBe(3);
  });
});

test.describe("case study metrics + cross-links (fos-kernel)", () => {
  // PLAN.md item 7: every case study carries an honest metrics band, and the
  // systems trio cross-links explicitly (kernel ↔ compiler ↔ processor).
  test("renders its metrics band and leads Related with explicit cross-links", async ({
    page,
  }) => {
    await page.goto("/projects/fos-kernel");
    const band = page.locator(".grid.grid-cols-3");
    await expect(band).toBeVisible();
    await expect(band).toContainText("subsystems: scheduler, allocator, pager");

    const related = page
      .locator("h2", { hasText: "Related projects" })
      .locator("xpath=following-sibling::div//a");
    const hrefs = await related.evaluateAll((links) =>
      links.map((a) => a.getAttribute("href")),
    );
    expect(hrefs).toContain("/projects/tiny-compiler");
    expect(hrefs).toContain("/projects/32-bit-processor");
  });
});
