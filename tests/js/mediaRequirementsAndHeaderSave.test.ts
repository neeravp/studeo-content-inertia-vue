import { StudeoFileInput } from '@studeo/vue-ui';
import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { h } from 'vue';

import {
    CONTENT_RENDERERS_KEY,
    ContentDocument,
    normalizeMediaRequirementsMap,
    resolveMediaRequirement,
} from '../../resources/js/index';
import type {
    ContentCapabilitiesPayload,
    ContentClient,
    ContentDocumentPayload,
    ContentMediaRequirementsMap,
    ContentSectionPolicy,
} from '../../resources/js/types';

function makeCapabilities(): ContentCapabilitiesPayload {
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
    };
}

function makeAbilities(): Record<string, boolean> {
    return {
        'content.document.view_draft': true,
        'content.document.create': true,
        'content.document.publish': true,
        'content.document.discard_draft': true,
        'content.block.update': true,
        'content.media.upload': true,
    };
}

function makePolicies(): Record<string, ContentSectionPolicy> {
    return {
        main: {
            is_repeatable: false,
            min_articles: 0,
            max_articles: null,
            capabilities: makeCapabilities(),
        },
    };
}

function makeDocument(): ContentDocumentPayload {
    return {
        id: 20,
        documentable_type: 'page',
        documentable_id: 'media-req-doc',
        state: 'draft',
        blueprint_key: null,
        version: 1,
        published_at: null,
        capabilities: makeCapabilities(),
        sections: [
            {
                id: 201,
                key: 'main',
                position: 0,
                eyebrow: null,
                heading: 'Main',
                subheading: null,
                icon: null,
                variant: null,
                is_visible: true,
                articles: [
                    {
                        id: 301,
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
                                id: 401,
                                type: 'image',
                                slot: 'default',
                                key: 'banner_img',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    media_ref: null,
                                    media_preset: 'banner',
                                    title: null,
                                    alt_text: 'Initial banner',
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
                                id: 402,
                                type: 'image',
                                slot: 'default',
                                key: 'default_img',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    media_ref: null,
                                    media_preset: null,
                                    title: null,
                                    alt_text: 'Default preset image',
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
                                id: 403,
                                type: 'cta',
                                slot: 'default',
                                key: 'primary_cta',
                                position: 2,
                                is_visible: true,
                                payload: {
                                    label: 'Explore',
                                    url: '/explore',
                                    target: '_self',
                                    variant: null,
                                    icon: null,
                                },
                            },
                            {
                                id: 404,
                                type: 'badge_widget',
                                slot: 'default',
                                key: 'registered_custom',
                                position: 3,
                                is_visible: true,
                                payload: { code: 'ALPHA' },
                            },
                            {
                                id: 405,
                                type: 'unregistered_widget',
                                slot: 'default',
                                key: 'readonly_custom',
                                position: 4,
                                is_visible: true,
                                payload: { raw: true },
                            },
                        ],
                    },
                ],
            },
        ],
    };
}

function makeMediaRequirements(): ContentMediaRequirementsMap {
    return {
        default: {
            max_bytes: 5 * 1024 * 1024,
            accept: 'image/jpeg,image/webp',
        },
        presets: {
            banner: {
                max_bytes: 20 * 1024 * 1024,
                accept: 'image/png,image/webp',
            },
            tiny: {
                max_bytes: 2048,
                accept: 'image/png',
            },
        },
    };
}

function makeClient(
    doc: ContentDocumentPayload,
    mediaRequirements: ContentMediaRequirementsMap,
): ContentClient {
    const refresh = (
        nextDoc: ContentDocumentPayload = doc,
        nextReqs: ContentMediaRequirementsMap = mediaRequirements,
    ) => ({
        document: nextDoc,
        section_policies: makePolicies(),
        abilities: makeAbilities(),
        media_requirements: nextReqs,
        has_draft: nextDoc.state === 'draft',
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
        updateBlock: vi.fn(async () => refresh(doc, {
            default: { max_bytes: 3 * 1024 * 1024, accept: 'image/avif' },
            presets: {
                ...mediaRequirements.presets,
                avatar: { max_bytes: 1024 * 1024, accept: 'image/jpeg' },
            },
        })),
        reorderBlocks: vi.fn(async () => refresh()),
        deleteBlock: vi.fn(async () => refresh()),
        createListItem: vi.fn(async () => refresh()),
        updateListItem: vi.fn(async () => refresh()),
        reorderListItems: vi.fn(async () => refresh()),
        deleteListItem: vi.fn(async () => refresh()),
        uploadMedia: vi.fn(async () => ({
            media: {
                media_ref: 'uploaded-ref-1',
                preset: 'banner',
                url: '/storage/banner.webp',
                srcset: null,
                width: 1280,
                height: 426,
                mime_type: 'image/webp',
            },
        })),
    };
}

describe('Per-preset media requirements and inspector header Save shortcut', () => {
    test('normalizes PHP-serialized media_requirements arrays and resolves preset/default/fallback requirements', () => {
        const normalizedEmpty = normalizeMediaRequirementsMap({
            default: null,
            presets: [] as unknown as Record<string, never>,
        });
        expect(normalizedEmpty).toEqual({ default: null, presets: {} });
        expect(resolveMediaRequirement(null, 'banner')).toEqual({
            maxBytes: 10240 * 1024,
            accept: 'image/*',
        });
    });

    test('InspectorImageFields passes preset, default, and fallback maxSize & accept to StudeoFileInput and updates via refresh', async () => {
        const doc = makeDocument();
        const reqs = makeMediaRequirements();
        const client = makeClient(doc, reqs);

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                uploadMaxKb: 4096,
                sectionPolicies: makePolicies(),
                abilities: makeAbilities(),
                mediaRequirements: reqs,
                client,
            },
        });

        // 1. Block 401 has media_preset = 'banner' -> resolves banner max_bytes & accept
        await wrapper.get('[data-content-inspect-trigger="401"]').trigger('click');
        let fileInput = wrapper.getComponent(StudeoFileInput);
        expect(fileInput.props('maxSize')).toBe(20 * 1024 * 1024);
        expect(fileInput.props('accept')).toBe('image/png,image/webp');

        // Changing media_preset input dynamically updates constraints
        const presetInput = wrapper.get('input[data-content-image-preset]');
        await presetInput.setValue('tiny');
        fileInput = wrapper.getComponent(StudeoFileInput);
        expect(fileInput.props('maxSize')).toBe(2048);
        expect(fileInput.props('accept')).toBe('image/png');

        // Unregistered preset falls back to uploadMaxKb * 1024 and 'image/*'
        await presetInput.setValue('unregistered-preset');
        fileInput = wrapper.getComponent(StudeoFileInput);
        expect(fileInput.props('maxSize')).toBe(4096 * 1024);
        expect(fileInput.props('accept')).toBe('image/*');

        // 2. Block 402 has null media_preset -> resolves mediaRequirements.default
        await wrapper.get('[data-content-inspect-trigger="402"]').trigger('click');
        fileInput = wrapper.getComponent(StudeoFileInput);
        expect(fileInput.props('maxSize')).toBe(5 * 1024 * 1024);
        expect(fileInput.props('accept')).toBe('image/jpeg,image/webp');

        // Saving updates media_requirements via applyRefresh
        await wrapper.get('[data-content-inspector-save]').trigger('click');
        await flushPromises();

        await wrapper.get('[data-content-inspect-trigger="402"]').trigger('click');
        fileInput = wrapper.getComponent(StudeoFileInput);
        expect(fileInput.props('maxSize')).toBe(3 * 1024 * 1024);
        expect(fileInput.props('accept')).toBe('image/avif');
    });

    test('ContentInspectorDrawer renders compact header Save shortcut for editable blocks and omits it for read-only custom blocks', async () => {
        const doc = makeDocument();
        const reqs = makeMediaRequirements();
        const client = makeClient(doc, reqs);

        const CustomEditor = (editorProps: { block?: { id?: number } }) =>
            h('div', { 'data-custom-block-editor': String(editorProps.block?.id) }, 'Custom Editor');

        const wrapper = mount(ContentDocument, {
            props: {
                document: doc,
                editable: true,
                hasDraft: true,
                hasPublished: true,
                sectionPolicies: makePolicies(),
                abilities: makeAbilities(),
                mediaRequirements: reqs,
                client,
            },
            global: {
                provide: {
                    [CONTENT_RENDERERS_KEY as symbol]: {
                        blockEditors: { badge_widget: CustomEditor },
                    },
                },
            },
        });

        // Built-in CTA block 403 renders header Save beside Close while keeping footer Save unique
        await wrapper.get('[data-content-inspect-trigger="403"]').trigger('click');
        expect(wrapper.findAll('[data-content-inspector-header-save]')).toHaveLength(1);
        expect(wrapper.findAll('[data-content-inspector-save]')).toHaveLength(1);
        expect(wrapper.find('[data-content-inspector-close]').exists()).toBe(true);

        await wrapper.get('[data-content-inspector-drawer]').get('input').setValue('Join now');
        await wrapper.get('[data-content-inspector-header-save]').trigger('click');
        await flushPromises();

        expect(client.updateBlock).toHaveBeenCalledWith(403, {
            payload: {
                label: 'Join now',
                url: '/explore',
                target: '_self',
                variant: null,
                icon: null,
            },
        });
        expect(wrapper.find('[data-content-inspector-drawer]').exists()).toBe(false);

        // Registered custom block editor 404 renders header Save shortcut
        await wrapper.get('[data-content-inspect-trigger="404"]').trigger('click');
        expect(wrapper.find('[data-content-inspector-header-save]').exists()).toBe(true);
        expect(wrapper.find('[data-content-inspector-save]').exists()).toBe(true);

        // Unregistered read-only custom block 405 omits both header Save and footer Save
        await wrapper.get('[data-content-inspect-trigger="405"]').trigger('click');
        expect(wrapper.find('[data-content-inspector-header-save]').exists()).toBe(false);
        expect(wrapper.find('[data-content-inspector-save]').exists()).toBe(false);
    });
});
