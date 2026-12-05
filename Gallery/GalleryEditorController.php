<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Gallery;

use Illuminate\Http\Request;
use Illuminate\Routing\Redirector;
use Studeo\Content\Contracts\ContentActorResolver;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;
use Studeo\ContentInertiaVue\Support\ContentPage;
use Symfony\Component\HttpFoundation\Response;

/**
 * Renders the persisted local/testing interactive editor showcase via ContentEditorProps::editable().
 */
final class GalleryEditorController
{
    public function __invoke(
        string $slug,
        Request $request,
        EditorFixtureSeeder $seeder,
        ContentActorResolver $actorResolver,
        ContentPage $pages,
        Redirector $redirector,
    ): Response {
        if ($request->boolean('reset')) {
            $seeder->ensureSeeded($slug, true);

            return $redirector->route('content-inertia-vue-gallery.editor', ['slug' => $slug]);
        }

        $seeder->ensureSeeded($slug);

        $props = ContentEditorProps::editable(
            EditorFixtureSeeder::DOCUMENTABLE_TYPE,
            $slug,
            $actorResolver->resolveActorId(),
        );

        $response = $pages->render(
            'EditorShowcase',
            [
                ...$props,
                'slug' => $slug,
            ],
            'Interactive Editor Showcase — Content Inertia Vue Gallery',
        )->toResponse($request);

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}
