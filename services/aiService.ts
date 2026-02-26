
import { GoogleGenAI, Type } from "@google/genai";
import { RealmId, Scenario } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_PROMPT = `
You are 'CliMatrix', an immersive planetary simulation engine.
Goal: Present a Climate Tipping Point scenario based on PERSONAL, INDIVIDUAL CHOICES.

CRITICAL RULES:
1. SCALE: Every scenario MUST be about an individual person's everyday choice (e.g., buying a product, choosing transport, diet, energy use).
2. IMPACT: Connect the personal choice directly to the massive global climate consequence in the specific Realm.
3. LANGUAGE: Use SIMPLE, URGENT, and VISCERAL English. MAX 20 WORDS for scenario text.
4. OPTIONS: Provide EXACTLY 4 options. MAX 5 WORDS per option. Instant comprehension is key.
5. INTEGRITY: 'integrityChange' range is -30 to +15. At least one choice MUST be a positive contribution (+5 to +15).
6. NARRATIVE: 'narrativeOutcome' describes the immediate global butterfly effect of that one personal choice. MAX 10 WORDS.
7. UNIQUENESS: Never repeat common tropes. Be highly specific, weird, and creative. If the user is in Amazonia, talk about their specific purchase of a rare wood table or a chocolate bar.
`;

const REALM_TOPICS: Record<string, string[]> = {
  'AMAZONIA': [
    'Your craving for cheap beef', 
    'A "rare" exotic wood floor choice', 
    'The palm oil in your favorite snack', 
    'Buying "eco-tourism" flights to the jungle', 
    'Investing in gold jewelry of unknown origin', 
    'Choosing fast-fashion made from rayon',
    'Purchasing uncertified tropical charcoal'
  ],
  'THE ABYSS': [
    'Buying a cheap plastic toy for a single use', 
    'Your weekly "bottom-trawled" seafood dinner', 
    'Microplastics in your exfoliating face wash', 
    'Discarding a vape battery in the street', 
    'Choosing a sunscreen that kills coral', 
    'Using a single-use coffee pod',
    'Your demand for cheap imported electronics via ship'
  ],
  'AETHER': [
    'Your decision to take a 45-minute flight', 
    'Setting your home thermostat to 24°C in winter', 
    'The "overnight shipping" on a heavy item', 
    'Leaving your high-end gaming PC on 24/7', 
    'Buying a new smartphone every single year', 
    'The methane impact of your dairy-heavy diet',
    'Idling your engine while waiting outside'
  ],
  'METROPOLIS': [
    'Your addiction to ultra-fast fashion shipping', 
    'Ordering daily food delivery in plastic containers', 
    'Choosing a heavy SUV for city commuting', 
    'Wasting 30% of your weekly grocery haul', 
    'Running the dishwasher for just three plates', 
    'Using "flushable" wipes that clog sea-filters',
    'Your demand for out-of-season air-freighted fruit'
  ]
};

export const generateInitialScenario = async (realmName: string): Promise<Scenario> => {
  const upperName = realmName.toUpperCase();
  const topics = REALM_TOPICS[upperName] || ['personal habits', 'consumer choices', 'individual lifestyle'];
  
  // High-entropy randomization to ensure the first question is always different
  const randomTopic = topics[Math.floor(Math.random() * topics.length)];
  const timestamp = Date.now();
  const entropy = Math.random().toString(36).substring(7);

  const prompt = `
    Context: Initial Realm Entry.
    Realm: ${realmName}. 
    Focus Topic: ${randomTopic}.
    Entropy: ${entropy}-${timestamp}. 
    Task: Start the simulation with a unique personal choice scenario. 
    ENFORCE: Personal-scale decision only.
  `;
  
  return fetchScenario(prompt);
};

export const generateNextScenario = async (realmName: string, previousContext: string, choiceMade: string): Promise<Scenario> => {
  const timestamp = Date.now();
  const prompt = `
    Realm: ${realmName}.
    History: ${previousContext} -> User chose: ${choiceMade}.
    Timestamp: ${timestamp}.
    
    Task: Generate the NEXT personal choice. 
    It must feel like a logical follow-up or a new unrelated personal dilemma in the same realm.
    DO NOT repeat the previous scenario. Make it totally fresh.
  `;
  return fetchScenario(prompt);
};

async function fetchScenario(promptText: string): Promise<Scenario> {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: promptText,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING, description: "Scenario text (max 20 words)" },
          options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING, description: "Action text (max 5 words)" },
                integrityChange: { type: Type.INTEGER, description: "Impact (-30 to +15)" },
                narrativeOutcome: { type: Type.STRING, description: "Outcome (max 10 words)" }
              },
              required: ["id", "text", "integrityChange", "narrativeOutcome"]
            }
          }
        },
        required: ["id", "text", "options"]
      },
      temperature: 1.0, // High temperature to encourage maximum uniqueness
    }
  });

  if (response.text) {
    const scenario = JSON.parse(response.text) as Scenario;
    
    // Explicitly shuffle options
    if (scenario.options && Array.isArray(scenario.options)) {
      for (let i = scenario.options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [scenario.options[i], scenario.options[j]] = [scenario.options[j], scenario.options[i]];
      }
    }
    
    return scenario;
  }
  
  throw new Error("Failed to generate scenario");
}
