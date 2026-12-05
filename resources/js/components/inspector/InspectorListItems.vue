<script setup lang="ts">
import { StudeoAlert, StudeoButton, StudeoInput } from '@studeo/vue-ui';
import { computed, ref } from 'vue';

import {
    canCreateListItem,
    filterPayloadByAllowedFields,
    isFieldEditable,
    useContentDocument,
} from '../../composables/contentContext';
import { flattenListItems } from '../../composables/listItemTree';
import type { ContentListItemPayload } from '../../types';

const props = withDefaults(defineProps<{
    blockId: number;
    items: ContentListItemPayload[];
    editableFields?: string[] | null;
    hasBlockFields?: boolean;
}>(), {
    editableFields: null,
    hasBlockFields: true,
});

const docContext = useContentDocument();
const busy = ref(false);
const errorMessage = ref<string | null>(null);
const newLabel = ref('');
const newBody = ref('');
const newUrl = ref('');
const newIcon = ref('');
const editingId = ref<number | null>(null);
const editLabel = ref('');
const editBody = ref('');
const editUrl = ref('');
const editIcon = ref('');

const maxDepth = computed(() => docContext?.listMaxDepth.value ?? 5);
const flatItems = computed(() => flattenListItems(props.items, maxDepth.value));
const canEditAnyItemField = computed(() => props.editableFields === null || props.editableFields.length > 0);
const showNewIconInput = computed(() => props.editableFields !== null && props.editableFields.includes('icon'));

function canItemField(field: string): boolean {
    return isFieldEditable(props.editableFields, field);
}

function startEdit(item: ContentListItemPayload): void {
    editingId.value = item.id;
    editLabel.value = item.label ?? '';
    editBody.value = item.body ?? '';
    editUrl.value = item.url ?? '';
    editIcon.value = item.icon ?? '';
    errorMessage.value = null;
}

async function runMutation(fn: () => Promise<void>): Promise<void> {
    busy.value = true;
    errorMessage.value = null;

    try {
        await fn();
    } catch (error) {
        errorMessage.value = error instanceof Error ? error.message : 'Unable to update list items.';
    } finally {
        busy.value = false;
    }
}

async function addRootItem(): Promise<void> {
    const rawFields = {
        label: newLabel.value,
        body: newBody.value,
        url: newUrl.value,
        icon: newIcon.value,
    };

    if (docContext?.client === null || docContext === null || ! canCreateListItem(rawFields, props.editableFields)) {
        return;
    }

    const payload = filterPayloadByAllowedFields({
        label: newLabel.value.trim() || null,
        body: newBody.value.trim() || null,
        url: newUrl.value.trim() || null,
        icon: newIcon.value.trim() || null,
    }, props.editableFields);

    await runMutation(async () => {
        const refreshed = await docContext.client!.createListItem(props.blockId, payload);
        docContext.applyRefresh(refreshed);
        newLabel.value = '';
        newBody.value = '';
        newUrl.value = '';
        newIcon.value = '';
    });
}

async function saveItemEdit(itemId: number): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    const payload = filterPayloadByAllowedFields({
        label: editLabel.value.trim() || null,
        body: editBody.value.trim() || null,
        url: editUrl.value.trim() || null,
        icon: editIcon.value.trim() || null,
    }, props.editableFields);

    await runMutation(async () => {
        const refreshed = await docContext.client!.updateListItem(itemId, payload);
        docContext.applyRefresh(refreshed);
        editingId.value = null;
    });
}

async function moveItem(siblingIds: number[], parentId: number | null, index: number, delta: -1 | 1): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    const targetIndex = index + delta;

    if (targetIndex < 0 || targetIndex >= siblingIds.length) {
        return;
    }

    const reordered = [...siblingIds];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    await runMutation(async () => {
        const refreshed = await docContext.client!.reorderListItems(props.blockId, {
            parent_id: parentId,
            item_ids: reordered,
        });
        docContext.applyRefresh(refreshed);
    });
}

async function reparentItem(itemId: number, parentId: number | null): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    await runMutation(async () => {
        const refreshed = await docContext.client!.updateListItem(itemId, {
            parent_id: parentId,
        });
        docContext.applyRefresh(refreshed);
    });
}

async function deleteItem(itemId: number): Promise<void> {
    if (docContext?.client === null || docContext === null) {
        return;
    }

    await runMutation(async () => {
        const refreshed = await docContext.client!.deleteListItem(itemId);
        docContext.applyRefresh(refreshed);
    });
}
</script>

<template>
    <div :class="['space-y-3', hasBlockFields ? 'border-t border-(color:--studeo-color-border) pt-3' : '']">
        <div class="flex items-center justify-between">
            <h4 class="text-sm font-semibold">
                List items
            </h4>
            <span class="text-xs text-(color:--studeo-color-text-muted)">
                Max depth: {{ maxDepth }}
            </span>
        </div>

        <StudeoAlert
            v-if="errorMessage !== null"
            variant="danger"
            dismissible
            @dismiss="errorMessage = null"
        >
            {{ errorMessage }}
        </StudeoAlert>

        <div class="space-y-2">
            <div
                v-for="node in flatItems"
                :key="node.item.id"
                :data-content-list-row="String(node.item.id)"
                class="rounded-(--studeo-radius-control) border border-(color:--studeo-color-border) p-2.5"
                :style="{ marginLeft: `${node.depth * 14}px` }"
            >
                <div
                    v-if="editingId !== node.item.id"
                    class="flex flex-wrap items-center justify-between gap-2"
                >
                    <div class="min-w-0 flex-1">
                        <p class="truncate text-sm font-medium">
                            {{ node.item.label || node.item.body || `Item #${node.item.id}` }}
                        </p>
                        <p
                            v-if="node.item.body && node.item.label"
                            class="truncate text-xs text-(color:--studeo-color-text-muted)"
                        >
                            {{ node.item.body }}
                        </p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1">
                        <StudeoButton
                            :data-content-list-up="String(node.item.id)"
                            size="sm"
                            variant="ghost"
                            :disabled="busy || ! node.canMoveUp"
                            @click="moveItem(node.siblingIds, node.parentId, node.index, -1)"
                        >
                            Up
                        </StudeoButton>
                        <StudeoButton
                            :data-content-list-down="String(node.item.id)"
                            size="sm"
                            variant="ghost"
                            :disabled="busy || ! node.canMoveDown"
                            @click="moveItem(node.siblingIds, node.parentId, node.index, 1)"
                        >
                            Down
                        </StudeoButton>
                        <StudeoButton
                            :data-content-list-indent="String(node.item.id)"
                            size="sm"
                            variant="ghost"
                            :disabled="busy || ! node.canIndent"
                            @click="reparentItem(node.item.id, node.previousSiblingId)"
                        >
                            Indent
                        </StudeoButton>
                        <StudeoButton
                            :data-content-list-outdent="String(node.item.id)"
                            size="sm"
                            variant="ghost"
                            :disabled="busy || ! node.canOutdent"
                            @click="reparentItem(node.item.id, node.grandParentId)"
                        >
                            Outdent
                        </StudeoButton>
                        <StudeoButton
                            v-if="canEditAnyItemField"
                            :data-content-list-edit="String(node.item.id)"
                            size="sm"
                            variant="secondary"
                            :disabled="busy"
                            @click="startEdit(node.item)"
                        >
                            Edit
                        </StudeoButton>
                        <StudeoButton
                            :data-content-list-delete="String(node.item.id)"
                            size="sm"
                            variant="danger"
                            :disabled="busy"
                            @click="deleteItem(node.item.id)"
                        >
                            Delete
                        </StudeoButton>
                    </div>
                </div>

                <div
                    v-else
                    class="space-y-2"
                >
                    <StudeoInput
                        v-if="canItemField('label')"
                        v-model="editLabel"
                        label="Label"
                        :disabled="busy"
                    />
                    <StudeoInput
                        v-if="canItemField('body')"
                        v-model="editBody"
                        label="Body"
                        :disabled="busy"
                    />
                    <StudeoInput
                        v-if="canItemField('url')"
                        v-model="editUrl"
                        label="URL"
                        :disabled="busy"
                    />
                    <StudeoInput
                        v-if="canItemField('icon')"
                        v-model="editIcon"
                        label="Icon"
                        :disabled="busy"
                    />
                    <div class="flex items-center gap-2">
                        <StudeoButton
                            size="sm"
                            variant="primary"
                            :loading="busy"
                            @click="saveItemEdit(node.item.id)"
                        >
                            Save item
                        </StudeoButton>
                        <StudeoButton
                            size="sm"
                            variant="secondary"
                            :disabled="busy"
                            @click="editingId = null"
                        >
                            Cancel
                        </StudeoButton>
                    </div>
                </div>
            </div>
        </div>

        <div
            v-if="canEditAnyItemField"
            class="space-y-2 rounded-(--studeo-radius-control) border border-dashed border-(color:--studeo-color-border-strong) p-3"
        >
            <StudeoInput
                v-if="canItemField('label')"
                v-model="newLabel"
                data-content-list-new-label
                label="New item label"
                :disabled="busy"
            />
            <StudeoInput
                v-if="canItemField('body')"
                v-model="newBody"
                data-content-list-new-body
                label="New item body"
                :disabled="busy"
            />
            <StudeoInput
                v-if="canItemField('url')"
                v-model="newUrl"
                data-content-list-new-url
                label="New item URL"
                :disabled="busy"
            />
            <StudeoInput
                v-if="showNewIconInput"
                v-model="newIcon"
                data-content-list-new-icon
                label="New item icon"
                :disabled="busy"
            />
            <StudeoButton
                data-content-list-add
                size="sm"
                variant="primary"
                :loading="busy"
                @click="addRootItem"
            >
                Add item
            </StudeoButton>
        </div>
    </div>
</template>
