import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Clear persisted autosave data before the app boots.
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');
  await expect(page.locator('.ue-content')).toBeVisible();
});

test('initializes with content, toolbar and slash menu', async ({ page }) => {
  await expect(page.locator('.ue-toolbar')).toBeVisible();
  await expect(page.locator('.ue-content h1')).toContainText('Ship content faster');

  await page.locator('.ue-content').click();
  // Contenteditable matches :focus-visible on click; it must not draw a focus ring.
  await expect(page.locator('.ue-content')).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/table');
  await expect(page.locator('.ue-slash-menu')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ue-content table')).toHaveCount(2);
});

test('formats text with the toolbar', async ({ page }) => {
  await page.locator('.ue-content').click();
  await page.keyboard.press('Control+A');
  await page.locator('.ue-tb-btn[data-item="bold"]').click();
  await expect(page.locator('.ue-content strong').first()).toBeVisible();
});

test('serializes JSON, HTML and Markdown', async ({ page }) => {
  // The preview sidebar starts collapsed; open it before using the tabs.
  await page.locator('#preview-toggle').click();
  await page.locator('.tab[data-tab="html"]').click();
  await expect(page.locator('#output')).toContainText('<h1>');
  await page.locator('.tab[data-tab="markdown"]').click();
  await expect(page.locator('#output')).toContainText('# Ship content faster');
  await page.locator('.tab[data-tab="json"]').click();
  const json = await page.locator('#output').textContent();
  expect(json).toContain('"version": 1');
});

test('renders read-only content and toggles read-only mode', async ({ page }) => {
  await page.locator('#preview-toggle').click();
  await page.locator('.tab[data-tab="render"]').click();
  await expect(page.locator('#rendered .ue-render')).toBeVisible();
  await expect(page.locator('#rendered .ue-callout')).toBeVisible();

  await page.locator('#readonly').click();
  await expect(page.locator('.ue-toolbar')).toBeHidden();
  await expect(page.locator('#editor .ue-content')).toHaveAttribute('contenteditable', 'false');
});

test('inserts an image by URL', async ({ page }) => {
  await page.locator('.ue-content').click();
  await page.locator('.ue-tb-btn[data-item="image"]').click();
  await expect(page.locator('.ue-dialog')).toBeVisible();
  await page.locator('.ue-dialog input[type="url"]').fill('https://example.com/photo.jpg');
  await page.locator('.ue-dialog input[placeholder="Describe the image for screen readers"]').fill('Example photo');
  await page.locator('.ue-dialog').getByRole('button', { name: 'Insert image' }).click();
  await expect(page.locator('.ue-content figure.ue-image img')).toHaveAttribute('src', 'https://example.com/photo.jpg');
});

test('inserts a math block and typesets it with KaTeX', async ({ page }) => {
  await page.locator('.ue-content').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/math');
  await page.keyboard.press('Enter');
  const math = page.locator('.ue-content .ue-math-block');
  await expect(math).toBeVisible();
  await expect(math.locator('.katex')).toBeVisible();
  await expect(math.locator('.katex-display')).toBeVisible();
});

test('uploads gallery images through the editor upload adapter', async ({ page }) => {
  await page.locator('.ue-content').click();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('/gallery');
  await page.keyboard.press('Enter');

  const gallery = page.locator('.ue-content .ue-image-gallery');
  await expect(gallery).toBeVisible();
  await gallery.locator('input[type="file"]').setInputFiles({
    name: 'pixel.png',
    mimeType: 'image/png',
    buffer: Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'),
  });
  await expect(gallery.locator('.ue-gallery-item img')).toHaveCount(1);
  await expect(gallery.locator('.ue-gallery-status')).toContainText('1 image added');
  const src = await gallery.locator('.ue-gallery-item img').getAttribute('src');
  expect(src).toMatch(/^data:image\/png;base64,/);
});

test('duplicates and deletes blocks from the gutter menu', async ({ page }) => {
  const firstBlock = page.locator('.ue-content > *').first();
  await firstBlock.hover();
  await expect(page.locator('.ue-block-handle-btn')).toBeVisible();
  await page.locator('.ue-block-handle-btn').click();
  await page.getByRole('menuitem', { name: /Duplicate/ }).click();
  await expect(page.locator('.ue-content h1')).toHaveCount(2);

  await firstBlock.hover();
  await expect(page.locator('.ue-block-handle-btn')).toBeVisible();
  await page.locator('.ue-block-handle-btn').click();
  const deleteItem = page.getByRole('menuitem', { name: /Delete/ });
  await expect(deleteItem).toBeVisible();
  await deleteItem.click();
  await expect(page.locator('.ue-content h1')).toHaveCount(1);
});
