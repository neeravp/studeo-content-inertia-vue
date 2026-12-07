import { isSafeUrl } from '@studeo/vue-ui';
import { inject } from 'vue';
import type { ComputedRef, InjectionKey } from 'vue';

import type {
    ContentArticlePayload,
    ContentBlockPayload,
    ContentCapabilitiesPayload,
    ContentDocumentContextValue,
    ContentDocumentPayload,
    ContentEditableFieldsMap,
    ContentMediaRequirement,
    ContentMediaRequirementsMap,
    ContentRenderersRegistry,
    ContentSectionPayload,
    ContentSectionPolicy,
} from '../types';

export const CONTENT_CONTEXT_KEY: InjectionKey<ContentDocumentContextValue> = Symbol('studeo.content.context');
export const CONTENT_SECTION_KEY: InjectionKey<ComputedRef<ContentSectionPayload | null>> = Symbol('studeo.content.section');
export const CONTENT_ARTICLE_KEY: InjectionKey<ComputedRef<ContentArticlePayload | null>> = Symbol('studeo.content.article');
export const CONTENT_RENDERERS_KEY: InjectionKey<ContentRenderersRegistry> = Symbol('studeo.content.renderers');

const LIST_VARIANTS = new Set(['bullet', 'numbered', 'key_value', 'accordion', 'cards']);

export function useContentDocument(): ContentDocumentContextValue | null {
    return inject(CONTENT_CONTEXT_KEY, null);
}

export function useContentSection(): ComputedRef<ContentSectionPayload | null> | null {
    return inject(CONTENT_SECTION_KEY, null);
}

export function useContentArticle(): ComputedRef<ContentArticlePayload | null> | null {
    return inject(CONTENT_ARTICLE_KEY, null);
}

export function useContentRenderers(): ContentRenderersRegistry {
    return inject(CONTENT_RENDERERS_KEY, {});
}

export function safeContentUrl(url: string | null | undefined): string | null {
    if (typeof url !== 'string') {
        return null;
    }

    const trimmed = url.trim();

    if (trimmed === '' || trimmed.startsWith('//') || ! isSafeUrl(trimmed)) {
        return null;
    }

    return trimmed;
}

export function focalObjectPosition(focalX: number | null | undefined, focalY: number | null | undefined): string | undefined {
    if (focalX === null || focalX === undefined) {
        if (focalY === null || focalY === undefined) {
            return undefined;
        }
    }

    const format = (value: number | null | undefined): string => {
        const numeric = typeof value === 'number' && Number.isFinite(value) ? value : 50;
        const clamped = Math.max(0, Math.min(100, numeric));

        return Number(clamped.toFixed(2)).toString();
    };

    return `${format(focalX)}% ${format(focalY)}%`;
}

export function normalizeListVariant(variant: string | null | undefined): string {
    if (typeof variant === 'string' && LIST_VARIANTS.has(variant)) {
        return variant;
    }

    return 'bullet';
}

export function findSection(
    document: ContentDocumentPayload | null,
    key: string | null | undefined,
): ContentSectionPayload | null {
    if (document === null || typeof key !== 'string' || key === '') {
        return null;
    }

    return document.sections.find((section) => section.key === key) ?? null;
}

export function findArticle(
    document: ContentDocumentPayload | null,
    section: ContentSectionPayload | null,
    path: string | null | undefined,
    articleKey: string | null | undefined,
): ContentArticlePayload | null {
    if (typeof path === 'string' && path !== '' && document !== null) {
        const [secKey, artKey] = path.split('.');
        const targetSection = findSection(document, secKey);

        if (targetSection === null || typeof artKey !== 'string' || artKey === '') {
            return null;
        }

        return targetSection.articles.find((article) => article.key === artKey) ?? null;
    }

    if (typeof articleKey === 'string' && articleKey !== '' && section !== null) {
        return section.articles.find((article) => article.key === articleKey) ?? null;
    }

    return null;
}

export function findBlock(
    document: ContentDocumentPayload | null,
    article: ContentArticlePayload | null,
    path: string | null | undefined,
    blockKey: string | null | undefined,
): ContentBlockPayload | null {
    if (typeof path === 'string' && path !== '' && document !== null) {
        const [secKey, artKey, blkKey] = path.split('.');
        const targetArticle = findArticle(document, null, `${secKey ?? ''}.${artKey ?? ''}`, null);

        if (targetArticle === null || typeof blkKey !== 'string' || blkKey === '') {
            return null;
        }

        return targetArticle.blocks.find((block) => block.key === blkKey) ?? null;
    }

    if (typeof blockKey === 'string' && blockKey !== '' && article !== null) {
        return article.blocks.find((block) => block.key === blockKey) ?? null;
    }

    return null;
}

export function findBlocksInSlot(
    article: ContentArticlePayload | null,
    slotName: string,
    includeHidden: boolean,
): ContentBlockPayload[] {
    if (article === null) {
        return [];
    }

    return article.blocks.filter((block) => block.slot === slotName && (includeHidden || block.is_visible));
}

export function findBlockById(
    document: ContentDocumentPayload | null,
    blockId: number | null,
): { block: ContentBlockPayload; sectionKey: string | null } | null {
    if (document === null || blockId === null) {
        return null;
    }

    for (const section of document.sections) {
        for (const article of section.articles) {
            const match = article.blocks.find((block) => block.id === blockId);

            if (match !== undefined) {
                return { block: match, sectionKey: section.key };
            }
        }
    }

    return null;
}

export const EMPTY_EDITABLE_FIELDS_MAP: ContentEditableFieldsMap = {
    sections: {},
    articles: {},
    blocks: {},
    list_items: {},
};

export const EMPTY_MEDIA_REQUIREMENTS_MAP: ContentMediaRequirementsMap = {
    default: null,
    presets: {},
};

function normalizeMediaRequirementEntry(value: unknown): ContentMediaRequirement | null {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    const record = value as Record<string, unknown>;
    const maxBytes = typeof record.max_bytes === 'number' && Number.isFinite(record.max_bytes) && record.max_bytes > 0
        ? record.max_bytes
        : 0;
    const accept = typeof record.accept === 'string' && record.accept.trim() !== ''
        ? record.accept.trim()
        : 'image/*';

    if (maxBytes <= 0) {
        return null;
    }

    return { max_bytes: maxBytes, accept };
}

export function normalizeMediaRequirementsMap(
    map?: Partial<ContentMediaRequirementsMap> | null,
): ContentMediaRequirementsMap {
    if (map === null || map === undefined || typeof map !== 'object' || Array.isArray(map)) {
        return { default: null, presets: {} };
    }

    const presets: Record<string, ContentMediaRequirement> = {};
    const rawPresets = map.presets;

    if (rawPresets !== null && rawPresets !== undefined && typeof rawPresets === 'object' && ! Array.isArray(rawPresets)) {
        for (const [key, entry] of Object.entries(rawPresets)) {
            const normalized = normalizeMediaRequirementEntry(entry);

            if (normalized !== null) {
                presets[key] = normalized;
            }
        }
    }

    return {
        default: normalizeMediaRequirementEntry(map.default),
        presets,
    };
}

export function resolveMediaRequirement(
    docContext: ContentDocumentContextValue | null,
    preset: string | null | undefined,
): { maxBytes: number; accept: string } {
    const fallbackMaxBytes = (docContext?.uploadMaxKb.value ?? 10240) * 1024;
    const trimmed = typeof preset === 'string' ? preset.trim() : '';
    const map = docContext?.mediaRequirements.value;
    const entry = trimmed !== '' ? (map?.presets[trimmed] ?? null) : (map?.default ?? null);

    if (entry !== null) {
        return {
            maxBytes: entry.max_bytes,
            accept: entry.accept,
        };
    }

    return {
        maxBytes: fallbackMaxBytes,
        accept: 'image/*',
    };
}

function normalizeFieldRecord(value: unknown): Record<string, string[] | null> {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return {};
    }

    return value as Record<string, string[] | null>;
}

export function normalizeEditableFieldsMap(
    map?: Partial<ContentEditableFieldsMap> | null,
): ContentEditableFieldsMap {
    if (map === null || map === undefined || Array.isArray(map)) {
        return {
            sections: {},
            articles: {},
            blocks: {},
            list_items: {},
        };
    }

    return {
        sections: normalizeFieldRecord(map.sections),
        articles: normalizeFieldRecord(map.articles),
        blocks: normalizeFieldRecord(map.blocks),
        list_items: normalizeFieldRecord(map.list_items),
    };
}

export function isActiveDraftEditing(docContext: ContentDocumentContextValue | null): boolean {
    if (docContext === null) {
        return false;
    }

    return docContext.editable.value
        && ! docContext.preview.value
        && docContext.document.value?.state === 'draft';
}

export function resolveSectionEditableFields(
    docContext: ContentDocumentContextValue | null,
    sectionId: number | null | undefined,
): string[] | null {
    if (docContext === null || sectionId === null || sectionId === undefined) {
        return null;
    }

    const map = docContext.editableFields.value.sections;
    const key = String(sectionId);

    return key in map ? (map[key] ?? null) : null;
}

export function resolveArticleEditableFields(
    docContext: ContentDocumentContextValue | null,
    articleId: number | null | undefined,
): string[] | null {
    if (docContext === null || articleId === null || articleId === undefined) {
        return null;
    }

    const map = docContext.editableFields.value.articles;
    const key = String(articleId);

    return key in map ? (map[key] ?? null) : null;
}

export function resolveBlockEditableFields(
    docContext: ContentDocumentContextValue | null,
    blockId: number | null | undefined,
): string[] | null {
    if (docContext === null || blockId === null || blockId === undefined) {
        return null;
    }

    const map = docContext.editableFields.value.blocks;
    const key = String(blockId);

    return key in map ? (map[key] ?? null) : null;
}

export function resolveListItemEditableFields(
    docContext: ContentDocumentContextValue | null,
    blockId: number | null | undefined,
): string[] | null {
    if (docContext === null || blockId === null || blockId === undefined) {
        return null;
    }

    const map = docContext.editableFields.value.list_items;
    const key = String(blockId);

    return key in map ? (map[key] ?? null) : null;
}

export function isFieldEditable(
    editableFields: string[] | null | undefined,
    field: string,
): boolean {
    return editableFields === null || editableFields === undefined || editableFields.includes(field);
}

export function filterPayloadByAllowedFields(
    payload: Record<string, unknown>,
    allowedFields: string[] | null | undefined,
): Record<string, unknown> {
    if (allowedFields === null || allowedFields === undefined) {
        return payload;
    }

    const filtered: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(payload)) {
        if (allowedFields.includes(key)) {
            filtered[key] = value;
        }
    }

    return filtered;
}

export function hasSectionEditableFields(
    editableFields: string[] | null | undefined,
    canChangeVariant: boolean,
): boolean {
    if (editableFields === null || editableFields === undefined) {
        return true;
    }

    if (['eyebrow', 'heading', 'subheading', 'icon'].some((field) => editableFields.includes(field))) {
        return true;
    }

    return canChangeVariant && editableFields.includes('variant');
}

export function hasArticleEditableFields(
    editableFields: string[] | null | undefined,
    canChangeLayout: boolean,
): boolean {
    if (editableFields === null || editableFields === undefined) {
        return true;
    }

    if (['eyebrow', 'heading', 'subheading', 'icon', 'variant'].some((field) => editableFields.includes(field))) {
        return true;
    }

    return canChangeLayout && editableFields.includes('layout');
}

export function canCreateListItem(
    fields: Record<string, string>,
    listItemEditableFields: string[] | null | undefined,
): boolean {
    if (listItemEditableFields === null || listItemEditableFields === undefined || listItemEditableFields.includes('label')) {
        return (fields.label ?? '').trim() !== '';
    }

    return listItemEditableFields.some((field) => (fields[field] ?? '').trim() !== '');
}

export function canEditBlockInSection(
    docContext: ContentDocumentContextValue | null,
    sectionKey: string | null | undefined,
): boolean {
    if (! isActiveDraftEditing(docContext) || docContext === null) {
        return false;
    }

    if (docContext.abilities.value['content.block.update'] !== true) {
        return false;
    }

    const doc = docContext.document.value;

    if (doc === null) {
        return false;
    }

    const capabilities = resolveSectionCapabilities(doc, resolveSectionPolicy(docContext.sectionPolicies.value, sectionKey));

    return capabilities.can_edit_content === true;
}

export function resolveSectionPolicy(
    sectionPolicies: Record<string, ContentSectionPolicy>,
    sectionKey: string | null | undefined,
): ContentSectionPolicy | undefined {
    if (typeof sectionKey !== 'string' || sectionKey === '') {
        return undefined;
    }

    return sectionPolicies[sectionKey];
}

export function resolveSectionCapabilities(
    doc: ContentDocumentPayload,
    policy: ContentSectionPolicy | undefined,
): ContentCapabilitiesPayload {
    return policy?.capabilities ?? doc.capabilities;
}

export function findSectionById(
    doc: ContentDocumentPayload | null,
    sectionId: number | null,
): ContentSectionPayload | null {
    if (doc === null || sectionId === null) {
        return null;
    }

    return doc.sections.find((section) => section.id === sectionId) ?? null;
}

export function findArticleById(
    doc: ContentDocumentPayload | null,
    articleId: number | null,
): { article: ContentArticlePayload; section: ContentSectionPayload } | null {
    if (doc === null || articleId === null) {
        return null;
    }

    for (const section of doc.sections) {
        const match = section.articles.find((article) => article.id === articleId);
        if (match !== undefined) {
            return { article: match, section };
        }
    }

    return null;
}

export function canManageSection(
    doc: ContentDocumentPayload,
    policy: ContentSectionPolicy | undefined,
    abilities: Record<string, boolean>,
    section: ContentSectionPayload,
    editableFields: string[] | null = null,
): {
    isRepeatable: boolean;
    minArticles: number;
    maxArticles: number | null;
    articleCount: number;
    atMaxArticles: boolean;
    hasEditableFields: boolean;
    canEdit: boolean;
    canToggleVisibility: boolean;
    canReorder: boolean;
    canDelete: boolean;
    canStampBase: boolean;
    canStamp: boolean;
    canAddArticle: boolean;
    isEmptyContainer: boolean;
} {
    const capabilities = resolveSectionCapabilities(doc, policy);
    const isRepeatable = policy?.is_repeatable === true;
    const minArticles = policy?.min_articles ?? 0;
    const maxArticles = policy?.max_articles ?? null;
    const articleCount = section.articles.length;
    const atMaxArticles = isRepeatable && maxArticles !== null && articleCount >= maxArticles;
    const hasEditableFields = hasSectionEditableFields(editableFields, capabilities.can_change_section_variant === true);
    const canReorder = abilities['content.section.reorder'] === true && doc.capabilities.can_reorder_sections === true;
    const canDelete = abilities['content.section.delete'] === true && doc.capabilities.can_delete_sections === true;
    const canAddSectionArticles = abilities['content.article.create'] === true && capabilities.can_add_articles === true;
    const canStampBase = isRepeatable && canAddSectionArticles;
    const canAddArticle = ! isRepeatable && canAddSectionArticles;
    const hasMetadata = Boolean(
        section.eyebrow?.trim() || section.heading?.trim() || section.subheading?.trim() || section.icon?.trim(),
    );
    const isEmptyContainer = section.is_visible
        && ! hasMetadata
        && ! (isRepeatable || canReorder || canDelete || canAddArticle || canStampBase);

    return {
        isRepeatable,
        minArticles,
        maxArticles,
        articleCount,
        atMaxArticles,
        hasEditableFields,
        canEdit: abilities['content.section.update'] === true && capabilities.can_edit_content === true && hasEditableFields,
        canToggleVisibility: abilities['content.section.update'] === true
            && capabilities.can_edit_content === true
            && capabilities.can_toggle_visibility !== false,
        canReorder,
        canDelete,
        canStampBase,
        canStamp: canStampBase && ! atMaxArticles,
        canAddArticle,
        isEmptyContainer,
    };
}

export function canManageArticle(
    doc: ContentDocumentPayload,
    policy: ContentSectionPolicy | undefined,
    abilities: Record<string, boolean>,
    section: ContentSectionPayload,
    article: ContentArticlePayload | null = null,
    editableFields: string[] | null = null,
): {
    minArticles: number;
    hasEditableFields: boolean;
    canEdit: boolean;
    canToggleVisibility: boolean;
    canToggleBlockVisibility: boolean;
    canReorder: boolean;
    canDeleteBase: boolean;
    canDelete: boolean;
    canAddBlock: boolean;
    canReorderBlock: boolean;
    canDeleteBlock: boolean;
    canUpdateBlock: boolean;
    isEmptyContainer: boolean;
} {
    const capabilities = resolveSectionCapabilities(doc, policy);
    const minArticles = policy?.min_articles ?? 0;
    const canReorder = abilities['content.article.reorder'] === true && capabilities.can_reorder_articles === true;
    const canDeleteBase = abilities['content.article.delete'] === true && capabilities.can_delete_articles === true;
    const hasEditableFields = hasArticleEditableFields(editableFields, capabilities.can_change_article_layout === true);
    const hasMetadata = article !== null && Boolean(
        article.eyebrow?.trim() || article.heading?.trim() || article.subheading?.trim() || article.icon?.trim(),
    );
    const isEmptyContainer = article !== null
        && article.is_visible
        && ! hasMetadata
        && ! (policy?.is_repeatable === true || canReorder || canDeleteBase);

    return {
        minArticles,
        hasEditableFields,
        canEdit: abilities['content.article.update'] === true && capabilities.can_edit_content === true && hasEditableFields,
        canToggleVisibility: abilities['content.article.update'] === true
            && capabilities.can_edit_content === true
            && capabilities.can_toggle_visibility !== false,
        canToggleBlockVisibility: abilities['content.block.update'] === true
            && capabilities.can_edit_content === true
            && capabilities.can_toggle_visibility !== false,
        canReorder,
        canDeleteBase,
        canDelete: canDeleteBase && section.articles.length > minArticles,
        canAddBlock: abilities['content.block.create'] === true && capabilities.can_add_blocks === true,
        canReorderBlock: abilities['content.block.reorder'] === true && capabilities.can_reorder_blocks === true,
        canDeleteBlock: abilities['content.block.delete'] === true && capabilities.can_delete_blocks === true,
        canUpdateBlock: abilities['content.block.update'] === true && capabilities.can_edit_content === true,
        isEmptyContainer,
    };
}

export function allowedBlockTypesForSection(
    availableTypes: string[],
    policy: ContentSectionPolicy | undefined,
    embedsEnabled: boolean,
): string[] {
    const allowed = policy?.capabilities.allowed_block_types ?? null;

    return availableTypes.filter((type) => {
        if (type === 'embed' && ! embedsEnabled) {
            return false;
        }

        return allowed === null || allowed.includes(type);
    });
}

export function allowedOptionsForField(
    presets: string[] | undefined,
    allowed: string[] | null | undefined,
): string[] {
    const base = presets ?? [];

    if (allowed === null || allowed === undefined) {
        return base;
    }

    if (base.length === 0) {
        return allowed;
    }

    return base.filter((option) => allowed.includes(option));
}

export function defaultPayloadForBlockType(type: string, embedProvider = ''): Record<string, unknown> {
    if (type === 'text') {
        return { title: null, content: 'New text block', format: 'plain' };
    }

    if (type === 'list') {
        return { title: null, intro: null, outro: null, variant: 'bullet' };
    }

    if (type === 'image') {
        return { alt_text: '', focal_x: 50, focal_y: 50, lightbox: false };
    }

    if (type === 'cta') {
        return { label: 'Learn more', url: '/', target: '_self' };
    }

    if (type === 'embed') {
        return { provider: embedProvider.trim(), reference: null, params: {} };
    }

    return {};
}
