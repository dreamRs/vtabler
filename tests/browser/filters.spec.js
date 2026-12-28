const { test, expect, Table, open, state, run } = require("./helpers");

test("range filter, and missing values", async ({ page }) => {
  const table = await open(page, "filters");
  const popup = await table.openFilter("number");
  await popup.locator("input[type=number]").first().fill("4");
  await expect.poll(() => table.shown("number")).toHaveLength(3);
  await popup.locator("input[type=checkbox]").uncheck();
  await expect.poll(() => table.shown("number")).toEqual([5, 100000]);
  expect((await state(page)).input.filters).toEqual({ number: { type: "range", min: 4, max: null, na: false } });
  await popup.getByRole("button").click();
  await expect(popup).toHaveCount(0);
  expect(await table.shown("number")).toHaveLength(4);
  expect((await state(page)).input.filters).toBeNull();
});

test("list of values", async ({ page }) => {
  const table = await open(page, "filters");
  const popup = await table.openFilter("level");
  await expect(popup.locator(".vtabler-filter-list label")).toHaveText(["x (2)", "y (1)", "(Missing)"]);
  await popup.locator(".vtabler-filter-list input").first().uncheck();
  await expect.poll(() => table.shown("text")).toEqual(["Lyon", "Lille"]);
});

test("numbers in a list of values are the ones of the data", async ({ page }) => {
  const table = await open(page, "filters_number");
  const popup = await table.openFilter("number");
  await expect(popup.locator(".vtabler-filter-list label")).toHaveText(["5 (1)", "100000 (1)", "200000 (1)"]);
  await popup.locator(".vtabler-filter-list input").first().uncheck();
  await expect.poll(() => table.shown("number")).toEqual([100000, 200000]);
});

test("text filter combined with another one, cleared from R", async ({ page }) => {
  const table = await open(page, "filters");
  let popup = await table.openFilter("text");
  await popup.locator("input").fill("par");
  await expect.poll(() => table.shown("text")).toEqual(["Paris", "Parme"]);
  await page.keyboard.press("Escape");
  popup = await table.openFilter("number");
  await popup.locator("input[type=number]").nth(1).fill("10");
  await expect.poll(() => table.shown("text")).toEqual(["Paris"]);
  await run(page, "clear");
  expect(await table.shown("text")).toHaveLength(4);
  expect((await state(page)).input.filters).toBeNull();
});

test("date-times are filtered on their date in the time zone of the data", async ({ page }) => {
  const table = await open(page, "filters");
  const popup = await table.openFilter("time");
  // 2024-01-01 in UTC, and in the time zone of the browser
  await expect(popup.locator("input[type=date]").first()).toHaveValue("2024-01-02");
  await popup.locator("input[type=date]").first().fill("2024-01-05");
  await expect.poll(() => table.shown("text")).toEqual(["Lyon", "Parme", "Lille"]);
});

// true if the bottom of the popup is visible, not hidden by its container
const isVisible = (popup) =>
  popup.evaluate((node) => {
    const box = node.getBoundingClientRect();
    return node.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 5));
  });

test("the popup is not hidden by a small table, and follows it", async ({ page }) => {
  const table = await open(page, "filters_modal");
  const popup = await table.openFilter("value");
  expect(await isVisible(popup)).toBe(true);
  const before = (await popup.boundingBox()).y;
  await page.evaluate(() => window.scrollTo(0, 10));
  await expect.poll(async () => (await popup.boundingBox()).y).toBeCloseTo(before - 10, 0);
});

test("the popup can be used in a modal", async ({ page }) => {
  await open(page, "filters_modal");
  await run(page, "modal");
  await expect(page.locator(".modal")).toHaveClass(/show/);
  const table = await new Table(page, "inmodal").ready();
  // end of the opening animation
  await page.waitForTimeout(600);
  const popup = await table.openFilter("value");
  expect(await isVisible(popup)).toBe(true);
  // a modal takes the focus back from elements outside of it
  const input = popup.locator("input[type=number]").first();
  await input.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("8");
  await expect(input).toBeFocused();
  await expect.poll(() => table.shown("value")).toEqual([8, 9]);
});
