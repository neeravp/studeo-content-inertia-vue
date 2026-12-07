<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Illuminate\Contracts\Config\Repository as ConfigRepository;
use Studeo\Content\DocumentView;
use Studeo\Content\Http\HttpResourceLocator;
use Studeo\Content\Models\Document;
use Studeo\Content\Queries\GetDraftDocumentViewQuery;
use Studeo\Content\Queries\GetPublishedDocumentViewQuery;
use Studeo\Content\Services\BlockTypeRegistry;

/**
 * Builds fail-closed editable Inertia props and refreshed JSON envelopes after editor mutations.
 */
final class EditorPayloadBuilder
{
    public function __construct(
        private readonly GetDraftDocumentViewQuery $draftQuery,
        private readonly GetPublishedDocumentViewQuery $publishedQuery,
        private readonly SectionPolicyResolver $policyResolver,
        private readonly BlueprintFieldMapBuilder $fieldMaps,
        private readonly MediaUploadPolicy $mediaUploadPolicy,
        private readonly EditorEndpointMap $endpoints,
        private readonly HttpResourceLocator $locator,
        private readonly BlockTypeRegistry $blockTypes,
        private readonly ConfigRepository $config,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function editableProps(
        string $documentableType,
        string $documentableId,
        ?string $actorId,
        ?string $blueprintKey = null,
    ): array {
        $published = ($this->publishedQuery)($documentableType, $documentableId);
        $subject = ['documentable_type' => $documentableType, 'documentable_id' => $documentableId];

        if (! $this->policyResolver->canEdit($actorId, $subject)) {
            return ContentEditorProps::public($published);
        }

        /** @var string $resolvedActor */
        $resolvedActor = $actorId;
        $draft = ($this->draftQuery)($documentableType, $documentableId, $resolvedActor, includeHidden: true);
        $active = $draft ?? $published;

        return $this->assembleEditableProps(
            $documentableType,
            $documentableId,
            $resolvedActor,
            $blueprintKey,
            $active,
            $draft !== null,
            $published !== null,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function refreshEnvelope(string $documentableType, string $documentableId, string $actorId): array
    {
        $draft = ($this->draftQuery)($documentableType, $documentableId, $actorId, includeHidden: true);
        $published = ($this->publishedQuery)($documentableType, $documentableId);
        $active = $draft ?? $published;

        return [
            'document' => $active?->toArray(),
            'section_policies' => $this->serializePolicies($active),
            'editable_fields' => $this->fieldMaps->forDocument($active),
            'media_requirements' => $this->mediaUploadPolicy->forDocument($active),
            'abilities' => $this->resolveAbilities($actorId, $active),
            'has_draft' => $draft !== null,
            'has_published' => $published !== null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function refreshEnvelopeForDocument(Document $document, string $actorId): array
    {
        return $this->refreshEnvelope($document->documentable_type, $document->documentable_id, $actorId);
    }

    /**
     * @return array<string, mixed>
     */
    public function refreshEnvelopeForDocumentId(int $documentId, string $actorId): array
    {
        $document = $this->locator->document($documentId);

        return $this->refreshEnvelopeForDocument($document, $actorId);
    }

    /**
     * @return array<string, mixed>
     */
    private function assembleEditableProps(
        string $documentableType,
        string $documentableId,
        string $actorId,
        ?string $blueprintKey,
        ?DocumentView $active,
        bool $hasDraft,
        bool $hasPublished,
    ): array {
        return [
            'document' => $active?->toArray(),
            'editable' => true,
            'has_draft' => $hasDraft,
            'has_published' => $hasPublished,
            'documentable_type' => $documentableType,
            'documentable_id' => $documentableId,
            'blueprint_key' => $active?->document()->blueprintKey ?? $blueprintKey,
            'section_policies' => $this->serializePolicies($active),
            'editable_fields' => $this->fieldMaps->forDocument($active),
            'media_requirements' => $this->mediaUploadPolicy->forDocument($active),
            'abilities' => $this->resolveAbilities($actorId, $active),
            'endpoints' => $this->endpoints->all(),
            'presets' => $this->presets(),
            'block_types' => $this->blockTypes->types(),
            'embeds_enabled' => $this->boolConfig('content.embeds.enabled'),
            'hide_empty_article_controls' => $this->boolConfig('content-inertia-vue.editor.hide_empty_article_controls'),
            'hide_empty_section_controls' => $this->boolConfig('content-inertia-vue.editor.hide_empty_section_controls'),
            'upload_max_kb' => $this->positiveIntConfig('content-inertia-vue.upload_max_kb', 10240),
            'list_max_depth' => $this->positiveIntConfig('content.lists.max_depth', 5),
        ];
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function serializePolicies(?DocumentView $view): array
    {
        if ($view === null) {
            return [];
        }

        return array_map(
            static fn (SectionPolicy $policy): array => $policy->toArray(),
            $this->policyResolver->forDocument($view),
        );
    }

    /**
     * @return array<string, bool>
     */
    private function resolveAbilities(string $actorId, ?DocumentView $view): array
    {
        return $this->policyResolver->abilitiesFor($actorId, $view?->document());
    }

    /**
     * @return array<string, mixed>
     */
    private function presets(): array
    {
        $presets = $this->config->get('content-inertia-vue.presets', []);

        return is_array($presets) ? $presets : [];
    }

    private function boolConfig(string $key): bool
    {
        return $this->config->get($key, false) === true;
    }

    private function positiveIntConfig(string $key, int $default): int
    {
        $value = $this->config->get($key, $default);

        return is_numeric($value) ? max(1, (int) $value) : $default;
    }
}
