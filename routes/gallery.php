<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use Studeo\ContentInertiaVue\Gallery\GalleryController;
use Studeo\ContentInertiaVue\Gallery\GalleryEditorController;
use Studeo\ContentInertiaVue\Gallery\GalleryMediaController;
use Studeo\ContentInertiaVue\Gallery\GalleryShowcaseController;
use Studeo\ContentInertiaVue\Http\Middleware\HandleContentInertiaRequests;

Route::middleware(['web', HandleContentInertiaRequests::class])
    ->prefix('content-inertia-vue-gallery')
    ->group(function (): void {
        Route::get('/', GalleryController::class)
            ->name('content-inertia-vue-gallery.index');

        Route::get('/media/{slug}.svg', GalleryMediaController::class)
            ->whereIn('slug', ['solar', 'lab', 'pillar'])
            ->name('content-inertia-vue-gallery.media');

        Route::get('/editor/{slug}', GalleryEditorController::class)
            ->whereIn('slug', ['editorial', 'repeatable', 'freeform'])
            ->name('content-inertia-vue-gallery.editor');

        Route::get('/{archetype}', GalleryShowcaseController::class)
            ->whereIn('archetype', ['fluxnrg', 'kjkce', 'pmctquest', 'freeform'])
            ->name('content-inertia-vue-gallery.showcase');
    });
