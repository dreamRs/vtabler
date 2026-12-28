const { test, expect, open, state, run, rerender } = require("./helpers");

const selection = async (page) => {
  const value = (await state(page)).input.selection;
  return value === null || value === undefined ? null : [].concat(value);
};

test("select all, then unselect a row", async ({ page }) => {
  const table = await open(page, "selection");
  await table.check(0);
  expect(await selection(page)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  expect(await table.headerState()).toBe(true);
  await table.check(2);
  expect(await selection(page)).toEqual([1, 3, 4, 5, 6, 7, 8]);
  expect(await table.headerState()).toBe("indeterminate");
  await table.check(2);
  expect(await table.headerState()).toBe(true);
  await table.check(0);
  expect(await selection(page)).toBeNull();
});

test("selection follows rows when the table is sorted", async ({ page }) => {
  const table = await open(page, "selection");
  await table.eval((t) => void t.updateSortState({ field: "value", order: "asc" }));
  await table.check(1);
  expect(await selection(page)).toEqual([4]);
  await table.eval((t) => void t.updateSortState({ field: "value", order: "desc" }));
  await table.check(1);
  expect(await selection(page)).toEqual([4, 5]);
});

test("select all only selects filtered rows", async ({ page }) => {
  const table = await open(page, "selection");
  await run(page, "filter");
  await table.check(0);
  expect(await selection(page)).toEqual([2, 4, 6, 8]);
});

test("selection from R", async ({ page }) => {
  const table = await open(page, "selection");
  await run(page, "select");
  expect(await selection(page)).toEqual([2, 4]);
  expect(await table.headerState()).toBe("indeterminate");
  await run(page, "delete_rows");
  // rows 2 and 4 are now rows 1 and 2
  expect(await selection(page)).toEqual([1, 2]);
  await run(page, "clear");
  expect(await selection(page)).toBeNull();
  expect(await table.headerState()).toBe(false);
});

test("selection is reset with new data", async ({ page }) => {
  const table = await open(page, "selection");
  await table.check(0);
  await run(page, "update_data");
  expect(await selection(page)).toBeNull();
  expect(await table.headerState()).toBe(false);
});

test("inputs are reset when the table is rendered again", async ({ page }) => {
  const table = await open(page, "selection");
  const popup = await table.openFilter("value");
  await popup.locator("input[type=number]").first().fill("4");
  await expect.poll(async () => (await state(page)).input.filters).not.toBeNull();
  await page.keyboard.press("Escape");
  await table.check(1);
  expect(await selection(page)).toEqual([1]);
  await rerender(page);
  const { input } = await state(page);
  expect(input.selection).toBeNull();
  expect(input.filters).toBeNull();
  expect(await table.shown("id")).toHaveLength(8);
});

test("a table can depend on its own selection", async ({ page }) => {
  const table = await open(page, "selection_loop");
  const before = (await state(page)).renders;
  await table.check(2);
  await expect.poll(async () => (await state(page)).renders).toBeGreaterThan(before);
  await page.waitForTimeout(1000);
  const { renders } = await state(page);
  await page.waitForTimeout(1500);
  expect((await state(page)).renders, "rendered in a loop").toBe(renders);
});

test("radio buttons", async ({ page }) => {
  const table = await open(page, "selection_radio");
  await table.check(2);
  expect(await selection(page)).toEqual([2]);
  await run(page, "select");
  expect(await selection(page)).toEqual([3]);
});

// these operations took minutes when their cost was not proportional to the number of rows
test("100,000 rows", async ({ page }) => {
  const table = await open(page, "selection_large");
  await run(page, "select");
  expect((await state(page)).input.selection).toEqual({ n: 50000, head: [1, 3, 5] });
  await run(page, "delete_rows");
  expect((await state(page)).input.selection).toEqual({ n: 45000, head: [1, 3, 5] });
  await table.check(0);
  expect((await state(page)).input.selection.n).toBe(90000);
});
