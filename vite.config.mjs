import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue2';

// index.html reads this; builds without an .env file still need it set.
process.env.VUE_APP_SITE_URL = process.env.VUE_APP_SITE_URL || 'https://fighters-edge.com';

// Vuetify 2's own styles use Sass features that Sass 3 will remove.
const SASS = { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'slash-div', 'if-function'] };

const FOLDERS = { css: 'css', js: 'js' };

export default defineConfig({
    plugins: [vue()],
    envPrefix: 'VUE_APP_',
    resolve: {
        alias: [
            { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
            // Libraries that require() Vue would otherwise get a second copy of it,
            // and their components could not find their parents (the gameplan canvas).
            { find: /^vue$/, replacement: 'vue/dist/vue.runtime.esm.js' },
        ],
        // Components are imported without their .vue extension.
        extensions: ['.mjs', '.js', '.ts', '.vue', '.json'],
    },
    css: {
        preprocessorOptions: { sass: SASS, scss: SASS },
    },
    server: { port: 8080 },
    build: {
        // The API server serves the site from its own dist folder.
        outDir: '../Node-Fighters-Edge/dist',
        emptyOutDir: true,
        sourcemap: true,
        chunkSizeWarningLimit: 2000,
        rollupOptions: {
            output: {
                entryFileNames: 'js/app.[hash].js',
                chunkFileNames: 'js/[name].[hash].js',
                assetFileNames: ({ names }) => `${FOLDERS[String(names[0]).split('.').pop()] || 'img'}/[name].[hash][extname]`,
                manualChunks: (id) => (id.includes('node_modules') ? 'chunk-vendors' : undefined),
            },
        },
    },
});
