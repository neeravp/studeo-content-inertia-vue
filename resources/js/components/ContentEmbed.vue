<script setup lang="ts">
import { StudeoButton } from '@studeo/vue-ui';
import { computed } from 'vue';

import {
    canEditBlockInSection,
    findBlock,
    isActiveDraftEditing,
    useContentArticle,
    useContentDocument,
    useContentRenderers,
    useContentSection,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentEmbedBlockPayload } from '../types';

const props = defineProps<{
    block?: ContentBlockPayload | null;
    path?: string | null;
    blockKey?: string | null;
}>();

const docContext = useContentDocument();
const sectionContext = useContentSection();
const articleContext = useContentArticle();
const renderers = useContentRenderers();

const resolvedBlock = computed<ContentBlockPayload | null>(() => {
    const candidate = props.block ?? findBlock(
        docContext?.document.value ?? null,
        articleContext?.value ?? null,
        props.path,
        props.blockKey,
    );

    if (candidate === null || candidate.type !== 'embed') {
        return null;
    }

    return ! candidate.is_visible && ! isActiveDraftEditing(docContext) ? null : candidate;
});

const embedPayload = computed<ContentEmbedBlockPayload | null>(() => {
    if (resolvedBlock.value === null || resolvedBlock.value.payload === null) {
        return null;
    }

    return resolvedBlock.value.payload as ContentEmbedBlockPayload;
});

const providerComponent = computed(() => {
    if (! (docContext?.embedsEnabled.value ?? false) || embedPayload.value === null) {
        return null;
    }

    return renderers.embeds?.[embedPayload.value.provider] ?? null;
});

const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
</script>

<template>
    <div
        v-if="resolvedBlock !== null && embedPayload !== null && providerComponent !== null"
        :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
        data-content-block-type="embed"
        :data-content-embed-provider="embedPayload.provider"
    >
        <component
            :is="providerComponent"
            :block="resolvedBlock"
            :embed="embedPayload"
            :resolved="embedPayload.resolved"
        />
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
                Edit embed
            </StudeoButton>
        </div>
    </div>
    <div
        v-else-if="resolvedBlock !== null && embedPayload !== null && canEdit"
        :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
        data-content-block-type="embed"
        data-content-embed-placeholder
        data-studeo-scope
        class="flex items-center justify-between gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3 text-sm"
    >
        <span class="text-(color:--studeo-color-text-muted)">
            Embed: {{ embedPayload.provider || 'unconfigured' }}
        </span>
        <StudeoButton
            :data-content-inspect-trigger="String(resolvedBlock.id)"
            size="sm"
            variant="secondary"
            @click="docContext?.openInspector(resolvedBlock.id)"
        >
            Edit embed
        </StudeoButton>
    </div>
</template>
