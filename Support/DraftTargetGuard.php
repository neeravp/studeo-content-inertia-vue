<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Exceptions\StateConflictException;
use Studeo\Content\Http\HttpResourceLocator;
use Studeo\Content\Models\Article;
use Studeo\Content\Models\Block;
use Studeo\Content\Models\Document;
use Studeo\Content\Models\ListBlock;
use Studeo\Content\Models\ListItem;
use Studeo\Content\Models\Section;
use Studeo\Content\Services\ContentMutationGuard;

/**
 * Verifies editor HTTP route targets belong to an active draft document before mutation.
 */
final class DraftTargetGuard
{
    public function __construct(
        private readonly HttpResourceLocator $locator,
        private readonly ContentMutationGuard $guard,
    ) {}

    public function requireDraftDocument(int $documentId): Document
    {
        $document = $this->locator->document($documentId);

        if ($document->state !== DocumentState::Draft) {
            throw StateConflictException::unexpectedState(DocumentState::Draft, $document->state);
        }

        return $document;
    }

    public function requireDraftSection(int $sectionId): Section
    {
        $section = $this->locator->section($sectionId);
        $this->requireDraftDocument($section->document_id);

        return $section;
    }

    public function requireDraftArticle(int $articleId): Article
    {
        $article = $this->locator->article($articleId);
        $this->requireDraftDocument($this->guard->documentIdForArticle($article->id));

        return $article;
    }

    public function requireDraftBlock(int $blockId): Block
    {
        $block = $this->locator->block($blockId);
        $this->requireDraftDocument($this->guard->documentIdForBlock($block->id));

        return $block;
    }

    public function requireDraftListBlock(int $blockId): ListBlock
    {
        $this->requireDraftBlock($blockId);

        return $this->locator->listBlockForBlock($blockId);
    }

    public function requireDraftListItem(int $listItemId): ListItem
    {
        $item = $this->locator->listItem($listItemId);
        $blockId = $this->guard->blockIdForListBlock($item->list_block_id);
        $this->requireDraftDocument($this->guard->documentIdForBlock($blockId));

        return $item;
    }
}
