import { expect, test } from '@playwright/test';

import { artisan } from './support/host.mjs';

function trackBrowserErrors(page) {
    const errors = [];

    page.on('console', (message) => {
        if (message.type() === 'error') {
            errors.push(`console.error: ${message.text()}`);
        }
    });
    page.on('pageerror', (error) => {
        errors.push(`pageerror: ${error.message}`);
    });

    return errors;
}

test('gallery renders SSR noindex head, hydrates all 10 primitives and showcase links via dist bundle, and applies UI tokens', async ({ page }) => {
    const errors = trackBrowserErrors(page);

    const response = await page.goto('/content-inertia-vue-gallery');
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');

    const ssrHtml = await response?.text();
    expect(ssrHtml).toContain('<meta inertia="robots" name="robots" content="noindex, nofollow">');

    await expect(page.locator('tr[data-component]')).toHaveCount(10);
    for (const key of ['document', 'section', 'article', 'slot', 'block', 'text', 'list', 'image', 'cta', 'embed']) {
        await expect(page.locator(`tr[data-component="${key}"]`)).toBeVisible();
    }
    for (const slug of ['fluxnrg', 'kjkce', 'pmctquest', 'freeform']) {
        await expect(page.locator(`a[data-showcase-link="${slug}"]`)).toBeVisible();
    }
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');

    const primaryBg = await page.locator('#content-primary-probe').evaluate((el) => getComputedStyle(el).backgroundColor);
    const tokenColor = await page.locator('#content-token-probe').evaluate((el) => getComputedStyle(el).color);

    expect(primaryBg).toBe('rgb(124, 58, 237)');
    expect(tokenColor).toBe('rgb(124, 58, 237)');
    expect(errors).toEqual([]);
});

test('archetype showcases hydrate public Vue renderers, focal images, native dialog lightbox, and accordion without errors', async ({ page }) => {
    const errors = trackBrowserErrors(page);

    const fluxnrgResponse = await page.goto('/content-inertia-vue-gallery/fluxnrg');
    expect(fluxnrgResponse?.status()).toBe(200);
    expect(fluxnrgResponse?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('section[data-content-section="pillars"] article[data-content-article]')).toHaveCount(2);
    await expect(page.locator('section[data-content-section="pillars"] img')).toHaveCount(1);
    const heroObjectPosition = await page.locator('section[data-content-section="hero"] img').evaluate((el) => getComputedStyle(el).objectPosition);
    expect(heroObjectPosition).toBe('50% 45%');
    const fluxnrgDocHtml = await page.locator('[data-content-document="fluxnrg.landing"]').innerHTML();
    expect(fluxnrgDocHtml).not.toContain('contenteditable');
    expect(fluxnrgDocHtml).not.toContain('data-studeo-scope');

    const kjkceResponse = await page.goto('/content-inertia-vue-gallery/kjkce');
    expect(kjkceResponse?.status()).toBe(200);
    const dialog = page.locator('dialog[data-content-lightbox]');
    await expect(dialog).not.toHaveAttribute('open', '');
    await page.locator('[data-content-lightbox-open]').click();
    await expect(dialog).toHaveAttribute('open', '');
    await page.locator('[data-content-lightbox-close]').click();
    await expect(dialog).not.toHaveAttribute('open', '');

    const pmctResponse = await page.goto('/content-inertia-vue-gallery/pmctquest');
    expect(pmctResponse?.status()).toBe(200);
    const applyCta = page.locator('a[data-content-block-type="cta"]');
    await expect(applyCta).toHaveAttribute('target', '_blank');
    await expect(applyCta).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.locator('[data-resource-badge="CORE"]')).toBeVisible();

    const freeformResponse = await page.goto('/content-inertia-vue-gallery/freeform');
    expect(freeformResponse?.status()).toBe(200);
    await expect(page.locator('[data-content-section="hidden-section"]')).toHaveCount(0);
    await expect(page.locator('[data-content-block-type="embed"]')).toHaveCount(0);
    const details = page.locator('details[data-content-list-item]');
    await details.locator('summary').click();
    await expect(details).toHaveAttribute('open', '');

    expect(errors).toEqual([]);
});

test('install command runs non-destructively in host and reports asset guidance', ({ browserName }) => {
    test.skip(browserName !== 'chromium', 'CLI verification runs once');

    const output = artisan('content-inertia-vue:install', '--no-interaction');

    expect(output).toContain('Add to resources/css/app.css:');
    expect(output).toContain('resolveContentPage');
    expect(output).toContain('@studeo/vue-ui');
    expect(output).toContain('@studeo/content-inertia-vue');
    expect(output).toContain('Next: build assets');
});
