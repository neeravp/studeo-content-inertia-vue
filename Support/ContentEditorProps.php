<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Studeo\Content\DocumentView;

/**
 * Builds public-only and editable Inertia prop payloads from core DocumentView data.
 */
final class ContentEditorProps
{
    /**
     * @return array{document: array<string, mixed>|null, editable: false}
     */
    public static function public(?DocumentView $view): array
    {
        if ($view === null) {
            return [
                'document' => null,
                'editable' => false,
            ];
        }

        return [
            'document' => self::visibleDocumentArray($view),
            'editable' => false,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function editable(
        string $documentableType,
        string $documentableId,
        ?string $actorId,
        ?string $blueprintKey = null,
    ): array {
        return app(EditorPayloadBuilder::class)->editableProps(
            $documentableType,
            $documentableId,
            $actorId,
            $blueprintKey,
        );
    }

    /**
     * @return array<string, mixed>
     */
    private static function visibleDocumentArray(DocumentView $view): array
    {
        $document = $view->toArray();
        /** @var list<array<string, mixed>> $sections */
        $sections = is_array($document['sections'] ?? null) ? $document['sections'] : [];
        $document['sections'] = self::filterVisibleSections($sections);

        return $document;
    }

    /**
     * @param  list<array<string, mixed>>  $sections
     * @return list<array<string, mixed>>
     */
    private static function filterVisibleSections(array $sections): array
    {
        $visible = [];

        foreach ($sections as $section) {
            if (($section['is_visible'] ?? true) === true) {
                $visible[] = self::stripHiddenArticles($section);
            }
        }

        return $visible;
    }

    /**
     * @param  array<string, mixed>  $section
     * @return array<string, mixed>
     */
    private static function stripHiddenArticles(array $section): array
    {
        /** @var list<array<string, mixed>> $articles */
        $articles = is_array($section['articles'] ?? null) ? $section['articles'] : [];
        $section['articles'] = self::filterVisibleArticles($articles);

        return $section;
    }

    /**
     * @param  list<array<string, mixed>>  $articles
     * @return list<array<string, mixed>>
     */
    private static function filterVisibleArticles(array $articles): array
    {
        $visible = [];

        foreach ($articles as $article) {
            if (($article['is_visible'] ?? true) === true) {
                $visible[] = self::stripHiddenBlocks($article);
            }
        }

        return $visible;
    }

    /**
     * @param  array<string, mixed>  $article
     * @return array<string, mixed>
     */
    private static function stripHiddenBlocks(array $article): array
    {
        /** @var list<array<string, mixed>> $blocks */
        $blocks = is_array($article['blocks'] ?? null) ? $article['blocks'] : [];
        $article['blocks'] = self::filterVisibleBlocks($blocks);

        return $article;
    }

    /**
     * @param  list<array<string, mixed>>  $blocks
     * @return list<array<string, mixed>>
     */
    private static function filterVisibleBlocks(array $blocks): array
    {
        return array_values(array_filter(
            $blocks,
            static fn (array $block): bool => ($block['is_visible'] ?? true) === true,
        ));
    }
}
