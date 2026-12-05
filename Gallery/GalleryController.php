<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Gallery;

use Illuminate\Http\Request;
use Studeo\ContentInertiaVue\Support\ContentPage;
use Symfony\Component\HttpFoundation\Response;

/**
 * Renders the local/testing contract gallery listing every dual-mode Content Vue component and showcase.
 */
final class GalleryController
{
    public function __invoke(Request $request, ContentPage $pages): Response
    {
        $response = $pages->render(
            'Gallery',
            [
                'rows' => ComponentCatalog::all(),
                'showcases' => ShowcaseCatalog::summaries(),
            ],
            'Content Inertia Vue Gallery',
        )->toResponse($request);

        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}
