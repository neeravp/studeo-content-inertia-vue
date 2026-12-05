<script setup lang="ts">
import { computed } from 'vue';

import {
    canEditBlockInSection,
    findBlock,
    isActiveDraftEditing,
    useContentArticle,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentTextBlockPayload } from '../types';
import ContentInlineText from './ContentInlineText.vue';
import ContentSanitizedHtml from './ContentSanitizedHtml';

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

    if (candidate === null || candidate.type !== 'text') {
        return null;
    }

    return ! candidate.is_visible && ! isActiveDraftEditing(docContext) ? null : candidate;
});

const textPayload = computed<ContentTextBlockPayload | null>(() => {
    if (resolvedBlock.value === null || resolvedBlock.value.payload === null) {
        return null;
    }

    return resolvedBlock.value.payload as ContentTextBlockPayload;
});

const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
</script>

<template>
    <template v-if="resolvedBlock !== null && textPayload !== null">
        <ContentInlineText
            v-if="canEdit"
            :block="resolvedBlock"
            :payload="textPayload"
        />
        <div
            v-else
            :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
            data-content-block-type="text"
        >
            <h3
                v-if="textPayload.title"
                data-content-text-title
            >
                {{ textPayload.title }}
            </h3>
            <p
                v-if="textPayload.format === 'plain'"
                data-content-text-body
            >
                {{ textPayload.content }}
            </p>
            <ContentSanitizedHtml
                v-else
                :html="textPayload.rendered_html"
            />
        </div>
    </template>
</template>
