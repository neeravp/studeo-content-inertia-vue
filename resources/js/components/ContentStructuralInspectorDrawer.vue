<script setup lang="ts">
import {
    StudeoAlert,
    StudeoBadge,
    StudeoButton,
    StudeoInput,
    StudeoSelect,
    StudeoSwitch,
} from '@studeo/vue-ui';
import { computed, ref, watch } from 'vue';

import {
    allowedOptionsForField,
    filterPayloadByAllowedFields,
    findArticleById,
    findSectionById,
    isActiveDraftEditing,
    isFieldEditable,
    resolveArticleEditableFields,
    resolveSectionCapabilities,
    resolveSectionEditableFields,
    resolveSectionPolicy,
    useContentDocument,
} from '../composables/contentContext';

const docContext = useContentDocument();

const activeSection = computed(() => findSectionById(
    docContext?.document.value ?? null,
    docContext?.activeSectionInspectorId.value ?? null,
));

const activeArticleMatch = computed(() => findArticleById(
    docContext?.document.value ?? null,
    docContext?.activeArticleInspectorId.value ?? null,
));

const activeArticle = computed(() => activeArticleMatch.value?.article ?? null);
const mode = computed<'section' | 'article' | null>(() => {
    if (activeSection.value !== null) {
        return 'section';
    }

    if (activeArticle.value !== null) {
        return 'article';
    }

    return null;
});

const activeCapabilities = computed(() => {
    const doc = docContext?.document.value;
    if (doc === null || doc === undefined || docContext === null) {
        return null;
    }

    const sectionKey = activeSection.value?.key ?? activeArticleMatch.value?.section.key ?? null;
    const policy = resolveSectionPolicy(docContext.sectionPolicies.value, sectionKey);

    return resolveSectionCapabilities(doc, policy);
});

const sectionVariantOptions = computed(() => allowedOptionsForField(
    docContext?.presets.value.section_variants,
    activeCapabilities.value?.allowed_variants,
));
const articleLayoutOptions = computed(() => allowedOptionsForField(
    docContext?.presets.value.article_layouts,
    activeCapabilities.value?.allowed_layouts,
));
const articleVariantOptions = computed(() => allowedOptionsForField(
    docContext?.presets.value.article_variants,
    activeCapabilities.value?.allowed_variants,
));

const canChangeSectionVariant = computed(() => activeCapabilities.value?.can_change_section_variant === true);
const canChangeArticleLayout = computed(() => activeCapabilities.value?.can_change_article_layout === true);
const canToggleVisibility = computed(() => activeCapabilities.value?.can_toggle_visibility !== false);
const editableFields = computed<string[] | null>(() => {
    if (mode.value === 'section') {
        return resolveSectionEditableFields(docContext, activeSection.value?.id);
    }

    if (mode.value === 'article') {
        return resolveArticleEditableFields(docContext, activeArticle.value?.id);
    }

    return null;
});

function canField(field: string): boolean {
    return isFieldEditable(editableFields.value, field);
}

const saving = ref(false);
const errorMessage = ref<string | null>(null);
const form = ref({
    eyebrow: '',
    heading: '',
    subheading: '',
    icon: '',
    layout: 'default',
    variant: '',
    is_visible: true,
});

watch([activeSection, activeArticle], ([sec, art]) => {
    errorMessage.value = null;

    if (sec !== null) {
        form.value = {
            eyebrow: sec.eyebrow ?? '',
            heading: sec.heading ?? '',
            subheading: sec.subheading ?? '',
            icon: sec.icon ?? '',
            layout: 'default',
            variant: sec.variant ?? '',
            is_visible: sec.is_visible,
        };
        return;
    }

    if (art !== null) {
        form.value = {
            eyebrow: art.eyebrow ?? '',
            heading: art.heading ?? '',
            subheading: art.subheading ?? '',
            icon: art.icon ?? '',
            layout: art.layout,
            variant: art.variant ?? '',
            is_visible: art.is_visible,
        };
    }
}, { immediate: true });

async function saveStructure(): Promise<void> {
    if (docContext === null || docContext.client === null || mode.value === null) {
        return;
    }

    saving.value = true;
    errorMessage.value = null;

    try {
        if (mode.value === 'section' && activeSection.value !== null) {
            const raw: Record<string, unknown> = {
                eyebrow: form.value.eyebrow.trim() || null,
                heading: form.value.heading.trim() || null,
                subheading: form.value.subheading.trim() || null,
                icon: form.value.icon.trim() || null,
            };
            if (canChangeSectionVariant.value) {
                raw.variant = form.value.variant.trim() || null;
            }
            const payload = filterPayloadByAllowedFields(raw, editableFields.value);
            if (canToggleVisibility.value) {
                payload.is_visible = form.value.is_visible;
            }
            const refreshed = await docContext.client.updateSection(activeSection.value.id, payload);
            docContext.applyRefresh(refreshed);
        } else if (mode.value === 'article' && activeArticle.value !== null) {
            const raw: Record<string, unknown> = {
                eyebrow: form.value.eyebrow.trim() || null,
                heading: form.value.heading.trim() || null,
                subheading: form.value.subheading.trim() || null,
                icon: form.value.icon.trim() || null,
                variant: form.value.variant.trim() || null,
            };
            if (canChangeArticleLayout.value) {
                raw.layout = form.value.layout.trim() || 'default';
            }
            const payload = filterPayloadByAllowedFields(raw, editableFields.value);
            if (canToggleVisibility.value) {
                payload.is_visible = form.value.is_visible;
            }
            const refreshed = await docContext.client.updateArticle(activeArticle.value.id, payload);
            docContext.applyRefresh(refreshed);
        }

        docContext.closeStructuralInspector();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to save structural metadata.';
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <aside
        v-if="mode !== null && isActiveDraftEditing(docContext) && docContext !== null"
        data-studeo-scope
        data-content-structural-drawer
        role="dialog"
        aria-modal="true"
        :aria-label="mode === 'section' ? 'Inspect section' : 'Inspect article'"
        class="studeo-content-drawer fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) text-(color:--studeo-color-text) shadow-xl"
    >
        <div class="flex items-center justify-between border-b border-(color:--studeo-color-border) px-5 py-4">
            <div class="flex items-center gap-2">
                <h3 class="text-base font-semibold">
                    {{ mode === 'section' ? 'Section Inspector' : 'Article Inspector' }}
                </h3>
                <StudeoBadge variant="accent">
                    {{ mode }}
                </StudeoBadge>
            </div>
            <StudeoButton
                data-content-structural-close
                size="sm"
                variant="ghost"
                @click="docContext.closeStructuralInspector()"
            >
                Close
            </StudeoButton>
        </div>

        <div class="flex-1 space-y-4 overflow-y-auto p-5">
            <StudeoAlert
                v-if="errorMessage !== null"
                data-content-structural-error
                variant="danger"
                dismissible
                @dismiss="errorMessage = null"
            >
                {{ errorMessage }}
            </StudeoAlert>

            <StudeoInput
                v-if="canField('eyebrow')"
                v-model="form.eyebrow"
                data-content-structural-eyebrow
                label="Eyebrow"
                :disabled="saving"
            />
            <StudeoInput
                v-if="canField('heading')"
                v-model="form.heading"
                data-content-structural-heading
                label="Heading"
                :disabled="saving"
            />
            <StudeoInput
                v-if="canField('subheading')"
                v-model="form.subheading"
                data-content-structural-subheading
                label="Subheading"
                :disabled="saving"
            />
            <StudeoInput
                v-if="canField('icon')"
                v-model="form.icon"
                data-content-structural-icon
                label="Icon"
                :disabled="saving"
            />

            <template v-if="mode === 'article'">
                <template v-if="canField('layout')">
                    <StudeoSelect
                        v-if="articleLayoutOptions.length > 0"
                        v-model="form.layout"
                        data-content-structural-layout
                        label="Layout"
                        :options="articleLayoutOptions"
                        :disabled="saving || ! canChangeArticleLayout"
                    />
                    <StudeoInput
                        v-else
                        v-model="form.layout"
                        data-content-structural-layout
                        label="Layout"
                        :disabled="saving || ! canChangeArticleLayout"
                    />
                </template>
                <template v-if="canField('variant')">
                    <StudeoSelect
                        v-if="articleVariantOptions.length > 0"
                        v-model="form.variant"
                        data-content-structural-variant
                        label="Variant"
                        placeholder="Default variant"
                        :options="articleVariantOptions"
                        :disabled="saving"
                    />
                    <StudeoInput
                        v-else
                        v-model="form.variant"
                        data-content-structural-variant
                        label="Variant"
                        :disabled="saving"
                    />
                </template>
            </template>

            <template v-else-if="canField('variant')">
                <StudeoSelect
                    v-if="sectionVariantOptions.length > 0"
                    v-model="form.variant"
                    data-content-structural-variant
                    label="Variant"
                    placeholder="Default variant"
                    :options="sectionVariantOptions"
                    :disabled="saving || ! canChangeSectionVariant"
                />
                <StudeoInput
                    v-else
                    v-model="form.variant"
                    data-content-structural-variant
                    label="Variant"
                    :disabled="saving || ! canChangeSectionVariant"
                />
            </template>

            <StudeoSwitch
                v-if="canToggleVisibility"
                v-model="form.is_visible"
                data-content-structural-visible
                label="Visible publicly"
                :disabled="saving"
            />
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-(color:--studeo-color-border) px-5 py-3">
            <StudeoButton
                size="sm"
                variant="secondary"
                :disabled="saving"
                @click="docContext.closeStructuralInspector()"
            >
                Cancel
            </StudeoButton>
            <StudeoButton
                data-content-structural-save
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveStructure"
            >
                Save changes
            </StudeoButton>
        </div>
    </aside>
</template>
