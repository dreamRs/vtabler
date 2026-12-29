const fs = require("fs");
const { test, expect, open, state, run, rerender } = require("./helpers");

test("clicks on icons are sent with the row of the data", async ({ page }) => {
  const table = await open(page, "icons");
  await run(page, "sort");
  await table.clickIcon("actions", 1, "delete");
  expect((await state(page)).input.icon_click).toEqual({ row: 4, field: "actions", name: "delete" });
  await table.clickIcon("actions", 2, "edit");
  expect((await state(page)).input.icon_click).toEqual({ row: 3, field: "actions", name: "edit" });
  // rows are numbered again
  await run(page, "delete_rows");
  await table.clickIcon("actions", 1, "edit");
  expect((await state(page)).input.icon_click).toEqual({ row: 3, field: "actions", name: "edit" });
});

test("an icon can have the name of a variable", async ({ page }) => {
  const table = await open(page, "icons");
  await table.clickIcon("actions", 2, "group");
  expect((await state(page)).input.icon_click).toEqual({ row: 2, field: "actions", name: "group" });
});

test("images by row, not clickable by default", async ({ page }) => {
  const table = await open(page, "icons");
  expect(await table.iconNames("user", 1)).toEqual(["avatar"]);
  // no image for a missing value
  expect(await table.iconNames("user", 2)).toEqual([]);
  await table.clickIcon("user", 1, "avatar");
  expect((await state(page)).input.icon_click).toBeUndefined();
  const images = await table.eval((t) =>
    [1, 3].map((row) => {
      let src = null;
      const search = (n) => {
        if (n.name === "vtabler:avatar") src = n.attribute.image;
        (n.children || []).forEach(search);
      };
      search(t.scenegraph.getCell(2, row));
      return src;
    })
  );
  expect(images[0]).toContain("red");
  expect(images[1]).toContain("green");
});

test("header icons are kept with column filters", async ({ page }) => {
  const table = await open(page, "icons");
  expect((await table.iconNames("id", 0)).sort()).toEqual(["help", "vtabler_filter"]);
  await table.clickIcon("id", 0, "help");
  expect((await state(page)).input.icon_click).toEqual({ row: null, field: "id", name: "help" });
  await table.clickIcon("id", 0, "vtabler_filter");
  await page.locator(".vtabler-filter-popup input[type=number]").first().fill("3");
  await expect.poll(() => table.shown("id")).toEqual([3, 4]);
  expect((await table.iconNames("id", 0)).sort()).toEqual(["help", "vtabler_filter_active"]);
  // the filter icon is not sent
  expect((await state(page)).input.icon_click.name).toBe("help");
});

test("text icons next to the content", async ({ page }) => {
  const table = await open(page, "icons");
  const help = (await table.icons("id", 0)).find((icon) => icon.name === "help");
  const header = await table.point("id", 0);
  // vertically centered in the header
  expect(Math.abs(help.y - header.y)).toBeLessThan(5);
});

test("tooltip", async ({ page }) => {
  const table = await open(page, "icons");
  const icon = (await table.icons("actions", 1)).find((i) => i.name === "delete");
  await page.mouse.move(icon.x - 2, icon.y);
  await page.mouse.move(icon.x, icon.y);
  await expect(page.getByText("Delete this row")).toBeVisible();
});

test("the actions column is not editable, filtered nor exported", async ({ page }) => {
  const table = await open(page, "icons");
  await table.dblclick("actions", 1);
  expect(await table.isEditing()).toBe(false);
  expect(await table.iconNames("actions", 0)).toEqual([]);
  const [file] = await Promise.all([page.waitForEvent("download"), run(page, "csv")]);
  const lines = fs.readFileSync(await file.path(), "utf8").replace("\ufeff", "").split("\r\n");
  expect(lines[0]).toBe("id,group,user,avatar");
});

test("no icon in title rows of a grouped table", async ({ page }) => {
  const table = await open(page, "icons");
  await rerender(page);
  // rows: group "a", 1, 3, group "b", 2, 4
  expect(await table.iconNames("actions", 1)).toEqual([]);
  expect(await table.iconNames("actions", 3)).toEqual(["edit", "group", "delete"]);
  await table.clickIcon("actions", 5, "delete");
  expect((await state(page)).input.icon_click).toEqual({ row: 2, field: "actions", name: "delete" });
});
