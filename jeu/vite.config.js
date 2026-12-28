import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Un seul fichier à la sortie : dist/index.html s'ouvre d'un double-clic, sans serveur ni connexion.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { chunkSizeWarningLimit: 3000, assetsInlineLimit: 1e8 } });
