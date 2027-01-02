import type { Page } from '@playwright/test';
import { aya, game } from './support/data';
import { expect, signIn, test } from './support/test';

// The board is one drawing, so notes are found by position instead of by text.
async function clickOn(page: Page, note: { x: number; y: number }, by = { x: 40, y: 30 }) {
    await page.locator('.gameplan-canvas-wrap canvas').last().click({
        position: { x: note.x + by.x, y: note.y + by.y },
    });
}

test('notes can be added to a gameplan, moved, joined, and saved', async ({ page, api }) => {
    await signIn(page);
    await page.goto('/gameplan-maker');
    await page.locator('.gp-select').selectOption({ label: game.Title });
    const search = page.locator('.gp-char-search-wrap').first();
    await search.locator('.multiselect').click();
    await search.locator('.multiselect__element').getByText(aya.Name, { exact: true }).click();

    for (const text of ['Start here', 'Then this']) {
        await page.locator('.gp-note-btn').click();
        await page.locator('.comment-textarea').fill(text);
        await page.locator('.gp-name-input').click();
        await expect(page.locator('.comment-textarea')).toBeHidden();
    }

    const save = async () => {
        const before = api.savesTo('gameplans').length;
        await page.locator('.gp-save-btn').click();
        await expect.poll(() => api.savesTo('gameplans').length).toBe(before + 1);
        await expect(page.locator('.gp-save-btn')).toBeEnabled();
        return api.savesTo('gameplans')[before];
    };
    const [first, second] = (await save()).Nodes;
    expect([first.text, second.text]).toEqual(['Start here', 'Then this']);

    const board = (await page.locator('.gameplan-canvas-wrap canvas').last().boundingBox())!;
    await page.mouse.move(board.x + second.x + 40, board.y + second.y + 30);
    await page.mouse.down();
    await page.mouse.move(board.x + second.x + 240, board.y + second.y + 130, { steps: 8 });
    await page.mouse.up();
    const moved = (await save()).Nodes[1];
    expect(moved.x - second.x).toBeCloseTo(200, -1);
    expect(moved.y - second.y).toBeCloseTo(100, -1);

    await page.getByRole('button', { name: /arrow/i }).click();
    await clickOn(page, first);
    await clickOn(page, moved);
    await expect(page.getByText('Arrow Properties')).toBeVisible();
    await page.locator('.gp-type-btn').first().click();
    await page.locator('.gp-arrow-close').click();
    await page.locator('.palette-item').getByText('Standing Light').click();
    const { Nodes, Edges } = await save();
    expect(Nodes).toHaveLength(3);
    expect(Edges).toEqual([expect.objectContaining({ fromNodeId: first.id, toNodeId: moved.id })]);
});
