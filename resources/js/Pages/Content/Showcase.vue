<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import { computed, h, provide } from 'vue';

import ContentArticle from '../../components/ContentArticle.vue';
import ContentDocument from '../../components/ContentDocument.vue';
import ContentSection from '../../components/ContentSection.vue';
import ContentSlot from '../../components/ContentSlot.vue';
import { CONTENT_RENDERERS_KEY, findSection } from '../../composables/contentContext';
import type { ContentBlockPayload, ContentDocumentPayload, ContentShowcaseSummary } from '../../types';

const props = defineProps<{
    document: ContentDocumentPayload | null;
    editable: boolean;
    archetype: string;
    summary: ContentShowcaseSummary;
    title: string;
    robots: string;
}>();

const ResourceBadge = (badgeProps: { block: ContentBlockPayload; payload: Record<string, unknown> | null }) => {
    const code = String(badgeProps.payload?.code ?? '');
    const tier = String(badgeProps.payload?.tier ?? '');

    return h(
        'span',
        {
            'data-resource-badge': code,
            class: 'inline-flex items-center gap-1 rounded border border-(color:--studeo-color-border) px-2 py-0.5 text-xs font-semibold',
        },
        [
            h('span', code),
            tier !== '' ? h('span', tier) : null,
        ],
    );
};

provide(CONTENT_RENDERERS_KEY, {
    blocks: {
        resource_badge: ResourceBadge,
    },
});

const pillarsSection = computed(() => findSection(props.document, 'pillars'));
const highlightsSection = computed(() => findSection(props.document, 'highlights'));
const tracksSection = computed(() => findSection(props.document, 'tracks'));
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

        <div class="flex flex-wrap items-center justify-between gap-4 border-b border-(color:--studeo-color-border) pb-4">
            <div>
                <p class="text-xs font-medium uppercase tracking-wide">
                    {{ summary.blueprintKey ?? 'freeform' }}
                </p>
                <h1 class="text-2xl font-bold">
                    {{ summary.title }}
                </h1>
                <p class="mt-1 text-sm">
                    {{ summary.summary }}
                </p>
            </div>
            <Link
                href="/content-inertia-vue-gallery"
                class="text-sm font-medium underline"
            >
                All showcases
            </Link>
        </div>

        <ContentDocument
            v-if="archetype === 'fluxnrg'"
            :document="document"
            :editable="editable"
            class="space-y-8"
        >
            <ContentSection
                section-key="hero"
                class="rounded-lg border border-(color:--studeo-color-border) p-6"
            >
                <ContentArticle
                    path="hero.intro"
                    class="grid gap-6 md:grid-cols-2"
                >
                    <div class="space-y-4">
                        <ContentSlot
                            name="main"
                            class="space-y-3"
                        />
                        <ContentSlot name="actions" />
                    </div>
                    <ContentSlot name="media" />
                </ContentArticle>
            </ContentSection>

            <ContentSection
                section-key="pillars"
                class="space-y-4"
            >
                <h2 class="text-xl font-semibold">
                    {{ pillarsSection?.heading }}
                </h2>
                <div class="grid gap-4 md:grid-cols-2">
                    <ContentArticle
                        v-for="pillar in pillarsSection?.articles ?? []"
                        :key="pillar.id"
                        :article="pillar"
                        class="rounded-lg border border-(color:--studeo-color-border) p-4"
                    >
                        <ContentSlot
                            name="default"
                            class="space-y-3"
                        />
                    </ContentArticle>
                </div>
            </ContentSection>
        </ContentDocument>

        <ContentDocument
            v-else-if="archetype === 'kjkce'"
            :document="document"
            :editable="editable"
            class="space-y-8"
        >
            <ContentSection
                section-key="overview"
                class="rounded-lg border border-(color:--studeo-color-border) p-6"
            >
                <ContentArticle path="overview.welcome">
                    <ContentSlot
                        name="default"
                        class="space-y-3"
                    />
                </ContentArticle>
            </ContentSection>

            <ContentSection
                section-key="academics"
                class="rounded-lg border border-(color:--studeo-color-border) p-6"
            >
                <ContentArticle
                    path="academics.curriculum"
                    class="grid gap-6 md:grid-cols-2"
                >
                    <ContentSlot
                        name="main"
                        class="space-y-3"
                    />
                    <ContentSlot name="media" />
                </ContentArticle>
            </ContentSection>

            <ContentSection
                section-key="highlights"
                class="space-y-4"
            >
                <h2 class="text-xl font-semibold">
                    {{ highlightsSection?.heading }}
                </h2>
                <ContentArticle
                    v-for="highlight in highlightsSection?.articles ?? []"
                    :key="highlight.id"
                    :article="highlight"
                    class="rounded-lg border border-(color:--studeo-color-border) p-4"
                >
                    <ContentSlot name="default" />
                </ContentArticle>
            </ContentSection>
        </ContentDocument>

        <ContentDocument
            v-else-if="archetype === 'pmctquest'"
            :document="document"
            :editable="editable"
            class="space-y-8"
        >
            <ContentSection
                section-key="overview"
                class="rounded-lg border border-(color:--studeo-color-border) p-6"
            >
                <ContentArticle
                    path="overview.summary"
                    class="space-y-4"
                >
                    <ContentSlot name="main" />
                    <ContentSlot name="actions" />
                </ContentArticle>
            </ContentSection>

            <ContentSection
                section-key="tracks"
                class="space-y-4"
            >
                <h2 class="text-xl font-semibold">
                    {{ tracksSection?.heading }}
                </h2>
                <div class="grid gap-4 md:grid-cols-2">
                    <ContentArticle
                        v-for="track in tracksSection?.articles ?? []"
                        :key="track.id"
                        :article="track"
                        class="rounded-lg border border-(color:--studeo-color-border) p-4"
                    >
                        <div class="flex items-start justify-between gap-4">
                            <ContentSlot
                                name="main"
                                class="space-y-3"
                            />
                            <ContentSlot name="aside" />
                        </div>
                    </ContentArticle>
                </div>
            </ContentSection>
        </ContentDocument>

        <ContentDocument
            v-else
            :document="document"
            :editable="editable"
            class="space-y-8"
        />
    </div>
</template>
