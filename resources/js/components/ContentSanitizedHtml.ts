import { defineComponent, h } from 'vue';

/**
 * Renders pre-sanitized HTML generated server-side by studeo/content.
 */
export default defineComponent({
    name: 'ContentSanitizedHtml',
    props: {
        html: {
            type: String,
            required: true,
        },
    },
    setup(props) {
        return () => h('div', { 'data-content-text-body': '', innerHTML: props.html });
    },
});
