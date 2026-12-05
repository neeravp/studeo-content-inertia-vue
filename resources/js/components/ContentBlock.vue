<script setup lang="ts">
import { StudeoBadge, StudeoButton } from '@studeo/vue-ui';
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
import type { ContentBlockPayload } from '../types';
import ContentCta from './ContentCta.vue';
import ContentEmbed from './ContentEmbed.vue';
import ContentImage from './ContentImage.vue';
import ContentList from './ContentList.vue';
import ContentText from './ContentText.vue';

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

    if (candidate === null) {
        return null;
    }

    if (! candidate.is_visible && ! isActiveDraftEditing(docContext)) {
        return null;
    }

    return candidate;
});

const customComponent = computed(() => {
    if (resolvedBlock.value === null) {
        return null;
    }

    return renderers.blocks?.[resolvedBlock.value.type] ?? null;
});

const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
</script>

<template>
    <template v-if="resolvedBlock !== null">
        <ContentText
            v-if="resolvedBlock.type === 'text'"
            :block="resolvedBlock"
        />
        <ContentList
            v-else-if="resolvedBlock.type === 'list'"
            :block="resolvedBlock"
        />
        <ContentImage
            v-else-if="resolvedBlock.type === 'image'"
            :block="resolvedBlock"
        />
        <ContentCta
            v-else-if="resolvedBlock.type === 'cta'"
            :block="resolvedBlock"
        />
        <ContentEmbed
            v-else-if="resolvedBlock.type === 'embed'"
            :block="resolvedBlock"
        />
        <div
            v-else-if="customComponent !== null"
            :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
            :data-content-block-type="resolvedBlock.type"
        >
            <component
                :is="customComponent"
                :block="resolvedBlock"
                :payload="resolvedBlock.payload"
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
                    Inspect {{ resolvedBlock.type }}
                </StudeoButton>
            </div>
        </div>
        <div
            v-else-if="canEdit"
            :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
            :data-content-block-type="resolvedBlock.type"
            data-content-custom-placeholder
            data-studeo-scope
            class="flex items-center justify-between gap-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3 text-sm"
        >
            <StudeoBadge variant="neutral">
                Custom block: {{ resolvedBlock.type }}
            </StudeoBadge>
            <StudeoButton
                :data-content-inspect-trigger="String(resolvedBlock.id)"
                size="sm"
                variant="secondary"
                @click="docContext?.openInspector(resolvedBlock.id)"
            >
                Inspect {{ resolvedBlock.type }}
            </StudeoButton>
        </div>
    </template>
</template>
