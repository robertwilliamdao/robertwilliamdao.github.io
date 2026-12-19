// The copy of the privacy page (Figma node 743:29404, 2026-12-09). The text is the Figma text, with one
// difference: the four brand names of section 04 are the new Success stories of the footer (user,
// 2026-12-09; Figma 743:29404 still has Velora, Meridian Air, Sahra Air and Kestrel Air).
// A {name} in the text is replaced by its link from LINKS in Privacy.astro: the two addresses in the last
// line of section 06 (Figma 783:66723) and Way in section 01 (Figma 783:66701; both user, 2026-12-19).
// The footer keeps its own address.
// `toc` is the name in the list at the left (desktop and tablet), `tab` the short name on the phone's
// tabs, `label` the small line over the text.
export const LINKS: Record<string, { text: string; href: string }> = {
  email: { text: 'moewwstudio@gmail.com', href: 'mailto:moewwstudio@gmail.com' },
  email2: { text: 'daodinhvu2311@gmail.com', href: 'mailto:daodinhvu2311@gmail.com' },
  way: { text: 'Way', href: 'https://waydesigner.com/' },
};

export type PrivacyBlock = { p: string } | { list: string[] };

export interface PrivacySection {
  id: string;
  index: string;
  toc: string;
  tab: string;
  label: string;
  blocks: PrivacyBlock[];
}

export const privacy: PrivacySection[] = [
  {
    id: 'summary',
    index: '01',
    toc: 'summary',
    tab: 'Summary',
    label: '01. summary',
    blocks: [
      {
        p: 'This site collects nothing about you. strata is not a real company. MOEW studio and {way} designed it to show how we would name, brand and build one.',
      },
    ],
  },
  {
    id: 'your-data',
    index: '02',
    toc: 'your data',
    tab: 'Your data',
    label: '02. your data',
    blocks: [
      { p: 'The demo form does not send or store what you type. Nothing leaves your browser, and closing the tab clears it.' },
      { p: 'The site has no accounts and no newsletter.' },
    ],
  },
  {
    id: 'cookies',
    index: '03',
    toc: 'cookies and analytics',
    tab: 'Cookies',
    label: '03. cookies and analytics',
    blocks: [
      { p: 'This site sets no tracking cookies and runs no analytics. If that changes, we will list each tool here and what it records.' },
    ],
  },
  {
    id: 'concept',
    index: '04',
    toc: 'this is a concept',
    tab: 'Concept',
    label: '04. this is a concept',
    blocks: [
      { p: 'strata is a design project. Nothing on this site describes a real business or person:' },
      {
        list: [
          'strata and its four products are invented.',
          'Torvane Aviation, Quillon Grid, Brennick Freight and Tessaly Transit are not real.',
          'The team names and job titles are invented. The portraits are stock photos.',
          'Every number on the site is there to show the design. None of them reports a real result.',
        ],
      },
    ],
  },
  {
    id: 'brands',
    index: '05',
    toc: 'brands',
    tab: 'Brands',
    label: '05. brands',
    blocks: [
      {
        p: 'The site names SAP, SharePoint and Microsoft Copilot to describe systems a real company might run. These companies own their names and marks. They have no link to moew studio and have not reviewed or endorsed this work.',
      },
      {
        // user, 2026-12-19 (Figma 1109:1235)
        p: 'Headlines, labels and menus are set in Monark Regular by Identikal, published by T-26. Thank you to T-26 and Identikal for giving this project a free web licence.',
      },
    ],
  },
  {
    // not 'contact': the footer on the same page has that id
    id: 'privacy-contact',
    index: '06',
    toc: 'contact',
    tab: 'Contact',
    label: '06. contact',
    blocks: [
      { p: 'We last updated this page on 9 December 2026. For questions about this page or the project, write to {email} or {email2}.' },
    ],
  },
];
