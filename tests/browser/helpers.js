// Helpers for browser tests: tables are drawn in a canvas, so cells are found
// with VTable's API, then used with a real mouse and keyboard.
const { test: base, expect } = require("@playwright/test");

// Fail if there is an error in the page
const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await use(page);
    expect(errors, "errors in the page").toEqual([]);
  }
});

class Table {
  constructor(page, id) {
    this.page = page;
    this.id = id || "tab";
  }

  async ready() {
    await this.page.waitForFunction((id) => {
      const widget = window.HTMLWidgets && HTMLWidgets.find("#" + id);
      return !!(widget && widget.getWidget && widget.getWidget());
    }, this.id);
    // two frames, so that the table is drawn
    await this.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    return this;
  }

  // Run a function in the page, with the VTable instance as first argument
  eval(fun, arg) {
    return this.page.evaluate(
      ([id, code, a]) => new Function("return (" + code + ")")()(HTMLWidgets.find("#" + id).getWidget(), a),
      [this.id, fun.toString(), arg === undefined ? null : arg]
    );
  }

  // Index of the column displaying a variable
  async col(field) {
    const col = await this.eval((t, f) => {
      for (let c = 0; c < t.colCount; c++) {
        if (t.getHeaderField(c, t.columnHeaderLevelCount - 1) === f) return c;
      }
      return -1;
    }, field);
    expect(col, "column " + field).toBeGreaterThanOrEqual(0);
    return col;
  }

  // Position of a cell in the page: rows start at 1, 0 is the header.
  // where: "center", "left" (checkbox) or "right" (filter icon)
  async point(field, row, where) {
    const col = await this.col(field);
    return this.eval(
      (t, a) => {
        const r = t.getCellRelativeRect(a.col, a.row);
        const box = t.getElement().getBoundingClientRect();
        const x = a.where === "left" ? r.left + 24 : a.where === "right" ? r.right - 25 : (r.left + r.right) / 2;
        return { x: box.left + x, y: box.top + (r.top + r.bottom) / 2 };
      },
      { col, row, where: where || "center" }
    );
  }

  async click(field, row, options) {
    options = options || {};
    const { x, y } = await this.point(field, row, options.where);
    await this.page.mouse.move(x, y);
    // events are handled by VTable with a delay: wait before and after the click
    await this.page.waitForTimeout(100);
    if (options.double) await this.page.mouse.dblclick(x, y, { delay: 20 });
    else await this.page.mouse.click(x, y, { button: options.button || "left", delay: 20 });
    await this.page.waitForTimeout(100);
  }

  // Icons displayed in a cell, with their position in the page
  async icons(field, row) {
    const col = await this.col(field);
    return this.eval(
      (t, a) => {
        const box = t.canvas.getBoundingClientRect();
        const icons = [];
        const search = (node) => {
          if (node.role && node.role.startsWith("icon-")) {
            const b = node.globalAABBBounds;
            icons.push({ name: node.name, x: box.left + (b.x1 + b.x2) / 2, y: box.top + (b.y1 + b.y2) / 2 });
          }
          (node.children || []).forEach(search);
        };
        search(t.scenegraph.getCell(a.col, a.row));
        return icons
          .filter((icon) => !icon.name.startsWith("sort_") && icon.name !== "expand")
          .map((icon) => Object.assign(icon, { name: icon.name.replace("vtabler:", "") }));
      },
      { col, row }
    );
  }

  async iconNames(field, row) {
    return (await this.icons(field, row)).map((icon) => icon.name);
  }

  async clickIcon(field, row, name) {
    const icon = (await this.icons(field, row)).find((i) => i.name === name);
    expect(icon, "icon " + name).toBeDefined();
    await this.page.mouse.move(icon.x, icon.y);
    await this.page.waitForTimeout(100);
    await this.page.mouse.click(icon.x, icon.y, { delay: 20 });
    await this.page.waitForTimeout(100);
  }

  dblclick(field, row) {
    return this.click(field, row, { double: true });
  }

  // Click on the checkbox (or radio button) of a row, 0 for "select all"
  check(row) {
    return this.click(".vtabler_selection", row, { where: "left" });
  }

  async openFilter(field) {
    await this.click(field, 0, { where: "right" });
    const popup = this.page.locator(".vtabler-filter-popup");
    await expect(popup).toBeVisible();
    return popup;
  }

  // Values displayed in a column, as formatted
  async shown(field) {
    const col = await this.col(field);
    return this.eval((t, c) => {
      const res = [];
      for (let r = t.columnHeaderLevelCount; r < t.rowCount; r++) res.push(t.getCellValue(c, r));
      return res;
    }, col);
  }

  isEditing() {
    return this.eval((t) => !!t.editorManager.editingEditor);
  }

  // Selected cell as [variable, row]
  selected() {
    return this.eval((t) => {
      const p = t.stateManager.select.cellPos;
      return [t.getHeaderField(p.col, 0), p.row];
    });
  }

  headerState() {
    return this.eval((t) => t.stateManager.headerCheckedState[".vtabler_selection"]);
  }
}

async function open(page, name) {
  await page.goto("/?case=" + name);
  const table = await new Table(page).ready();
  await state(page);
  return table;
}

let pings = 0;
// What R knows, once all messages already sent by the browser are processed
async function state(page) {
  const ping = ++pings;
  await page.evaluate((n) => Shiny.setInputValue("ping", n, { priority: "event" }), ping);
  const handle = await page.waitForFunction((n) => {
    const text = document.getElementById("state").textContent;
    const res = text ? JSON.parse(text) : null;
    return res && res.ping === n ? res : false;
  }, ping);
  return handle.jsonValue();
}

// Call an action of the case in R (e.g. a proxy function)
async function run(page, action) {
  await page.evaluate((a) => Shiny.setInputValue("action", a, { priority: "event" }), action);
  await state(page);
  // the message from R is received before the new state, wait for the drawing
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

// Keys at the speed of a fast typist (30 ms), without delay some of them are lost by the browser
async function type(page, text) {
  await page.keyboard.type(text, { delay: 30 });
}

async function press(page, key) {
  await page.keyboard.press(key, { delay: 10 });
  await page.waitForTimeout(50);
}

async function rerender(page) {
  const before = (await state(page)).renders;
  await page.evaluate(() => Shiny.setInputValue("rerender", (window.nRender = (window.nRender || 0) + 1)));
  await expect.poll(async () => (await state(page)).renders).toBe(before + 1);
  await new Table(page).ready();
}

module.exports = { test, expect, Table, open, state, run, rerender, type, press };
