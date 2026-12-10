import { defineConfig } from 'astro/config';

export default defineConfig({
  // The address the site is published at. The canonical link, the share tags, robots.txt and the sitemap
  // are built from it: change it here when the site moves.
  site: 'https://strataai.pages.dev',
  devToolbar: { enabled: false },
  // The stylesheets stay separate files (Astro's default). Writing them into the page was tried on 2026-12-10
  // (build.inlineStylesheets: 'always'): on a phone the first paint came 0.2 s sooner, but the layout of the
  // whole page then ran after that paint instead of before it, and Lighthouse counts that as time the page
  // does not answer (blocking time at 16x went from 26 to 862 ms).
});
