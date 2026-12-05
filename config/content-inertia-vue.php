<?php

declare(strict_types=1);

return [
    'editor_routes' => [
        'enabled' => true,
        'prefix' => '_content-editor',
        'middleware' => ['web'],
    ],
    'upload_max_kb' => 10240,
    'editor' => [
        'hide_empty_article_controls' => false,
        'hide_empty_section_controls' => false,
    ],
    'presets' => [
        'section_variants' => [],
        'article_layouts' => [],
        'article_variants' => [],
        'image_frames' => [],
        'cta_variants' => [],
        'list_variants' => ['bullet', 'numbered', 'key_value', 'accordion', 'cards'],
    ],
    'root_view' => 'content-inertia-vue::app',
    'page_prefix' => 'Content/',
];
