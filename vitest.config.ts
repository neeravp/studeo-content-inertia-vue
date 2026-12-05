import { resolve } from 'node:path';

import vue from '@vitejs/plugin-vue';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
    plugins: [vue()],
    resolve: {
        alias: {
            '@studeo/vue-ui': resolve(import.meta.dirname, 'vendor/studeo/vue-ui/dist/index.js'),
        },
    },
    test: {
        environment: 'happy-dom',
        include: ['tests/js/**/*.test.{ts,mjs}'],
        exclude: [...configDefaults.exclude, 'tests/browser/**'],
    },
});
