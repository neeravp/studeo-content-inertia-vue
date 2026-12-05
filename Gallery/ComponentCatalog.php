<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Gallery;

/**
 * Lists canonical dual-mode Content Vue components exported by @studeo/content-inertia-vue.
 */
final class ComponentCatalog
{
    /**
     * @return list<array{key: string, tag: string, group: string, mode: string, status: string}>
     */
    public static function all(): array
    {
        return [
            ['key' => 'document', 'tag' => '<ContentDocument>', 'group' => 'Hierarchy', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'section', 'tag' => '<ContentSection>', 'group' => 'Hierarchy', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'article', 'tag' => '<ContentArticle>', 'group' => 'Hierarchy', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'slot', 'tag' => '<ContentSlot>', 'group' => 'Hierarchy', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'block', 'tag' => '<ContentBlock>', 'group' => 'Hierarchy', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'text', 'tag' => '<ContentText>', 'group' => 'Core Block', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'list', 'tag' => '<ContentList>', 'group' => 'Core Block', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'image', 'tag' => '<ContentImage>', 'group' => 'Core Block', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'cta', 'tag' => '<ContentCta>', 'group' => 'Core Block', 'mode' => 'dual-mode', 'status' => 'provided'],
            ['key' => 'embed', 'tag' => '<ContentEmbed>', 'group' => 'Core Block', 'mode' => 'dual-mode', 'status' => 'provided'],
        ];
    }
}
