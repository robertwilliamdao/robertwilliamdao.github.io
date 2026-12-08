// The navigation links. Change them here.
export interface NavLink {
  label: string;
  href: string;
}

// The two desktop bars, the hero header (Hero.astro) and the sticky bar that comes back on scroll up
// (SiteNav.astro): Figma 665:1022, 2026-12-08.
export const header: NavLink[] = [
  { label: 'Solutions', href: '#' },
  { label: 'Products', href: '#' },
  { label: 'Success stories', href: '#' },
];

// the phone menu (MobileMenu.astro, Figma 686:37990 closed, 686:37679 folded out): three titles, each
// with its own list
export const phoneMenu = [
  { label: 'Products', items: ['Foundation', 'Marketplace', 'Governance', 'AI Agents'] },
  { label: 'Solutions', items: ['Aviation', 'Cargo', 'Transport', 'Energy'] },
  { label: 'Success stories', items: ['Velora', 'Kestrel Air', 'Meridian Air', 'Sahra Air'] },
];
