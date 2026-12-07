<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';

import ContentDocument from '../../components/ContentDocument.vue';
import type {
    ContentDocumentPayload,
    ContentEditableFieldsMap,
    ContentEditorEndpoints,
    ContentEditorPresets,
    ContentMediaRequirementsMap,
    ContentSectionPolicy,
} from '../../types';

defineProps<{
    document: ContentDocumentPayload | null;
    editable: boolean;
    slug: string;
    title: string;
    robots: string;
}>();

const page = usePage<Record<string, unknown>>();
const hasDraft = computed(() => Boolean(page.props.has_draft));
const hasPublished = computed(() => Boolean(page.props.has_published));
const sectionPolicies = computed(() => (page.props.section_policies ?? {}) as Record<string, ContentSectionPolicy>);
const editableFields = computed(() => (page.props.editable_fields ?? {}) as Partial<ContentEditableFieldsMap>);
const mediaRequirements = computed(() => (page.props.media_requirements ?? {}) as Partial<ContentMediaRequirementsMap>);
const abilities = computed(() => (page.props.abilities ?? {}) as Record<string, boolean>);
const endpoints = computed(() => (page.props.endpoints ?? {}) as Partial<ContentEditorEndpoints>);
const presets = computed(() => (page.props.presets ?? {}) as ContentEditorPresets);
const blockTypes = computed(() => (Array.isArray(page.props.block_types) ? page.props.block_types : ['text', 'list', 'image', 'cta', 'embed']) as string[]);
const embedsEnabled = computed(() => Boolean(page.props.embeds_enabled));
const hideEmptyArticleControls = computed(() => Boolean(page.props.hide_empty_article_controls));
const hideEmptySectionControls = computed(() => Boolean(page.props.hide_empty_section_controls));
const uploadMaxKb = computed(() => (typeof page.props.upload_max_kb === 'number' ? page.props.upload_max_kb : 10240));
const listMaxDepth = computed(() => (typeof page.props.list_max_depth === 'number' ? page.props.list_max_depth : 5));
</script>

<template>
    <div class="studeo-content-shell mx-auto max-w-5xl space-y-6 px-4 py-8">
        <Head :title="title">
            <meta
                head-key="robots"
                name="robots"
                :content="robots"
            >
        </Head>

        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-(color:--studeo-color-border) pb-4">
            <div>
                <p class="text-xs font-medium uppercase tracking-wide">
                    Interactive Editor Showcase ({{ slug }})
                </p>
                <h1 class="text-2xl font-bold">
                    Dual-Mode Editorial Workspace
                </h1>
            </div>
            <Link
                href="/content-inertia-vue-gallery"
                class="text-sm font-medium underline"
            >
                All showcases
            </Link>
        </div>

        <ContentDocument
            :document="document"
            :editable="editable"
            :has-draft="hasDraft"
            :has-published="hasPublished"
            :section-policies="sectionPolicies"
            :editable-fields="editableFields"
            :media-requirements="mediaRequirements"
            :abilities="abilities"
            :endpoints="endpoints"
            :presets="presets"
            :block-types="blockTypes"
            :embeds-enabled="embedsEnabled"
            :hide-empty-article-controls="hideEmptyArticleControls"
            :hide-empty-section-controls="hideEmptySectionControls"
            :upload-max-kb="uploadMaxKb"
            :list-max-depth="listMaxDepth"
            class="space-y-8"
        />
    </div>
</template>
