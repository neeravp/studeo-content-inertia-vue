<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue;

use Illuminate\Routing\Router;
use Illuminate\Support\ServiceProvider;
use Studeo\Content\Services\BlueprintRegistry;
use Studeo\ContentInertiaVue\Console\InstallCommand;
use Studeo\ContentInertiaVue\Gallery\GalleryBlueprints;
use Studeo\ContentInertiaVue\Http\EditorRoutes;

/**
 * Registers Studeo Content Inertia Vue configuration, views, translations, editor routes, installer, and local/testing gallery.
 */
final class ContentInertiaVueServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/config/content-inertia-vue.php', 'content-inertia-vue');
    }

    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__.'/resources/views', 'content-inertia-vue');
        $this->loadTranslationsFrom(__DIR__.'/resources/lang', 'content-inertia-vue');

        $this->publishes([
            __DIR__.'/config/content-inertia-vue.php' => $this->app->configPath('content-inertia-vue.php'),
        ], 'content-inertia-vue-config');

        $this->registerEditorRoutes();
        $this->registerGalleryRoutes();

        if ($this->app->runningInConsole()) {
            $this->commands([InstallCommand::class]);
        }
    }

    private function registerEditorRoutes(): void
    {
        if (! $this->canRegisterEditorRoutes()) {
            return;
        }

        EditorRoutes::register($this->app->make(Router::class));
    }

    private function canRegisterEditorRoutes(): bool
    {
        return $this->app->bound('router') && config('content-inertia-vue.editor_routes.enabled', true) === true;
    }

    private function registerGalleryRoutes(): void
    {
        if (! $this->canRegisterGalleryRoutes()) {
            return;
        }

        $this->callAfterResolving(BlueprintRegistry::class, static function (BlueprintRegistry $registry): void {
            GalleryBlueprints::register($registry);
        });

        $this->loadRoutesFrom(__DIR__.'/routes/gallery.php');
    }

    private function canRegisterGalleryRoutes(): bool
    {
        return $this->app->bound('router') && $this->app->environment(['local', 'testing']);
    }
}
