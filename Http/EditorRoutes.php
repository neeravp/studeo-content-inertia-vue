<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Http;

use Illuminate\Routing\Router;
use Studeo\Content\Http\Middleware\HandleContentExceptions;
use Studeo\Content\Http\Middleware\RequireContentActor;
use Studeo\Content\Http\Middleware\ResolveContentActor;
use Studeo\ContentInertiaVue\Http\Controllers\ArticleEditorController;
use Studeo\ContentInertiaVue\Http\Controllers\BlockEditorController;
use Studeo\ContentInertiaVue\Http\Controllers\DraftEditorController;
use Studeo\ContentInertiaVue\Http\Controllers\ListItemEditorController;
use Studeo\ContentInertiaVue\Http\Controllers\MediaEditorController;
use Studeo\ContentInertiaVue\Http\Controllers\SectionEditorController;

/**
 * Registers the 21 web/CSRF editor routes under the configured prefix reusing core middleware.
 */
final class EditorRoutes
{
    private function __construct(
        private readonly Router $router,
    ) {}

    public static function register(Router $router): void
    {
        $instance = new self($router);

        $router->prefix(self::prefix())
            ->middleware(self::middleware())
            ->group(static function () use ($instance): void {
                $instance->registerDraftRoutes();
                $instance->registerSectionRoutes();
                $instance->registerArticleRoutes();
                $instance->registerBlockRoutes();
                $instance->registerListItemRoutes();
                $instance->registerMediaRoutes();
            });
    }

    private static function prefix(): string
    {
        $prefix = config('content-inertia-vue.editor_routes.prefix', '_content-editor');

        return is_string($prefix) ? trim($prefix, '/') : '_content-editor';
    }

    /**
     * @return list<mixed>
     */
    private static function middleware(): array
    {
        $configured = config('content-inertia-vue.editor_routes.middleware', ['web']);
        $base = is_array($configured) ? array_values($configured) : [$configured];

        return [
            ...$base,
            HandleContentExceptions::class,
            ResolveContentActor::class,
            RequireContentActor::class,
        ];
    }

    private function registerDraftRoutes(): void
    {
        $this->router->post('draft/start', [DraftEditorController::class, 'start'])
            ->name('content-inertia-vue.editor.draft.start');

        $this->router->post('draft/promote', [DraftEditorController::class, 'promote'])
            ->name('content-inertia-vue.editor.draft.promote');

        $this->router->post('draft/discard', [DraftEditorController::class, 'discard'])
            ->name('content-inertia-vue.editor.draft.discard');
    }

    private function registerSectionRoutes(): void
    {
        $this->router->post('documents/{document}/sections', [SectionEditorController::class, 'store'])
            ->whereNumber('document')
            ->name('content-inertia-vue.editor.sections.store');

        $this->router->patch('sections/{section}', [SectionEditorController::class, 'update'])
            ->whereNumber('section')
            ->name('content-inertia-vue.editor.sections.update');

        $this->router->put('documents/{document}/sections/order', [SectionEditorController::class, 'reorder'])
            ->whereNumber('document')
            ->name('content-inertia-vue.editor.sections.reorder');

        $this->router->delete('sections/{section}', [SectionEditorController::class, 'destroy'])
            ->whereNumber('section')
            ->name('content-inertia-vue.editor.sections.destroy');
    }

    private function registerArticleRoutes(): void
    {
        $this->router->post('sections/{section}/articles', [ArticleEditorController::class, 'store'])
            ->whereNumber('section')
            ->name('content-inertia-vue.editor.articles.store');

        $this->router->post('sections/{section}/articles/stamp', [ArticleEditorController::class, 'stamp'])
            ->whereNumber('section')
            ->name('content-inertia-vue.editor.articles.stamp');

        $this->router->patch('articles/{article}', [ArticleEditorController::class, 'update'])
            ->whereNumber('article')
            ->name('content-inertia-vue.editor.articles.update');

        $this->router->put('sections/{section}/articles/order', [ArticleEditorController::class, 'reorder'])
            ->whereNumber('section')
            ->name('content-inertia-vue.editor.articles.reorder');

        $this->router->delete('articles/{article}', [ArticleEditorController::class, 'destroy'])
            ->whereNumber('article')
            ->name('content-inertia-vue.editor.articles.destroy');
    }

    private function registerBlockRoutes(): void
    {
        $this->router->post('articles/{article}/blocks', [BlockEditorController::class, 'store'])
            ->whereNumber('article')
            ->name('content-inertia-vue.editor.blocks.store');

        $this->router->patch('blocks/{block}', [BlockEditorController::class, 'update'])
            ->whereNumber('block')
            ->name('content-inertia-vue.editor.blocks.update');

        $this->router->put('articles/{article}/blocks/order', [BlockEditorController::class, 'reorder'])
            ->whereNumber('article')
            ->name('content-inertia-vue.editor.blocks.reorder');

        $this->router->delete('blocks/{block}', [BlockEditorController::class, 'destroy'])
            ->whereNumber('block')
            ->name('content-inertia-vue.editor.blocks.destroy');
    }

    private function registerListItemRoutes(): void
    {
        $this->router->post('blocks/{block}/list-items', [ListItemEditorController::class, 'store'])
            ->whereNumber('block')
            ->name('content-inertia-vue.editor.list-items.store');

        $this->router->patch('list-items/{listItem}', [ListItemEditorController::class, 'update'])
            ->whereNumber('listItem')
            ->name('content-inertia-vue.editor.list-items.update');

        $this->router->put('blocks/{block}/list-items/order', [ListItemEditorController::class, 'reorder'])
            ->whereNumber('block')
            ->name('content-inertia-vue.editor.list-items.reorder');

        $this->router->delete('list-items/{listItem}', [ListItemEditorController::class, 'destroy'])
            ->whereNumber('listItem')
            ->name('content-inertia-vue.editor.list-items.destroy');
    }

    private function registerMediaRoutes(): void
    {
        $this->router->post('media', [MediaEditorController::class, 'store'])
            ->name('content-inertia-vue.editor.media.store');
    }
}
