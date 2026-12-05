import type { ContentClient, ContentDocumentPayload, ContentEditableFieldsMap, ContentEditorEndpoints, ContentEditorPresets, ContentSectionPolicy } from '../types';
type __VLS_Props = {
    document: ContentDocumentPayload | null;
    editable?: boolean;
    preview?: boolean;
    embedsEnabled?: boolean;
    hideEmptyArticleControls?: boolean;
    hideEmptySectionControls?: boolean;
    blockTypes?: string[];
    sectionPolicies?: Record<string, ContentSectionPolicy>;
    editableFields?: Partial<ContentEditableFieldsMap>;
    abilities?: Record<string, boolean>;
    hasDraft?: boolean;
    hasPublished?: boolean;
    endpoints?: Partial<ContentEditorEndpoints>;
    presets?: ContentEditorPresets;
    uploadMaxKb?: number;
    listMaxDepth?: number;
    client?: ContentClient | null;
};
declare const __VLS_template: () => {
    __VLS_Slots: {
        default?: (props: {}) => any;
    };
};
type __VLS_Slots = ReturnType<typeof __VLS_template>['__VLS_Slots'];
declare const __VLS_base: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {
    client: ContentClient | null;
    editableFields: Partial<ContentEditableFieldsMap>;
    editable: boolean;
    preview: boolean;
    embedsEnabled: boolean;
    hideEmptyArticleControls: boolean;
    hideEmptySectionControls: boolean;
    blockTypes: string[];
    sectionPolicies: Record<string, ContentSectionPolicy>;
    abilities: Record<string, boolean>;
    hasDraft: boolean;
    hasPublished: boolean;
    endpoints: Partial<ContentEditorEndpoints>;
    presets: ContentEditorPresets;
    uploadMaxKb: number;
    listMaxDepth: number;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const __VLS_export: __VLS_WithSlots<typeof __VLS_base, __VLS_Slots>;
declare const _default: typeof __VLS_export;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
