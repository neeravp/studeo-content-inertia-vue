<script setup lang="ts">
import { StudeoButton } from '@studeo/vue-ui';
import { computed } from 'vue';

import {
    canEditBlockInSection,
    findBlock,
    isActiveDraftEditing,
    normalizeListVariant,
    useContentArticle,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentListBlockPayload } from '../types';
import ContentListItems from './ContentListItems.vue';

const props = defineProps<{
    block?: ContentBlockPayload | null;
    path?: string | null;
    blockKey?: string | null;
}>();

const docContext = useContentDocument();
const sectionContext = useContentSection();
const articleContext = useContentArticle();

const resolvedBlock = computed<ContentBlockPayload | null>(() => {
    const candidate = props.block ?? findBlock(
        docContext?.document.value ?? null,
        articleContext?.value ?? null,
        props.path,
        props.blockKey,
    );

    if (candidate === null || candidate.type !== 'list') {
        return null;
    }

    return ! candidate.is_visible && ! isActiveDraftEditing(docContext) ? null : candidate;
});

const listPayload = computed<ContentListBlockPayload | null>(() => {
    if (resolvedBlock.value === null || resolvedBlock.value.payload === null) {
        return null;
    }

    return resolvedBlock.value.payload as ContentListBlockPayload;
});

const variant = computed(() => normalizeListVariant(listPayload.value?.variant));
const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
</script>

<template>
    <div
        v-if="resolvedBlock !== null && listPayload !== null"
        :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
        data-content-block-type="list"
        :data-content-variant="variant"
    >
        <h3
            v-if="listPayload.title"
            data-content-list-title
        >
            {{ listPayload.title }}
        </h3>
        <p
            v-if="listPayload.intro"
            data-content-list-intro
        >
            {{ listPayload.intro }}
        </p>
        <ContentListItems
            v-if="listPayload.items.length > 0"
            :items="listPayload.items"
            :variant="variant"
        />
        <p
            v-if="listPayload.outro"
            data-content-list-outro
        >
            {{ listPayload.outro }}
        </p>
        <div
            v-if="canEdit"
            data-studeo-scope
            class="mt-2"
        >
            <StudeoButton
                :data-content-inspect-trigger="String(resolvedBlock.id)"
                size="sm"
                variant="secondary"
                @click="docContext?.openInspector(resolvedBlock.id)"
            >
                Edit list
            </StudeoButton>
        </div>
    </div>
</template>
