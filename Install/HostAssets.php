<?php

declare(strict_types=1);

namespace Studeo\ContentInertiaVue\Install;

use Illuminate\Filesystem\Filesystem;

/**
 * Inspects the host application's Vite, CSS, JS, and package manifests read-only without mutating files.
 */
final class HostAssets
{
    private const string CSS = 'resources/css/app.css';

    private const array JS_CANDIDATES = ['resources/js/app.ts', 'resources/js/app.js'];

    private const int TAILWIND_MAJOR = 4;

    private const array VITE_CONFIGS = ['vite.config.js', 'vite.config.ts', 'vite.config.mjs', 'vite.config.mts'];

    private readonly string $basePath;

    public function __construct(
        private readonly Filesystem $files,
        ?string $basePath = null,
    ) {
        $this->basePath = $basePath ?? base_path();
    }

    /**
     * @return list<HostFile>
     */
    public function files(): array
    {
        $jsPath = $this->detectedJsEntry();

        return [
            new HostFile(self::CSS, 'stylesheet', $this->pathOf(self::CSS), [
                '@import "../../vendor/studeo/vue-ui/resources/css/studeo.css";',
                '@import "../../vendor/studeo/content-inertia-vue/resources/css/content-inertia-vue.css";',
                '@source "../../vendor/studeo/vue-ui/dist/index.js";',
                '@source "../../vendor/studeo/content-inertia-vue/resources/js";',
            ], $this->files),
            new HostFile($jsPath, 'script', $this->pathOf($jsPath), [
                "import { resolveContentPage } from '@studeo/content-inertia-vue';",
            ], $this->files),
        ];
    }

    public function entriesWarning(): ?string
    {
        foreach (self::VITE_CONFIGS as $name) {
            $path = $this->pathOf($name);

            if (! $this->files->isFile($path)) {
                continue;
            }

            return $this->viteConfigWarning($name, $this->files->get($path));
        }

        return 'No vite.config file was found: configure Vite aliases for @studeo/vue-ui (vendor/studeo/vue-ui/dist/index.js) and @studeo/content-inertia-vue (vendor/studeo/content-inertia-vue/dist/index.js).';
    }

    public function hasPackageFile(): bool
    {
        return $this->files->isFile($this->pathOf('package.json'));
    }

    /**
     * @return list<string>
     */
    public function packageWarnings(): array
    {
        $warnings = [];
        $package = $this->readPackageJson();
        $tailwindWarning = $this->tailwindWarning($package);

        if ($tailwindWarning !== null) {
            $warnings[] = $tailwindWarning;
        }

        foreach (['vue', '@inertiajs/vue3'] as $dependency) {
            if ($this->declaredVersion($package, $dependency) === null) {
                $warnings[] = "{$dependency} is not in package.json: Option P1 expects the host application to install Vue 3 and @inertiajs/vue3.";
            }
        }

        return $warnings;
    }

    /**
     * @return list<string>
     */
    public function viteAliasesGuidance(): array
    {
        return [
            "'@studeo/vue-ui': fileURLToPath(new URL('./vendor/studeo/vue-ui/dist/index.js', import.meta.url)),",
            "'@studeo/content-inertia-vue': fileURLToPath(new URL('./vendor/studeo/content-inertia-vue/dist/index.js', import.meta.url)),",
        ];
    }

    /**
     * @param  array<string, mixed>  $package
     */
    private function tailwindWarning(array $package): ?string
    {
        $tailwind = $this->declaredVersion($package, 'tailwindcss');

        if ($tailwind === null) {
            return 'Tailwind CSS 4 is not in package.json: studeo/vue-ui and studeo/content-inertia-vue need it.';
        }

        if ((int) preg_replace('/^\D*(\d+).*$/', '$1', $tailwind) < self::TAILWIND_MAJOR) {
            return "package.json asks for Tailwind CSS [{$tailwind}]: studeo/vue-ui and studeo/content-inertia-vue need version 4.";
        }

        return null;
    }

    private function detectedJsEntry(): string
    {
        foreach (self::JS_CANDIDATES as $candidate) {
            if ($this->files->isFile($this->pathOf($candidate))) {
                return $candidate;
            }
        }

        return 'resources/js/app.js';
    }

    private function viteConfigWarning(string $name, string $config): ?string
    {
        if ($this->hasBothAliases($config)) {
            return null;
        }

        return "{$name} should alias @studeo/vue-ui and @studeo/content-inertia-vue to their vendor/*/dist/index.js entrypoints.";
    }

    private function hasBothAliases(string $config): bool
    {
        return str_contains($config, '@studeo/vue-ui') && str_contains($config, '@studeo/content-inertia-vue');
    }

    /**
     * @return array<string, mixed>
     */
    private function readPackageJson(): array
    {
        if (! $this->hasPackageFile()) {
            return [];
        }

        $decoded = json_decode($this->files->get($this->pathOf('package.json')), true);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @param  array<string, mixed>  $package
     */
    private function declaredVersion(array $package, string $name): ?string
    {
        $dev = $package['devDependencies'][$name] ?? null;
        $prod = $package['dependencies'][$name] ?? null;
        $value = $dev ?? $prod;

        return is_string($value) ? $value : null;
    }

    private function pathOf(string $relative): string
    {
        return $this->basePath.'/'.$relative;
    }
}
