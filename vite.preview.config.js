// Used only to make a single self-contained HTML preview (fonts inlined). Not needed for hosting.
import { defineConfig } from 'vite';
export default defineConfig({ build: { outDir: 'dist-preview', assetsInlineLimit: 100000000, sourcemap: false, chunkSizeWarningLimit: 20000 } });
