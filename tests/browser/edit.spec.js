const { test, expect, open, state, run, rerender, type, press } = require("./helpers");

const enter = (page) => press(page, "Enter");

// Validating without changing anything must keep the value, for each type of editor
for (const name of ["edit", "keyboard"]) {
  for (const field of ["text", "number", "level", "flag", "day", "note"]) {
    for (const row of [1, 2, 3]) {
      test(`${name}: open and validate ${field}, row ${row}`, async ({ page }) => {
        const table = await open(page, name);
        const before = (await state(page)).data;
        await table.dblclick(field, row);
        expect(await table.isEditing()).toBe(true);
        await enter(page);
        expect(await table.isEditing()).toBe(false);
        expect((await state(page)).data).toEqual(before);
      });
    }
  }
}

// Same when editing is started with a key that gives no valid value
for (const [field, key] of [["level", "q"], ["flag", "q"], ["day", "a"]]) {
  for (const row of [1, 2, 3]) {
    test(`keyboard: type "${key}" and validate ${field}, row ${row}`, async ({ page }) => {
      const table = await open(page, "keyboard");
      const before = (await state(page)).data;
      await table.click(field, row);
      await press(page, key);
      expect(await table.isEditing()).toBe(true);
      await enter(page);
      expect((await state(page)).data).toEqual(before);
    });
  }
}

test("an incomplete date is rejected", async ({ page }) => {
  const table = await open(page, "edit");
  await table.dblclick("day", 3);
  await type(page, "05");
  await enter(page);
  const { data, edits } = await state(page);
  expect(data.day[2]).toBeNull();
  expect(edits).toBe(0);
});

test("edit each type", async ({ page }) => {
  const table = await open(page, "edit");
  const edit = async (field, keys) => {
    await table.dblclick(field, 2);
    if (field !== "day" && field !== "level" && field !== "flag") await press(page, "Control+a");
    await type(page, keys);
    await enter(page);
  };
  await edit("text", "new");
  await edit("number", "7,5");
  await edit("level", "z");
  await edit("flag", "T");
  await edit("day", "07152025");
  const { data, input } = await state(page);
  expect(data.text[1]).toBe("new");
  expect(data.number[1]).toBe(7.5);
  expect(data.level[1]).toBe("z");
  expect(data.flag[1]).toBe(true);
  expect(data.day[1]).toBe("2025-07-15");
  expect(input.edit).toEqual({ row: [2], field: ["day"], value: ["2025-07-15"], old: ["2024-05-06"] });
});

for (const [keys, reason] of [["abc", "not a number"], ["-1", "refused by validate"]]) {
  test(`invalid number: ${reason}`, async ({ page }) => {
    const table = await open(page, "edit");
    await table.dblclick("number", 1);
    await press(page, "Control+a");
    await type(page, keys);
    await enter(page);
    const { data, edits } = await state(page);
    expect(data.number[0]).toBe(1.5);
    expect(edits).toBe(0);
    expect((await table.shown("number"))[0]).toBe(1.5);
  });
}

test("a column without editor is not editable", async ({ page }) => {
  const table = await open(page, "edit");
  await table.dblclick("fixed", 1);
  expect(await table.isEditing()).toBe(false);
});

test("edit a grouped table", async ({ page }) => {
  const table = await open(page, "edit_group");
  // rows: group "a", 1, 3, 5, 7, group "b", ...
  await table.dblclick("value", 3);
  await press(page, "Control+a");
  await type(page, "77");
  await enter(page);
  expect((await state(page)).data.value).toEqual([5, 3, 77, 1, 9, 2, 7, 4]);
});

test("checkbox columns: click, undo and update from R", async ({ page }) => {
  const table = await open(page, "edit_checkbox");
  await table.click("ok", 1, { where: "left" });
  expect((await state(page)).data.ok).toEqual([false, false, true]);
  await run(page, "undo");
  expect((await state(page)).data.ok).toEqual([true, false, true]);
  await run(page, "update_cells");
  const col = await table.col("ok");
  expect(await table.eval((t, c) => [1, 2, 3].map((r) => t.getCellCheckboxState(c, r)), col)).toEqual([false, true, true]);
});

test("keyboard: type then move with Enter, Tab and arrows", async ({ page }) => {
  const table = await open(page, "keyboard");
  await table.click("text", 1);
  await type(page, "one");
  await enter(page);
  expect(await table.selected()).toEqual(["text", 2]);
  await type(page, "two");
  await press(page, "Tab");
  expect(await table.selected()).toEqual(["number", 2]);
  await type(page, "5");
  await press(page, "ArrowUp");
  expect(await table.selected()).toEqual(["number", 1]);
  await type(page, "6");
  await press(page, "Shift+Tab");
  expect(await table.selected()).toEqual(["text", 1]);
  // first row: stay in the body
  await type(page, "last");
  await press(page, "Shift+Enter");
  expect(await table.selected()).toEqual(["text", 1]);
  const { data } = await state(page);
  expect(data.text.slice(0, 2)).toEqual(["last", "two"]);
  expect(data.number.slice(0, 2)).toEqual([6, 5]);
});

test("keyboard: arrows move the cursor after a double click", async ({ page }) => {
  const table = await open(page, "keyboard");
  await table.dblclick("text", 1);
  await press(page, "End");
  await press(page, "ArrowLeft");
  expect(await table.isEditing()).toBe(true);
  await type(page, "Q");
  await enter(page);
  expect((await state(page)).data.text[0]).toBe("Qa");
});

test("keyboard: new line in a text area", async ({ page }) => {
  const table = await open(page, "keyboard");
  await table.click("note", 1);
  await type(page, "line1");
  await press(page, "Shift+Enter");
  await type(page, "line2");
  await enter(page);
  expect((await state(page)).data.note[0]).toBe("line1\nline2");
});

test("keyboard: delete a range in one edit, undo it at once", async ({ page }) => {
  const table = await open(page, "keyboard");
  const before = (await state(page)).data;
  const from = await table.point("text", 1);
  const to = await table.point("number", 2);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
  await press(page, "Delete");
  let res = await state(page);
  expect(res.data.text).toEqual([null, null, null]);
  expect(res.data.number).toEqual([null, null, null]);
  expect(res.edits).toBe(1);
  await press(page, "Control+z");
  res = await state(page);
  expect(res.data).toEqual(before);
  expect(res.edits).toBe(2);
});

test("keyboard: Delete does not change a column without editor", async ({ page }) => {
  const table = await open(page, "keyboard");
  await table.click("fixed", 1);
  await press(page, "Delete");
  expect((await state(page)).edits).toBe(0);
  expect((await table.shown("fixed"))[0]).toBe("k1");
});

test("keyboard: other tables of the page are not affected", async ({ page }) => {
  await open(page, "keyboard");
  const { Table } = require("./helpers");
  const other = await new Table(page, "other").ready();
  await other.click("text", 1);
  await press(page, "x");
  expect(await other.isEditing()).toBe(false);
  await press(page, "Delete");
  expect((await other.shown("text"))[0]).toBe("a");
  expect((await state(page)).input.other_edit).toBeUndefined();
});

test("rendering again keeps the instance and does not duplicate events", async ({ page }) => {
  const table = await open(page, "keyboard");
  await table.eval((t) => void (window.firstTable = t));
  for (let i = 0; i < 3; i++) await rerender(page);
  // a new instance at each render leaks memory
  expect(await table.eval((t) => t === window.firstTable)).toBe(true);
  await table.click("text", 1);
  expect((await state(page)).clicks).toBe(1);
  await type(page, "r");
  await enter(page);
  expect(await table.selected()).toEqual(["text", 2]);
  expect((await state(page)).edits).toBe(1);
});

test("an edit made just before rendering again is sent, and not undone in the new table", async ({ page }) => {
  const table = await open(page, "edit");
  const col = await table.col("text");
  await table.eval((t, c) => {
    const widget = HTMLWidgets.find("#tab");
    const render = widget.renderValue;
    widget.renderValue = function (x) {
      widget.renderValue = render;
      t.changeCellValue(c, 1, "pending");
      return render.call(widget, x);
    };
  }, col);
  await rerender(page);
  const { data, edits } = await state(page);
  expect(edits).toBe(1);
  expect(data.text[0]).toBe("pending");
  // history is empty in the new table
  expect(await table.eval(() => HTMLWidgets.find("#tab").applyHistory("undo"))).toBe(false);
  expect((await state(page)).data.text[0]).toBe("pending");
});

test("undo and redo with the keyboard, a new edit empties redo", async ({ page }) => {
  const table = await open(page, "keyboard");
  const text = async () => (await state(page)).data.text[0];
  await table.click("text", 1);
  await type(page, "one");
  await enter(page);
  expect(await text()).toBe("one");
  await press(page, "Control+z");
  expect(await text()).toBe("a");
  await press(page, "Control+y");
  expect(await text()).toBe("one");
  await press(page, "Control+z");
  await table.click("text", 1);
  await type(page, "two");
  await enter(page);
  await press(page, "Control+y");
  expect(await text()).toBe("two");
});
