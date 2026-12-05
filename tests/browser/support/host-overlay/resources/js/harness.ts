import { createInertiaApp } from '@inertiajs/vue3';
import { resolveContentPage } from '@studeo/content-inertia-vue';
import { createApp, h } from 'vue';

createInertiaApp({
    resolve: (name) => resolveContentPage(name),
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(App, props) })
            .use(plugin)
            .mount(el);
    },
});
