import { ann, aya, boro, combo, game, matches, montage } from './support/data';
import { expect, signIn, test } from './support/test';

test.beforeEach(async ({ page }) => signIn(page));

const LISTS = [
    { path: '/matches', card: '.match-video-card', type: 'Match', id: matches[0]._id },
    { path: '/combos', card: '.combo-video-card', type: 'Combo', id: combo._id },
    { path: '/montages/', card: '.montage-video-card', type: 'Montage', id: montage._id },
];

for (const { path, card, type, id } of LISTS) {
    test(`favourites on ${path} save, survive a reload and can be undone`, async ({ page, api }) => {
        await page.goto(path);
        const first = page.locator(card).first();
        const favorite = first.locator('.favorite-button:has(.mdi-heart-outline)');
        const unfavorite = first.locator('.unfavorite-button');

        await favorite.click();
        await expect(unfavorite).toBeVisible();
        await expect.poll(() => api.account.FavoriteVideos).toEqual([{ ContentType: type, Id: id }]);

        await page.reload();
        await unfavorite.click();
        await expect(favorite).toBeVisible();
        await expect.poll(() => api.account.FavoriteVideos).toEqual([]);
    });
}

const CARD_PAGES = [
    '/matches',
    `/match/${matches[0]._id}`,
    '/combos',
    `/combo/${combo._id}`,
    '/montages/',
    `/matchups/${aya._id}/${boro._id}`,
    '/player/ann-1',
    '/game/TF',
    '/game/TF/character/aya',
    '/game/TF/character/aya/combos',
    '/game/TF/character/aya/montages',
    '/game/TF/character/aya/online-matches',
    '/game/TF/character/aya/matchups',
];

for (const path of CARD_PAGES) {
    test(`${path} shows existing favourites as filled hearts`, async ({ page, api }) => {
        api.account.FavoriteVideos = [
            ...matches.map((match) => ({ ContentType: 'Match', Id: match._id })),
            { ContentType: 'Combo', Id: combo._id },
            { ContentType: 'Montage', Id: montage._id },
        ];
        await page.goto(path);
        await expect(page.locator('.mdi-heart').first()).toBeVisible();
        await expect(page.locator('.favorite-button .mdi-heart-outline')).toHaveCount(0);
    });
}

test('favouriting does not redraw the page', async ({ page, api }) => {
    await page.goto('/matches');
    const video = page.locator('.fake-youtube').first();
    await video.evaluate((element) => element.setAttribute('data-marked', 'yes'));
    await page.locator('.favorite-button:has(.mdi-heart-outline)').first().click();
    await expect.poll(() => api.account.FavoriteVideos.length).toBe(1);
    await page.waitForLoadState('networkidle');
    await expect(video).toHaveAttribute('data-marked', 'yes');
});

test('favouriting several quickly saves them all', async ({ page, api }) => {
    api.saveDelay = 300;
    await page.goto('/matches');
    const hearts = page.locator('.favorite-button:has(.mdi-heart-outline)');
    await expect(hearts).toHaveCount(matches.length);
    for (let left = matches.length; left > 0; left--) {
        await hearts.first().click();
        await expect(hearts).toHaveCount(left - 1);
    }
    await expect.poll(() => api.account.FavoriteVideos.length).toBe(matches.length);
    await expect(page.locator('.unfavorite-button')).toHaveCount(matches.length);
});

const FOLLOWS = [
    { path: '/player/ann-1', list: 'FollowedPlayers', idField: 'PlayerId', id: ann._id },
    { path: '/game/TF', list: 'FollowedGames', idField: 'GameId', id: game._id },
    { path: '/game/TF/character/aya', list: 'FollowedCharacters', idField: 'CharacterId', id: aya._id },
] as const;

for (const { path, list, idField, id } of FOLLOWS) {
    test(`following on ${path} saves, updates the bar and keeps favourites`, async ({ page, api }) => {
        const favorites = [{ ContentType: 'Match', Id: matches[0]._id }];
        api.account.FavoriteVideos = [...favorites];
        await page.goto(path);

        await page.locator('.follow-btn:not(.unfollow-btn)').click();
        await expect(page.locator('.unfollow-btn')).toBeVisible();
        await expect(page.locator('.follows .follow')).toHaveCount(1);
        expect(api.account[list]).toEqual([expect.objectContaining({ [idField]: id })]);

        await page.locator('.unfollow-btn').click();
        await expect(page.locator('.follow-btn:not(.unfollow-btn)')).toBeVisible();
        await expect(page.locator('.follows .follow')).toHaveCount(0);
        expect(api.account[list]).toEqual([]);
        expect(api.account.FavoriteVideos).toEqual(favorites);
    });
}

for (const path of ['/collections', '/notes', '/favorites', '/favorite-matches', '/favorite-combos']) {
    test(`${path} opens when signed in`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('.account-dropdown')).toContainText('Tester');
        await page.waitForLoadState('networkidle');
    });
}
