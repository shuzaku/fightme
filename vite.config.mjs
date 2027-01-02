import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// index.html reads this; builds without an .env file still need it set.
process.env.VUE_APP_SITE_URL = process.env.VUE_APP_SITE_URL || 'https://fighters-edge.com';

const FOLDERS = { css: 'css', js: 'js' };

export default defineConfig({
    plugins: [vue()],
    envPrefix: 'VUE_APP_',
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
        // Components are imported without their .vue extension.
        extensions: ['.mjs', '.js', '.ts', '.vue', '.json'],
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
