// The navigation links. Change them here.
export interface NavLink {
  label: string;
  href: string;
}

/** a header item that opens a list of pages, with their number beside its name ("industries 04") */
export interface NavGroup {
  label: string;
  items: NavLink[];
}

export type NavItem = NavLink | NavGroup;

/** the four industry pages (src/pages/industries/[slug].astro) */
export const industries: NavLink[] = [
  { label: 'Aviation', href: '/industries/aviation/' },
  { label: 'Logistics', href: '/industries/logistics/' },
  { label: 'Rail & transit', href: '/industries/rail-transit/' },
  { label: 'Energy', href: '/industries/energy/' },
];

// One list for every header and for the menu of the phone and the tablet: the hero header (Hero.astro), the sticky
// bar that comes back on scroll up (SiteNav.astro), the headers of the other pages (PageHeader.astro,
// Contact.astro) and MobileMenu.astro. Figma, desktop 1076:56278; phone 1077:62630; tablet 1077:63433.
// The first three go to a section of the home page (user, 2026-12-09): Solutions to "The solution" (the how it
// works scene), Products to "Four products, one layer", Success stories to the case studies. They start with
// "/" so the same link works from every page; src/scripts/anchor-scroll.ts does the scrolling.
export const header: NavItem[] = [
  { label: 'Solutions', href: '/#how-it-works' },
  { label: 'Products', href: '/#products' },
  { label: 'Success stories', href: '/#case-studies' },
  { label: 'Industries', items: industries },
];
