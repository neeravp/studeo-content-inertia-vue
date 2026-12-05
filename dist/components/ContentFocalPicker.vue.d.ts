type __VLS_Props = {
    focalX: number | null;
    focalY: number | null;
    imageUrl?: string | null;
    disabled?: boolean;
    allowX?: boolean;
    allowY?: boolean;
};
declare const __VLS_export: import("vue").DefineComponent<__VLS_Props, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {
    "update:focalX": (value: number) => any;
    "update:focalY": (value: number) => any;
}, string, import("vue").PublicProps, Readonly<__VLS_Props> & Readonly<{
    "onUpdate:focalX"?: ((value: number) => any) | undefined;
    "onUpdate:focalY"?: ((value: number) => any) | undefined;
}>, {
    disabled: boolean;
    imageUrl: string | null;
    allowX: boolean;
    allowY: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
declare const _default: typeof __VLS_export;
export default _default;
