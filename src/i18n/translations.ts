export type SupportedLang = 'en' | 'bn' | 'hi';

export interface LanguageOption {
  code: SupportedLang;
  label: string;
  nativeLabel: string;
}

export const LANG_STORAGE_KEY = 'batshield_lang';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export interface LocalizedHotspot {
  title: string;
  subtitle: string;
  detail: string;
  problemSummary?: string;
  incidentSummary?: string;
  decisions?: string[];
  sourceLabel?: string;
}

export interface LocalizedPillar {
  heading: string;
  body: string;
  creditsMeta?: {
    creators: string;
    project: string;
    event: string;
  };
}

export type CanonicalCategoryKey = 'HOW IT SOLVES RISKS' | 'KEY ADVANTAGES' | 'CREDITS';

export interface TranslationBundle {
  pageTitle: string;
  loaderAria: string;
  langSwitcherAria: string;
  stage1: {
    tagline: string;
    canvasAria: string;
    fallbackAlt: string;
  };
  stage2: {
    question: string;
    scrollCue: string;
    ariaLabel: string;
  };
  stage3: {
    ariaLabel: string;
    fallbackAlt: string;
    controlsShow: string;
    controlsHide: string;
    controlsToggleTitle: string;
    presetsGroupAria: string;
    autoRotateOn: string;
    autoRotateOff: string;
    resetView: string;
    closeHotspotAria: string;
    problemSummary: string;
    incidentSummary: string;
    recommendedDecisions: string;
    source: string;
    defaultNewsLabel: string;
    enterPortal: string;
    swipeOrScrollPortal: string;
    presets: Record<string, string>;
    hotspots: Record<string, LocalizedHotspot>;
  };
  stage4: {
    sectionAria: string;
    viewportAria: string;
    aligning: string;
    dwellingTemplate: string;
    paused: string;
    replayPortal: string;
    skipToStage: string;
    replayPortalAria: string;
    skipToStageAria: string;
    coreBadge: string;
    shieldLeftAlt: string;
    shieldRightAlt: string;
    scrollToEnter: string;
    armedCue: string;
    solutionStageAria: string;
  };
  stage5: {
    architectureLabel: string;
    part1: string;
    part2: string;
    part3: string;
    title: string;
    carouselAria: string;
    prevPillarAria: string;
    nextPillarAria: string;
    pillarNavAria: string;
    goToPillarTemplate: string;
    footerHintTemplate: string;
    creatorsLabel: string;
    projectLabel: string;
    showcaseLabel: string;
    categories: Record<CanonicalCategoryKey, string>;
    pillars: Record<number, LocalizedPillar>;
  };
}

export const TRANSLATIONS: Record<SupportedLang, TranslationBundle> = {
  en: {
    pageTitle: 'PROJECT B.A.T.S.H.I.E.L.D. · Science Festival 2026–27',
    loaderAria: 'Preparing BatShield experience',
    langSwitcherAria: 'Select display language',
    stage1: {
      tagline: 'Overnight Battery Safety & Early Warning',
      canvasAria: 'Interactive 360-degree hazard awareness and ancient canyon panorama',
      fallbackAlt: 'Toto battery fire hazard awareness scene showing devastated family and burnt E-rickshaw',
    },
    stage2: {
      question: 'Is your battery setup actually safe overnight?',
      scrollCue: 'Scroll down ↓',
      ariaLabel: 'Stage 2: Space and time-travel warp transition',
    },
    stage3: {
      ariaLabel: '360-degree interactive 3D showcase',
      fallbackAlt: 'B.A.T.S.H.I.E.L.D. Core 3D showcase',
      controlsShow: 'Show Controls',
      controlsHide: 'Hide Controls',
      controlsToggleTitle: 'Toggle viewer controls (Shortcut: H)',
      presetsGroupAria: '360 viewpoint presets',
      autoRotateOn: 'Auto Rotate: On',
      autoRotateOff: 'Auto Rotate: Off',
      resetView: 'Reset View',
      closeHotspotAria: 'Close hotspot details',
      problemSummary: 'Problem Summary',
      incidentSummary: 'Incident Summary',
      recommendedDecisions: 'Recommended Safety Decisions',
      source: 'Source',
      defaultNewsLabel: 'Read News Report',
      enterPortal: 'Enter B.A.T.S.H.I.E.L.D. Core Portal',
      swipeOrScrollPortal: 'Or swipe / scroll down to split open the shield',
      presets: {
        techfest: '1. Techfest Hall',
        toto: '2. Toto Hazard',
        'toto-raghubir': '3. ToTo Battery Blast',
        'toto-running': '4. ToTo Battery Blast While Running',
        inverter: '5. Inverter Blast',
        shield: '6. B.A.T.S.H.I.E.L.D.',
        sky: '7. Techfest Sky',
      },
      hotspots: {
        'hs-techfest-hall': {
          title: 'Science & Techfest 2026–27',
          subtitle: 'Combined Exhibition Showcase',
          detail:
            'Unified Techfest pavilion bringing together real-world Toto & Inverter battery hazards alongside the non-invasive B.A.T.S.H.I.E.L.D. protective dome.',
        },
        'hs-toto-risk': {
          title: 'Toto Battery Blast',
          subtitle: 'E-Rickshaw Charging Fire Risk',
          detail:
            'Unregulated e-rickshaw charging setups often rely on cheap lead-acid batteries, poor-tolerance chargers, and loose wiring without internal protection.',
          problemSummary:
            'Unregulated e-rickshaw charging setups often rely on cheap lead-acid batteries, poor-tolerance chargers, and loose wiring without internal protection, creating severe overnight overheating, gas buildup, and short-circuit fire hazards. B.A.T.S.H.I.E.L.D. solves this with an external, non-invasive multi-sensor layer that detects early thermal, gas, and electrical anomalies, triggers immediate warnings, and automatically cuts off charging power before catastrophic fires erupt.',
          incidentSummary:
            'A 4 am short-circuit fire at an illegal, unventilated Vishwas Nagar e-rickshaw charging unit in East Delhi killed four sleeping drivers and injured two, fueled by wet lead-acid batteries and dangling wires.',
          decisions: [
            'Separate sleeping quarters from battery charging bays and enforce cross-ventilation.',
            'Eliminate dangling wires and substandard chargers; use properly rated breakers and insulated terminals.',
            'Deploy B.A.T.S.H.I.E.L.D. external thermal, gas, and electrical anomaly monitoring with automatic overnight cutoff.',
          ],
          sourceLabel: 'The Indian Express Report',
        },
        'hs-toto-raghubir': {
          title: 'ToTo Battery Blast',
          subtitle: 'Raghubir Nagar Residential Fire Risk',
          detail:
            'Charging e-rickshaw batteries inside residential or storage spaces in crowded neighborhoods creates severe fire and blast hazards when thermal buildup or electrical faults go unmonitored.',
          problemSummary:
            'Charging e-rickshaw batteries inside residential or storage spaces in crowded neighborhoods creates severe fire and blast hazards when thermal buildup or electrical faults go unmonitored. B.A.T.S.H.I.E.L.D. addresses this with a non-invasive external safety layer that detects early warning signs, triggers alerts, and cuts charging power before a battery explodes.',
          incidentSummary:
            "An early-morning e-rickshaw battery explosion in West Delhi's Raghubir Nagar sparked a building fire that killed a 17-year-old and a 38-year-old man, highlighting unsafe residential charging risks.",
          decisions: [
            'Prohibit overnight e-rickshaw battery charging inside enclosed residential hallways, stairwells, or ground-floor living rooms.',
            'Use dedicated outdoor or fire-isolated ventilated charging zones equipped with MCB/RCCB surge protection.',
            'Install B.A.T.S.H.I.E.L.D. non-invasive thermal, gas, and electrical cutoff monitoring to halt charging before blast escalation.',
          ],
          sourceLabel: 'The New Indian Express Report',
        },
        'hs-toto-running': {
          title: 'ToTo Battery Blast While Running',
          subtitle: 'In-Motion Multi-Battery Fault Risk',
          detail:
            'Unmonitored multi-battery packs in e-rickshaws can suffer sudden internal faults, thermal buildup, or gas accumulation during operation without prior warning to the driver.',
          problemSummary:
            'Unmonitored multi-battery packs in e-rickshaws can suffer sudden internal faults, thermal buildup, or gas accumulation during operation without prior warning to the driver. B.A.T.S.H.I.E.L.D. provides non-invasive external observation, early danger alerts, and automatic protection to detect abnormal battery behavior before a catastrophic blast occurs.',
          incidentSummary:
            'A moving e-rickshaw exploded in English Bazar, Malda, killing its 26-year-old driver, with preliminary findings pointing to two of its four batteries exploding.',
          decisions: [
            'Continuously monitor all four battery modules during live driving for sudden thermal spikes, swelling pressure, or hydrogen gas venting.',
            'Never mix old, damaged, or mismatched batteries in a series bank, and check under-seat vents for trapped gas.',
            'Equip the e-rickshaw with B.A.T.S.H.I.E.L.D. real-time driver alerts and an automatic high-current disconnect to stop power flow before an explosion.',
          ],
          sourceLabel: 'The Times of India Report',
        },
        'hs-inverter-risk': {
          title: 'Inverter Battery Blast',
          subtitle: 'Indoor Fire & Explosion Risk',
          detail:
            'Home inverters and batteries face deadly fire and explosion risks from poor maintenance, overloading, low water levels, faulty wiring, and poor ventilation.',
          problemSummary:
            'Home inverters and batteries face deadly fire and explosion risks from poor maintenance, overloading, low water levels, faulty wiring, and poor ventilation. Because household batteries often lack continuous external safety oversight, overheating and gas buildup can escalate unnoticed. B.A.T.S.H.I.E.L.D. addresses this gap with non-invasive multi-parameter monitoring, early warnings, automatic cutoff protection, and a companion health dashboard.',
          incidentSummary:
            'An early-morning inverter and battery explosion in Delhi sparked a house fire—linked to poor maintenance, overloading, and wiring/ventilation lapses—trapping a family of four in heavy smoke with fatal results.',
          decisions: [
            'Install inverter and battery units in well-ventilated spaces away from bedrooms and exits.',
            'Maintain distilled water levels, inspect wiring joints, and avoid circuit overloading.',
            'Add continuous external thermal, hydrogen gas, and automatic cutoff protection.',
          ],
          sourceLabel: 'India TV News Report (June 26, 2024)',
        },
        'hs-shield-core': {
          title: 'B.A.T.S.H.I.E.L.D. Core',
          subtitle: 'RoT dT/dt · MQ-8 · FSR · ESP32 · 60°C Cutoff',
          detail:
            'Non-invasive external protection bridging e-rickshaws and home inverter packs with multi-sensor observation and an independent 60°C mechanical fail-safe cutoff.',
        },
      },
    },
    stage4: {
      sectionAria: 'Continuous 5-Stage B.A.T.S.H.I.E.L.D. Experience Bridge',
      viewportAria: 'B.A.T.S.H.I.E.L.D. Continuous 3D Experience',
      aligning: 'Centering on B.A.T.S.H.I.E.L.D. Core...',
      dwellingTemplate: 'Keep scrolling down to open Core Portal · {seconds}s',
      paused: 'Paused — keep scrolling down to open Core Portal',
      replayPortal: 'Replay Portal',
      skipToStage: 'Skip to Stage',
      replayPortalAria: 'Replay Shield Portal Transition',
      skipToStageAria: 'Skip to 3D Solution Stage',
      coreBadge: 'B.A.T.S.H.I.E.L.D. Core',
      shieldLeftAlt: 'B.A.T.S.H.I.E.L.D. Core Shield Left Half',
      shieldRightAlt: 'B.A.T.S.H.I.E.L.D. Core Shield Right Half',
      scrollToEnter: 'Scroll down to enter the shield',
      armedCue: 'Scroll down ↓',
      solutionStageAria: '3D Solution Stage',
    },
    stage5: {
      architectureLabel: 'B.A.T.S.H.I.E.L.D. Architecture',
      part1: 'Part 1 · Risk Mitigation',
      part2: 'Part 2 · Core Advantages',
      part3: 'Part 3 · Project Credits',
      title: 'Solution & Protection Pillars',
      carouselAria: 'B.A.T.S.H.I.E.L.D. Solution and Advantages 3D Monolith Carousel',
      prevPillarAria: 'Previous pillar',
      nextPillarAria: 'Next pillar',
      pillarNavAria: 'Pillar navigation',
      goToPillarTemplate: 'Go to pillar {id}: {heading}',
      footerHintTemplate: 'Swipe, drag, click side monoliths, or use arrow keys to explore all {total} pillars',
      creatorsLabel: 'Creators',
      projectLabel: 'Project',
      showcaseLabel: 'Showcase',
      categories: {
        'HOW IT SOLVES RISKS': 'HOW IT SOLVES RISKS',
        'KEY ADVANTAGES': 'KEY ADVANTAGES',
        CREDITS: 'CREDITS',
      },
      pillars: {
        1: {
          heading: 'Overnight Charging Hazards in Totos and Inverters',
          body: 'Every day across Indian towns and cities, thousands of e-rickshaws, commonly known as Totos, along with home backup inverters, are plugged in to charge for hours on end. Often that charging happens late at night inside narrow garages, shared courtyards, ground-floor rooms, or spaces tucked right below where people sleep. When a battery is left connected without smart supervision, small electrical or thermal problems can build up quietly until they become sudden, life-threatening emergencies. B.A.T.S.H.I.E.L.D. was created to change that pattern by turning passive, unmonitored charging into a guarded process that watches for danger early and steps in before a fault escalates into a fire or explosion.',
        },
        2: {
          heading: 'Continuous Multi-Signal Sensing',
          body: 'At the heart of the system is continuous, multi-signal awareness built around practical sensing hardware. Standard charging setups typically treat a battery as a simple container that just needs power until someone remembers to unplug it or until basic charger behavior stops. That leaves huge blind spots when a cell ages unevenly, a charger behaves erratically, heat accumulates in a cramped room, or internal pressure starts building. Instead of waiting for visible smoke or extreme damage, B.A.T.S.H.I.E.L.D. brings together temperature sensing, current monitoring, gas detection, and physical stress sensing—supported by signal-conditioning components like pull-up and voltage-divider resistors for clean, stable readings—so warning signs are caught while there is still time to intervene safely.',
        },
        3: {
          heading: 'Active Cutoff and Independent Thermal Fail-Safe',
          body: 'Equally important is how the system responds when trouble begins. Early detection only matters if something decisive happens as a result, especially when drivers or family members are asleep and cannot react immediately. B.A.T.S.H.I.E.L.D. pairs active relay-based power cutoff with an independent physical 60°C normally closed bi-metallic thermal switch fail-safe layer. By combining controlled power interruption with a standalone mechanical safeguard, the architecture avoids relying on a single component or single point of failure. Even if one layer encounters an unexpected fault, another layer stands ready to help stop dangerous energy flow and protect the surrounding space.',
        },
        4: {
          heading: 'Clear Telemetry and Privacy Boundaries',
          body: 'Visibility and clarity also shape the overall solution. Alongside its physical protection role, the project connects to a dedicated desktop telemetry view that presents battery status clearly rather than hiding everything behind guesswork. At the same time, the showcase website explains the mission, real-world context, and visual journey in plain, accessible language so judges, peers, and everyday readers can immediately understand why proactive battery protection matters. Throughout every part of this explanation, B.A.T.S.H.I.E.L.D. shares high-level hardware concepts and protective outcomes while keeping internal decision logic, exact software thresholds, and implementation code private.',
        },
        5: {
          heading: 'Overnight Peace of Mind',
          body: 'One of the biggest advantages of B.A.T.S.H.I.E.L.D. is peace of mind during unattended and overnight charging. Many real-world incidents happen during the quietest hours of the night, when people are resting nearby and small abnormalities go unnoticed for too long. By keeping watch continuously and enforcing automatic protection without needing someone awake with a flashlight or multimeter, the system directly targets the exact window where human reaction time is slowest. For families living near charging points and Toto drivers who depend on overnight charging to earn their livelihood the next morning, that around-the-clock protection makes a meaningful practical difference.',
        },
        6: {
          heading: 'Earlier, Multi-Parameter Warning',
          body: 'Another major strength is earlier, broader warning compared with conventional setups. A battery rarely fails out of nowhere without leaving subtle clues first, whether through rising temperatures, changing electrical behavior, gas release, or physical casing stress. By looking across multiple dimensions of battery health rather than a single narrow trigger, B.A.T.S.H.I.E.L.D. is designed to spot developing trouble sooner. Catching problems early buys valuable margin—giving the system time to cut power and alert users well before thermal runaway or a violent rupture can occur.',
        },
        7: {
          heading: 'Layered Redundancy in Tough Conditions',
          body: 'Layered redundancy is another standout benefit of this approach. In safety engineering, depending on just one mechanism is risky because any single relay, circuit, or control path could theoretically stick or fail under stress. B.A.T.S.H.I.E.L.D. is structured around complementary protection—combining smart automated relay cutoff with a separate 60°C bi-metallic physical fail-safe backup—so safety does not hang by a single thread. That two-tier mindset gives the design stronger resilience in tough, real-world environments like warm Indian summers, dusty workshops, and tight indoor storage areas.',
        },
        8: {
          heading: 'Practicality and Accessibility',
          body: "Practicality and accessibility round out the project's advantages. Advanced industrial battery systems are often expensive, complex, or locked inside proprietary ecosystems that are out of reach for everyday e-rickshaw operators and household inverter users. Built around a compact set of accessible core hardware components and supporting resistors alongside clear telemetry, B.A.T.S.H.I.E.L.D. shows how meaningful hazard prevention can scale naturally from a prototype demonstration to real-world utility without overcomplicated machinery.",
        },
        9: {
          heading: 'Broader Real-World Impact',
          body: 'Finally, presenting the solution in a clear, structured narrative helps people see the bigger picture beyond just a collection of parts. A battery is not an isolated object sitting in a vacuum; it sits next to vehicles, homes, stored goods, and human lives. When charging becomes safer, cleaner, and better supervised, the benefits ripple outward—protecting livelihoods, reducing property loss, and making electric mobility and backup power more trustworthy for everyone. B.A.T.S.H.I.E.L.D. brings together prevention, redundancy, and clear monitoring into a cohesive safety vision built for real-world conditions.',
        },
        10: {
          heading: 'Project BatShield — Credits & Attribution',
          body: 'Conceived, engineered, and built by Priyangshu Mahato & Aritra Gupta for Project BatShield / B.A.T.S.H.I.E.L.D. (Science Festival & Fair 2026–27 · Battery Safety & Disaster Prevention) to make overnight e-rickshaw and home inverter battery charging measurably safer for everyday communities.',
          creditsMeta: {
            creators: 'Priyangshu Mahato & Aritra Gupta',
            project: 'Project BatShield / B.A.T.S.H.I.E.L.D.',
            event: 'Science Fair 2026–27 · Battery Safety & Disaster Prevention',
          },
        },
      },
    },
  },

  bn: {
    pageTitle: 'PROJECT B.A.T.S.H.I.E.L.D. · বিজ্ঞান উৎসব ২০২৬–২৭',
    loaderAria: 'BatShield অভিজ্ঞতা প্রস্তুত হচ্ছে',
    langSwitcherAria: 'ভাষা নির্বাচন করুন',
    stage1: {
      tagline: 'রাতের ব্যাটারি সুরক্ষা ও আগাম সতর্কীকরণ',
      canvasAria: 'ইন্টারেক্টিভ ৩৬০-ডিগ্রি ঝুঁকি সচেতনতা ও প্যানোরামা দৃশ্য',
      fallbackAlt: 'টোটো ব্যাটারি অগ্নিকাণ্ডের ঝুঁকি সচেতনতা দৃশ্য',
    },
    stage2: {
      question: 'আপনার ব্যাটারি চার্জিং ব্যবস্থা কি সত্যিই রাতে নিরাপদ?',
      scrollCue: 'নিচে স্ক্রোল করুন ↓',
      ariaLabel: 'ধাপ ২: মহাকাশ ও সময়-ভ্রমণ ওয়ার্প রূপান্তর',
    },
    stage3: {
      ariaLabel: '৩৬০-ডিগ্রি ইন্টারেক্টিভ থ্রিডি প্রদর্শনী',
      fallbackAlt: 'B.A.T.S.H.I.E.L.D. কোর থ্রিডি প্রদর্শনী',
      controlsShow: 'নিয়ন্ত্রণ দেখান',
      controlsHide: 'নিয়ন্ত্রণ লুকান',
      controlsToggleTitle: 'নিয়ন্ত্রণ প্যানেল টগল করুন (শর্টকাট: H)',
      presetsGroupAria: '৩৬০ ভিউপয়েন্ট প্রিসেট',
      autoRotateOn: 'স্বয়ংক্রিয় ঘোরা: চালু',
      autoRotateOff: 'স্বয়ংক্রিয় ঘোরা: বন্ধ',
      resetView: 'ভিউ রিসেট',
      closeHotspotAria: 'বিস্তারিত বন্ধ করুন',
      problemSummary: 'সমস্যার সারসংক্ষেপ',
      incidentSummary: 'দুর্ঘটনার বিবরণ',
      recommendedDecisions: 'প্রস্তাবিত সুরক্ষা পদক্ষেপ',
      source: 'তথ্যসূত্র',
      defaultNewsLabel: 'সংবাদ প্রতিবেদন পড়ুন',
      enterPortal: 'B.A.T.S.H.I.E.L.D. কোর পোর্টালে প্রবেশ করুন',
      swipeOrScrollPortal: 'অথবা শিল্ড খুলতে নিচে স্ক্রোল / সোয়াইপ করুন',
      presets: {
        techfest: '১. টেকফেস্ট হল',
        toto: '২. টোটো ঝুঁকি',
        'toto-raghubir': '৩. টোটো ব্যাটারি বিস্ফোরণ',
        'toto-running': '৪. চলন্ত অবস্থায় টোটো বিস্ফোরণ',
        inverter: '৫. ইনভার্টার বিস্ফোরণ',
        shield: '৬. B.A.T.S.H.I.E.L.D.',
        sky: '৭. টেকফেস্ট আকাশ',
      },
      hotspots: {
        'hs-techfest-hall': {
          title: 'বিজ্ঞান ও টেকফেস্ট ২০২৬–২৭',
          subtitle: 'সম্মিলিত প্রদর্শনী প্যাভিলিয়ন',
          detail:
            'বাস্তব টোটো ও ইনভার্টার ব্যাটারি দুর্ঘটনার ঝুঁকি এবং নন-ইনভেসিভ B.A.T.S.H.I.E.L.D. সুরক্ষা ডোমকে একত্রিত করা সমন্বিত প্রদর্শনী।',
        },
        'hs-toto-risk': {
          title: 'টোটো ব্যাটারি বিস্ফোরণ',
          subtitle: 'ই-রিকশা চার্জিংয়ে অগ্নিকাণ্ডের ঝুঁকি',
          detail:
            'অনিয়ন্ত্রিত ই-রিকশা চার্জিং ব্যবস্থায় প্রায়ই নিম্নমানের লেড-অ্যাসিড ব্যাটারি, দুর্বল চার্জার এবং খোলা তার ব্যবহার করা হয়, যেখানে কোনো অভ্যন্তরীণ সুরক্ষা থাকে না।',
          problemSummary:
            'অনিয়ন্ত্রিত ই-রিকশা চার্জিং ইউনিটে নিম্নমানের ব্যাটারি ও ত্রুটিপূর্ণ তারের কারণে রাতে অতিরিক্ত তাপ, গ্যাস জমা এবং শর্ট-সার্কিটের ফলে মারাত্মক আগুন লাগতে পারে। B.A.T.S.H.I.E.L.D. একটি বাহ্যিক, নন-ইনভেসিভ মাল্টি-সেন্সর স্তরের মাধ্যমে তাপ, গ্যাস ও বৈদ্যুতিক অসামঞ্জস্য আগেভাগে শনাক্ত করে, সতর্কবার্তা দেয় এবং বিপদ বড় হওয়ার আগেই স্বয়ংক্রিয়ভাবে চার্জিং বিদ্যুৎ বিচ্ছিন্ন করে।',
          incidentSummary:
            'পূর্ব দিল্লির বিশ্বাস নগরের একটি অবৈধ ও বাতাস চলাচলহীন ই-রিকশা চার্জিং ইউনিটে ভোর ৪টায় শর্ট-সার্কিট থেকে আগুন লেগে ঘুমন্ত চারজন চালক মারা যান এবং দুজন আহত হন।',
          decisions: [
            'ঘুমানোর জায়গা থেকে ব্যাটারি চার্জিংয়ের জায়গা আলাদা করুন এবং পর্যাপ্ত বায়ুচলাচল নিশ্চিত করুন।',
            'ঝুলন্ত তার ও নিম্নমানের চার্জার ব্যবহার বন্ধ করুন; সঠিক রেটিংয়ের ব্রেকার ও ইনসুলেটেড টার্মিনাল ব্যবহার করুন।',
            'রাতে স্বয়ংক্রিয় বিদ্যুৎ সংযোগ বিচ্ছিন্ন করার জন্য B.A.T.S.H.I.E.L.D. বাহ্যিক তাপ, গ্যাস ও বৈদ্যুতিক নজরদারি স্থাপন করুন।',
          ],
          sourceLabel: 'দ্য ইন্ডিয়ান এক্সপ্রেস প্রতিবেদন',
        },
        'hs-toto-raghubir': {
          title: 'টোটো ব্যাটারি বিস্ফোরণ',
          subtitle: 'রঘুবীর নগর আবাসিক অগ্নিকাণ্ডের ঝুঁকি',
          detail:
            'ঘনবসতিপূর্ণ এলাকার বসতবাড়ি বা স্টোরেজ রুমে ই-রিকশার ব্যাটারি চার্জ করলে তাপ বৃদ্ধি বা বৈদ্যুতিক ত্রুটি থেকে ভয়াবহ বিস্ফোরণ ও অগ্নিকাণ্ড ঘটতে পারে।',
          problemSummary:
            'আবাসিক ঘরের ভেতরে নজরদারি ছাড়া ই-রিকশা ব্যাটারি চার্জ করা অত্যন্ত ঝুঁকিপূর্ণ। B.A.T.S.H.I.E.L.D. নন-ইনভেসিভ বাহ্যিক সুরক্ষা স্তরের মাধ্যমে প্রাথমিক বিপদসংকেত শনাক্ত করে, অ্যালার্ট দেয় এবং বিস্ফোরণের আগেই চার্জিং বিদ্যুৎ বন্ধ করে।',
          incidentSummary:
            'পশ্চিম দিল্লির রঘুবীর নগরে ভোররাতে ই-রিকশা ব্যাটারি বিস্ফোরণে ভবনে আগুন লেগে ১৭ বছর বয়সী এক কিশোর এবং ৩৮ বছর বয়সী এক ব্যক্তির মৃত্যু হয়।',
          decisions: [
            'বসতবাড়ির বন্ধ করিডোর, সিঁড়ির নিচ বা নিচতলার শোবার ঘরে রাতে ব্যাটারি চার্জিং নিষিদ্ধ করুন।',
            'MCB/RCCB সুরক্ষাসহ আলাদা, খোলামেলা ও অগ্নিনিরাপদ চার্জিং জোন ব্যবহার করুন।',
            'বিস্ফোরণের আগেই চার্জিং থামাতে B.A.T.S.H.I.E.L.D. তাপ, গ্যাস ও কাট-অফ মনিটরিং যুক্ত করুন।',
          ],
          sourceLabel: 'দ্য নিউ ইন্ডিয়ান এক্সপ্রেস প্রতিবেদন',
        },
        'hs-toto-running': {
          title: 'চলন্ত অবস্থায় টোটো ব্যাটারি বিস্ফোরণ',
          subtitle: 'যাত্রাকালে মাল্টি-ব্যাটারি ত্রুটির ঝুঁকি',
          detail:
            'নজরদারিহীন ই-রিকশার একাধিক ব্যাটারি প্যাকে চলার সময় হঠাৎ অভ্যন্তরীণ ত্রুটি, অতিরিক্ত তাপ বা গ্যাস জমে গিয়ে চালককে কোনো সতর্কতা না দিয়েই বিস্ফোরণ ঘটতে পারে।',
          problemSummary:
            'চলন্ত ই-রিকশায় ব্যাটারির তাপমাত্রা বা গ্যাস জমে যাওয়া আগে থেকে ধরা পড়ে না। B.A.T.S.H.I.E.L.D. বাহ্যিক পর্যবেক্ষণ, আগাম সতর্কতা এবং স্বয়ংক্রিয় সুরক্ষার মাধ্যমে দুর্ঘটনার আগেই অস্বাভাবিক আচরণ শনাক্ত করে।',
          incidentSummary:
            'মালদহের ইংরেজবাজারে একটি চলন্ত ই-রিকশা বিস্ফোরিত হয়ে ২৬ বছর বয়সী চালকের মৃত্যু হয়; প্রাথমিক তদন্তে চারটি ব্যাটারির মধ্যে দুটি বিস্ফোরিত হওয়ার ইঙ্গিত মেলে।',
          decisions: [
            'চলাকালীন সময়ে চারটি ব্যাটারির তাপমাত্রা বৃদ্ধি, ফুলে যাওয়া বা হাইড্রোজেন গ্যাস নির্গমন নিয়মিত পর্যবেক্ষণ করুন।',
            'পুরোনো, ক্ষতিগ্রস্ত বা অমিল ব্যাটারি একসাথে সিরিজে যুক্ত করবেন না এবং সিটের নিচে গ্যাস বের হওয়ার পথ পরিষ্কার রাখুন।',
            'বিস্ফোরণের আগেই বিদ্যুৎ প্রবাহ বন্ধ করতে B.A.T.S.H.I.E.L.D. রিয়েল-টাইম অ্যালার্ট ও স্বয়ংক্রিয় ডিসকানেক্ট যুক্ত করুন।',
          ],
          sourceLabel: 'দ্য টাইমস অফ ইন্ডিয়া প্রতিবেদন',
        },
        'hs-inverter-risk': {
          title: 'ইনভার্টার ব্যাটারি বিস্ফোরণ',
          subtitle: 'ঘরের ভেতরে আগুন ও বিস্ফোরণের ঝুঁকি',
          detail:
            'দুর্বল রক্ষণাবেক্ষণ, ওভারলোডিং, পানির স্তর কমে যাওয়া, ত্রুটিপূর্ণ তার এবং বাতাস চলাচলের অভাবে বাড়ির ইনভার্টার ও ব্যাটারিতে প্রাণঘাতী বিস্ফোরণ ঘটতে পারে।',
          problemSummary:
            'ঘরোয়া ইনভার্টার ব্যাটারিতে সাধারণত ধারাবাহিক বাহ্যিক সুরক্ষা নজরদারি থাকে না, ফলে অতিরিক্ত তাপ ও গ্যাস নীরবে জমতে থাকে। B.A.T.S.H.I.E.L.D. নন-ইনভেসিভ মাল্টি-প্যারামিটার পর্যবেক্ষণ, আগাম সতর্কতা, স্বয়ংক্রিয় কাট-অফ এবং হেলথ ড্যাশবোর্ডের মাধ্যমে এই ঝুঁকি দূর করে।',
          incidentSummary:
            'দিল্লিতে ভোররাতে ইনভার্টার ও ব্যাটারি বিস্ফোরণে একটি বাড়িতে আগুন ধরে যায় এবং ঘন ধোঁয়ায় আটকা পড়ে একই পরিবারের চারজনের মৃত্যু হয়।',
          decisions: [
            'শোবার ঘর ও বের হওয়ার পথ থেকে দূরে বাতাস চলাচলযুক্ত স্থানে ইনভার্টার ও ব্যাটারি স্থাপন করুন।',
            'নিয়মিত ডিস্টিল্ড ওয়াটারের স্তর পরীক্ষা করুন, তারের জয়েন্ট দেখুন এবং ওভারলোডিং এড়িয়ে চলুন।',
            'নিরবচ্ছিন্ন তাপ, হাইড্রোজেন গ্যাস শনাক্তকরণ ও স্বয়ংক্রিয় কাট-অফ সুরক্ষা যুক্ত করুন।',
          ],
          sourceLabel: 'ইন্ডিয়া টিভি নিউজ প্রতিবেদন (২৬ জুন, ২০২৪)',
        },
        'hs-shield-core': {
          title: 'B.A.T.S.H.I.E.L.D. কোর',
          subtitle: 'RoT dT/dt · MQ-8 · FSR · ESP32 · ৬০°C কাট-অফ',
          detail:
            'একাধিক সেন্সর পর্যবেক্ষণ এবং স্বতন্ত্র ৬০°C মেকানিক্যাল ফেইল-সেফ কাট-অফ সহ ই-রিকশা ও ঘরোয়া ইনভার্টার ব্যাটারির জন্য নন-ইনভেসিভ বাহ্যিক সুরক্ষা।',
        },
      },
    },
    stage4: {
      sectionAria: 'ধারাবাহিক ৫-ধাপের B.A.T.S.H.I.E.L.D. অভিজ্ঞতা সেতু',
      viewportAria: 'B.A.T.S.H.I.E.L.D. ধারাবাহিক থ্রিডি অভিজ্ঞতা',
      aligning: 'B.A.T.S.H.I.E.L.D. কোরে কেন্দ্রস্থ করা হচ্ছে...',
      dwellingTemplate: 'কোর পোর্টাল খুলতে নিচে স্ক্রোল করতে থাকুন · {seconds} সে.',
      paused: 'বিরতি — কোর পোর্টাল খুলতে নিচে স্ক্রোল করতে থাকুন',
      replayPortal: 'পোর্টাল আবার দেখুন',
      skipToStage: 'ধাপে যান',
      replayPortalAria: 'শিল্ড পোর্টাল রূপান্তর আবার দেখুন',
      skipToStageAria: 'থ্রিডি সমাধান ধাপে সরাসরি যান',
      coreBadge: 'B.A.T.S.H.I.E.L.D. কোর',
      shieldLeftAlt: 'B.A.T.S.H.I.E.L.D. কোর শিল্ডের বাম অংশ',
      shieldRightAlt: 'B.A.T.S.H.I.E.L.D. কোর শিল্ডের ডান অংশ',
      scrollToEnter: 'শিল্ডে প্রবেশ করতে নিচে স্ক্রোল করুন',
      armedCue: 'নিচে স্ক্রোল করুন ↓',
      solutionStageAria: 'থ্রিডি সমাধান ধাপ',
    },
    stage5: {
      architectureLabel: 'B.A.T.S.H.I.E.L.D. আর্কিটেকচার',
      part1: 'পর্ব ১ · ঝুঁকি প্রশমন',
      part2: 'পর্ব ২ · মূল সুবিধাসমূহ',
      part3: 'পর্ব ৩ · প্রকল্প পরিচিতি ও কৃতিত্ব',
      title: 'সমাধান ও সুরক্ষা স্তম্ভসমূহ',
      carouselAria: 'B.A.T.S.H.I.E.L.D. সমাধান ও সুবিধাসমূহের থ্রিডি ক্যারোসেল',
      prevPillarAria: 'আগের স্তম্ভ',
      nextPillarAria: 'পরবর্তী স্তম্ভ',
      pillarNavAria: 'স্তম্ভ নেভিগেশন',
      goToPillarTemplate: 'স্তম্ভ {id}-এ যান: {heading}',
      footerHintTemplate: 'সব {total}টি স্তম্ভ দেখতে সোয়াইপ, ড্র্যাগ, পাশের কার্ডে ক্লিক অথবা অ্যারো কী ব্যবহার করুন',
      creatorsLabel: 'নির্মাতা',
      projectLabel: 'প্রকল্প',
      showcaseLabel: 'প্রদর্শনী',
      categories: {
        'HOW IT SOLVES RISKS': 'কীভাবে ঝুঁকি কমায়',
        'KEY ADVANTAGES': 'মূল সুবিধাসমূহ',
        CREDITS: 'কৃতজ্ঞতা ও পরিচিতি',
      },
      pillars: {
        1: {
          heading: 'টোটো ও ইনভার্টারে রাতের চার্জিং ঝুঁকি',
          body: 'ভারতের শহর ও মফস্বলে প্রতিদিন হাজার হাজার ই-রিকশা বা টোটো এবং বাড়ির ব্যাকআপ ইনভার্টার ঘণ্টার পর ঘণ্টা চার্জে বসানো থাকে। প্রায়ই এই চার্জিং গভীর রাতে সরু গ্যারেজ, উঠোন, নিচতলার ঘর কিংবা শোবার ঘরের ঠিক নিচে চলে। স্মার্ট নজরদারি ছাড়া ব্যাটারি চার্জে রেখে দিলে ছোট বৈদ্যুতিক বা তাপজনিত সমস্যা নীরবে জমতে থাকে এবং হঠাৎ প্রাণঘাতী দুর্ঘটনায় রূপ নেয়। B.A.T.S.H.I.E.L.D. তৈরি করা হয়েছে সেই অনিয়ন্ত্রিত চার্জিংকে একটি সুরক্ষিত প্রক্রিয়ায় রূপান্তর করতে, যা আগেই বিপদ শনাক্ত করে আগুন বা বিস্ফোরণের আগেই ব্যবস্থা নেয়।',
        },
        2: {
          heading: 'নিরবচ্ছিন্ন মাল্টি-সিগন্যাল সেন্সিং',
          body: 'এই ব্যবস্থার মূল শক্তি হলো ব্যবহারিক সেন্সর হার্ডওয়্যার দিয়ে তৈরি ধারাবাহিক মাল্টি-সিগন্যাল নজরদারি। সাধারণ চার্জিং ব্যবস্থায় কেউ খুলে না দেওয়া পর্যন্ত ব্যাটারিকে শুধু একটি বিদ্যুৎ ধারক হিসেবে ধরে নেওয়া হয়, ফলে কোষ অসমভাবে পুরোনো হলে, চার্জার অস্থির হলে, তাপ জমলে বা অভ্যন্তরীণ চাপ বাড়লে কোনো সতর্কতা মেলে না। ধোঁয়া বা বড় ক্ষতির অপেক্ষা না করে B.A.T.S.H.I.E.L.D. তাপমাত্রা, কারেন্ট, গ্যাস ও ভৌত চাপ সেন্সরকে একত্রিত করে এবং পুল-আপ ও ভোল্টেজ-ডিভাইডার রেজিস্টরের মাধ্যমে স্থিতিশীল রিডিং নেয়—যাতে নিরাপদে ব্যবস্থা নেওয়ার আগেই সংকেত ধরা পড়ে।',
        },
        3: {
          heading: 'সক্রিয় কাট-অফ ও স্বতন্ত্র থার্মাল ফেইল-সেফ',
          body: 'বিপদ শুরু হলে সিস্টেম কীভাবে সাড়া দেয় তা-ও সমান গুরুত্বপূর্ণ। আগাম শনাক্তকরণ তখনই কার্যকর যখন চালক বা পরিবারের সদস্যরা ঘুমিয়ে থাকলেও স্বয়ংক্রিয়ভাবে সিদ্ধান্তমূলক ব্যবস্থা নেওয়া হয়। B.A.T.S.H.I.E.L.D. সক্রিয় রিলে-ভিত্তিক পাওয়ার কাট-অফের পাশাপাশি একটি স্বতন্ত্র ৬০°C নরমালি ক্লোজড বাই-মেটালিক থার্মাল সুইচ ফেইল-সেফ স্তর ব্যবহার করে। ফলে নিরাপত্তা কোনো একটি মাত্র যন্ত্রাংশের ওপর নির্ভর করে না; একটি স্তরে অপ্রত্যাশিত ত্রুটি হলেও অন্য স্তরটি বিপজ্জনক বিদ্যুৎ প্রবাহ বন্ধ করতে প্রস্তুত থাকে।',
        },
        4: {
          heading: 'স্পষ্ট টেলিমেট্রি ও গোপনীয়তার সীমা',
          body: 'স্বচ্ছতা ও স্পষ্টতা এই সমাধানের অন্যতম বৈশিষ্ট্য। ভৌত সুরক্ষার পাশাপাশি প্রকল্পটি একটি ডেডিকেটেড ডেস্কটপ টেলিমেট্রি ভিউয়ের সাথে যুক্ত, যা অনুমানের বদলে ব্যাটারির অবস্থা স্পষ্টভাবে দেখায়। একই সাথে প্রদর্শনী ওয়েবসাইটটি সহজ ভাষায় প্রকল্পের লক্ষ্য ও বাস্তব প্রেক্ষাপট তুলে ধরে যাতে বিচারক, সহপাঠী ও সাধারণ দর্শক সবাই বুঝতে পারেন কেন আগাম ব্যাটারি সুরক্ষা জরুরি। তবে অভ্যন্তরীণ ডিসিশন লজিক, সফটওয়্যার থ্রেশহোল্ড ও ইমপ্লিমেন্টেশন কোড সম্পূর্ণ গোপন রাখা হয়েছে।',
        },
        5: {
          heading: 'রাতের চার্জিংয়ে নিশ্চিন্ত থাকা',
          body: 'B.A.T.S.H.I.E.L.D.-এর অন্যতম বড় সুবিধা হলো নজরদারিহীন রাতের চার্জিংয়ের সময় মানসিক প্রশান্তি। বেশিরভাগ বাস্তব দুর্ঘটনা ঘটে রাতের সবচেয়ে নীরব সময়ে, যখন মানুষের প্রতিক্রিয়ার সময় সবচেয়ে ধীর থাকে। কাউকে জেগে বসে থাকতে না দিয়েই ধারাবাহিক নজরদারি ও স্বয়ংক্রিয় সুরক্ষা নিশ্চিত করায় পরিবার ও পরদিনের জীবিকার জন্য রাতের চার্জিংয়ের ওপর নির্ভরশীল টোটো চালকদের জীবনে এটি বাস্তব পার্থক্য গড়ে তোলে।',
        },
        6: {
          heading: 'আগাম ও বহুমাত্রিক সতর্কীকরণ',
          body: 'প্রচলিত ব্যবস্থার তুলনায় আগেভাগে ও বিস্তৃত সতর্কবার্তা দেওয়া এর আরেকটি বড় শক্তি। তাপমাত্রা বৃদ্ধি, বৈদ্যুতিক আচরণের পরিবর্তন, গ্যাস নির্গমন বা ব্যাটারির কেসিংয়ে চাপের মতো সূক্ষ্ম ইঙ্গিত ছাড়া ব্যাটারি হঠাৎ নষ্ট হয় না। একটি মাত্র সীমার বদলে একাধিক মাত্রায় ব্যাটারির স্বাস্থ্য পর্যবেক্ষণ করায় B.A.T.S.H.I.E.L.D. আগেই সমস্যা শনাক্ত করতে পারে এবং থার্মাল রানঅ্যাওয়ে বা বিস্ফোরণের আগেই বিদ্যুৎ বিচ্ছিন্ন করার মূল্যবান সময় পায়।',
        },
        7: {
          heading: 'কঠিন পরিবেশে দ্বিস্তরীয় সুরক্ষা',
          body: 'দ্বিস্তরীয় রিডান্ড্যান্সি বা বিকল্প সুরক্ষা ব্যবস্থা এই ডিজাইনের একটি বিশেষ দিক। সুরক্ষা প্রকৌশলে একটি মাত্র রিলে বা সার্কিটের ওপর নির্ভর করা ঝুঁকিপূর্ণ। তাই B.A.T.S.H.I.E.L.D. স্মার্ট স্বয়ংক্রিয় রিলে কাট-অফের পাশাপাশি একটি পৃথক ৬০°C বাই-মেটালিক ভৌত ফেইল-সেফ ব্যাকআপ রাখে। এই দ্বিস্তরীয় ব্যবস্থা ভারতের উষ্ণ গ্রীষ্ম, ধুলোবালিভরা ওয়ার্কশপ এবং সরু ঘরোয়া চার্জিংয়ের মতো কঠিন পরিবেশেও অধিক নির্ভরযোগ্যতা দেয়।',
        },
        8: {
          heading: 'বাস্তবসম্মত ও সহজলভ্য নকশা',
          body: 'ব্যবহারিকতা ও সহজলভ্যতা প্রকল্পটির আরেকটি বড় সুবিধা। উন্নত শিল্প-ব্যাটারি সুরক্ষা ব্যবস্থা প্রায়ই ব্যয়বহুল ও জটিল হয়, যা সাধারণ ই-রিকশা চালক বা মধ্যবিত্ত পরিবারের নাগালের বাইরে থাকে। সহজলভ্য মূল হার্ডওয়্যার উপাদান, সহায়ক রেজিস্টর এবং স্পষ্ট টেলিমেট্রি নিয়ে তৈরি B.A.T.S.H.I.E.L.D. দেখিয়ে দেয় যে অতিরিক্ত জটিল যন্ত্রপাতি ছাড়াই প্রোটোটাইপ থেকে বাস্তব জীবনে কার্যকর দুর্ঘটনা প্রতিরোধ সম্ভব।',
        },
        9: {
          heading: 'বৃহত্তর বাস্তব প্রভাব',
          body: 'ব্যাটারি কোনো বিচ্ছিন্ন বস্তু নয়; এটি যানবাহন, বাড়িঘর, মালামাল এবং মানুষের জীবনের ঠিক পাশেই থাকে। চার্জিং যখন নিরাপদ, পরিচ্ছন্ন ও সুনিয়ন্ত্রিত হয়, তখন তার সুফল সবার কাছে পৌঁছায়—জীবিকা রক্ষা পায়, সম্পদের ক্ষতি কমে এবং ইলেকট্রিক যানবাহন ও ব্যাকআপ পাওয়ার আরও নির্ভরযোগ্য হয়ে ওঠে। B.A.T.S.H.I.E.L.D. প্রতিরোধ, দ্বিস্তরীয় সুরক্ষা ও স্পষ্ট পর্যবেক্ষণকে বাস্তব উপযোগী এক সামগ্রিক সুরক্ষা দৃষ্টিতে একত্রিত করে।',
        },
        10: {
          heading: 'Project BatShield — কৃতজ্ঞতা ও পরিচিতি',
          body: 'সাধারণ মানুষের রাতের ই-রিকশা ও ঘরোয়া ইনভার্টার ব্যাটারি চার্জিংকে আরও নিরাপদ করার লক্ষ্যে Priyangshu Mahato & Aritra Gupta কর্তৃক Project BatShield / B.A.T.S.H.I.E.L.D. (বিজ্ঞান উৎসব ও মেলা ২০২৬–২৭ · ব্যাটারি সুরক্ষা ও দুর্যোগ প্রতিরোধ) পরিকল্পনা, নকশা ও নির্মাণ করা হয়েছে।',
          creditsMeta: {
            creators: 'Priyangshu Mahato & Aritra Gupta',
            project: 'Project BatShield / B.A.T.S.H.I.E.L.D.',
            event: 'বিজ্ঞান মেলা ২০২৬–২৭ · ব্যাটারি সুরক্ষা ও দুর্যোগ প্রতিরোধ',
          },
        },
      },
    },
  },

  hi: {
    pageTitle: 'PROJECT B.A.T.S.H.I.E.L.D. · विज्ञान महोत्सव 2026–27',
    loaderAria: 'BatShield अनुभव तैयार हो रहा है',
    langSwitcherAria: 'भाषा चुनें',
    stage1: {
      tagline: 'रात भर की बैटरी सुरक्षा और प्रारंभिक चेतावनी',
      canvasAria: 'इंटरैक्टिव 360-डिग्री जोखिम जागरूकता और पैनोरमा दृश्य',
      fallbackAlt: 'टोटो बैटरी आग जोखिम जागरूकता दृश्य',
    },
    stage2: {
      question: 'क्या आपका बैटरी सेटअप रात भर सच में सुरक्षित है?',
      scrollCue: 'नीचे स्क्रॉल करें ↓',
      ariaLabel: 'चरण 2: अंतरिक्ष और समय-यात्रा वॉर्प संक्रमण',
    },
    stage3: {
      ariaLabel: '360-डिग्री इंटरैक्टिव 3D प्रदर्शनी',
      fallbackAlt: 'B.A.T.S.H.I.E.L.D. कोर 3D प्रदर्शनी',
      controlsShow: 'नियंत्रण दिखाएँ',
      controlsHide: 'नियंत्रण छिपाएँ',
      controlsToggleTitle: 'व्यूअर नियंत्रण टॉगल करें (शॉर्टकट: H)',
      presetsGroupAria: '360 व्यूपॉइंट प्रीसेट',
      autoRotateOn: 'ऑटो रोटेट: चालू',
      autoRotateOff: 'ऑटो रोटेट: बंद',
      resetView: 'व्यू रीसेट करें',
      closeHotspotAria: 'विवरण बंद करें',
      problemSummary: 'समस्या का सारांश',
      incidentSummary: 'घटना का विवरण',
      recommendedDecisions: 'सुझाए गए सुरक्षा कदम',
      source: 'स्रोत',
      defaultNewsLabel: 'समाचार रिपोर्ट पढ़ें',
      enterPortal: 'B.A.T.S.H.I.E.L.D. कोर पोर्टल में प्रवेश करें',
      swipeOrScrollPortal: 'या शील्ड खोलने के लिए नीचे स्क्रॉल / स्वाइप करें',
      presets: {
        techfest: '1. टेकफेस्ट हॉल',
        toto: '2. टोटो जोखिम',
        'toto-raghubir': '3. टोटो बैटरी ब्लास्ट',
        'toto-running': '4. चलते समय टोटो ब्लास्ट',
        inverter: '5. इन्वर्टर ब्लास्ट',
        shield: '6. B.A.T.S.H.I.E.L.D.',
        sky: '7. टेकफेस्ट आकाश',
      },
      hotspots: {
        'hs-techfest-hall': {
          title: 'विज्ञान और टेकफेस्ट 2026–27',
          subtitle: 'संयुक्त प्रदर्शनी शोकेस',
          detail:
            'वास्तविक टोटो और इन्वर्टर बैटरी खतरों के साथ नॉन-इनवेसिव B.A.T.S.H.I.E.L.D. सुरक्षा डोम को एक साथ दर्शाने वाला एकीकृत टेकफेस्ट मंडप।',
        },
        'hs-toto-risk': {
          title: 'टोटो बैटरी ब्लास्ट',
          subtitle: 'ई-रिक्शा चार्जिंग आग का जोखिम',
          detail:
            'अनियमित ई-रिक्शा चार्जिंग सेटअप अक्सर सस्ती लेड-एसिड बैटरी, खराब चार्जर और खुली वायरिंग पर निर्भर होते हैं, जिनमें आंतरिक सुरक्षा नहीं होती।',
          problemSummary:
            'अनियमित ई-रिक्शा चार्जिंग यूनिटों में खराब बैटरी और ढीली वायरिंग के कारण रात में अत्यधिक गर्मी, गैस जमाव और शॉर्ट-सर्किट से भीषण आग लग सकती है। B.A.T.S.H.I.E.L.D. एक बाहरी, नॉन-इनवेसिव मल्टी-सेंसर परत के ज़रिये शुरुआती तापमान, गैस और इलेक्ट्रिकल गड़बड़ी पकड़ता है, तुरंत चेतावनी देता है और आग भड़कने से पहले चार्जिंग बिजली अपने-आप काट देता है।',
          incidentSummary:
            'पूर्वी दिल्ली के विश्वास नगर में एक अवैध, हवा-रहित ई-रिक्शा चार्जिंग यूनिट में सुबह 4 बजे शॉर्ट-सर्किट से लगी आग में सोते हुए चार चालकों की मौत हो गई और दो घायल हो गए।',
          decisions: [
            'सोने की जगह को बैटरी चार्जिंग बे से अलग रखें और क्रॉस-वेंटिलेशन सुनिश्चित करें।',
            'लटकते तार और घटिया चार्जर हटाएँ; सही रेटिंग वाले ब्रेकर और इंसुलेटेड टर्मिनल लगाएँ।',
            'रात में स्वचालित बिजली कट-ऑफ के लिए B.A.T.S.H.I.E.L.D. बाहरी तापमान, गैस और इलेक्ट्रिकल मॉनिटरिंग लगाएँ।',
          ],
          sourceLabel: 'द इंडियन एक्सप्रेस रिपोर्ट',
        },
        'hs-toto-raghubir': {
          title: 'टोटो बैटरी ब्लास्ट',
          subtitle: 'रघुबीर नगर आवासीय आग जोखिम',
          detail:
            'भीड़भाड़ वाले इलाकों में घरों या स्टोरेज कमरों के भीतर ई-रिक्शा बैटरी चार्ज करने से तापमान बढ़ने या इलेक्ट्रिकल खराबी होने पर गंभीर आग और विस्फोट का खतरा रहता है।',
          problemSummary:
            'आवासीय कमरों में बिना निगरानी ई-रिक्शा बैटरी चार्ज करना बेहद खतरनाक है। B.A.T.S.H.I.E.L.D. नॉन-इनवेसिव बाहरी सुरक्षा परत से शुरुआती चेतावनी संकेतों को पहचानकर अलर्ट देता है और विस्फोट से पहले चार्जिंग पावर बंद कर देता है।',
          incidentSummary:
            'पश्चिमी दिल्ली के रघुबीर नगर में तड़के ई-रिक्शा बैटरी विस्फोट से इमारत में आग लग गई, जिसमें एक 17 वर्षीय किशोर और 38 वर्षीय व्यक्ति की जान चली गई।',
          decisions: [
            'बंद गलियारों, सीढ़ियों के नीचे या भूतल के रिहायशी कमरों में रात भर बैटरी चार्जिंग रोकें।',
            'MCB/RCCB सर्ज प्रोटेक्शन के साथ अलग, हवादार और अग्नि-सुरक्षित चार्जिंग ज़ोन का उपयोग करें।',
            'विस्फोट बढ़ने से पहले चार्जिंग रोकने हेतु B.A.T.S.H.I.E.L.D. थर्मल, गैस और कट-ऑफ मॉनिटरिंग लगाएँ।',
          ],
          sourceLabel: 'द न्यू इंडियन एक्सप्रेस रिपोर्ट',
        },
        'hs-toto-running': {
          title: 'चलते समय टोटो बैटरी ब्लास्ट',
          subtitle: 'सफ़र के दौरान मल्टी-बैटरी फॉल्ट जोखिम',
          detail:
            'ई-रिक्शा के अनमॉनिटर्ड मल्टी-बैटरी पैक में चलते समय बिना किसी पूर्व चेतावनी के अचानक आंतरिक खराबी, तापमान वृद्धि या गैस जमा हो सकती है।',
          problemSummary:
            'चलते ई-रिक्शा में अचानक बैटरी के तापमान बढ़ने या गैस भरने का पता चालक को नहीं चलता। B.A.T.S.H.I.E.L.D. बाहरी अवलोकन, शुरुआती अलर्ट और स्वचालित सुरक्षा से बड़े विस्फोट से पहले असामान्य व्यवहार पकड़ लेता है।',
          incidentSummary:
            'मालदा के इंग्लिश बाज़ार में एक चलते ई-रिक्शा में विस्फोट हो गया, जिससे 26 वर्षीय चालक की मौत हो गई; प्रारंभिक जांच में चार में से दो बैटरी फटने की बात सामने आई।',
          decisions: [
            'ड्राइविंग के दौरान चारों बैटरी मॉड्यूल के तापमान उछाल, सूजन या हाइड्रोजन गैस रिसाव की निरंतर निगरानी करें।',
            'पुरानी, क्षतिग्रस्त या अलग क्षमता वाली बैटरी को सीरीज में न मिलाएँ और सीट के नीचे वेंट साफ़ रखें।',
            'विस्फोट से पहले बिजली रोकने के लिए B.A.T.S.H.I.E.L.D. रीयल-टाइम चालक अलर्ट और स्वचालित डिस्कनेक्ट लगाएँ।',
          ],
          sourceLabel: 'द टाइम्स ऑफ़ इंडिया रिपोर्ट',
        },
        'hs-inverter-risk': {
          title: 'इन्वर्टर बैटरी ब्लास्ट',
          subtitle: 'घर के भीतर आग व विस्फोट का जोखिम',
          detail:
            'खराब रखरखाव, ओवरलोडिंग, पानी का स्तर कम होने, दोषपूर्ण वायरिंग और खराब वेंटिलेशन से घरेलू इन्वर्टर और बैटरी में जानलेवा आग और विस्फोट हो सकता है।',
          problemSummary:
            'घरेलू बैटरियों में अक्सर निरंतर बाहरी सुरक्षा निगरानी नहीं होती, जिससे गर्मी और गैस चुपचाप बढ़ सकती है। B.A.T.S.H.I.E.L.D. नॉन-इनवेसिव मल्टी-पैरामीटर मॉनिटरिंग, प्रारंभिक चेतावनी, ऑटोमैटिक कट-ऑफ और हेल्थ डैशबोर्ड के साथ यह कमी दूर करता है।',
          incidentSummary:
            'दिल्ली में सुबह इन्वर्टर और बैटरी विस्फोट से घर में आग लग गई और भारी धुएं में फंसकर एक परिवार के चार सदस्यों की मृत्यु हो गई।',
          decisions: [
            'इन्वर्टर और बैटरी को बेडरूम व बाहर निकलने के रास्ते से दूर हवादार जगह पर लगाएँ।',
            'डिस्टिल्ड वॉटर का स्तर बनाए रखें, वायरिंग जोड़ जाँचें और ओवरलोडिंग से बचें।',
            'निरंतर बाहरी तापमान, हाइड्रोजन गैस सेंसर और स्वचालित कट-ऑफ सुरक्षा जोड़ें।',
          ],
          sourceLabel: 'इंडिया टीवी न्यूज़ रिपोर्ट (26 जून, 2024)',
        },
        'hs-shield-core': {
          title: 'B.A.T.S.H.I.E.L.D. कोर',
          subtitle: 'RoT dT/dt · MQ-8 · FSR · ESP32 · 60°C कट-ऑफ',
          detail:
            'मल्टी-सेंसर निगरानी और स्वतंत्र 60°C मैकेनिकल फेल-सेफ कट-ऑफ के साथ ई-रिक्शा और घरेलू इन्वर्टर पैक के लिए नॉन-इनवेसिव बाहरी सुरक्षा।',
        },
      },
    },
    stage4: {
      sectionAria: 'निरंतर 5-चरणीय B.A.T.S.H.I.E.L.D. अनुभव सेतु',
      viewportAria: 'B.A.T.S.H.I.E.L.D. निरंतर 3D अनुभव',
      aligning: 'B.A.T.S.H.I.E.L.D. कोर पर केंद्रित किया जा रहा है...',
      dwellingTemplate: 'कोर पोर्टल खोलने के लिए नीचे स्क्रॉल करते रहें · {seconds}s',
      paused: 'रुका हुआ — कोर पोर्टल खोलने के लिए नीचे स्क्रॉल करते रहें',
      replayPortal: 'पोर्टल फिर देखें',
      skipToStage: 'सीधे चरण पर जाएँ',
      replayPortalAria: 'शील्ड पोर्टल संक्रमण फिर से देखें',
      skipToStageAria: '3D समाधान चरण पर सीधे जाएँ',
      coreBadge: 'B.A.T.S.H.I.E.L.D. कोर',
      shieldLeftAlt: 'B.A.T.S.H.I.E.L.D. कोर शील्ड बायाँ भाग',
      shieldRightAlt: 'B.A.T.S.H.I.E.L.D. कोर शील्ड दायाँ भाग',
      scrollToEnter: 'शील्ड में प्रवेश करने के लिए नीचे स्क्रॉल करें',
      armedCue: 'नीचे स्क्रॉल करें ↓',
      solutionStageAria: '3D समाधान चरण',
    },
    stage5: {
      architectureLabel: 'B.A.T.S.H.I.E.L.D. आर्किटेक्चर',
      part1: 'भाग 1 · जोखिम नियंत्रण',
      part2: 'भाग 2 · मुख्य लाभ',
      part3: 'भाग 3 · परियोजना श्रेय',
      title: 'समाधान और सुरक्षा स्तंभ',
      carouselAria: 'B.A.T.S.H.I.E.L.D. समाधान और लाभ 3D कैरोसेल',
      prevPillarAria: 'पिछला स्तंभ',
      nextPillarAria: 'अगला स्तंभ',
      pillarNavAria: 'स्तंभ नेविगेशन',
      goToPillarTemplate: 'स्तंभ {id} पर जाएँ: {heading}',
      footerHintTemplate: 'सभी {total} स्तंभ देखने के लिए स्वाइप, ड्रैग, साइड कार्ड पर क्लिक या एरो कुंजी उपयोग करें',
      creatorsLabel: 'निर्माता',
      projectLabel: 'परियोजना',
      showcaseLabel: 'प्रदर्शनी',
      categories: {
        'HOW IT SOLVES RISKS': 'जोखिम कैसे कम करता है',
        'KEY ADVANTAGES': 'मुख्य लाभ',
        CREDITS: 'श्रेय और परिचय',
      },
      pillars: {
        1: {
          heading: 'टोटो और इन्वर्टर में रात भर चार्जिंग के खतरे',
          body: 'भारत के शहरों और कस्बों में रोज़ हज़ारों ई-रिक्शा (टोटो) और घरेलू बैकअप इन्वर्टर घंटों चार्ज होते हैं। अक्सर यह चार्जिंग देर रात तंग गैराज, साझा आँगन, भूतल के कमरों या जहाँ लोग सोते हैं उसके ठीक नीचे होती है। जब बैटरी बिना स्मार्ट निगरानी के जुड़ी रहती है, तो छोटी इलेक्ट्रिकल या थर्मल खराबी चुपचाप बढ़कर अचानक जानलेवा हादसे में बदल सकती है। B.A.T.S.H.I.E.L.D. को इसी स्थिति को बदलने के लिए बनाया गया है—जो अनमॉनिटर्ड चार्जिंग को सुरक्षित प्रक्रिया में बदलकर आग या विस्फोट से पहले ही कदम उठाता है।',
        },
        2: {
          heading: 'निरंतर मल्टी-सिग्नल सेंसिंग',
          body: 'इस सिस्टम के केंद्र में व्यावहारिक सेंसिंग हार्डवेयर पर आधारित निरंतर मल्टी-सिग्नल जागरूकता है। साधारण चार्जिंग सेटअप बैटरी को सिर्फ़ बिजली भरने वाला डिब्बा मानता है, जिससे सेल के असमान पुराने होने, चार्जर की अस्थिरता, कमरे में गर्मी बढ़ने या आंतरिक दबाव बनने पर कोई चेतावनी नहीं मिलती। धुआँ या भारी नुकसान का इंतज़ार करने के बजाय B.A.T.S.H.I.E.L.D. तापमान, करंट, गैस और भौतिक दबाव सेंसिंग को जोड़ता है—और साफ़ व स्थिर रीडिंग के लिए पुल-अप व वोल्टेज-डिवाइडर रेज़िस्टर का उपयोग करता है—ताकि समय रहते खतरा पकड़ा जा सके।',
        },
        3: {
          heading: 'सक्रिय कट-ऑफ और स्वतंत्र थर्मल फेल-सेफ',
          body: 'खतरा शुरू होने पर सिस्टम कैसे प्रतिक्रिया देता है, यह भी उतना ही अहम है। जब चालक या परिवार के लोग सो रहे हों तो केवल अलार्म काफी नहीं होता। B.A.T.S.H.I.E.L.D. सक्रिय रिले-आधारित पावर कट-ऑफ को एक स्वतंत्र भौतिक 60°C नॉर्मली क्लोज़्ड बाई-मेटैलिक थर्मल स्विच फेल-सेफ परत के साथ जोड़ता है। इससे सुरक्षा किसी एक घटक पर निर्भर नहीं रहती—यदि एक परत में कोई अनपेक्षित खराबी आ भी जाए, तो दूसरी परत खतरनाक ऊर्जा प्रवाह रोकने के लिए तैयार रहती है।',
        },
        4: {
          heading: 'स्पष्ट टेलीमेट्री और गोपनीयता की सीमाएँ',
          body: 'पारदर्शिता और स्पष्टता इस समाधान की बड़ी विशेषता है। भौतिक सुरक्षा के साथ-साथ यह परियोजना एक समर्पित डेस्कटॉप टेलीमेट्री व्यू से जुड़ती है, जो अनुमान के बजाय बैटरी की स्थिति साफ़ दिखाता है। वहीं यह शोकेस वेबसाइट आसान भाषा में मिशन और वास्तविक संदर्भ समझाती है ताकि निर्णायक, छात्र और आम पाठक समझ सकें कि पूर्व-सक्रिय बैटरी सुरक्षा क्यों ज़रूरी है। आंतरिक निर्णय लॉजिक, सटीक सॉफ़्टवेयर थ्रेशोल्ड और कार्यान्वयन कोड निजी रखे गए हैं।',
        },
        5: {
          heading: 'रात भर की निश्चिंतता',
          body: 'B.A.T.S.H.I.E.L.D. का सबसे बड़ा लाभ रात भर की बिना निगरानी चार्जिंग के दौरान मानसिक शांति है। अधिकांश हादसे रात के सबसे शांत समय में होते हैं जब इंसान की प्रतिक्रिया सबसे धीमी होती है। लगातार निगरानी और स्वचालित सुरक्षा लागू करके यह सिस्टम सीधे उसी जोखिम भरे समय को कवर करता है। चार्जिंग पॉइंट के पास रहने वाले परिवारों और अगली सुबह आजीविका के लिए रात की चार्जिंग पर निर्भर टोटो चालकों के लिए यह वास्तविक अंतर लाता है।',
        },
        6: {
          heading: 'शीघ्र और बहु-आयामी चेतावनी',
          body: 'पारंपरिक सेटअप की तुलना में पहले और व्यापक चेतावनी देना इसकी दूसरी बड़ी ताकत है। बैटरी अचानक खराब होने से पहले तापमान वृद्धि, बिजली व्यवहार में बदलाव, गैस रिसाव या केसिंग दबाव जैसे संकेत छोड़ती है। एक संकीर्ण ट्रिगर के बजाय कई पहलुओं पर नज़र रखकर B.A.T.S.H.I.E.L.D. समस्या को जल्दी पकड़ता है, जिससे थर्मल रनअवे या विस्फोट से पहले बिजली काटने का कीमती समय मिल जाता है।',
        },
        7: {
          heading: 'कठिन परिस्थितियों में दोहरी सुरक्षा',
          body: 'दोहरी रिडंडेंसी इस डिज़ाइन की एक प्रमुख विशेषता है। सुरक्षा इंजीनियरिंग में केवल एक रिले या सर्किट पर निर्भर रहना जोखिम भरा होता है। B.A.T.S.H.I.E.L.D. स्मार्ट ऑटोमैटिक रिले कट-ऑफ को एक अलग 60°C बाई-मेटैलिक भौतिक फेल-सेफ बैकअप के साथ जोड़ता है। यह दो-स्तरीय दृष्टिकोण भारत की तेज़ गर्मी, धूल भरे वर्कशॉप और तंग इनडोर स्टोरेज जैसी कठिन परिस्थितियों में बेहतर मज़बूती देता है।',
        },
        8: {
          heading: 'व्यावहारिकता और सुलभता',
          body: 'उन्नत औद्योगिक बैटरी सुरक्षा सिस्टम अक्सर महंगे और जटिल होते हैं, जो आम ई-रिक्शा चालकों और घरेलू इन्वर्टर उपयोगकर्ताओं की पहुँच से बाहर रहते हैं। सुलभ कोर हार्डवेयर घटकों, सहायक रेज़िस्टर और स्पष्ट टेलीमेट्री के साथ बनाया गया B.A.T.S.H.I.E.L.D. दर्शाता है कि बिना अत्यधिक जटिल मशीनरी के एक प्रोटोटाइप से वास्तविक जीवन की उपयोगी सुरक्षा आसानी से बनाई जा सकती है।',
        },
        9: {
          heading: 'व्यापक वास्तविक प्रभाव',
          body: 'बैटरी कोई अलग-थलग वस्तु नहीं है; यह वाहनों, घरों, सामान और इंसानी ज़िंदगियों के ठीक पास रखी होती है। जब चार्जिंग सुरक्षित और बेहतर निगरानी में होती है, तो इसके फ़ायदे हर तरफ फैलते हैं—आजीविका सुरक्षित रहती है, संपत्ति का नुकसान घटता है और इलेक्ट्रिक मोबिलिटी व बैकअप पावर अधिक भरोसेमंद बनते हैं। B.A.T.S.H.I.E.L.D. रोकथाम, दोहरी सुरक्षा और साफ़ मॉनिटरिंग को एक व्यावहारिक दृष्टिकोण में जोड़ता है।',
        },
        10: {
          heading: 'Project BatShield — श्रेय और परिचय',
          body: 'आम समुदायों के लिए रात भर की ई-रिक्शा और घरेलू इन्वर्टर बैटरी चार्जिंग को अधिक सुरक्षित बनाने हेतु Priyangshu Mahato & Aritra Gupta द्वारा Project BatShield / B.A.T.S.H.I.E.L.D. (विज्ञान महोत्सव और मेला 2026–27 · बैटरी सुरक्षा और आपदा रोकथाम) की परिकल्पना, अभियांत्रिकी और निर्माण किया गया।',
          creditsMeta: {
            creators: 'Priyangshu Mahato & Aritra Gupta',
            project: 'Project BatShield / B.A.T.S.H.I.E.L.D.',
            event: 'विज्ञान मेला 2026–27 · बैटरी सुरक्षा और आपदा रोकथाम',
          },
        },
      },
    },
  },
};

export function resolveSupportedLang(value: unknown): SupportedLang {
  if (value === 'bn' || value === 'hi' || value === 'en') {
    return value;
  }
  return 'en';
}

export function getTranslationBundle(lang: SupportedLang): TranslationBundle {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match
  );
}

export function getPresetLabel(lang: SupportedLang, presetId: string): string {
  const bundle = getTranslationBundle(lang);
  return bundle.stage3.presets[presetId] ?? TRANSLATIONS.en.stage3.presets[presetId] ?? presetId;
}

export function getHotspotCopy(lang: SupportedLang, hotspotId: string): LocalizedHotspot {
  const bundle = getTranslationBundle(lang);
  return (
    bundle.stage3.hotspots[hotspotId] ??
    TRANSLATIONS.en.stage3.hotspots[hotspotId] ?? {
      title: hotspotId,
      subtitle: '',
      detail: '',
    }
  );
}

export function getCategoryLabel(lang: SupportedLang, category: CanonicalCategoryKey): string {
  const bundle = getTranslationBundle(lang);
  return bundle.stage5.categories[category] ?? TRANSLATIONS.en.stage5.categories[category] ?? category;
}

export function getPillarCopy(lang: SupportedLang, pillarId: number): LocalizedPillar {
  const bundle = getTranslationBundle(lang);
  return (
    bundle.stage5.pillars[pillarId] ??
    TRANSLATIONS.en.stage5.pillars[pillarId] ?? {
      heading: '',
      body: '',
    }
  );
}
