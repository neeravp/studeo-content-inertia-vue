import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { h } from 'vue';

import {
    CONTENT_RENDERERS_KEY,
    ContentArticle,
    ContentDocument,
    ContentSection,
    ContentSlot,
} from '../../resources/js/index';
import type { ContentDocumentPayload } from '../../resources/js/types';

function makeDocumentPayload(): ContentDocumentPayload {
    return {
        id: 1,
        documentable_type: 'page',
        documentable_id: '1',
        state: 'published',
        blueprint_key: 'fluxnrg.landing',
        version: 1,
        published_at: '2026-11-24T00:00:00Z',
        capabilities: {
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
        },
        sections: [
            {
                id: 1,
                key: 'hero',
                position: 0,
                eyebrow: 'Renewable',
                heading: 'Clean Power',
                subheading: 'At scale',
                icon: null,
                variant: 'dark',
                is_visible: true,
                articles: [
                    {
                        id: 11,
                        key: 'intro',
                        position: 0,
                        layout: 'split',
                        variant: 'featured',
                        eyebrow: null,
                        heading: 'Intro',
                        subheading: null,
                        icon: null,
                        is_visible: true,
                        blocks: [
                            {
                                id: 1,
                                type: 'text',
                                slot: 'main',
                                key: 'headline',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    title: 'FluxNRG Platform',
                                    content: '<script>alert("xss")</script>',
                                    format: 'plain',
                                    rendered_html: '<p>ignored</p>',
                                },
                            },
                            {
                                id: 2,
                                type: 'text',
                                slot: 'main',
                                key: 'body_html',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    title: null,
                                    content: '<p>Grid-ready <strong>microgrids</strong>.</p>',
                                    format: 'html',
                                    rendered_html: '<p>Grid-ready <strong>microgrids</strong>.</p>',
                                },
                            },
                            {
                                id: 3,
                                type: 'image',
                                slot: 'media',
                                key: 'hero_visual',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    media_ref: 'media-1',
                                    media_preset: 'hero',
                                    title: 'Solar Array',
                                    alt_text: 'FluxNRG solar array',
                                    caption: 'Clean power generation',
                                    link_url: '/gallery/solar',
                                    focal_x: 52.5,
                                    focal_y: 38.0,
                                    frame: 'rounded',
                                    lightbox: true,
                                    media: {
                                        media_ref: 'media-1',
                                        preset: 'hero',
                                        url: '/media/solar.svg',
                                        srcset: '/media/solar-640.svg 640w, /media/solar.svg 1280w',
                                        width: 1280,
                                        height: 720,
                                        mime_type: 'image/svg+xml',
                                    },
                                },
                            },
                            {
                                id: 4,
                                type: 'image',
                                slot: 'media',
                                key: 'empty_slot',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    media_ref: null,
                                    media_preset: null,
                                    title: null,
                                    alt_text: 'Missing image',
                                    caption: null,
                                    link_url: null,
                                    focal_x: null,
                                    focal_y: null,
                                    frame: null,
                                    lightbox: false,
                                    media: null,
                                },
                            },
                            {
                                id: 5,
                                type: 'cta',
                                slot: 'actions',
                                key: 'primary_cta',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    label: 'Apply Now',
                                    url: 'https://pmctquest.com/apply',
                                    target: '_blank',
                                    variant: 'primary',
                                    icon: 'arrow-right',
                                },
                            },
                            {
                                id: 6,
                                type: 'cta',
                                slot: 'actions',
                                key: 'evil_cta',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    label: 'Evil',
                                    url: 'javascript:alert(1)',
                                    target: '_self',
                                    variant: null,
                                    icon: null,
                                },
                            },
                            {
                                id: 7,
                                type: 'embed',
                                slot: 'main',
                                key: 'video',
                                position: 2,
                                is_visible: true,
                                payload: {
                                    provider: 'youtube',
                                    reference: 'abc123',
                                    params: { start: 10 },
                                    resolved: { title: 'Overview Video' },
                                },
                            },
                            {
                                id: 8,
                                type: 'resource_badge',
                                slot: 'aside',
                                key: 'level',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    code: 'CORE',
                                    tier: 'intermediate',
                                },
                            },
                            {
                                id: 9,
                                type: 'text',
                                slot: 'main',
                                key: 'hidden_block',
                                position: 3,
                                is_visible: false,
                                payload: {
                                    title: null,
                                    content: 'Hidden block secret',
                                    format: 'plain',
                                    rendered_html: '<p>Hidden block secret</p>',
                                },
                            },
                        ],
                    },
                ],
            },
            {
                id: 2,
                key: 'pillars',
                position: 1,
                eyebrow: null,
                heading: 'Core Pillars',
                subheading: null,
                icon: null,
                variant: null,
                is_visible: true,
                articles: [
                    {
                        id: 21,
                        key: null,
                        position: 0,
                        layout: 'card',
                        variant: null,
                        eyebrow: null,
                        heading: 'Pillar One',
                        subheading: null,
                        icon: null,
                        is_visible: true,
                        blocks: [
                            {
                                id: 10,
                                type: 'list',
                                slot: 'default',
                                key: 'programs',
                                position: 0,
                                is_visible: true,
                                payload: {
                                    title: 'Programs',
                                    intro: 'Track options',
                                    outro: 'Updated annually',
                                    variant: 'cards',
                                    items: [
                                        {
                                            id: 1,
                                            parent_id: null,
                                            position: 0,
                                            label: 'Undergraduate',
                                            body: 'Four-year accredited program.',
                                            url: '/academics/undergrad',
                                            icon: null,
                                            children: [
                                                {
                                                    id: 2,
                                                    parent_id: 1,
                                                    position: 0,
                                                    label: 'Honors Track',
                                                    body: null,
                                                    url: 'javascript:alert(1)',
                                                    icon: null,
                                                    children: [],
                                                },
                                                {
                                                    id: 3,
                                                    parent_id: 1,
                                                    position: 1,
                                                    label: 'Safe External',
                                                    body: null,
                                                    url: 'https://example.edu/honors',
                                                    icon: null,
                                                    children: [],
                                                },
                                            ],
                                        },
                                    ],
                                },
                            },
                            {
                                id: 11,
                                type: 'list',
                                slot: 'default',
                                key: 'faq',
                                position: 1,
                                is_visible: true,
                                payload: {
                                    title: null,
                                    intro: null,
                                    outro: null,
                                    variant: 'accordion',
                                    items: [
                                        { id: 4, parent_id: null, position: 0, label: 'How long?', body: 'Four years.', url: null, icon: null, children: [] },
                                    ],
                                },
                            },
                            {
                                id: 12,
                                type: 'list',
                                slot: 'default',
                                key: 'specs',
                                position: 2,
                                is_visible: true,
                                payload: {
                                    title: null,
                                    intro: null,
                                    outro: null,
                                    variant: 'key_value',
                                    items: [
                                        { id: 5, parent_id: null, position: 0, label: 'Credits', body: '120', url: null, icon: null, children: [] },
                                    ],
                                },
                            },
                            {
                                id: 13,
                                type: 'list',
                                slot: 'default',
                                key: 'steps',
                                position: 3,
                                is_visible: true,
                                payload: {
                                    title: null,
                                    intro: null,
                                    outro: null,
                                    variant: 'numbered',
                                    items: [
                                        { id: 6, parent_id: null, position: 0, label: 'Apply', body: null, url: null, icon: null, children: [] },
                                    ],
                                },
                            },
                        ],
                    },
                ],
            },
            {
                id: 3,
                key: 'secret_section',
                position: 2,
                eyebrow: null,
                heading: 'Secret Section',
                subheading: null,
                icon: null,
                variant: null,
                is_visible: false,
                articles: [],
            },
        ],
    };
}

describe('Public dual-mode Vue renderers', () => {
    test('auto-renders semantic markup, suppresses hidden/empty/unsafe content, and fails closed on embeds', () => {
        const YoutubeEmbed = (props: { embed: { resolved?: Record<string, unknown> } }) =>
            h('div', { 'data-test-embed': 'youtube' }, String(props.embed.resolved?.title ?? ''));

        const wrapper = mount(ContentDocument, {
            props: {
                document: makeDocumentPayload(),
                editable: false,
                embedsEnabled: false,
            },
            global: {
                provide: {
                    [CONTENT_RENDERERS_KEY as symbol]: {
                        embeds: { youtube: YoutubeEmbed },
                    },
                },
            },
        });

        const html = wrapper.html();

        expect(html).toContain('data-content-section="hero"');
        expect(html).toContain('data-content-variant="dark"');
        expect(html).toContain('data-content-article="intro"');
        expect(html).toContain('&lt;script&gt;alert("xss")&lt;/script&gt;');
        expect(html).toContain('<p>Grid-ready <strong>microgrids</strong>.</p>');
        expect(html).toContain('object-position: 52.5% 38%');
        expect(html).toContain('src="/media/solar.svg"');
        expect(html).toContain('href="https://pmctquest.com/apply"');
        expect(html).toContain('rel="noopener noreferrer"');
        expect(html).toContain('<details');
        expect(html).toContain('<dl');
        expect(html).toContain('<ol');

        expect(html).not.toContain('contenteditable');
        expect(html).not.toContain('data-studeo-scope');
        expect(html).not.toContain('Hidden block secret');
        expect(html).not.toContain('Secret Section');
        expect(html).not.toContain('Missing image');
        expect(html).not.toContain('javascript:alert(1)');
        expect(html).not.toContain('Evil');
        expect(html).not.toContain('Overview Video');
        expect(html).not.toContain('CORE');
    });

    test('resolves bespoke templates, unkeyed repeatable article slots, embeds, and custom blocks', () => {
        const YoutubeEmbed = (props: { embed: { resolved?: Record<string, unknown> } }) =>
            h('div', { 'data-test-embed': 'youtube' }, String(props.embed.resolved?.title ?? ''));

        const ResourceBadge = (props: { block: { payload?: Record<string, unknown> } }) =>
            h('span', { 'data-custom-badge': '' }, String(props.block.payload?.code ?? ''));

        const HostPage = {
            components: { ContentDocument, ContentSection, ContentArticle, ContentSlot },
            setup() {
                const doc = makeDocumentPayload();
                const pillars = doc.sections[1].articles;

                return () => h(ContentDocument, { document: doc, embedsEnabled: true }, {
                    default: () => [
                        h(ContentSection, { sectionKey: 'hero', class: 'host-hero' }, {
                            default: () => h(ContentArticle, { path: 'hero.intro', class: 'host-intro' }, {
                                default: () => [
                                    h(ContentSlot, { name: 'main' }),
                                    h(ContentSlot, { name: 'aside' }),
                                ],
                            }),
                        }),
                        h(ContentSection, { sectionKey: 'pillars' }, {
                            default: () => pillars.map((pillar) => h(ContentArticle, { article: pillar, class: 'repeatable-pillar' }, {
                                default: () => h(ContentSlot, { name: 'default' }),
                            })),
                        }),
                    ],
                });
            },
        };

        const wrapper = mount(HostPage, {
            global: {
                provide: {
                    [CONTENT_RENDERERS_KEY as symbol]: {
                        embeds: { youtube: YoutubeEmbed },
                        blocks: { resource_badge: ResourceBadge },
                    },
                },
            },
        });

        const html = wrapper.html();

        expect(html).toContain('host-hero');
        expect(html).toContain('host-intro');
        expect(html).toContain('repeatable-pillar');
        expect(html).toContain('Undergraduate');
        expect(html).toContain('data-test-embed="youtube"');
        expect(html).toContain('Overview Video');
        expect(html).toContain('data-custom-badge');
        expect(html).toContain('CORE');
    });

    test('opens and closes native dialog lightbox on image trigger click', async () => {
        const showModal = vi.fn(function (this: HTMLDialogElement) {
            this.setAttribute('open', '');
        });
        const close = vi.fn(function (this: HTMLDialogElement) {
            this.removeAttribute('open');
        });

        HTMLDialogElement.prototype.showModal = showModal;
        HTMLDialogElement.prototype.close = close;

        const wrapper = mount(ContentDocument, {
            props: {
                document: makeDocumentPayload(),
            },
        });

        await wrapper.get('[data-content-lightbox-open]').trigger('click');
        expect(showModal).toHaveBeenCalledTimes(1);

        await wrapper.get('[data-content-lightbox-close]').trigger('click');
        expect(close).toHaveBeenCalledTimes(1);
    });
});
