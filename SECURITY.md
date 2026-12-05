# Security

Please report suspected security vulnerabilities privately to the package maintainer before public disclosure.

## Security boundaries

- **Host-owned Vue (Option `P1`)**: `studeo/content-inertia-vue` never ships or bundles `vue`, `@inertiajs/vue3`, or `@studeo/vue-ui` inside `dist/`.
- **Host-owned authentication & authorization**: `studeo/content-inertia-vue` delegates caller identity to `Studeo\Content\Contracts\ContentActorResolver` and action/data permissions to `Studeo\Content\Contracts\ContentAuthorizer`.
- **Draft-scoped editor endpoints**: Structural, block, and list-item routes under `_content-editor` verify via `Studeo\ContentInertiaVue\Support\DraftTargetGuard` that mutated targets belong to an active `draft` document before executing core Actions.
- **Fail-closed dual mode**: Public mode emits clean semantic markup with zero editor props or chrome; edit mode activates only with explicit host opt-in, a non-null scalar actor ID, and authorization checks.
- **CSP compatibility**: Gallery and root views attach `Vite::cspNonce()` to inline `<style>` tags without unsafe-inline script expressions.
- **Non-destructive installer & environment gating**: `content-inertia-vue:install` refuses `production` and never overwrites host files; `/content-inertia-vue-gallery` is registered strictly in `local` and `testing` environments and emits `noindex, nofollow`.
