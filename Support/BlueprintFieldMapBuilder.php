<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Studeo\Content\Data\ArticleData;
use Studeo\Content\Data\BlockData;
use Studeo\Content\Data\SectionData;
use Studeo\Content\DocumentView;
use Studeo\Content\Services\BlueprintFieldPolicyResolver;

/**
 * Resolves per-node blueprint editable field allowlists for Inertia editor props and refresh envelopes.
 */
final class BlueprintFieldMapBuilder
{
    public function __construct(
        private readonly BlueprintFieldPolicyResolver $fieldPolicy,
    ) {}

    /**
     * @return array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }
     */
    public function forDocument(?DocumentView $view): array
    {
        $maps = [
            'sections' => [],
            'articles' => [],
            'blocks' => [],
            'list_items' => [],
        ];

        if ($view === null) {
            return $maps;
        }

        $blueprintKey = $view->document()->blueprintKey;

        foreach ($view->sections() as $section) {
            $maps = $this->collectSection($maps, $blueprintKey, $section);
        }

        return $maps;
    }

    /**
     * @param  array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }  $maps
     * @return array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }
     */
    private function collectSection(array $maps, ?string $blueprintKey, SectionData $section): array
    {
        $maps['sections'][(string) $section->id] = $this->fieldPolicy->sectionEditableFields($blueprintKey, $section->key);

        foreach ($section->articles as $article) {
            $maps = $this->collectArticle($maps, $blueprintKey, $section->key, $article);
        }

        return $maps;
    }

    /**
     * @param  array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }  $maps
     * @return array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }
     */
    private function collectArticle(array $maps, ?string $blueprintKey, ?string $sectionKey, ArticleData $article): array
    {
        $maps['articles'][(string) $article->id] = $this->fieldPolicy->articleEditableFields($blueprintKey, $sectionKey, $article->key);

        foreach ($article->blocks as $block) {
            $maps = $this->collectBlock($maps, $blueprintKey, $sectionKey, $article->key, $block);
        }

        return $maps;
    }

    /**
     * @param  array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }  $maps
     * @return array{
     *     sections: array<int|string, list<string>|null>,
     *     articles: array<int|string, list<string>|null>,
     *     blocks: array<int|string, list<string>|null>,
     *     list_items: array<int|string, list<string>|null>
     * }
     */
    private function collectBlock(
        array $maps,
        ?string $blueprintKey,
        ?string $sectionKey,
        ?string $articleKey,
        BlockData $block,
    ): array {
        $maps['blocks'][(string) $block->id] = $this->fieldPolicy->blockEditableFields($blueprintKey, $sectionKey, $articleKey, $block->key);

        if ($block->type === 'list') {
            $maps['list_items'][(string) $block->id] = $this->fieldPolicy->listItemEditableFields($blueprintKey, $sectionKey, $articleKey, $block->key);
        }

        return $maps;
    }
}
