// Case studies, one entry per item of the menu on the left (Figma section-case-studies 530:79852).
// Only case 01 (Velora) has content. An entry without `content` stays in the menu but is greyed
// out and skipped by the 20 second auto-play. To add a case, give it a `content` object with the
// same shape and add its chart data to case-charts.ts under the same id. Nothing else changes.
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
      photo: '/images/case-photo.png',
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
  { id: 'meridian-air', name: 'meridian air' },
  { id: 'sahra-air', name: 'sahra air' },
  { id: 'kestrel-air', name: 'kestrel air' },
];
