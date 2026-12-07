<script setup lang="ts">
import { StudeoAlert, StudeoButton } from '@studeo/vue-ui';
import { computed, provide, ref, watch } from 'vue';

import { createContentClient } from '../client/createContentClient';
import {
    CONTENT_CONTEXT_KEY,
    EMPTY_EDITABLE_FIELDS_MAP,
    EMPTY_MEDIA_REQUIREMENTS_MAP,
    normalizeEditableFieldsMap,
    normalizeMediaRequirementsMap,
} from '../composables/contentContext';
import type {
    ContentClient,
    ContentDocumentPayload,
    ContentEditableFieldsMap,
    ContentEditorEndpoints,
    ContentEditorPresets,
    ContentEditorRefreshPayload,
    ContentMediaRequirementsMap,
    ContentSectionPolicy,
} from '../types';
import ContentDraftBar from './ContentDraftBar.vue';
import ContentInspectorDrawer from './ContentInspectorDrawer.vue';
import ContentSection from './ContentSection.vue';
import ContentStructuralInspectorDrawer from './ContentStructuralInspectorDrawer.vue';

const props = withDefaults(defineProps<{
    document: ContentDocumentPayload | null;
    editable?: boolean;
    preview?: boolean;
    embedsEnabled?: boolean;
    hideEmptyArticleControls?: boolean;
    hideEmptySectionControls?: boolean;
    blockTypes?: string[];
    sectionPolicies?: Record<string, ContentSectionPolicy>;
    editableFields?: Partial<ContentEditableFieldsMap>;
    mediaRequirements?: Partial<ContentMediaRequirementsMap>;
    abilities?: Record<string, boolean>;
    hasDraft?: boolean;
    hasPublished?: boolean;
    endpoints?: Partial<ContentEditorEndpoints>;
    presets?: ContentEditorPresets;
    uploadMaxKb?: number;
    listMaxDepth?: number;
    client?: ContentClient | null;
}>(), {
    editable: false,
    preview: false,
    embedsEnabled: false,
    hideEmptyArticleControls: false,
    hideEmptySectionControls: false,
    blockTypes: () => ['text', 'list', 'image', 'cta', 'embed'],
    sectionPolicies: () => ({}),
    editableFields: () => ({ ...EMPTY_EDITABLE_FIELDS_MAP }),
    mediaRequirements: () => ({ ...EMPTY_MEDIA_REQUIREMENTS_MAP }),
    abilities: () => ({}),
    hasDraft: false,
    hasPublished: false,
    endpoints: () => ({}),
    presets: () => ({}),
    uploadMaxKb: 10240,
    listMaxDepth: 5,
    client: null,
});

const localDocument = ref<ContentDocumentPayload | null>(props.document);
const localSectionPolicies = ref<Record<string, ContentSectionPolicy>>(props.sectionPolicies);
const localEditableFields = ref<ContentEditableFieldsMap>(normalizeEditableFieldsMap(props.editableFields));
const localMediaRequirements = ref<ContentMediaRequirementsMap>(normalizeMediaRequirementsMap(props.mediaRequirements));
const localAbilities = ref<Record<string, boolean>>(props.abilities);
const localHasDraft = ref(props.hasDraft || props.document?.state === 'draft');
const localHasPublished = ref(props.hasPublished || props.document?.state === 'published');
const localPreview = ref(props.preview);
const activeInspectorBlockId = ref<number | null>(null);
const activeSectionInspectorId = ref<number | null>(null);
const activeArticleInspectorId = ref<number | null>(null);
const addingSection = ref(false);
const sectionError = ref<string | null>(null);

watch(() => props.document, (nextDoc) => {
    localDocument.value = nextDoc;
    if (nextDoc !== null) {
        localHasDraft.value = props.hasDraft || nextDoc.state === 'draft';
    }
});
watch(() => props.sectionPolicies, (nextPolicies) => {
    localSectionPolicies.value = nextPolicies;
});
watch(() => props.editableFields, (nextFields) => {
    localEditableFields.value = normalizeEditableFieldsMap(nextFields);
});
watch(() => props.mediaRequirements, (nextRequirements) => {
    localMediaRequirements.value = normalizeMediaRequirementsMap(nextRequirements);
});
watch(() => props.abilities, (nextAbilities) => {
    localAbilities.value = nextAbilities;
});
watch(() => props.hasDraft, (nextHasDraft) => {
    localHasDraft.value = nextHasDraft;
});
watch(() => props.hasPublished, (nextHasPublished) => {
    localHasPublished.value = nextHasPublished;
});
watch(() => props.preview, (nextPreview) => {
    localPreview.value = nextPreview;
});

const resolvedClient = props.client ?? (props.editable ? createContentClient({ endpoints: props.endpoints }) : null);

function openInspector(blockId: number): void {
    activeSectionInspectorId.value = null;
    activeArticleInspectorId.value = null;
    activeInspectorBlockId.value = blockId;
}

function closeInspector(): void {
    activeInspectorBlockId.value = null;
}

function openSectionInspector(sectionId: number): void {
    activeInspectorBlockId.value = null;
    activeArticleInspectorId.value = null;
    activeSectionInspectorId.value = sectionId;
}

function openArticleInspector(articleId: number): void {
    activeInspectorBlockId.value = null;
    activeSectionInspectorId.value = null;
    activeArticleInspectorId.value = articleId;
}

function closeStructuralInspector(): void {
    activeSectionInspectorId.value = null;
    activeArticleInspectorId.value = null;
}

function togglePreview(): void {
    localPreview.value = ! localPreview.value;
    if (localPreview.value) {
        activeInspectorBlockId.value = null;
        activeSectionInspectorId.value = null;
        activeArticleInspectorId.value = null;
    }
}

function applyRefresh(payload: ContentEditorRefreshPayload): void {
    localDocument.value = payload.document;
    localSectionPolicies.value = payload.section_policies;
    if (payload.editable_fields !== undefined) {
        localEditableFields.value = normalizeEditableFieldsMap(payload.editable_fields);
    }
    if (payload.media_requirements !== undefined) {
        localMediaRequirements.value = normalizeMediaRequirementsMap(payload.media_requirements);
    }
    localAbilities.value = payload.abilities;
    localHasDraft.value = payload.has_draft;
    localHasPublished.value = payload.has_published;

    if (payload.document?.state !== 'draft') {
        activeInspectorBlockId.value = null;
        activeSectionInspectorId.value = null;
        activeArticleInspectorId.value = null;
        localPreview.value = false;
    }
}

provide(CONTENT_CONTEXT_KEY, {
    document: computed(() => localDocument.value),
    editable: computed(() => props.editable),
    preview: computed(() => localPreview.value),
    embedsEnabled: computed(() => props.embedsEnabled),
    hideEmptyArticleControls: computed(() => props.hideEmptyArticleControls),
    hideEmptySectionControls: computed(() => props.hideEmptySectionControls),
    blockTypes: computed(() => props.blockTypes),
    sectionPolicies: computed(() => localSectionPolicies.value),
    editableFields: computed(() => localEditableFields.value),
    mediaRequirements: computed(() => localMediaRequirements.value),
    abilities: computed(() => localAbilities.value),
    hasDraft: computed(() => localHasDraft.value),
    hasPublished: computed(() => localHasPublished.value),
    presets: computed(() => props.presets),
    uploadMaxKb: computed(() => props.uploadMaxKb),
    listMaxDepth: computed(() => props.listMaxDepth),
    client: resolvedClient,
    activeInspectorBlockId: computed(() => activeInspectorBlockId.value),
    activeSectionInspectorId: computed(() => activeSectionInspectorId.value),
    activeArticleInspectorId: computed(() => activeArticleInspectorId.value),
    openInspector,
    closeInspector,
    openSectionInspector,
    openArticleInspector,
    closeStructuralInspector,
    togglePreview,
    applyRefresh,
});

const isDraftEditing = computed(() => props.editable
    && ! localPreview.value
    && localDocument.value?.state === 'draft');

const canAddSection = computed(() => isDraftEditing.value
    && localDocument.value !== null
    && localAbilities.value['content.section.create'] === true
    && localDocument.value.capabilities.can_add_sections === true);

async function addSection(): Promise<void> {
    if (resolvedClient === null || localDocument.value === null) {
        return;
    }

    addingSection.value = true;
    sectionError.value = null;

    try {
        const index = localDocument.value.sections.length + 1;
        const refreshed = await resolvedClient.createSection(localDocument.value.id, {
            heading: `Section ${index}`,
        });
        applyRefresh(refreshed);
    } catch (error) {
        sectionError.value = error instanceof Error ? error.message : 'Unable to add section.';
    } finally {
        addingSection.value = false;
    }
}

const visibleSections = computed(() => {
    if (localDocument.value === null) {
        return [];
    }

    if (isDraftEditing.value) {
        return localDocument.value.sections;
    }

    return localDocument.value.sections.filter((section) => section.is_visible);
});
</script>

<template>
    <div
        v-if="localDocument !== null"
        :data-content-document="localDocument.blueprint_key ?? 'freeform'"
    >
        <ContentDraftBar v-if="editable" />

        <slot>
            <ContentSection
                v-for="section in visibleSections"
                :key="section.id"
                :section="section"
            />
        </slot>

        <div
            v-if="canAddSection"
            data-studeo-scope
            data-content-add-section-bar
            class="mt-4 flex flex-wrap items-center gap-3 rounded-(--studeo-radius-container) border border-dashed border-(color:--studeo-color-border-strong) p-4"
        >
            <StudeoButton
                data-content-add-section
                size="sm"
                variant="secondary"
                :loading="addingSection"
                @click="addSection"
            >
                Add Section
            </StudeoButton>
            <StudeoAlert
                v-if="sectionError !== null"
                data-content-add-section-error
                variant="danger"
                dismissible
                @dismiss="sectionError = null"
            >
                {{ sectionError }}
            </StudeoAlert>
        </div>

        <ContentInspectorDrawer v-if="isDraftEditing && activeInspectorBlockId !== null" />
        <ContentStructuralInspectorDrawer v-if="isDraftEditing && (activeSectionInspectorId !== null || activeArticleInspectorId !== null)" />
    </div>
</template>
