// The copy of the privacy page (Figma node 743:29404, 2026-12-09). The text is the Figma text, with one
// difference: the four brand names of section 04 are the new Success stories of the footer (user,
// 2026-12-09; Figma 743:29404 still has Velora, Meridian Air, Sahra Air and Kestrel Air).
// EMAIL is the address in the last line of section 06 (user, 2026-12-10, Figma 783:66723), shown as a
// link: {email} below is replaced by that link in Privacy.astro. The footer keeps its own address.
// `toc` is the name in the list at the left (desktop and tablet), `tab` the short name on the phone's
// tabs, `label` the small line over the text.
export const EMAIL = 'moewwstudio@gmail.com';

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
        p: 'This site collects nothing about you. strata is not a real company. moew studio designed it to show how we would name, brand and build one.',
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
      { p: 'We last updated this page on 9 December 2026. For questions about this page or the project, write to {email}.' },
    ],
  },
];
