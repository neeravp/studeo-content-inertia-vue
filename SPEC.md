# Specification

Observable behaviour of `studeo/content-inertia-vue`.

## Components

Dual-mode Vue 3 components are exported from `@studeo/content-inertia-vue` (`dist/index.js`) with TypeScript declarations (`dist/index.d.ts`).

<!-- generated:components -->
| Component | Tag | Group | Status |
| --- | --- | --- | --- |
| `document` | `<ContentDocument>` | Hierarchy | provided |
| `section` | `<ContentSection>` | Hierarchy | provided |
| `article` | `<ContentArticle>` | Hierarchy | provided |
| `slot` | `<ContentSlot>` | Hierarchy | provided |
| `block` | `<ContentBlock>` | Hierarchy | provided |
| `text` | `<ContentText>` | Core Block | provided |
| `list` | `<ContentList>` | Core Block | provided |
| `image` | `<ContentImage>` | Core Block | provided |
| `cta` | `<ContentCta>` | Core Block | provided |
| `embed` | `<ContentEmbed>` | Core Block | provided |
<!-- /generated:components -->

## Public rendering semantics

- `Studeo\ContentInertiaVue\Support\ContentEditorProps::public()` emits `{ document, editable: false }` with zero editor metadata and defensively filters hidden sections, articles, and blocks (`is_visible === false`).
- Public Vue components (`<ContentDocument>`, `<ContentSection>`, `<ContentArticle>`, `<ContentSlot>`, `<ContentBlock>`, `<ContentText>`, `<ContentList>`, `<ContentImage>`, `<ContentCta>`, `<ContentEmbed>`, `<ContentSanitizedHtml>`) render semantic HTML with zero editor wrappers or `contenteditable` attributes.
- `<ContentSlot>` resolves blocks from the active enclosing `provide/inject` article (`CONTENT_ARTICLE_KEY`) first (supporting unkeyed repeatable articles) and falls back to dot-path lookup when `articlePath` or `path` is passed.
- Image blocks suppress unpopulated slots (`media === null`), render focal coordinates via `object-position`, and implement `lightbox: true` with native `<dialog>` (`<ContentLightboxDialog>`) and graceful non-JS link fallback.
- Link targets validate via `isSafeUrl()` from `@studeo/vue-ui` (rejecting unsafe and protocol-relative targets); embeds fail closed unless `embedsEnabled` is `true` and a provider component is registered in `CONTENT_RENDERERS_KEY`.

## Edit-mode API, draft lifecycle & contextual inspector

- `Studeo\ContentInertiaVue\Support\ContentEditorProps::editable()` resolves editable Inertia props (`document`, `editable`, `has_draft`, `has_published`, `documentable_type`, `documentable_id`, `blueprint_key`, `section_policies`, `editable_fields`, `media_requirements`, `abilities`, `endpoints`, `presets`, `block_types`, `embeds_enabled`, `hide_empty_article_controls`, `hide_empty_section_controls`, `upload_max_kb`, `list_max_depth`) for the resolved actor, failing closed when authorization is denied.
- When `editor_routes.enabled` is enabled, `Studeo\ContentInertiaVue\Http\EditorRoutes` registers grouped web/CSRF JSON routes (`content-inertia-vue.editor.*`) for draft lifecycle, sections, articles, blocks, nested list items, and media uploads under `_content-editor` reusing core middleware (`ResolveContentActor`, `RequireContentActor`, `HandleContentExceptions`) and `FormRequest` validation, while enforcing active `draft` target state via `Studeo\ContentInertiaVue\Support\DraftTargetGuard` (`state_conflict` on non-draft targets).
- Client mutations run through `createContentClient` (sending `X-CSRF-TOKEN` and throwing typed `ContentApiError` instances), `<ContentDraftBar>` manages Start Draft, Preview toggle, and confirmed Publish/Discard flows (displaying the read-only cue `Start a draft to edit this page.` on published documents with no active draft while keeping inline triggers, block frames, structural bars, and drawers suppressed until Start Draft opens a draft), `<ContentInlineText>` supports click-to-edit plain/markdown/HTML blocks (respecting `'content'` field editability), and `<ContentInspectorDrawer>` + `<ContentFocalPicker>` handle image uploads whose client (`max-size` and `accept` on `<StudeoFileInput>`) and server (`Studeo\ContentInertiaVue\Http\Controllers\MediaEditorController`) validation limits resolve dynamically from the active preset via `Studeo\Content\Contracts\ContentMediaResolver::requirements()` (falling back to `upload_max_kb` and `'image/*'` when no requirements are declared), bounded focal coordinates, nested list item CRUD/reorder/indent/outdent respecting `maxDepth`, CTA links, allowlisted embeds, and custom block editor hooks. For editable block types, `<ContentInspectorDrawer>` exposes both a compact header **Save** shortcut beside **Close** and the footer **Cancel** / **Save changes** bar.
- Structural authoring controls wired into `<ContentDocument>`, `<ContentSection>`, `<ContentArticle>`, `<ContentSlot>`, and `<ContentStructuralInspectorDrawer>` support section/article metadata and visibility editing, repeatable article stamping (`StampRepeatableArticleAction`) and deletion strictly bounded by `SectionPolicy` (`min_articles` / `max_articles`), and freeform section/article/block add, reorder, visibility toggle (`can_toggle_visibility`), and confirmed delete respecting `allowed_block_types`, `embeds_enabled`, `presets`, and resolved `Studeo\Content\Services\BlueprintFieldPolicyResolver` editable-field allowlists (`editable_fields` and `list_item_editable_fields`, filtering both rendered UI controls and submitted payloads), emitting zero editor wrappers in public, published read-only, or preview mode. Setting `content-inertia-vue.editor.hide_empty_article_controls` or `content-inertia-vue.editor.hide_empty_section_controls` (or `<ContentDocument>` props) suppresses structural bars on visible, metadata-empty, fixed wrapper containers while preserving bars on hidden nodes, metadata-bearing nodes, and repeatable/reorderable/deletable nodes; when `can_toggle_visibility` is `false`, `Hide`/`Show` buttons and the visibility switch are omitted and visible zero-control nodes suppress empty structural chrome.

## Installer and gallery

- `content-inertia-vue:install` refuses `production` with a failing exit code, never overwrites existing host files, optionally publishes `content-inertia-vue-config`, inspects host assets via `Studeo\ContentInertiaVue\Install\HostAssets`, and reports Vite aliases, CSS, JS, Tailwind CSS 4, `vue`, `@inertiajs/vue3`, CSP, and core binding guidance.
- `/content-inertia-vue-gallery` (`content-inertia-vue-gallery.index`), `/content-inertia-vue-gallery/{archetype}` (`content-inertia-vue-gallery.showcase`), `/content-inertia-vue-gallery/editor/{slug}` (`content-inertia-vue-gallery.editor`), and `/content-inertia-vue-gallery/media/{slug}.svg` (`content-inertia-vue-gallery.media`) are registered strictly in `local` and `testing` environments (returning `404` in `production`), emit `X-Robots-Tag: noindex, nofollow` and `<meta inertia="robots" name="robots" content="noindex, nofollow">`, and showcase every primitive, public archetype, and interactive edit-mode fixture.

## Configuration

`Studeo\ContentInertiaVue\ContentInertiaVueServiceProvider` merges `config/content-inertia-vue.php` and registers the `content-inertia-vue-config` publish tag.

<!-- generated:config-keys -->
| Config Key | Type | Default |
| --- | --- | --- |
| `editor_routes.enabled` | `bool` | `true` |
| `editor_routes.prefix` | `string` | `'_content-editor'` |
| `editor_routes.middleware` | `array` | `['web']` |
| `upload_max_kb` | `int` | `10240` |
| `editor.hide_empty_article_controls` | `bool` | `false` |
| `editor.hide_empty_section_controls` | `bool` | `false` |
| `presets.section_variants` | `array` | `[]` |
| `presets.article_layouts` | `array` | `[]` |
| `presets.article_variants` | `array` | `[]` |
| `presets.image_frames` | `array` | `[]` |
| `presets.cta_variants` | `array` | `[]` |
| `presets.list_variants` | `array` | `['bullet', 'numbered', 'key_value', 'accordion', 'cards']` |
| `root_view` | `string` | `'content-inertia-vue::app'` |
| `page_prefix` | `string` | `'Content/'` |
<!-- /generated:config-keys -->
