// The content of the industry pages (/industries/<slug>). One template for all four industries
// (src/pages/industries/[slug].astro, the sections are in src/components/industry/): a new industry is a
// new entry here, with its photos in public/images/industry/<slug>/. All four are written, each with its own
// pictures.
// Desktop design: Figma 907:20. The words are the Figma words; a "\n" is a line break set in Figma.
import { networkInspect, logisticsNetworkInspect, railNetworkInspect, energyNetworkInspect, type InspectData } from './inspect';

export interface Logo {
  src: string;
  alt: string;
  /** size in design px */
  w: number;
  h: number;
}

export interface Party {
  name: string;
  description: string;
  /** the table: what data, and whether the party shares it */
  rows: [string, 'Shared' | 'Private'][];
  /** the picture block (src/scripts/inspect.ts) */
  photo: string;
  inspect: InspectData;
}

export interface Industry {
  slug: string;
  /** the name as the footer writes it */
  name: string;
  meta: { title: string; description: string };
  /** focus: where the photo is cut when its box is narrower than it, on tablet and phone (CSS object-position) */
  /** phone: a 1100 wide copy of the photo for phones (npm run photos), when the photo is wider than that */
  hero: { photo: string; phone?: string; focus?: string; headline: string; lede: string };
  intro: { label: string; statement: string };
  /** the texts beside the drawn scene (src/scripts/industry-story.ts); `still` is the picture phone and tablet show */
  story: { scene: 'aviation' | 'logistics' | 'rail-transit' | 'energy'; blocks: { label: string; title: string; body: string; still: string }[] };
  /** bar: the colour on top of each card, the industry's own as on the home page's cards */
  network: { bar: 'orange' | 'kraft' | 'steel' | 'sage'; label: string; headline: string; note: string; parties: Party[] };
  /** tabletHeadline: the same words, broken as the tablet frame breaks them */
  /** an item: `title` on its tab, `heading`, the words and the picture inside when it is open */
  decisions: { label: string; headline: string; tabletHeadline?: string; items: { title: string; heading: string; body: string; image: { src: string; w: number; h: number } }[] };
  integrations: { label: string; headline: string; rows: { title: string; body: string; logos: Logo[] }[] };
  security: { hover: 'orange' | 'kraft' | 'steel' | 'sage'; label: string; headline: string; cards: { title: string; body: string; graphic: string; graphicInk: string }[] };
  rollout: { label: string; headline: string; steps: { title: string; body: string; image: { src: string; w: number; h: number } }[] };
}

const icons = '/graphics/industry';

const aviationPhotos = '/images/industry/aviation';
const logisticsPhotos = '/images/industry/logistics';
const railPhotos = '/images/industry/rail-transit';
const energyPhotos = '/images/industry/energy';

export const industries: Industry[] = [
  {
    slug: 'aviation',
    name: 'Aviation',
    meta: {
      title: 'strata for aviation',
      description: 'strata connects the systems your airline, handler and airport already run. Every team asks one layer and gets the same answer.',
    },
    hero: {
      photo: `${aviationPhotos}/hero.jpg`,
      phone: `${aviationPhotos}/hero-1100.jpg`,
      // one picture for every size, as it is, with no black (Figma 1088:1996, 1091:3900, 1091:4212)
      headline: 'One record of\neach flight\nfor every team',
      lede: 'strata connects the systems your airline, handler and airport already run. Every team asks one layer and gets the same answer.',
    },
    intro: {
      label: 'strata for aviation',
      statement: 'A turnaround is one operation run by three organisations, and each keeps its own record of it. strata connects those records where they sit. Airline, airport and handler work from one version, and their AI agents answer from it too, with sources.',
    },
    story: {
      scene: 'aviation',
      blocks: [
        {
          label: 'Problem',
          title: 'Five systems, five arrival times',
          body: 'Every party records the same flight in its own system, and the systems disagree. At a station with 300 flights a day, nobody can say which arrival time is right.',
          still: `${icons}/strata-aviation-01-five-systems.svg`,
        },
        {
          label: 'Problem',
          // the break is the phone frame's (Figma 992:17735); elsewhere the column breaks it
          title: 'Twenty minutes\non the phone',
          body: 'So teams settle it by phone, one flight at a time. While they call, the stand goes to another aircraft and the delay grows.',
          still: `${icons}/strata-aviation-02-twenty-minutes-on-the-phone.svg`,
        },
        {
          label: 'Problem',
          title: 'The cost arrives in week two',
          body: 'When finance asks what the delays cost, someone merges five exports by hand. The answer arrives twelve days later, too late to change anything.',
          still: `${icons}/strata-aviation-03-the-cost-arrives-in-week-two.svg`,
        },
        {
          label: 'With strata',
          title: 'Read where the data sits',
          body: 'strata connects to each system where it runs. Nothing is copied or moved. Each system keeps its owner and its access rules.',
          still: `${icons}/strata-aviation-04-read-where-the-data-sits.svg`,
        },
        {
          label: 'With strata',
          title: 'One rule for arrival time',
          body: 'Your experts agree which system sets each fact, and strata applies that rule to every flight. Every team sees the same time with its source, and the cost of a delay takes seconds to find.',
          still: `${icons}/strata-aviation-05-one-rule-for-arrival-time.svg`,
        },
      ],
    },
    network: {
      bar: 'orange',
      label: 'The network',
      headline: 'One layer\nfor three parties',
      note: 'A turnaround needs three organisations. Each keeps its data in its own systems and chooses what to share, with whom and how often.',
      parties: [
        {
          name: 'Airline',
          description: 'The airline shares schedule changes, loads and the connections it wants to protect with the airport and the handler that turns each aircraft. It gets back stand status, handler readiness and each turnaround milestone for its own flights.',
          rows: [['Schedule changes', 'Shared'], ['Passenger loads', 'Shared'], ['Connections', 'Shared'], ['Fares & revenue', 'Private']],
          photo: '/images/inspect/network-01-photo.jpg',
          inspect: networkInspect[0],
        },
        {
          name: 'Airport',
          description: 'The airport shares its stand and gate plan, capacity and constraints with every operator on site. It gets back updated arrival times and loads from each airline, in time to move a stand before a late flight lands.',
          rows: [['Stand & gate plan', 'Shared'], ['Capacity', 'Shared'], ['Constraints', 'Shared'], ['Airline terms', 'Private']],
          photo: '/images/inspect/network-02-photo.jpg',
          inspect: networkInspect[1],
        },
        {
          name: 'Ground handler',
          description: 'The handler shares crew and equipment readiness, turnaround milestones and delay causes with the airlines it serves. It gets back schedule changes and loads when the airline updates them, so crews stop waiting at stands.',
          rows: [['Crew readiness', 'Shared'], ['Equipment', 'Shared'], ['Delay causes', 'Shared'], ['Staff records', 'Private']],
          photo: '/images/inspect/network-03-photo.jpg',
          inspect: networkInspect[2],
        },
      ],
    },
    decisions: {
      label: 'Where operators start',
      headline: 'Start with\none of four\ndecisions',
      tabletHeadline: 'Start with one\nof four decisions',
      // the open items are the four state frames beside the page frame (Figma 982:14808, 14897, 15011, 15125); their
      // pictures are Figma renders of each open card's image (2x, 600 x 728); card 2 is still the first export
      items: [
        {
          title: 'Turnaround performance',
          heading: 'Know which turnaround is running late',
          body: 'Every milestone of a turnaround in one view, across airline, airport and handler. A delay shows while your team can still recover it, and each step names the party that owns it.',
          image: { src: `${aviationPhotos}/decision-1.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Disruption management',
          heading: 'Rebuild the plan once, for every team',
          body: 'When weather or a late inbound aircraft hits, every team and AI agent works from the same account of what changed. Crews, stands and connections move once, and nobody plans from an old version.',
          image: { src: `${aviationPhotos}/week-4.png`, w: 500, h: 750 },
        },
        {
          title: 'Workforce and competence',
          heading: 'Put the right licence on every shift',
          body: 'Who is qualified, rostered and available, matched against what tonight’s operation needs. A missing licence shows before the shift starts, while there is time to call in cover.',
          image: { src: `${aviationPhotos}/decision-3.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Cargo cost and capacity',
          heading: 'Sell every tonne of spare cargo space',
          body: 'The cost and capacity behind each flight and customer, on definitions that finance and operations both signed off. Sales sees the space left on each departure before the aircraft leaves.',
          image: { src: `${aviationPhotos}/decision-4.jpg`, w: 600, h: 728 },
        },
      ],
    },
    integrations: {
      label: 'Works with what you run',
      headline: 'Read every system.\nMove none of them.',
      rows: [
        {
          title: 'SAP and operational systems',
          body: 'strata reads SAP, your flight schedule, stand plan, crew rosters and the spreadsheets on your shared drives where they sit. Each connection is read-only, and nothing is copied or migrated. 240+ ready-made connectors cover most systems, and we build the rest during setup.',
          logos: [{ src: `${icons}/logo-sap.png`, alt: 'SAP', w: 54, h: 30 }],
        },
        {
          title: 'Microsoft Copilot and Power BI',
          body: 'Your teams keep the tools they use. Copilot asks strata and answers with sources, under the access rules of the person who asked. Power BI reads the same signed-off definitions, so a dashboard and a chat answer show the same number. Other AI agents connect the same way.',
          logos: [
            { src: `${icons}/logo-powerbi.png`, alt: 'Power BI', w: 44, h: 44 },
            { src: `${icons}/logo-copilot.png`, alt: 'Microsoft Copilot', w: 44, h: 41 },
          ],
        },
        {
          title: 'Databricks, Snowflake or Fabric',
          body: 'If you run a data platform, strata sits on top of it and reads its tables like any other source. You keep your pipelines and models. strata adds the shared definitions, owners and access rules that let people and AI agents trust what they read there.',
          logos: [
            { src: `${icons}/logo-snowflake.png`, alt: 'Snowflake', w: 44, h: 44 },
            { src: `${icons}/logo-databricks.png`, alt: 'Databricks', w: 48, h: 48 },
          ],
        },
        {
          title: 'Partners across the airport',
          body: 'Airline, airport and ground handler each connect their own systems and choose what to share, with whom and how often. Each party’s data stays in its own environment. strata links those choices into one record of every flight, and no party sees more than its partners allow.',
          logos: [{ src: `${icons}/logo-partners.svg`, alt: '', w: 44, h: 38 }],
        },
      ],
    },
    security: {
      hover: 'orange',
      label: 'Security',
      headline: 'Your data stays\nin your hands.',
      cards: [
        {
          title: 'Your environment',
          body: 'strata runs in your cloud, your private network or on your own servers, with no link to the internet if you need that.',
          graphic: `${icons}/security-environment-orange.svg`,
          graphicInk: `${icons}/security-environment-ink.svg`,
        },
        {
          title: 'Data stays in country',
          body: 'Your data stays in the region you choose and is processed there. strata stores definitions and access rules only.',
          graphic: `${icons}/security-country-orange.svg`,
          graphicInk: `${icons}/security-country-ink.svg`,
        },
        {
          title: 'Permission-aware',
          body: 'Each answer follows the permissions of the system it came from. People and AI agents see only what the source allows.',
          graphic: `${icons}/security-permission-orange.svg`,
          graphicInk: `${icons}/security-permission-ink.svg`,
        },
      ],
    },
    rollout: {
      label: 'How we start',
      headline: 'One decision,\nlive in 30 days',
      steps: [
        {
          title: 'Pick\none decision',
          body: 'Choose a call your station makes every day, such as how to recover a late turnaround. Name one owner for it. We list the systems behind that decision, the people who know what each field means, and who signs off the result.',
          image: { src: `${aviationPhotos}/rollout-1.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Agree\nthe baseline',
          body: 'Measure the decision as it is today: delay minutes, rework and the hours your teams spend on matching numbers. We compare against this figure in week four, so both sides agree on it before any work starts.',
          image: { src: `${aviationPhotos}/rollout-2.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Deliver\nthe\nanswer',
          body: 'We connect the approved sources where they sit. Your experts confirm each definition, such as on-time departure. Your team asks its question in plain words and checks each answer against its sources.',
          image: { src: `${aviationPhotos}/rollout-3.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Prove it, then expand',
          body: 'Measure again and compare with the baseline. If the numbers hold, add the next decision or bring in the next partner. If they do not, we fix the gap first. Nothing expands until the first decision has shown its value.',
          image: { src: `${aviationPhotos}/rollout-4.jpg`, w: 706, h: 706 },
        },
      ],
    },
  },
  {
    slug: 'logistics',
    name: 'Logistics',
    meta: {
      title: 'strata for logistics',
      description: 'strata connects the systems your forwarder, carriers and hubs already run. Every team asks one layer and gets the same answer.',
    },
    // Figma 975:2049 (section 1045:24715): its words and, since 2026-12-16, its pictures.
    // The hero photo (AGVs at a container terminal) is one the user sent in chat on 2026-12-16; Figma still has the
    // older one.
    hero: {
      photo: `${logisticsPhotos}/hero.jpg`,
      phone: `${logisticsPhotos}/hero-1100.jpg`,
      focus: '80% 50%',
      headline: 'One record of\neach shipment\nfor every team',
      lede: 'strata connects the systems your forwarder, carriers and hubs already run. Every team asks one layer and gets the same answer.',
    },
    intro: {
      label: 'strata for logistics',
      statement: 'A shipment is one journey run by three organisations, and each keeps its own record of it. strata connects those records where they sit. Forwarder, carrier and hub work from one version, and their AI agents answer from it too, with sources.',
    },
    story: {
      scene: 'logistics',
      blocks: [
        {
          label: 'Problem',
          title: 'Five systems, five locations',
          body: 'Every party records the same shipment in its own system, and the systems disagree. At a hub that handles 4,000 pallets a day, nobody can say where a shipment is.',
          still: `${icons}/strata-logistics-01-five-systems.svg`,
        },
        {
          label: 'Problem',
          title: 'Three calls to find one pallet',
          body: 'So customer service finds out by phone, one shipment at a time. While they call, the truck leaves without the pallet and the customer waits another day.',
          still: `${icons}/strata-logistics-02-three-calls-to-find-one-pallet.svg`,
        },
        {
          label: 'Problem',
          title: 'Twelve days for one answer',
          body: 'When finance asks what the customs holds cost, someone merges five exports by hand. The answer arrives twelve days later, too late to change anything.',
          still: `${icons}/strata-logistics-03-twelve-days-for-one-answer.svg`,
        },
        {
          label: 'With strata',
          title: 'Read where the data sits',
          body: 'strata connects to each system where it runs. Nothing is copied or moved. Each system keeps its owner and its access rules.',
          still: `${icons}/strata-logistics-04-read-where-the-data-sits.svg`,
        },
        {
          label: 'With strata',
          title: 'One rule for shipment status',
          body: 'Your experts agree which system sets each fact, and strata applies that rule to every shipment. Every team sees the same location with its source, and the cost of a hold takes seconds to find.',
          still: `${icons}/strata-logistics-05-one-rule-for-shipment-status.svg`,
        },
      ],
    },
    network: {
      bar: 'kraft',
      label: 'The network',
      headline: 'One layer\nfor three parties',
      note: 'A shipment crosses three organisations. Each keeps its data in its own systems and chooses what to share, with whom and how often.',
      parties: [
        {
          name: 'Forwarder',
          description: 'The forwarder shares bookings, routes and delivery dates with the carriers and hubs that move each shipment. It gets back scans, customs status and arrival times for its own shipments, in time to tell the customer before the customer asks.',
          rows: [['Bookings', 'Shared'], ['Routes', 'Shared'], ['Delivery dates', 'Shared'], ['Customer rates', 'Private']],
          photo: '/images/inspect/network-logistics-01-photo.jpg',
          inspect: logisticsNetworkInspect[0],
        },
        {
          name: 'Carrier',
          description: 'The carrier shares departures, truck and flight capacity and live arrival times with the forwarders it serves. It gets back bookings and pallet counts before loading, so trucks leave full and on time.',
          rows: [['Departures', 'Shared'], ['Capacity', 'Shared'], ['Arrival times', 'Shared'], ['Driver hours', 'Private']],
          photo: '/images/inspect/network-logistics-02-photo.jpg',
          inspect: logisticsNetworkInspect[1],
        },
        {
          name: 'Hub operator',
          description: 'The hub shares scans, dock status and dwell times with forwarders and carriers. It gets back booking changes and arrival times when they happen, so pallets stop waiting on the dock.',
          rows: [['Scans', 'Shared'], ['Dock status', 'Shared'], ['Dwell times', 'Shared'], ['Staff costs', 'Private']],
          photo: '/images/inspect/network-logistics-03-photo.jpg',
          inspect: logisticsNetworkInspect[2],
        },
      ],
    },
    decisions: {
      label: 'Where operators start',
      headline: 'Start with\none of four\ndecisions',
      tabletHeadline: 'Start with one\nof four decisions',
      items: [
        {
          title: 'Shipment visibility',
          heading: 'Answer every customer on the first call',
          body: 'Every scan, hold and handover of a shipment in one view, across forwarder, carrier and hub. Customer service answers while the customer is still on the line, and each answer shows the scan it came from.',
          image: { src: `${logisticsPhotos}/decision-1.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Hub and dock flow',
          heading: 'Load every pallet on the right truck',
          body: 'Dwell times, dock slots and pallet counts across every hub, from the same scans. A backlog shows before the next truck arrives, while there is still time to reload it.',
          image: { src: `${logisticsPhotos}/decision-2.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Customs and compliance',
          heading: 'Clear each customs hold in time',
          body: 'Holds, documents and broker status by lane, matched to each shipment. Compliance sees a hold while the truck can still wait for it, and the customer hears about it from you first.',
          image: { src: `${logisticsPhotos}/decision-3.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Cost per kilogram',
          heading: 'Know what each kilogram costs to move',
          body: 'The cost of each lane and customer, on definitions that finance and operations both signed off. Pricing starts from what each kilogram costs to move.',
          image: { src: `${logisticsPhotos}/decision-4.jpg`, w: 600, h: 728 },
        },
      ],
    },
    integrations: {
      label: 'Works with what you run',
      headline: 'Read every system.\nMove none of them.',
      rows: [
        {
          title: 'TMS, WMS and customs systems',
          body: 'strata reads your transport management system, warehouse scans, telematics from each truck, customs filings and the spreadsheets on your shared drives where they sit. Each connection is read-only, and nothing is copied or migrated. 240+ ready-made connectors cover most systems, and we build the rest during setup.',
          logos: [
            { src: `${icons}/logo-sap.png`, alt: 'SAP', w: 54, h: 30 },
            { src: `${icons}/logo-oracle.png`, alt: 'Oracle', w: 64, h: 36 },
          ],
        },
        {
          title: 'Microsoft Copilot and Power BI',
          body: 'Your teams keep the tools they use. A customer service agent asks Copilot where a shipment is and gets the answer with sources, under that agent’s access rules. Power BI reads the same signed-off definitions, so the on-time rate in a dashboard matches the one in a chat answer. Other AI agents connect the same way.',
          logos: [
            { src: `${icons}/logo-powerbi.png`, alt: 'Power BI', w: 44, h: 44 },
            { src: `${icons}/logo-copilot.png`, alt: 'Microsoft Copilot', w: 44, h: 41 },
          ],
        },
        {
          title: 'Databricks, Snowflake or Fabric',
          body: 'If you run a data platform, strata sits on top of it and reads its tables like any other source, including years of scan and rate history. You keep your pipelines and models. strata adds the shared definitions, owners and access rules that let people and AI agents trust what they read there.',
          logos: [
            { src: `${icons}/logo-snowflake.png`, alt: 'Snowflake', w: 44, h: 44 },
            { src: `${icons}/logo-databricks.png`, alt: 'Databricks', w: 48, h: 48 },
          ],
        },
        {
          title: 'Partners across the network',
          body: 'Forwarder, carrier and hub each connect their own systems and choose what to share, with whom and how often. Each party’s data stays in its own environment. strata links those choices into one record of every shipment, and no party sees more than its partners allow.',
          logos: [{ src: `${icons}/logo-partners.svg`, alt: '', w: 44, h: 38 }],
        },
      ],
    },
    security: {
      hover: 'kraft',
      label: 'Security',
      headline: 'Your data stays\nin your hands.',
      cards: [
        {
          title: 'Your environment',
          body: 'strata runs in your cloud, your private network or on your own servers, with no link to the internet if you need that.',
          graphic: `${icons}/security-environment.svg`,
          graphicInk: `${icons}/security-environment-ink.svg`,
        },
        {
          title: 'Data stays in country',
          body: 'Your data stays in the region you choose and is processed there. strata stores definitions and access rules only.',
          graphic: `${icons}/security-country.svg`,
          graphicInk: `${icons}/security-country-ink.svg`,
        },
        {
          title: 'Permission-aware',
          body: 'Each answer follows the permissions of the system it came from. People and AI agents see only what the source allows.',
          graphic: `${icons}/security-permission.svg`,
          graphicInk: `${icons}/security-permission-ink.svg`,
        },
      ],
    },
    rollout: {
      label: 'How we start',
      headline: 'One decision,\nlive in 30 days',
      steps: [
        {
          title: 'Pick\none decision',
          body: 'Choose a call your hubs make every day, such as which pallets go on the next truck. Name one owner for it. We list the systems behind that decision, the people who know what each field means, and who signs off the result.',
          image: { src: `${logisticsPhotos}/rollout-1.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Agree\nthe baseline',
          body: 'Measure the decision as it is today: dwell hours, missed trucks and the hours your teams spend on matching numbers. We compare against this figure in week four, so both sides agree on it before any work starts.',
          image: { src: `${logisticsPhotos}/rollout-2.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Deliver\nthe\nanswer',
          body: 'We connect the approved sources where they sit. Your experts confirm each definition, such as delivered on time. Your team asks its question in plain words and checks each answer against its sources.',
          image: { src: `${logisticsPhotos}/rollout-3.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Prove it, then expand',
          body: 'Measure again and compare with the baseline. If the numbers hold, add the next decision or bring in the next partner. If they do not, we fix the gap first. Nothing expands until the first decision has shown its value.',
          image: { src: `${logisticsPhotos}/rollout-4.jpg`, w: 706, h: 706 },
        },
      ],
    },
  },
  {
    slug: 'rail-transit',
    name: 'Transport',
    meta: {
      title: 'strata for rail',
      description: 'strata connects the systems your train operator, track owner and depots already run. Every team asks one layer and gets the same answer.',
    },
    // Figma 975:7646 (section 1047:25057), the page that was Smart cities until 2026-12-16: words and pictures are the
    // frame's. Decision card 02's heading is the main frame's; its state frame still has the old bus line.
    hero: {
      photo: `${railPhotos}/hero.jpg`,
      headline: 'One record of\neach train for\nevery team',
      lede: 'strata connects the systems your train operator, track owner and depots already run. Every team asks one layer and gets the same answer.',
    },
    intro: {
      label: 'strata for rail',
      statement: 'A train service is one operation run by three organisations, and each keeps its own record of it. strata connects those records where they sit. Operator, track owner and depot work from one version, and their AI agents answer from it too.',
    },
    story: {
      scene: 'rail-transit',
      blocks: [
        {
          label: 'Problem',
          title: 'Five systems, five causes',
          body: 'Every party records the same late train in its own system, and the systems disagree. On a network with 2,000 trains a day, nobody can say why a train ran late.',
          still: `${icons}/strata-rail-transit-01-five-systems.svg`,
        },
        {
          label: 'Problem',
          title: 'The blame goes in circles',
          body: 'So the delay turns into a dispute. The operator blames a signal fault, the track owner blames a late start from the depot, and the minutes sit unassigned while penalties wait.',
          still: `${icons}/strata-rail-transit-02-the-blame-goes-in-circles.svg`,
        },
        {
          label: 'Problem',
          title: 'Penalties settle months later',
          body: 'When finance asks what the delays cost, someone merges five exports by hand. The penalty bill settles months later, long after anyone can fix the cause.',
          still: `${icons}/strata-rail-transit-03-penalties-settle-months-later.svg`,
        },
        {
          label: 'With strata',
          title: 'Read where the data sits',
          body: 'strata connects to each system where it runs. Nothing is copied or moved. Each system keeps its owner and its access rules.',
          still: `${icons}/strata-rail-transit-04-read-where-the-data-sits.svg`,
        },
        {
          label: 'With strata',
          title: 'One rule for each delay',
          body: 'Your experts agree which system sets each fact, and strata applies that rule to every train. Operator and track owner see the same cause, with its source, and each delay minute lands with the right party in seconds.',
          still: `${icons}/strata-rail-transit-05-one-rule-for-each-delay.svg`,
        },
      ],
    },
    network: {
      bar: 'steel',
      label: 'The network',
      headline: 'One layer\nfor three parties',
      note: 'A commuter train needs three organisations. Each keeps its data in its own systems and chooses what to share, with whom and how often.',
      parties: [
        {
          name: 'Train operator',
          description: 'The operator shares its timetable, train positions and passenger loads with the track owner and the depot. It gets back signal status and the readiness of each train, in time to change a service before the morning peak.',
          rows: [['Timetable', 'Shared'], ['Train positions', 'Shared'], ['Passenger loads', 'Shared'], ['Crew rosters', 'Private']],
          photo: '/images/inspect/network-rail-01-photo.jpg',
          inspect: railNetworkInspect[0],
        },
        {
          name: 'Track owner',
          description: 'The track owner shares signal status, track works and the path each train holds with every operator on its network. It gets back train positions and loads, so it can give a crowded train the next free path.',
          rows: [['Signal status', 'Shared'], ['Track works', 'Shared'], ['Train paths', 'Shared'], ['Access charges', 'Private']],
          photo: '/images/inspect/network-rail-02-photo.jpg',
          inspect: railNetworkInspect[1],
        },
        {
          name: 'Maintenance depot',
          description: 'The depot shares which trains are fit to run, open faults and repair times with the operator. It gets back the next day’s timetable and faults reported by drivers, so the right train leaves the depot each morning.',
          rows: [['Fleet readiness', 'Shared'], ['Open faults', 'Shared'], ['Repair times', 'Shared'], ['Supplier costs', 'Private']],
          photo: '/images/inspect/network-rail-03-photo.jpg',
          inspect: railNetworkInspect[2],
        },
      ],
    },
    decisions: {
      label: 'Where operators start',
      headline: 'Start with\none of four\ndecisions',
      tabletHeadline: 'Start with one\nof four decisions',
      items: [
        {
          title: 'Delay attribution',
          heading: 'Settle each delay minute the same day',
          body: 'Every delay, its cause and the party responsible, in one view across operator, track owner and depot. Each minute lands with the right party on the day it happens, with the record behind it.',
          image: { src: `${railPhotos}/decision-1.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Disruption response',
          heading: 'Give drivers and stations one new plan',
          body: 'When a signal fails or a train breaks down, every team and AI agent works from the same account of what changed and which services it affects. Drivers and passengers get one new plan.',
          image: { src: `${railPhotos}/decision-2.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Fleet and crew',
          heading: 'Send a fit train and a ready driver',
          body: 'Which trains are fit to run and which drivers know the route, matched against tomorrow’s timetable. A gap shows the evening before, while there is time to swap a train.',
          image: { src: `${railPhotos}/decision-3.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Capacity and cost',
          heading: 'Run longer trains on the busiest lines',
          body: 'Passenger loads and cost per train kilometre, on definitions that planning and finance both signed off. Longer trains go to the services that need them.',
          image: { src: `${railPhotos}/decision-4.jpg`, w: 600, h: 728 },
        },
      ],
    },
    integrations: {
      label: 'Works with what you run',
      headline: 'Read every system.\nMove none of them.',
      rows: [
        {
          title: 'Timetable, asset and depot systems',
          body: 'strata reads your timetable, train positions, signalling logs, delay records, the depot maintenance system and the spreadsheets on your shared drives where they sit. Each connection is read-only, and nothing is copied or migrated. 240+ ready-made connectors cover most systems, and we build the rest during setup.',
          logos: [
            { src: `${icons}/logo-sap.png`, alt: 'SAP', w: 54, h: 30 },
            { src: `${icons}/logo-maximo.png`, alt: 'IBM Maximo', w: 80, h: 68 },
          ],
        },
        {
          title: 'Microsoft Copilot and Power BI',
          body: 'Your teams keep the tools they use. A controller asks Copilot why the 07:42 ran late and gets the cause with sources, under that controller’s access rules. Power BI reads the same signed-off definitions, so punctuality in a dashboard matches the figure in a chat answer. Other AI agents connect the same way.',
          logos: [
            { src: `${icons}/logo-powerbi.png`, alt: 'Power BI', w: 44, h: 44 },
            { src: `${icons}/logo-copilot.png`, alt: 'Microsoft Copilot', w: 44, h: 41 },
          ],
        },
        {
          title: 'Databricks, Snowflake or Fabric',
          body: 'If you run a data platform, strata sits on top of it and reads its tables like any other source, including sensor data from each train. You keep your pipelines and models. strata adds the shared definitions, owners and access rules that let people and AI agents trust what they read there.',
          logos: [
            { src: `${icons}/logo-snowflake.png`, alt: 'Snowflake', w: 44, h: 44 },
            { src: `${icons}/logo-databricks.png`, alt: 'Databricks', w: 48, h: 48 },
          ],
        },
        {
          title: 'Partners across the network',
          body: 'Operator, track owner and depot each connect their own systems and choose what to share, with whom and how often. Each party’s data stays in its own environment. strata links those choices into one record of every train, and no party sees more than its partners allow.',
          logos: [{ src: `${icons}/logo-partners.svg`, alt: '', w: 44, h: 38 }],
        },
      ],
    },
    security: {
      hover: 'steel',
      label: 'Security',
      headline: 'Your data stays\nin your hands.',
      cards: [
        {
          title: 'Your environment',
          body: 'strata runs in your cloud, your private network or on your own servers, with no link to the internet if you need that.',
          graphic: `${icons}/security-environment-steel.svg`,
          graphicInk: `${icons}/security-environment-ink.svg`,
        },
        {
          title: 'Data stays in country',
          body: 'Your data stays in the region you choose and is processed there. strata stores definitions and access rules only.',
          graphic: `${icons}/security-country-steel.svg`,
          graphicInk: `${icons}/security-country-ink.svg`,
        },
        {
          title: 'Permission-aware',
          body: 'Each answer follows the permissions of the system it came from. People and AI agents see only what the source allows.',
          graphic: `${icons}/security-permission-steel.svg`,
          graphicInk: `${icons}/security-permission-ink.svg`,
        },
      ],
    },
    rollout: {
      label: 'How we start',
      headline: 'One decision,\nlive in 30 days',
      steps: [
        {
          title: 'Pick\none decision',
          body: 'Choose a call your control room makes every day, such as which service to cancel when a signal fails. Name one owner for it. We list the systems behind that decision, the people who know what each field means, and who signs off the result.',
          image: { src: `${railPhotos}/rollout-1.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Agree\nthe baseline',
          body: 'Measure the decision as it is today: delay minutes, disputed delays and the hours your teams spend on matching numbers. We compare against this figure in week four, so both sides agree on it before any work starts.',
          image: { src: `${railPhotos}/rollout-2.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Deliver\nthe\nanswer',
          body: 'We connect the approved sources where they sit. Your experts confirm each definition, such as a late train. Your team asks its question in plain words and checks each answer against its sources.',
          image: { src: `${railPhotos}/rollout-3.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Prove it, then expand',
          body: 'Measure again and compare with the baseline. If the numbers hold, add the next decision or bring in the next partner. If they do not, we fix the gap first. Nothing expands until the first decision has shown its value.',
          image: { src: `${railPhotos}/rollout-4.jpg`, w: 706, h: 706 },
        },
      ],
    },
  },
  {
    slug: 'energy',
    name: 'Energy',
    meta: {
      title: 'strata for energy',
      description: 'strata connects the systems your network operator, field contractors and retailers already run. Every team asks one layer and gets the same answer.',
    },
    // Figma 975:13243 (section 1047:26009). Its words and, since 2026-12-16, its pictures (section 1047:26009).
    hero: {
      photo: `${energyPhotos}/hero.jpg`,
      phone: `${energyPhotos}/hero-1100.jpg`,
      focus: '80% 50%',
      headline: 'One record of\neach asset for\nevery team',
      lede: 'strata connects the systems your network operator, field contractors and retailers already run. Every team asks one layer and gets the same answer.',
    },
    intro: {
      label: 'strata for energy',
      statement: 'A transformer is one asset served by three organisations, and each keeps its own record of it. strata connects those records where they sit. Operator, contractor and retailer work from one version, and their AI agents answer from it too.',
    },
    story: {
      scene: 'energy',
      blocks: [
        {
          label: 'Problem',
          title: 'Five systems, five risk levels',
          body: 'Every party records the same transformer in its own system, and the systems disagree. Across thousands of assets, nobody can say which ones are at risk.',
          still: `${icons}/strata-energy-01-five-systems.svg`,
        },
        {
          label: 'Problem',
          title: 'Four hours of phone calls',
          body: 'So teams settle it by phone and spreadsheet, one asset at a time. While they check, an overloaded transformer trips and the homes on its feeder lose power.',
          still: `${icons}/strata-energy-02-four-hours-of-phone-calls.svg`,
        },
        {
          label: 'Problem',
          title: 'A week per outage report',
          body: 'When the regulator asks why an outage happened, engineers merge five exports by hand. The report takes a week, and the next heatwave arrives first.',
          still: `${icons}/strata-energy-03-a-week-per-outage-report.svg`,
        },
        {
          label: 'With strata',
          title: 'Read where the data sits',
          body: 'strata connects to each system where it runs. Nothing is copied or moved. Each system keeps its owner and its access rules.',
          still: `${icons}/strata-energy-04-read-where-the-data-sits.svg`,
        },
        {
          label: 'With strata',
          title: 'One rule for asset risk',
          body: 'Your experts agree which system sets each fact, and strata applies that rule to every asset. Grid control sees the same risk level as the field crew, with its source, and moves load before a transformer trips.',
          still: `${icons}/strata-energy-05-one-rule-for-asset-risk.svg`,
        },
      ],
    },
    network: {
      bar: 'sage',
      label: 'The network',
      headline: 'One layer\nfor three parties',
      note: 'An outage involves three organisations. Each keeps its data in its own systems and chooses what to share, with whom and how often.',
      parties: [
        {
          name: 'Network operator',
          description: 'The network operator shares asset load, planned outages and fault locations with its contractors and retailers. It gets back job status from the field and customer reports from retailers, in time to act before a fault spreads.',
          rows: [['Asset load', 'Shared'], ['Planned outages', 'Shared'], ['Fault locations', 'Shared'], ['Grid security data', 'Private']],
          photo: '/images/inspect/network-energy-01-photo.jpg',
          inspect: energyNetworkInspect[0],
        },
        {
          name: 'Field contractor',
          description: 'The contractor shares job status, test results and crew positions with the network operator. It gets back fault locations and asset history before a crew leaves the depot, so each visit fixes the fault the first time.',
          rows: [['Job status', 'Shared'], ['Test results', 'Shared'], ['Crew positions', 'Shared'], ['Rates & margins', 'Private']],
          photo: '/images/inspect/network-energy-02-photo.jpg',
          inspect: energyNetworkInspect[1],
        },
        {
          name: 'Energy retailer',
          description: 'The retailer shares customer reports and life-support sites with the network operator. It gets back outage areas and restore times as they change, so its call centre gives customers the time the field crew is working to.',
          rows: [['Customer reports', 'Shared'], ['Life-support sites', 'Shared'], ['Call volumes', 'Shared'], ['Household bills', 'Private']],
          photo: '/images/inspect/network-energy-03-photo.jpg',
          inspect: energyNetworkInspect[2],
        },
      ],
    },
    decisions: {
      label: 'Where operators start',
      headline: 'Start with\none of four\ndecisions',
      tabletHeadline: 'Start with one\nof four decisions',
      items: [
        {
          title: 'Asset health',
          heading: 'Relieve a transformer before it trips',
          body: 'Load, test results and fault history for every asset in one view, across operator and contractors. A failing transformer shows while load can still move to another feeder.',
          image: { src: `${energyPhotos}/decision-1.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Outage response',
          heading: 'Get the lights back on from one plan',
          body: 'When a feeder trips, every team and AI agent works from the same account of what failed, which homes it affects and when power returns. The call centre and the field crew give the same restore time.',
          image: { src: `${energyPhotos}/decision-2.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Field work',
          heading: 'Send the right crew on the first visit',
          body: 'Which crews hold the right permits, where they are and what each job needs, matched to the faults on the network. The nearest qualified crew gets the job the first time.',
          image: { src: `${energyPhotos}/decision-3.jpg`, w: 600, h: 728 },
        },
        {
          title: 'Network cost and capacity',
          heading: 'Spend where the network needs it first',
          body: 'The cost and spare capacity of each feeder, on definitions that engineering and finance both signed off. Investment goes to the feeders that need it first.',
          image: { src: `${energyPhotos}/decision-4.jpg`, w: 600, h: 728 },
        },
      ],
    },
    integrations: {
      label: 'Works with what you run',
      headline: 'Read every system.\nMove none of them.',
      rows: [
        {
          title: 'SCADA, GIS and asset systems',
          body: 'strata reads SCADA, your outage management system, GIS, the asset register, meter data and the spreadsheets on your shared drives where they sit. Each connection is read-only, and nothing is copied or migrated. 240+ ready-made connectors cover most systems, and we build the rest during setup.',
          logos: [
            { src: `${icons}/logo-schneider.png`, alt: 'Schneider Electric', w: 47, h: 46 },
            { src: `${icons}/logo-esri.png`, alt: 'Esri', w: 50, h: 48 },
          ],
        },
        {
          title: 'Microsoft Copilot and Power BI',
          body: 'Your teams keep the tools they use. A planner asks Copilot which transformers run above 90% load and gets the list with sources, under that planner’s access rules. Power BI reads the same signed-off definitions, so the risk score in a dashboard matches the one in a chat answer. Other AI agents connect the same way.',
          logos: [
            { src: `${icons}/logo-powerbi.png`, alt: 'Power BI', w: 44, h: 44 },
            { src: `${icons}/logo-copilot.png`, alt: 'Microsoft Copilot', w: 44, h: 41 },
          ],
        },
        {
          title: 'Databricks, Snowflake or Fabric',
          body: 'If you run a data platform or a process historian, strata sits on top of it and reads its tables like any other source. You keep your pipelines and models. strata adds the shared definitions, owners and access rules that let people and AI agents trust what they read there.',
          logos: [
            { src: `${icons}/logo-snowflake.png`, alt: 'Snowflake', w: 44, h: 44 },
            { src: `${icons}/logo-databricks.png`, alt: 'Databricks', w: 48, h: 48 },
          ],
        },
        {
          title: 'Partners across the grid',
          body: 'Operator, contractor and retailer each connect their own systems and choose what to share, with whom and how often. Each party’s data stays in its own environment. strata links those choices into one record of every asset, and no party sees more than its partners allow.',
          logos: [{ src: `${icons}/logo-partners.svg`, alt: '', w: 44, h: 38 }],
        },
      ],
    },
    security: {
      hover: 'sage',
      label: 'Security',
      headline: 'Your data stays\nin your hands.',
      cards: [
        {
          title: 'Your environment',
          body: 'strata runs in your cloud, your private network or on your own servers, with no link to the internet if you need that.',
          graphic: `${icons}/security-environment-sage.svg`,
          graphicInk: `${icons}/security-environment-ink.svg`,
        },
        {
          title: 'Data stays in country',
          body: 'Your data stays in the region you choose and is processed there. strata stores definitions and access rules only.',
          graphic: `${icons}/security-country-sage.svg`,
          graphicInk: `${icons}/security-country-ink.svg`,
        },
        {
          title: 'Permission-aware',
          body: 'Each answer follows the permissions of the system it came from. People and AI agents see only what the source allows.',
          graphic: `${icons}/security-permission-sage.svg`,
          graphicInk: `${icons}/security-permission-ink.svg`,
        },
      ],
    },
    rollout: {
      label: 'How we start',
      headline: 'One decision,\nlive in 30 days',
      steps: [
        {
          title: 'Pick\none decision',
          body: 'Choose a call your grid control makes every day, such as which transformer to relieve first in a heatwave. Name one owner for it. We list the systems behind that decision, the people who know what each field means, and who signs off the result.',
          image: { src: `${energyPhotos}/rollout-1.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Agree\nthe baseline',
          body: 'Measure the decision as it is today: outage minutes, repeat visits and the hours your teams spend on matching numbers. We compare against this figure in week four, so both sides agree on it before any work starts.',
          image: { src: `${energyPhotos}/rollout-2.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Deliver\nthe\nanswer',
          body: 'We connect the approved sources where they sit. Your experts confirm each definition, such as an overloaded asset. Your team asks its question in plain words and checks each answer against its sources.',
          image: { src: `${energyPhotos}/rollout-3.jpg`, w: 706, h: 706 },
        },
        {
          title: 'Prove it, then expand',
          body: 'Measure again and compare with the baseline. If the numbers hold, add the next decision or bring in the next partner. If they do not, we fix the gap first. Nothing expands until the first decision has shown its value.',
          image: { src: `${energyPhotos}/rollout-4.jpg`, w: 706, h: 706 },
        },
      ],
    },
  },
];
