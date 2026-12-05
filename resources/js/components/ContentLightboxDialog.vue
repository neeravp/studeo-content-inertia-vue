<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
    dialogId: string;
    src: string;
    alt: string;
    caption?: string | null;
    width?: number | null;
    height?: number | null;
}>();

const dialogRef = ref<HTMLDialogElement | null>(null);

function open(): void {
    const el = dialogRef.value;

    if (el !== null && ! el.open) {
        el.showModal();
    }
}

function close(): void {
    const el = dialogRef.value;

    if (el !== null && el.open) {
        el.close();
    }
}

defineExpose({ open, close });
</script>

<template>
    <dialog
        :id="props.dialogId"
        ref="dialogRef"
        data-content-lightbox
        :aria-label="props.alt || 'Image preview'"
    >
        <div data-content-lightbox-body>
            <button
                type="button"
                data-content-lightbox-close
                aria-label="Close"
                @click="close"
            >
                &times;
            </button>
            <img
                :src="props.src"
                :alt="props.alt"
                :width="props.width ?? undefined"
                :height="props.height ?? undefined"
            >
            <p v-if="props.caption">
                {{ props.caption }}
            </p>
        </div>
    </dialog>
</template>
