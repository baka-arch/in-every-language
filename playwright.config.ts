import { defineConfig, devices } from '@playwright/test'

// Dedicated port, so tests never attach to another project's dev server.
const port = 5199
// Set PLAYWRIGHT_BASE_URL to test an already running server (e.g. a preview).
const externalURL = process.env.PLAYWRIGHT_BASE_URL

// Software WebGL, so Canvas/WebGL works headlessly without a GPU.
const chromiumLaunch = {
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: externalURL ?? `http://localhost:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], launchOptions: chromiumLaunch },
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'], launchOptions: chromiumLaunch },
    },
    // Opt-in: WebKit needs system libraries this machine lacks (see SETUP.md).
    ...(process.env.PW_WEBKIT
      ? [{ name: 'mobile-webkit', use: { ...devices['iPhone 15'] } }]
      : []),
  ],
  webServer: externalURL
    ? undefined
    : {
        command: `npm run dev -- --port ${port} --strictPort`,
        url: `http://localhost:${port}`,
      },
})
