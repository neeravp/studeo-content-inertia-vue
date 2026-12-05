import { resolve } from 'node:path';

import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [
        vue(),
        {
            name: 'content-inertia-vue-without-build-paths',
            renderChunk: (code: string) => code.replace(/^\/\/ (?:\.\.\/)*node_modules\/.*\n/gm, ''),
        },
    ],
    build: {
        lib: {
            entry: resolve(import.meta.dirname, 'resources/js/index.ts'),
            formats: ['es'],
            fileName: () => 'index.js',
        },
        outDir: 'dist',
        emptyOutDir: true,
        minify: false,
        rollupOptions: {
            external: ['vue', '@inertiajs/vue3', '@studeo/vue-ui'],
        },
    },
});
