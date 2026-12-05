<?php

declare(strict_types=1);

use Studeo\Content\Services\BlueprintRegistry;

use function Pest\Laravel\get;

it('does not register the gallery route or gallery blueprints in production environment', function (): void {
    expect(app(BlueprintRegistry::class)->has('gallery.repeatable'))->toBeFalse();

    get('/content-inertia-vue-gallery')->assertNotFound();
    get('/content-inertia-vue-gallery/fluxnrg')->assertNotFound();
    get('/content-inertia-vue-gallery/media/solar.svg')->assertNotFound();
    get('/content-inertia-vue-gallery/editor/editorial')->assertNotFound();
    get('/content-inertia-vue-gallery/editor/repeatable')->assertNotFound();
    get('/content-inertia-vue-gallery/editor/freeform')->assertNotFound();
});
