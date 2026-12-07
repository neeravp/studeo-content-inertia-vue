# Studeo Content Inertia Vue

Inertia.js + Vue 3 dual-mode renderer and visual editor for `studeo/content` built with `studeo/vue-ui` and Tailwind CSS 4.

<!-- generated:contents -->
- [Status](#status)
- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration and gallery](#configuration-and-gallery)
<!-- /generated:contents -->

## Status

Published for the maintainer's own use and offered as-is under the MIT license. The version line is `0.x`: a minor release may break, so pin a minor constraint in `composer.json`. Issues and pull requests may go unanswered; forks are welcome. Security reports go through the private reporting route in [SECURITY.md](SECURITY.md).

## Requirements

- PHP `^8.4`
- Laravel `^13.0`
- `inertiajs/inertia-laravel: ^2.0`
- `studeo/content`, `studeo/vue-ui`, `studeo/images`
- Host-owned `vue: ^3.5.0`, `@inertiajs/vue3: ^2.0.0`, and Tailwind CSS `^4.0` (Option `P1`)

## Installation

Install the package via Composer (mutually exclusive with `studeo/content-livewire`):

```bash
composer require studeo/content-inertia-vue
```

Run the core Content installer if not already configured, then run the non-destructive frontend guide command:

```bash
php artisan content:install --frontend=inertia
php artisan content-inertia-vue:install
```

Optionally publish `config/content-inertia-vue.php`:

```bash
php artisan vendor:publish --tag=content-inertia-vue-config
```

Add the Vite aliases, CSS imports, and `resolveContentPage` JS registration recommended by `content-inertia-vue:install` to your host application, bind `Studeo\Content\Contracts\ContentAuthorizer` and `Studeo\Content\Contracts\ContentActorResolver` in your application service provider, and build assets with `npm run build`.

## Configuration and gallery

`config/content-inertia-vue.php` exposes `editor_routes`, `upload_max_kb`, `editor` (`hide_empty_article_controls`, `hide_empty_section_controls`), `presets`, `root_view`, and `page_prefix`.

In `local` and `testing` environments, visit `/content-inertia-vue-gallery` to inspect the dual-mode Vue component catalog (`Studeo\ContentInertiaVue\Gallery\ComponentCatalog`), public showcases, and `/content-inertia-vue-gallery/editor/{slug}` edit-mode showcases (`editorial`, `repeatable`, `freeform`) with `--studeo-*` token integration.
