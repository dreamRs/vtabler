const { test, expect, open, state, rerender } = require("./helpers");

const choose = async (page, table, row, label) => {
  await table.click("value", row, { button: "right" });
  await page.getByText(label, { exact: true }).click();
};

test("insert and delete rows", async ({ page }) => {
  const table = await open(page, "menu");
  await choose(page, table, 2, "Insert row above");
  let { data } = await state(page);
  expect(data.id).toEqual([1, null, 2, 3, 4, 5, 6, 7, 8]);
  await choose(page, table, 1, "Delete row");
  ({ data } = await state(page));
  expect(data.id).toEqual([null, 2, 3, 4, 5, 6, 7, 8]);
  expect(await table.shown("value")).toHaveLength(8);
});

test("custom item, updated when the table is rendered again", async ({ page }) => {
  const table = await open(page, "menu");
  await rerender(page);
  await choose(page, table, 3, "Details 1");
  expect((await state(page)).input.context_menu).toEqual({ key: "details", row: 3, field: "value", value: 8 });
});
