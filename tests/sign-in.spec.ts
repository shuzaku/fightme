import { ann, matches } from './support/data';
import { expect, fillInLogin, signIn, test } from './support/test';

test('favourites and follows work right after logging in, without a reload', async ({ page, api }) => {
    await page.goto('/player/ann-1');
    await page.getByText('Login/Sign Up', { exact: true }).click();
    await page.getByRole('button', { name: 'Log In', exact: true }).click();
    await fillInLogin(page);

    await page.locator('.follow-btn:not(.unfollow-btn)').click();
    await expect(page.locator('.follows .follow')).toHaveCount(1);
    await expect
        .poll(() => api.account.FollowedPlayers)
        .toEqual([expect.objectContaining({ PlayerId: ann._id })]);

    await page.locator('.favorite-button:has(.mdi-heart-outline)').first().click();
    await expect
        .poll(() => api.account.FavoriteVideos)
        .toEqual([{ ContentType: 'Match', Id: matches[0]._id }]);
});

test('a page that needs an account opens after logging in there', async ({ page }) => {
    await page.goto('/notes');
    await page.locator('.sign-in-prompt .log-in').click();
    await fillInLogin(page);
    await expect(page.locator('.notes-title')).toBeVisible();
});

for (const path of ['/', '/matches', '/notes', '/player/ann-1', '/game/TF', '/game/TF/character/aya']) {
    test(`logging out on ${path} brings back the login button`, async ({ page }) => {
        await signIn(page);
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        await page.locator('.account-dropdown .account').click();
        await page.getByText('Log Out').click();
        await expect(page.locator('.account-dropdown')).toContainText('Login/Sign Up');
        await expect(page).toHaveURL('/');
        await page.waitForLoadState('networkidle');
    });
}
