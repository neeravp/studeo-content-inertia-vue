<?php

use App\Providers\AppServiceProvider;
use Inertia\ServiceProvider;
use Studeo\Content\ContentServiceProvider;
use Studeo\ContentInertiaVue\ContentInertiaVueServiceProvider;
use Studeo\Images\ImagesServiceProvider;

return [
    ServiceProvider::class,
    ImagesServiceProvider::class,
    ContentServiceProvider::class,
    ContentInertiaVueServiceProvider::class,
    AppServiceProvider::class,
];
