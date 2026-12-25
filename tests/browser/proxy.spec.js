const { test, expect, open, state, run } = require("./helpers");

test("sort, click and rows sent to R are rows of the data", async ({ page }) => {
  const table = await open(page, "proxy");
  await run(page, "sort");
  expect(await table.shown("value")).toEqual([9, 8, 7, 5, 4, 3, 2, 1]);
  await table.click("value", 1);
  const { input } = await state(page);
  expect(input.sort).toEqual({ field: ["value"], order: ["desc"] });
  expect(input.click).toEqual({ row: 5, field: "value", value: 9 });
});

test("update a cell of a filtered table", async ({ page }) => {
  const table = await open(page, "proxy");
  await run(page, "filter");
  expect(await table.shown("id")).toEqual([2, 4, 6, 8]);
  await run(page, "update_cells");
  expect(await table.shown("value")).toEqual([333, 1, 2, 4]);
});

test("update data", async ({ page }) => {
  const table = await open(page, "proxy");
  await run(page, "update_data");
  expect(await table.shown("id")).toEqual([1, 2, 3]);
});

test("add and delete rows", async ({ page }) => {
  const table = await open(page, "proxy");
  await run(page, "add_rows");
  expect(await table.shown("id")).toEqual([1, 99, 2, 3, 4, 5, 6, 7, 8]);
  await run(page, "delete_rows");
  expect(await table.shown("id")).toEqual([99, 3, 4, 5, 6, 7, 8]);
  // rows are numbered again
  await table.click("id", 2);
  expect((await state(page)).input.click).toEqual({ row: 2, field: "id", value: 3 });
});
