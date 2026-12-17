import { expect, test } from "@playwright/test";

test("two products chosen in a listing open side by side", async ({ page }) => {
  await page.goto("/categorie/refrigerateurs");
  const add = page.locator("article").getByRole("button", { name: /à la comparaison$/ });
  await add.nth(1).click();
  await expect(page.getByText("Ajoutez un deuxième modèle")).toBeVisible();
  await add.nth(1).click(); // the first one is now "Retirer", so nth(1) is the next product
  await page.getByRole("link", { name: "Comparer les 2" }).click();
  await expect(page).toHaveURL(/\/comparer\?p=[a-z0-9-]+,[a-z0-9-]+$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByRole("button", { name: "Ajouter au panier" })).toHaveCount(2);
  const rows = page.locator("dl[aria-label] dt");
  const all = await rows.count();
  await page.getByLabel("Seulement les différences").check();
  expect(await rows.count()).toBeLessThanOrEqual(all);
});

test("a product of another kind starts a new comparison", async ({ page }) => {
  await page.goto("/categorie/refrigerateurs");
  await page.locator("article").getByRole("button", { name: /à la comparaison$/ }).first().click();
  await page.goto("/categorie/televiseurs");
  await page.locator("article").getByRole("button", { name: /à la comparaison$/ }).first().click();
  await expect(page.getByText(/n'est pas de la même famille/)).toBeVisible();
  await expect(page.locator(".compare-tray li button")).toHaveCount(1);
});

test("the homepage never shows the same product on both sides", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="home-h1"]');
  await hero.getByRole("button", { name: "Téléviseurs" }).click();
  for (let i = 0; i < 9; i++) {
    await hero.getByRole("button", { name: "Modèle suivant" }).and(page.locator(":visible")).first().click();
    const hrefs = await hero.locator('a[href^="/produit/"][aria-label]').evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    expect(new Set(hrefs).size).toBe(2);
  }
});

test("unknown or hostile addresses show the empty comparison", async ({ page }) => {
  for (const p of ["inconnu", "%3Cscript%3E,../..", ""]) {
    const res = await page.goto(`/ar/comparer?p=${p}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByText("لا يوجد ما نقارنه بعد")).toBeVisible();
  }
});
