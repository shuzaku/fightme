import type { Locator, Page } from '@playwright/test';
import { ann, aya, ben, boro, game, matches } from './support/data';
import { expect, signIn, test } from './support/test';

test.beforeEach(async ({ page }) => signIn(page));

async function openForm(page: Page, name: string) {
    await page.goto('/how-it-works');
    await page.locator('.add-item').click();
    await page.locator('.create-options').getByText(name, { exact: true }).click();
}

async function pick(search: Locator, name: string) {
    await search.locator('.multiselect').click();
    await search.locator('.multiselect__element').getByText(name, { exact: true }).click();
}

test('a match can be submitted', async ({ page, api }) => {
    await openForm(page, 'match');
    const form = page.locator('.new-match');
    await form.getByPlaceholder('YouTube Video URL').fill('https://www.youtube.com/watch?v=newmatch001');
    await expect(form.locator('.fake-youtube')).toHaveAttribute('data-video-id', 'newmatch001');
    await pick(form.locator('.game-search'), game.Title);

    await form.getByText('Add player to team 1').click();
    await pick(form.locator('.team1 .players-search'), ann.Name);
    await pick(form.locator('.team1 .character-search'), aya.Name);
    await page.keyboard.press('Escape');
    await form.getByText('Add player to team 2').click();
    await pick(form.locator('.team2 .players-search'), ben.Name);
    await pick(form.locator('.team2 .character-search'), boro.Name);
    await page.keyboard.press('Escape');

    await form.getByText('Submit Match').click();
    await expect(form).toBeHidden();
    expect(api.savesTo('video-validate')).toEqual([
        expect.objectContaining({
            VideoUrl: 'newmatch001',
            GameId: game._id,
            Team1Players: [expect.objectContaining({ Id: ann._id, CharacterIds: [aya._id] })],
            Team2Players: [expect.objectContaining({ Id: ben._id, CharacterIds: [boro._id] })],
            SubmittedBy: api.account._id,
        }),
    ]);
});

test('a combo can be submitted', async ({ page, api }) => {
    await openForm(page, 'combo');
    const form = page.locator('.new-combo');
    await form
        .getByPlaceholder('YouTube or Twitter Video URL')
        .fill('https://www.youtube.com/watch?v=newcombo001');
    await pick(form.locator('.game-search'), game.Title);
    await pick(form.locator('.character-search'), aya.Name);
    await form.getByPlaceholder('Damage').fill('300');
    await form.getByPlaceholder('Hits').fill('7');

    await form.getByText('Submit Combo').click();
    await expect(form).toBeHidden();
    expect(api.savesTo('comboClip')).toEqual([
        expect.objectContaining({
            Url: 'newcombo001',
            VideoType: 'youtube',
            CharacterId: aya._id,
            Damage: '300',
            Hits: '7',
        }),
    ]);
});

test('a montage can be submitted', async ({ page, api }) => {
    await openForm(page, 'montage');
    const form = page.locator('.new-montage');
    await form.getByPlaceholder('YouTube Video URL').fill('https://www.youtube.com/watch?v=newmontage1');
    await pick(form.locator('.game-search'), game.Title);
    await pick(form.locator('.players-search'), ann.Name);
    await pick(form.locator('.players-search'), ben.Name);
    await pick(form.locator('.character-search'), aya.Name);
    await page.keyboard.press('Escape');

    await form.getByText('Submit Montage').click();
    await expect(form).toBeHidden();
    expect(api.savesTo('montages')).toEqual([
        expect.objectContaining({
            VideoUrl: 'newmontage1',
            GameId: game._id,
            Players: [ann._id, ben._id],
            Characters: [{ Id: aya._id }],
        }),
    ]);
});

test('a tweet link shows the tweet in the combo form', async ({ page }) => {
    await openForm(page, 'combo');
    await page
        .getByPlaceholder('YouTube or Twitter Video URL')
        .fill('https://x.com/someone/status/12345');
    await expect(page.locator('.new-combo .fake-tweet')).toHaveText('Tweet 12345');
});

test('a note can be written on a match', async ({ page, api }) => {
    await page.goto(`/match/${matches[0]._id}`);
    await page.getByRole('button', { name: /add.*note/i }).first().click();
    const form = page.locator('.match-notes').filter({ has: page.locator('.ql-editor') });
    await form.locator('.ql-editor').fill('Watch the anti-air here');
    await form.getByRole('button', { name: /^(save|submit|add|post)/i }).last().click();
    await expect.poll(() => api.savesTo('match-notes').length).toBe(1);
    expect(JSON.stringify(api.savesTo('match-notes')[0])).toContain('Watch the anti-air here');
});
