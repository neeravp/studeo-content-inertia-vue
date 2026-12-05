<?php

declare(strict_types=1);

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\ServiceProvider;
use Studeo\Content\Content;
use Studeo\ContentInertiaVue\ContentInertiaVueServiceProvider;

it('merges configuration defaults, registers publish tag and InstallCommand without calling Content::ignoreRoutes()', function (): void {
    $kernel = app(Kernel::class);

    expect(config('content-inertia-vue.editor_routes.enabled'))->toBeTrue()
        ->and(config('content-inertia-vue.editor_routes.prefix'))->toBe('_content-editor')
        ->and(config('content-inertia-vue.editor_routes.middleware'))->toBe(['web'])
        ->and(config('content-inertia-vue.upload_max_kb'))->toBe(10240)
        ->and(config('content-inertia-vue.presets.list_variants'))->toBe(['bullet', 'numbered', 'key_value', 'accordion', 'cards'])
        ->and(config('content-inertia-vue.root_view'))->toBe('content-inertia-vue::app')
        ->and(config('content-inertia-vue.page_prefix'))->toBe('Content/')
        ->and(ServiceProvider::pathsToPublish(ContentInertiaVueServiceProvider::class, 'content-inertia-vue-config'))->not->toBeEmpty()
        ->and($kernel->all())->toHaveKey('content-inertia-vue:install')
        ->and(Content::routesAreIgnored())->toBeFalse();
});
