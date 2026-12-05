<?php

declare(strict_types=1);

use Illuminate\Filesystem\Filesystem;
use Studeo\Content\Actions\CreateDocumentAction;
use Studeo\Content\Actions\CreateSectionAction;
use Studeo\Content\Actions\StartDraftAction;
use Studeo\Content\Actions\SyncDocumentBlueprintAction;
use Studeo\Content\Contracts\ContentAuthorizationContext;
use Studeo\Content\Contracts\ContentAuthorizer;
use Studeo\Content\Data\CreateDocumentInput;
use Studeo\Content\Data\CreateSectionInput;
use Studeo\Content\Data\StartDraftInput;
use Studeo\Content\Data\SyncDocumentBlueprintInput;
use Studeo\Content\Enums\ContentAbility;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\Content\Services\PhpBlueprintLoader;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;

it('fails closed in ContentEditorProps::editable when actor is missing or unauthorized', function (): void {
    $registry = app(BlueprintRegistry::class);
    $registry->register((new PhpBlueprintLoader(new Filesystem))->load(dirname(__DIR__, 3).'/Content/tests/Fixtures/Blueprints/fluxnrg_landing.php'));

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'home-1',
        'state' => DocumentState::Published->value,
        'blueprint_key' => 'fluxnrg.landing',
    ]), 'editor-1');

    app(SyncDocumentBlueprintAction::class)($published, SyncDocumentBlueprintInput::fromValidated(), 'editor-1');

    app(CreateSectionAction::class)($published, CreateSectionInput::fromValidated([
        'key' => 'secret_band',
        'heading' => 'Hidden Band',
        'is_visible' => false,
    ]), 'editor-1');

    app(StartDraftAction::class)(StartDraftInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'home-1',
    ]), 'editor-1');

    $guestProps = ContentEditorProps::editable('page', 'home-1', null, 'fluxnrg.landing');

    expect($guestProps['editable'])->toBeFalse()
        ->and($guestProps)->not->toHaveKey('section_policies')
        ->and($guestProps)->not->toHaveKey('abilities')
        ->and($guestProps)->not->toHaveKey('endpoints')
        ->and($guestProps['document'])->not->toBeNull();

    /** @var array<string, mixed> $guestDoc */
    $guestDoc = $guestProps['document'];
    expect($guestDoc['state'])->toBe('published')
        ->and($guestDoc['sections'])->toHaveCount(2);

    app()->bind(ContentAuthorizer::class, fn (): ContentAuthorizer => new class implements ContentAuthorizer
    {
        public function allows(ContentAuthorizationContext $context): bool
        {
            return $context->ability !== ContentAbility::DocumentViewDraft;
        }
    });

    $deniedProps = ContentEditorProps::editable('page', 'home-1', 'reader-1', 'fluxnrg.landing');

    expect($deniedProps['editable'])->toBeFalse()
        ->and($deniedProps)->not->toHaveKey('endpoints');
});

it('builds full editable props preferring draft with section policies, abilities, and 21 endpoints', function (): void {
    $registry = app(BlueprintRegistry::class);
    $registry->register((new PhpBlueprintLoader(new Filesystem))->load(dirname(__DIR__, 3).'/Content/tests/Fixtures/Blueprints/fluxnrg_landing.php'));

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'home-2',
        'state' => DocumentState::Published->value,
        'blueprint_key' => 'fluxnrg.landing',
    ]), 'editor-1');

    app(SyncDocumentBlueprintAction::class)($published, SyncDocumentBlueprintInput::fromValidated(), 'editor-1');

    app(StartDraftAction::class)(StartDraftInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'home-2',
    ]), 'editor-1');

    $props = ContentEditorProps::editable('page', 'home-2', 'editor-1', 'fluxnrg.landing');

    expect($props['editable'])->toBeTrue()
        ->and($props['has_draft'])->toBeTrue()
        ->and($props['has_published'])->toBeTrue()
        ->and($props['documentable_type'])->toBe('page')
        ->and($props['documentable_id'])->toBe('home-2')
        ->and($props['blueprint_key'])->toBe('fluxnrg.landing')
        ->and($props['upload_max_kb'])->toBe(10240)
        ->and($props['list_max_depth'])->toBe(5)
        ->and($props['embeds_enabled'])->toBeFalse()
        ->and($props['block_types'])->toContain('text', 'list', 'image', 'cta', 'embed')
        ->and($props['presets'])->toBeArray()
        ->and($props['endpoints'])->toHaveCount(21)
        ->and($props['endpoints']['draft_start'])->toBe('/_content-editor/draft/start')
        ->and($props['section_policies']['pillars']['is_repeatable'])->toBeTrue()
        ->and($props['section_policies']['pillars']['min_articles'])->toBe(1)
        ->and($props['section_policies']['pillars']['max_articles'])->toBe(4)
        ->and($props['abilities'][ContentAbility::BlockUpdate->value])->toBeTrue();

    /** @var array<string, mixed> $doc */
    $doc = $props['document'];
    expect($doc['state'])->toBe('draft')
        ->and($doc['id'])->not->toBe($published->id);
});
