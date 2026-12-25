// Browser tests, see tests/browser/README.md
const { defineConfig } = require("@playwright/test");

const port = process.env.VTABLER_TEST_PORT || 8765;

module.exports = defineConfig({
  testDir: "tests/browser",
  outputDir: "tests/browser/results",
  timeout: 60000,
  expect: { timeout: 10000 },
  // the Shiny app runs in a single R process
  workers: 2,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // a failed test that passes the second time is reported as "flaky"
  retries: 1,
  reporter: process.env.CI ? [["list"], ["html", { outputFolder: "tests/browser/report", open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:" + port,
    viewport: { width: 1200, height: 900 },
    locale: "en-US",
    // not the time zone of the data, to check that date-times do not depend on it
    timezoneId: "America/New_York",
    trace: "retain-on-failure",
    // use an installed Chrome instead of the one downloaded by Playwright
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}
  },
  webServer: {
    command: `Rscript -e "shiny::runApp('tests/browser/app', port = ${port}, launch.browser = FALSE)"`,
    url: "http://127.0.0.1:" + port,
    timeout: 60000,
    reuseExistingServer: false
  }
});
