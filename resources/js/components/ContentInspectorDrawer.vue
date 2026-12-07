<script setup lang="ts">
import {
    StudeoAlert,
    StudeoBadge,
    StudeoButton,
    StudeoInput,
    StudeoSelect,
    StudeoTextarea,
} from '@studeo/vue-ui';
import { computed, ref, watch } from 'vue';

import {
    filterPayloadByAllowedFields,
    findBlockById,
    isActiveDraftEditing,
    isFieldEditable,
    resolveBlockEditableFields,
    resolveListItemEditableFields,
    useContentDocument,
    useContentRenderers,
} from '../composables/contentContext';
import type {
    ContentCtaBlockPayload,
    ContentEmbedBlockPayload,
    ContentImageBlockPayload,
    ContentListBlockPayload,
    ContentTextBlockPayload,
} from '../types';
import InspectorImageFields, { type ImageFormState } from './inspector/InspectorImageFields.vue';
import InspectorListItems from './inspector/InspectorListItems.vue';

const docContext = useContentDocument();
const renderers = useContentRenderers();

const activeMatch = computed(() => findBlockById(
    docContext?.document.value ?? null,
    docContext?.activeInspectorBlockId.value ?? null,
));
const activeBlock = computed(() => activeMatch.value?.block ?? null);
const editableFields = computed(() => resolveBlockEditableFields(docContext, activeBlock.value?.id));
const listItemEditableFields = computed(() => resolveListItemEditableFields(docContext, activeBlock.value?.id));
const hasListBlockFields = computed(() => canField('title')
    || canField('intro')
    || canField('variant')
    || canField('outro'));

function canField(field: string): boolean {
    return isFieldEditable(editableFields.value, field);
}

const customEditorComponent = computed(() => {
    if (activeBlock.value === null) {
        return null;
    }

    return renderers.blockEditors?.[activeBlock.value.type] ?? null;
});

const canSaveBlock = computed(() => activeBlock.value !== null
    && (customEditorComponent.value !== null
        || ['text', 'image', 'list', 'cta', 'embed'].includes(activeBlock.value.type)));

const saving = ref(false);
const errorMessage = ref<string | null>(null);

const textForm = ref({ title: '', format: 'plain' as 'plain' | 'markdown' | 'html', content: '' });
const imageForm = ref<ImageFormState>({
    media_ref: null,
    media_preset: '',
    preview_url: null,
    alt_text: '',
    title: '',
    caption: '',
    link_url: '',
    focal_x: 50,
    focal_y: 50,
    frame: '',
    lightbox: false,
});
const listForm = ref({ title: '', intro: '', outro: '', variant: 'bullet' });
const ctaForm = ref({ label: '', url: '/', target: '_self' as '_self' | '_blank', variant: '', icon: '' });
const embedForm = ref<{ provider: string; reference: string; params: Array<{ key: string; value: string }> }>({
    provider: '',
    reference: '',
    params: [],
});
const customPayload = ref<Record<string, unknown>>({});

const listVariantOptions = computed(() => docContext?.presets.value.list_variants ?? ['bullet', 'numbered', 'key_value', 'accordion', 'cards']);
const imageFrameOptions = computed(() => docContext?.presets.value.image_frames ?? []);
const ctaVariantOptions = computed(() => docContext?.presets.value.cta_variants ?? []);

watch(activeBlock, (block) => {
    errorMessage.value = null;

    if (block === null || block.payload === null) {
        return;
    }

    if (block.type === 'text') {
        const p = block.payload as ContentTextBlockPayload;
        textForm.value = { title: p.title ?? '', format: p.format, content: p.content };
    } else if (block.type === 'image') {
        const p = block.payload as ContentImageBlockPayload;
        imageForm.value = {
            media_ref: p.media_ref,
            media_preset: p.media_preset ?? '',
            preview_url: p.media?.url ?? null,
            alt_text: p.alt_text ?? '',
            title: p.title ?? '',
            caption: p.caption ?? '',
            link_url: p.link_url ?? '',
            focal_x: p.focal_x,
            focal_y: p.focal_y,
            frame: p.frame ?? '',
            lightbox: p.lightbox,
        };
    } else if (block.type === 'list') {
        const p = block.payload as ContentListBlockPayload;
        listForm.value = { title: p.title ?? '', intro: p.intro ?? '', outro: p.outro ?? '', variant: p.variant || 'bullet' };
    } else if (block.type === 'cta') {
        const p = block.payload as ContentCtaBlockPayload;
        ctaForm.value = {
            label: p.label,
            url: p.url,
            target: p.target === '_blank' ? '_blank' : '_self',
            variant: p.variant ?? '',
            icon: p.icon ?? '',
        };
    } else if (block.type === 'embed') {
        const p = block.payload as ContentEmbedBlockPayload;
        embedForm.value = {
            provider: p.provider,
            reference: p.reference ?? '',
            params: Object.entries(p.params ?? {}).map(([key, value]) => ({
                key,
                value: value === null || value === undefined ? '' : String(value),
            })),
        };
    } else {
        customPayload.value = { ...(block.payload as Record<string, unknown>) };
    }
}, { immediate: true });

function buildPayload(): Record<string, unknown> | null {
    const block = activeBlock.value;

    if (block === null) {
        return null;
    }

    if (block.type === 'text') {
        return filterPayloadByAllowedFields({
            title: textForm.value.title.trim() || null,
            format: textForm.value.format,
            content: textForm.value.content,
        }, editableFields.value);
    }

    if (block.type === 'image') {
        return filterPayloadByAllowedFields({
            media_ref: imageForm.value.media_ref,
            media_preset: imageForm.value.media_preset.trim() || null,
            alt_text: imageForm.value.alt_text,
            title: imageForm.value.title.trim() || null,
            caption: imageForm.value.caption.trim() || null,
            link_url: imageForm.value.link_url.trim() || null,
            focal_x: imageForm.value.focal_x,
            focal_y: imageForm.value.focal_y,
            frame: imageForm.value.frame.trim() || null,
            lightbox: imageForm.value.lightbox,
        }, editableFields.value);
    }

    if (block.type === 'list') {
        return filterPayloadByAllowedFields({
            title: listForm.value.title.trim() || null,
            intro: listForm.value.intro.trim() || null,
            outro: listForm.value.outro.trim() || null,
            variant: listForm.value.variant,
        }, editableFields.value);
    }

    if (block.type === 'cta') {
        return filterPayloadByAllowedFields({
            label: ctaForm.value.label,
            url: ctaForm.value.url,
            target: ctaForm.value.target,
            variant: ctaForm.value.variant.trim() || null,
            icon: ctaForm.value.icon.trim() || null,
        }, editableFields.value);
    }

    if (block.type === 'embed') {
        const params: Record<string, string> = {};
        for (const row of embedForm.value.params) {
            if (row.key.trim() !== '') {
                params[row.key.trim()] = row.value;
            }
        }

        return filterPayloadByAllowedFields({
            provider: embedForm.value.provider,
            reference: embedForm.value.reference.trim() || null,
            params,
        }, editableFields.value);
    }

    return customPayload.value;
}

async function saveBlock(): Promise<void> {
    if (activeBlock.value === null || docContext?.client === null || docContext === null) {
        return;
    }

    const payload = buildPayload();

    if (payload === null) {
        return;
    }

    saving.value = true;
    errorMessage.value = null;

    try {
        const refreshed = await docContext.client.updateBlock(activeBlock.value.id, { payload });
        docContext.applyRefresh(refreshed);
        docContext.closeInspector();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to save block changes.';
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <aside
        v-if="activeBlock !== null && isActiveDraftEditing(docContext) && docContext !== null"
        data-studeo-scope
        data-content-inspector-drawer
        role="dialog"
        aria-modal="true"
        :aria-label="`Inspect ${activeBlock.type} block`"
        class="studeo-content-drawer fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-(color:--studeo-color-border) bg-(color:--studeo-color-surface) text-(color:--studeo-color-text) shadow-xl"
    >
        <div class="flex items-center justify-between border-b border-(color:--studeo-color-border) px-5 py-4">
            <div class="flex items-center gap-2">
                <h3 class="text-base font-semibold">
                    Block Inspector
                </h3>
                <StudeoBadge variant="accent">
                    {{ activeBlock.type }}
                </StudeoBadge>
            </div>
            <div class="flex items-center gap-2">
                <StudeoButton
                    v-if="canSaveBlock"
                    data-content-inspector-header-save
                    size="sm"
                    variant="primary"
                    :loading="saving"
                    @click="saveBlock"
                >
                    Save
                </StudeoButton>
                <StudeoButton
                    data-content-inspector-close
                    size="sm"
                    variant="ghost"
                    @click="docContext.closeInspector()"
                >
                    Close
                </StudeoButton>
            </div>
        </div>

        <div class="flex-1 space-y-4 overflow-y-auto p-5">
            <StudeoAlert
                v-if="errorMessage !== null"
                data-content-inspector-error
                variant="danger"
                dismissible
                @dismiss="errorMessage = null"
            >
                {{ errorMessage }}
            </StudeoAlert>

            <div
                v-if="activeBlock.type === 'text'"
                class="space-y-4"
            >
                <StudeoInput
                    v-if="canField('title')"
                    v-model="textForm.title"
                    label="Title"
                    :disabled="saving"
                />
                <StudeoSelect
                    v-if="canField('format')"
                    v-model="textForm.format"
                    label="Format"
                    :options="['plain', 'markdown', 'html']"
                    :disabled="saving"
                />
                <StudeoTextarea
                    v-if="canField('content')"
                    v-model="textForm.content"
                    label="Content"
                    :rows="6"
                    :disabled="saving"
                />
            </div>

            <InspectorImageFields
                v-else-if="activeBlock.type === 'image'"
                :form="imageForm"
                :frame-options="imageFrameOptions"
                :editable-fields="editableFields"
                :disabled="saving"
                @update:form="imageForm = $event"
            />

            <div
                v-else-if="activeBlock.type === 'list'"
                class="space-y-4"
            >
                <StudeoInput
                    v-if="canField('title')"
                    v-model="listForm.title"
                    label="Title"
                    :disabled="saving"
                />
                <StudeoTextarea
                    v-if="canField('intro')"
                    v-model="listForm.intro"
                    label="Intro"
                    :rows="2"
                    :disabled="saving"
                />
                <StudeoSelect
                    v-if="canField('variant')"
                    v-model="listForm.variant"
                    label="Variant"
                    :options="listVariantOptions"
                    :disabled="saving"
                />
                <StudeoTextarea
                    v-if="canField('outro')"
                    v-model="listForm.outro"
                    label="Outro"
                    :rows="2"
                    :disabled="saving"
                />
                <InspectorListItems
                    :block-id="activeBlock.id"
                    :items="(activeBlock.payload as ContentListBlockPayload | null)?.items ?? []"
                    :editable-fields="listItemEditableFields"
                    :has-block-fields="hasListBlockFields"
                />
            </div>

            <div
                v-else-if="activeBlock.type === 'cta'"
                class="space-y-4"
            >
                <StudeoInput
                    v-if="canField('label')"
                    v-model="ctaForm.label"
                    label="Label"
                    :disabled="saving"
                />
                <StudeoInput
                    v-if="canField('url')"
                    v-model="ctaForm.url"
                    label="URL"
                    :disabled="saving"
                />
                <StudeoSelect
                    v-if="canField('target')"
                    v-model="ctaForm.target"
                    label="Target"
                    :options="[
                        { value: '_self', label: 'Same tab (_self)' },
                        { value: '_blank', label: 'New tab (_blank)' },
                    ]"
                    :disabled="saving"
                />
                <template v-if="canField('variant')">
                    <StudeoSelect
                        v-if="ctaVariantOptions.length > 0"
                        v-model="ctaForm.variant"
                        label="Variant"
                        placeholder="Default variant"
                        :options="ctaVariantOptions"
                        :disabled="saving"
                    />
                    <StudeoInput
                        v-else
                        v-model="ctaForm.variant"
                        label="Variant"
                        :disabled="saving"
                    />
                </template>
                <StudeoInput
                    v-if="canField('icon')"
                    v-model="ctaForm.icon"
                    label="Icon"
                    :disabled="saving"
                />
            </div>

            <div
                v-else-if="activeBlock.type === 'embed'"
                class="space-y-4"
            >
                <StudeoAlert
                    v-if="! docContext.embedsEnabled.value"
                    variant="warning"
                >
                    Embeds are disabled in configuration.
                </StudeoAlert>
                <StudeoInput
                    v-if="canField('provider')"
                    v-model="embedForm.provider"
                    data-content-embed-provider-input
                    label="Provider"
                    :disabled="saving"
                />
                <StudeoInput
                    v-if="canField('reference')"
                    v-model="embedForm.reference"
                    label="Reference"
                    :disabled="saving"
                />
                <div
                    v-if="canField('params')"
                    class="space-y-2"
                >
                    <div class="flex items-center justify-between">
                        <span class="text-sm font-medium">Parameters</span>
                        <StudeoButton
                            size="sm"
                            variant="secondary"
                            :disabled="saving"
                            @click="embedForm.params.push({ key: '', value: '' })"
                        >
                            Add param
                        </StudeoButton>
                    </div>
                    <div
                        v-for="(row, index) in embedForm.params"
                        :key="index"
                        class="grid grid-cols-[1fr_1fr_auto] items-end gap-2"
                    >
                        <StudeoInput
                            v-model="row.key"
                            label="Key"
                            :disabled="saving"
                        />
                        <StudeoInput
                            v-model="row.value"
                            label="Value"
                            :disabled="saving"
                        />
                        <StudeoButton
                            size="sm"
                            variant="ghost"
                            :disabled="saving"
                            @click="embedForm.params.splice(index, 1)"
                        >
                            Remove
                        </StudeoButton>
                    </div>
                </div>
            </div>

            <component
                :is="customEditorComponent"
                v-else-if="customEditorComponent !== null"
                v-model="customPayload"
                :block="activeBlock"
            />

            <div
                v-else
                class="space-y-2"
            >
                <StudeoBadge variant="neutral">
                    Read-only custom block: {{ activeBlock.type }}
                </StudeoBadge>
                <p class="text-xs text-(color:--studeo-color-text-muted)">
                    No custom editor component is registered for this block type.
                </p>
            </div>
        </div>

        <div class="flex items-center justify-end gap-2 border-t border-(color:--studeo-color-border) px-5 py-3">
            <StudeoButton
                size="sm"
                variant="secondary"
                :disabled="saving"
                @click="docContext.closeInspector()"
            >
                Cancel
            </StudeoButton>
            <StudeoButton
                v-if="canSaveBlock"
                data-content-inspector-save
                size="sm"
                variant="primary"
                :loading="saving"
                @click="saveBlock"
            >
                Save changes
            </StudeoButton>
        </div>
    </aside>
</template>
