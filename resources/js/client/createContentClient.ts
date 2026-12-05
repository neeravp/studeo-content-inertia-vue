import type {
    ContentClient,
    ContentEditorEndpoints,
    ContentEditorRefreshPayload,
    ContentStoredMediaPayload,
} from '../types';

export const DEFAULT_CONTENT_ENDPOINTS: ContentEditorEndpoints = {
    draft_start: '/_content-editor/draft/start',
    draft_promote: '/_content-editor/draft/promote',
    draft_discard: '/_content-editor/draft/discard',
    sections_store: '/_content-editor/documents/{document}/sections',
    sections_update: '/_content-editor/sections/{section}',
    sections_reorder: '/_content-editor/documents/{document}/sections/order',
    sections_destroy: '/_content-editor/sections/{section}',
    articles_store: '/_content-editor/sections/{section}/articles',
    articles_stamp: '/_content-editor/sections/{section}/articles/stamp',
    articles_update: '/_content-editor/articles/{article}',
    articles_reorder: '/_content-editor/sections/{section}/articles/order',
    articles_destroy: '/_content-editor/articles/{article}',
    blocks_store: '/_content-editor/articles/{article}/blocks',
    blocks_update: '/_content-editor/blocks/{block}',
    blocks_reorder: '/_content-editor/articles/{article}/blocks/order',
    blocks_destroy: '/_content-editor/blocks/{block}',
    list_items_store: '/_content-editor/blocks/{block}/list-items',
    list_items_update: '/_content-editor/list-items/{listItem}',
    list_items_reorder: '/_content-editor/blocks/{block}/list-items/order',
    list_items_destroy: '/_content-editor/list-items/{listItem}',
    media_store: '/_content-editor/media',
};

export class ContentApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly errors: Record<string, string[]>;

    constructor(status: number, code: string, message: string, errors: Record<string, string[]> = {}) {
        super(message);
        this.name = 'ContentApiError';
        this.status = status;
        this.code = code;
        this.errors = errors;
    }
}

export interface CreateContentClientOptions {
    endpoints?: Partial<ContentEditorEndpoints>;
    csrfToken?: string;
    fetchImpl?: typeof fetch;
}

function readMetaCsrfToken(): string {
    if (typeof document === 'undefined') {
        return '';
    }

    const meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]');

    return meta?.content ?? '';
}

function interpolateUrl(template: string, params: Record<string, number | string>): string {
    return Object.entries(params).reduce(
        (url, [key, value]) => url.replace(`{${key}}`, encodeURIComponent(String(value))),
        template,
    );
}

async function parseErrorResponse(response: Response): Promise<ContentApiError> {
    let payload: Record<string, unknown> = {};

    try {
        const parsed = await response.json();
        if (typeof parsed === 'object' && parsed !== null) {
            payload = parsed as Record<string, unknown>;
        }
    } catch {
        // Non-JSON response body.
    }

    const code = typeof payload.error === 'string' ? payload.error : `http_${response.status}`;
    const errors = (typeof payload.errors === 'object' && payload.errors !== null)
        ? (payload.errors as Record<string, string[]>)
        : {};
    const firstFieldError = Object.values(errors).flat()[0];
    const message = typeof payload.message === 'string'
        ? payload.message
        : (firstFieldError ?? `Request failed with status ${response.status}.`);

    return new ContentApiError(response.status, code, message, errors);
}

export function createContentClient(options: CreateContentClientOptions = {}): ContentClient {
    const endpoints: ContentEditorEndpoints = {
        ...DEFAULT_CONTENT_ENDPOINTS,
        ...(options.endpoints ?? {}),
    };
    const fetcher = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

    const resolveToken = (): string => options.csrfToken ?? readMetaCsrfToken();

    async function requestJson<T>(method: string, url: string, body?: Record<string, unknown>): Promise<T> {
        const token = resolveToken();
        const headers: Record<string, string> = {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        };

        if (token !== '') {
            headers['X-CSRF-TOKEN'] = token;
        }

        if (body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        const response = await fetcher(url, {
            method,
            credentials: 'same-origin',
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
        });

        if (! response.ok) {
            throw await parseErrorResponse(response);
        }

        return (await response.json()) as T;
    }

    async function uploadMedia(
        file: File,
        uploadOptions: { preset?: string | null; documentable_type?: string | null; documentable_id?: string | null } = {},
    ): Promise<{ media: ContentStoredMediaPayload }> {
        const token = resolveToken();
        const formData = new FormData();
        formData.append('file', file);

        if (uploadOptions.preset) {
            formData.append('preset', uploadOptions.preset);
        }

        if (uploadOptions.documentable_type) {
            formData.append('documentable_type', uploadOptions.documentable_type);
        }

        if (uploadOptions.documentable_id) {
            formData.append('documentable_id', uploadOptions.documentable_id);
        }

        const headers: Record<string, string> = {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
        };

        if (token !== '') {
            headers['X-CSRF-TOKEN'] = token;
        }

        const response = await fetcher(endpoints.media_store, {
            method: 'POST',
            credentials: 'same-origin',
            headers,
            body: formData,
        });

        if (! response.ok) {
            throw await parseErrorResponse(response);
        }

        return (await response.json()) as { media: ContentStoredMediaPayload };
    }

    return {
        startDraft: (body) => requestJson<ContentEditorRefreshPayload>('POST', endpoints.draft_start, body),
        promoteDraft: (body) => requestJson<ContentEditorRefreshPayload>('POST', endpoints.draft_promote, body),
        discardDraft: (body) => requestJson<ContentEditorRefreshPayload>('POST', endpoints.draft_discard, body),
        createSection: (documentId, body) => requestJson<ContentEditorRefreshPayload>('POST', interpolateUrl(endpoints.sections_store, { document: documentId }), body),
        updateSection: (sectionId, body) => requestJson<ContentEditorRefreshPayload>('PATCH', interpolateUrl(endpoints.sections_update, { section: sectionId }), body),
        reorderSections: (documentId, body) => requestJson<ContentEditorRefreshPayload>('PUT', interpolateUrl(endpoints.sections_reorder, { document: documentId }), body),
        deleteSection: (sectionId) => requestJson<ContentEditorRefreshPayload>('DELETE', interpolateUrl(endpoints.sections_destroy, { section: sectionId })),
        createArticle: (sectionId, body) => requestJson<ContentEditorRefreshPayload>('POST', interpolateUrl(endpoints.articles_store, { section: sectionId }), body),
        stampArticle: (sectionId, body) => requestJson<ContentEditorRefreshPayload>('POST', interpolateUrl(endpoints.articles_stamp, { section: sectionId }), body),
        updateArticle: (articleId, body) => requestJson<ContentEditorRefreshPayload>('PATCH', interpolateUrl(endpoints.articles_update, { article: articleId }), body),
        reorderArticles: (sectionId, body) => requestJson<ContentEditorRefreshPayload>('PUT', interpolateUrl(endpoints.articles_reorder, { section: sectionId }), body),
        deleteArticle: (articleId) => requestJson<ContentEditorRefreshPayload>('DELETE', interpolateUrl(endpoints.articles_destroy, { article: articleId })),
        createBlock: (articleId, body) => requestJson<ContentEditorRefreshPayload>('POST', interpolateUrl(endpoints.blocks_store, { article: articleId }), body),
        updateBlock: (blockId, body) => requestJson<ContentEditorRefreshPayload>('PATCH', interpolateUrl(endpoints.blocks_update, { block: blockId }), body),
        reorderBlocks: (articleId, body) => requestJson<ContentEditorRefreshPayload>('PUT', interpolateUrl(endpoints.blocks_reorder, { article: articleId }), body),
        deleteBlock: (blockId) => requestJson<ContentEditorRefreshPayload>('DELETE', interpolateUrl(endpoints.blocks_destroy, { block: blockId })),
        createListItem: (blockId, body) => requestJson<ContentEditorRefreshPayload>('POST', interpolateUrl(endpoints.list_items_store, { block: blockId }), body),
        updateListItem: (listItemId, body) => requestJson<ContentEditorRefreshPayload>('PATCH', interpolateUrl(endpoints.list_items_update, { listItem: listItemId }), body),
        reorderListItems: (blockId, body) => requestJson<ContentEditorRefreshPayload>('PUT', interpolateUrl(endpoints.list_items_reorder, { block: blockId }), body),
        deleteListItem: (listItemId) => requestJson<ContentEditorRefreshPayload>('DELETE', interpolateUrl(endpoints.list_items_destroy, { listItem: listItemId })),
        uploadMedia,
    };
}
