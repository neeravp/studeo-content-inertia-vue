<script setup lang="ts">
import { StudeoAlert, StudeoBadge, StudeoButton } from '@studeo/vue-ui';
import { computed, provide, ref } from 'vue';

import {
    CONTENT_SECTION_KEY,
    canManageSection,
    findSection,
    isActiveDraftEditing,
    resolveSectionEditableFields,
    resolveSectionPolicy,
    useContentDocument,
} from '../composables/contentContext';
import type { ContentSectionPayload } from '../types';
import ContentArticle from './ContentArticle.vue';

const props = defineProps<{
    section?: ContentSectionPayload | null;
    sectionKey?: string | null;
    path?: string | null;
}>();

const docContext = useContentDocument();
const busy = ref(false);
const confirmingDelete = ref(false);
const errorMessage = ref<string | null>(null);

const isEditable = computed(() => isActiveDraftEditing(docContext));

const resolvedSection = computed<ContentSectionPayload | null>(() => {
    const candidate = props.section ?? findSection(
        docContext?.document.value ?? null,
        props.sectionKey ?? props.path,
    );

    if (candidate === null) {
        return null;
    }

    if (! candidate.is_visible && ! isEditable.value) {
        return null;
    }

    return candidate;
});

provide(CONTENT_SECTION_KEY, resolvedSection);

const sectionPolicy = computed(() => resolveSectionPolicy(
    docContext?.sectionPolicies.value ?? {},
    resolvedSection.value?.key,
));

const manage = computed(() => {
    const doc = docContext?.document.value ?? null;
    const sec = resolvedSection.value;

    if (doc === null || sec === null || docContext === null) {
        return null;
    }

    return canManageSection(
        doc,
        sectionPolicy.value,
        docContext.abilities.value,
        sec,
        resolveSectionEditableFields(docContext, sec.id),
    );
});

const sectionIndex = computed(() => {
    const doc = docContext?.document.value;
    const sec = resolvedSection.value;

    if (doc === null || doc === undefined || sec === null) {
        return -1;
    }

    return doc.sections.findIndex((item) => item.id === sec.id);
});

const canMoveUp = computed(() => (manage.value?.canReorder ?? false) && sectionIndex.value > 0);
const canMoveDown = computed(() => {
    const total = docContext?.document.value?.sections.length ?? 0;

    return (manage.value?.canReorder ?? false) && sectionIndex.value >= 0 && sectionIndex.value < total - 1;
});

const showControls = computed(() => {
    if (! isEditable.value || manage.value === null || resolvedSection.value === null) {
        return false;
    }

    const suppressEmpty = (docContext?.hideEmptySectionControls.value ?? false) && manage.value.isEmptyContainer;

    if (suppressEmpty) {
        return false;
    }

    const hasAnyControl = manage.value.canEdit
        || manage.value.canToggleVisibility
        || manage.value.canReorder
        || manage.value.canDelete
        || manage.value.canStampBase
        || manage.value.canAddArticle;

    return ! resolvedSection.value.is_visible || hasAnyControl;
});

const visibleArticles = computed(() => {
    if (resolvedSection.value === null) {
        return [];
    }

    if (isEditable.value) {
        return resolvedSection.value.articles;
    }

    return resolvedSection.value.articles.filter((article) => article.is_visible);
});

async function runMutation(action: () => Promise<void>): Promise<void> {
    busy.value = true;
    errorMessage.value = null;

    try {
        await action();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to update section.';
    } finally {
        busy.value = false;
    }
}

async function toggleVisibility(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedSection.value === null) {
        return;
    }

    const sec = resolvedSection.value;
    await runMutation(async () => {
        const refreshed = await docContext.client!.updateSection(sec.id, { is_visible: ! sec.is_visible });
        docContext.applyRefresh(refreshed);
    });
}

async function moveSection(direction: -1 | 1): Promise<void> {
    const doc = docContext?.document.value;
    if (docContext?.client === null || docContext === null || doc === null || doc === undefined) {
        return;
    }

    const idx = sectionIndex.value;
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= doc.sections.length) {
        return;
    }

    const ids = doc.sections.map((item) => item.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(target, 0, moved);

    await runMutation(async () => {
        const refreshed = await docContext.client!.reorderSections(doc.id, { section_ids: ids });
        docContext.applyRefresh(refreshed);
    });
}

async function deleteSection(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedSection.value === null) {
        return;
    }

    const id = resolvedSection.value.id;
    await runMutation(async () => {
        const refreshed = await docContext.client!.deleteSection(id);
        confirmingDelete.value = false;
        docContext.applyRefresh(refreshed);
    });
}

async function stampArticle(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedSection.value === null) {
        return;
    }

    const id = resolvedSection.value.id;
    await runMutation(async () => {
        const refreshed = await docContext.client!.stampArticle(id, {});
        docContext.applyRefresh(refreshed);
    });
}

async function addFreeformArticle(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedSection.value === null) {
        return;
    }

    const sec = resolvedSection.value;
    await runMutation(async () => {
        const refreshed = await docContext.client!.createArticle(sec.id, {
            layout: 'default',
            heading: `Article ${sec.articles.length + 1}`,
        });
        docContext.applyRefresh(refreshed);
    });
}
</script>

<template>
    <section
        v-if="resolvedSection !== null"
        :id="resolvedSection.key ?? `section-${resolvedSection.id}`"
        :data-content-section="resolvedSection.key ?? String(resolvedSection.id)"
        :data-content-variant="resolvedSection.variant ?? undefined"
        :data-content-hidden="isEditable && ! resolvedSection.is_visible ? 'true' : undefined"
    >
        <div
            v-if="showControls && manage !== null"
            data-studeo-scope
            data-content-section-controls
            class="studeo-content-structural-bar mb-3 flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-3 py-2 text-xs"
        >
            <div class="flex flex-wrap items-center gap-2">
                <StudeoBadge
                    variant="neutral"
                    size="sm"
                >
                    Section: {{ resolvedSection.key ?? `#${resolvedSection.id}` }}
                </StudeoBadge>
                <StudeoBadge
                    v-if="! resolvedSection.is_visible"
                    data-content-section-hidden-badge
                    variant="warning"
                    size="sm"
                >
                    Hidden
                </StudeoBadge>
                <StudeoBadge
                    v-if="manage.isRepeatable"
                    data-content-repeatable-bounds
                    variant="accent"
                    size="sm"
                >
                    {{ manage.articleCount }} / {{ manage.maxArticles ?? '∞' }}
                </StudeoBadge>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
                <StudeoButton
                    v-if="manage.canEdit"
                    data-content-edit-section
                    size="sm"
                    variant="secondary"
                    :disabled="busy"
                    @click="docContext?.openSectionInspector(resolvedSection.id)"
                >
                    Edit Section
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canToggleVisibility"
                    data-content-toggle-section-visibility
                    size="sm"
                    variant="ghost"
                    :disabled="busy"
                    @click="toggleVisibility"
                >
                    {{ resolvedSection.is_visible ? 'Hide' : 'Show' }}
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canReorder"
                    data-content-section-move-up
                    size="sm"
                    variant="ghost"
                    :disabled="busy || ! canMoveUp"
                    @click="moveSection(-1)"
                >
                    Up
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canReorder"
                    data-content-section-move-down
                    size="sm"
                    variant="ghost"
                    :disabled="busy || ! canMoveDown"
                    @click="moveSection(1)"
                >
                    Down
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canStampBase"
                    data-content-stamp-article
                    size="sm"
                    variant="primary"
                    :disabled="busy || ! manage.canStamp"
                    @click="stampArticle"
                >
                    Add Item
                </StudeoButton>
                <StudeoButton
                    v-else-if="manage.canAddArticle"
                    data-content-add-article
                    size="sm"
                    variant="primary"
                    :disabled="busy"
                    @click="addFreeformArticle"
                >
                    Add Article
                </StudeoButton>
                <template v-if="manage.canDelete">
                    <StudeoButton
                        v-if="! confirmingDelete"
                        data-content-delete-section
                        size="sm"
                        variant="danger"
                        :disabled="busy"
                        @click="confirmingDelete = true"
                    >
                        Delete
                    </StudeoButton>
                    <template v-else>
                        <StudeoButton
                            data-content-delete-section-confirm
                            size="sm"
                            variant="danger"
                            :loading="busy"
                            @click="deleteSection"
                        >
                            Confirm
                        </StudeoButton>
                        <StudeoButton
                            size="sm"
                            variant="ghost"
                            :disabled="busy"
                            @click="confirmingDelete = false"
                        >
                            Cancel
                        </StudeoButton>
                    </template>
                </template>
            </div>

            <StudeoAlert
                v-if="errorMessage !== null"
                data-content-section-error
                variant="danger"
                dismissible
                class="basis-full"
                @dismiss="errorMessage = null"
            >
                {{ errorMessage }}
            </StudeoAlert>
        </div>

        <slot>
            <header
                v-if="resolvedSection.eyebrow || resolvedSection.heading || resolvedSection.subheading"
                data-content-section-header
            >
                <p
                    v-if="resolvedSection.eyebrow"
                    data-content-eyebrow
                >
                    {{ resolvedSection.eyebrow }}
                </p>
                <h2
                    v-if="resolvedSection.heading"
                    data-content-heading
                >
                    {{ resolvedSection.heading }}
                </h2>
                <p
                    v-if="resolvedSection.subheading"
                    data-content-subheading
                >
                    {{ resolvedSection.subheading }}
                </p>
            </header>
            <ContentArticle
                v-for="article in visibleArticles"
                :key="article.id"
                :article="article"
            />
        </slot>
    </section>
</template>
