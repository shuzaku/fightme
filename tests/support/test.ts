import { expect, test as base, type Page } from '@playwright/test';
import { FakeApi } from './fake-api';
import { replaceOutsideWorld } from './outside-world';

const EXPECTED_MESSAGES = [
    // Ads and fonts, which the tests cut off on purpose.
    /^Failed to load resource/,
    // The site asks its own server first, then signs in with Firebase.
    /^Login error: SyntaxError/,
    // Known bug, see known-bugs.spec.ts. Remove this line once it is fixed.
    /^Error in "account:update" listener: TypeError: Cannot read properties of undefined \(reading 'length'\)/,
];

/** Every test gets made-up data, no internet, and fails on any error in the page. */
export const test = base.extend<{ api: FakeApi }>({
    api: [
        async ({ page }, use) => {
            const errors: string[] = [];
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('console', (message) => {
                const text = message.text();
                if (EXPECTED_MESSAGES.some((expected) => expected.test(text))) return;
                if (message.type() === 'error' || text.includes('[Vue warn]')) errors.push(text);
            });

            const api = new FakeApi();
            await replaceOutsideWorld(page);
            await api.install(page);
            await use(api);

            expect.soft(api.unknown, 'API requests with no made-up answer').toEqual([]);
            expect.soft(errors, 'errors in the page').toEqual([]);
        },
        { auto: true },
    ],
});

export { expect };

export async function signIn(page: Page) {
    await page.goto('/how-it-works');
    await page.getByText('Login/Sign Up', { exact: true }).click();
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await page.getByPlaceholder('Email address').fill('tester@example.test');
    await page.getByPlaceholder('Password').fill('not-a-real-password');
    await page.locator('.login-modal .submit-btn').click();
    await expect(page.locator('.login-modal')).toBeHidden();
    await expect(page.locator('.account-dropdown')).toContainText('Tester');
}
