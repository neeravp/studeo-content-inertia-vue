import { resolve } from 'node:path';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

const packageRoot = resolve(import.meta.dirname, '../..');

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            vue: resolve(packageRoot, 'node_modules/vue/dist/vue.esm-bundler.js'),
            '@inertiajs/vue3': resolve(packageRoot, 'node_modules/@inertiajs/vue3'),
            '@studeo/vue-ui': resolve(packageRoot, 'vendor/studeo/vue-ui/dist/index.js'),
            '@studeo/content-inertia-vue': resolve(packageRoot, 'dist/index.js'),
        },
    },
    build: {
        outDir: resolve(import.meta.dirname, 'public/assets'),
        emptyOutDir: true,
        rollupOptions: {
            input: resolve(import.meta.dirname, 'resources/js/harness.ts'),
            output: {
                entryFileNames: 'harness.js',
                assetFileNames: '[name][extname]',
            },
        },
    },
});
