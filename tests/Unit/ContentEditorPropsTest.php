<?php

declare(strict_types=1);

use Studeo\Content\Data\ArticleData;
use Studeo\Content\Data\BlockData;
use Studeo\Content\Data\ContentCapabilitiesData;
use Studeo\Content\Data\DocumentData;
use Studeo\Content\Data\SectionData;
use Studeo\Content\Data\TextBlockData;
use Studeo\Content\DocumentView;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Enums\TextFormat;
use Studeo\Content\Support\ContentCapabilities;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;

it('builds null public props when document view is absent', function (): void {
    expect(ContentEditorProps::public(null))->toBe([
        'document' => null,
        'editable' => false,
    ]);
});

it('builds public props without editor metadata and filters hidden nodes defensively', function (): void {
    $visibleBlock = new BlockData(1, 'text', 'main', 'headline', 0, true, new TextBlockData(
        title: 'Headline',
        content: 'Visible copy',
        format: TextFormat::Plain,
        renderedHtml: '<p>Visible copy</p>',
    ));
    $hiddenBlock = new BlockData(2, 'text', 'main', 'secret', 1, false, new TextBlockData(
        title: null,
        content: 'Hidden block copy',
        format: TextFormat::Plain,
        renderedHtml: '<p>Hidden block copy</p>',
    ));

    $visibleArticle = new ArticleData(10, 'intro', 0, 'split', null, null, 'Intro', null, null, true, [$visibleBlock, $hiddenBlock]);
    $hiddenArticle = new ArticleData(11, 'archived', 1, 'default', null, null, 'Hidden', null, null, false, []);

    $visibleSection = new SectionData(100, 'hero', 0, null, 'Hero', null, null, 'dark', true, [$visibleArticle, $hiddenArticle]);
    $hiddenSection = new SectionData(101, 'internal', 1, null, 'Internal', null, null, null, false, []);

    $view = new DocumentView(new DocumentData(
        id: 1,
        documentableType: 'page',
        documentableId: '1',
        state: DocumentState::Published,
        blueprintKey: 'fluxnrg.landing',
        version: 2,
        publishedAt: '2026-11-24T00:00:00Z',
        capabilities: ContentCapabilitiesData::fromCapabilities(ContentCapabilities::locked()),
        sections: [$visibleSection, $hiddenSection],
    ));

    $props = ContentEditorProps::public($view);
    $document = $props['document'];

    expect(array_keys($props))->toBe(['document', 'editable'])
        ->and($props['editable'])->toBeFalse()
        ->and($document)->toBeArray();

    /** @var array<string, mixed> $document */
    /** @var list<array<string, mixed>> $sections */
    $sections = $document['sections'];
    /** @var list<array<string, mixed>> $articles */
    $articles = $sections[0]['articles'];
    /** @var list<array<string, mixed>> $blocks */
    $blocks = $articles[0]['blocks'];

    expect($document['blueprint_key'])->toBe('fluxnrg.landing')
        ->and($sections)->toHaveCount(1)
        ->and($sections[0]['key'])->toBe('hero')
        ->and($articles)->toHaveCount(1)
        ->and($articles[0]['key'])->toBe('intro')
        ->and($blocks)->toHaveCount(1)
        ->and($blocks[0]['key'])->toBe('headline');
});
