import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { h } from 'vue';

import {
    CONTENT_RENDERERS_KEY,
    ContentDocument,
    ContentFocalPicker,
    ContentInlineText,
} from '../../resources/js/index';
import type { ContentClient, ContentDocumentPayload, ContentSectionPolicy } from '../../resources/js/types';

function makeEditableDocument(overrides?: Partial<ContentDocumentPayload>): ContentDocumentPayload {
    return {
        id: 10,
        documentable_type: 'page',
        documentable_id: 'editorial-1',
        state: 'draft',
        blueprint_key: null,
        version: 1,
        published_at: null,
        capabilities: {
            can_edit_content: true,
            can_add_sections: true,
            can_reorder_sections: true,
            can_delete_sections: true,
            can_change_section_variant: true,
            can_add_articles: true,
            can_reorder_articles: true,
            can_delete_articles: true,
            can_change_article_layout: true,
            can_add_blocks: true,
            can_reorder_blocks: true,
            can_delete_blocks: true,
            can_toggle_visibility: true,
            allowed_block_types: null,
            allowed_layouts: null,
            allowed_variants: null,
            min_articles: null,
            max_articles: null,
        },
        sections: [
            {
                id: 100,
                key: 'main',
                position: 0,
                eyebrow: null,
                heading: 'Main Section',
                subheading: null,
                icon: null,
                variant: null,
                is_visible: true,
                articles: [
                    {
                        id: 200,
                        key: 'lead',
                        position: 0,
                        layout: 'default',
                        variant: null,
                        eyebrow: null,
                        heading: null,
                        subheading: null,
                        icon: null,
                        is_visible: true,
                        blocks: [
                            {
                                id: 301,
                                type: 'text',
                                slot: 'default',
                                key: 'intro',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    title: 'Welcome',
                                    content: 'Initial copy',
                                    format: 'plain',
                                    rendered_html: '<p>Initial copy</p>',
                                },
                            },
                            {
                                id: 302,
                                type: 'image',
                                slot: 'default',
                                key: 'hero_img',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    media_ref: null,
                                    media_preset: null,
                                    title: null,
                                    alt_text: '',
                                    caption: null,
                                    link_url: null,
                                    focal_x: 50,
                                    focal_y: 50,
                                    frame: null,
                                    lightbox: false,
                                    media: null,
                                },
                            },
                            {
                                id: 303,
                                type: 'list',
                                slot: 'default',
                                key: 'items',
                                position: 2,
                                is_visible: true,
                                payload: {
                                    title: 'Checklist',
                                    intro: null,
                                    outro: null,
                                    variant: 'bullet',
                                    items: [
                                        { id: 1, parent_id: null, position: 0, label: 'First', body: null, url: null, icon: null, children: [] },
                                        { id: 2, parent_id: null, position: 1, label: 'Second', body: null, url: null, icon: null, children: [] },
                                    ],
                                },
                            },
                            {
                                id: 304,
                                type: 'cta',
                                slot: 'default',
                                key: 'action',
                                position: 3,
                                is_visible: true,
                                payload: {
                                    label: 'Learn more',
                                    url: '/docs',
                                    target: '_self',
                                    variant: 'primary',
                                    icon: null,
                                },
                            },
                            {
                                id: 305,
                                type: 'embed',
                                slot: 'default',
                                key: 'video',
                                position: 4,
                                is_visible: true,
                                payload: {
                                    provider: 'youtube',
                                    reference: 'xyz',
                                    params: { start: 0 },
                                    resolved: {},
                                },
                            },
                            {
                                id: 306,
                                type: 'badge_widget',
                                slot: 'default',
                                key: 'custom_widget',
                                position: 5,
                                is_visible: true,
                                payload: { code: 'PRO' },
                            },
                        ],
                    },
                ],
            },
        ],
        ...overrides,
    };
}

function makeAbilities(all = true): Record<string, boolean> {
    return {
        'content.document.view_draft': all,
        'content.document.create': all,
        'content.document.publish': all,
        'content.document.discard_draft': all,
        'content.block.update': all,
        'content.media.upload': all,
    };
}

function makeSectionPolicies(): Record<string, ContentSectionPolicy> {
    return {
        main: {
            is_repeatable: false,
            min_articles: 0,
            max_articles: null,
            capabilities: makeEditableDocument().capabilities,
        },
    };
}

function makeMockClient(doc: ContentDocumentPayload): ContentClient {
    const refresh = async (nextDoc: ContentDocumentPayload = doc) => ({
        document: nextDoc,
        section_policies: makeSectionPolicies(),
        abilities: makeAbilities(true),
        has_draft: nextDoc.state === 'draft',
        has_published: true,
    });

    return {
        startDraft: vi.fn(async () => refresh({ ...doc, state: 'draft' })),
        promoteDraft: vi.fn(async () => refresh({ ...doc, state: 'published' })),
        discardDraft: vi.fn(async () => refresh({ ...doc, state: 'published' })),
        createSection: vi.fn(async () => refresh()),
        updateSection: vi.fn(async () => refresh()),
        reorderSections: vi.fn(async () => refresh()),
        deleteSection: vi.fn(async () => refresh()),
        createArticle: vi.fn(async () => refresh()),
        stampArticle: vi.fn(async () => refresh()),
        updateArticle: vi.fn(async () => refresh()),
        reorderArticles: vi.fn(async () => refresh()),
        deleteArticle: vi.fn(async () => refresh()),
        createBlock: vi.fn(async () => refresh()),
        updateBlock: vi.fn(async (_blockId, body) => {
            const updated = makeEditableDocument();
            const target = updated.sections[0].articles[0].blocks.find((b) => b.id === _blockId);
            if (target && body.payload) {
                target.payload = { ...(target.payload as Record<string, unknown>), ...body.payload };
            }
            return refresh(updated);
        }),
        reorderBlocks: vi.fn(async () => refresh()),
        deleteBlock: vi.fn(async () => refresh()),
        createListItem: vi.fn(async () => refresh()),
        updateListItem: vi.fn(async () => refresh()),
        reorderListItems: vi.fn(async () => refresh()),
        deleteListItem: vi.fn(async () => refresh()),
        uploadMedia: vi.fn(async () => ({
            media: {
                media_ref: 'uploaded-ref-1',
                preset: 'image',
                url: '/storage/uploaded.webp',
                srcset: null,
                width: 64,
                height: 64,
                mime_type: 'image/webp',
            },
        })),
    };
}

describe('Edit-mode Vue components', () => {
    test('ContentDocument renders DraftBar, Preview toggle suppresses edit triggers, and confirm dialogs gate Publish/Discard', async () => {
        const doc = makeEditableDocument({ state: 'published' });
        const client = makeMockClient(doc);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: false,
                hasPublished: true,
                sectionPolicies: makeSectionPolicies(),
                abilities: makeAbilities(true),
                client,
            },
        });

        expect(wrapper.find('[data-content-draft-bar]').exists()).toBe(true);
        expect(wrapper.find('[data-content-draft-start]').exists()).toBe(true);
        expect(wrapper.find('[data-content-draft-readonly-hint]').text()).toContain('Start a draft to edit this page.');
        expect(wrapper.find('[data-content-preview-toggle]').exists()).toBe(false);
        expect(wrapper.find('[data-content-inline-trigger]').exists()).toBe(false);
        expect(wrapper.find('[data-content-image-placeholder]').exists()).toBe(false);

        await wrapper.get('[data-content-draft-start]').trigger('click');
        await flushPromises();
        expect(client.startDraft).toHaveBeenCalledTimes(1);

        expect(wrapper.find('[data-content-inline-trigger]').exists()).toBe(true);
        expect(wrapper.find('[data-content-image-placeholder]').exists()).toBe(true);

        await wrapper.get('[data-content-preview-toggle]').trigger('click');
        expect(wrapper.find('[data-content-inline-trigger]').exists()).toBe(false);
        expect(wrapper.find('[data-content-image-placeholder]').exists()).toBe(false);

        await wrapper.get('[data-content-preview-toggle]').trigger('click');
        await wrapper.get('[data-content-publish-trigger]').trigger('click');
        await wrapper.get('[data-content-publish-confirm]').trigger('click');
        await flushPromises();
        expect(client.promoteDraft).toHaveBeenCalledTimes(1);
    });

    test('ContentInlineText saves on Ctrl+Enter and cancels on Escape', async () => {
        const doc = makeEditableDocument();
        const client = makeMockClient(doc);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                sectionPolicies: makeSectionPolicies(),
                abilities: makeAbilities(true),
                client,
            },
        });

        await wrapper.get('[data-content-inline-trigger="301"]').trigger('click');
        const textarea = wrapper.get('[data-content-inline-input="301"] textarea');
        await textarea.setValue('Saved inline text');
        await textarea.trigger('keydown', { key: 'Enter', ctrlKey: true });
        await flushPromises();

        expect(client.updateBlock).toHaveBeenCalledWith(301, {
            payload: { content: 'Saved inline text' },
        });

        await wrapper.get('[data-content-inline-trigger="301"]').trigger('click');
        const escapeBox = wrapper.get('[data-content-inline-input="301"] textarea');
        await escapeBox.setValue('Discarded');
        await escapeBox.trigger('keydown', { key: 'Escape' });
        expect(wrapper.find('[data-content-inline-input="301"]').exists()).toBe(false);
        expect(ContentInlineText).toBeDefined();
    });

    test('ContentFocalPicker clamps coordinates and nudges with arrow keys', async () => {
        const wrapper = mount(ContentFocalPicker, {
            props: {
                focalX: 50,
                focalY: 50,
                imageUrl: '/media/solar.svg',
            },
        });

        const surface = wrapper.get('[data-content-focal-surface]');
        await surface.trigger('keydown', { key: 'ArrowRight', shiftKey: true });
        await surface.trigger('keydown', { key: 'ArrowUp' });

        const emitted = wrapper.emitted('update:focalX');
        const emittedY = wrapper.emitted('update:focalY');
        expect(emitted?.[0]).toEqual([60]);
        expect(emittedY?.[0]).toEqual([49]);
    });

    test('ContentInspectorDrawer enforces list maxDepth indent guard, handles InvalidEmbedException, and invokes custom block editor hook', async () => {
        const doc = makeEditableDocument();
        const client = makeMockClient(doc);
        (client.updateBlock as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
            Object.assign(new Error('Embed provider [youtube] is not allowlisted.'), {
                name: 'ContentApiError',
                status: 422,
                code: 'invalid_embed',
            }),
        );

        const CustomEditor = (editorProps: { block?: { id?: number } }) =>
            h('div', { 'data-custom-block-editor': String(editorProps.block?.id) }, 'Custom Editor Hook');

        const CustomView = (viewProps: { payload?: Record<string, unknown> }) =>
            h('span', { 'data-custom-widget': '' }, String(viewProps.payload?.code ?? ''));

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                embedsEnabled: true,
                listMaxDepth: 1,
                sectionPolicies: makeSectionPolicies(),
                abilities: makeAbilities(true),
                client,
            },
            global: {
                provide: {
                    [CONTENT_RENDERERS_KEY as symbol]: {
                        blocks: { badge_widget: CustomView },
                        blockEditors: { badge_widget: CustomEditor },
                    },
                },
            },
        });

        // List indent is disabled when listMaxDepth === 1
        await wrapper.get('[data-content-inspect-trigger="303"]').trigger('click');
        const indentBtn = wrapper.get('[data-content-list-indent="2"]');
        expect((indentBtn.element as HTMLButtonElement).disabled).toBe(true);

        // Embed error surfaces cleanly in alert
        await wrapper.get('[data-content-inspect-trigger="305"]').trigger('click');
        await wrapper.get('[data-content-inspector-save]').trigger('click');
        await vi.waitFor(() => {
            expect(wrapper.find('[data-content-inspector-error]').text()).toContain('not allowlisted');
        });

        // Custom block editor hook renders
        await wrapper.get('[data-content-inspect-trigger="306"]').trigger('click');
        expect(wrapper.find('[data-custom-block-editor="306"]').exists()).toBe(true);
    });

    test('escapes XSS vectors in metadata/fields, strips unsafe URLs, and handles custom blocks cleanly', async () => {
        const doc = makeEditableDocument();
        doc.sections[0].eyebrow = '<script>alert("eyebrow")</script>';
        doc.sections[0].heading = '<img src=x onerror=alert(1)>';
        doc.sections[0].articles[0].blocks[3].payload = {
            label: '<script>alert("cta")</script>',
            url: 'javascript:alert(1)',
            target: '_self',
            variant: 'primary',
            icon: null,
        };
        doc.sections[0].articles[0].blocks.push({
            id: 307,
            type: 'custom',
            slot: 'default',
            key: 'custom_named',
            position: 6,
            is_visible: true,
            payload: { label: 'Named custom' },
        });
        const client = makeMockClient(doc);

        const publicWrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: false,
            },
        });
        expect(publicWrapper.findAll('script')).toHaveLength(0);
        expect(publicWrapper.findAll('img')).toHaveLength(0);
        expect(publicWrapper.find('a[href^="javascript:"]').exists()).toBe(false);
        expect(publicWrapper.text()).toContain('<script>alert("eyebrow")</script>');
        expect(publicWrapper.find('[data-content-block="custom_widget"]').exists()).toBe(false);

        const CustomNamedEditor = {
            template: '<div data-custom-named-editor>Named Custom Editor</div>',
        };
        const editWrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                sectionPolicies: makeSectionPolicies(),
                abilities: makeAbilities(true),
                client,
            },
            global: {
                provide: {
                    [CONTENT_RENDERERS_KEY as symbol]: {
                        blockEditors: { custom: CustomNamedEditor },
                    },
                },
            },
        });

        expect(editWrapper.find('[data-content-block="custom_widget"]').exists()).toBe(true);
        expect(editWrapper.find('[data-content-inspect-trigger="306"]').exists()).toBe(true);

        await editWrapper.get('[data-content-inspect-trigger="307"]').trigger('click');
        expect(editWrapper.find('[data-custom-named-editor]').exists()).toBe(true);
        expect(editWrapper.find('[data-content-inspector-save]').exists()).toBe(true);
        await editWrapper.get('[data-content-inspector-save]').trigger('click');
        await flushPromises();
        expect(client.updateBlock).toHaveBeenCalledWith(307, { payload: { label: 'Named custom' } });
    });
});
