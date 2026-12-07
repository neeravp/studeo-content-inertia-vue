<script setup lang="ts">
import {
    StudeoAlert,
    StudeoFileInput,
    StudeoInput,
    StudeoSelect,
    StudeoSwitch,
} from '@studeo/vue-ui';
import { computed, ref } from 'vue';

import { isFieldEditable, resolveMediaRequirement, useContentDocument } from '../../composables/contentContext';
import ContentFocalPicker from '../ContentFocalPicker.vue';

export interface ImageFormState {
    media_ref: string | null;
    media_preset: string;
    preview_url: string | null;
    alt_text: string;
    title: string;
    caption: string;
    link_url: string;
    focal_x: number | null;
    focal_y: number | null;
    frame: string;
    lightbox: boolean;
}

const props = withDefaults(defineProps<{
    form: ImageFormState;
    frameOptions: string[];
    disabled?: boolean;
    editableFields?: string[] | null;
}>(), {
    disabled: false,
    editableFields: null,
});

function canField(field: string): boolean {
    return isFieldEditable(props.editableFields, field);
}

const emit = defineEmits<{
    'update:form': [value: ImageFormState];
}>();

const docContext = useContentDocument();
const selectedFile = ref<File | null>(null);
const uploading = ref(false);
const uploadError = ref<string | null>(null);

const canUpload = computed(() => docContext?.abilities.value['content.media.upload'] === true);
const mediaRequirement = computed(() => resolveMediaRequirement(docContext, props.form.media_preset));
const maxBytes = computed(() => mediaRequirement.value.maxBytes);
const accept = computed(() => mediaRequirement.value.accept);

function patch(updates: Partial<ImageFormState>): void {
    emit('update:form', {
        ...props.form,
        ...updates,
    });
}

async function handleFileSelect(value: File | File[] | null): Promise<void> {
    const file = Array.isArray(value) ? (value[0] ?? null) : value;
    selectedFile.value = file;

    if (file === null || docContext?.client === null || docContext === null) {
        return;
    }

    uploading.value = true;
    uploadError.value = null;

    try {
        const doc = docContext.document.value;
        const result = await docContext.client.uploadMedia(file, {
            preset: props.form.media_preset || undefined,
            documentable_type: doc?.documentable_type,
            documentable_id: doc?.documentable_id,
        });
        patch({
            media_ref: result.media.media_ref,
            media_preset: result.media.preset ?? props.form.media_preset,
            preview_url: result.media.url,
        });
    } catch (error) {
        uploadError.value = error instanceof Error ? error.message : 'Unable to upload image.';
    } finally {
        uploading.value = false;
    }
}
</script>

<template>
    <div class="space-y-4">
        <template v-if="canField('media_ref')">
            <StudeoFileInput
                v-if="canUpload"
                :model-value="selectedFile"
                data-content-image-upload
                label="Upload image"
                :accept="accept"
                :max-size="maxBytes"
                :disabled="disabled || uploading"
                :error="uploadError ?? undefined"
                @update:model-value="handleFileSelect"
            />
            <StudeoAlert
                v-else
                variant="warning"
            >
                Media uploads are not permitted for your account.
            </StudeoAlert>
        </template>

        <ContentFocalPicker
            v-if="canField('focal_x') || canField('focal_y')"
            :focal-x="form.focal_x"
            :focal-y="form.focal_y"
            :image-url="form.preview_url"
            :disabled="disabled"
            :allow-x="canField('focal_x')"
            :allow-y="canField('focal_y')"
            @update:focal-x="(value) => patch({ focal_x: value })"
            @update:focal-y="(value) => patch({ focal_y: value })"
        />

        <StudeoInput
            v-if="canField('alt_text')"
            :model-value="form.alt_text"
            data-content-image-alt
            label="Alt text"
            :disabled="disabled"
            @update:model-value="(value) => patch({ alt_text: value })"
        />

        <StudeoInput
            v-if="canField('title')"
            :model-value="form.title"
            label="Title"
            :disabled="disabled"
            @update:model-value="(value) => patch({ title: value })"
        />

        <StudeoInput
            v-if="canField('caption')"
            :model-value="form.caption"
            label="Caption"
            :disabled="disabled"
            @update:model-value="(value) => patch({ caption: value })"
        />

        <StudeoInput
            v-if="canField('link_url')"
            :model-value="form.link_url"
            label="Link URL"
            :disabled="disabled"
            @update:model-value="(value) => patch({ link_url: value })"
        />

        <StudeoInput
            v-if="canField('media_preset')"
            :model-value="form.media_preset"
            data-content-image-preset
            label="Media preset"
            :disabled="disabled"
            @update:model-value="(value) => patch({ media_preset: value })"
        />

        <template v-if="canField('frame')">
            <StudeoSelect
                v-if="frameOptions.length > 0"
                :model-value="form.frame"
                label="Frame"
                placeholder="Default frame"
                :options="frameOptions"
                :disabled="disabled"
                @update:model-value="(value) => patch({ frame: value })"
            />
            <StudeoInput
                v-else
                :model-value="form.frame"
                label="Frame"
                :disabled="disabled"
                @update:model-value="(value) => patch({ frame: value })"
            />
        </template>

        <StudeoSwitch
            v-if="canField('lightbox')"
            :model-value="form.lightbox"
            label="Open in lightbox dialog"
            :disabled="disabled"
            @update:model-value="(value) => patch({ lightbox: value })"
        />
    </div>
</template>
