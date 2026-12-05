<script setup lang="ts">
import { StudeoAlert, StudeoBadge, StudeoButton, StudeoInput, StudeoSelect } from '@studeo/vue-ui';
import { computed, ref, watch } from 'vue';

import {
    allowedBlockTypesForSection,
    canManageArticle,
    defaultPayloadForBlockType,
    findArticle,
    findBlocksInSlot,
    isActiveDraftEditing,
    resolveSectionPolicy,
    useContentArticle,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentArticlePayload, ContentBlockPayload } from '../types';
import ContentBlock from './ContentBlock.vue';

const props = withDefaults(defineProps<{
    name?: string;
    articlePath?: string | null;
    path?: string | null;
    article?: ContentArticlePayload | null;
}>(), {
    name: 'default',
    articlePath: null,
    path: null,
    article: null,
});

const docContext = useContentDocument();
const sectionContext = useContentSection();
const activeArticle = useContentArticle();
const busy = ref(false);
const confirmingBlockId = ref<number | null>(null);
const errorMessage = ref<string | null>(null);
const selectedBlockType = ref('');
const embedProvider = ref('');

const isEditable = computed(() => isActiveDraftEditing(docContext));

const targetArticle = computed<ContentArticlePayload | null>(() => {
    if (props.article !== null) {
        return props.article;
    }

    const explicitPath = props.articlePath ?? props.path;

    if (typeof explicitPath === 'string' && explicitPath !== '') {
        return findArticle(docContext?.document.value ?? null, null, explicitPath, null);
    }

    return activeArticle?.value ?? null;
});

const parentSection = computed(() => {
    const doc = docContext?.document.value;
    const art = targetArticle.value;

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

    return canManageArticle(doc, sectionPolicy.value, docContext.abilities.value, sec);
});

const allowedTypes = computed(() => allowedBlockTypesForSection(
    docContext?.blockTypes.value ?? ['text', 'list', 'image', 'cta', 'embed'],
    sectionPolicy.value,
    docContext?.embedsEnabled.value ?? false,
));

watch(allowedTypes, (types) => {
    if (types.length > 0 && ! types.includes(selectedBlockType.value)) {
        selectedBlockType.value = types[0];
    }
}, { immediate: true });

const blocks = computed<ContentBlockPayload[]>(() => findBlocksInSlot(targetArticle.value, props.name, isEditable.value));

const showAddBar = computed(() => isEditable.value && (manage.value?.canAddBlock ?? false) && allowedTypes.value.length > 0);
const hasBlockStripActions = computed(() => Boolean(
    manage.value?.canToggleBlockVisibility
    || manage.value?.canReorderBlock
    || manage.value?.canDeleteBlock,
));
const showBlockStrip = computed(() => isEditable.value && manage.value !== null && hasBlockStripActions.value);

async function runMutation(action: () => Promise<void>): Promise<void> {
    busy.value = true;
    errorMessage.value = null;

    try {
        await action();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to update block.';
    } finally {
        busy.value = false;
    }
}

async function addBlock(): Promise<void> {
    if (docContext?.client === null || docContext === null || targetArticle.value === null || selectedBlockType.value === '') {
        return;
    }

    const type = selectedBlockType.value;
    const payload = defaultPayloadForBlockType(type, embedProvider.value);

    await runMutation(async () => {
        const refreshed = await docContext.client!.createBlock(targetArticle.value!.id, {
            type,
            slot: props.name,
            payload,
        });
        docContext.applyRefresh(refreshed);
    });
}

async function toggleBlockVisibility(block: ContentBlockPayload): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    await runMutation(async () => {
        const refreshed = await docContext.client!.updateBlock(block.id, { is_visible: ! block.is_visible });
        docContext.applyRefresh(refreshed);
    });
}

async function moveBlock(index: number, direction: -1 | 1): Promise<void> {
    if (docContext?.client === null || docContext === null || targetArticle.value === null) {
        return;
    }

    const list = blocks.value;
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) {
        return;
    }

    const ids = list.map((item) => item.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);

    await runMutation(async () => {
        const refreshed = await docContext.client!.reorderBlocks(targetArticle.value!.id, {
            slot: props.name,
            block_ids: ids,
        });
        docContext.applyRefresh(refreshed);
    });
}

async function deleteBlock(blockId: number): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    await runMutation(async () => {
        const refreshed = await docContext.client!.deleteBlock(blockId);
        confirmingBlockId.value = null;
        docContext.applyRefresh(refreshed);
    });
}
</script>

<template>
    <div
        v-if="blocks.length > 0 || showAddBar"
        :data-content-slot="name"
    >
        <template v-if="isEditable">
            <div
                v-for="(block, index) in blocks"
                :key="block.id"
                data-content-block-item
                :data-content-hidden="! block.is_visible ? 'true' : undefined"
                class="space-y-1.5"
            >
                <div
                    v-if="showBlockStrip || ! block.is_visible"
                    data-studeo-scope
                    data-content-block-controls
                    class="studeo-content-structural-bar flex flex-wrap items-center justify-between gap-2 rounded-(--studeo-radius-control) border px-2.5 py-1 text-xs"
                >
                    <div class="flex items-center gap-1.5">
                        <StudeoBadge
                            variant="neutral"
                            size="sm"
                        >
                            {{ block.type }}
                        </StudeoBadge>
                        <StudeoBadge
                            v-if="! block.is_visible"
                            data-content-block-hidden-badge
                            variant="warning"
                            size="sm"
                        >
                            Hidden
                        </StudeoBadge>
                    </div>
                    <div class="flex flex-wrap items-center gap-1">
                        <StudeoButton
                            v-if="manage?.canToggleBlockVisibility"
                            data-content-toggle-block-visibility
                            size="sm"
                            variant="ghost"
                            :disabled="busy"
                            @click="toggleBlockVisibility(block)"
                        >
                            {{ block.is_visible ? 'Hide' : 'Show' }}
                        </StudeoButton>
                        <StudeoButton
                            v-if="manage?.canReorderBlock"
                            data-content-block-move-up
                            size="sm"
                            variant="ghost"
                            :disabled="busy || index === 0"
                            @click="moveBlock(index, -1)"
                        >
                            Up
                        </StudeoButton>
                        <StudeoButton
                            v-if="manage?.canReorderBlock"
                            data-content-block-move-down
                            size="sm"
                            variant="ghost"
                            :disabled="busy || index === blocks.length - 1"
                            @click="moveBlock(index, 1)"
                        >
                            Down
                        </StudeoButton>
                        <template v-if="manage?.canDeleteBlock">
                            <StudeoButton
                                v-if="confirmingBlockId !== block.id"
                                data-content-delete-block
                                size="sm"
                                variant="danger"
                                :disabled="busy"
                                @click="confirmingBlockId = block.id"
                            >
                                Delete
                            </StudeoButton>
                            <template v-else>
                                <StudeoButton
                                    data-content-delete-block-confirm
                                    size="sm"
                                    variant="danger"
                                    :loading="busy"
                                    @click="deleteBlock(block.id)"
                                >
                                    Confirm
                                </StudeoButton>
                                <StudeoButton
                                    size="sm"
                                    variant="ghost"
                                    :disabled="busy"
                                    @click="confirmingBlockId = null"
                                >
                                    Cancel
                                </StudeoButton>
                            </template>
                        </template>
                    </div>
                </div>
                <ContentBlock :block="block" />
            </div>
        </template>
        <template v-else>
            <ContentBlock
                v-for="block in blocks"
                :key="block.id"
                :block="block"
            />
        </template>

        <div
            v-if="showAddBar"
            data-studeo-scope
            data-content-add-block-bar
            class="mt-3 flex flex-wrap items-end gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-2.5"
        >
            <StudeoSelect
                v-model="selectedBlockType"
                data-content-add-block-type
                size="sm"
                label="Block type"
                :options="allowedTypes"
                :disabled="busy"
            />
            <StudeoInput
                v-if="selectedBlockType === 'embed'"
                v-model="embedProvider"
                data-content-add-block-embed-provider
                size="sm"
                label="Embed provider"
                :disabled="busy"
            />
            <StudeoButton
                data-content-add-block
                size="sm"
                variant="secondary"
                :loading="busy"
                @click="addBlock"
            >
                Add Block
            </StudeoButton>
            <StudeoAlert
                v-if="errorMessage !== null"
                data-content-slot-error
                variant="danger"
                dismissible
                class="basis-full"
                @dismiss="errorMessage = null"
            >
                {{ errorMessage }}
            </StudeoAlert>
        </div>
    </div>
</template>
