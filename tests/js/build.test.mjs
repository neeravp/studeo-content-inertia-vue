// @vitest-environment node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { beforeAll, expect, test } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const fresh = 'build/dist-check';

function filesOf(folder) {
    const base = path.join(root, folder);

    return fs.readdirSync(base, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.relative(base, path.join(entry.parentPath, entry.name)))
        .sort();
}

beforeAll(() => {
    fs.rmSync(path.join(root, fresh), { recursive: true, force: true });
    execFileSync('node', ['bin/build.mjs', fresh], { cwd: root, stdio: 'pipe' });
}, 120000);

test('build emits JS bundle and TypeScript declaration files', () => {
    const files = filesOf(fresh);
    const expectedDeclarations = [
        'index.js',
        'index.d.ts',
        'types.d.ts',
        path.join('client', 'createContentClient.d.ts'),
        path.join('composables', 'contentContext.d.ts'),
        path.join('composables', 'listItemTree.d.ts'),
        path.join('components', 'ContentSanitizedHtml.d.ts'),
        path.join('components', 'ContentDocument.vue.d.ts'),
        path.join('components', 'ContentDraftBar.vue.d.ts'),
        path.join('components', 'ContentSection.vue.d.ts'),
        path.join('components', 'ContentArticle.vue.d.ts'),
        path.join('components', 'ContentSlot.vue.d.ts'),
        path.join('components', 'ContentStructuralInspectorDrawer.vue.d.ts'),
        path.join('components', 'ContentBlock.vue.d.ts'),
        path.join('components', 'ContentText.vue.d.ts'),
        path.join('components', 'ContentInlineText.vue.d.ts'),
        path.join('components', 'ContentList.vue.d.ts'),
        path.join('components', 'ContentListItems.vue.d.ts'),
        path.join('components', 'ContentImage.vue.d.ts'),
        path.join('components', 'ContentFocalPicker.vue.d.ts'),
        path.join('components', 'ContentInspectorDrawer.vue.d.ts'),
        path.join('components', 'inspector', 'InspectorImageFields.vue.d.ts'),
        path.join('components', 'inspector', 'InspectorListItems.vue.d.ts'),
        path.join('components', 'ContentLightboxDialog.vue.d.ts'),
        path.join('components', 'ContentCta.vue.d.ts'),
        path.join('components', 'ContentEmbed.vue.d.ts'),
        path.join('Pages', 'Content', 'EditorShowcase.vue.d.ts'),
        path.join('Pages', 'Content', 'Gallery.vue.d.ts'),
        path.join('Pages', 'Content', 'Showcase.vue.d.ts'),
    ];

    for (const file of expectedDeclarations) {
        expect(files).toContain(file);
    }
});

test('dist bundle keeps vue, @inertiajs/vue3, and @studeo/vue-ui strictly external (Option P1)', () => {
    const bundle = fs.readFileSync(path.join(root, fresh, 'index.js'), 'utf8');

    expect(bundle).toMatch(/from\s+["']vue["']/);
    expect(bundle).toMatch(/from\s+["']@inertiajs\/vue3["']/);
    expect(bundle).toMatch(/from\s+["']@studeo\/vue-ui["']/);
    expect(bundle).not.toContain('__v_isVNode');
    expect(bundle).not.toContain('createInertiaApp');
    expect(bundle).not.toContain('data-studeo-heading');
});

test('committed dist matches a clean rebuild byte-for-byte', () => {
    expect(filesOf('dist')).toEqual(filesOf(fresh));

    for (const file of filesOf(fresh)) {
        const committed = fs.readFileSync(path.join(root, 'dist', file), 'utf8');
        expect(committed, file).toBe(fs.readFileSync(path.join(root, fresh, file), 'utf8'));
    }
});
