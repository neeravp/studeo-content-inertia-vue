<?php

declare(strict_types=1);

use Studeo\Content\Actions\CreateDocumentAction;
use Studeo\Content\Actions\StartDraftAction;
use Studeo\Content\Actions\SyncDocumentBlueprintAction;
use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\Content\Data\ArticleData;
use Studeo\Content\Data\BlockData;
use Studeo\Content\Data\CreateDocumentInput;
use Studeo\Content\Data\SectionData;
use Studeo\Content\Data\StartDraftInput;
use Studeo\Content\Data\SyncDocumentBlueprintInput;
use Studeo\Content\DocumentBlueprint;
use Studeo\Content\DocumentView;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Queries\GetDraftDocumentViewQuery;
use Studeo\Content\Queries\GetPublishedDocumentViewQuery;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\Content\Support\Blueprints\ArticleBlueprint;
use Studeo\Content\Support\Blueprints\SectionBlueprint;
use Studeo\Content\Support\ContentCapabilities;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;

use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

function bindParityActor(?string $actorId): void
{
    app()->bind(ContentActorResolver::class, fn (): ContentActorResolver => new class($actorId) implements ContentActorResolver
    {
        public function __construct(
            private readonly ?string $actorId,
        ) {}

        public function resolveActorId(): ?string
        {
            return $this->actorId;
        }
    });
}

function registerParityBlueprint(string $blueprintKey = 'test.inertia_parity'): void
{
    $blueprint = DocumentBlueprint::make($blueprintKey)
        ->capabilities(ContentCapabilities::locked(canToggleVisibility: false))
        ->restrictFieldsToDeclared()
        ->section('hero', static function (SectionBlueprint $section): void {
            $section->article('main', static function (ArticleBlueprint $article): void {
                $article->text('headline', ['content' => 'Initial headline'])
                    ->image('hero_visual', ['media_preset' => 'hero', 'alt_text' => 'Hero visual'])
                    ->cta('primary_cta', ['label' => 'Start', 'url' => '/start'])
                    ->list('highlights', ['title' => 'Highlights', 'items' => [['label' => 'Point 1', 'body' => 'Body 1']]]);
            });
        })
        ->section('about', static function (SectionBlueprint $section): void {
            $section->eyebrow('About')
                ->heading('About heading')
                ->article('body', static function (ArticleBlueprint $article): void {
                    $article->heading('Body heading')
                        ->text('copy', ['content' => 'Body copy']);
                });
        })
        ->section('cards', static function (SectionBlueprint $section): void {
            $section->repeatableArticle(static function (ArticleBlueprint $article): void {
                $article->heading('Card heading')
                    ->text('summary', ['content' => 'Card summary']);
            }, min: 1, max: 3);
        });

    app(BlueprintRegistry::class)->register($blueprint);
}

it('exposes resolved blueprint editable_fields, can_toggle_visibility, and empty control options in editableProps and keeps publicProps clean', function (): void {
    registerParityBlueprint();
    bindParityActor('editor-1');

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'parity-1',
        'blueprint_key' => 'test.inertia_parity',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    app(SyncDocumentBlueprintAction::class)($published, SyncDocumentBlueprintInput::fromValidated([
        'blueprint_key' => 'test.inertia_parity',
    ]), 'editor-1');

    $publishedView = app(GetPublishedDocumentViewQuery::class)('page', 'parity-1');
    $publicProps = ContentEditorProps::public($publishedView);

    expect($publicProps)->not->toHaveKey('editable_fields')
        ->and($publicProps)->not->toHaveKey('hide_empty_article_controls')
        ->and($publicProps)->not->toHaveKey('hide_empty_section_controls');

    config()->set('content-inertia-vue.editor.hide_empty_article_controls', true);
    config()->set('content-inertia-vue.editor.hide_empty_section_controls', true);

    $draft = app(StartDraftAction::class)(StartDraftInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'parity-1',
    ]), 'editor-1');

    $draftView = app(GetDraftDocumentViewQuery::class)('page', 'parity-1', 'editor-1', includeHidden: true);
    expect($draftView)->not->toBeNull();
    /** @var DocumentView $draftView */
    $props = ContentEditorProps::editable('page', 'parity-1', 'editor-1', 'test.inertia_parity');
    $hero = $draftView->section('hero');
    $about = $draftView->section('about');
    $heroMain = $draftView->article('hero.main');
    $aboutBody = $draftView->article('about.body');
    $cardsSection = $draftView->section('cards');
    $cardArticle = $cardsSection?->articles[0] ?? null;
    $headline = $draftView->block('hero.main.headline');
    $heroVisual = $draftView->block('hero.main.hero_visual');
    $primaryCta = $draftView->block('hero.main.primary_cta');
    $highlights = $draftView->block('hero.main.highlights');
    $cardSummary = $cardArticle !== null ? ($cardArticle->blocks[0] ?? null) : null;

    expect($hero)->not->toBeNull()
        ->and($about)->not->toBeNull()
        ->and($heroMain)->not->toBeNull()
        ->and($aboutBody)->not->toBeNull()
        ->and($cardArticle)->not->toBeNull()
        ->and($headline)->not->toBeNull()
        ->and($heroVisual)->not->toBeNull()
        ->and($primaryCta)->not->toBeNull()
        ->and($highlights)->not->toBeNull()
        ->and($cardSummary)->not->toBeNull();

    /** @var SectionData $hero */
    /** @var SectionData $about */
    /** @var ArticleData $heroMain */
    /** @var ArticleData $aboutBody */
    /** @var ArticleData $cardArticle */
    /** @var BlockData $headline */
    /** @var BlockData $heroVisual */
    /** @var BlockData $primaryCta */
    /** @var BlockData $highlights */
    /** @var BlockData $cardSummary */

    /** @var array<string, mixed> $editableFields */
    $editableFields = $props['editable_fields'];
    /** @var array<string, mixed> $doc */
    $doc = $props['document'];

    expect($props['hide_empty_article_controls'])->toBeTrue()
        ->and($props['hide_empty_section_controls'])->toBeTrue()
        ->and($doc['capabilities']['can_toggle_visibility'])->toBeFalse()
        ->and($props['section_policies']['hero']['capabilities']['can_toggle_visibility'])->toBeFalse()
        ->and($editableFields['sections'][(string) $hero->id])->toBe([])
        ->and($editableFields['sections'][(string) $about->id])->toBe(['eyebrow', 'heading'])
        ->and($editableFields['articles'][(string) $heroMain->id])->toBe([])
        ->and($editableFields['articles'][(string) $aboutBody->id])->toBe(['heading'])
        ->and($editableFields['articles'][(string) $cardArticle->id])->toBe(['heading'])
        ->and($editableFields['blocks'][(string) $headline->id])->toBe(['content'])
        ->and($editableFields['blocks'][(string) $heroVisual->id])->toBe(['media_ref', 'alt_text', 'focal_x', 'focal_y'])
        ->and($editableFields['blocks'][(string) $primaryCta->id])->toBe(['label', 'url'])
        ->and($editableFields['blocks'][(string) $highlights->id])->toBe(['title', 'items.label', 'items.body'])
        ->and($editableFields['list_items'][(string) $highlights->id])->toBe(['label', 'body'])
        ->and($editableFields['blocks'][(string) $cardSummary->id])->toBe(['content'])
        ->and($draft->id)->toBe($doc['id']);
});

it('reflects dynamic content.blueprints.editable_fields overrides and returns editable_fields in refresh envelopes', function (): void {
    registerParityBlueprint('test.inertia_override');
    bindParityActor('editor-1');

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'parity-2',
        'blueprint_key' => 'test.inertia_override',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    app(SyncDocumentBlueprintAction::class)($published, SyncDocumentBlueprintInput::fromValidated([
        'blueprint_key' => 'test.inertia_override',
    ]), 'editor-1');

    config()->set('content.blueprints.editable_fields', [
        'test.inertia_override.hero.main.primary_cta' => ['label', 'url', 'variant'],
        'test.inertia_override.hero.main.highlights' => ['title', 'items.label', 'items.url', 'items.icon'],
    ]);

    $startResponse = postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'parity-2',
        'blueprint_key' => 'test.inertia_override',
    ])->assertCreated();

    $draftView = app(GetDraftDocumentViewQuery::class)('page', 'parity-2', 'editor-1', includeHidden: true);
    expect($draftView)->not->toBeNull();
    /** @var DocumentView $draftView */
    $primaryCta = $draftView->block('hero.main.primary_cta');
    $highlights = $draftView->block('hero.main.highlights');
    expect($primaryCta)->not->toBeNull()
        ->and($highlights)->not->toBeNull();
    /** @var BlockData $primaryCta */
    /** @var BlockData $highlights */
    expect($startResponse->json("editable_fields.blocks.{$primaryCta->id}"))->toBe(['label', 'url', 'variant'])
        ->and($startResponse->json("editable_fields.blocks.{$highlights->id}"))->toBe(['title', 'items.label', 'items.url', 'items.icon'])
        ->and($startResponse->json("editable_fields.list_items.{$highlights->id}"))->toBe(['label', 'url', 'icon']);

    $updateResponse = patchJson("/_content-editor/blocks/{$primaryCta->id}", [
        'payload' => ['label' => 'Go Now', 'url' => '/go', 'variant' => 'accent'],
    ])->assertOk();

    expect($updateResponse->json("editable_fields.blocks.{$primaryCta->id}"))->toBe(['label', 'url', 'variant'])
        ->and($updateResponse->json('document.sections.0.articles.0.blocks.2.payload.variant'))->toBe('accent');
});
