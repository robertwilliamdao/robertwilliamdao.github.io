// Case studies, one entry per item of the menu on the left. All four come from the Figma frames
// "Case studies - 4 companies" (761:68216, updated 2026-12-09): case-study / 01 to 04 (761:68217,
// 761:68625, 761:69033, 761:69441). Copy, numbers, tables and photos are the Figma ones.
// Only the chart data is not: Figma draws the same chart in all four frames (with the labels of the
// round chart changed), so the shapes in case-charts.ts are chosen per case, see the note there.
// An entry without `content` would stay in the menu but greyed out, and the 20 second auto-play
// would skip it. To change a case, edit its `content` object and its chart data in case-charts.ts
// under the same id. Nothing else changes.
import { caseCharts, type CaseCharts } from './case-charts';

export type CaseContent = {
  /** name in the label on the card rail: "Case 01 / Torvane" */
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
    id: 'torvane-aviation',
    name: 'torvane aviation',
    content: {
      label: 'Torvane',
      summary:
        'Torvane Aviation runs ground handling at 14 airports. Its data was split across SAP, SharePoint and its operations systems, and Copilot had no single source to answer from. strata connected them into one layer that Copilot now uses for every answer.',
      photo: '/images/cases/torvane-aviation.webp',
      headline: "Torvane's teams get answers in seconds instead of hours.",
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
      charts: caseCharts['torvane-aviation'],
    },
  },
  {
    id: 'brennick-freight',
    name: 'brennick freight',
    content: {
      label: 'Brennick',
      summary:
        "Brennick Freight moves air and road cargo through 9 hubs in Central Europe. Shipment status sat in its transport system, each hub's warehouse software and the customs broker's portal, so planners phoned three teams to answer one customer. strata connected them into one layer that planners and the customer service bot now ask.",
      photo: '/images/cases/brennick-freight.webp',
      headline: "Brennick's planners find any shipment without a phone call.",
      kpis: [
        ['Time to answer', '−94%', 'Shipment questions that took four calls now take one'],
        ['People asking daily', '380', 'Planners, customer service and hub managers'],
        ['Internal calls', '−62%', 'Fewer calls between hubs to find a shipment'],
        ['Access checks', '100%', 'Each customer sees only its own shipments'],
      ],
      questions: [
        ['Where is shipment BF-20417 now?', 'Customer service', 'TMS + hub scans', '25 min', '4 sec'],
        ['Pallets waiting at Brno over 24 hours', 'Hub mgmt', 'Warehouse system', '1 hr', '6 sec'],
        ['Customs holds this week by lane', 'Compliance', 'Broker portal', '4 hrs', '9 sec'],
        ['Cost per kg, Vienna to Milan, Q3', 'Finance', 'ERP + TMS', '2 days', '11 sec'],
        ['Driver hours by route', 'Fleet', 'Telematics', '—', 'Restricted'],
      ],
      charts: caseCharts['brennick-freight'],
    },
  },
  {
    id: 'tessaly-transit',
    name: 'tessaly transit',
    content: {
      label: 'Tessaly',
      summary:
        'Tessaly Transit runs 64 bus lines and 3 tram lines in a city of 900,000 people. Vehicle locations, ticket taps and depot logs lived in separate systems, so delay reports reached planners the next morning. strata joined them into one layer that the control room and planners ask during the shift.',
      photo: '/images/cases/tessaly-transit.webp',
      headline: "Tessaly's control room sees late buses before riders do.",
      kpis: [
        ['Time to answer', '−97%', 'Delay questions answered in the shift, not the next day'],
        ['People asking daily', '240', 'Control room, planners and depot staff'],
        ['Reports retired', '85', 'Daily spreadsheets no longer built by hand'],
        ['Access checks', '100%', 'Rider card data stays with the teams allowed to see it'],
      ],
      questions: [
        ['Which lines ran late this morning?', 'Control room', 'Vehicle locations', 'Next day', '5 sec'],
        ['Riders per trip on tram line 2', 'Planning', 'Ticket taps', '1 day', '7 sec'],
        ['Buses due for brake checks this week', 'Depot', 'Maintenance logs', '2 hrs', '6 sec'],
        ['Diesel cost per km by depot', 'Finance', 'ERP', '3 hrs', '10 sec'],
        ['Rider card history', 'Customer care', 'Card data', '—', 'Restricted'],
      ],
      charts: caseCharts['tessaly-transit'],
    },
  },
  {
    id: 'quillon-grid',
    name: 'quillon grid',
    content: {
      label: 'Quillon',
      summary:
        'Quillon Grid runs the power network for 1.2 million homes across two regions. Meter readings, grid sensors and maintenance logs lived in four systems, so asset risk reports took a week to build. strata connected them into one layer that engineers and outage teams ask before they send a crew.',
      photo: '/images/cases/quillon-grid.webp',
      headline: "Quillon's engineers spot failing transformers before outages.",
      kpis: [
        ['Time to answer', '−95%', 'Asset reports that took a week now take one question'],
        ['People asking daily', '520', 'Engineers, outage teams and planners'],
        ['Outage minutes', '−11%', 'Fewer minutes lost per home in the first year'],
        ['Access checks', '100%', 'Household meter data stays restricted'],
      ],
      questions: [
        ['Transformers above 90% load today', 'Grid control', 'Grid sensors', '4 hrs', '6 sec'],
        ['Feeders with repeat faults this year', 'Asset mgmt', 'Maintenance logs', '1 week', '9 sec'],
        ['Homes affected by outage 4471', 'Outage team', 'Meters + GIS', '30 min', '5 sec'],
        ['Repair cost per km of cable', 'Finance', 'ERP', '2 days', '12 sec'],
        ['Meter readings by household', 'Billing', 'Meter data', '—', 'Restricted'],
      ],
      charts: caseCharts['quillon-grid'],
    },
  },
];
