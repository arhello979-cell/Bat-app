export interface ExhibitSection {
  id: string;
  part: 'architecture' | 'advantages';
  partLabel: string;
  number: string;
  title: string;
  subtitle: string;
  hotspotId?: 'battery' | 'sensors' | 'relay' | 'bimetallic' | 'telemetry';
  keyMetrics: Array<{ label: string; value: string }>;
  paragraphs: string[];
}

export const EXHIBIT_SECTIONS: ExhibitSection[] = [
  {
    id: 'hazards',
    part: 'architecture',
    partLabel: 'How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    number: '01',
    title: 'Overnight Charging Hazards in Totos and Inverters',
    subtitle: 'Turning passive, unattended overnight charging into a supervised safety process.',
    hotspotId: 'battery',
    keyMetrics: [
      { label: 'Target Context', value: 'Toto & Inverter' },
      { label: 'Critical Window', value: 'Overnight Sleep' },
      { label: 'Risk Outcome', value: 'Early Interruption' },
    ],
    paragraphs: [
      'Every day across Indian towns and cities, thousands of e-rickshaws, commonly known as Totos, along with home backup inverters, are plugged in to charge for hours on end. Often that charging happens late at night inside narrow garages, shared courtyards, ground-floor rooms, or spaces tucked right below where people sleep.',
      'When a battery is left connected without smart supervision, small electrical or thermal problems can build up quietly until they become sudden, life-threatening emergencies. B.A.T.S.H.I.E.L.D. was created to change that pattern by turning passive, unmonitored charging into a guarded process that watches for danger early and steps in before a fault escalates into a fire or explosion.',
    ],
  },
  {
    id: 'sensing',
    part: 'architecture',
    partLabel: 'How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    number: '02',
    title: 'Continuous Multi-Signal Sensing',
    subtitle: 'Four independent physical indicators stabilized with signal-conditioning resistors.',
    hotspotId: 'sensors',
    keyMetrics: [
      { label: 'Modalities', value: '4 Signals' },
      { label: 'Conditioning', value: 'Pull-up & Divider' },
      { label: 'Detection Goal', value: 'Pre-Smoke Warning' },
    ],
    paragraphs: [
      'At the heart of the system is continuous, multi-signal awareness built around practical sensing hardware. Standard charging setups typically treat a battery as a simple container that just needs power until someone remembers to unplug it or until basic charger behavior stops. That leaves huge blind spots when a cell ages unevenly, a charger behaves erratically, heat accumulates in a cramped room, or internal pressure starts building.',
      'Instead of waiting for visible smoke or extreme damage, B.A.T.S.H.I.E.L.D. brings together temperature sensing, current monitoring, gas detection, and physical stress sensing—supported by signal-conditioning components like pull-up and voltage-divider resistors for clean, stable readings—so warning signs are caught while there is still time to intervene safely.',
    ],
  },
  {
    id: 'failsafe',
    part: 'architecture',
    partLabel: 'How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    number: '03',
    title: 'Active Cutoff and Independent Thermal Fail-Safe',
    subtitle: 'Relay-controlled power interruption paired with a standalone 60°C bi-metallic breaker.',
    hotspotId: 'bimetallic',
    keyMetrics: [
      { label: 'Primary Cutoff', value: 'Active Relay' },
      { label: 'Mechanical Backup', value: '60°C NC Switch' },
      { label: 'Architecture', value: 'Zero Single-Point' },
    ],
    paragraphs: [
      'Equally important is how the system responds when trouble begins. Early detection only matters if something decisive happens as a result, especially when drivers or family members are asleep and cannot react immediately.',
      'B.A.T.S.H.I.E.L.D. pairs active relay-based power cutoff with an independent physical 60°C normally closed bi-metallic thermal switch fail-safe layer. By combining controlled power interruption with a standalone mechanical safeguard, the architecture avoids relying on a single component or single point of failure. Even if one layer encounters an unexpected fault, another layer stands ready to help stop dangerous energy flow and protect the surrounding space.',
    ],
  },
  {
    id: 'telemetry',
    part: 'architecture',
    partLabel: 'How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    number: '04',
    title: 'Clear Telemetry and Privacy Boundaries',
    subtitle: 'Transparent battery status for operators while keeping proprietary logic private.',
    hotspotId: 'telemetry',
    keyMetrics: [
      { label: 'Operator View', value: 'Desktop Telemetry' },
      { label: 'Public Scope', value: 'Hardware Outcomes' },
      { label: 'Protected IP', value: 'Thresholds Private' },
    ],
    paragraphs: [
      'Visibility and clarity also shape the overall solution. Alongside its physical protection role, the project connects to a dedicated desktop telemetry view that presents battery status clearly rather than hiding everything behind guesswork. At the same time, the showcase website explains the mission, real-world context, and visual journey in plain, accessible language so judges, peers, and everyday readers can immediately understand why proactive battery protection matters.',
      'Throughout every part of this explanation, B.A.T.S.H.I.E.L.D. shares high-level hardware concepts and protective outcomes while keeping internal decision logic, exact software thresholds, and implementation code private.',
    ],
  },
  {
    id: 'peace-of-mind',
    part: 'advantages',
    partLabel: 'Key Advantages for Everyday Safety and Practical Use',
    number: '05',
    title: 'Overnight Peace of Mind',
    subtitle: 'Automatic protection during the exact hours when human reaction time is slowest.',
    hotspotId: 'relay',
    keyMetrics: [
      { label: 'Coverage', value: '24/7 Unattended' },
      { label: 'Beneficiaries', value: 'Families & Drivers' },
      { label: 'Intervention', value: 'Automatic' },
    ],
    paragraphs: [
      'One of the biggest advantages of B.A.T.S.H.I.E.L.D. is peace of mind during unattended and overnight charging. Many real-world incidents happen during the quietest hours of the night, when people are resting nearby and small abnormalities go unnoticed for too long.',
      'By keeping watch continuously and enforcing automatic protection without needing someone awake with a flashlight or multimeter, the system directly targets the exact window where human reaction time is slowest. For families living near charging points and Toto drivers who depend on overnight charging to earn their livelihood the next morning, that around-the-clock protection makes a meaningful practical difference.',
    ],
  },
  {
    id: 'early-warning',
    part: 'advantages',
    partLabel: 'Key Advantages for Everyday Safety and Practical Use',
    number: '06',
    title: 'Earlier, Multi-Parameter Warning',
    subtitle: 'Spotting subtle thermal, electrical, gas, and mechanical clues before runaway.',
    hotspotId: 'sensors',
    keyMetrics: [
      { label: 'Coverage', value: '4 Fault Vectors' },
      { label: 'Margin Gained', value: 'Pre-Runaway' },
      { label: 'Trigger Style', value: 'Multi-Parameter' },
    ],
    paragraphs: [
      'Another major strength is earlier, broader warning compared with conventional setups. A battery rarely fails out of nowhere without leaving subtle clues first, whether through rising temperatures, changing electrical behavior, gas release, or physical casing stress.',
      'By looking across multiple dimensions of battery health rather than a single narrow trigger, B.A.T.S.H.I.E.L.D. is designed to spot developing trouble sooner. Catching problems early buys valuable margin—giving the system time to cut power and alert users well before thermal runaway or a violent rupture can occur.',
    ],
  },
  {
    id: 'redundancy',
    part: 'advantages',
    partLabel: 'Key Advantages for Everyday Safety and Practical Use',
    number: '07',
    title: 'Layered Redundancy in Tough Conditions',
    subtitle: 'Two-tier resilience built for warm Indian summers, dust, and cramped workshops.',
    hotspotId: 'bimetallic',
    keyMetrics: [
      { label: 'Tier 1', value: 'Smart Relay Cutoff' },
      { label: 'Tier 2', value: '60°C Bi-Metallic' },
      { label: 'Environment', value: 'High Heat & Dust' },
    ],
    paragraphs: [
      'Layered redundancy is another standout benefit of this approach. In safety engineering, depending on just one mechanism is risky because any single relay, circuit, or control path could theoretically stick or fail under stress.',
      'B.A.T.S.H.I.E.L.D. is structured around complementary protection—combining smart automated relay cutoff with a separate 60°C bi-metallic physical fail-safe backup—so safety does not hang by a single thread. That two-tier mindset gives the design stronger resilience in tough, real-world environments like warm Indian summers, dusty workshops, and tight indoor storage areas.',
    ],
  },
  {
    id: 'practicality',
    part: 'advantages',
    partLabel: 'Key Advantages for Everyday Safety and Practical Use',
    number: '08',
    title: 'Practicality and Accessibility',
    subtitle: 'Compact, approachable hardware avoiding costly proprietary lock-in.',
    hotspotId: 'telemetry',
    keyMetrics: [
      { label: 'Form Factor', value: 'Compact Enclosure' },
      { label: 'Components', value: 'Accessible Core' },
      { label: 'Scalability', value: 'Prototype to Field' },
    ],
    paragraphs: [
      'Practicality and accessibility round out the project\'s advantages. Advanced industrial battery systems are often expensive, complex, or locked inside proprietary ecosystems that are out of reach for everyday e-rickshaw operators and household inverter users.',
      'Built around a compact set of accessible core hardware components and supporting resistors alongside clear telemetry, B.A.T.S.H.I.E.L.D. shows how meaningful hazard prevention can scale naturally from a prototype demonstration to real-world utility without overcomplicated machinery.',
    ],
  },
  {
    id: 'impact',
    part: 'advantages',
    partLabel: 'Key Advantages for Everyday Safety and Practical Use',
    number: '09',
    title: 'Broader Real-World Impact',
    subtitle: 'Protecting livelihoods, homes, and everyday trust in electric mobility.',
    hotspotId: 'battery',
    keyMetrics: [
      { label: 'Protects', value: 'Lives & Livelihoods' },
      { label: 'Supports', value: 'Clean Mobility' },
      { label: 'Core Pillars', value: 'Prevent · Backup · View' },
    ],
    paragraphs: [
      'Finally, presenting the solution in a clear, structured narrative helps people see the bigger picture beyond just a collection of parts. A battery is not an isolated object sitting in a vacuum; it sits next to vehicles, homes, stored goods, and human lives.',
      'When charging becomes safer, cleaner, and better supervised, the benefits ripple outward—protecting livelihoods, reducing property loss, and making electric mobility and backup power more trustworthy for everyone. B.A.T.S.H.I.E.L.D. brings together prevention, redundancy, and clear monitoring into a cohesive safety vision built for real-world conditions.',
    ],
  },
];

export const SUGGESTED_JUDGE_QUESTIONS = [
  'Why combine an active relay cutoff with a separate 60°C bi-metallic thermal switch?',
  'How does B.A.T.S.H.I.E.L.D. catch battery faults earlier than a standard Toto or inverter charger?',
  'Why are pull-up and voltage-divider resistors included in the sensing hardware?',
  'What stays private in this showcase versus what is shared with operators and judges?',
];
