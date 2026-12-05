<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Gallery;

use Illuminate\Http\Request;
use Studeo\ContentInertiaVue\Support\ContentEditorProps;
use Studeo\ContentInertiaVue\Support\ContentPage;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Renders local/testing archetype showcase pages via Inertia and ContentEditorProps::public().
 */
final class GalleryShowcaseController
{
    public function __invoke(string $archetype, Request $request, ContentPage $pages): Response
    {
        $summary = ShowcaseCatalog::find($archetype);
        $view = ShowcaseFixtures::build($archetype, '/content-inertia-vue-gallery/media');

        if ($summary === null || $view === null) {
            throw new NotFoundHttpException;
        }

        $response = $pages->render(
            'Showcase',
            [
                ...ContentEditorProps::public($view),
                'archetype' => $archetype,
                'summary' => $summary,
            ],
            "{$summary['title']} — Content Inertia Vue Gallery",
        )->toResponse($request);

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}
