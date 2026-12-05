<script setup lang="ts">
import { StudeoAlert, StudeoBadge, StudeoButton } from '@studeo/vue-ui';
import { computed, provide, ref } from 'vue';

import {
    CONTENT_ARTICLE_KEY,
    canManageArticle,
    findArticle,
    isActiveDraftEditing,
    resolveArticleEditableFields,
    resolveSectionPolicy,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentArticlePayload } from '../types';
import ContentSlot from './ContentSlot.vue';

const props = defineProps<{
    article?: ContentArticlePayload | null;
    articleKey?: string | null;
    path?: string | null;
}>();

const docContext = useContentDocument();
const sectionContext = useContentSection();
const busy = ref(false);
const confirmingDelete = ref(false);
const errorMessage = ref<string | null>(null);

const isEditable = computed(() => isActiveDraftEditing(docContext));

const resolvedArticle = computed<ContentArticlePayload | null>(() => {
    const candidate = props.article ?? findArticle(
        docContext?.document.value ?? null,
        sectionContext?.value ?? null,
        props.path,
        props.articleKey,
    );

    if (candidate === null) {
        return null;
    }

    if (! candidate.is_visible && ! isEditable.value) {
        return null;
    }

    return candidate;
});

provide(CONTENT_ARTICLE_KEY, resolvedArticle);

const parentSection = computed(() => {
    const doc = docContext?.document.value;
    const art = resolvedArticle.value;

    if (sectionContext?.value !== null && sectionContext?.value !== undefined) {
        return sectionContext.value;
    }

    if (doc === null || doc === undefined || art === null) {
        return null;
    }

    return doc.sections.find((sec) => sec.articles.some((candidate) => candidate.id === art.id)) ?? null;
});

const sectionPolicy = computed(() => resolveSectionPolicy(
    docContext?.sectionPolicies.value ?? {},
    parentSection.value?.key,
));

const manage = computed(() => {
    const doc = docContext?.document.value ?? null;
    const sec = parentSection.value;

    if (doc === null || sec === null || docContext === null) {
        return null;
    }

    return canManageArticle(
        doc,
        sectionPolicy.value,
        docContext.abilities.value,
        sec,
        resolvedArticle.value,
        resolveArticleEditableFields(docContext, resolvedArticle.value?.id),
    );
});

const articleIndex = computed(() => {
    const sec = parentSection.value;
    const art = resolvedArticle.value;

    if (sec === null || art === null) {
        return -1;
    }

    return sec.articles.findIndex((item) => item.id === art.id);
});

const canMoveUp = computed(() => (manage.value?.canReorder ?? false) && articleIndex.value > 0);
const canMoveDown = computed(() => {
    const total = parentSection.value?.articles.length ?? 0;

    return (manage.value?.canReorder ?? false) && articleIndex.value >= 0 && articleIndex.value < total - 1;
});

const showControls = computed(() => {
    if (! isEditable.value || manage.value === null || resolvedArticle.value === null) {
        return false;
    }

    const suppressEmpty = (docContext?.hideEmptyArticleControls.value ?? false) && manage.value.isEmptyContainer;

    if (suppressEmpty) {
        return false;
    }

    const hasAnyControl = manage.value.canEdit
        || manage.value.canToggleVisibility
        || manage.value.canReorder
        || manage.value.canDeleteBase;

    return ! resolvedArticle.value.is_visible || hasAnyControl;
});

const slotNames = computed<string[]>(() => {
    if (resolvedArticle.value === null) {
        return [];
    }

    const seen = new Set<string>();
    const names: string[] = [];

    for (const block of resolvedArticle.value.blocks) {
        if (! seen.has(block.slot)) {
            seen.add(block.slot);
            names.push(block.slot);
        }
    }

    if (names.length === 0 && isEditable.value && (manage.value?.canAddBlock ?? false)) {
        names.push('default');
    }

    return names;
});

async function runMutation(action: () => Promise<void>): Promise<void> {
    busy.value = true;
    errorMessage.value = null;

    try {
        await action();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to update article.';
    } finally {
        busy.value = false;
    }
}

async function toggleVisibility(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedArticle.value === null) {
        return;
    }

    const art = resolvedArticle.value;
    await runMutation(async () => {
        const refreshed = await docContext.client!.updateArticle(art.id, { is_visible: ! art.is_visible });
        docContext.applyRefresh(refreshed);
    });
}

async function moveArticle(direction: -1 | 1): Promise<void> {
    const sec = parentSection.value;
    if (docContext?.client === null || docContext === null || sec === null) {
        return;
    }

    const idx = articleIndex.value;
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= sec.articles.length) {
        return;
    }

    const ids = sec.articles.map((item) => item.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(target, 0, moved);

    await runMutation(async () => {
        const refreshed = await docContext.client!.reorderArticles(sec.id, { article_ids: ids });
        docContext.applyRefresh(refreshed);
    });
}

async function deleteArticle(): Promise<void> {
    if (docContext?.client === null || docContext === null || resolvedArticle.value === null) {
        return;
    }

    const id = resolvedArticle.value.id;
    await runMutation(async () => {
        const refreshed = await docContext.client!.deleteArticle(id);
        confirmingDelete.value = false;
        docContext.applyRefresh(refreshed);
    });
}
</script>

<template>
    <article
        v-if="resolvedArticle !== null"
        :data-content-article="resolvedArticle.key ?? String(resolvedArticle.id)"
        :data-content-layout="resolvedArticle.layout"
        :data-content-variant="resolvedArticle.variant ?? undefined"
        :data-content-hidden="isEditable && ! resolvedArticle.is_visible ? 'true' : undefined"
    >
        <div
            v-if="showControls && manage !== null"
            data-studeo-scope
            data-content-article-controls
            class="studeo-content-structural-bar mb-2 flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-3 py-1.5 text-xs"
        >
            <div class="flex flex-wrap items-center gap-2">
                <StudeoBadge
                    variant="neutral"
                    size="sm"
                >
                    Article: {{ resolvedArticle.key ?? `#${resolvedArticle.id}` }}
                </StudeoBadge>
                <StudeoBadge
                    v-if="! resolvedArticle.is_visible"
                    data-content-article-hidden-badge
                    variant="warning"
                    size="sm"
                >
                    Hidden
                </StudeoBadge>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
                <StudeoButton
                    v-if="manage.canEdit"
                    data-content-edit-article
                    size="sm"
                    variant="secondary"
                    :disabled="busy"
                    @click="docContext?.openArticleInspector(resolvedArticle.id)"
                >
                    Edit Article
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canToggleVisibility"
                    data-content-toggle-article-visibility
                    size="sm"
                    variant="ghost"
                    :disabled="busy"
                    @click="toggleVisibility"
                >
                    {{ resolvedArticle.is_visible ? 'Hide' : 'Show' }}
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canReorder"
                    data-content-article-move-up
                    size="sm"
                    variant="ghost"
                    :disabled="busy || ! canMoveUp"
                    @click="moveArticle(-1)"
                >
                    Up
                </StudeoButton>
                <StudeoButton
                    v-if="manage.canReorder"
                    data-content-article-move-down
                    size="sm"
                    variant="ghost"
                    :disabled="busy || ! canMoveDown"
                    @click="moveArticle(1)"
                >
                    Down
                </StudeoButton>
                <template v-if="manage.canDeleteBase">
                    <StudeoButton
                        v-if="! confirmingDelete"
                        data-content-delete-article
                        size="sm"
                        variant="danger"
                        :disabled="busy || ! manage.canDelete"
                        @click="confirmingDelete = true"
                    >
                        Delete
                    </StudeoButton>
                    <template v-else>
                        <StudeoButton
                            data-content-delete-article-confirm
                            size="sm"
                            variant="danger"
                            :loading="busy"
                            @click="deleteArticle"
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
                data-content-article-error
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
                v-if="resolvedArticle.eyebrow || resolvedArticle.heading || resolvedArticle.subheading"
                data-content-article-header
            >
                <p
                    v-if="resolvedArticle.eyebrow"
                    data-content-eyebrow
                >
                    {{ resolvedArticle.eyebrow }}
                </p>
                <h3
                    v-if="resolvedArticle.heading"
                    data-content-heading
                >
                    {{ resolvedArticle.heading }}
                </h3>
                <p
                    v-if="resolvedArticle.subheading"
                    data-content-subheading
                >
                    {{ resolvedArticle.subheading }}
                </p>
            </header>
            <ContentSlot
                v-for="slotName in slotNames"
                :key="slotName"
                :name="slotName"
            />
        </slot>
    </article>
</template>
