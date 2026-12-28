const { test, expect, open, run, rerender } = require("./helpers");

// Background color of body cells in the theme used by the table
const background = (table) =>
  table.eval((t) => {
    const color = t.theme.bodyStyle.bgColor;
    return typeof color === "function" ? color({ row: 1, col: 0, table: t }) : color;
  });

test("theme changed from R, and reset when the table is rendered again", async ({ page }) => {
  const table = await open(page, "theme");
  const dark = await background(table);
  await run(page, "default");
  const light = await background(table);
  expect(light).not.toEqual(dark);
  await rerender(page);
  // rendered without theme: the default one, not the previous one
  expect(await background(table)).toEqual(light);
});

test("the default theme replaces the one of the previous render", async ({ page }) => {
  const table = await open(page, "theme");
  const dark = await background(table);
  await rerender(page);
  expect(await background(table)).not.toEqual(dark);
});

test("a Bootstrap theme follows the color mode of the page", async ({ page }) => {
  const table = await open(page, "theme");
  await run(page, "bootstrap");
  const light = await background(table);
  const setMode = (mode) => page.evaluate((m) => document.documentElement.setAttribute("data-bs-theme", m), mode);
  await setMode("dark");
  await expect.poll(() => background(table)).not.toEqual(light);
  await setMode("light");
  await expect.poll(() => background(table)).toEqual(light);
  // other themes do not follow it
  await run(page, "default");
  const before = await background(table);
  await setMode("dark");
  await page.waitForTimeout(300);
  expect(await background(table)).toEqual(before);
});
