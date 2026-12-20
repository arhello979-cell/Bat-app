export type PillarCategory = 'HOW IT SOLVES RISKS' | 'KEY ADVANTAGES' | 'CREDITS';

export interface SolutionPillar {
  id: number;
  cardNumber: string;
  partLabel: string;
  category: PillarCategory;
  heading: string;
  body: string;
  creditsMeta?: {
    creators: string;
    project: string;
    event: string;
  };
}

export const SOLUTION_PILLARS: SolutionPillar[] = [
  {
    id: 1,
    cardNumber: '01 / 10',
    partLabel: 'Part 1: How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    category: 'HOW IT SOLVES RISKS',
    heading: 'Overnight Charging Hazards in Totos and Inverters',
    body: 'Every day across Indian towns and cities, thousands of e-rickshaws, commonly known as Totos, along with home backup inverters, are plugged in to charge for hours on end. Often that charging happens late at night inside narrow garages, shared courtyards, ground-floor rooms, or spaces tucked right below where people sleep. When a battery is left connected without smart supervision, small electrical or thermal problems can build up quietly until they become sudden, life-threatening emergencies. B.A.T.S.H.I.E.L.D. was created to change that pattern by turning passive, unmonitored charging into a guarded process that watches for danger early and steps in before a fault escalates into a fire or explosion.',
  },
  {
    id: 2,
    cardNumber: '02 / 10',
    partLabel: 'Part 1: How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    category: 'HOW IT SOLVES RISKS',
    heading: 'Continuous Multi-Signal Sensing',
    body: 'At the heart of the system is continuous, multi-signal awareness built around practical sensing hardware. Standard charging setups typically treat a battery as a simple container that just needs power until someone remembers to unplug it or until basic charger behavior stops. That leaves huge blind spots when a cell ages unevenly, a charger behaves erratically, heat accumulates in a cramped room, or internal pressure starts building. Instead of waiting for visible smoke or extreme damage, B.A.T.S.H.I.E.L.D. brings together temperature sensing, current monitoring, gas detection, and physical stress sensing—supported by signal-conditioning components like pull-up and voltage-divider resistors for clean, stable readings—so warning signs are caught while there is still time to intervene safely.',
  },
  {
    id: 3,
    cardNumber: '03 / 10',
    partLabel: 'Part 1: How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    category: 'HOW IT SOLVES RISKS',
    heading: 'Active Cutoff and Independent Thermal Fail-Safe',
    body: 'Equally important is how the system responds when trouble begins. Early detection only matters if something decisive happens as a result, especially when drivers or family members are asleep and cannot react immediately. B.A.T.S.H.I.E.L.D. pairs active relay-based power cutoff with an independent physical 60°C normally closed bi-metallic thermal switch fail-safe layer. By combining controlled power interruption with a standalone mechanical safeguard, the architecture avoids relying on a single component or single point of failure. Even if one layer encounters an unexpected fault, another layer stands ready to help stop dangerous energy flow and protect the surrounding space.',
  },
  {
    id: 4,
    cardNumber: '04 / 10',
    partLabel: 'Part 1: How B.A.T.S.H.I.E.L.D. Solves Overnight Charging Risks',
    category: 'HOW IT SOLVES RISKS',
    heading: 'Clear Telemetry and Privacy Boundaries',
    body: 'Visibility and clarity also shape the overall solution. Alongside its physical protection role, the project connects to a dedicated desktop telemetry view that presents battery status clearly rather than hiding everything behind guesswork. At the same time, the showcase website explains the mission, real-world context, and visual journey in plain, accessible language so judges, peers, and everyday readers can immediately understand why proactive battery protection matters. Throughout every part of this explanation, B.A.T.S.H.I.E.L.D. shares high-level hardware concepts and protective outcomes while keeping internal decision logic, exact software thresholds, and implementation code private.',
  },
  {
    id: 5,
    cardNumber: '05 / 10',
    partLabel: 'Part 2: Key Advantages for Everyday Safety and Practical Use',
    category: 'KEY ADVANTAGES',
    heading: 'Overnight Peace of Mind',
    body: 'One of the biggest advantages of B.A.T.S.H.I.E.L.D. is peace of mind during unattended and overnight charging. Many real-world incidents happen during the quietest hours of the night, when people are resting nearby and small abnormalities go unnoticed for too long. By keeping watch continuously and enforcing automatic protection without needing someone awake with a flashlight or multimeter, the system directly targets the exact window where human reaction time is slowest. For families living near charging points and Toto drivers who depend on overnight charging to earn their livelihood the next morning, that around-the-clock protection makes a meaningful practical difference.',
  },
  {
    id: 6,
    cardNumber: '06 / 10',
    partLabel: 'Part 2: Key Advantages for Everyday Safety and Practical Use',
    category: 'KEY ADVANTAGES',
    heading: 'Earlier, Multi-Parameter Warning',
    body: 'Another major strength is earlier, broader warning compared with conventional setups. A battery rarely fails out of nowhere without leaving subtle clues first, whether through rising temperatures, changing electrical behavior, gas release, or physical casing stress. By looking across multiple dimensions of battery health rather than a single narrow trigger, B.A.T.S.H.I.E.L.D. is designed to spot developing trouble sooner. Catching problems early buys valuable margin—giving the system time to cut power and alert users well before thermal runaway or a violent rupture can occur.',
  },
  {
    id: 7,
    cardNumber: '07 / 10',
    partLabel: 'Part 2: Key Advantages for Everyday Safety and Practical Use',
    category: 'KEY ADVANTAGES',
    heading: 'Layered Redundancy in Tough Conditions',
    body: 'Layered redundancy is another standout benefit of this approach. In safety engineering, depending on just one mechanism is risky because any single relay, circuit, or control path could theoretically stick or fail under stress. B.A.T.S.H.I.E.L.D. is structured around complementary protection—combining smart automated relay cutoff with a separate 60°C bi-metallic physical fail-safe backup—so safety does not hang by a single thread. That two-tier mindset gives the design stronger resilience in tough, real-world environments like warm Indian summers, dusty workshops, and tight indoor storage areas.',
  },
  {
    id: 8,
    cardNumber: '08 / 10',
    partLabel: 'Part 2: Key Advantages for Everyday Safety and Practical Use',
    category: 'KEY ADVANTAGES',
    heading: 'Practicality and Accessibility',
    body: "Practicality and accessibility round out the project's advantages. Advanced industrial battery systems are often expensive, complex, or locked inside proprietary ecosystems that are out of reach for everyday e-rickshaw operators and household inverter users. Built around a compact set of accessible core hardware components and supporting resistors alongside clear telemetry, B.A.T.S.H.I.E.L.D. shows how meaningful hazard prevention can scale naturally from a prototype demonstration to real-world utility without overcomplicated machinery.",
  },
  {
    id: 9,
    cardNumber: '09 / 10',
    partLabel: 'Part 2: Key Advantages for Everyday Safety and Practical Use',
    category: 'KEY ADVANTAGES',
    heading: 'Broader Real-World Impact',
    body: 'Finally, presenting the solution in a clear, structured narrative helps people see the bigger picture beyond just a collection of parts. A battery is not an isolated object sitting in a vacuum; it sits next to vehicles, homes, stored goods, and human lives. When charging becomes safer, cleaner, and better supervised, the benefits ripple outward—protecting livelihoods, reducing property loss, and making electric mobility and backup power more trustworthy for everyone. B.A.T.S.H.I.E.L.D. brings together prevention, redundancy, and clear monitoring into a cohesive safety vision built for real-world conditions.',
  },
  {
    id: 10,
    cardNumber: '10 / 10',
    partLabel: 'Credits · Project BatShield / B.A.T.S.H.I.E.L.D.',
    category: 'CREDITS',
    heading: 'Project BatShield — Credits & Attribution',
    body: 'Conceived, engineered, and built by Priyangshu Mahato & Aritra Gupta for Project BatShield / B.A.T.S.H.I.E.L.D. (Science Festival & Fair 2026–27 · Battery Safety & Disaster Prevention) to make overnight e-rickshaw and home inverter battery charging measurably safer for everyday communities.',
    creditsMeta: {
      creators: 'Priyangshu Mahato & Aritra Gupta',
      project: 'Project BatShield / B.A.T.S.H.I.E.L.D.',
      event: 'Science Fair 2026–27 · Battery Safety & Disaster Prevention',
    },
  },
];
