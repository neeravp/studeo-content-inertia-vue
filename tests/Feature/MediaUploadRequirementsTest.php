<?php

declare(strict_types=1);

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Studeo\Content\Actions\CreateArticleAction;
use Studeo\Content\Actions\CreateBlockAction;
use Studeo\Content\Actions\CreateDocumentAction;
use Studeo\Content\Actions\CreateSectionAction;
use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\Content\Contracts\ContentMediaResolver;
use Studeo\Content\Data\CreateArticleInput;
use Studeo\Content\Data\CreateBlockInput;
use Studeo\Content\Data\CreateDocumentInput;
use Studeo\Content\Data\CreateSectionInput;
use Studeo\Content\Data\MediaRequirementsData;
use Studeo\Content\Data\ResolvedMediaData;
use Studeo\Content\Data\StoredMediaData;
use Studeo\Content\Enums\DocumentState;
use Studeo\Content\Queries\GetDraftDocumentViewQuery;
use Studeo\Content\Queries\GetPublishedDocumentViewQuery;
use Studeo\Content\Services\NullContentMediaResolver;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;
use Studeo\ContentInertiaVue\Support\MediaUploadPolicy;

use function Pest\Laravel\patchJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;

function bindMediaRequirementsActor(?string $actorId): void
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

it('resolves per-preset limits and MIME allowlists with upload_max_kb and image/* fallbacks in MediaUploadPolicy', function (): void {
    config()->set('content-inertia-vue.upload_max_kb', 4096);
    config()->set('images.presets.tiny', [
        'ratio' => null,
        'widths' => [64],
        'quality' => 80,
        'max_bytes' => 2048,
        'accept' => ['png', 'webp'],
    ]);

    $policy = app(MediaUploadPolicy::class);

    expect($policy->forPreset('banner'))->toBe([
        'max_bytes' => 20 * 1024 * 1024,
        'max_kb' => 20 * 1024,
        'accept' => 'image/jpeg,image/png,image/webp,image/gif',
    ])->and($policy->forPreset('tiny'))->toBe([
        'max_bytes' => 2048,
        'max_kb' => 2,
        'accept' => 'image/png,image/webp',
    ])->and($policy->forPreset('unknown-preset'))->toBe([
        'max_bytes' => 4096 * 1024,
        'max_kb' => 4096,
        'accept' => 'image/*',
    ]);

    app()->bind(ContentMediaResolver::class, NullContentMediaResolver::class);
    $nullPolicy = app(MediaUploadPolicy::class);

    expect($nullPolicy->forPreset('banner'))->toBe([
        'max_bytes' => 4096 * 1024,
        'max_kb' => 4096,
        'accept' => 'image/*',
    ]);

    app()->bind(ContentMediaResolver::class, fn (): ContentMediaResolver => new class implements ContentMediaResolver
    {
        public function resolve(string $mediaRef, ?string $preset = null): ?ResolvedMediaData
        {
            return null;
        }

        public function resolveMany(array $references): array
        {
            return [];
        }

        public function store(string|SplFileInfo $source, ?string $preset = null): StoredMediaData
        {
            throw new RuntimeException('Not implemented');
        }

        public function delete(string $mediaRef, ?string $preset = null): void {}

        public function requirements(?string $preset = null): ?MediaRequirementsData
        {
            return $preset === 'missing' ? null : new MediaRequirementsData(maxBytes: 0, accept: ['', '  ']);
        }
    });

    $edgePolicy = app(MediaUploadPolicy::class);

    expect($edgePolicy->forPreset('banner'))->toBe([
        'max_bytes' => 4096 * 1024,
        'max_kb' => 4096,
        'accept' => 'image/*',
    ]);
});

it('exposes media_requirements in editable props and refresh envelopes while keeping public props clean', function (): void {
    bindMediaRequirementsActor('editor-1');

    config()->set('images.presets.tiny', [
        'ratio' => null,
        'widths' => [64],
        'quality' => 80,
        'max_bytes' => 2048,
        'accept' => ['png', 'webp'],
    ]);

    $published = app(CreateDocumentAction::class)(CreateDocumentInput::fromValidated([
        'documentable_type' => 'page',
        'documentable_id' => 'media-req-1',
        'state' => DocumentState::Published->value,
    ]), 'editor-1');

    $section = app(CreateSectionAction::class)($published, CreateSectionInput::fromValidated([
        'key' => 'main',
        'heading' => 'Main',
    ]), 'editor-1');

    $article = app(CreateArticleAction::class)($section, CreateArticleInput::fromValidated([
        'key' => 'lead',
        'layout' => 'default',
    ]), 'editor-1');

    app(CreateBlockAction::class)($article, CreateBlockInput::fromValidated([
        'type' => 'image',
        'slot' => 'default',
        'key' => 'banner_img',
        'payload' => ['media_preset' => 'banner', 'alt_text' => 'Banner'],
    ]), 'editor-1');

    app(CreateBlockAction::class)($article, CreateBlockInput::fromValidated([
        'type' => 'image',
        'slot' => 'default',
        'key' => 'tiny_img',
        'payload' => ['media_preset' => 'tiny', 'alt_text' => 'Tiny'],
    ]), 'editor-1');

    $publishedView = app(GetPublishedDocumentViewQuery::class)('page', 'media-req-1');
    $publicProps = ContentEditorProps::public($publishedView);

    expect($publicProps)->not->toHaveKey('media_requirements');

    $editableProps = ContentEditorProps::editable('page', 'media-req-1', 'editor-1');

    expect($editableProps['media_requirements'])->toBe([
        'default' => [
            'max_bytes' => 10 * 1024 * 1024,
            'accept' => 'image/jpeg,image/png,image/webp,image/gif',
        ],
        'presets' => [
            'banner' => [
                'max_bytes' => 20 * 1024 * 1024,
                'accept' => 'image/jpeg,image/png,image/webp,image/gif',
            ],
            'tiny' => [
                'max_bytes' => 2048,
                'accept' => 'image/png,image/webp',
            ],
        ],
    ]);

    $startResponse = postJson('/_content-editor/draft/start', [
        'documentable_type' => 'page',
        'documentable_id' => 'media-req-1',
    ])->assertCreated();

    expect($startResponse->json('media_requirements.default.max_bytes'))->toBe(10 * 1024 * 1024)
        ->and($startResponse->json('media_requirements.presets.banner.max_bytes'))->toBe(20 * 1024 * 1024)
        ->and($startResponse->json('media_requirements.presets.tiny'))->toBe([
            'max_bytes' => 2048,
            'accept' => 'image/png,image/webp',
        ]);

    $draftView = app(GetDraftDocumentViewQuery::class)('page', 'media-req-1', 'editor-1', includeHidden: true);
    expect($draftView)->not->toBeNull();
    $bannerBlock = $draftView?->block('main.lead.banner_img');
    expect($bannerBlock)->not->toBeNull();

    $updateResponse = patchJson("/_content-editor/blocks/{$bannerBlock?->id}", [
        'payload' => ['media_preset' => 'avatar', 'alt_text' => 'Avatar'],
    ])->assertOk();

    expect($updateResponse->json('media_requirements.presets.avatar'))->toBe([
        'max_bytes' => 5 * 1024 * 1024,
        'accept' => 'image/jpeg,image/png,image/webp,image/gif',
    ]);
});

it('aligns MediaEditorController upload size validation with active preset requirements and falls back to upload_max_kb', function (): void {
    Storage::fake('public');
    bindMediaRequirementsActor('editor-1');

    // Tiny preset (2 KB) rejects a 10 KB upload even when flat upload_max_kb is 10240
    config()->set('content-inertia-vue.upload_max_kb', 10240);
    config()->set('images.presets.tiny', [
        'ratio' => null,
        'widths' => [64],
        'quality' => 80,
        'max_bytes' => 2048,
    ]);
    $tooLargeForTiny = UploadedFile::fake()->image('tiny.png', 64, 64)->size(10);

    post('/_content-editor/media', [
        'file' => $tooLargeForTiny,
        'preset' => 'tiny',
    ], ['Accept' => 'application/json'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['file']);

    // Larger preset (banner = 20 MB) is not undercut by a smaller flat upload_max_kb (1 KB)
    config()->set('content-inertia-vue.upload_max_kb', 1);
    $withinBannerLimit = UploadedFile::fake()->image('wide.png', 120, 40)->size(5);

    post('/_content-editor/media', [
        'file' => $withinBannerLimit,
        'preset' => 'banner',
    ], ['Accept' => 'application/json'])
        ->assertStatus(201)
        ->assertJsonPath('media.preset', 'banner');

    // When resolver returns null requirements, MediaEditorController falls back to upload_max_kb
    app()->bind(ContentMediaResolver::class, NullContentMediaResolver::class);
    $exceedsFallback = UploadedFile::fake()->image('fallback.png', 64, 64)->size(2048);

    post('/_content-editor/media', [
        'file' => $exceedsFallback,
        'preset' => 'banner',
    ], ['Accept' => 'application/json'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['file']);
});
