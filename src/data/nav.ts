// The navigation links. Change them here.
export interface NavLink {
  label: string;
  href: string;
}

// The two desktop bars, the hero header (Hero.astro) and the sticky bar that comes back on scroll up
// (SiteNav.astro), and the header of the other pages (PageHeader.astro): Figma 665:1022, 2026-12-08.
// Each link goes to a section of the home page (user, 2026-12-09): Solutions to "The solution" (the how it
// works scene), Products to "Four products, one layer", Success stories to the case studies. They start with
// "/" so the same link works from every page; src/scripts/anchor-scroll.ts does the scrolling.
export const header: NavLink[] = [
  { label: 'Solutions', href: '/#how-it-works' },
  { label: 'Products', href: '/#products' },
  { label: 'Success stories', href: '/#case-studies' },
];

// the phone menu (MobileMenu.astro, Figma 686:37990 closed, 686:37679 folded out, as of 2026-12-09): a title
// with `items` folds its list out; a title with `href` is a link with the arrow, like "request a demo".
// Solutions is a link to its section (the same one as in the header) and has no list on the phone.
export interface PhoneMenuGroup {
  label: string;
  items?: string[];
  href?: string;
}
export const phoneMenu: PhoneMenuGroup[] = [
  { label: 'Products', items: ['Foundation', 'Marketplace', 'Governance', 'AI Agents'] },
  { label: 'Solutions', href: '/#how-it-works' },
  { label: 'Success stories', items: ['Torvane Aviation', 'Quillon Grid', 'Brennick Freight', 'Tessaly Transit'] },
];
