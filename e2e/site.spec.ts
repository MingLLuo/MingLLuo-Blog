import { expect, test } from '@playwright/test';

let errors: string[] = [];
test.beforeEach(async ({ page, baseURL }) => {
  errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith(baseURL!) && response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
});
test.afterEach(() => expect(errors, 'No browser exceptions or failed local assets').toEqual([]));

test('theme follows the system until a saved choice overrides it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light mode', exact: true }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('link', { name: 'Notes', exact: true }).first().click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('mobile contents navigate and close; desktop contents track the section', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/posts/python-sequences');
  const disclosure = page.locator('.mobile-contents');
  await disclosure.locator('summary').click();
  await expect(disclosure).toHaveAttribute('open', '');
  await disclosure.getByRole('link', { name: 'A Small Puzzle', exact: true }).click();
  await expect(page).toHaveURL(/#a-small-puzzle$/);
  await expect(disclosure).not.toHaveAttribute('open', '');
  await expect(page.getByRole('heading', { name: 'A Small Puzzle', exact: true })).toBeInViewport();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.contents').getByRole('link', { name: 'A Small Puzzle', exact: true }).click();
  await expect(page.locator('.contents a[aria-current="location"]')).toHaveText('A Small Puzzle');
});

test('search handles both languages, absent drafts, Escape, focus and client navigation', async ({ page }) => {
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Search articles', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Find a note' });
  const input = dialog.getByRole('searchbox');
  await input.fill('序列');
  await expect(dialog.getByRole('link', { name: '丰富的序列', exact: true })).toBeVisible();
  await input.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(dialog).toBeVisible();
  // The site indexes as zh, so Pagefind splits unknown Latin words and may match fragments
  // (e.g. a lone "z") in real posts. Check the draft itself is absent from the index
  // instead of expecting zero hits for a draft-only word.
  const draftHits = await page.evaluate(async () => {
    const indexUrl = '/pagefind/pagefind.js';
    const pagefind = await import(/* @vite-ignore */ indexUrl);
    const urls: string[] = [];
    for (const query of ['zqxdraftsentinel', 'Unpublished draft', 'Never published']) {
      const found = await pagefind.search(query);
      for (const result of found.results) urls.push((await result.data()).url);
    }
    return urls.filter(url => url.includes('regression/draft'));
  });
  expect(draftHits).toEqual([]);
  expect((await page.request.get('/posts/regression/draft')).status()).toBe(404);
  // Runic letters appear in no note, so the empty state is deterministic.
  await input.fill('ᚠᚠᚠ');
  await expect(page.locator('#search-status')).toHaveText('No notes found. Try another term.');
  await input.fill('byte');
  await dialog.getByRole('link', { name: 'Learn a byte deep in C', exact: true }).click();
  await expect(page).toHaveURL(/\/posts\/learn-a-byte-deep-in-c$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Learn a byte deep in C');
  await expect(page.getByRole('button', { name: 'Copy code' }).first()).toBeVisible();
});

test('code copying works and denial keeps the code available', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/posts/python-sequences');
  const copy = page.getByRole('button', { name: 'Copy code', exact: true }).first();
  await copy.click();
  await expect(copy).toHaveText('Copied');
  if (browserName === 'chromium') {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.locator('.post-body pre code').first().textContent());
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } });
  });
  await page.reload();
  await copy.click();
  await expect(copy).toHaveText('Select to copy');
  await expect(page.locator('.post-body pre').first()).toBeVisible();
});

for (const width of [320, 390, 1024, 1440]) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test('published pages remain readable at ' + width + 'px / ' + colorScheme, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      for (const path of ['/', '/notes', '/posts', '/about', '/researches', '/projects', '/projects/timke', '/projects/sage-vscode', '/projects/crypto-implementations', '/projects/pintos', '/posts/cs162-project-1', '/posts/python-object-references', '/posts/python-sequences', '/posts/learn-a-byte-deep-in-c']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      }
    });
  }
}

test('Markdown, table, formula, image, footnotes and keyboard navigation remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/posts/regression/note');
  await expect(page.locator('.katex')).toBeVisible();
  await expect(page.locator('.footnotes')).toContainText('A readable footnote');
  const table = page.locator('.post-body table');
  await expect(table).toHaveAttribute('tabindex', '0');
  await table.focus();
  await table.press('ArrowRight', { delay: 150 });
  await expect.poll(() => table.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  const skip = page.getByRole('link', { name: 'Skip to content', exact: true });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await skip.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await page.goto('/posts/regression/covered');
  const image = page.getByRole('img', { name: 'Solid blue test image', exact: true });
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
});

test('homepage research citations work without a separate research page', async ({ page }) => {
  await page.goto('/#research');
  const trigger = page.getByRole('button', { name: 'Cite Single paper', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Cite this paper' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'APA 7', exact: true }).click();
  await expect(dialog.locator('[data-citation-output]')).toContainText('Single paper');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});
