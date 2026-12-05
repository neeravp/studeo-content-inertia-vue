<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Inertia\Inertia;
use Inertia\Response;

/**
 * Renders Inertia Content pages with configurable page prefix and root Blade view metadata.
 */
final class ContentPage
{
    public static function component(string $name, ?string $prefixOverride = null): string
    {
        $rawPrefix = $prefixOverride ?? config('content-inertia-vue.page_prefix', 'Content/');
        $prefix = self::isNonEmptyString($rawPrefix) ? rtrim((string) $rawPrefix, '/').'/' : 'Content/';

        return $prefix.ltrim($name, '/');
    }

    /**
     * @param  array<string, mixed>  $props
     */
    public function render(
        string $name,
        array $props = [],
        string $title = 'Content',
        string $robots = 'noindex, nofollow',
    ): Response {
        return Inertia::render(self::component($name), [
            ...$props,
            'title' => $title,
            'robots' => $robots,
        ])->withViewData([
            'contentTitle' => $title,
            'contentRobots' => $robots,
        ]);
    }

    private static function isNonEmptyString(mixed $value): bool
    {
        return is_string($value) && $value !== '';
    }
}
