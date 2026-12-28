# Browser tests

These tests use a table in a real browser (clicks, keyboard, downloads) and check what is displayed and what R receives.
They use [Playwright](https://playwright.dev) and the Shiny app in `app/`. They are not part of the R package.

```bash
npm ci
npx playwright install chromium   # once
npm run production                # after a change in srcjs/
npm test                          # installs the package, then runs all tests
```

A few useful commands:

```bash
npm test -- edit                  # only files or tests matching "edit"
npm test -- -g "incomplete date"  # only tests with this title
npm test -- --headed              # show the browser
npx playwright show-trace tests/browser/results/<test>/trace.zip   # replay a failure
```

To use an installed Chrome: `CHROME_PATH=/path/to/chrome npm test`.
The R packages `bslib`, `jsonlite` and `shiny` are required.

## Add a test

1. Add a case to `app/app.R`: data, a function creating the table and, if needed, actions using the proxy.
   To see it, run `shiny::runApp("tests/browser/app")` and choose the case.
2. Use it in a `*.spec.js` file:

```js
const { test, expect, open, state, type, press } = require("./helpers");

test("edit a value", async ({ page }) => {
  const table = await open(page, "edit");          // case of the app
  await table.dblclick("number", 1);               // variable, row (0 is the header)
  await press(page, "Control+a");
  await type(page, "3");
  await press(page, "Enter");
  const { data, input } = await state(page);       // what R knows
  expect(data.number[0]).toBe(3);
});
```

`state()` waits until R has processed everything sent before: no need to wait after an action,
except for filters, applied after a short delay (use `expect.poll()`).
