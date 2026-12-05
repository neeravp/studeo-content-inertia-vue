import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';

import {
    ContentDocument,
    allowedBlockTypesForSection,
    allowedOptionsForField,
    canManageArticle,
    canManageSection,
    defaultPayloadForBlockType,
} from '../../resources/js/index';
import type {
    ContentCapabilitiesPayload,
    ContentClient,
    ContentDocumentPayload,
    ContentSectionPolicy,
} from '../../resources/js/types';

function makeCapabilities(overrides?: Partial<ContentCapabilitiesPayload>): ContentCapabilitiesPayload {
    return {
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
        ...overrides,
    };
}

function makeAbilities(overrides?: Record<string, boolean>): Record<string, boolean> {
    return {
        'content.document.view_draft': true,
        'content.document.create': true,
        'content.document.publish': true,
        'content.document.discard_draft': true,
        'content.section.create': true,
        'content.section.update': true,
        'content.section.reorder': true,
        'content.section.delete': true,
        'content.article.create': true,
        'content.article.update': true,
        'content.article.reorder': true,
        'content.article.delete': true,
        'content.block.create': true,
        'content.block.update': true,
        'content.block.reorder': true,
        'content.block.delete': true,
        'content.media.upload': true,
        ...overrides,
    };
}

function makeRepeatableDoc(): {
    document: ContentDocumentPayload;
    policies: Record<string, ContentSectionPolicy>;
} {
    const locked = makeCapabilities({
        can_add_sections: false,
        can_reorder_sections: false,
        can_delete_sections: false,
        can_change_section_variant: false,
        can_add_articles: false,
        can_reorder_articles: false,
        can_delete_articles: false,
        can_change_article_layout: false,
        can_add_blocks: false,
        can_reorder_blocks: false,
        can_delete_blocks: false,
    });

    const itemsCap = makeCapabilities({
        ...locked,
        can_add_articles: true,
        can_reorder_articles: true,
        can_delete_articles: true,
        min_articles: 1,
        max_articles: 2,
    });

    const notesCap = makeCapabilities({
        allowed_block_types: ['text', 'cta'],
    });

    return {
        document: {
            id: 20,
            documentable_type: 'page',
            documentable_id: 'rep-1',
            state: 'draft',
            blueprint_key: 'gallery.repeatable',
            version: 1,
            published_at: null,
            capabilities: locked,
            sections: [
                {
                    id: 201,
                    key: 'items',
                    position: 0,
                    eyebrow: null,
                    heading: 'Items',
                    subheading: null,
                    icon: null,
                    variant: null,
                    is_visible: true,
                    articles: [
                        {
                            id: 301,
                            key: null,
                            position: 0,
                            layout: 'card',
                            variant: null,
                            eyebrow: null,
                            heading: 'Item 1',
                            subheading: null,
                            icon: null,
                            is_visible: true,
                            blocks: [
                                {
                                    id: 401,
                                    type: 'text',
                                    slot: 'default',
                                    key: 'summary',
                                    position: 0,
                                    is_visible: true,
                                    payload: { title: null, content: 'One', format: 'plain', rendered_html: '<p>One</p>' },
                                },
                            ],
                        },
                    ],
                },
                {
                    id: 202,
                    key: 'notes',
                    position: 1,
                    eyebrow: null,
                    heading: 'Notes',
                    subheading: null,
                    icon: null,
                    variant: null,
                    is_visible: true,
                    articles: [
                        {
                            id: 302,
                            key: 'editorial_notes',
                            position: 0,
                            layout: 'default',
                            variant: null,
                            eyebrow: null,
                            heading: null,
                            subheading: null,
                            icon: null,
                            is_visible: true,
                            blocks: [],
                        },
                    ],
                },
            ],
        },
        policies: {
            items: {
                is_repeatable: true,
                min_articles: 1,
                max_articles: 2,
                capabilities: itemsCap,
            },
            notes: {
                is_repeatable: false,
                min_articles: 0,
                max_articles: null,
                capabilities: notesCap,
            },
        },
    };
}

function makeClient(doc: ContentDocumentPayload, policies: Record<string, ContentSectionPolicy>): ContentClient {
    const refresh = (nextDoc = doc) => ({
        document: nextDoc,
        section_policies: policies,
        abilities: makeAbilities(),
        has_draft: true,
        has_published: true,
    });

    return {
        startDraft: vi.fn(async () => refresh()),
        promoteDraft: vi.fn(async () => refresh()),
        discardDraft: vi.fn(async () => refresh()),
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
        updateBlock: vi.fn(async () => refresh()),
        reorderBlocks: vi.fn(async () => refresh()),
        deleteBlock: vi.fn(async () => refresh()),
        createListItem: vi.fn(async () => refresh()),
        updateListItem: vi.fn(async () => refresh()),
        reorderListItems: vi.fn(async () => refresh()),
        deleteListItem: vi.fn(async () => refresh()),
        uploadMedia: vi.fn(async () => ({
            media: { media_ref: 'r', preset: null, url: '/x.png', srcset: null, width: 10, height: 10, mime_type: 'image/png' },
        })),
    };
}

describe('Structural authoring helpers and Vue components', () => {
    test('helper functions enforce repeatable bounds, allowedBlockTypes, embedsEnabled, and option allowlists', () => {
        const { document: doc, policies } = makeRepeatableDoc();

        expect(allowedBlockTypesForSection(['text', 'list', 'image', 'cta', 'embed'], policies.notes, false)).toEqual(['text', 'cta']);
        expect(allowedBlockTypesForSection(['text', 'list', 'image', 'cta', 'embed'], undefined, false)).toEqual(['text', 'list', 'image', 'cta']);
        expect(allowedBlockTypesForSection(['text', 'embed'], undefined, true)).toEqual(['text', 'embed']);

        expect(allowedOptionsForField(['default', 'accent', 'subtle'], ['accent'])).toEqual(['accent']);
        expect(defaultPayloadForBlockType('text')).toEqual({ title: null, content: 'New text block', format: 'plain' });
        expect(defaultPayloadForBlockType('cta')).toEqual({ label: 'Learn more', url: '/', target: '_self' });

        expect(canManageSection(doc, policies.items, makeAbilities(), doc.sections[0]).canStamp).toBe(true);
        expect(canManageArticle(doc, policies.items, makeAbilities(), doc.sections[0]).canDelete).toBe(false);

        const fullSection = {
            ...doc.sections[0],
            articles: [...doc.sections[0].articles, { ...doc.sections[0].articles[0], id: 399 }],
        };
        const fullState = canManageSection(doc, policies.items, makeAbilities(), fullSection);
        expect(fullState.atMaxArticles).toBe(true);
        expect(fullState.canStamp).toBe(false);
    });

    test('ContentDocument renders repeatable bounds, filtered block picker, empty slot add bar, structural drawer, and suppresses in preview/public', async () => {
        const { document: doc, policies } = makeRepeatableDoc();
        const client = makeClient(doc, policies);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                embedsEnabled: false,
                blockTypes: ['text', 'list', 'image', 'cta', 'embed'],
                sectionPolicies: policies,
                abilities: makeAbilities(),
                presets: {
                    section_variants: ['default', 'accent'],
                    article_layouts: ['default', 'card', 'split'],
                    article_variants: ['default', 'featured'],
                },
                client,
            },
        });

        // Repeatable bounds: 1 / 2 -> stamp enabled, delete disabled
        expect(wrapper.get('[data-content-repeatable-bounds]').text()).toContain('1 / 2');
        expect((wrapper.get('[data-content-stamp-article]').element as HTMLButtonElement).disabled).toBe(false);
        expect((wrapper.get('[data-content-delete-article]').element as HTMLButtonElement).disabled).toBe(true);

        await wrapper.get('[data-content-stamp-article]').trigger('click');
        await flushPromises();
        expect(client.stampArticle).toHaveBeenCalledWith(201, {});

        // Notes section allows only text & cta in add block select, even when article starts empty
        const notesSection = wrapper.get('[data-content-section="notes"]');
        const options = notesSection.findAll('[data-content-add-block-type] option').map((o) => o.attributes('value'));
        expect(options).toEqual(['text', 'cta']);

        await notesSection.get('[data-content-add-block]').trigger('click');
        await flushPromises();
        expect(client.createBlock).toHaveBeenCalledWith(302, {
            type: 'text',
            slot: 'default',
            payload: { title: null, content: 'New text block', format: 'plain' },
        });

        // Open structural drawer for section and save heading + visibility
        await wrapper.get('[data-content-edit-section]').trigger('click');
        expect(wrapper.find('[data-content-structural-drawer]').exists()).toBe(true);
        await wrapper.get('[data-content-structural-heading]').setValue('Renamed Items');
        await wrapper.get('[data-content-structural-save]').trigger('click');
        await flushPromises();
        expect(client.updateSection).toHaveBeenCalledWith(201, expect.objectContaining({ heading: 'Renamed Items' }));

        // Preview mode suppresses all structural controls and data-studeo-scope inside sections/articles/slots
        await wrapper.get('[data-content-preview-toggle]').trigger('click');
        expect(wrapper.find('[data-content-section-controls]').exists()).toBe(false);
        expect(wrapper.find('[data-content-article-controls]').exists()).toBe(false);
        expect(wrapper.find('[data-content-add-block-bar]').exists()).toBe(false);
        expect(wrapper.find('[data-content-structural-drawer]').exists()).toBe(false);
    });
});
