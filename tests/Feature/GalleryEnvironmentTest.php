<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;
use Studeo\ContentInertiaVue\Gallery\ComponentCatalog;
use Studeo\ContentInertiaVue\Gallery\ShowcaseCatalog;

use function Pest\Laravel\get;

it('renders the content inertia vue gallery in testing environment with noindex headers, SSR meta, and all 10 primitives', function (): void {
    $response = get('/content-inertia-vue-gallery');

    $response->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertSee('<meta inertia="robots" name="robots" content="noindex, nofollow">', false)
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('Content/Gallery')
            ->where('title', 'Content Inertia Vue Gallery')
            ->where('robots', 'noindex, nofollow')
            ->has('rows', count(ComponentCatalog::all()))
            ->has('showcases', count(ShowcaseCatalog::summaries()))
            ->where('rows.0.key', 'document')
            ->where('rows.0.status', 'provided')
            ->where('rows.9.key', 'embed')
            ->where('rows.9.status', 'provided'));
});

it('renders all four archetype showcases and deterministic SVG media via ContentEditorProps::public()', function (): void {
    get('/content-inertia-vue-gallery/fluxnrg')
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('Content/Showcase')
            ->where('archetype', 'fluxnrg')
            ->where('editable', false)
            ->where('document.blueprint_key', 'fluxnrg.landing')
            ->has('document.sections', 2)
            ->missing('section_policies')
            ->missing('abilities'));

    get('/content-inertia-vue-gallery/kjkce')
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('Content/Showcase')
            ->where('archetype', 'kjkce')
            ->where('document.blueprint_key', 'kjkce.department'));

    get('/content-inertia-vue-gallery/pmctquest')
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('Content/Showcase')
            ->where('archetype', 'pmctquest')
            ->where('document.blueprint_key', 'pmctquest.tracks'));

    get('/content-inertia-vue-gallery/freeform')
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertInertia(fn (Assert $page): Assert => $page
            ->component('Content/Showcase')
            ->where('archetype', 'freeform')
            ->where('document.blueprint_key', null)
            ->has('document.sections', 1));

    get('/content-inertia-vue-gallery/media/solar.svg')
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertSee('<svg', false);
});
