// What the <head> of every page says about the site (src/layouts/Base.astro). The address is `site` in
// astro.config.mjs.
export const site = {
  name: 'strata',
  /** the picture a shared link shows, 1200 x 630, a file in public/ (the user's export, 2026-12-10). Empty: no picture tag is written */
  shareImage: '/og.png',
  /** what the picture shows, for people who cannot see it */
  shareImageAlt: 'strata: Give your AI data it can trust',
  /** the tab icon, a file in public/ (the user's export, 2026-12-10). Empty: no icon tag is written. Beside it in public/:
      favicon-32.png (browsers that take no SVG icon), apple-touch-icon.png (iPhone home screen), and icon-192.png and
      icon-512.png, which site.webmanifest names (Android home screen) */
  icon: '/favicon.svg',
  /** the colour a phone browser gives its own bar: the orange token, the colour of the hero (user, 2026-12-10).
      A meta tag cannot read a CSS variable, so the value is written here; site.webmanifest repeats it */
  themeColor: '#E2572B',
};

/** the pages a search engine should list (sitemap.xml); the 404 page is left out */
export const pages = ['/', '/contact/', '/privacy/', '/industries/aviation/', '/industries/logistics/', '/industries/rail-transit/', '/industries/energy/'];
