<?php

declare(strict_types=1);

use Illuminate\Filesystem\Filesystem;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Studeo\Content\Actions\CreateArticleAction;
use Studeo\Content\Actions\CreateBlockAction;
use Studeo\Content\Actions\CreateDocumentAction;
use Studeo\Content\Actions\CreateListItemAction;
use Studeo\Content\Actions\CreateSectionAction;
use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\Content\Contracts\ContentAuthorizationContext;
use Studeo\Content\Contracts\ContentAuthorizer;
use Studeo\Content\Data\CreateArticleInput;
use Studeo\Content\Data\CreateBlockInput;
use Studeo\Content\Data\CreateDocumentInput;
use Studeo\Content\Data\CreateListItemInput;
use Studeo\Content\Data\CreateSectionInput;
use Studeo\Content\Enums\ContentAbility;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Enums\TextFormat;
use Studeo\Content\Models\Document;
use Studeo\Content\Models\ListBlock;
use Studeo\Content\Models\Section;
use Studeo\Content\Models\TextBlock;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\Content\Services\PhpBlueprintLoader;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;

function bindCloseoutInertiaActor(?string $actorId): void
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

function denyCloseoutInertiaAbilities(ContentAbility ...$denied): void
{
    app()->bind(ContentAuthorizer::class, fn (): ContentAuthorizer => new class($denied) implements ContentAuthorizer
    {
        /**
         * @param  array<int|string, ContentAbility>  $denied
         */
        public function __construct(
            private readonly array $denied,
        ) {}

        public function allows(ContentAuthorizationContext $context): bool
        {
            return ! in_array($context->ability, $this->denied, true);
        }
    });
}

it('fails closed with 403 across all editor endpoints on mid-session capability revocation without mutating data', function (): void {
    Storage::fake('public');
    bindCloseoutInertiaActor('editor-1');

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'civ-revoke-1',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    $draft = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'civ-revoke-1',
        'state' => DocumentState::Draft->value,
    ]), 'editor-1');

    $section = app(CreateSectionAction::class)($draft, CreateSectionInput::fromValidated([
        'key' => 'hero',
        'heading' => 'Original Section',
    ]), 'editor-1');

    $article = app(CreateArticleAction::class)($section, CreateArticleInput::fromValidated([
        'key' => 'lead',
        'layout' => 'default',
    ]), 'editor-1');

    $textBlock = app(CreateBlockAction::class)($article, CreateBlockInput::fromValidated([
        'type' => 'text',
        'slot' => 'default',
        'key' => 'copy',
        'payload' => ['title' => 'Title', 'content' => 'Original text', 'format' => 'plain'],
    ]), 'editor-1');

    $listBlock = app(CreateBlockAction::class)($article, CreateBlockInput::fromValidated([
        'type' => 'list',
        'slot' => 'default',
        'key' => 'items',
        'payload' => ['title' => 'List', 'variant' => 'bullet'],
    ]), 'editor-1');

    $listModel = ListBlock::query()->where('block_id', $listBlock->id)->firstOrFail();
    $listItem = app(CreateListItemAction::class)($listModel, CreateListItemInput::fromValidated(['label' => 'Item 1']), 'editor-1');

    // Verify initial editable props granted
    $initialProps = ContentEditorProps::editable('page', 'civ-revoke-1', 'editor-1');
    expect($initialProps['editable'])->toBeTrue();

    // Mid-session revocation (keep DocumentViewDraft allowed)
    denyCloseoutInertiaAbilities(
        ContentAbility::DocumentPublish,
        ContentAbility::DocumentDiscardDraft,
        ContentAbility::SectionCreate,
        ContentAbility::SectionUpdate,
        ContentAbility::SectionReorder,
        ContentAbility::SectionDelete,
        ContentAbility::ArticleCreate,
        ContentAbility::ArticleUpdate,
        ContentAbility::ArticleReorder,
        ContentAbility::ArticleDelete,
        ContentAbility::BlockCreate,
        ContentAbility::BlockUpdate,
        ContentAbility::BlockReorder,
        ContentAbility::BlockDelete,
        ContentAbility::MediaUpload,
    );

    postJson('/_content-editor/draft/promote', ['documentable_type' => 'page', 'documentable_id' => 'civ-revoke-1'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    postJson('/_content-editor/draft/discard', ['documentable_type' => 'page', 'documentable_id' => 'civ-revoke-1'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    postJson("/_content-editor/documents/{$draft->id}/sections", ['heading' => 'Tamper'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    patchJson("/_content-editor/sections/{$section->id}", ['heading' => 'Tamper'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    putJson("/_content-editor/documents/{$draft->id}/sections/order", ['section_ids' => [$section->id]])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    deleteJson("/_content-editor/sections/{$section->id}")
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    postJson("/_content-editor/sections/{$section->id}/articles", ['layout' => 'default'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    postJson("/_content-editor/sections/{$section->id}/articles/stamp", [])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    patchJson("/_content-editor/articles/{$article->id}", ['heading' => 'Tamper'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    putJson("/_content-editor/sections/{$section->id}/articles/order", ['article_ids' => [$article->id]])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    deleteJson("/_content-editor/articles/{$article->id}")
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    postJson("/_content-editor/articles/{$article->id}/blocks", ['type' => 'text', 'slot' => 'default', 'payload' => ['content' => 'X']])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    patchJson("/_content-editor/blocks/{$textBlock->id}", ['payload' => ['content' => 'Tamper']])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    putJson("/_content-editor/articles/{$article->id}/blocks/order", ['slot' => 'default', 'block_ids' => [$textBlock->id, $listBlock->id]])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    deleteJson("/_content-editor/blocks/{$textBlock->id}")
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    postJson("/_content-editor/blocks/{$listBlock->id}/list-items", ['label' => 'Tamper'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    patchJson("/_content-editor/list-items/{$listItem->id}", ['label' => 'Tamper'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    putJson("/_content-editor/blocks/{$listBlock->id}/list-items/order", ['parent_id' => null, 'item_ids' => [$listItem->id]])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');
    deleteJson("/_content-editor/list-items/{$listItem->id}")
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    post('/_content-editor/media', ['file' => UploadedFile::fake()->image('deny.png', 16, 16)], ['Accept' => 'application/json'])
        ->assertStatus(403)->assertJsonPath('error', 'forbidden');

    expect(Document::query()->whereKey($draft->id)->exists())->toBeTrue()
        ->and(Document::query()->whereKey($published->id)->exists())->toBeTrue()
        ->and(Section::query()->whereKey($section->id)->firstOrFail()->heading)->toBe('Original Section')
        ->and(TextBlock::query()->where('block_id', $textBlock->id)->firstOrFail()->content)->toBe('Original text');
});

it('rejects mutations targeting published documents with 409 state_conflict and stale targets with 404', function (): void {
    bindCloseoutInertiaActor('editor-1');

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'civ-pub-1',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    $pubSec = app(CreateSectionAction::class)($published, CreateSectionInput::fromValidated([
        'key' => 'pub-sec',
        'heading' => 'Published Section',
    ]), 'editor-1');

    $pubArt = app(CreateArticleAction::class)($pubSec, CreateArticleInput::fromValidated([
        'key' => 'pub-art',
        'layout' => 'default',
    ]), 'editor-1');

    $pubBlock = app(CreateBlockAction::class)($pubArt, CreateBlockInput::fromValidated([
        'type' => 'list',
        'slot' => 'default',
        'key' => 'pub-list',
        'payload' => ['title' => 'Published List', 'variant' => 'bullet'],
    ]), 'editor-1');

    $pubList = ListBlock::query()->where('block_id', $pubBlock->id)->firstOrFail();
    $pubItem = app(CreateListItemAction::class)($pubList, CreateListItemInput::fromValidated(['label' => 'Published Item']), 'editor-1');

    postJson("/_content-editor/documents/{$published->id}/sections", ['heading' => 'Illegal'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    patchJson("/_content-editor/sections/{$pubSec->id}", ['heading' => 'Illegal'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    putJson("/_content-editor/documents/{$published->id}/sections/order", ['section_ids' => [$pubSec->id]])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    deleteJson("/_content-editor/sections/{$pubSec->id}")
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');

    postJson("/_content-editor/sections/{$pubSec->id}/articles", ['layout' => 'default'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    postJson("/_content-editor/sections/{$pubSec->id}/articles/stamp", [])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    patchJson("/_content-editor/articles/{$pubArt->id}", ['heading' => 'Illegal'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    putJson("/_content-editor/sections/{$pubSec->id}/articles/order", ['article_ids' => [$pubArt->id]])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    deleteJson("/_content-editor/articles/{$pubArt->id}")
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');

    postJson("/_content-editor/articles/{$pubArt->id}/blocks", ['type' => 'text', 'slot' => 'default', 'payload' => ['content' => 'Illegal']])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    patchJson("/_content-editor/blocks/{$pubBlock->id}", ['payload' => ['title' => 'Illegal']])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    putJson("/_content-editor/articles/{$pubArt->id}/blocks/order", ['slot' => 'default', 'block_ids' => [$pubBlock->id]])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    deleteJson("/_content-editor/blocks/{$pubBlock->id}")
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');

    postJson("/_content-editor/blocks/{$pubBlock->id}/list-items", ['label' => 'Illegal'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    patchJson("/_content-editor/list-items/{$pubItem->id}", ['label' => 'Illegal'])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    putJson("/_content-editor/blocks/{$pubBlock->id}/list-items/order", ['parent_id' => null, 'item_ids' => [$pubItem->id]])
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');
    deleteJson("/_content-editor/list-items/{$pubItem->id}")
        ->assertStatus(409)->assertJsonPath('error', 'state_conflict');

    // Stale / deleted target IDs return 404 not_found
    patchJson('/_content-editor/sections/999999', ['heading' => 'Missing'])->assertStatus(404)->assertJsonPath('error', 'not_found');
    patchJson('/_content-editor/articles/999999', ['heading' => 'Missing'])->assertStatus(404)->assertJsonPath('error', 'not_found');
    patchJson('/_content-editor/blocks/999999', ['payload' => ['content' => 'Missing']])->assertStatus(404)->assertJsonPath('error', 'not_found');
    patchJson('/_content-editor/list-items/999999', ['label' => 'Missing'])->assertStatus(404)->assertJsonPath('error', 'not_found');
});

it('rejects cross-document reorder/reparenting, forged payloads, disabled embeds, unsafe URIs, and sanitizes XSS HTML', function (): void {
    bindCloseoutInertiaActor('editor-1');

    $registry = app(BlueprintRegistry::class);
    $registry->register((new PhpBlueprintLoader(new Filesystem))->load(dirname(__DIR__, 3).'/Content/tests/Fixtures/Blueprints/fluxnrg_landing.php'));

    $docA = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'civ-doc-a',
        'state' => DocumentState::Draft->value,
    ]), 'editor-1');
    $secA = app(CreateSectionAction::class)($docA, CreateSectionInput::fromValidated(['key' => 'a-sec', 'heading' => 'Doc A']), 'editor-1');
    $artA = app(CreateArticleAction::class)($secA, CreateArticleInput::fromValidated(['key' => 'a-art', 'layout' => 'default']), 'editor-1');
    $listA = app(CreateBlockAction::class)($artA, CreateBlockInput::fromValidated([
        'type' => 'list', 'slot' => 'default', 'key' => 'a-list', 'payload' => ['title' => 'A', 'variant' => 'bullet'],
    ]), 'editor-1');
    $imgA = app(CreateBlockAction::class)($artA, CreateBlockInput::fromValidated([
        'type' => 'image', 'slot' => 'default', 'key' => 'a-img', 'payload' => ['alt_text' => 'Img'],
    ]), 'editor-1');
    $ctaA = app(CreateBlockAction::class)($artA, CreateBlockInput::fromValidated([
        'type' => 'cta', 'slot' => 'default', 'key' => 'a-cta', 'payload' => ['label' => 'Go', 'url' => '/ok'],
    ]), 'editor-1');
    $txtA = app(CreateBlockAction::class)($artA, CreateBlockInput::fromValidated([
        'type' => 'text', 'slot' => 'default', 'key' => 'a-txt', 'payload' => ['content' => 'Ok', 'format' => 'plain'],
    ]), 'editor-1');
    $listModelA = ListBlock::query()->where('block_id', $listA->id)->firstOrFail();
    $itemA = app(CreateListItemAction::class)($listModelA, CreateListItemInput::fromValidated(['label' => 'A1']), 'editor-1');

    $docB = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'civ-doc-b',
        'state' => DocumentState::Draft->value,
    ]), 'editor-1');
    $secB = app(CreateSectionAction::class)($docB, CreateSectionInput::fromValidated(['key' => 'b-sec', 'heading' => 'Doc B']), 'editor-1');
    $artB = app(CreateArticleAction::class)($secB, CreateArticleInput::fromValidated(['key' => 'b-art', 'layout' => 'default']), 'editor-1');
    $listB = app(CreateBlockAction::class)($artB, CreateBlockInput::fromValidated([
        'type' => 'list', 'slot' => 'default', 'key' => 'b-list', 'payload' => ['title' => 'B', 'variant' => 'bullet'],
    ]), 'editor-1');
    $listModelB = ListBlock::query()->where('block_id', $listB->id)->firstOrFail();
    $itemB = app(CreateListItemAction::class)($listModelB, CreateListItemInput::fromValidated(['label' => 'B1']), 'editor-1');

    // Cross-document reorder & list reparenting rejected
    putJson("/_content-editor/documents/{$docA->id}/sections/order", ['section_ids' => [$secB->id]])
        ->assertStatus(422);
    putJson("/_content-editor/sections/{$secA->id}/articles/order", ['article_ids' => [$artB->id]])
        ->assertStatus(422);
    putJson("/_content-editor/articles/{$artA->id}/blocks/order", ['slot' => 'default', 'block_ids' => [$listB->id]])
        ->assertStatus(422);
    patchJson("/_content-editor/list-items/{$itemA->id}", ['parent_id' => $itemB->id])
        ->assertStatus(422)->assertJsonPath('error', 'invalid_hierarchy');

    // Disabled embeds rejected
    config(['content.embeds.enabled' => false]);
    postJson("/_content-editor/articles/{$artA->id}/blocks", [
        'type' => 'embed',
        'slot' => 'default',
        'payload' => ['provider' => 'youtube', 'reference' => 'abc', 'params' => []],
    ])->assertStatus(422)->assertJsonPath('error', 'invalid_embed');

    // Unsafe URIs rejected across ImageBlock, CtaBlock, ListItem
    patchJson("/_content-editor/blocks/{$imgA->id}", [
        'payload' => ['alt_text' => 'Bad', 'link_url' => 'javascript:alert(1)'],
    ])->assertStatus(422);
    patchJson("/_content-editor/blocks/{$ctaA->id}", [
        'payload' => ['label' => 'Bad', 'url' => 'vbscript:msgbox(1)'],
    ])->assertStatus(422);
    postJson("/_content-editor/blocks/{$listA->id}/list-items", [
        'label' => 'Bad',
        'url' => 'data:text/html,<script>alert(1)</script>',
    ])->assertStatus(422);

    // XSS in TextBlock HTML/Markdown is sanitized on server render
    $xssRes = patchJson("/_content-editor/blocks/{$txtA->id}", [
        'payload' => [
            'content' => '<p onclick="alert(1)">Hello</p><script>alert(1)</script><a href="javascript:alert(1)">Link</a>',
            'format' => TextFormat::Html->value,
        ],
    ])->assertOk();

    /** @var string $renderedHtml */
    $renderedHtml = (string) $xssRes->json('document.sections.0.articles.0.blocks.3.payload.rendered_html');
    expect($renderedHtml)
        ->not()->toContain('<script>')
        ->not()->toContain('onclick=')
        ->not()->toContain('javascript:')
        ->toContain('Hello');
});
