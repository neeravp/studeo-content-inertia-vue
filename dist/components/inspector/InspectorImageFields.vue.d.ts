export interface ImageFormState {
    media_ref: string | null;
    media_preset: string;
    preview_url: string | null;
    alt_text: string;
    title: string;
    caption: string;
    link_url: string;
    focal_x: number | null;
    focal_y: number | null;
    frame: string;
    lightbox: boolean;
}
type __VLS_Props = {
    form: ImageFormState;
    frameOptions: string[];
    disabled?: boolean;
    editableFields?: string[] | null;
};
declare const __VLS_export: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:form": (value: ImageFormState) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:form"?: ((value: ImageFormState) => any) | undefined;
}>, {
    disabled: boolean;
    editableFields: string[] | null;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: typeof __VLS_export;
export default _default;
