import { aya, boro, combo, matches, tournament } from './support/data';
import { expect, test } from './support/test';

const [match] = matches;
const ayaPage = '/game/TF/character/aya';

const PUBLIC_PAGES: [path: string, text: string][] = [
    ['/', 'Find Any Match'],
    ['/landing', 'Find any matchup'],
    ['/matches', 'Ann Example'],
    [`/match/${match._id}`, 'Ann Example'],
    ['/combos', 'Aya'],
    [`/combo/${combo._id}`, 'Aya'],
    ['/montages/', 'Ann Example'],
    ['/games', 'View Game'],
    ['/game/TF', 'Character Select'],
    [ayaPage, 'Aya'],
    [`${ayaPage}/combos`, '3 Hits'],
    [`${ayaPage}/montages`, 'Ann Example'],
    [`${ayaPage}/online-matches`, 'Ben Example'],
    [`${ayaPage}/tournament-matches`, 'Ben Example'],
    [`${ayaPage}/matchups`, 'Boro'],
    [`/matchups/${aya._id}/${boro._id}`, 'Boro'],
    [`/mu/${aya.Slug}/${boro.Slug}`, 'Boro'],
    ['/player/ann-1', 'Ann Example'],
    ['/tournaments', 'Test Cup 2026'],
    [`/tournaments/${tournament._id}`, 'Test Cup 2026'],
    ['/tier-lists', 'Test tier list'],
    ['/tier-list-maker', 'Tier List Maker'],
    ['/gameplans', 'My Gameplans'],
    ['/gameplan-maker', 'Gameplan Maker'],
    ['/calendar', 'FGC Calendar'],
    ['/combo-generator', 'Generate Combo'],
    ['/multistream', 'Multi-Stream'],
    ['/match-logs', 'Match Log'],
    ['/how-it-works', 'The search engine'],
    ['/use-cases', 'Use cases'],
    ['/no-such-page', 'Page not found'],
];

for (const [path, text] of PUBLIC_PAGES) {
    test(`${path} opens`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('.main-content-container')).toContainText(text, {
            ignoreCase: true,
        });
        // Long enough for late requests and errors to show up.
        await page.waitForLoadState('networkidle');
    });
}

test('moving between pages by clicking keeps the site working', async ({ page }) => {
    await page.goto('/matches');
    await page.locator('.match-video-card .player-name').first().click();
    await expect(page).toHaveURL(/\/player\/ann-1/);
    await page.goBack();
    await page.locator('.match-video-card .character').first().click();
    await expect(page).toHaveURL(/\/character\/tf_aya/);
    await page.goBack();
    await page.locator('.match-video-card .view-match-button').first().click();
    await expect(page).toHaveURL(`/match/${match._id}`);
});

test('the match player shows the right video and steps through it', async ({ page }) => {
    await page.goto(`/match/${match._id}`);
    const video = page.locator('.fake-youtube');
    await expect(video).toHaveAttribute('data-video-id', match.VideoUrl);
    await page.getByText('+10', { exact: true }).click();
    await expect(video).toHaveAttribute('data-state', 'paused');
});

test('hovering a character on a game page shows its name', async ({ page }) => {
    await page.goto('/game/TF');
    await page.locator('.explore-characters .character').nth(1).hover();
    await expect(page.locator('.explore-characters .character-name')).toHaveText('Boro');
});
