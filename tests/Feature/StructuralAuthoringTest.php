<?php

declare(strict_types=1);

use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\get;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;

function bindStructuralActor(?string $actorId): void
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

it('registers gallery.repeatable blueprint and serves repeatable and freeform editor showcases with noindex and reset', function (): void {
    bindStructuralActor('editor-1');

    expect(app(BlueprintRegistry::class)->has('gallery.repeatable'))->toBeTrue();

    $repeatable = get('/content-inertia-vue-gallery/editor/repeatable');
    $repeatable->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertSee('gallery.repeatable');

    $freeform = get('/content-inertia-vue-gallery/editor/freeform');
    $freeform->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow');

    get('/content-inertia-vue-gallery/editor/repeatable?reset=1')
        ->assertRedirect('/content-inertia-vue-gallery/editor/repeatable');
});

it('enforces repeatable min and max article bounds and allowed block types via editor endpoints', function (): void {
    bindStructuralActor('editor-1');

    get('/content-inertia-vue-gallery/editor/repeatable')->assertOk();

    $props = ContentEditorProps::editable('gallery-editorial', 'repeatable', 'editor-1');
    /** @var array<string, mixed> $doc */
    $doc = $props['document'];
    /** @var list<array<string, mixed>> $sections */
    $sections = $doc['sections'];
    $itemsSection = $sections[1];
    $notesSection = $sections[2];
    $itemsSectionId = (int) $itemsSection['id'];
    /** @var list<array<string, mixed>> $articles */
    $articles = $itemsSection['articles'];
    /** @var list<array<string, mixed>> $notesArticles */
    $notesArticles = $notesSection['articles'];
    $notesArticleId = (int) $notesArticles[0]['id'];

    expect($articles)->toHaveCount(2);

    // Stamp up to max_articles (3)
    $stamped = postJson("/_content-editor/sections/{$itemsSectionId}/articles/stamp", [])
        ->assertStatus(201);
    expect($stamped->json('document.sections.1.articles'))->toHaveCount(3);

    // Exceeding max_articles (3) fails closed with 403 capability_violation
    postJson("/_content-editor/sections/{$itemsSectionId}/articles/stamp", [])
        ->assertStatus(403)
        ->assertJsonPath('error', 'capability_violation');

    // Delete down to min_articles (1)
    /** @var list<array<string, mixed>> $threeArticles */
    $threeArticles = $stamped->json('document.sections.1.articles');
    deleteJson('/_content-editor/articles/'.(int) $threeArticles[2]['id'])->assertOk();
    deleteJson('/_content-editor/articles/'.(int) $threeArticles[1]['id'])->assertOk();

    // Breaching min_articles (1) fails closed with 403 capability_violation
    deleteJson('/_content-editor/articles/'.(int) $threeArticles[0]['id'])
        ->assertStatus(403)
        ->assertJsonPath('error', 'capability_violation');

    // Notes section allows only text and cta
    postJson("/_content-editor/articles/{$notesArticleId}/blocks", [
        'type' => 'image',
        'slot' => 'default',
        'payload' => ['alt_text' => 'Denied'],
    ])->assertStatus(403)->assertJsonPath('error', 'capability_violation');

    postJson("/_content-editor/articles/{$notesArticleId}/blocks", [
        'type' => 'text',
        'slot' => 'default',
        'payload' => ['content' => 'Allowed note', 'format' => 'plain'],
    ])->assertStatus(201);
});

it('updates section and article metadata, visibility, and freeform structure', function (): void {
    bindStructuralActor('editor-1');

    get('/content-inertia-vue-gallery/editor/freeform')->assertOk();

    $props = ContentEditorProps::editable('gallery-editorial', 'freeform', 'editor-1');
    /** @var array<string, mixed> $doc */
    $doc = $props['document'];
    $documentId = (int) $doc['id'];
    /** @var list<array<string, mixed>> $sections */
    $sections = $doc['sections'];
    $sectionId = (int) $sections[0]['id'];
    /** @var list<array<string, mixed>> $articles */
    $articles = $sections[0]['articles'];
    $articleId = (int) $articles[0]['id'];

    patchJson("/_content-editor/sections/{$sectionId}", [
        'eyebrow' => 'Updated Eyebrow',
        'heading' => 'Updated Heading',
        'subheading' => 'Updated Subheading',
        'variant' => 'accent',
        'is_visible' => false,
    ])->assertOk()
        ->assertJsonPath('document.sections.0.eyebrow', 'Updated Eyebrow')
        ->assertJsonPath('document.sections.0.variant', 'accent')
        ->assertJsonPath('document.sections.0.is_visible', false);

    patchJson("/_content-editor/articles/{$articleId}", [
        'heading' => 'Updated Article Heading',
        'layout' => 'split',
        'variant' => 'featured',
        'is_visible' => false,
    ])->assertOk()
        ->assertJsonPath('document.sections.0.articles.0.heading', 'Updated Article Heading')
        ->assertJsonPath('document.sections.0.articles.0.layout', 'split')
        ->assertJsonPath('document.sections.0.articles.0.is_visible', false);

    $addedSec = postJson("/_content-editor/documents/{$documentId}/sections", [
        'heading' => 'Added Section',
    ])->assertStatus(201);
    /** @var list<array<string, mixed>> $updatedSections */
    $updatedSections = $addedSec->json('document.sections');
    $newSectionId = (int) $updatedSections[count($updatedSections) - 1]['id'];

    putJson("/_content-editor/documents/{$documentId}/sections/order", [
        'section_ids' => array_reverse(array_map(static fn (array $s): int => (int) $s['id'], $updatedSections)),
    ])->assertOk()->assertJsonPath('document.sections.0.id', $newSectionId);

    deleteJson("/_content-editor/sections/{$newSectionId}")->assertOk();
});
