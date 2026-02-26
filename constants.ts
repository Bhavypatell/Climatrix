import { RealmData } from './types';

export const ASSETS = {
  // Switched to GitHub Raw for reliable hotlinking with CORS support
  EARTH_MAP: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg',
  EARTH_SPECULAR: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg',
  EARTH_NORMAL: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg',
  EARTH_CLOUDS: 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png',
  GALAXY_BG: 'https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png'
};

export const REALM_IMAGES = {
  AMAZON: 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?q=80&w=2074&auto=format&fit=crop', // Dark Forest
  OCEAN: 'https://images.unsplash.com/photo-1468581264429-2548ef9eb732?q=80&w=2074&auto=format&fit=crop', // Dark Ocean
  ARCTIC: 'https://images.unsplash.com/photo-1548200673-a669147d3c5f?q=80&w=2069&auto=format&fit=crop', // High contrast Glacier/Ice
  ATMOSPHERE: 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?q=80&w=2051&auto=format&fit=crop', // Storm clouds
  URBAN: 'https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?q=80&w=2070&auto=format&fit=crop' // Dark City
};

export const INTRO_TEXT = [
  "YEAR: 2099",
  "CRITICAL FAILURE",
  "BIOSPHERE COLLAPSING...",
  "PROTOCOL: LAST RESORT",
  "PREVENT EXTINCTION."
];

export const REALMS: RealmData[] = [
  {
    id: 'amazon',
    name: 'AMAZONIA',
    description: 'The Lungs of the World. State: Necrosis.',
    backgroundImage: REALM_IMAGES.AMAZON,
    integrity: 45,
    scenarios: [
      {
        id: 'fire_road',
        text: "ALERT: Paramilitary forces have seized Sector 4 to construct an illegal lithium extraction highway. The local canopy is already igniting.",
        options: [
          {
            id: 'A',
            text: "Authorize Sabotage: Allow guardians to destroy machinery.",
            narrativeOutcome: "Equipment destroyed. Violence escalated. The forest is saved for now, but blood was spilled on the roots.",
            integrityChange: 5
          },
          {
            id: 'B',
            text: "Diplomatic Sanction: Freeze assets of the mining corporation.",
            narrativeOutcome: "Assets frozen. The corporation accelerates extraction to recoup losses before enforcement arrives.",
            integrityChange: -10
          },
          {
            id: 'C',
            text: "Bio-Intervention: Deploy rapid-growth fungal spores.",
            narrativeOutcome: "The road is consumed by biomass. However, the spores have mutated and are now consuming healthy flora.",
            integrityChange: -15
          },
          {
            id: 'D',
            text: "Do Nothing: Observation only.",
            narrativeOutcome: "The highway is completed. 50,000 hectares lost instantly.",
            integrityChange: -25
          }
        ]
      }
    ]
  },
  {
    id: 'ocean',
    name: 'THE ABYSS',
    description: 'Global Heat Sink. State: Acidification.',
    backgroundImage: REALM_IMAGES.OCEAN,
    integrity: 50,
    scenarios: [
      {
        id: 'coral_bleach',
        text: "The Great Barrier Reef's final stronghold is undergoing a mass bleaching event due to a sudden thermal spike.",
        options: [
          {
            id: 'A',
            text: "Deploy locally: Save the Reef stronghold.",
            narrativeOutcome: "The Reef survives as a museum piece. The surrounding ocean continues to boil.",
            integrityChange: -5
          },
          {
            id: 'B',
            text: "Disperse globally: Slight temperature drop worldwide.",
            narrativeOutcome: "The global temperature drops by 0.01C. It is not enough. The Reef dies instantly.",
            integrityChange: -10
          },
          {
            id: 'C',
            text: "Genetic mod: Release heat-resistant coral spawn.",
            narrativeOutcome: "The modified coral thrives but outcompetes all natural marine life, creating a monoculture.",
            integrityChange: -5
          },
          {
            id: 'D',
            text: "Iron Fertilization: Induce algae bloom.",
            narrativeOutcome: "Massive carbon capture achieved, but the resulting algae die-off creates a dead zone.",
            integrityChange: 5
          }
        ]
      }
    ]
  },
  {
    id: 'atmosphere',
    name: 'AETHER',
    description: 'The Sky Layer. State: Toxic.',
    backgroundImage: REALM_IMAGES.ATMOSPHERE,
    integrity: 60,
    scenarios: [
      {
        id: 'solar_dim',
        text: "Particulate density is critical. Crop failure projected at 90%. We can inject sulfur aerosols to dim the sun.",
        options: [
          {
            id: 'A',
            text: "Inject Sulfur: Dim the sun.",
            narrativeOutcome: "Crops survive. However, monsoon patterns shift, creating a drought that kills millions.",
            integrityChange: -10
          },
          {
            id: 'B',
            text: "Do nothing: Let the natural cycle proceed.",
            narrativeOutcome: "Famine begins. The sky remains blue, but there is no food.",
            integrityChange: -25
          },
          {
            id: 'C',
            text: "Carbon Scrubbers: Maximize industrial intake.",
            narrativeOutcome: "Energy requirements for the scrubbers accelerate fossil fuel usage elsewhere.",
            integrityChange: -5
          },
          {
            id: 'D',
            text: "Cloud Seeding: Force rain over farmlands.",
            narrativeOutcome: "Floods destroy the crops we tried to save. The weather systems are too chaotic.",
            integrityChange: -20
          }
        ]
      }
    ]
  },
  {
    id: 'urban',
    name: 'METROPOLIS',
    description: 'Human Hives. State: Overload.',
    backgroundImage: REALM_IMAGES.URBAN,
    integrity: 40,
    scenarios: [
      {
        id: 'water_wars',
        text: "Megacity One is out of water. A neighboring agricultural state has reserves.",
        options: [
          {
            id: 'A',
            text: "Seize the water: Divert to the city.",
            narrativeOutcome: "The city survives. The farms die. Next year, there will be water, but no food.",
            integrityChange: -15
          },
          {
            id: 'B',
            text: "Ration: Cut city usage by 90%.",
            narrativeOutcome: "Riots ensue. The government falls. The infrastructure collapses.",
            integrityChange: -30
          },
          {
            id: 'C',
            text: "Desalination: Emergency nuclear power.",
            narrativeOutcome: "Water flows, but the nuclear waste is dumped into the already acidifying ocean.",
            integrityChange: -10
          },
          {
            id: 'D',
            text: "Recycle: 100% waste reclamation.",
            narrativeOutcome: "Disease outbreaks occur due to filter failures, but the water supply stabilizes.",
            integrityChange: 5
          }
        ]
      }
    ]
  }
];

export const COLORS = {
  ATMOSPHERE_GLOW: '#4ca1ff',
  UI_ACCENT: '#00f0ff',
  WARNING: '#ff3333',
  SUCCESS: '#33ff88'
};

export const GESTURE_CONFIDENCE_THRESHOLD = 0.8;