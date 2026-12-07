import type { Component, ComputedRef } from 'vue';
export interface ContentComponentRow {
    key: string;
    tag: string;
    group: string;
    mode: string;
    status: string;
}
export interface ContentShowcaseSummary {
    slug: string;
    title: string;
    blueprintKey: string | null;
    summary: string;
}
export interface ContentResolvedMediaPayload {
    media_ref: string;
    preset: string | null;
    url: string;
    srcset: string | null;
    width: number | null;
    height: number | null;
    mime_type: string | null;
}
export interface ContentStoredMediaPayload {
    media_ref: string;
    preset: string | null;
    url: string;
    srcset: string | null;
    width: number | null;
    height: number | null;
    mime_type: string | null;
}
export interface ContentTextBlockPayload {
    title: string | null;
    content: string;
    format: 'plain' | 'markdown' | 'html';
    rendered_html: string;
}
export interface ContentListItemPayload {
    id: number;
    parent_id: number | null;
    position: number;
    label: string | null;
    body: string | null;
    url: string | null;
    icon: string | null;
    children: ContentListItemPayload[];
}
export interface ContentListBlockPayload {
    title: string | null;
    intro: string | null;
    outro: string | null;
    variant: string;
    items: ContentListItemPayload[];
}
export interface ContentImageBlockPayload {
    media_ref: string | null;
    media_preset: string | null;
    title: string | null;
    alt_text: string;
    caption: string | null;
    link_url: string | null;
    focal_x: number | null;
    focal_y: number | null;
    frame: string | null;
    lightbox: boolean;
    media: ContentResolvedMediaPayload | null;
}
export interface ContentCtaBlockPayload {
    label: string;
    url: string;
    target: '_self' | '_blank' | null;
    variant: string | null;
    icon: string | null;
}
export interface ContentEmbedBlockPayload {
    provider: string;
    reference: string | null;
    params: Record<string, unknown>;
    resolved: Record<string, unknown>;
}
export type ContentKnownBlockPayload = ContentTextBlockPayload | ContentListBlockPayload | ContentImageBlockPayload | ContentCtaBlockPayload | ContentEmbedBlockPayload | Record<string, unknown>;
export interface ContentBlockPayload {
    id: number;
    type: string;
    slot: string;
    key: string | null;
    position: number;
    is_visible: boolean;
    payload: ContentKnownBlockPayload | null;
}
export interface ContentArticlePayload {
    id: number;
    key: string | null;
    position: number;
    layout: string;
    variant: string | null;
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    icon: string | null;
    is_visible: boolean;
    blocks: ContentBlockPayload[];
}
export interface ContentSectionPayload {
    id: number;
    key: string | null;
    position: number;
    eyebrow: string | null;
    heading: string | null;
    subheading: string | null;
    icon: string | null;
    variant: string | null;
    is_visible: boolean;
    articles: ContentArticlePayload[];
}
export interface ContentCapabilitiesPayload {
    can_edit_content: boolean;
    can_add_sections: boolean;
    can_reorder_sections: boolean;
    can_delete_sections: boolean;
    can_change_section_variant: boolean;
    can_add_articles: boolean;
    can_reorder_articles: boolean;
    can_delete_articles: boolean;
    can_change_article_layout: boolean;
    can_add_blocks: boolean;
    can_reorder_blocks: boolean;
    can_delete_blocks: boolean;
    can_toggle_visibility: boolean;
    allowed_block_types: string[] | null;
    allowed_layouts: string[] | null;
    allowed_variants: string[] | null;
    min_articles: number | null;
    max_articles: number | null;
}
export interface ContentSectionPolicy {
    is_repeatable: boolean;
    min_articles: number;
    max_articles: number | null;
    capabilities: ContentCapabilitiesPayload;
}
export interface ContentDocumentPayload {
    id: number;
    documentable_type: string;
    documentable_id: string;
    state: 'draft' | 'published';
    blueprint_key: string | null;
    version: number;
    published_at: string | null;
    capabilities: ContentCapabilitiesPayload;
    sections: ContentSectionPayload[];
}
export interface ContentEditorEndpoints {
    draft_start: string;
    draft_promote: string;
    draft_discard: string;
    sections_store: string;
    sections_update: string;
    sections_reorder: string;
    sections_destroy: string;
    articles_store: string;
    articles_stamp: string;
    articles_update: string;
    articles_reorder: string;
    articles_destroy: string;
    blocks_store: string;
    blocks_update: string;
    blocks_reorder: string;
    blocks_destroy: string;
    list_items_store: string;
    list_items_update: string;
    list_items_reorder: string;
    list_items_destroy: string;
    media_store: string;
}
export interface ContentEditorPresets {
    section_variants?: string[];
    article_layouts?: string[];
    article_variants?: string[];
    image_frames?: string[];
    cta_variants?: string[];
    list_variants?: string[];
}
export interface ContentEditableFieldsMap {
    sections: Record<string, string[] | null>;
    articles: Record<string, string[] | null>;
    blocks: Record<string, string[] | null>;
    list_items: Record<string, string[] | null>;
}
export interface ContentMediaRequirement {
    max_bytes: number;
    accept: string;
}
export interface ContentMediaRequirementsMap {
    default: ContentMediaRequirement | null;
    presets: Record<string, ContentMediaRequirement>;
}
export interface ContentEditorRefreshPayload {
    document: ContentDocumentPayload | null;
    section_policies: Record<string, ContentSectionPolicy>;
    editable_fields?: ContentEditableFieldsMap;
    media_requirements?: ContentMediaRequirementsMap;
    abilities: Record<string, boolean>;
    has_draft: boolean;
    has_published: boolean;
}
export interface ContentEditorPropsPayload extends ContentEditorRefreshPayload {
    editable: boolean;
    documentable_type?: string;
    documentable_id?: string;
    blueprint_key?: string | null;
    endpoints?: Partial<ContentEditorEndpoints>;
    presets?: ContentEditorPresets;
    block_types?: string[];
    embeds_enabled?: boolean;
    hide_empty_article_controls?: boolean;
    hide_empty_section_controls?: boolean;
    upload_max_kb?: number;
    list_max_depth?: number;
}
export interface ContentClient {
    startDraft: (body: {
        documentable_type: string;
        documentable_id: string;
        blueprint_key?: string | null;
    }) => Promise<ContentEditorRefreshPayload>;
    promoteDraft: (body: {
        documentable_type: string;
        documentable_id: string;
        published_at?: string | null;
    }) => Promise<ContentEditorRefreshPayload>;
    discardDraft: (body: {
        documentable_type: string;
        documentable_id: string;
    }) => Promise<ContentEditorRefreshPayload>;
    createSection: (documentId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    updateSection: (sectionId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    reorderSections: (documentId: number, body: {
        section_ids: number[];
    }) => Promise<ContentEditorRefreshPayload>;
    deleteSection: (sectionId: number) => Promise<ContentEditorRefreshPayload>;
    createArticle: (sectionId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    stampArticle: (sectionId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    updateArticle: (articleId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    reorderArticles: (sectionId: number, body: {
        article_ids: number[];
    }) => Promise<ContentEditorRefreshPayload>;
    deleteArticle: (articleId: number) => Promise<ContentEditorRefreshPayload>;
    createBlock: (articleId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    updateBlock: (blockId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    reorderBlocks: (articleId: number, body: {
        slot: string;
        block_ids: number[];
    }) => Promise<ContentEditorRefreshPayload>;
    deleteBlock: (blockId: number) => Promise<ContentEditorRefreshPayload>;
    createListItem: (blockId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    updateListItem: (listItemId: number, body: Record<string, unknown>) => Promise<ContentEditorRefreshPayload>;
    reorderListItems: (blockId: number, body: {
        parent_id: number | null;
        item_ids: number[];
    }) => Promise<ContentEditorRefreshPayload>;
    deleteListItem: (listItemId: number) => Promise<ContentEditorRefreshPayload>;
    uploadMedia: (file: File, options?: {
        preset?: string | null;
        documentable_type?: string | null;
        documentable_id?: string | null;
    }) => Promise<{
        media: ContentStoredMediaPayload;
    }>;
}
export interface ContentRenderersRegistry {
    embeds?: Record<string, Component>;
    blocks?: Record<string, Component>;
    blockEditors?: Record<string, Component>;
}
export interface ContentDocumentContextValue {
    document: ComputedRef<ContentDocumentPayload | null>;
    editable: ComputedRef<boolean>;
    preview: ComputedRef<boolean>;
    embedsEnabled: ComputedRef<boolean>;
    hideEmptyArticleControls: ComputedRef<boolean>;
    hideEmptySectionControls: ComputedRef<boolean>;
    blockTypes: ComputedRef<string[]>;
    sectionPolicies: ComputedRef<Record<string, ContentSectionPolicy>>;
    editableFields: ComputedRef<ContentEditableFieldsMap>;
    mediaRequirements: ComputedRef<ContentMediaRequirementsMap>;
    abilities: ComputedRef<Record<string, boolean>>;
    hasDraft: ComputedRef<boolean>;
    hasPublished: ComputedRef<boolean>;
    presets: ComputedRef<ContentEditorPresets>;
    uploadMaxKb: ComputedRef<number>;
    listMaxDepth: ComputedRef<number>;
    client: ContentClient | null;
    activeInspectorBlockId: ComputedRef<number | null>;
    activeSectionInspectorId: ComputedRef<number | null>;
    activeArticleInspectorId: ComputedRef<number | null>;
    openInspector: (blockId: number) => void;
    closeInspector: () => void;
    openSectionInspector: (sectionId: number) => void;
    openArticleInspector: (articleId: number) => void;
    closeStructuralInspector: () => void;
    togglePreview: () => void;
    applyRefresh: (payload: ContentEditorRefreshPayload) => void;
}
