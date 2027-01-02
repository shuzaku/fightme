import { aya, boro, combo, matches, tierList, tournament } from './support/data';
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
    ['/players/', 'Most matches'],
    ['/collections', 'Log in to see your collections'],
    ['/notes', 'Log in to see and write your notes'],
    ['/favorites', 'Log in to see your favorites'],
    ['/favorite-matches', 'Log in to see your favorite matches'],
    ['/favorite-combos', 'Log in to see your favorite combos'],
    ['/tournaments', 'Test Cup 2026'],
    [`/tournaments/${tournament._id}`, 'Test Cup 2026'],
    ['/tournament-bulk', 'Ann Example'],
    ['/tier-lists', 'Test tier list'],
    [`/tier-lists/${tierList._id}`, 'Test tier list'],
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

test('the players page leads to a player', async ({ page }) => {
    await page.goto('/players/');
    await page.locator('.top-players').getByText('Ben Example').click();
    await expect(page).toHaveURL(/\/player\/ben-2/);
});

for (const path of ['/players/', '/notes']) {
    test(`the heading on ${path} is not hidden behind the top bar`, async ({ page }) => {
        await page.goto(path);
        const heading = page.locator('.players-page h1, .sign-in-prompt h1');
        // A trial click fails when something else covers the heading.
        await heading.click({ trial: true, timeout: 5_000 });
    });
}

test('streams can be added to multistream and removed', async ({ page }) => {
    await page.goto('/multistream');
    const channel = page.getByPlaceholder('Twitch channel name');
    for (const name of ['first_channel', 'second_channel']) {
        await channel.fill(name);
        await page.getByText('+ Add', { exact: true }).click();
    }
    await expect(page.locator('.ms-count')).toHaveText('2');
    await expect(page).toHaveURL(/first_channel.*second_channel/);
    await page.getByText('Clear All').click();
    await expect(page.getByText('No streams added yet')).toBeVisible();
});

test('tournaments can be filtered by tier', async ({ page }) => {
    await page.goto('/tournaments');
    await page.locator('#tier-filter-anchor .v-select').click();
    const search = page.waitForRequest((request) => /tournamentSearch.*tier=2/i.test(request.url()));
    await page.locator('.v-list-item').getByText('Tier 2', { exact: true }).click();
    await search;
    await expect(page.locator('#tier-filter-anchor .v-chip')).toContainText('Tier 2');
});

for (const [status, message] of [
    [404, 'This tweet is no longer available'],
    [500, "This video couldn't be loaded"],
] as const) {
    test(`a tweet video that answers ${status} says so instead of loading forever`, async ({ page }) => {
        const tweet = { ...combo, VideoType: 'twitter', Url: '123' };
        await page.route('**/comboClip/*', (route) => route.fulfill({ json: { comboClip: [tweet] } }));
        await page.route('**/twitter-video?*', (route) => route.fulfill({ status, json: {} }));
        await page.goto(`/combo/${combo._id}`);
        await expect(page.getByText(message)).toBeVisible();
        await page.screenshot({ path: test.info().outputPath('tweet.png') });
    });
}
