# Changelog

Breaking and notable changes per release, following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). While the version is `0.x`, a minor release may break.

## [Unreleased]

## [0.2.0]

- Requires `studeo/content` `^0.2` for per-preset media upload requirements.
- Added `Studeo\ContentInertiaVue\Support\MediaUploadPolicy` to resolve per-preset image upload byte limits and MIME allowlists via `Studeo\Content\Contracts\ContentMediaResolver::requirements()` (falling back to `content-inertia-vue.upload_max_kb` and `image/*`).
- Exposed `media_requirements` in `EditorPayloadBuilder`, `ContentDocument`, `EditorShowcase`, and `InspectorImageFields` so `<StudeoFileInput>` dynamically applies preset `max-size` and `accept`, and aligned `MediaEditorController::store()` server validation with the active preset.
- Added a compact primary **Save** shortcut to the `ContentInspectorDrawer` header beside **Close** for editable block types, keeping the footer **Cancel** / **Save changes** bar intact.

## [0.1.0]

First release: Inertia.js and Vue 3 dual-mode renderer and hybrid visual editor for `studeo/content` built with `studeo/vue-ui` under host-owned Vue (Option `P1`). Provides clean semantic public Vue renderers via `provide/inject` context; draft-gated inline text editors and contextual block and structural inspector drawers; grouped CSRF `_content-editor/*` endpoints and typed `createContentClient`; blueprint-driven editable-field and visibility-toggle filtering; repeatable stamping and freeform authoring; `studeo/images` uploads; `php artisan content-inertia-vue:install`; `/content-inertia-vue-gallery` public and editor showcases; and PostgreSQL, MySQL, Vitest, and Playwright test support.
