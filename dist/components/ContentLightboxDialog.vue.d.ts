type __VLS_Props = {
    dialogId: string;
    src: string;
    alt: string;
    caption?: string | null;
    width?: number | null;
    height?: number | null;
};
declare function open(): void;
declare function close(): void;
declare const __VLS_export: import("vue").DefineComponent<__VLS_Props, {
    open: typeof open;
    close: typeof close;
}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: typeof __VLS_export;
export default _default;
