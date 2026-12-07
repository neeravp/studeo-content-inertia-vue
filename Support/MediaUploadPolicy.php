<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Support;

use Illuminate\Contracts\Config\Repository as ConfigRepository;
use Studeo\Content\Contracts\ContentMediaResolver;
use Studeo\Content\Data\ArticleData;
use Studeo\Content\Data\BlockData;
use Studeo\Content\Data\MediaRequirementsData;
use Studeo\Content\DocumentView;

/**
 * Resolves per-preset image upload limits and accepted MIME types from ContentMediaResolver with config fallbacks.
 */
final class MediaUploadPolicy
{
    private const int DEFAULT_UPLOAD_MAX_KB = 10240;

    private const string DEFAULT_ACCEPT = 'image/*';

    public function __construct(
        private readonly ContentMediaResolver $mediaResolver,
        private readonly ConfigRepository $config,
    ) {}

    /**
     * @return array{max_bytes: int, max_kb: int, accept: string}
     */
    public function forPreset(?string $preset = null): array
    {
        $requirements = $this->mediaResolver->requirements($this->normalizePreset($preset));
        $maxKb = $this->resolveMaxKb($requirements);

        return [
            'max_bytes' => $this->resolveMaxBytes($requirements, $maxKb),
            'max_kb' => $maxKb,
            'accept' => $this->resolveAccept($requirements),
        ];
    }

    public function maxKilobytes(?string $preset = null): int
    {
        return $this->forPreset($preset)['max_kb'];
    }

    /**
     * @return array{
     *     default: array{max_bytes: int, accept: string},
     *     presets: array<string, array{max_bytes: int, accept: string}>
     * }
     */
    public function forDocument(?DocumentView $view): array
    {
        $presets = [];

        foreach ($this->documentPresets($view) as $preset) {
            $presets[$preset] = $this->clientRequirement($preset);
        }

        return [
            'default' => $this->clientRequirement(null),
            'presets' => $presets,
        ];
    }

    /**
     * @return array{max_bytes: int, accept: string}
     */
    private function clientRequirement(?string $preset): array
    {
        $resolved = $this->forPreset($preset);

        return [
            'max_bytes' => $resolved['max_bytes'],
            'accept' => $resolved['accept'],
        ];
    }

    /**
     * @return list<string>
     */
    private function documentPresets(?DocumentView $view): array
    {
        if ($view === null) {
            return [];
        }

        $presets = [];

        foreach ($view->sections() as $section) {
            $presets = $this->collectArticlePresets($presets, $section->articles);
        }

        return array_values(array_unique($presets));
    }

    /**
     * @param  list<string>  $presets
     * @param  list<ArticleData>  $articles
     * @return list<string>
     */
    private function collectArticlePresets(array $presets, array $articles): array
    {
        foreach ($articles as $article) {
            $presets = $this->collectBlockPresets($presets, $article->blocks);
        }

        return $presets;
    }

    /**
     * @param  list<string>  $presets
     * @param  list<BlockData>  $blocks
     * @return list<string>
     */
    private function collectBlockPresets(array $presets, array $blocks): array
    {
        foreach ($blocks as $block) {
            $presets = $this->appendBlockPreset($presets, $block);
        }

        return $presets;
    }

    /**
     * @param  list<string>  $presets
     * @return list<string>
     */
    private function appendBlockPreset(array $presets, BlockData $block): array
    {
        $preset = $this->normalizePreset($block->image()?->mediaPreset);

        if ($preset !== null) {
            $presets[] = $preset;
        }

        return $presets;
    }

    private function resolveMaxBytes(?MediaRequirementsData $requirements, int $maxKb): int
    {
        if ($this->hasPositiveMaxBytes($requirements)) {
            /** @var MediaRequirementsData $requirements */
            return $requirements->maxBytes;
        }

        return $maxKb * 1024;
    }

    private function resolveMaxKb(?MediaRequirementsData $requirements): int
    {
        if ($this->hasPositiveMaxBytes($requirements)) {
            /** @var MediaRequirementsData $requirements */
            return max(1, (int) ceil($requirements->maxBytes / 1024));
        }

        return $this->fallbackMaxKb();
    }

    private function resolveAccept(?MediaRequirementsData $requirements): string
    {
        if ($requirements === null) {
            return self::DEFAULT_ACCEPT;
        }

        $items = array_values(array_filter(
            array_map(static fn (string $mime): string => trim($mime), $requirements->accept),
            static fn (string $mime): bool => $mime !== '',
        ));

        return $items === [] ? self::DEFAULT_ACCEPT : implode(',', $items);
    }

    private function hasPositiveMaxBytes(?MediaRequirementsData $requirements): bool
    {
        return $requirements !== null && $requirements->maxBytes > 0;
    }

    private function fallbackMaxKb(): int
    {
        $configured = $this->config->get('content-inertia-vue.upload_max_kb', self::DEFAULT_UPLOAD_MAX_KB);

        return is_numeric($configured) ? max(1, (int) $configured) : self::DEFAULT_UPLOAD_MAX_KB;
    }

    private function normalizePreset(?string $preset): ?string
    {
        if ($preset === null) {
            return null;
        }

        $trimmed = trim($preset);

        return $trimmed === '' ? null : $trimmed;
    }
}
