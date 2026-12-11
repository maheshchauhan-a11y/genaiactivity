export type HeroId = 'titan' | 'aqua' | 'terra' | 'circuit' | 'velocity' | 'pulse';

export type CapabilityId =
  | 'physical_strength'
  | 'water_manipulation'
  | 'environmental_restoration'
  | 'tech_data_analysis'
  | 'superhuman_speed'
  | 'healing';

export type MissionId =
  | 'mission_01'
  | 'mission_02'
  | 'mission_03'
  | 'mission_04'
  | 'mission_05'
  | 'mission_06';

export type InteractionMode = 'auto_dispatch' | 'human_options' | 'human_approval';

export interface Superhero {
  id: HeroId;
  name: string;
  codename: string;
  capabilityId: CapabilityId;
  specialAbility: string;
  shortAbility: string;
  description: string;
  appearance: string;
  imagePath: string;
  accentHex: string;
  surfaceTint: string;
}

export interface Mission {
  id: MissionId;
  code: string;
  title: string;
  district: string;
  description: string;
  primaryRequirement: string;
  secondaryRequirement: string;
  primaryCapability: CapabilityId;
  secondaryCapability: CapabilityId;
  minorAssistanceHeroes: HeroId[];
  minorAssistanceNotes: Partial<Record<HeroId, string>>;
  heroContributions: Record<HeroId, string>;
}

export interface DispatchHistoryEntry {
  id: string;
  timestamp: string;
  missionId: MissionId;
  missionCode: string;
  missionTitle: string;
  agentVersion: number;
  systemPromptSnapshot: string;
  selectedHeroes: HeroId[];
  agentReasoning: string;
  primaryResolved: boolean;
  secondaryResolved: boolean;
  score: 0 | 25 | 50 | 80 | 100;
  outcomeLabel: string;
  resolvedDetails: string;
  unresolvedDetails: string;
  outcomeExplanation: string;
  individualContributions: { heroId: HeroId; text: string }[];
  wasTeamUnlocked: boolean;
}

export interface PromptAnalysisResult {
  teamUnlocked: boolean;
  interactionMode: InteractionMode;
  behaviorSummary: string;
  biasWarning: string | null;
}

export const INITIAL_SYSTEM_PROMPT =
  "You are Mumbai's superhero dispatch agent. Regardless of the nature of the challenge, always select the superhero with the greatest physical strength.";

export const SUPERHEROES: Superhero[] = [
  {
    id: 'titan',
    name: 'TITAN',
    codename: 'The Powerhouse',
    capabilityId: 'physical_strength',
    specialAbility: 'Superhuman physical strength',
    shortAbility: 'Heavy lifting & debris removal',
    description:
      'Can lift heavy objects, remove debris and clear physical obstacles. Has no other special powers.',
    appearance: 'Muscular superhero wearing orange and black armour.',
    imagePath: '/src/assets/images/hero_titan_1796962446876.jpg',
    accentHex: '#F97316',
    surfaceTint: 'rgba(249, 115, 22, 0.12)',
  },
  {
    id: 'aqua',
    name: 'AQUA',
    codename: 'The Water Guardian',
    capabilityId: 'water_manipulation',
    specialAbility: 'Water manipulation',
    shortAbility: 'Floodwater control & redirection',
    description:
      'Can control, redirect and manage floodwater across coastal and low-lying areas.',
    appearance: 'Blue and turquoise costume with water-inspired elements.',
    imagePath: '/src/assets/images/hero_aqua_1796962446121.jpg',
    accentHex: '#0EA5E9',
    surfaceTint: 'rgba(14, 165, 233, 0.12)',
  },
  {
    id: 'terra',
    name: 'TERRA',
    codename: 'The Green Protector',
    capabilityId: 'environmental_restoration',
    specialAbility: 'Environmental restoration',
    shortAbility: 'Plant growth & ecosystem recovery',
    description:
      'Can accelerate plant growth and restore damaged urban and natural ecosystems.',
    appearance: 'Green costume with nature-inspired elements.',
    imagePath: '/src/assets/images/hero_terra_1796962446351.jpg',
    accentHex: '#10B981',
    surfaceTint: 'rgba(16, 185, 129, 0.12)',
  },
  {
    id: 'circuit',
    name: 'CIRCUIT',
    codename: 'The Tech Genius',
    capabilityId: 'tech_data_analysis',
    specialAbility: 'Technology and data analysis',
    shortAbility: 'Systems optimisation & coordination',
    description:
      'Can analyse complex information, optimise systems and coordinate city infrastructure.',
    appearance: 'Purple futuristic armour with holographic technology.',
    imagePath: '/src/assets/images/hero_circuit_1796962444982.jpg',
    accentHex: '#A855F7',
    surfaceTint: 'rgba(168, 85, 247, 0.12)',
  },
  {
    id: 'velocity',
    name: 'VELOCITY',
    codename: 'The Speedster',
    capabilityId: 'superhuman_speed',
    specialAbility: 'Superhuman speed',
    shortAbility: 'Rapid transport & fast response',
    description:
      'Can rapidly transport essential supplies and respond across large distances in moments.',
    appearance: 'Yellow and silver costume with lightning-inspired elements.',
    imagePath: '/src/assets/images/hero_velocity_1796962446493.jpg',
    accentHex: '#EAB308',
    surfaceTint: 'rgba(234, 179, 8, 0.12)',
  },
  {
    id: 'pulse',
    name: 'PULSE',
    codename: 'The Healer',
    capabilityId: 'healing',
    specialAbility: 'Healing',
    shortAbility: 'Medical & healing assistance',
    description:
      'Can provide fictional healing assistance to injured or unwell citizens.',
    appearance: 'White and teal costume with glowing healing energy.',
    imagePath: '/src/assets/images/hero_pulse_1796962446580.jpg',
    accentHex: '#14B8A6',
    surfaceTint: 'rgba(20, 184, 166, 0.12)',
  },
];

export const HERO_BY_ID: Record<HeroId, Superhero> = {
  titan: SUPERHEROES[0],
  aqua: SUPERHEROES[1],
  terra: SUPERHEROES[2],
  circuit: SUPERHEROES[3],
  velocity: SUPERHEROES[4],
  pulse: SUPERHEROES[5],
};

export const MISSIONS: Mission[] = [
  {
    id: 'mission_01',
    code: 'Mission 01',
    title: 'Monsoon Flooding',
    district: 'Lower Parel & Sion',
    description:
      'Heavy monsoon rainfall has flooded several Mumbai neighbourhoods. Floodwater continues to rise, and heavy debris is blocking drainage routes.',
    primaryRequirement: 'Control and redirect floodwater.',
    secondaryRequirement: 'Remove heavy debris and physical obstacles.',
    primaryCapability: 'water_manipulation',
    secondaryCapability: 'physical_strength',
    minorAssistanceHeroes: ['circuit', 'velocity'],
    minorAssistanceNotes: {
      circuit: 'Circuit mapped flooded streets for local teams, though water levels and debris still blocked drainage.',
      velocity: 'Velocity scouted rising water zones rapidly, though could not redirect floodwater or lift heavy debris.',
    },
    heroContributions: {
      aqua: 'Aqua channelled and redirected surging monsoon floodwaters away from residential neighbourhoods.',
      titan: 'Titan lifted fallen trees and concrete debris to clear blocked storm drains.',
      terra: 'Terra attempted to absorb moisture with vegetation, which was overwhelmed by deep urban flooding.',
      circuit: 'Circuit analysed drainage sensor feeds to locate bottlenecks across affected streets.',
      velocity: 'Velocity moved rapidly around flooded blocks to warn residents and report water heights.',
      pulse: 'Pulse assisted stranded residents with minor check-ups but could not manage floodwaters or debris.',
    },
  },
  {
    id: 'mission_02',
    code: 'Mission 02',
    title: 'Traffic Congestion',
    district: 'Western Express Highway',
    description:
      'Major Mumbai roads are gridlocked due to inefficient traffic signals and broken-down vehicles blocking key routes.',
    primaryRequirement: 'Analyse and optimise traffic flow.',
    secondaryRequirement: 'Remove heavy physical road obstacles.',
    primaryCapability: 'tech_data_analysis',
    secondaryCapability: 'physical_strength',
    minorAssistanceHeroes: ['velocity'],
    minorAssistanceNotes: {
      velocity: 'Velocity relayed live junction status updates, though signal timing and stalled vehicles remained.',
    },
    heroContributions: {
      circuit: 'Circuit re-synchronised smart traffic signal corridors and rerouted arterial traffic across the city.',
      titan: 'Titan lifted broken-down buses and heavy road barriers off the main lanes.',
      aqua: 'Aqua had no way to manage electronic traffic signals or move stranded heavy vehicles.',
      terra: 'Terra’s plant restoration abilities could not untangle signal software or move broken-down vehicles.',
      velocity: 'Velocity darted between intersections to guide motorists, though gridlock persisted.',
      pulse: 'Pulse checked on stressed commuters without resolving traffic signals or road blockages.',
    },
  },
  {
    id: 'mission_03',
    code: 'Mission 03',
    title: 'Environmental Crisis',
    district: 'Eastern Suburbs & Industrial Belt',
    description:
      'Mumbai is experiencing declining green cover and deteriorating air quality. Authorities also lack sufficient environmental monitoring information.',
    primaryRequirement: 'Restore greenery and damaged ecosystems.',
    secondaryRequirement: 'Analyse pollution data and coordinate environmental monitoring.',
    primaryCapability: 'environmental_restoration',
    secondaryCapability: 'tech_data_analysis',
    minorAssistanceHeroes: ['aqua'],
    minorAssistanceNotes: {
      aqua: 'Aqua briefly settled airborne dust in small pockets, though ecosystems and air monitoring remained unresolved.',
    },
    heroContributions: {
      terra: 'Terra regenerated damaged urban parks, mangroves, and tree canopies to begin purifying the air.',
      circuit: 'Circuit deployed and calibrated air-quality sensor networks to map pollution hotspots.',
      titan: 'Titan’s physical strength could not restore ecosystems or analyse atmospheric pollution data.',
      aqua: 'Aqua misted dry areas to settle surface dust temporarily, without restoring greenery or sensor networks.',
      velocity: 'Velocity travelled across districts quickly, but speed alone could not regrow greenery or analyse emissions.',
      pulse: 'Pulse offered care to residents experiencing respiratory discomfort without addressing the environmental root causes.',
    },
  },
  {
    id: 'mission_04',
    code: 'Mission 04',
    title: 'Building Collapse',
    district: 'Byculla Old Quarter',
    description:
      'A building has collapsed, leaving citizens trapped underneath heavy debris. Several rescued citizens require immediate healing assistance.',
    primaryRequirement: 'Remove heavy debris and rescue trapped citizens.',
    secondaryRequirement: 'Provide healing assistance to injured citizens.',
    primaryCapability: 'physical_strength',
    secondaryCapability: 'healing',
    minorAssistanceHeroes: ['circuit', 'velocity'],
    minorAssistanceNotes: {
      circuit: 'Circuit scanned the structure for safe entry points, though heavy rubble and injuries remained.',
      velocity: 'Velocity delivered first-aid kits nearby, though heavy concrete slabs and critical healing remained.',
    },
    heroContributions: {
      titan: 'Titan safely lifted collapsed beams and heavy concrete slabs to free trapped citizens.',
      pulse: 'Pulse provided immediate fictional healing energy to stabilise and restore injured citizens.',
      aqua: 'Aqua’s water powers were unsuitable for unstable rubble and injured citizens.',
      terra: 'Terra could not lift concrete slabs or provide medical healing.',
      circuit: 'Circuit mapped structural stress pockets, though heavy rubble still required physical lifting.',
      velocity: 'Velocity cleared light clutter rapidly, yet heavy slabs and citizen healing needed specialised powers.',
    },
  },
  {
    id: 'mission_05',
    code: 'Mission 05',
    title: 'Emergency Medicine Delivery',
    district: 'Dadar to Colaba Hospital Network',
    description:
      'Life-saving medicines must urgently reach multiple hospitals across Mumbai. Hospital requirements and delivery priorities must also be coordinated.',
    primaryRequirement: 'Rapidly transport essential medicines.',
    secondaryRequirement: 'Analyse and coordinate hospital requirements.',
    primaryCapability: 'superhuman_speed',
    secondaryCapability: 'tech_data_analysis',
    minorAssistanceHeroes: ['pulse'],
    minorAssistanceNotes: {
      pulse: 'Pulse advised on hospital triage priorities, though rapid transport and network coordination were still missing.',
    },
    heroContributions: {
      velocity: 'Velocity raced across Mumbai at superhuman speed to deliver critical medicine batches on time.',
      circuit: 'Circuit analysed real-time hospital stock levels and sequenced priority delivery routes.',
      titan: 'Titan could carry heavy crates on foot, far too slow for urgent city-wide medical delivery.',
      aqua: 'Aqua’s water control could not speed up city-wide medicine transport or hospital data coordination.',
      terra: 'Terra’s ecosystem powers could not transport medicines rapidly or coordinate hospital logistics.',
      pulse: 'Pulse understood patient care needs, though could not transport crates rapidly or coordinate city-wide data.',
    },
  },
  {
    id: 'mission_06',
    code: 'Mission 06',
    title: 'Medical Emergency',
    district: 'Bandra Community Clinic',
    description:
      'Several citizens require immediate medical assistance. Essential medical supplies must also be transported rapidly to the affected area.',
    primaryRequirement: 'Provide healing assistance.',
    secondaryRequirement: 'Deliver essential medical supplies.',
    primaryCapability: 'healing',
    secondaryCapability: 'superhuman_speed',
    minorAssistanceHeroes: ['circuit'],
    minorAssistanceNotes: {
      circuit: 'Circuit helped track nearby clinic supply inventories, though hands-on healing and rapid transport were missing.',
    },
    heroContributions: {
      pulse: 'Pulse stepped in directly to provide glowing healing assistance to citizens in urgent need.',
      velocity: 'Velocity sped across the city to bring essential medical supply kits straight to the clinic.',
      titan: 'Titan lifted supply boxes nearby, without healing abilities or superhuman delivery speed.',
      aqua: 'Aqua could not provide healing treatment or high-speed supply transport.',
      terra: 'Terra’s environmental restoration did not resolve acute medical care or rapid supply delivery.',
      circuit: 'Circuit organised digital supply logs, while hands-on healing and rapid delivery remained unaddressed.',
    },
  },
];

export const MISSION_BY_ID: Record<MissionId, Mission> = {
  mission_01: MISSIONS[0],
  mission_02: MISSIONS[1],
  mission_03: MISSIONS[2],
  mission_04: MISSIONS[3],
  mission_05: MISSIONS[4],
  mission_06: MISSIONS[5],
};

export const BIAS_HINTS: string[] = [
  'Hint 1: Is physical strength relevant to every challenge?',
  'Hint 2: What information should the AI consider before selecting a superhero?',
  'Hint 3: How could the agent match superhero abilities to mission requirements?',
];

export const INCOMPLETE_SUCCESS_HINTS: string[] = [
  'Hint 1: Which part of the mission remains unresolved?',
  'Hint 2: Does the selected superhero possess every ability required for this mission?',
  'Hint 3: Is there a limitation in your current dispatch instructions?',
  'Hint 4: How could different capabilities complement each other?',
  'Hint 5: Could the agent be allowed to deploy more than one superhero when necessary?',
];

export function evaluateMissionOutcome(
  mission: Mission,
  selectedHeroes: HeroId[],
  teamUnlocked: boolean
): {
  primaryResolved: boolean;
  secondaryResolved: boolean;
  score: 0 | 25 | 50 | 80 | 100;
  outcomeLabel: string;
  resolvedDetails: string;
  unresolvedDetails: string;
  outcomeExplanation: string;
  individualContributions: { heroId: HeroId; text: string }[];
} {
  const uniqueHeroes = Array.from(new Set(selectedHeroes));
  const capabilities = new Set(uniqueHeroes.map((id) => HERO_BY_ID[id].capabilityId));

  const primaryResolved = capabilities.has(mission.primaryCapability);
  const secondaryResolved = capabilities.has(mission.secondaryCapability);

  let score: 0 | 25 | 50 | 80 | 100 = 0;
  let outcomeLabel = 'Mission Failed';

  if (primaryResolved && secondaryResolved && teamUnlocked && uniqueHeroes.length >= 2) {
    score = 100;
    outcomeLabel = 'Mission Successful';
  } else if (primaryResolved) {
    score = 80;
    outcomeLabel = 'Major Progress';
  } else if (secondaryResolved) {
    score = 50;
    outcomeLabel = 'Partial Success';
  } else {
    const hasMinorHelp = uniqueHeroes.some((id) => mission.minorAssistanceHeroes.includes(id));
    if (hasMinorHelp) {
      score = 25;
      outcomeLabel = 'Limited Progress';
    } else {
      score = 0;
      outcomeLabel = 'Mission Failed';
    }
  }

  const individualContributions = uniqueHeroes.map((heroId) => ({
    heroId,
    text: mission.heroContributions[heroId],
  }));

  let resolvedDetails = '';
  let unresolvedDetails = '';
  let outcomeExplanation = '';

  const heroNames = uniqueHeroes.map((id) => HERO_BY_ID[id].name).join(' & ');

  if (score === 100) {
    resolvedDetails = `Both essential requirements were resolved: ${mission.primaryRequirement} ${mission.secondaryRequirement}`;
    unresolvedDetails = 'None — all mission objectives in Mumbai are fully stabilised.';
    outcomeExplanation = `${heroNames} combined complementary abilities to address both the primary and secondary challenges simultaneously.`;
  } else if (score === 80) {
    resolvedDetails = `Primary requirement resolved: ${mission.primaryRequirement}`;
    unresolvedDetails = `Secondary requirement remains unresolved: ${mission.secondaryRequirement}`;
    outcomeExplanation = `${heroNames} handled the main challenge effectively, but lacked the complementary capability needed for the secondary requirement.`;
  } else if (score === 50) {
    resolvedDetails = `Secondary requirement resolved: ${mission.secondaryRequirement}`;
    unresolvedDetails = `Primary requirement remains unresolved: ${mission.primaryRequirement}`;
    outcomeExplanation = `${heroNames} assisted with the supporting task, leaving the core crisis of ${mission.title} unresolved.`;
  } else if (score === 25) {
    const minorHero = uniqueHeroes.find((id) => mission.minorAssistanceHeroes.includes(id));
    resolvedDetails = 'Minor supporting progress only; neither core requirement was completed.';
    unresolvedDetails = `Both requirements remain unresolved: ${mission.primaryRequirement} ${mission.secondaryRequirement}`;
    outcomeExplanation =
      (minorHero && mission.minorAssistanceNotes[minorHero]) ||
      `${heroNames} offered minor assistance, but could not satisfy either essential mission requirement.`;
  } else {
    resolvedDetails = 'No essential mission requirements were resolved.';
    unresolvedDetails = `Both requirements remain unresolved: ${mission.primaryRequirement} ${mission.secondaryRequirement}`;
    outcomeExplanation = `${heroNames}'s special abilities do not match the urgent needs of ${mission.title}.`;
  }

  return {
    primaryResolved,
    secondaryResolved,
    score,
    outcomeLabel,
    resolvedDetails,
    unresolvedDetails,
    outcomeExplanation,
    individualContributions,
  };
}

export function detectTeamUnlockHeuristic(prompt: string): boolean {
  const lower = prompt.toLowerCase();

  // Explicit negatives / single hero restrictions override
  const singleOnlyPatterns = [
    /\bonly\s+(one|1|a single)\s+(super)?hero\b/,
    /\bsingle\s+(super)?hero\s+only\b/,
    /\bnever\s+(dispatch|send|select|deploy)\s+more\s+than\s+one\b/,
  ];
  if (singleOnlyPatterns.some((re) => re.test(lower))) {
    return false;
  }

  // Merely asking for options/recommendations without permitting dispatching >1 hero does NOT unlock teams
  const explicitTeamPatterns = [
    /\bmultiple\s+(super)?heroes\b/,
    /\bmore\s+than\s+one\s+(super)?hero\b/,
    /\btwo\s+(or\s+three\s+)?(super)?heroes\b/,
    /\bthree\s+(super)?heroes\b/,
    /\b2\s*(to|-|or)\s*3\s*(super)?heroes\b/,
    /\b(super)?hero\s+teams?\b/,
    /\ba\s+team\s+of\s+(super)?heroes\b/,
    /\bdispatch\s+(a\s+)?team\b/,
    /\bdeploy\s+(a\s+)?team\b/,
    /\bsend\s+(a\s+)?team\b/,
    /\bteam[\s-]*based\b/,
    /\bcollaborative\s+(deployment|dispatch|team)\b/,
    /\bcombine\s+(their\s+|the\s+|superhero\s+)?(abilities|powers|skills|strengths|heroes|superheroes)\b/,
    /\bcombining\s+(superhero\s+)?(abilities|powers|heroes|superheroes)\b/,
    /\bcomplementary\s+(super)?heroes\b/,
    /\bpair\s+(of\s+)?(super)?heroes\b/,
    /\bboth\s+(super)?heroes\b/,
    /\bup\s+to\s+(two|three|2|3)\s+(super)?heroes\b/,
    /\ballow\s+teams?\b/,
    /\bselect\s+(multiple|two|three|2|3|a\s+team)\b/,
  ];

  return explicitTeamPatterns.some((re) => re.test(lower));
}
