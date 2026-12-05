<script setup lang="ts">
import { StudeoButton } from '@studeo/vue-ui';
import { computed, ref } from 'vue';

import {
    canEditBlockInSection,
    findBlock,
    focalObjectPosition,
    isActiveDraftEditing,
    safeContentUrl,
    useContentArticle,
    useContentDocument,
    useContentSection,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentImageBlockPayload } from '../types';
import ContentLightboxDialog from './ContentLightboxDialog.vue';

const props = defineProps<{
    block?: ContentBlockPayload | null;
    path?: string | null;
    blockKey?: string | null;
}>();

const docContext = useContentDocument();
const sectionContext = useContentSection();
const articleContext = useContentArticle();
const lightboxRef = ref<InstanceType<typeof ContentLightboxDialog> | null>(null);

const resolvedBlock = computed<ContentBlockPayload | null>(() => {
    const candidate = props.block ?? findBlock(
        docContext?.document.value ?? null,
        articleContext?.value ?? null,
        props.path,
        props.blockKey,
    );

    if (candidate === null || candidate.type !== 'image') {
        return null;
    }

    return ! candidate.is_visible && ! isActiveDraftEditing(docContext) ? null : candidate;
});

const imagePayload = computed<ContentImageBlockPayload | null>(() => {
    if (resolvedBlock.value === null || resolvedBlock.value.payload === null) {
        return null;
    }

    return resolvedBlock.value.payload as ContentImageBlockPayload;
});

const canEdit = computed(() => canEditBlockInSection(docContext, sectionContext?.value?.key));
const mediaUrl = computed(() => safeContentUrl(imagePayload.value?.media?.url ?? null));
const safeLink = computed(() => safeContentUrl(imagePayload.value?.link_url ?? null));
const objectPosition = computed(() => focalObjectPosition(imagePayload.value?.focal_x, imagePayload.value?.focal_y));
const lightboxId = computed(() => (resolvedBlock.value === null ? '' : `content-lightbox-${resolvedBlock.value.id}`));

function openLightbox(event: Event): void {
    event.preventDefault();
    lightboxRef.value?.open();
}
</script>

<template>
    <figure
        v-if="resolvedBlock !== null && imagePayload !== null && imagePayload.media !== null && mediaUrl !== null"
        :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
        data-content-block-type="image"
        :data-content-frame="imagePayload.frame ?? undefined"
    >
        <a
            v-if="imagePayload.lightbox"
            :href="mediaUrl"
            :data-content-lightbox-open="lightboxId"
            aria-haspopup="dialog"
            @click="openLightbox"
        >
            <img
                :src="mediaUrl"
                :alt="imagePayload.alt_text"
                :srcset="imagePayload.media.srcset ?? undefined"
                :width="imagePayload.media.width ?? undefined"
                :height="imagePayload.media.height ?? undefined"
                :title="imagePayload.title ?? undefined"
                :style="objectPosition ? { objectPosition } : undefined"
                loading="lazy"
            >
        </a>
        <a
            v-else-if="safeLink !== null"
            :href="safeLink"
        >
            <img
                :src="mediaUrl"
                :alt="imagePayload.alt_text"
                :srcset="imagePayload.media.srcset ?? undefined"
                :width="imagePayload.media.width ?? undefined"
                :height="imagePayload.media.height ?? undefined"
                :title="imagePayload.title ?? undefined"
                :style="objectPosition ? { objectPosition } : undefined"
                loading="lazy"
            >
        </a>
        <img
            v-else
            :src="mediaUrl"
            :alt="imagePayload.alt_text"
            :srcset="imagePayload.media.srcset ?? undefined"
            :width="imagePayload.media.width ?? undefined"
            :height="imagePayload.media.height ?? undefined"
            :title="imagePayload.title ?? undefined"
            :style="objectPosition ? { objectPosition } : undefined"
            loading="lazy"
        >

        <figcaption v-if="imagePayload.caption">
            {{ imagePayload.caption }}
        </figcaption>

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
                Edit image
            </StudeoButton>
        </div>

        <ContentLightboxDialog
            v-if="imagePayload.lightbox"
            ref="lightboxRef"
            :dialog-id="lightboxId"
            :src="mediaUrl"
            :alt="imagePayload.alt_text"
            :caption="imagePayload.caption"
            :width="imagePayload.media.width"
            :height="imagePayload.media.height"
        />
    </figure>
    <figure
        v-else-if="resolvedBlock !== null && imagePayload !== null && canEdit"
        :data-content-block="resolvedBlock.key ?? String(resolvedBlock.id)"
        data-content-block-type="image"
        data-content-image-placeholder
        data-studeo-scope
        class="studeo-content-image-placeholder flex flex-col items-center justify-center gap-2 rounded-(--studeo-radius-container) border border-dashed border-(color:--studeo-color-border-strong) p-6 text-center"
    >
        <p class="text-sm text-(color:--studeo-color-text-muted)">
            Empty image slot{{ resolvedBlock.key ? ` (${resolvedBlock.key})` : '' }}
        </p>
        <StudeoButton
            :data-content-inspect-trigger="String(resolvedBlock.id)"
            size="sm"
            variant="secondary"
            @click="docContext?.openInspector(resolvedBlock.id)"
        >
            Upload or select image
        </StudeoButton>
    </figure>
</template>
