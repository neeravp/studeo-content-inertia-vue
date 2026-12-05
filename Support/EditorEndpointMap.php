<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Illuminate\Contracts\Config\Repository as ConfigRepository;

/**
 * Builds relative endpoint URL templates for the 21 Content Inertia Vue editor routes.
 */
final class EditorEndpointMap
{
    public function __construct(
        private readonly ConfigRepository $config,
    ) {}

    /**
     * @return array<string, string>
     */
    public function all(): array
    {
        $base = $this->baseUrl();

        return [
            ...$this->draftAndMediaEndpoints($base),
            ...$this->sectionEndpoints($base),
            ...$this->articleEndpoints($base),
            ...$this->blockEndpoints($base),
            ...$this->listItemEndpoints($base),
        ];
    }

    /**
     * @return array<string, string>
     */
    private function draftAndMediaEndpoints(string $base): array
    {
        return [
            'draft_start' => "{$base}/draft/start",
            'draft_promote' => "{$base}/draft/promote",
            'draft_discard' => "{$base}/draft/discard",
            'media_store' => "{$base}/media",
        ];
    }

    /**
     * @return array<string, string>
     */
    private function sectionEndpoints(string $base): array
    {
        return [
            'sections_store' => "{$base}/documents/{document}/sections",
            'sections_update' => "{$base}/sections/{section}",
            'sections_reorder' => "{$base}/documents/{document}/sections/order",
            'sections_destroy' => "{$base}/sections/{section}",
        ];
    }

    /**
     * @return array<string, string>
     */
    private function articleEndpoints(string $base): array
    {
        return [
            'articles_store' => "{$base}/sections/{section}/articles",
            'articles_stamp' => "{$base}/sections/{section}/articles/stamp",
            'articles_update' => "{$base}/articles/{article}",
            'articles_reorder' => "{$base}/sections/{section}/articles/order",
            'articles_destroy' => "{$base}/articles/{article}",
        ];
    }

    /**
     * @return array<string, string>
     */
    private function blockEndpoints(string $base): array
    {
        return [
            'blocks_store' => "{$base}/articles/{article}/blocks",
            'blocks_update' => "{$base}/blocks/{block}",
            'blocks_reorder' => "{$base}/articles/{article}/blocks/order",
            'blocks_destroy' => "{$base}/blocks/{block}",
        ];
    }

    /**
     * @return array<string, string>
     */
    private function listItemEndpoints(string $base): array
    {
        return [
            'list_items_store' => "{$base}/blocks/{block}/list-items",
            'list_items_update' => "{$base}/list-items/{listItem}",
            'list_items_reorder' => "{$base}/blocks/{block}/list-items/order",
            'list_items_destroy' => "{$base}/list-items/{listItem}",
        ];
    }

    private function baseUrl(): string
    {
        $raw = $this->config->get('content-inertia-vue.editor_routes.prefix', '_content-editor');
        $prefix = is_string($raw) ? trim($raw, '/') : '_content-editor';

        return $prefix === '' ? '' : "/{$prefix}";
    }
}
