<?php

declare(strict_types=1);

use Illuminate\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Studeo\Content\Actions\CreateDocumentAction;
use Studeo\Content\Actions\SyncDocumentBlueprintAction;
use Studeo\Content\Content;
use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\Content\Contracts\ContentAuthorizationContext;
use Studeo\Content\Contracts\ContentAuthorizer;
use Studeo\Content\Contracts\EmbedResolver;
use Studeo\Content\Data\CreateDocumentInput;
use Studeo\Content\Data\SyncDocumentBlueprintInput;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Exceptions\InvalidEmbedException;
use Studeo\Content\Models\Document;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\Content\Services\PhpBlueprintLoader;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;

function bindTestActor(?string $actorId): void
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

it('registers all 21 named editor routes under _content-editor', function (): void {
    $routes = collect(Route::getRoutes()->getRoutes())
        ->filter(fn ($route): bool => str_starts_with((string) $route->getName(), 'content-inertia-vue.editor.'))
        ->mapWithKeys(fn ($route): array => [(string) $route->getName() => $route->uri()])
        ->all();

    expect($routes)->toHaveCount(21)
        ->and($routes)->toMatchArray([
            'content-inertia-vue.editor.draft.start' => '_content-editor/draft/start',
            'content-inertia-vue.editor.draft.promote' => '_content-editor/draft/promote',
            'content-inertia-vue.editor.draft.discard' => '_content-editor/draft/discard',
            'content-inertia-vue.editor.sections.store' => '_content-editor/documents/{document}/sections',
            'content-inertia-vue.editor.sections.update' => '_content-editor/sections/{section}',
            'content-inertia-vue.editor.sections.reorder' => '_content-editor/documents/{document}/sections/order',
            'content-inertia-vue.editor.sections.destroy' => '_content-editor/sections/{section}',
            'content-inertia-vue.editor.articles.store' => '_content-editor/sections/{section}/articles',
            'content-inertia-vue.editor.articles.stamp' => '_content-editor/sections/{section}/articles/stamp',
            'content-inertia-vue.editor.articles.update' => '_content-editor/articles/{article}',
            'content-inertia-vue.editor.articles.reorder' => '_content-editor/sections/{section}/articles/order',
            'content-inertia-vue.editor.articles.destroy' => '_content-editor/articles/{article}',
            'content-inertia-vue.editor.blocks.store' => '_content-editor/articles/{article}/blocks',
            'content-inertia-vue.editor.blocks.update' => '_content-editor/blocks/{block}',
            'content-inertia-vue.editor.blocks.reorder' => '_content-editor/articles/{article}/blocks/order',
            'content-inertia-vue.editor.blocks.destroy' => '_content-editor/blocks/{block}',
            'content-inertia-vue.editor.list-items.store' => '_content-editor/blocks/{block}/list-items',
            'content-inertia-vue.editor.list-items.update' => '_content-editor/list-items/{listItem}',
            'content-inertia-vue.editor.list-items.reorder' => '_content-editor/blocks/{block}/list-items/order',
            'content-inertia-vue.editor.list-items.destroy' => '_content-editor/list-items/{listItem}',
            'content-inertia-vue.editor.media.store' => '_content-editor/media',
        ]);
});

it('fails closed with 401 and 403 envelopes on editor routes', function (): void {
    bindTestActor(null);

    postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'unauth-1',
    ])->assertStatus(401)->assertJsonPath('error', 'unauthenticated');

    bindTestActor('reader-1');
    app()->bind(ContentAuthorizer::class, fn (): ContentAuthorizer => new class implements ContentAuthorizer
    {
        public function allows(ContentAuthorizationContext $context): bool
        {
            return false;
        }
    });

    postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'unauth-1',
    ])->assertStatus(403)->assertJsonPath('error', 'forbidden');
});

it('executes full draft lifecycle, sections, repeatable articles, blocks, nested list items, and media upload across all 21 editor routes', function (): void {
    bindTestActor('editor-1');
    Storage::fake('public');

    $registry = app(BlueprintRegistry::class);
    $registry->register((new PhpBlueprintLoader(new Filesystem))->load(dirname(__DIR__).'/Fixtures/Blueprints/fluxnrg_landing.php'));

    // 1. Freeform document full CRUD + draft lifecycle
    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    // Missing draft conflict (409)
    postJson('/_content-editor/draft/promote', [
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ])->assertStatus(409)->assertJsonPath('error', 'state_conflict');

    // Start draft
    $startRes = postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ]);
    $startRes->assertStatus(201)
        ->assertJsonPath('has_draft', true)
        ->assertJsonPath('has_published', true)
        ->assertJsonPath('document.state', 'draft');
    /** @var int $draftId */
    $draftId = $startRes->json('document.id');

    // Missing section 404
    patchJson('/_content-editor/sections/999999', ['heading' => 'Nope'])
        ->assertStatus(404)
        ->assertJsonPath('error', 'not_found');

    // Sections: store x2, update, reorder, destroy
    $sec1Res = postJson("/_content-editor/documents/{$draftId}/sections", [
        'key' => 'sec-one',
        'heading' => 'Section One',
    ])->assertStatus(201);
    /** @var int $sec1Id */
    $sec1Id = $sec1Res->json('document.sections.0.id');

    $sec2Res = postJson("/_content-editor/documents/{$draftId}/sections", [
        'key' => 'sec-two',
        'heading' => 'Section Two',
    ])->assertStatus(201);
    /** @var int $sec2Id */
    $sec2Id = $sec2Res->json('document.sections.1.id');

    patchJson("/_content-editor/sections/{$sec1Id}", [
        'heading' => 'Section One Updated',
    ])->assertOk()->assertJsonPath('document.sections.0.heading', 'Section One Updated');

    putJson("/_content-editor/documents/{$draftId}/sections/order", [
        'section_ids' => [$sec2Id, $sec1Id],
    ])->assertOk()->assertJsonPath('document.sections.0.id', $sec2Id);

    deleteJson("/_content-editor/sections/{$sec2Id}")
        ->assertOk()
        ->assertJsonCount(1, 'document.sections');

    // Articles: store x2, update, reorder, destroy
    $art1Res = postJson("/_content-editor/sections/{$sec1Id}/articles", [
        'key' => 'art-one',
        'layout' => 'default',
        'heading' => 'Article One',
    ])->assertStatus(201);
    /** @var int $art1Id */
    $art1Id = $art1Res->json('document.sections.0.articles.0.id');

    $art2Res = postJson("/_content-editor/sections/{$sec1Id}/articles", [
        'key' => 'art-two',
        'layout' => 'default',
        'heading' => 'Article Two',
    ])->assertStatus(201);
    /** @var int $art2Id */
    $art2Id = $art2Res->json('document.sections.0.articles.1.id');

    patchJson("/_content-editor/articles/{$art1Id}", [
        'heading' => 'Article One Edited',
    ])->assertOk()->assertJsonPath('document.sections.0.articles.0.heading', 'Article One Edited');

    putJson("/_content-editor/sections/{$sec1Id}/articles/order", [
        'article_ids' => [$art2Id, $art1Id],
    ])->assertOk()->assertJsonPath('document.sections.0.articles.0.id', $art2Id);

    deleteJson("/_content-editor/articles/{$art2Id}")
        ->assertOk()
        ->assertJsonCount(1, 'document.sections.0.articles');

    // Blocks: store text, list, image, cta, reorder, destroy
    $textRes = postJson("/_content-editor/articles/{$art1Id}/blocks", [
        'type' => 'text',
        'slot' => 'default',
        'key' => 'body',
        'payload' => ['title' => 'Intro', 'content' => 'Hello', 'format' => 'plain'],
    ])->assertStatus(201);
    /** @var int $textId */
    $textId = $textRes->json('document.sections.0.articles.0.blocks.0.id');

    $listRes = postJson("/_content-editor/articles/{$art1Id}/blocks", [
        'type' => 'list',
        'slot' => 'default',
        'key' => 'features',
        'payload' => ['title' => 'Features', 'variant' => 'bullet'],
    ])->assertStatus(201);
    /** @var int $listBlockId */
    $listBlockId = $listRes->json('document.sections.0.articles.0.blocks.1.id');

    $ctaRes = postJson("/_content-editor/articles/{$art1Id}/blocks", [
        'type' => 'cta',
        'slot' => 'default',
        'key' => 'go',
        'payload' => ['label' => 'Go', 'url' => '/go'],
    ])->assertStatus(201);
    /** @var int $ctaId */
    $ctaId = $ctaRes->json('document.sections.0.articles.0.blocks.2.id');

    patchJson("/_content-editor/blocks/{$textId}", [
        'payload' => ['title' => 'Updated Intro', 'content' => '**Bold**', 'format' => 'markdown'],
    ])->assertOk()
        ->assertJsonPath('document.sections.0.articles.0.blocks.0.payload.title', 'Updated Intro')
        ->assertJsonPath('document.sections.0.articles.0.blocks.0.payload.format', 'markdown');

    putJson("/_content-editor/articles/{$art1Id}/blocks/order", [
        'slot' => 'default',
        'block_ids' => [$listBlockId, $textId, $ctaId],
    ])->assertOk()->assertJsonPath('document.sections.0.articles.0.blocks.0.id', $listBlockId);

    deleteJson("/_content-editor/blocks/{$ctaId}")
        ->assertOk()
        ->assertJsonCount(2, 'document.sections.0.articles.0.blocks');

    // List items: store x2, update (indent parent_id), reorder, destroy
    $li1Res = postJson("/_content-editor/blocks/{$listBlockId}/list-items", [
        'label' => 'First item',
        'body' => 'Top level',
    ])->assertStatus(201);
    /** @var int $li1Id */
    $li1Id = $li1Res->json('document.sections.0.articles.0.blocks.0.payload.items.0.id');

    $li2Res = postJson("/_content-editor/blocks/{$listBlockId}/list-items", [
        'label' => 'Second item',
    ])->assertStatus(201);
    /** @var int $li2Id */
    $li2Id = $li2Res->json('document.sections.0.articles.0.blocks.0.payload.items.1.id');

    putJson("/_content-editor/blocks/{$listBlockId}/list-items/order", [
        'parent_id' => null,
        'item_ids' => [$li2Id, $li1Id],
    ])->assertOk()->assertJsonPath('document.sections.0.articles.0.blocks.0.payload.items.0.id', $li2Id);

    patchJson("/_content-editor/list-items/{$li1Id}", [
        'parent_id' => $li2Id,
        'label' => 'Nested child',
    ])->assertOk()
        ->assertJsonPath('document.sections.0.articles.0.blocks.0.payload.items.0.children.0.label', 'Nested child');

    deleteJson("/_content-editor/list-items/{$li1Id}")
        ->assertOk()
        ->assertJsonCount(0, 'document.sections.0.articles.0.blocks.0.payload.items.0.children');

    // Media upload + size cap enforcement (preset without declared requirements falls back to upload_max_kb)
    config(['content-inertia-vue.upload_max_kb' => 1]);
    $oversized = UploadedFile::fake()->image('huge.png', 200, 200)->size(2048);
    post('/_content-editor/media', ['file' => $oversized, 'preset' => 'unknown-preset'], ['Accept' => 'application/json'])
        ->assertStatus(422);

    config(['content-inertia-vue.upload_max_kb' => 10240]);
    $validImage = UploadedFile::fake()->image('hero.png', 64, 64);
    post('/_content-editor/media', [
        'file' => $validImage,
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ], ['Accept' => 'application/json'])
        ->assertStatus(201)
        ->assertJsonStructure(['media' => ['media_ref', 'preset', 'url', 'srcset', 'width', 'height', 'mime_type']]);

    // Embed 422 InvalidEmbedException envelope on freeform article
    config(['content.embeds.enabled' => true]);
    app()->bind(EmbedResolver::class, fn (): EmbedResolver => new class implements EmbedResolver
    {
        public function validate(string $provider, ?string $reference = null, array $params = []): array
        {
            throw InvalidEmbedException::disallowedProvider($provider);
        }

        public function resolve(string $provider, ?string $reference = null, array $params = []): array
        {
            return [];
        }
    });

    postJson("/_content-editor/articles/{$art1Id}/blocks", [
        'type' => 'embed',
        'slot' => 'default',
        'payload' => ['provider' => 'youtube', 'reference' => 'abc', 'params' => []],
    ])->assertStatus(422)->assertJsonPath('error', 'invalid_embed');

    // Promote draft -> published updated, draft gone
    postJson('/_content-editor/draft/promote', [
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ])->assertOk()
        ->assertJsonPath('has_draft', false)
        ->assertJsonPath('has_published', true)
        ->assertJsonPath('document.state', 'published')
        ->assertJsonPath('document.id', $published->id);

    // Start & discard draft
    postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ])->assertStatus(201);

    postJson('/_content-editor/draft/discard', [
        'documentable_type' => 'page',
        'documentable_id' => 'freeform-1',
    ])->assertOk()
        ->assertJsonPath('has_draft', false)
        ->assertJsonPath('has_published', true)
        ->assertJsonPath('document.state', 'published');

    // Repeatable blueprint stamping & capability enforcement (403 capability_violation)
    $blueprintDoc = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'flux-1',
        'state' => DocumentState::Draft->value,
        'blueprint_key' => 'fluxnrg.landing',
    ]), 'editor-1');

    app(SyncDocumentBlueprintAction::class)($blueprintDoc, SyncDocumentBlueprintInput::fromValidated(), 'editor-1');

    $pillars = $blueprintDoc->sections()->where('key', 'pillars')->firstOrFail();

    postJson("/_content-editor/documents/{$blueprintDoc->id}/sections", [
        'key' => 'illegal',
        'heading' => 'Should fail',
    ])->assertStatus(403)->assertJsonPath('error', 'capability_violation');

    postJson("/_content-editor/sections/{$pillars->id}/articles/stamp", [
        'heading' => 'Stamped Pillar',
    ])->assertStatus(201)->assertJsonPath('document.sections.1.articles.1.heading', 'Stamped Pillar');
});

it('keeps Content::ignoreRoutes() false and allows editor routes toggle in config', function (): void {
    expect(Document::query()->count())->toBe(0)
        ->and(config('content-inertia-vue.editor_routes.enabled'))->toBeTrue()
        ->and(Content::routesAreIgnored())->toBeFalse();
});
