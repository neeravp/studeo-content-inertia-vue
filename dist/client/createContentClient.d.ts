import type { ContentClient, ContentEditorEndpoints } from '../types';
export declare const DEFAULT_CONTENT_ENDPOINTS: ContentEditorEndpoints;
export declare class ContentApiError extends Error {
    readonly status: number;
    readonly code: string;
    readonly errors: Record<string, string[]>;
    constructor(status: number, code: string, message: string, errors?: Record<string, string[]>);
}
export interface CreateContentClientOptions {
    endpoints?: Partial<ContentEditorEndpoints>;
    csrfToken?: string;
    fetchImpl?: typeof fetch;
}
export declare function createContentClient(options?: CreateContentClientOptions): ContentClient;
