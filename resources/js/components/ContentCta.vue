<script setup lang="ts">
import { StudeoButton } from '@studeo/vue-ui';
import { computed } from 'vue';

import {
    canEditBlockInSection,
    findBlock,
    isActiveDraftEditing,
    safeContentUrl,
    useContentArticle,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentCtaBlockPayload } from '../types';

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

    if (candidate === null || candidate.type !== 'cta') {
        return null;
    }

    return ! candidate.is_visible && ! isActiveDraftEditing(docContext) ? null : candidate;
});

const ctaPayload = computed<ContentCtaBlockPayload | null>(() => {
    if (resolvedBlock.value === null || resolvedBlock.value.payload === null) {
        return null;
    }

    return resolvedBlock.value.payload as ContentCtaBlockPayload;
});

const safeHref = computed(() => safeContentUrl(ctaPayload.value?.url ?? null));
const relValue = computed(() => (ctaPayload.value?.target === '_blank' ? 'noopener noreferrer' : undefined));
const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
</script>

<template>
    <template v-if="resolvedBlock !== null && ctaPayload !== null && safeHref !== null">
        <a
            :href="safeHref"
            :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
            data-content-block-type="cta"
            :data-content-variant="ctaPayload.variant ?? undefined"
            :data-content-icon="ctaPayload.icon ?? undefined"
            :target="ctaPayload.target ?? undefined"
            :rel="relValue"
        >
            {{ ctaPayload.label }}
        </a>
        <span
            v-if="canEdit"
            data-studeo-scope
            class="ml-2 inline-flex align-middle"
        >
            <StudeoButton
                :data-content-inspect-trigger="String(resolvedBlock.id)"
                size="sm"
                variant="secondary"
                @click="docContext?.openInspector(resolvedBlock.id)"
            >
                Edit CTA
            </StudeoButton>
        </span>
    </template>
</template>
