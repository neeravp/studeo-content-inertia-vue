import type { DefineComponent } from 'vue';

import EditorShowcase from './Pages/Content/EditorShowcase.vue';
import Gallery from './Pages/Content/Gallery.vue';
import Showcase from './Pages/Content/Showcase.vue';

export type ContentPageComponent = DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;

export const contentPages: Record<string, ContentPageComponent> = {
    EditorShowcase: EditorShowcase as unknown as ContentPageComponent,
    Gallery: Gallery as unknown as ContentPageComponent,
    Showcase: Showcase as unknown as ContentPageComponent,
};

export function resolveContentPage(name: string, prefix = 'Content/'): ContentPageComponent {
    const normalizedPrefix = prefix.endsWith('/') ? prefix : `${prefix}/`;
    const key = name.startsWith(normalizedPrefix) ? name.slice(normalizedPrefix.length) : name;
    const page = contentPages[key];

    if (page === undefined) {
        throw new Error(`Unknown Content page [${name}].`);
    }

    return page;
}

export {
    ContentApiError,
    DEFAULT_CONTENT_ENDPOINTS,
    createContentClient,
} from './client/createContentClient';

export { default as ContentArticle } from './components/ContentArticle.vue';
export { default as ContentBlock } from './components/ContentBlock.vue';
export { default as ContentCta } from './components/ContentCta.vue';
export { default as ContentDocument } from './components/ContentDocument.vue';
export { default as ContentDraftBar } from './components/ContentDraftBar.vue';
export { default as ContentEmbed } from './components/ContentEmbed.vue';
export { default as ContentFocalPicker } from './components/ContentFocalPicker.vue';
export { default as ContentImage } from './components/ContentImage.vue';
export { default as ContentInlineText } from './components/ContentInlineText.vue';
export { default as ContentInspectorDrawer } from './components/ContentInspectorDrawer.vue';
export { default as ContentLightboxDialog } from './components/ContentLightboxDialog.vue';
export { default as ContentList } from './components/ContentList.vue';
export { default as ContentListItems } from './components/ContentListItems.vue';
export { default as ContentSanitizedHtml } from './components/ContentSanitizedHtml';
export { default as ContentSection } from './components/ContentSection.vue';
export { default as ContentSlot } from './components/ContentSlot.vue';
export { default as ContentStructuralInspectorDrawer } from './components/ContentStructuralInspectorDrawer.vue';
export { default as ContentText } from './components/ContentText.vue';

export {
    CONTENT_ARTICLE_KEY,
    CONTENT_CONTEXT_KEY,
    CONTENT_RENDERERS_KEY,
    CONTENT_SECTION_KEY,
    EMPTY_EDITABLE_FIELDS_MAP,
    EMPTY_MEDIA_REQUIREMENTS_MAP,
    allowedBlockTypesForSection,
    allowedOptionsForField,
    canCreateListItem,
    canEditBlockInSection,
    canManageArticle,
    canManageSection,
    defaultPayloadForBlockType,
    filterPayloadByAllowedFields,
    findArticle,
    findArticleById,
    findBlock,
    findBlockById,
    findBlocksInSlot,
    findSection,
    findSectionById,
    focalObjectPosition,
    hasArticleEditableFields,
    hasSectionEditableFields,
    isActiveDraftEditing,
    isFieldEditable,
    normalizeEditableFieldsMap,
    normalizeListVariant,
    normalizeMediaRequirementsMap,
    resolveArticleEditableFields,
    resolveBlockEditableFields,
    resolveListItemEditableFields,
    resolveMediaRequirement,
    resolveSectionCapabilities,
    resolveSectionEditableFields,
    resolveSectionPolicy,
    safeContentUrl,
    useContentArticle,
    useContentDocument,
    useContentRenderers,
    useContentSection,
} from './composables/contentContext';

export { flattenListItems, type FlatListItemNode } from './composables/listItemTree';

export type * from './types';
