import { defineConfig } from '@playwright/test'

const url = 'http://localhost:4173'

// Runs against the built site. Screenshots land in test-results/.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { baseURL: url },
  webServer: { command: 'npm run preview -- --outDir dist-check --port 4173 --strictPort', url },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1280, height: 680 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true } },
  ],
})
