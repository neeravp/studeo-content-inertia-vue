<script setup lang="ts">
import { safeContentUrl } from '../composables/contentContext';
import type { ContentListItemPayload } from '../types';

defineOptions({
    name: 'ContentListItems',
});

defineProps<{
    items: ContentListItemPayload[];
    variant: string;
}>();
</script>

<template>
    <ol
        v-if="variant === 'numbered'"
        data-content-list-items="numbered"
    >
        <li
            v-for="item in items"
            :key="item.id"
            :data-content-list-item="item.id"
        >
            <a
                v-if="item.label && safeContentUrl(item.url)"
                :href="safeContentUrl(item.url)!"
            >
                {{ item.label }}
            </a>
            <span v-else-if="item.label">
                {{ item.label }}
            </span>
            <p v-if="item.body">
                {{ item.body }}
            </p>
            <ContentListItems
                v-if="item.children.length > 0"
                :items="item.children"
                :variant="variant"
            />
        </li>
    </ol>

    <dl
        v-else-if="variant === 'key_value'"
        data-content-list-items="key_value"
    >
        <div
            v-for="item in items"
            :key="item.id"
            :data-content-list-item="item.id"
        >
            <dt v-if="item.label">
                <a
                    v-if="safeContentUrl(item.url)"
                    :href="safeContentUrl(item.url)!"
                >
                    {{ item.label }}
                </a>
                <template v-else>
                    {{ item.label }}
                </template>
            </dt>
            <dd v-if="item.body || item.children.length > 0">
                <p v-if="item.body">
                    {{ item.body }}
                </p>
                <ContentListItems
                    v-if="item.children.length > 0"
                    :items="item.children"
                    variant="bullet"
                />
            </dd>
        </div>
    </dl>

    <div
        v-else-if="variant === 'accordion'"
        data-content-list-items="accordion"
    >
        <details
            v-for="item in items"
            :key="item.id"
            :data-content-list-item="item.id"
        >
            <summary>{{ item.label ?? '' }}</summary>
            <p v-if="item.label && safeContentUrl(item.url)">
                <a :href="safeContentUrl(item.url)!">
                    {{ item.label }}
                </a>
            </p>
            <p v-if="item.body">
                {{ item.body }}
            </p>
            <ContentListItems
                v-if="item.children.length > 0"
                :items="item.children"
                variant="bullet"
            />
        </details>
    </div>

    <ul
        v-else
        :data-content-list-items="variant"
    >
        <li
            v-for="item in items"
            :key="item.id"
            :data-content-list-item="item.id"
        >
            <a
                v-if="item.label && safeContentUrl(item.url)"
                :href="safeContentUrl(item.url)!"
            >
                {{ item.label }}
            </a>
            <span v-else-if="item.label">
                {{ item.label }}
            </span>
            <p v-if="item.body">
                {{ item.body }}
            </p>
            <ContentListItems
                v-if="item.children.length > 0"
                :items="item.children"
                :variant="variant"
            />
        </li>
    </ul>
</template>
