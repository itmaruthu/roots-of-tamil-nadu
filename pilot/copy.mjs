// Copy the pilot page and its bundles into the main site's dist/, with relative asset paths
// so the page works under any base path (Netlify root or a GitHub Pages project folder).
import { readFile, writeFile, cp, rm } from 'node:fs/promises';
const out = new URL('./out/', import.meta.url), dist = new URL('../dist/', import.meta.url);
const html = (await readFile(new URL('packages-react.html', out), 'utf8')).replaceAll('"/_astro/', '"_astro/');
await rm(new URL('_astro', dist), { recursive: true, force: true });
await cp(new URL('_astro', out), new URL('_astro', dist), { recursive: true });
await writeFile(new URL('packages-react.html', dist), html);
console.log('Pilot page → dist/packages-react.html');
