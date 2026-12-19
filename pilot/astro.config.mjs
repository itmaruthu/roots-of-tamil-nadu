// Pilot: one page (packages) built with Astro + React, dropped into the main site's dist/.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
  outDir: './out',
  build: { format: 'file', inlineStylesheets: 'never' },
  // The site's CSP allows only same-origin scripts and styles, so nothing may be inlined.
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false }
});
