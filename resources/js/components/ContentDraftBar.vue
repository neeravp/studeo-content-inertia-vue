<script setup lang="ts">
import {
    StudeoAlert,
    StudeoBadge,
    StudeoButton,
    StudeoDialog,
} from '@studeo/vue-ui';
import { computed, ref } from 'vue';

import { useContentDocument } from '../composables/contentContext';

const docContext = useContentDocument();
const busy = ref(false);
const errorMessage = ref<string | null>(null);
const confirmMode = ref<'publish' | 'discard' | null>(null);

const documentData = computed(() => docContext?.document.value ?? null);
const hasDraft = computed(() => docContext?.hasDraft.value ?? false);
const preview = computed(() => docContext?.preview.value ?? false);
const abilities = computed(() => docContext?.abilities.value ?? {});

const canStartDraft = computed(() => ! hasDraft.value && abilities.value['content.document.create'] === true);
const canPublish = computed(() => hasDraft.value && abilities.value['content.document.publish'] === true);
const canDiscard = computed(() => hasDraft.value && abilities.value['content.document.discard_draft'] === true);

function resolveError(error: unknown): string {
    return error instanceof Error ? error.message : 'Unable to update draft state.';
}

async function startDraft(): Promise<void> {
    if (docContext?.client === null || docContext === null || documentData.value === null) {
        return;
    }

    busy.value = true;
    errorMessage.value = null;

    try {
        const refreshed = await docContext.client.startDraft({
            documentable_type: documentData.value.documentable_type,
            documentable_id: documentData.value.documentable_id,
            blueprint_key: documentData.value.blueprint_key,
        });
        docContext.applyRefresh(refreshed);
    } catch (error) {
        errorMessage.value = resolveError(error);
    } finally {
        busy.value = false;
    }
}

async function confirmDraftAction(): Promise<void> {
    if (docContext?.client === null || docContext === null || documentData.value === null || confirmMode.value === null) {
        return;
    }

    const mode = confirmMode.value;
    busy.value = true;
    errorMessage.value = null;

    try {
        const target = {
            documentable_type: documentData.value.documentable_type,
            documentable_id: documentData.value.documentable_id,
        };
        const refreshed = mode === 'publish'
            ? await docContext.client.promoteDraft(target)
            : await docContext.client.discardDraft(target);
        docContext.applyRefresh(refreshed);
        confirmMode.value = null;
    } catch (error) {
        errorMessage.value = resolveError(error);
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <div
        v-if="docContext !== null && docContext.editable.value && documentData !== null"
        data-studeo-scope
        data-content-draft-bar
        class="studeo-content-editor-bar mb-4 flex flex-wrap items-center justify-between gap-3 rounded-(--studeo-radius-container) border px-4 py-2.5"
    >
        <div class="flex flex-wrap items-center gap-2">
            <StudeoBadge
                data-content-draft-status
                :variant="hasDraft ? 'warning' : 'success'"
                dot
            >
                {{ hasDraft ? 'Draft' : 'Published' }}
            </StudeoBadge>
            <span class="text-xs text-(color:--studeo-color-text-muted)">
                v{{ documentData.version }}
            </span>
            <span
                v-if="canStartDraft"
                data-content-draft-readonly-hint
                class="text-xs text-(color:--studeo-color-text-muted)"
            >
                Start a draft to edit this page.
            </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <StudeoButton
                v-if="canStartDraft"
                data-content-draft-start
                size="sm"
                variant="primary"
                :loading="busy"
                @click="startDraft"
            >
                Start Draft
            </StudeoButton>

            <StudeoButton
                v-if="hasDraft"
                data-content-preview-toggle
                size="sm"
                variant="secondary"
                :disabled="busy"
                @click="docContext.togglePreview()"
            >
                {{ preview ? 'Exit Preview' : 'Preview' }}
            </StudeoButton>

            <StudeoButton
                v-if="canPublish && ! preview"
                data-content-publish-trigger
                size="sm"
                variant="primary"
                :disabled="busy"
                @click="confirmMode = 'publish'"
            >
                Publish
            </StudeoButton>

            <StudeoButton
                v-if="canDiscard && ! preview"
                data-content-discard-trigger
                size="sm"
                variant="danger"
                :disabled="busy"
                @click="confirmMode = 'discard'"
            >
                Discard Draft
            </StudeoButton>
        </div>

        <StudeoAlert
            v-if="errorMessage !== null"
            data-content-draft-error
            variant="danger"
            dismissible
            class="basis-full"
            @dismiss="errorMessage = null"
        >
            {{ errorMessage }}
        </StudeoAlert>

        <StudeoDialog
            :open="confirmMode !== null"
            size="sm"
            @update:open="(open) => { if (! open) confirmMode = null; }"
        >
            <template #title>
                {{ confirmMode === 'publish' ? 'Publish draft changes?' : 'Discard draft changes?' }}
            </template>

            <p class="text-sm text-(color:--studeo-color-text-muted)">
                {{
                    confirmMode === 'publish'
                        ? 'Publishing promotes the current draft to the live published document.'
                        : 'Discarding permanently deletes the current draft and reverts to the published version.'
                }}
            </p>

            <template #footer>
                <StudeoButton
                    size="sm"
                    variant="secondary"
                    :disabled="busy"
                    @click="confirmMode = null"
                >
                    Cancel
                </StudeoButton>
                <StudeoButton
                    v-if="confirmMode === 'publish'"
                    data-content-publish-confirm
                    size="sm"
                    variant="primary"
                    :loading="busy"
                    @click="confirmDraftAction"
                >
                    Confirm Publish
                </StudeoButton>
                <StudeoButton
                    v-else
                    data-content-discard-confirm
                    size="sm"
                    variant="danger"
                    :loading="busy"
                    @click="confirmDraftAction"
                >
                    Confirm Discard
                </StudeoButton>
            </template>
        </StudeoDialog>
    </div>
</template>
