# API

Public surface of `studeo/content-inertia-vue` under namespace `Studeo\ContentInertiaVue\`.

<!-- generated:contents -->
- [Public classes](#public-classes)
- [Commands](#commands)
- [Views and styling extension points](#views-and-styling-extension-points)
<!-- /generated:contents -->

## Public classes

| Class | Purpose |
| --- | --- |
| `Studeo\ContentInertiaVue\ContentInertiaVueServiceProvider` | Merges config, loads views and translations, publishes `content-inertia-vue-config`, registers `content-inertia-vue:install`, and loads `local`/`testing` gallery routes. |
| `Studeo\ContentInertiaVue\Http\Middleware\HandleContentInertiaRequests` | Configures Inertia's root Blade view and shares minimal non-PII Content actor state. |
| `Studeo\ContentInertiaVue\Support\ContentPage` | Renders Inertia pages with configurable `page_prefix` and root Blade view metadata. |
| `Studeo\ContentInertiaVue\Support\SectionPolicy` | Immutable per-section capability and repeatable-article policy resolved from blueprints. |
| `Studeo\ContentInertiaVue\Support\SectionPolicyResolver` | Resolves per-section capabilities, repeatable bounds, and actor abilities from `Studeo\Content\Services\BlueprintRegistry` and `Studeo\Content\Contracts\ContentAuthorizer`. |
| `Studeo\ContentInertiaVue\Support\ContentEditorProps` | Builds public-only (`ContentEditorProps::public()`) and fail-closed editable (`ContentEditorProps::editable()`) Inertia props. |
| `Studeo\ContentInertiaVue\Support\EditorEndpointMap` | Builds named web/CSRF JSON editor endpoint templates and URLs under `editor_routes.prefix`. |
| `Studeo\ContentInertiaVue\Support\BlueprintFieldMapBuilder` | Resolves per-node blueprint editable field and list-item field allowlists via `Studeo\Content\Services\BlueprintFieldPolicyResolver`. |
| `Studeo\ContentInertiaVue\Support\MediaUploadPolicy` | Resolves per-preset `max_bytes`, `max_kb`, and accepted MIME types from `Studeo\Content\Contracts\ContentMediaResolver::requirements()` with `content-inertia-vue.upload_max_kb` and `image/*` fallbacks. |
| `Studeo\ContentInertiaVue\Support\EditorPayloadBuilder` | Resolves editable documents, policies, editable field maps, per-preset `media_requirements`, abilities, upload limits, empty-control flags, and endpoints for `ContentEditorProps::editable()`. |
| `Studeo\ContentInertiaVue\Support\DraftTargetGuard` | Verifies editor HTTP route targets belong to an active draft document before mutation. |
| `Studeo\ContentInertiaVue\Http\EditorRoutes` | Registers the grouped `_content-editor` web/CSRF JSON route tree reusing core middleware. |
| `Studeo\ContentInertiaVue\Http\Controllers\DraftEditorController` | Thin controller for `start`, `promote`, and `discard` draft lifecycle endpoints. |
| `Studeo\ContentInertiaVue\Http\Controllers\SectionEditorController` | Thin controller for section creation, metadata updates, visibility, reorder, and deletion. |
| `Studeo\ContentInertiaVue\Http\Controllers\ArticleEditorController` | Thin controller for article creation, updates, repeatable stamping, visibility, reorder, and deletion. |
| `Studeo\ContentInertiaVue\Http\Controllers\BlockEditorController` | Thin controller for block creation, payload updates, visibility, reorder, and deletion. |
| `Studeo\ContentInertiaVue\Http\Controllers\ListItemEditorController` | Thin controller for nested list item creation, updates, reordering, and deletion. |
| `Studeo\ContentInertiaVue\Http\Controllers\MediaEditorController` | Thin controller for preset-bounded media file uploads via `MediaUploadPolicy` and core `UploadContentMediaAction`. |
| `Studeo\ContentInertiaVue\Console\InstallCommand` | Non-destructive `content-inertia-vue:install` Artisan setup guide. |
| `Studeo\ContentInertiaVue\Install\HostAssets` | Read-only host asset inspector for Vite aliases, CSS, JS, Tailwind CSS 4, `vue`, and `@inertiajs/vue3` checks. |
| `Studeo\ContentInertiaVue\Install\HostFile` | Read-only descriptor checking required lines in a host asset file. |
| `Studeo\ContentInertiaVue\Gallery\ComponentCatalog` | Canonical catalog of dual-mode Content Vue primitives. |
| `Studeo\ContentInertiaVue\Gallery\ShowcaseCatalog` | Metadata catalog for local/testing archetype showcases. |
| `Studeo\ContentInertiaVue\Gallery\ShowcaseFixtures` | Deterministic blueprint archetype fixtures (`fluxnrg.landing`, `kjkce.department`, `pmctquest.tracks`). |
| `Studeo\ContentInertiaVue\Gallery\FreeformShowcaseBuilder` | Deterministic freeform composable document fixture. |
| `Studeo\ContentInertiaVue\Gallery\GalleryBlueprints` | Registers local/testing repeatable blueprint definitions (`gallery.repeatable`) for gallery editor showcases. |
| `Studeo\ContentInertiaVue\Gallery\EditorFixtureSeeder` | Seeds and resets deterministic editable SQLite documents (`editorial`, `repeatable`, `freeform`) for the local/testing editor gallery. |
| `Studeo\ContentInertiaVue\Gallery\GalleryController` | Invokable controller for the `local`/`testing` `/content-inertia-vue-gallery` contract index. |
| `Studeo\ContentInertiaVue\Gallery\GalleryShowcaseController` | Invokable controller for local/testing archetype showcase routes. |
| `Studeo\ContentInertiaVue\Gallery\GalleryEditorController` | Invokable controller serving `/content-inertia-vue-gallery/editor/{slug}` via `ContentEditorProps::editable()`. |
| `Studeo\ContentInertiaVue\Gallery\GalleryMediaController` | Invokable controller serving deterministic inline SVG showcase media. |

## Commands

<!-- generated:commands -->
| Command | Description |
| --- | --- |
| `content-inertia-vue:install` | Guide host application setup for the Inertia + Vue 3 frontend of studeo/content. |
<!-- /generated:commands -->

## Views and styling extension points

- **Root Blade layout**: Set `config/content-inertia-vue.php` `'root_view'` to customize the Inertia root Blade template (receives `$contentTitle` and `$contentRobots`).
- **Page prefix**: Set `config/content-inertia-vue.php` `'page_prefix'` to customize the Inertia component name prefix (default `'Content/'`).
- **CSS variables**: Override optional `--content-*` CSS custom properties (`--content-surface`, `--content-surface-subtle`, `--content-border`, `--content-text`, `--content-muted`, `--content-accent`, `--content-accent-foreground`, `--content-danger`, `--content-success`, `--content-warning`, `--content-radius-control`, `--content-radius-container`, `--content-font-mono`).
- **Translations**: Override language lines under `lang/vendor/content-inertia-vue/`.
