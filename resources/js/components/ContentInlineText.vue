<script setup lang="ts">
import { StudeoAlert, StudeoButton, StudeoTextarea } from '@studeo/vue-ui';
import { computed, ref, watch } from 'vue';

import {
    isFieldEditable,
    resolveBlockEditableFields,
    useContentDocument,
} from '../composables/contentContext';
import type { ContentBlockPayload, ContentTextBlockPayload } from '../types';
import ContentSanitizedHtml from './ContentSanitizedHtml';

const props = defineProps<{
    block: ContentBlockPayload;
    payload: ContentTextBlockPayload;
}>();

const docContext = useContentDocument();
const editing = ref(false);
const draftContent = ref(props.payload.content);
const saving = ref(false);
const errorMessage = ref<string | null>(null);

const editableFields = computed(() => resolveBlockEditableFields(docContext, props.block.id));
const canEditContent = computed(() => isFieldEditable(editableFields.value, 'content'));
const hasInspectableFields = computed(() => editableFields.value === null || editableFields.value.length > 0);
const canInspectOtherFields = computed(() => isFieldEditable(editableFields.value, 'title')
    || isFieldEditable(editableFields.value, 'format'));

watch(() => props.payload.content, (nextValue) => {
    if (! editing.value) {
        draftContent.value = nextValue;
    }
});

function beginEditing(): void {
    if (! canEditContent.value) {
        return;
    }

    draftContent.value = props.payload.content;
    errorMessage.value = null;
    editing.value = true;
}

function cancelEditing(): void {
    draftContent.value = props.payload.content;
    errorMessage.value = null;
    editing.value = false;
}

async function saveInline(): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    saving.value = true;
    errorMessage.value = null;

    try {
        const refreshed = await docContext.client.updateBlock(props.block.id, {
            payload: {
                content: draftContent.value,
            },
        });
        docContext.applyRefresh(refreshed);
        editing.value = false;
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to save text block.';
    } finally {
        saving.value = false;
    }
}

function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
        event.preventDefault();
        cancelEditing();

        return;
    }

    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        void saveInline();
    }
}
</script>

<template>
    <div
        :data-content-block="block.key ?? String(block.id)"
        data-content-block-type="text"
    >
        <h3
            v-if="payload.title"
            data-content-text-title
        >
            {{ payload.title }}
        </h3>

        <div
            v-if="! editing"
            class="group relative"
        >
            <p
                v-if="payload.format === 'plain'"
                data-content-text-body
            >
                {{ payload.content }}
            </p>
            <ContentSanitizedHtml
                v-else
                :html="payload.rendered_html"
            />

            <div
                v-if="canEditContent || hasInspectableFields"
                data-studeo-scope
                class="mt-2 flex flex-wrap items-center gap-2"
            >
                <StudeoButton
                    v-if="canEditContent"
                    :data-content-inline-trigger="String(block.id)"
                    size="sm"
                    variant="secondary"
                    @click="beginEditing"
                >
                    Edit text
                </StudeoButton>
                <StudeoButton
                    v-if="hasInspectableFields"
                    :data-content-inspect-trigger="String(block.id)"
                    size="sm"
                    variant="ghost"
                    @click="docContext?.openInspector(block.id)"
                >
                    Inspect
                </StudeoButton>
            </div>
        </div>

        <div
            v-else
            data-studeo-scope
            :data-content-inline-input="String(block.id)"
            class="space-y-2 rounded-(--studeo-radius-container) border border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) p-3"
            @keydown="onKeydown"
        >
            <StudeoTextarea
                v-model="draftContent"
                :rows="4"
                label="Content"
                :disabled="saving"
            />

            <StudeoAlert
                v-if="errorMessage !== null"
                variant="danger"
                dismissible
                @dismiss="errorMessage = null"
            >
                {{ errorMessage }}
            </StudeoAlert>

            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <StudeoButton
                        :data-content-inline-save="String(block.id)"
                        size="sm"
                        variant="primary"
                        :loading="saving"
                        @click="saveInline"
                    >
                        Save
                    </StudeoButton>
                    <StudeoButton
                        :data-content-inline-cancel="String(block.id)"
                        size="sm"
                        variant="secondary"
                        :disabled="saving"
                        @click="cancelEditing"
                    >
                        Cancel
                    </StudeoButton>
                </div>
                <StudeoButton
                    v-if="canInspectOtherFields"
                    :data-content-inspect-trigger="String(block.id)"
                    size="sm"
                    variant="ghost"
                    :disabled="saving"
                    @click="docContext?.openInspector(block.id)"
                >
                    Edit title &amp; format
                </StudeoButton>
            </div>
        </div>
    </div>
</template>
