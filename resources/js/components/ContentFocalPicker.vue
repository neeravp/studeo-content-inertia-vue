<script setup lang="ts">
import { StudeoInput } from '@studeo/vue-ui';
import { computed, ref } from 'vue';

const props = withDefaults(defineProps<{
    focalX: number | null;
    focalY: number | null;
    imageUrl?: string | null;
    disabled?: boolean;
    allowX?: boolean;
    allowY?: boolean;
}>(), {
    imageUrl: null,
    disabled: false,
    allowX: true,
    allowY: true,
});

const emit = defineEmits<{
    'update:focalX': [value: number];
    'update:focalY': [value: number];
}>();

const surface = ref<HTMLElement | null>(null);
const dragging = ref(false);

function clampCoord(value: number): number {
    const clamped = Math.max(0, Math.min(100, value));

    return Number(clamped.toFixed(2));
}

const currentX = computed(() => clampCoord(props.focalX ?? 50));
const currentY = computed(() => clampCoord(props.focalY ?? 50));

const xInput = computed({
    get: () => String(currentX.value),
    set: (val: string) => {
        const parsed = Number(val);
        if (Number.isFinite(parsed)) {
            emit('update:focalX', clampCoord(parsed));
        }
    },
});

const yInput = computed({
    get: () => String(currentY.value),
    set: (val: string) => {
        const parsed = Number(val);
        if (Number.isFinite(parsed)) {
            emit('update:focalY', clampCoord(parsed));
        }
    },
});

function updateFromPointer(event: PointerEvent): void {
    if (props.disabled || surface.value === null) {
        return;
    }

    const rect = surface.value.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
        return;
    }

    const nextX = ((event.clientX - rect.left) / rect.width) * 100;
    const nextY = ((event.clientY - rect.top) / rect.height) * 100;
    if (props.allowX) {
        emit('update:focalX', clampCoord(nextX));
    }
    if (props.allowY) {
        emit('update:focalY', clampCoord(nextY));
    }
}

function onPointerDown(event: PointerEvent): void {
    if (props.disabled) {
        return;
    }

    dragging.value = true;
    updateFromPointer(event);
}

function onPointerMove(event: PointerEvent): void {
    if (dragging.value) {
        updateFromPointer(event);
    }
}

function onPointerUp(): void {
    dragging.value = false;
}

function onKeydown(event: KeyboardEvent): void {
    if (props.disabled) {
        return;
    }

    const step = event.shiftKey ? 10 : 1;

    if (event.key === 'ArrowLeft' && props.allowX) {
        event.preventDefault();
        emit('update:focalX', clampCoord(currentX.value - step));
    } else if (event.key === 'ArrowRight' && props.allowX) {
        event.preventDefault();
        emit('update:focalX', clampCoord(currentX.value + step));
    } else if (event.key === 'ArrowUp' && props.allowY) {
        event.preventDefault();
        emit('update:focalY', clampCoord(currentY.value - step));
    } else if (event.key === 'ArrowDown' && props.allowY) {
        event.preventDefault();
        emit('update:focalY', clampCoord(currentY.value + step));
    }
}
</script>

<template>
    <div
        data-studeo-scope
        class="space-y-3"
    >
        <div
            ref="surface"
            data-content-focal-surface
            tabindex="0"
            role="application"
            aria-label="Focal point picker"
            class="studeo-content-focal-surface relative h-44 w-full cursor-crosshair overflow-hidden rounded-(--studeo-radius-container) border border-(color:--studeo-color-border-strong) bg-(color:--studeo-color-field) focus-visible:outline-2 focus-visible:outline-(color:--studeo-color-focus-ring)"
            @pointerdown="onPointerDown"
            @pointermove="onPointerMove"
            @pointerup="onPointerUp"
            @pointerleave="onPointerUp"
            @keydown="onKeydown"
        >
            <img
                v-if="imageUrl"
                :src="imageUrl"
                alt="Focal preview"
                class="h-full w-full object-cover select-none"
                :style="{ objectPosition: `${currentX}% ${currentY}%` }"
                draggable="false"
            >
            <span
                data-content-focal-marker
                aria-hidden="true"
                class="studeo-content-focal-marker pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-(color:--studeo-color-accent) shadow"
                :style="{ left: `${currentX}%`, top: `${currentY}%` }"
            />
        </div>

        <div class="grid grid-cols-2 gap-3">
            <StudeoInput
                v-if="allowX"
                v-model="xInput"
                data-content-focal-x
                type="number"
                label="Focal X (%)"
                :disabled="disabled"
            />
            <StudeoInput
                v-if="allowY"
                v-model="yInput"
                data-content-focal-y
                type="number"
                label="Focal Y (%)"
                :disabled="disabled"
            />
        </div>
    </div>
</template>
