import { defineConfig } from '@playwright/test';
import { API_URL, PORT, SITE_URL } from './tests/support/site';

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    workers: 4,
    timeout: 30_000,
    expect: { timeout: 8_000 },
    reporter: [['list']],
    use: {
        baseURL: SITE_URL,
        // Uses the Chrome that is already installed.
        channel: 'chrome',
        viewport: { width: 1400, height: 900 },
        trace: 'retain-on-failure',
    },
    webServer: {
        command: `npx vite --port ${PORT} --strictPort`,
        url: SITE_URL,
        // Always a server of its own: one started with the real .env uses live data.
        reuseExistingServer: false,
        env: { VUE_APP_API_URL: API_URL },
    },
});
