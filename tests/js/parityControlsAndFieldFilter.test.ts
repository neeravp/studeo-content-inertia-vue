import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';

import { ContentDocument, canCreateListItem } from '../../resources/js/index';
import type {
    ContentCapabilitiesPayload,
    ContentClient,
    ContentDocumentPayload,
    ContentEditableFieldsMap,
    ContentSectionPolicy,
} from '../../resources/js/types';

function makeCapabilities(overrides?: Partial<ContentCapabilitiesPayload>): ContentCapabilitiesPayload {
    return {
        can_edit_content: true,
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

function makeParityDoc(overrides?: Partial<ContentDocumentPayload>): ContentDocumentPayload {
    const lockedCaps = makeCapabilities({ can_toggle_visibility: false });

    return {
        id: 50,
        documentable_type: 'page',
        documentable_id: 'parity-doc',
        state: 'draft',
        blueprint_key: 'test.restricted',
        version: 1,
        published_at: null,
        capabilities: lockedCaps,
        sections: [
            {
                id: 501,
                key: 'hero',
                position: 0,
                eyebrow: null,
                heading: null,
                subheading: null,
                icon: null,
                variant: null,
                is_visible: true,
                articles: [
                    {
                        id: 601,
                        key: 'main',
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
                                id: 701,
                                type: 'text',
                                slot: 'default',
                                key: 'headline',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    title: 'Locked Title',
                                    content: 'Initial copy',
                                    format: 'plain',
                                    rendered_html: '<p>Initial copy</p>',
                                },
                            },
                            {
                                id: 702,
                                type: 'image',
                                slot: 'default',
                                key: 'visual',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    media_ref: 'img-1',
                                    media_preset: 'hero',
                                    title: 'Locked Image Title',
                                    alt_text: 'Initial alt',
                                    caption: 'Locked caption',
                                    link_url: '/locked',
                                    focal_x: 50,
                                    focal_y: 50,
                                    frame: 'rounded',
                                    lightbox: false,
                                    media: {
                                        media_ref: 'img-1',
                                        preset: 'hero',
                                        url: '/media/hero.svg',
                                        srcset: null,
                                        width: 800,
                                        height: 600,
                                        mime_type: 'image/svg+xml',
                                    },
                                },
                            },
                            {
                                id: 703,
                                type: 'cta',
                                slot: 'default',
                                key: 'action',
                                position: 2,
                                is_visible: true,
                                payload: {
                                    label: 'Start',
                                    url: '/start',
                                    target: '_self',
                                    variant: 'primary',
                                    icon: 'arrow-right',
                                },
                            },
                            {
                                id: 704,
                                type: 'list',
                                slot: 'default',
                                key: 'highlights',
                                position: 3,
                                is_visible: true,
                                payload: {
                                    title: 'Highlights',
                                    intro: 'Locked intro',
                                    outro: 'Locked outro',
                                    variant: 'bullet',
                                    items: [
                                        {
                                            id: 11,
                                            parent_id: null,
                                            position: 0,
                                            label: 'One',
                                            body: 'First body',
                                            url: null,
                                            icon: null,
                                            children: [],
                                        },
                                    ],
                                },
                            },
                            {
                                id: 705,
                                type: 'text',
                                slot: 'default',
                                key: 'locked_text',
                                position: 4,
                                is_visible: true,
                                payload: {
                                    title: 'Title Only',
                                    content: 'Read-only inline content',
                                    format: 'plain',
                                    rendered_html: '<p>Read-only inline content</p>',
                                },
                            },
                        ],
                    },
                ],
            },
            {
                id: 502,
                key: 'about',
                position: 1,
                eyebrow: 'About',
                heading: 'About heading',
                subheading: null,
                icon: null,
                variant: null,
                is_visible: true,
                articles: [
                    {
                        id: 602,
                        key: 'body',
                        position: 0,
                        layout: 'default',
                        variant: null,
                        eyebrow: null,
                        heading: 'Body heading',
                        subheading: null,
                        icon: null,
                        is_visible: true,
                        blocks: [],
                    },
                ],
            },
        ],
        ...overrides,
    };
}

function makePolicies(): Record<string, ContentSectionPolicy> {
    const lockedCaps = makeCapabilities({ can_toggle_visibility: false });

    return {
        hero: { is_repeatable: false, min_articles: 0, max_articles: null, capabilities: lockedCaps },
        about: { is_repeatable: false, min_articles: 0, max_articles: null, capabilities: lockedCaps },
    };
}

function makeEditableFields(): ContentEditableFieldsMap {
    return {
        sections: {
            501: [],
            502: ['eyebrow', 'heading'],
        },
        articles: {
            601: [],
            602: ['heading'],
        },
        blocks: {
            701: ['content'],
            702: ['media_ref', 'alt_text', 'focal_x'],
            703: ['label', 'url'],
            704: ['title', 'items.body', 'items.icon'],
            705: ['title'],
        },
        list_items: {
            704: ['body', 'icon'],
        },
    };
}

function makeClient(
    doc: ContentDocumentPayload,
    policies: Record<string, ContentSectionPolicy>,
    editableFields: ContentEditableFieldsMap,
): ContentClient {
    const refresh = (nextDoc = doc) => ({
        document: nextDoc,
        section_policies: policies,
        editable_fields: editableFields,
        abilities: makeAbilities(),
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
        updateBlock: vi.fn(async () => refresh()),
        reorderBlocks: vi.fn(async () => refresh()),
        deleteBlock: vi.fn(async () => refresh()),
        createListItem: vi.fn(async () => refresh()),
        updateListItem: vi.fn(async () => refresh()),
        reorderListItems: vi.fn(async () => refresh()),
        deleteListItem: vi.fn(async () => refresh()),
        uploadMedia: vi.fn(async () => ({
            media: {
                media_ref: 'img-2',
                preset: 'hero',
                url: '/media/new.webp',
                srcset: null,
                width: 100,
                height: 100,
                mime_type: 'image/webp',
            },
        })),
    };
}

describe('Parity controls, visibility gating, and blueprint field filtering', () => {
    test('gates published documents as read-only with Start Draft hint until draft is opened', async () => {
        const doc = makeParityDoc({ state: 'published' });
        const policies = makePolicies();
        const editableFields = makeEditableFields();
        const client = makeClient(doc, policies, editableFields);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: false,
                hasPublished: true,
                sectionPolicies: policies,
                editableFields,
                abilities: makeAbilities(),
                client,
            },
        });

        expect(wrapper.find('[data-content-draft-readonly-hint]').text()).toContain('Start a draft to edit this page.');
        expect(wrapper.find('[data-content-preview-toggle]').exists()).toBe(false);
        expect(wrapper.find('[data-content-inline-trigger]').exists()).toBe(false);
        expect(wrapper.find('[data-content-inspect-trigger]').exists()).toBe(false);
        expect(wrapper.find('[data-content-section-controls]').exists()).toBe(false);
        expect(wrapper.find('[data-content-article-controls]').exists()).toBe(false);
        expect(wrapper.find('[data-content-block-controls]').exists()).toBe(false);

        await wrapper.get('[data-content-draft-start]').trigger('click');
        await flushPromises();

        expect(wrapper.find('[data-content-draft-readonly-hint]').exists()).toBe(false);
        expect(wrapper.find('[data-content-preview-toggle]').exists()).toBe(true);
        expect(wrapper.find('[data-content-inline-trigger="701"]').exists()).toBe(true);
    });

    test('suppresses visibility toggles, zero-control bars, and empty section/article containers while keeping hidden badges', () => {
        const doc = makeParityDoc();
        const policies = makePolicies();
        const editableFields = makeEditableFields();
        const client = makeClient(doc, policies, editableFields);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                hideEmptySectionControls: true,
                hideEmptyArticleControls: true,
                sectionPolicies: policies,
                editableFields,
                abilities: makeAbilities(),
                client,
            },
        });

        // Section hero (501) and article main (601) are visible, empty, and have 0 editable fields -> bars suppressed
        const heroSection = wrapper.get('[data-content-section="hero"]');
        expect(heroSection.find('[data-content-section-controls]').exists()).toBe(false);
        expect(heroSection.find('[data-content-article="main"] [data-content-article-controls]').exists()).toBe(false);

        // Section about (502) and article body (602) have editable fields, so Edit shows while Hide/Show does not
        const aboutSection = wrapper.get('[data-content-section="about"]');
        expect(aboutSection.find('[data-content-section-controls]').exists()).toBe(true);
        expect(aboutSection.find('[data-content-edit-section]').exists()).toBe(true);
        expect(aboutSection.find('[data-content-toggle-section-visibility]').exists()).toBe(false);
        expect(aboutSection.find('[data-content-edit-article]').exists()).toBe(true);
        expect(aboutSection.find('[data-content-toggle-article-visibility]').exists()).toBe(false);

        // Blocks do not show Hide/Show or empty block control strip when can_toggle_visibility is false
        expect(wrapper.find('[data-content-toggle-block-visibility]').exists()).toBe(false);
        expect(wrapper.find('[data-content-block-controls]').exists()).toBe(false);

        // A hidden empty section still renders its controls + Hidden badge
        const hiddenHeroDoc = makeParityDoc();
        hiddenHeroDoc.sections[0].is_visible = false;
        const hiddenWrapper = mount(ContentDocument, {
            props: {
                document: hiddenHeroDoc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                hideEmptySectionControls: true,
                sectionPolicies: policies,
                editableFields,
                abilities: makeAbilities(),
                client,
            },
        });
        expect(hiddenWrapper.get('[data-content-section="hero"]').find('[data-content-section-hidden-badge]').exists()).toBe(true);
    });

    test('filters structural, inline text, image, CTA, and list inspector UI fields and outgoing payloads', async () => {
        const doc = makeParityDoc();
        const policies = makePolicies();
        const editableFields = makeEditableFields();
        const client = makeClient(doc, policies, editableFields);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                sectionPolicies: policies,
                editableFields,
                abilities: makeAbilities(),
                client,
            },
        });

        // Inline text block 705 disallows 'content' (allows only 'title'), so Edit text is hidden while Inspect remains
        expect(wrapper.find('[data-content-inline-trigger="705"]').exists()).toBe(false);
        expect(wrapper.find('[data-content-inspect-trigger="705"]').exists()).toBe(true);

        // Inline text block 701 allows only 'content', so Edit title & format is hidden in inline edit mode
        await wrapper.get('[data-content-inline-trigger="701"]').trigger('click');
        expect(wrapper.find('[data-content-inline-input="701"] [data-content-inspect-trigger="701"]').exists()).toBe(false);

        // Structural drawer on section 502 renders eyebrow + heading only, omits subheading/icon/variant/is_visible, and filters payload
        await wrapper.get('[data-content-section="about"] [data-content-edit-section]').trigger('click');
        const structuralDrawer = wrapper.get('[data-content-structural-drawer]');
        expect(structuralDrawer.find('[data-content-structural-eyebrow]').exists()).toBe(true);
        expect(structuralDrawer.find('[data-content-structural-heading]').exists()).toBe(true);
        expect(structuralDrawer.find('[data-content-structural-subheading]').exists()).toBe(false);
        expect(structuralDrawer.find('[data-content-structural-icon]').exists()).toBe(false);
        expect(structuralDrawer.find('[data-content-structural-variant]').exists()).toBe(false);
        expect(structuralDrawer.find('[data-content-structural-visible]').exists()).toBe(false);

        await structuralDrawer.get('[data-content-structural-heading]').setValue('Updated About');
        await structuralDrawer.get('[data-content-structural-save]').trigger('click');
        await flushPromises();
        expect(client.updateSection).toHaveBeenCalledWith(502, {
            eyebrow: 'About',
            heading: 'Updated About',
        });

        // Image block 702 allows only media_ref, alt_text, focal_x -> Focal Y input is hidden and payload excludes locked keys
        await wrapper.get('[data-content-inspect-trigger="702"]').trigger('click');
        let drawer = wrapper.get('[data-content-inspector-drawer]');
        expect(drawer.find('[data-content-image-upload]').exists()).toBe(true);
        expect(drawer.find('[data-content-image-alt]').exists()).toBe(true);
        expect(drawer.find('[data-content-focal-x]').exists()).toBe(true);
        expect(drawer.find('[data-content-focal-y]').exists()).toBe(false);
        expect(drawer.text()).not.toContain('Caption');
        expect(drawer.text()).not.toContain('Open in lightbox dialog');

        await drawer.get('input[data-content-image-alt]').setValue('Updated Alt');
        await drawer.get('[data-content-inspector-save]').trigger('click');
        await flushPromises();
        expect(client.updateBlock).toHaveBeenLastCalledWith(702, {
            payload: {
                media_ref: 'img-1',
                alt_text: 'Updated Alt',
                focal_x: 50,
            },
        });

        // CTA block 703 allows only label & url -> payload drops target, variant, icon
        await wrapper.get('[data-content-inspect-trigger="703"]').trigger('click');
        drawer = wrapper.get('[data-content-inspector-drawer]');
        expect(drawer.text()).not.toContain('Target');
        expect(drawer.text()).not.toContain('Variant');
        expect(drawer.text()).not.toContain('Icon');
        await drawer.get('[data-content-inspector-save]').trigger('click');
        await flushPromises();
        expect(client.updateBlock).toHaveBeenLastCalledWith(703, {
            payload: {
                label: 'Start',
                url: '/start',
            },
        });

        // List block 704 allows block title only and item body + icon (no label/url)
        await wrapper.get('[data-content-inspect-trigger="704"]').trigger('click');
        drawer = wrapper.get('[data-content-inspector-drawer]');
        expect(drawer.find('[data-content-list-new-label]').exists()).toBe(false);
        expect(drawer.find('[data-content-list-new-url]').exists()).toBe(false);
        expect(drawer.find('[data-content-list-new-body]').exists()).toBe(true);
        expect(drawer.find('[data-content-list-new-icon]').exists()).toBe(true);

        await drawer.get('input[data-content-list-new-body]').setValue('Added body');
        await drawer.get('input[data-content-list-new-icon]').setValue('star');
        await drawer.get('[data-content-list-add]').trigger('click');
        await flushPromises();
        expect(client.createListItem).toHaveBeenCalledWith(704, {
            body: 'Added body',
            icon: 'star',
        });

        expect(canCreateListItem({ label: '', body: 'Only body' }, ['body'])).toBe(true);
        expect(canCreateListItem({ label: '', body: '   ' }, ['body'])).toBe(false);
    });
});
