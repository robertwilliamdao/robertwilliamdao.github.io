// Case studies, one entry per item of the menu on the left (Figma section-case-studies 530:79852).
// Case 01 (Velora) is the Figma content. Cases 02-04 are PLACEHOLDERS (see the comment above
// them). An entry without `content` would stay in the menu but greyed out, and the 20 second
// auto-play would skip it. To change a case, edit its `content` object and its chart data in
// case-charts.ts under the same id. Nothing else changes.
import { caseCharts, type CaseCharts } from './case-charts';

export type CaseContent = {
  /** name in the label on the card rail: "Case 01 / Velora" */
  label: string;
  /** short story under the menu */
  summary: string;
  /** photo under the summary */
  photo: string;
  headline: string;
  /** [label, value, text] */
  kpis: [string, string, string][];
  /** [question, team, answered from, before, now] */
  questions: [string, string, string, string, string][];
  charts: CaseCharts;
};

export type CaseEntry = {
  /** matches the key in case-charts.ts */
  id: string;
  /** menu label */
  name: string;
  content?: CaseContent;
};

/** how long each case stays up before the next one opens, in milliseconds */
export const CASE_DURATION = 20000;

export const cases: CaseEntry[] = [
  {
    id: 'velora',
    name: 'velora',
    content: {
      label: 'Velora',
      summary:
        'Velora runs ground handling at 14 airports. Its data was split across SAP, SharePoint and its operations systems, and Copilot had no single source to answer from. strata connected them into one layer that Copilot now uses for every answer.',
      photo: '/images/case-photo.webp',
      headline: "Velora's teams get answers in seconds instead of hours.",
      kpis: [
        ['Time to answer', '−99%', 'Questions that took hours of exports now take seconds'],
        ['People asking daily', '1,200+', 'Operations, commercial and finance staff'],
        ['Reports retired', '140', 'Duplicate exports no longer needed'],
        ['Access checks', '100%', "strata checks every answer against the asker's access rules"],
      ],
      questions: [
        ['Turnaround delays at gate B today?', 'Ops control', 'Ops systems + SAP', '2 hrs', '8 sec'],
        ['Which handling contracts renew in Q3?', 'Commercial', 'SharePoint', '1 day', '5 sec'],
        ['Staff hours vs flights handled', 'Finance', 'SAP', '3 hrs', '12 sec'],
        ['Ground equipment out of service', 'Station mgmt', 'Ops systems', '45 min', '6 sec'],
        ['Payroll by station', 'Ground crew', 'SAP', '—', 'Restricted'],
      ],
      charts: caseCharts.velora,
    },
  },
  // ---- PLACEHOLDER content, cases 02-04 ----
  // Written for the concept so the menu, the auto-play and the chart change can be seen. There is
  // no Figma content for these cases. Replace the copy and the numbers (and the chart data in
  // case-charts.ts) when the real case is written. The photo is the Velora photo until then.
  {
    id: 'meridian-air',
    name: 'meridian air',
    content: {
      label: 'Meridian Air',
      summary:
        'Meridian Air flies 86 aircraft to 41 cities. Maintenance sat in AMOS, crew rosters in a planning tool, and every fleet question went through a planner. strata connected both to the booking system, and planners now ask in plain words.',
      photo: '/images/case-photo.webp',
      headline: "Meridian Air's planners get answers in seconds instead of days.",
      kpis: [
        ['Time to answer', '−99%', 'Fleet questions that took a day of exports now take seconds'],
        ['People asking daily', '640+', 'Planners, engineers and crew schedulers'],
        ['Reports retired', '85', 'Duplicate exports no longer needed'],
        ['Access checks', '100%', "strata checks every answer against the asker's access rules"],
      ],
      questions: [
        ['Which aircraft are due a C-check soon?', 'Maintenance', 'AMOS', '1 day', '7 sec'],
        ["Crew hours left on tonight's rotations", 'Crew planning', 'Crew roster', '3 hrs', '9 sec'],
        ['Seats sold vs aircraft assigned', 'Network', 'Navitaire', '2 hrs', '12 sec'],
        ['Spare parts on hand at each base', 'Stores', 'AMOS + Parts', '45 min', '6 sec'],
        ['Payroll by base', 'Crew planning', 'SAP HR', 'n/a', 'Restricted'],
      ],
      charts: caseCharts['meridian-air'],
    },
  },
  {
    id: 'sahra-air',
    name: 'sahra air',
    content: {
      label: 'Sahra Air',
      summary:
        'Sahra Air sells 9 million seats a year through Amadeus, with fares set in a revenue tool and loyalty data in a third system. strata joined the three, and the revenue team now checks a fare against demand and loyalty status in one question.',
      photo: '/images/case-photo.webp',
      headline: "Sahra Air's teams get answers in minutes instead of hours.",
      kpis: [
        ['Time to answer', '−97%', 'Fare checks that took an hour now take under two minutes'],
        ['People asking daily', '380+', 'Revenue, loyalty and hub staff'],
        ['Reports retired', '62', 'Weekly fare and loyalty exports no longer needed'],
        ['Access checks', '100%', "strata checks every answer against the asker's access rules"],
      ],
      questions: [
        ['Fare vs forecast demand by route', 'Revenue', 'Revenue mgmt + Amadeus', '1 hr', '90 sec'],
        ['Loyalty members flying this week', 'Loyalty', 'Loyalty', '30 min', '45 sec'],
        ['Crew cost per flight hour by fleet', 'Finance', 'Crew + Fleet', '2 hrs', '3 min'],
        ['Catering orders vs seats booked', 'Hub ops', 'Catering + Amadeus', '20 min', '30 sec'],
        ['Cabin crew pay by base', 'Crew planning', 'SAP HR', 'n/a', 'Restricted'],
      ],
      charts: caseCharts['sahra-air'],
    },
  },
  {
    id: 'kestrel-air',
    name: 'kestrel air',
    content: {
      label: 'Kestrel Air',
      summary:
        'Kestrel Air flies freight to 28 airports. Bookings lived in a cargo system, loading plans in the warehouse, and customs status in a broker portal. strata connected them, and the freight desk now sees a shipment from booking to ramp in one answer.',
      photo: '/images/case-photo.webp',
      headline: "Kestrel Air's freight desk gets shipment answers in minutes.",
      kpis: [
        ['Time to answer', '−96%', 'Shipment questions that took hours now take minutes'],
        ['People asking daily', '210+', 'Freight desk, warehouse and ramp staff'],
        ['Reports retired', '48', 'Manual shipment trackers no longer needed'],
        ['Access checks', '100%', "strata checks every answer against the asker's access rules"],
      ],
      questions: [
        ['Where is this shipment right now?', 'Freight desk', 'Tracking + Cargo mgmt', '2 hrs', '5 min'],
        ["Customs holds on tomorrow's uplift", 'Customs desk', 'Customs', '4 hrs', '10 min'],
        ['ULDs free at each hub', 'Warehouse', 'ULD + Warehouse', '45 min', '2 min'],
        ['Ramp slots open before the next bank', 'Ramp ops', 'Slots + Ramp ops', '1 hr', '3 min'],
        ['Overtime pay by shift', 'Ground crew', 'SAP HR', 'n/a', 'Restricted'],
      ],
      charts: caseCharts['kestrel-air'],
    },
  },
];
