import { expect, signIn, test } from './support/test';

// Bugs the site already had when these checks were written. Each is expected to
// fail, and starts being reported once it is fixed: then move it to another file.

const LOGGED_OUT_CRASHES = [
    '/collections',
    '/notes',
    '/favorites',
    '/favorite-matches',
    '/favorite-combos',
    '/players/',
];

for (const path of LOGGED_OUT_CRASHES) {
    test.fail(`${path} opens when logged out`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto(path);
        await expect(page.locator('.account-dropdown')).toContainText('Login/Sign Up');
        await page.waitForLoadState('networkidle');
        expect(errors).toEqual([]);
    });
}

test.fail('signing in does not break the follows bar', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
        if (message.text().includes('"account:update" listener')) errors.push(message.text());
    });
    await signIn(page);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
});

test.fail('signing out brings back the login button', async ({ page }) => {
    await signIn(page);
    await page.goto('/matches');
    await page.locator('.account-dropdown .account').click();
    await page.getByText('Log Out').click();
    await expect(page.locator('.account-dropdown')).toContainText('Login/Sign Up', {
        timeout: 3_000,
    });
});
