<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import { StudeoBadge, StudeoButton, StudeoCard, StudeoHeading, StudeoText } from '@studeo/vue-ui';

import type { ContentComponentRow, ContentShowcaseSummary } from '../../types';

withDefaults(defineProps<{
    rows: ContentComponentRow[];
    showcases?: ContentShowcaseSummary[];
    title: string;
    robots: string;
}>(), {
    showcases: () => [],
});
</script>

<template>
    <div class="studeo-content-shell mx-auto max-w-5xl space-y-6 px-4 py-8">
        <Head :title="title">
            <meta
                head-key="robots"
                name="robots"
                :content="robots"
            >
        </Head>

        <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
                <StudeoHeading
                    :level="1"
                    size="xl"
                >
                    {{ title }}
                </StudeoHeading>
                <StudeoText class="mt-1 text-sm">
                    Dual-mode Vue 3 component contract and Option P1 token integration showcase for studeo/content-inertia-vue.
                </StudeoText>
            </div>
            <div class="flex items-center gap-3">
                <span
                    id="content-token-probe"
                    data-content-token-probe
                    class="studeo-content-token-probe inline-flex items-center border px-2.5 py-1 text-xs font-medium"
                >
                    Tokens Active
                </span>
                <StudeoBadge variant="accent">
                    Content Ready
                </StudeoBadge>
                <StudeoButton
                    id="content-primary-probe"
                    variant="primary"
                    size="sm"
                >
                    UI Kit
                </StudeoButton>
            </div>
        </div>

        <div
            v-if="showcases.length > 0"
            class="grid gap-4 md:grid-cols-2"
        >
            <StudeoCard
                v-for="showcase in showcases"
                :key="showcase.slug"
            >
                <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <StudeoHeading
                            :level="2"
                            size="md"
                        >
                            {{ showcase.title }}
                        </StudeoHeading>
                        <StudeoBadge
                            variant="neutral"
                            size="sm"
                        >
                            {{ showcase.blueprintKey ?? 'freeform' }}
                        </StudeoBadge>
                    </div>
                    <StudeoText class="text-sm">
                        {{ showcase.summary }}
                    </StudeoText>
                    <div>
                        <Link
                            :href="`/content-inertia-vue-gallery/${showcase.slug}`"
                            :data-showcase-link="showcase.slug"
                            class="text-sm font-medium underline"
                        >
                            Open {{ showcase.slug }} showcase
                        </Link>
                    </div>
                </div>
            </StudeoCard>
        </div>

        <StudeoCard>
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <StudeoHeading
                        :level="2"
                        size="md"
                    >
                        Interactive Editor Workspaces
                    </StudeoHeading>
                    <StudeoText class="text-sm">
                        Dual-mode live editing, repeatable stamping, and freeform structural authoring.
                    </StudeoText>
                </div>
                <div class="flex flex-wrap gap-3">
                    <Link
                        href="/content-inertia-vue-gallery/editor/editorial"
                        data-editor-link="editorial"
                        class="text-sm font-medium underline"
                    >
                        Editorial
                    </Link>
                    <Link
                        href="/content-inertia-vue-gallery/editor/repeatable"
                        data-editor-link="repeatable"
                        class="text-sm font-medium underline"
                    >
                        Repeatable
                    </Link>
                    <Link
                        href="/content-inertia-vue-gallery/editor/freeform"
                        data-editor-link="freeform"
                        class="text-sm font-medium underline"
                    >
                        Freeform
                    </Link>
                </div>
            </div>
        </StudeoCard>

        <StudeoCard>
            <div class="overflow-x-auto">
                <table class="w-full text-left text-sm">
                    <thead>
                        <tr class="border-b border-(color:--studeo-color-border)">
                            <th class="py-2 pr-4 font-semibold">
                                Component
                            </th>
                            <th class="py-2 pr-4 font-semibold">
                                Tag
                            </th>
                            <th class="py-2 pr-4 font-semibold">
                                Group
                            </th>
                            <th class="py-2 pr-4 font-semibold">
                                Mode
                            </th>
                            <th class="py-2 font-semibold">
                                State
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in rows"
                            :key="row.key"
                            :data-component="row.key"
                            class="border-b border-(color:--studeo-color-border) odd:bg-(--content-surface) even:bg-(--content-surface-subtle)/60"
                        >
                            <td class="py-2 pr-4 font-(family-name:--studeo-font-family-mono)">
                                {{ row.key }}
                            </td>
                            <td class="py-2 pr-4 font-(family-name:--studeo-font-family-mono)">
                                {{ row.tag }}
                            </td>
                            <td class="py-2 pr-4">
                                {{ row.group }}
                            </td>
                            <td class="py-2 pr-4">
                                {{ row.mode }}
                            </td>
                            <td class="py-2">
                                <StudeoBadge
                                    variant="neutral"
                                    size="sm"
                                >
                                    {{ row.status }}
                                </StudeoBadge>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </StudeoCard>
    </div>
</template>
