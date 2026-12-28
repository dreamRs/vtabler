const fs = require("fs");
const { test, expect, open, run } = require("./helpers");

test("links: values are encoded, unsafe protocols are not opened", async ({ page }) => {
  const table = await open(page, "cells");
  await page.evaluate(() => {
    window.opened = [];
    window.open = (url) => void window.opened.push(url);
  });
  const opened = () => page.evaluate(() => window.opened.splice(0));
  await table.click("url", 1, { where: "left" });
  expect(await opened()).toEqual(["https://example.com/a"]);
  await table.click("url_template", 1, { where: "left" });
  expect(await opened()).toEqual(["https://example.com/a"]);
  await table.click("name", 1, { where: "left" });
  expect(await opened()).toEqual(["https://example.com/a%20b%26c?q=a%20b%26c"]);
  await table.click("name", 2, { where: "left" });
  expect(await opened()).toEqual(["https://example.com/d/e?q=d%2Fe"]);
  await table.click("url", 2, { where: "left" });
  await table.click("url_template", 2, { where: "left" });
  expect(await opened()).toEqual([]);
});

test("formats, and date-times in the time zone of the data", async ({ page }) => {
  const table = await open(page, "cells");
  expect(await table.shown("amount")).toEqual(["$1,234.50", "-"]);
  expect(await table.shown("time")).toEqual(["2024-01-01 23:30:00", "2024-07-01 12:00:00"]);
});

const download = async (page, action) => {
  const [file] = await Promise.all([page.waitForEvent("download"), run(page, action)]);
  return { name: file.suggestedFilename(), content: fs.readFileSync(await file.path()) };
};

test("CSV export", async ({ page }) => {
  await open(page, "cells");
  const raw = await download(page, "csv");
  expect(raw.name).toBe("raw.csv");
  const lines = raw.content.toString("utf8").replace("\ufeff", "").split("\r\n");
  expect(lines[0]).toBe("url,name,amount,time,formula,url_template");
  expect(lines[1]).toBe("https://example.com/a,a b&c,1234.5,2024-01-01T22:30:00Z,=1+1,https://example.com/a");
  const formatted = (await download(page, "csv_formatted")).content.toString("utf8");
  expect(formatted).toContain('"$1,234.50"');
  const safe = (await download(page, "csv_safe")).content.toString("utf8");
  expect(safe).toContain(",'=1+1,");
  // numbers are not changed
  expect(safe).toContain(",-2,");
});

test("Excel export", async ({ page }) => {
  await open(page, "cells");
  const file = await download(page, "excel");
  expect(file.name).toBe("excel.xlsx");
  // a zip file
  expect(file.content.subarray(0, 2).toString()).toBe("PK");
});
