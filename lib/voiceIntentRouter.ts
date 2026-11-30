import { CityLocation, AirData, FamilyView, AQIBandInfo, HourlyReading } from '@/types';
import { AppTab } from '@/context/AppContext';
import { ALL_CITIES_CATALOG, searchLocalCities } from './citiesData';
import { hasEmergencySymptoms } from './medicalSafety';
import { getAQIBand } from './aqi';
import { calculateBestTimeWindow } from './outdoorGuidance';
import { GLOSSARY_TERMS, TermDetail } from '@/data/terms';

export type VoiceIntentType =
  | 'EMERGENCY'
  | 'VOICE_GUIDE'
  | 'SET_LANGUAGE'
  | 'SET_CITY'
  | 'SET_PERSONA'
  | 'DIURNAL_WINDOW'
  | 'DIY_ACTION'
  | 'BREATHE'
  | 'TERM_MEANING'
  | 'SHARE_POSTER'
  | 'GENERAL_ADVICE';

export interface VoiceIntentResult {
  intent: VoiceIntentType;
  spokenResponse: string; // The exact text synthesized and read aloud to the user
  displayHeading: string;
  displayDetails: string;
  detectedLanguage: 'hi' | 'mr' | 'en' | 'bn' | 'ta' | 'te';
  actionPayload?: {
    targetCity?: CityLocation;
    targetPersona?: FamilyView;
    targetLanguage?: 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te';
    targetTab?: AppTab;
    targetCareSubTab?: 'breathe' | 'learn' | 'terms';
    highlightTermId?: string;
    highlightActionId?: string;
    cleanestHour?: number;
    cleanestWindowStr?: string;
    triggerDial112?: boolean;
    openCommandsGuide?: boolean;
  };
}

// Map common Devanagari city names to standard catalog names
const DEVANAGARI_CITY_MAP: Record<string, string> = {
  'दिल्ली': 'Delhi',
  'नई दिल्ली': 'New Delhi',
  'नोएडा': 'Noida',
  'गुड़गांव': 'Gurugram',
  'गुरुग्राम': 'Gurugram',
  'मुंबई': 'Mumbai',
  'बॉम्बे': 'Mumbai',
  'पुणे': 'Pune',
  'पुना': 'Pune',
  'बेंगलुरु': 'Bengaluru',
  'बैंगलोर': 'Bengaluru',
  'कोलकाता': 'Kolkata',
  'कलकत्ता': 'Kolkata',
  'चेन्नई': 'Chennai',
  'मद्रास': 'Chennai',
  'हैदराबाद': 'Hyderabad',
  'अहमदाबाद': 'Ahmedabad',
  'जयपुर': 'Jaipur',
  'लखनऊ': 'Lucknow',
  'पटना': 'Patna',
  'चंडीगढ़': 'Chandigarh',
  'वाराणसी': 'Varanasi',
  'काशी': 'Varanasi',
  'बनारस': 'Varanasi',
  'कानपुर': 'Kanpur',
  'आगरा': 'Agra',
  'भोपाल': 'Bhopal',
  'इंदौर': 'Indore',
  'नागपुर': 'Nagpur',
  'गाजियाबाद': 'Ghaziabad',
  'फरीदाबाद': 'Faridabad',
  'सूरत': 'Surat',
  'रांची': 'Ranchi',
  'गुवाहाटी': 'Guwahati',
  'कोच्चि': 'Kochi',
};

// Persona keywords in English, Hindi, and Marathi
const PERSONA_PATTERNS = {
  child: [
    /child/i, /kid/i, /baby/i, /infant/i, /toddler/i, /bacch[aeio]/i, /bach[aeio]/i, /school/i,
    /बच्चा/i, /बच्चे/i, /बालक/i, /स्कूल/i,
    /मूल/i, /मुलाला/i, /लहान/i, /शाळा/i,
  ],
  asthmatic: [
    /asthma/i, /inhaler/i, /bronch/i, /wheez/i, /dama/i, /dam/i,
    /दमा/i, /अस्थमा/i, /इन्हेलर/i,
    /दम्याचा/i, /दम/i,
  ],
  elderly: [
    /elderly/i, /senior/i, /grandpa/i, /grandma/i, /old/i, /aging/i, /bujurg/i, /dada/i, /dadi/i,
    /बुजुर्ग/i, /दादा/i, /दादी/i, /नाना/i, /नानी/i, /वृद्ध/i,
    /म्हातारे/i, /आजी/i, /आजोबा/i,
  ],
  pregnant: [
    /pregnant/i, /pregnancy/i, /expecting/i, /maternity/i, /garbhwati/i,
    /गर्भवती/i, /गर्भ/i,
    /गरोदर/i,
  ],
  outdoor_worker: [
    /worker/i, /labor/i, /commute/i, /delivery/i, /traffic/i, /driver/i,
    /कामगार/i, /मजदूर/i, /ड्राइवर/i, /ट्रैफिक/i,
    /कष्टकरी/i,
  ],
  whole_family: [
    /whole\s*family/i, /family/i, /everyone/i, /all\s*family/i,
    /परिवार/i, /सबके\s*लिए/i, /पूरा\s*परिवार/i,
    /कुटुंब/i, /सर्व\s*कुटुंब/i, /सगळे/i,
  ],
};

/**
 * Detect language script or cues from spoken input
 */
export function detectSpokenLanguage(text: string): 'hi' | 'mr' | 'en' | 'bn' | 'ta' | 'te' {
  if (/[\u0900-\u097F]/.test(text)) {
    // Devanagari script: check if specifically Marathi
    if (/आहे|नाही|कधी|कसा|माझ्या|मुलाला|शाळा|जावे|करू|होतो|झाला/.test(text)) {
      return 'mr';
    }
    return 'hi';
  }
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';

  // Hinglish / Marathi in Latin script checks
  const lower = text.toLowerCase();
  if (/\b(ahe|maza|mulala|shala|kadhi|kasa|karu|aahe)\b/.test(lower)) return 'mr';
  if (/\b(kya|kab|kaise|hawa|saaf|bachha|bujurg|batao|rahegi|shuru)\b/.test(lower)) return 'hi';

  return 'en';
}

/**
 * Resolves the language to respond in.
 * Prioritizes the user's explicitly selected app language (context.activeLanguage)
 * so that English, Marathi, Tamil, Telugu, and Bengali users always receive answers
 * in their selected language rather than defaulting to Hindi.
 */
export function resolveTargetLanguage(
  text: string,
  activeLanguage?: string
): 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te' {
  // 1. Explicit script markers for regional Indian scripts
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta'; // Tamil script
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te'; // Telugu script
  if (/[\u0980-\u09FF]/.test(text)) return 'bn'; // Bengali script
  if (/[\u0900-\u097F]/.test(text)) {
    if (/आहे|नाही|कधी|कसा|माझ्या|मुलाला|शाळा|जावे|करू|होतो|झाला/.test(text) || activeLanguage === 'mr') {
      return 'mr';
    }
    return 'hi';
  }

  // 2. Prioritize user's explicitly selected app language
  const validLanguages: Array<'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te'> = ['en', 'hi', 'mr', 'bn', 'ta', 'te'];
  const userLang = (activeLanguage || '').toLowerCase() as any;
  if (validLanguages.includes(userLang)) {
    // If user has selected English, always reply in English for Latin/English queries
    if (userLang === 'en') {
      return 'en';
    }
    // If user has selected Marathi, Tamil, Telugu, Bengali, or Hindi, honor their selection
    return userLang;
  }

  // 3. Fallback to spoken script detection
  return detectSpokenLanguage(text);
}

/**
 * Detect language switch intent in voice query (e.g. "speak in English", "मराठीत बोला", "हिंदी में बोलो")
 */
export function detectLanguageSwitchIntent(text: string): 'en' | 'hi' | 'mr' | 'bn' | 'ta' | 'te' | null {
  const lower = text.toLowerCase().trim();
  if (
    /speak\s+(in\s+)?english|switch\s+(to\s+)?english|change\s+to\s+english|english\s+please|english\s+me\s+bolo|इंग्लिश\s*(में|बोलो|करा)|इंग्रजीत\s*बोला/i.test(lower)
  ) {
    return 'en';
  }
  if (
    /speak\s+(in\s+)?hindi|switch\s+(to\s+)?hindi|change\s+to\s+hindi|hindi\s+please|हिंदी\s*(में|बोलो|करा)|हिन्दी\s*(में|बोलो)|हिंदी\s*में\s*बताइए|हिंदी\s*में\s*बोलो/i.test(lower) ||
    /हिंदी\s*में/i.test(text)
  ) {
    return 'hi';
  }
  if (
    /speak\s+(in\s+)?marathi|switch\s+(to\s+)?marathi|change\s+to\s+marathi|marathi\s+please|मराठी\s*(मध्ये|बोलो|करा)|मराठीत\s*बोला|मराठीत\s*सांगा/i.test(lower) ||
    /मराठीत/i.test(text)
  ) {
    return 'mr';
  }
  if (
    /speak\s+(in\s+)?tamil|switch\s+(to\s+)?tamil|change\s+to\s+tamil|tamil\s+please|தமிழில்\s*பேசுங்கள்/i.test(lower) ||
    /தமிழில்/i.test(text)
  ) {
    return 'ta';
  }
  if (
    /speak\s+(in\s+)?telugu|switch\s+(to\s+)?telugu|change\s+to\s+telugu|telugu\s+please|తెలుగులో\s*మాట్లాడండి/i.test(lower) ||
    /తెలుగులో/i.test(text)
  ) {
    return 'te';
  }
  if (
    /speak\s+(in\s+)?bengali|switch\s+(to\s+)?bengali|change\s+to\s+bengali|bengali\s+please|বাংলায়\s*বলুন/i.test(lower) ||
    /বাংলায়/i.test(text)
  ) {
    return 'bn';
  }
  return null;
}

/**
 * Extract target city from spoken query
 */
export function extractCityFromSpeech(text: string): CityLocation | null {
  const lower = text.toLowerCase();

  // 1. Direct Devanagari match
  for (const [devWord, engCity] of Object.entries(DEVANAGARI_CITY_MAP)) {
    if (text.includes(devWord)) {
      const found = ALL_CITIES_CATALOG.find(
        (c) => c.name.toLowerCase() === engCity.toLowerCase()
      );
      if (found) return found;
    }
  }

  // 2. English names & aliases match
  for (const city of ALL_CITIES_CATALOG) {
    const cityNameLower = city.name.toLowerCase();
    // Word boundary check to avoid partial substrings (e.g. "or" in "indoor")
    const regex = new RegExp(`\\b${cityNameLower}\\b`, 'i');
    if (regex.test(lower)) {
      return city;
    }

    if (city.aliases) {
      for (const alias of city.aliases) {
        const aliasLower = alias.toLowerCase();
        const aliasRegex = new RegExp(`\\b${aliasLower}\\b`, 'i');
        if (aliasRegex.test(lower)) {
          return city;
        }
      }
    }
  }

  return null;
}

/**
 * Extract target persona from spoken query
 */
export function extractPersonaFromSpeech(text: string): FamilyView | null {
  for (const [personaKey, patterns] of Object.entries(PERSONA_PATTERNS)) {
    for (const pat of patterns) {
      if (pat.test(text)) {
        return personaKey as FamilyView;
      }
    }
  }
  return null;
}

/**
 * Match a spoken query to an exact glossary term or general glossary request.
 */
export function matchGlossaryTerm(text: string): { term: TermDetail | null; isGlossaryRequest: boolean } {
  const normalized = text.toLowerCase().trim();

  // 1. General glossary intent keywords
  const isGeneralGlossary =
    /^(what\s+are\s+the\s+)?(glossary|terms|dictionary|definitions)\b/i.test(normalized) ||
    /explain\s+terms|terms\s+meaning|open\s+glossary|view\s+glossary|air\s+quality\s+terms/i.test(normalized) ||
    /शब्दावली|शब्दकोश|पारिभाषिक|सारे शब्द|शब्दों का मतलब/i.test(normalized) ||
    /शब्दसंग्रह|शब्दावली\s*उघडा|संज्ञा/i.test(normalized);

  // If general glossary inquiry without a specific term:
  if (
    isGeneralGlossary &&
    !/pm\s*2\.?5|pm\s*10|aqi|ozone|inversion|hepa|n95|smog|parali|stubble|merv|cpcb|ug\/?m3/i.test(normalized)
  ) {
    return { term: null, isGlossaryRequest: true };
  }

  // 2. Exact or aliased term matches (checked in priority order)
  // PM2.5
  if (/pm\s*2\.?5|पीएम\s*२\.?५|पीएम\s*2\.?5|fine\s*particulate/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'pm25');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // PM10
  if (/pm\s*10|पीएम\s*१०|पीएम\s*10|coarse\s*dust/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'pm10');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // AQI / Air Quality Index
  if (
    /\baqi\b|air\s*quality\s*index|एक्यूआई|एक्यूआय|हवा\s*गुणवत्ता\s*निर्देशांक/i.test(normalized) &&
    !/what\s+is\s+the\s+aqi\s+in\b|aqi\s+kitna\s+hai|current\s+aqi\b|delhi\s+aqi|mumbai\s+aqi/i.test(normalized)
  ) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'aqi');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Temperature Inversion
  if (/inversion|temperature\s*inversion|तापमान\s*उत्क्रमण|तापमान\s*उलथापालथ/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'temperature_inversion');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Ground-level Ozone
  if (/\bozone\b|\bo3\b|ओजोन|ओझोन/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'ozone');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // HEPA Filter
  if (/hepa|हेपा/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'hepa');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // N95 Mask
  if (/n\s*95|एन\s*९५|एन\s*95|respirator/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'n95');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Smog
  if (/\bsmog\b|धुरके|स्मॉग/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'smog');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Stubble burning / Parali
  if (/stubble|parali|पराली|पेंढा/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'stubble_burning');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // GRAP
  if (/\bgrap\b|graded\s*response|ग्रैप/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'grap');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // CPCB
  if (/\bcpcb\b|सीपीसीबी|sameer\s*app|central\s*pollution\s*control/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'cpcb');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // MERV 13
  if (/merv|मर्व/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'merv13');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Micrograms per cubic metre (ug/m3)
  if (/microgram|ug\/?m3|µg\/?m³|माइक्रोग्राम|मायक्रोग्रॅम/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'ug_m3');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Bands (Good to Severe)
  if (/bands?|colour\s*bands?|color\s*bands?|कलर\s*बैंड|रंग\s*स्तर/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'bands');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Model vs Sensor
  if (/model\s*vs\s*sensor|sensor\s*reading|मॉडल\s*अनुमान|मॉडेल\s*अंदाज/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'model_vs_sensor');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // NO2
  if (/\bno2\b|nitrogen\s*dioxide|नाइट्रोजन\s*डाइऑक्साइड/i.test(normalized)) {
    const t = GLOSSARY_TERMS.find((x) => x.id === 'no2');
    if (t) return { term: t, isGlossaryRequest: false };
  }

  // Fallback alias lookup across all glossary terms
  for (const item of GLOSSARY_TERMS) {
    for (const alias of item.aliases) {
      if (normalized.includes(alias.toLowerCase())) {
        return { term: item, isGlossaryRequest: false };
      }
    }
  }

  if (isGeneralGlossary) {
    return { term: null, isGlossaryRequest: true };
  }

  return { term: null, isGlossaryRequest: false };
}

/**
 * Route Spoken Voice Query to deterministic action and spoken reply
 */
export function routeVoiceIntent(
  rawTranscript: string,
  context: {
    currentCity: CityLocation;
    currentBand: AQIBandInfo;
    currentAirData: AirData;
    currentPersona: FamilyView;
    activeLanguage: string;
  }
): VoiceIntentResult {
  const text = rawTranscript.trim();
  const lang = resolveTargetLanguage(text, context.activeLanguage);
  const lower = text.toLowerCase();
  const city = context.currentCity;
  const pm25 = context.currentAirData?.current?.pm2_5 ?? (context.currentAirData as any)?.pm25 ?? 50;
  const band = context.currentBand;

  // -------------------------------------------------------------
  // 0. LANGUAGE SWITCH INTENT (e.g. "speak in English", "मराठीत बोला", "हिंदी में बोलो")
  // -------------------------------------------------------------
  const langSwitch = detectLanguageSwitchIntent(text);
  if (langSwitch) {
    if (langSwitch === 'en') {
      return {
        intent: 'SET_LANGUAGE',
        spokenResponse: 'Switched to English. How can I help you with clean air today?',
        displayHeading: 'Language Switched: English',
        displayDetails: 'Voice and app language updated to English.',
        detectedLanguage: 'en',
        actionPayload: { targetLanguage: 'en', targetTab: 'home' },
      };
    }
    if (langSwitch === 'mr') {
      return {
        intent: 'SET_LANGUAGE',
        spokenResponse: 'मराठी भाषा सेट केली आहे. आज मी तुम्हाला स्वच्छ हवेबद्दल कशी मदत करू?',
        displayHeading: 'भाषा बदलली: मराठी',
        displayDetails: 'व्हॉइस आणि ॲप भाषा मराठीमध्ये बदलली आहे.',
        detectedLanguage: 'mr',
        actionPayload: { targetLanguage: 'mr', targetTab: 'home' },
      };
    }
    if (langSwitch === 'bn') {
      return {
        intent: 'SET_LANGUAGE',
        spokenResponse: 'বাংলা ভাষায় পরিবর্তন করা হয়েছে। আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?',
        displayHeading: 'ভাষা পরিবর্তিত: বাংলা',
        displayDetails: 'অ্যাপ ও ভয়েস ভাষা বাংলায় সেট করা হয়েছে।',
        detectedLanguage: 'bn',
        actionPayload: { targetLanguage: 'bn', targetTab: 'home' },
      };
    }
    if (langSwitch === 'ta') {
      return {
        intent: 'SET_LANGUAGE',
        spokenResponse: 'தமிழ் மொழிக்கு மாற்றப்பட்டது. நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?',
        displayHeading: 'மொழி மாற்றப்பட்டது: தமிழ்',
        displayDetails: 'பயன்பாட்டு மொழி தமிழில் மாற்றப்பட்டது.',
        detectedLanguage: 'ta',
        actionPayload: { targetLanguage: 'ta', targetTab: 'home' },
      };
    }
    if (langSwitch === 'te') {
      return {
        intent: 'SET_LANGUAGE',
        spokenResponse: 'తెలుగు భాషకు మార్చబడింది. నేను మీకు ఎలా సహాయపడగలను?',
        displayHeading: 'భాష మార్చబడింది: తెలుగు',
        displayDetails: 'యాప్ భాష తెలుగులోకి మార్చబడింది.',
        detectedLanguage: 'te',
        actionPayload: { targetLanguage: 'te', targetTab: 'home' },
      };
    }
    return {
      intent: 'SET_LANGUAGE',
      spokenResponse: 'भाषा बदलकर हिन्दी कर दी गई है। आप वायु से क्या पूछना चाहते हैं?',
      displayHeading: 'भाषा बदली गई: हिन्दी',
      displayDetails: 'वॉइस और ॲप भाषा हिन्दी में अपडेट की गई।',
      detectedLanguage: 'hi',
      actionPayload: { targetLanguage: 'hi', targetTab: 'home' },
    };
  }

  // -------------------------------------------------------------
  // 1. EMERGENCY MEDICAL INTERCEPT (Priority 1)
  // -------------------------------------------------------------
  if (
    hasEmergencySymptoms(text) ||
    /सीने\s*में\s*(दर्द|जकड़न|दबाव)/i.test(text) ||
    /सांस\s*(नहीं\s*आ\s*रही|रुक\s*रही|फूल\s*रही)/i.test(text) ||
    /छाती\s*में\s*दर्द/i.test(text) ||
    /दम\s*घुट/i.test(text) ||
    /श्वास\s*घेण्यास\s*त्रास/i.test(text) ||
    /छातीत\s*दुखत/i.test(text) ||
    /can'?t\s*breathe/i.test(text)
  ) {
    if (lang === 'mr') {
      return {
        intent: 'EMERGENCY',
        spokenResponse: 'तातडीचा इशारा! श्वास घेण्यास गंभीर त्रास होत असल्यास लगेच ११२ राष्ट्रीय आपत्कालीन सेवेला फोन करा. रुग्णाला हवेशीर आणि शांत जागी बसवा.',
        displayHeading: 'आपत्कालीन इशारा: ११२ वर त्वरित कॉल करा',
        displayDetails: 'गंभीर श्वास त्रास किंवा छातीत दुखणे जाणवल्यास त्वरित वैद्यकीय मदत घ्या.',
        detectedLanguage: 'mr',
        actionPayload: { triggerDial112: true },
      };
    }
    if (lang === 'hi') {
      return {
        intent: 'EMERGENCY',
        spokenResponse: 'आपातकालीन चेतावनी! सांस लेने में गंभीर तकलीफ होने पर तुरंत ११२ राष्ट्रीय आपातकालीन नंबर पर कॉल करें। मरीज को शांत और सुरक्षित स्थान पर बैठाएं।',
        displayHeading: 'आपातकालीन चेतावनी: 112 पर तुरंत कॉल करें',
        displayDetails: 'सांस लेने में अत्यधिक कठिनाई या सीने में दर्द होने पर तत्काल चिकित्सकीय सहायता लें।',
        detectedLanguage: 'hi',
        actionPayload: { triggerDial112: true },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'EMERGENCY',
        spokenResponse: 'জরুরি সতর্কতা! তীব্র শ্বাসকষ্ট বা বুকে ব্যথা হলে অবিলম্বে ১১২ জাতীয় জরুরি নম্বরে কল করুন। রোগীকে শান্ত ও নিরাপদ স্থানে বসান।',
        displayHeading: 'জরুরি সতর্কতা: ১১২ নম্বরে কল করুন',
        displayDetails: 'তীব্র শ্বাসকষ্টের জন্য অবিলম্বে চিকিৎসকের সাহায্য নিন।',
        detectedLanguage: 'bn',
        actionPayload: { triggerDial112: true },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'EMERGENCY',
        spokenResponse: 'அவசர எச்சரிக்கை! கடுமையான மூச்சுத் திணறல் அல்லது நெஞ்சு வலி ஏற்பட்டால் உடனடியாக 112 என்ற தேசிய அவசர எண்ணை அழைக்கவும்.',
        displayHeading: 'மருத்துவ அவசர எச்சரிக்கை: 112 ஐ அழைக்கவும்',
        displayDetails: 'கடுமையான சுவாசப் பிரச்சனைக்கு உடனடியாக மருத்துவ உதவியை நாடுங்கள்.',
        detectedLanguage: 'ta',
        actionPayload: { triggerDial112: true },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'EMERGENCY',
        spokenResponse: 'అత్యవసర హెచ్చరిక! తీవ్రమైన శ్వాస తీసుకోవడంలో ఇబ్బంది లేదా ఛాతీ నొప్పి ఉంటే వెంటనే 112 జాతీయ అత్యవసర నంబర్‌కు కాల్ చేయండి.',
        displayHeading: 'వైద్య అత్యవసర హెచ్చరిక: 112 కు కాల్ చేయండి',
        displayDetails: 'తీవ్రమైన శ్వాసకోశ ఇబ్బందులకు తక్షణ వైద్య సహాయం తీసుకోండి.',
        detectedLanguage: 'te',
        actionPayload: { triggerDial112: true },
      };
    }
    return {
      intent: 'EMERGENCY',
      spokenResponse: 'Medical emergency warning! If you or anyone is experiencing severe breathing difficulty or chest pain, please dial 112 national emergency immediately.',
      displayHeading: 'Medical Emergency Alert: Call 112',
      displayDetails: 'Immediate medical assistance is recommended for acute respiratory distress symptoms.',
      detectedLanguage: 'en',
      actionPayload: { triggerDial112: true },
    };
  }

  // -------------------------------------------------------------
  // 1.5. VOICE COMMANDS & GUIDE INTENT ("What can I say?", etc.)
  // -------------------------------------------------------------
  if (
    /what (can|should|do) (i|we) (say|speak|ask|tell)/i.test(text) ||
    /what can (i|we) do/i.test(text) ||
    /how (does this|to) (work|use)/i.test(text) ||
    /\b(help|commands?|voice commands?|guide|options|instructions)\b/i.test(text) ||
    /क्या\s*(बोल|पूछ|कह|कर)/i.test(text) ||
    /कमांड|मदद|सहायता|गाइड/i.test(text) ||
    /काय\s*(विचार|बोल|सांग|करू)/i.test(text) ||
    /मदत/i.test(text) ||
    /কি\s*(বলতে|জিজ্ঞেস)/i.test(text) ||
    /என்ன\s*பேச/i.test(text) ||
    /ఏమి\s*(మాట్లాడాలి|అడగవచ్చు)/i.test(text) ||
    /\b(kya bolu|kya puchu|kya bol sakte|kay sangu|kay vicharu)\b/i.test(lower)
  ) {
    if (lang === 'hi') {
      const resp = 'आप वायु से हवा की स्थिति, बाहर टहलने का सुरक्षित समय, बच्चों और बुजुर्गों के लिए सावधानियां, या सस्ता DIY एयर फिल्टर बनाने के बारे में पूछ सकते हैं। उदाहरण के लिए बोलिए: क्या आज शाम बाहर टहल सकते हैं?';
      return {
        intent: 'VOICE_GUIDE',
        spokenResponse: resp,
        displayHeading: 'क्लियरहेल वायु: वॉइस कमांड्स और गाइड',
        displayDetails: 'आप प्रदूषण स्तर, बाहर निकलने का समय, परिवार सुरक्षा या DIY फिल्टर के बारे में पूछ सकते हैं।',
        detectedLanguage: 'hi',
        actionPayload: { openCommandsGuide: true, targetTab: 'home' },
      };
    }
    if (lang === 'mr') {
      const resp = 'तुम्ही वायूला हवेची गुणवत्ता, बाहेर फिरायला जाण्याची वेळ, मुलांसाठी काळजी किंवा स्वस्त एअर फिल्टर कसा बनवायचा याबद्दल विचारू शकता. उदाहरणार्थ विचारा: आज सर्वात स्वच्छ हवा कधी असेल?';
      return {
        intent: 'VOICE_GUIDE',
        spokenResponse: resp,
        displayHeading: 'क्लियरहेल वायु: व्हॉइस कमांड्स आणि मार्गदर्शक',
        displayDetails: 'हवेची स्थिती, बाहेर जाण्याची वेळ किंवा घरगुती उपाय याबद्दल थेट बोला.',
        detectedLanguage: 'mr',
        actionPayload: { openCommandsGuide: true, targetTab: 'home' },
      };
    }
    if (lang === 'bn') {
      const resp = 'আপনি বায়ুকে বাতাসের মান, বাইরে হাঁটার নিরাপদ সময়, শিশুদের যত্ন বা সাশ্রয়ী DIY এয়ার ফিল্টার তৈরির বিষয়ে জিজ্ঞাসা করতে পারেন।';
      return {
        intent: 'VOICE_GUIDE',
        spokenResponse: resp,
        displayHeading: 'ক্লিয়ারহেল বায়ু: ভয়েস নির্দেশিকা',
        displayDetails: 'বায়ু দূষণের মাত্রা, নিরাপদ সময় বা ঘরোয়া সমাধান সম্পর্কে কথা বলুন।',
        detectedLanguage: 'bn',
        actionPayload: { openCommandsGuide: true, targetTab: 'home' },
      };
    }
    if (lang === 'ta') {
      const resp = 'நீங்கள் காற்றின் தரம், நடைபயிற்சி செய்ய பாதுகாப்பான நேரம் அல்லது குறைந்த செலவில் காற்று வடிகட்டி தயாரிப்பது பற்றி வாயுவிடம் கேட்கலாம்.';
      return {
        intent: 'VOICE_GUIDE',
        spokenResponse: resp,
        displayHeading: 'கிளியர்ஹேல் வாயு: குரல் வழிகாட்டி',
        displayDetails: 'காற்றின் நிலை, வெளிப்புற நேரம் அல்லது குடும்பப் பாதுகாப்பு பற்றி கேளுங்கள்.',
        detectedLanguage: 'ta',
        actionPayload: { openCommandsGuide: true, targetTab: 'home' },
      };
    }
    if (lang === 'te') {
      const resp = 'మీరు గాలి నాణ్యత, నడవడానికి సురక్షితమైన సమయం లేదా తక్కువ ఖర్చుతో కూడిన ఎయిర్ ఫిల్టర్‌ను తయారు చేయడం గురించి వాయుని అడగవచ్చు.';
      return {
        intent: 'VOICE_GUIDE',
        spokenResponse: resp,
        displayHeading: 'క్లియర్‌హేల్ వాయు: వాయిస్ గైడ్',
        displayDetails: 'గాలి నాణ్యత, సురక్షిత సమయం లేదా కుటుంబ రక్షణ గురించి మాట్లాడండి.',
        detectedLanguage: 'te',
        actionPayload: { openCommandsGuide: true, targetTab: 'home' },
      };
    }
    const respEn = 'You can ask Vayu about current air quality, whether it is safe to walk outside, best clean air hours, child asthma care, or building a low-cost DIY air filter. For example, say: Can I go for a walk today?';
    return {
      intent: 'VOICE_GUIDE',
      spokenResponse: respEn,
      displayHeading: 'ClearHale Vayu: Voice Commands & Guide',
      displayDetails: 'Ask about outdoor exercise safety, diurnal clean window, family asthma protection, or DIY filters.',
      detectedLanguage: 'en',
      actionPayload: { openCommandsGuide: true, targetTab: 'home' },
    };
  }

  // -------------------------------------------------------------
  // 2. GUIDED BREATHING / CARE INTENT (Priority 2)
  // -------------------------------------------------------------
  const isBreathingQuery =
    /practi[sc]e breathing|breathing practi[sc]e|breathe|breathing|lung exercise|breath exercise|calm airway|deep breath|lung calming/i.test(text) ||
    /pranayam|anulom|vilom/i.test(text) ||
    /(सांस|श्वास).*(कसरत|व्यायाम|प्राणायाम|प्रैक्टिस|लेना|शांत)/i.test(text) ||
    /(कसरत|व्यायाम|प्राणायाम).*(सांस|श्वास)/i.test(text) ||
    /प्राणायाम|अनुलोम\s*विलोम|श्वास\s*व्यायाम/i.test(text) ||
    /மூச்சுப்\s*பயிற்சி|பிராணாயாமம்/i.test(text) ||
    /శ్వాస\s*వ్యాయామం|ప్రాణాయామం/i.test(text) ||
    /শ্বাস\s*ব্যায়াম|প্রাণায়াম/i.test(text);

  if (isBreathingQuery) {
    if (lang === 'hi') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'श्वसन देखभाल स्क्रीन खोली जा रही है। 4-7-8 श्वास व्यायाम शुरू करने के लिए तैयार हो जाएं। शांत बैठें, नाक से 4 सेकंड सांस लें, 7 सेकंड रोकें, और मुंह से 8 सेकंड में छोड़ें।',
        displayHeading: 'निर्देशित श्वसन देखभाल (4-7-8 श्वास चक्र)',
        displayDetails: 'फेफड़ों के तनाव को शांत करने के लिए 4 सेकंड सांस लें, 7 रोकें, 8 छोड़ें।',
        detectedLanguage: 'hi',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'श्वास काळजी स्क्रीन उघडत आहोत. फुफ्फुसांच्या आरोग्यासाठी ४-७-८ श्वास कसरत सुरू करूया. शांत बसा, ४ सेकंद श्वास घ्या, ७ सेकंद रोखा, आणि ८ सेकंदात हळूवार सोडा.',
        displayHeading: 'श्वास नियंत्रण व्यायाम (४-७-८ चक्र)',
        displayDetails: 'फुफ्फुसांच्या आरोग्यासाठी शांत आणि नियंत्रित श्वास कसरत.',
        detectedLanguage: 'mr',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'শ্বসন যত্ন স্ক্রিন খোলা হচ্ছে। ফুসফুসের আরামের জন্য ৪-৭-৮ শ্বাস ব্যায়াম শুরু করা যাক। শান্ত হয়ে বসুন, ৪ সেকেন্ড শ্বাস নিন, ৭ সেকেন্ড ধরে রাখুন, এবং ৮ সেকেন্ডে ছাড়ুন।',
        displayHeading: 'নির্দেশিত শ্বাস ব্যায়াম (৪-৭-৮ চক্র)',
        displayDetails: 'ফুসফুস শান্ত রাখতে ৪ সেকেন্ড শ্বাস নিন, ৭ ধরে রাখুন, ৮ ছাড়ুন।',
        detectedLanguage: 'bn',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'சுவாசப் பாதுகாப்புப் பகுதி திறக்கப்படுகிறது. நுரையீரலை ஆசுவாசப்படுத்த 4-7-8 மூச்சுப் பயிற்சியைத் தொடங்குவோம். 4 வினாடிகள் மூச்சை உள்ளிழுத்து, 7 வினாடிகள் அடக்கி, 8 வினாடிகளில் மெதுவாக வெளியேற்றுங்கள்.',
        displayHeading: 'வழிகாட்டப்பட்ட மூச்சுப் பயிற்சி (4-7-8 சுழற்சி)',
        displayDetails: 'நுரையீரலை ஆசுவாசப்படுத்த 4 விநாடிகள் உள்ளிழுத்து, 7 அடக்கி, 8 வெளியேற்றுங்கள்.',
        detectedLanguage: 'ta',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'శ్వాసకోశ సంరక్షణ విభాగం తెరవబడుతోంది. ఊపిరితిత్తుల విశ్రాంతి కోసం 4-7-8 శ్వాస వ్యాయామాన్ని ప్రారంభిద్దాం. 4 సెకన్ల పాటు శ్వాస పీల్చుకోండి, 7 సెకన్లు ఆపండి, 8 సెకన్లలో నెమ్మదిగా వదలండి.',
        displayHeading: 'గైడెడ్ శ్వాస వ్యాయామం (4-7-8 చక్రం)',
        displayDetails: 'ఊపిరితిత్తులను శాంతింపజేయడానికి 4 సెకన్లు పీल्చుకోండి, 7 ఆపండి, 8 వదలండి.',
        detectedLanguage: 'te',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
      };
    }
    return {
      intent: 'BREATHE',
      spokenResponse: 'Opening respiratory care screen. Get ready for guided 4-7-8 diaphragmatic breathing to ease lung tension and calm airway irritation. Inhale for 4 seconds, hold for 7, and exhale slowly for 8.',
      displayHeading: 'Guided Respiratory Care (4-7-8 Cycle)',
      displayDetails: 'Inhale for 4s, hold for 7s, exhale for 8s to calm airways.',
      detectedLanguage: 'en',
      actionPayload: { targetTab: 'care', targetCareSubTab: 'breathe' },
    };
  }

  // -------------------------------------------------------------
  // 3. AIR QUALITY TERMS & GLOSSARY INTENT (Priority 3)
  // -------------------------------------------------------------
  const glossaryMatch = matchGlossaryTerm(text);
  if (glossaryMatch.term || glossaryMatch.isGlossaryRequest) {
    // If user asked about a specific term
    if (glossaryMatch.term) {
      const term = glossaryMatch.term;
      if (lang === 'hi') {
        const spoken = `${term.titleHi}: ${term.shortMeaningHi} ${term.thinkOfItLikeHi || term.whatItMeansHi} शब्दावली स्क्रीन खोली जा रही है।`;
        return {
          intent: 'TERM_MEANING',
          spokenResponse: spoken,
          displayHeading: term.titleHi,
          displayDetails: term.whatItMeansHi || term.shortMeaningHi,
          detectedLanguage: 'hi',
          actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
        };
      }
      if (lang === 'mr') {
        const spoken = `${term.titleMr}: ${term.shortMeaningMr} ${term.thinkOfItLikeMr || term.whatItMeansMr} शब्दावली स्क्रीन उघडत आहोत.`;
        return {
          intent: 'TERM_MEANING',
          spokenResponse: spoken,
          displayHeading: term.titleMr,
          displayDetails: term.whatItMeansMr || term.shortMeaningMr,
          detectedLanguage: 'mr',
          actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
        };
      }
      if (lang === 'bn') {
        const spoken = `${term.titleEn}: ${term.shortMeaningEn} পরিভাষা তালিকা খোলা হচ্ছে।`;
        return {
          intent: 'TERM_MEANING',
          spokenResponse: spoken,
          displayHeading: term.titleEn,
          displayDetails: term.whatItMeansEn,
          detectedLanguage: 'bn',
          actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
        };
      }
      if (lang === 'ta') {
        const spoken = `${term.titleEn}: ${term.shortMeaningEn} கலைச்சொற்கள் பகுதி திறக்கப்படுகிறது.`;
        return {
          intent: 'TERM_MEANING',
          spokenResponse: spoken,
          displayHeading: term.titleEn,
          displayDetails: term.whatItMeansEn,
          detectedLanguage: 'ta',
          actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
        };
      }
      if (lang === 'te') {
        const spoken = `${term.titleEn}: ${term.shortMeaningEn} పదకోశం తెరవబడుతోంది.`;
        return {
          intent: 'TERM_MEANING',
          spokenResponse: spoken,
          displayHeading: term.titleEn,
          displayDetails: term.whatItMeansEn,
          detectedLanguage: 'te',
          actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
        };
      }
      const spokenEn = `${term.titleEn}: ${term.shortMeaningEn} ${term.thinkOfItLikeEn || term.whatItMeansEn} Opening glossary.`;
      return {
        intent: 'TERM_MEANING',
        spokenResponse: spokenEn,
        displayHeading: term.titleEn,
        displayDetails: term.whatItMeansEn || term.shortMeaningEn,
        detectedLanguage: 'en',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'terms', highlightTermId: term.id },
      };
    }

    // General glossary request (no single term specified)
    if (lang === 'hi') {
      return {
        intent: 'TERM_MEANING',
        spokenResponse: 'वायु शब्दावली स्क्रीन खोली जा रही है। यहाँ आप PM2.5, एक्यूआई बैंड्स, तापमान उत्क्रमण, और हेपा फिल्टर जैसे सभी शब्दों को आसान भाषा में समझ सकते हैं।',
        displayHeading: 'वायु शब्दावली (Glossary)',
        displayDetails: 'प्रदूषण और स्वास्थ्य से जुड़े सभी वैज्ञानिक शब्दों का सरल विवरण।',
        detectedLanguage: 'hi',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'terms' },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'TERM_MEANING',
        spokenResponse: 'हवा गुणवत्ता शब्दावली उघडत आहोत. येथे तुम्ही PM2.5, AQI रंग स्तर, तापमान उलथापालथ आणि HEPA फिल्टरबद्दल सविस्तर माहिती वाचू शकता.',
        displayHeading: 'हवा गुणवत्ता शब्दावली',
        displayDetails: 'प्रदूषण आणि आरोग्याशी संबंधित सर्व संज्ञांची सोपी माहिती.',
        detectedLanguage: 'mr',
        actionPayload: { targetTab: 'care', targetCareSubTab: 'terms' },
      };
    }
    return {
      intent: 'TERM_MEANING',
      spokenResponse: 'Opening the air quality terms glossary. Here you can explore clear explanations for PM2.5, AQI bands, temperature inversion, HEPA filters, and more.',
      displayHeading: 'Air Quality Terms Glossary',
      displayDetails: 'Clear, jargon-free explanations and mental models for core air quality concepts.',
      detectedLanguage: 'en',
      actionPayload: { targetTab: 'care', targetCareSubTab: 'terms' },
    };
  }

  // -------------------------------------------------------------
  // 4. CITY LOCATION SWITCH INTENT
  // -------------------------------------------------------------
  const detectedCity = extractCityFromSpeech(text);
  if (detectedCity && detectedCity.name.toLowerCase() !== city.name.toLowerCase()) {
    if (lang === 'hi') {
      return {
        intent: 'SET_CITY',
        spokenResponse: `स्थान बदलकर ${detectedCity.name} कर दिया गया है। ${detectedCity.name} के निकटतम सीपीसीबी ग्राउंड मॉनिटर से लाइव डेटा लोड हो रहा है।`,
        displayHeading: `स्थान बदला: ${detectedCity.name}`,
        displayDetails: `${detectedCity.name}, ${detectedCity.admin} के लाइव ओपनएक्यू मॉनिटर्स कनेक्ट किए गए।`,
        detectedLanguage: 'hi',
        actionPayload: { targetCity: detectedCity },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'SET_CITY',
        spokenResponse: `स्थान बदलून ${detectedCity.name} केले आहे. ${detectedCity.name} चे थेट प्रदूषण निरीक्षण सुरू झाले आहे.`,
        displayHeading: `स्थान बदलले: ${detectedCity.name}`,
        displayDetails: `${detectedCity.name}, ${detectedCity.admin} चे ओपनएक्यू सेन्सर्स जोडले.`,
        detectedLanguage: 'mr',
        actionPayload: { targetCity: detectedCity },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'SET_CITY',
        spokenResponse: `অবস্থান পরিবর্তন করে ${detectedCity.name} করা হয়েছে। লাইভ এয়ার কোয়ালিটি ডেটা লোড হচ্ছে।`,
        displayHeading: `অবস্থান পরিবর্তিত: ${detectedCity.name}`,
        displayDetails: `${detectedCity.name}-এর লাইভ সেন্সর সংযুক্ত করা হয়েছে।`,
        detectedLanguage: 'bn',
        actionPayload: { targetCity: detectedCity },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'SET_CITY',
        spokenResponse: `இடம் ${detectedCity.name} என மாற்றப்பட்டது. நேரலை காற்றுத் தரவு ஏற்றப்படுகிறது.`,
        displayHeading: `இடம் மாற்றப்பட்டது: ${detectedCity.name}`,
        displayDetails: `${detectedCity.name}-ன் காற்றுத் தரம் இணைக்கப்பட்டது.`,
        detectedLanguage: 'ta',
        actionPayload: { targetCity: detectedCity },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'SET_CITY',
        spokenResponse: `స్థానం ${detectedCity.name} కి మార్చబడింది. ప్రత్యక్ష గాలి నాణ్యత డేటా లోడ్ అవుతోంది.`,
        displayHeading: `స్థానం మార్చబడింది: ${detectedCity.name}`,
        displayDetails: `${detectedCity.name} ప్రత్యక్ష సెన్సార్లు కనెక్ట్ చేయబడ్డాయి.`,
        detectedLanguage: 'te',
        actionPayload: { targetCity: detectedCity },
      };
    }
    return {
      intent: 'SET_CITY',
      spokenResponse: `Switched location to ${detectedCity.name}. Loading live CPCB ground station telemetry for ${detectedCity.name}.`,
      displayHeading: `Location Switched: ${detectedCity.name}`,
      displayDetails: `Bound to reference monitors in ${detectedCity.name}, ${detectedCity.admin}.`,
      detectedLanguage: 'en',
      actionPayload: { targetCity: detectedCity },
    };
  }

  // -------------------------------------------------------------
  // 5. PERSONA SWITCH INTENT (e.g. child, asthma, elderly)
  // -------------------------------------------------------------
  const detectedPersona = extractPersonaFromSpeech(text);
  if (detectedPersona && detectedPersona !== context.currentPersona) {
    const personaLabels: Record<string, { hi: string; mr: string; en: string; bn: string; ta: string; te: string }> = {
      child: { hi: 'बच्चे (बालक)', mr: 'लहान मुले', en: 'Children', bn: 'শিশু ও বাচ্চারা', ta: 'குழந்தைகள்', te: 'పిల్లలు' },
      asthmatic: { hi: 'दमा (अस्थमा) मरीज', mr: 'दम्याचे रुग्ण', en: 'Asthma Patients', bn: 'অ্যাজমা রোগী', ta: 'ஆஸ்துமா நோயாளிகள்', te: 'ఆస్తమా రోగులు' },
      elderly: { hi: 'बुजुर्ग (वरिष्ठ नागरिक)', mr: 'ज्येष्ठ नागरिक', en: 'Elderly Citizens', bn: 'বয়োজ্যেষ্ঠ নাগরিক', ta: 'முதியவர்கள்', te: 'వృద్ధులు' },
      pregnant: { hi: 'गर्भवती महिलाएं', mr: 'गरोदर माता', en: 'Pregnant Women', bn: 'গর্ভবতী নারী', ta: 'கர்ப்பிணிப் பெண்கள்', te: 'గర్భిణీ స్త్రీలు' },
      outdoor_worker: { hi: 'बाहरी कामगार', mr: 'कष्टकरी कामगार', en: 'Outdoor Workers', bn: 'বাইরের শ্রমিক', ta: 'வெளிப்புற பணியாளர்கள்', te: 'బయట పనిచేసే కార్మికులు' },
    };

    const label = personaLabels[detectedPersona] || {
      hi: detectedPersona,
      mr: detectedPersona,
      en: detectedPersona,
      bn: detectedPersona,
      ta: detectedPersona,
      te: detectedPersona,
    };

    if (lang === 'hi') {
      return {
        intent: 'SET_PERSONA',
        spokenResponse: `परिवार प्रोफाइल को ${label.hi} पर सेट कर दिया गया है। अब सभी सावधानियां और सलाह विशेष रूप से इनके स्वास्थ्य अनुसार दिखाई जाएंगी।`,
        displayHeading: `प्रोफाइल अपडेट: ${label.hi}`,
        displayDetails: `${label.hi} के लिए विशेष श्वसन सुरक्षा दिशानिर्देश सक्रिय।`,
        detectedLanguage: 'hi',
        actionPayload: { targetPersona: detectedPersona },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'SET_PERSONA',
        spokenResponse: `कुटुंब प्रोफाइल आता ${label.mr} साठी सेट केले आहे. सर्व मार्गदर्शक सूचना आता त्यांच्या आरोग्यानुसार मिळतील.`,
        displayHeading: `प्रोफाइल बदलली: ${label.mr}`,
        displayDetails: `${label.mr} साठी विशेष वैद्यकीय सल्ला लागू.`,
        detectedLanguage: 'mr',
        actionPayload: { targetPersona: detectedPersona },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'SET_PERSONA',
        spokenResponse: `পারিবারিক প্রোফাইল ${label.bn} এর জন্য সেট করা হয়েছে। সমস্ত পরামর্শ এখন তাদের স্বাস্থ্য অনুযায়ী দেখানো হবে।`,
        displayHeading: `প্রোফাইল আপডেট: ${label.bn}`,
        displayDetails: `${label.bn}-এর জন্য সুরক্ষা নির্দেশিকা সক্রিয়।`,
        detectedLanguage: 'bn',
        actionPayload: { targetPersona: detectedPersona },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'SET_PERSONA',
        spokenResponse: `குடும்ப சுயவிவரம் ${label.ta} க்கு மாற்றப்பட்டது. அனைத்து சுகாதார ஆலோசனைகளும் இவர்களுக்கு ஏற்றவாறு வழங்கப்படும்.`,
        displayHeading: `சுயவிவரம் மாற்றப்பட்டது: ${label.ta}`,
        displayDetails: `${label.ta} க்கான பாதுகாப்பு வழிகாட்டுதல்கள்.`,
        detectedLanguage: 'ta',
        actionPayload: { targetPersona: detectedPersona },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'SET_PERSONA',
        spokenResponse: `కుటుంబ ప్రొఫైల్ ${label.te} కు మార్చబడింది. ఆరోగ్య సలహాలు ఇప్పుడు వారికి అనుగుణంగా ఇవ్వబడతాయి.`,
        displayHeading: `ప్రొఫైల్ నవీకరించబడింది: ${label.te}`,
        displayDetails: `${label.te} కోసం ఆరోగ్య మార్గదర్శకాలు.`,
        detectedLanguage: 'te',
        actionPayload: { targetPersona: detectedPersona },
      };
    }
    return {
      intent: 'SET_PERSONA',
      spokenResponse: `Family profile switched to ${label.en}. Action guidelines and safety thresholds are now customized for this group.`,
      displayHeading: `Profile Updated: ${label.en}`,
      displayDetails: `Health resilience guidelines tuned for ${label.en}.`,
      detectedLanguage: 'en',
      actionPayload: { targetPersona: detectedPersona },
    };
  }

  // -------------------------------------------------------------
  // 6. DIURNAL / SAFEST WINDOW / OUTDOOR JOGGING INTENT
  // -------------------------------------------------------------
  if (
    /cleanest|safest|best time|jogging|morning walk|walk|running|exercise|outdoor|outside|window|air out/i.test(text) ||
    /साफ हवा|टहलने|सैर|जॉगिंग|व्यायाम|बाहर|खिड़की|कब जाएं/i.test(text) ||
    /बाहेर|कधी जावे|चालायला|हवा स्वच्छ|खिडकी/i.test(text) ||
    /காலை நடைபயிற்சி|சுத்தமான காற்று/i.test(text) ||
    /నడక|వ్యాయామం|స్వచ్ఛమైన గాలి/i.test(text) ||
    /হাঁটার সময়|পরিষ্কার বাতাস/i.test(text)
  ) {
    const hourlyNormalized = context.currentAirData.hourly?.map((h: HourlyReading) => ({
      hour: h.hour || h.time,
      time: h.time,
      pm2_5: h.pm2_5,
    })) || [];
    const bestTimeInfo = calculateBestTimeWindow(hourlyNormalized, lang);
    const windowStr = bestTimeInfo.bestWindow || '12 PM to 3 PM';
    const startHour = 14;

    // CPCB guidance check
    const isAvoid = pm25 > 90;
    const isLightOnly = pm25 > 60 && pm25 <= 90;

    if (lang === 'hi') {
      let advice = '';
      if (isAvoid) {
        advice = `${city.name} में अभी प्रदूषण गंभीर (PM2.5: ${Math.round(pm25)}) है। बाहर जॉगिंग या दौड़ना पूरी तरह टालें। सबसे कम धुआं दोपहर ${windowStr} के बीच रहेगा, लेकिन केवल जरूरी काम के लिए N95 मास्क पहनकर ही निकलें।`;
      } else if (isLightOnly) {
        advice = `${city.name} में हवा मध्यम है। भारी दौड़ने के बजाय हल्की सैर करें। दोपहर ${windowStr} के बीच हवा सबसे साफ रहेगी।`;
      } else {
        advice = `${city.name} में हवा अच्छी है। आप आराम से बाहर व्यायाम या सैर कर सकते हैं। दोपहर ${windowStr} खिड़कियां खोलने का सबसे अच्छा समय है।`;
      }

      return {
        intent: 'DIURNAL_WINDOW',
        spokenResponse: advice,
        displayHeading: `सबसे अनुकूल समय: ${windowStr}`,
        displayDetails: advice,
        detectedLanguage: 'hi',
        actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
      };
    }

    if (lang === 'mr') {
      let advice = '';
      if (isAvoid) {
        advice = `${city.name} मध्ये सध्या हवेची गुणवत्ता अत्यंत खालावली आहे (PM2.5: ${Math.round(pm25)}). बाहेर व्यायाम करणे टाळा. दुपारच्या वेळेत ${windowStr} दरम्यान धूर थोडा कमी असेल.`;
      } else {
        advice = `${city.name} मध्ये दुपारच्या वेळी ${windowStr} दरम्यान हवा सर्वात स्वच्छ राहील. या वेळेत घराची ताजी हवा घेण्यासाठी खिडक्या उघडू शकता.`;
      }

      return {
        intent: 'DIURNAL_WINDOW',
        spokenResponse: advice,
        displayHeading: `अनुकूल वेळ: ${windowStr}`,
        displayDetails: advice,
        detectedLanguage: 'mr',
        actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
      };
    }

    if (lang === 'bn') {
      const adviceBn = isAvoid
        ? `${city.name}-এ এখন দূষণ তীব্র (PM2.5: ${Math.round(pm25)})। বাইরে দৌড়াদৌড়ি পরিহার করুন। দুপুর ${windowStr}-এ ধোঁয়াশা কম থাকবে।`
        : `${city.name}-এ আজকের সবচেয়ে পরিষ্কার বাতাস থাকবে দুপুর ${windowStr}-এ। ঘরের জানালা খোলার সেরা সময়।`;
      return {
        intent: 'DIURNAL_WINDOW',
        spokenResponse: adviceBn,
        displayHeading: `অনুকূল সময়: ${windowStr}`,
        displayDetails: adviceBn,
        detectedLanguage: 'bn',
        actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
      };
    }

    if (lang === 'ta') {
      const adviceTa = isAvoid
        ? `${city.name}-ல் காற்று மாசுபாடு அதிகமாக உள்ளது (PM2.5: ${Math.round(pm25)}). வெளியில் உடற்பயிற்சி செய்வதைத் தவிர்க்கவும். மதியம் ${windowStr}-ல் புகை குறைவாக இருக்கும்.`
        : `${city.name}-ல் இன்று தூய்மையான காற்று மதியம் ${windowStr}-ல் இருக்கும். நடைபயிற்சி செய்ய ஏற்ற நேரம்.`;
      return {
        intent: 'DIURNAL_WINDOW',
        spokenResponse: adviceTa,
        displayHeading: `பாதுகாப்பான நேரம்: ${windowStr}`,
        displayDetails: adviceTa,
        detectedLanguage: 'ta',
        actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
      };
    }

    if (lang === 'te') {
      const adviceTe = isAvoid
        ? `${city.name} లో కాలుష్యం తీవ్రంగా ఉంది (PM2.5: ${Math.round(pm25)}). బయట వ్యాయామం చేయడం మానుకోండి. మధ్యాహ్నం ${windowStr} మధ్య గాలి కాస్త మెరుగ్గా ఉంటుంది.`
        : `${city.name} లో ఈరోజు అత్యంత స్వచ్ఛమైన సమయం మధ్యాహ్నం ${windowStr}. తాజా గాలి కోసం కిటికీలు తెరవండి.`;
      return {
        intent: 'DIURNAL_WINDOW',
        spokenResponse: adviceTe,
        displayHeading: `అనుకూల సమయం: ${windowStr}`,
        displayDetails: adviceTe,
        detectedLanguage: 'te',
        actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
      };
    }

    const adviceEn = isAvoid
      ? `In ${city.name}, current particulate smog is hazardous (${Math.round(pm25)} µg/m³). Avoid outdoor running or intense workouts. The diurnal inversion eases between ${windowStr}; limit outdoor exposure and wear an N95 mask.`
      : `In ${city.name}, the cleanest 2-hour window today is between ${windowStr}. Safe for regular walking and refreshing indoor ventilation.`;

    return {
      intent: 'DIURNAL_WINDOW',
      spokenResponse: adviceEn,
      displayHeading: `Cleanest Waking Window: ${windowStr}`,
      displayDetails: adviceEn,
      detectedLanguage: 'en',
      actionPayload: { cleanestHour: startHour, cleanestWindowStr: windowStr, targetTab: 'home' },
    };
  }

  // -------------------------------------------------------------
  // 7. DIY ACTION / INDOOR FILTER INTENT
  // -------------------------------------------------------------
  if (
    /filter|purifier|corsi|box fan|merv|plant|damp mop|clean air|diy|how to clean/i.test(text) ||
    /फिल्टर|प्यूरीफायर|सस्ता|पौधे|पोछा|हवा साफ/i.test(text) ||
    /घरातील हवा|फिल्टर|रोपटी/i.test(text) ||
    /காற்று வடிகட்டி|பில்டர்/i.test(text) ||
    /గాలి ఫిల్టర్|శుభ్రం/i.test(text) ||
    /ফিল্টার|বায়ু পরিষ্কার/i.test(text)
  ) {
    if (lang === 'hi') {
      return {
        intent: 'DIY_ACTION',
        spokenResponse: 'घर की हवा साफ रखने के 3 आसान तरीके: पहला, गीले कपड़े से पोछा लगाएं ताकि धूल न उड़े। दूसरा, कम खर्च में बॉक्स फैन और MERV-13 फिल्टर जोड़कर DIY एयर क्लीनर बनाएं। तीसरा, दोपहर को ही वेंटिलेशन करें।',
        displayHeading: 'घरेलू वायु शुद्धिकरण उपाय (3 बजट स्तर)',
        displayDetails: 'बिना महंगे प्यूरीफायर के भी इन 3 वैज्ञानिक तरीकों से कमरे का PM2.5 80% तक घटाएं।',
        detectedLanguage: 'hi',
        actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'DIY_ACTION',
        spokenResponse: 'घरातील हवा स्वच्छ करण्यासाठी: ओल्या फडक्याने फरशी पुसा, बॉक्स फॅनवर MERV-13 फिल्टर लावून घरगुती प्युरिफायर बनवा आणि खिडक्यांच्या फटी सील करा.',
        displayHeading: 'घरगुती हवा शुद्धीकरणाचे सोपे उपाय',
        displayDetails: 'कमी खर्चात घरातील हवेचे प्रदूषण ८० टक्क्यांपर्यंत कमी करण्याचे वैज्ञानिक उपाय.',
        detectedLanguage: 'mr',
        actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'DIY_ACTION',
        spokenResponse: 'ঘরের বাতাস পরিষ্কার রাখতে ৩টি সহজ উপায়: ১) মেঝে ভেজা কাপড় দিয়ে মুছুন। ২) কম খরচে বক্স ফ্যান এবং MERV-13 ফিল্টার দিয়ে DIY এয়ার ক্লিনার তৈরি করুন। ৩) দুপুরে ঘর ভেন্টিলেট করুন।',
        displayHeading: 'ঘরোয়া বায়ু পরিশোধন পদক্ষেপ',
        displayDetails: 'সাশ্রয়ী উপায়ে ঘরের PM2.5 কমানোর বিজ্ঞানসম্মত পদ্ধতি।',
        detectedLanguage: 'bn',
        actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'DIY_ACTION',
        spokenResponse: 'வீட்டு காற்றை சுத்தமாக வைத்திருக்க 3 எளிய வழிகள்: 1) ஈரத்துணியால் துடைக்கவும். 2) பாக்ஸ் ஃபேன் மற்றும் MERV-13 பில்டர் மூலம் DIY பியூரிஃபையர் உருவாக்கவும். 3) மதியம் மட்டும் காற்றோட்டம் செய்யவும்.',
        displayHeading: 'வீட்டு காற்று சுத்திகரிப்பு வழிகள்',
        displayDetails: 'குறைந்த செலவில் அறையின் PM2.5 ஐ 80% வரை குறைக்கும் வழிகள்.',
        detectedLanguage: 'ta',
        actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'DIY_ACTION',
        spokenResponse: 'ఇంటి గాలిని శుభ్రంగా ఉంచడానికి 3 సులభమైన మార్గాలు: 1) తడి గుడ్డతో తుడవండి. 2) బాక్స్ ఫ్యాన్ మరియు MERV-13 ఫిల్టర్‌తో తక్కువ ఖర్చుతో కూడిన DIY ప్యూరిఫైయర్‌ను తయారు చేయండి. 3) మధ్యాహ్నం మాత్రమే వెంటిలేషన్ చేయండి.',
        displayHeading: 'ఇంటి గాలిని శుభ్రపరిచే సులభ పద్ధతులు',
        displayDetails: 'తక్కువ ఖర్చుతో గదిలోని PM2.5 ని 80% వరకు తగ్గించే శాస్త్రీయ పద్ధతులు.',
        detectedLanguage: 'te',
        actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
      };
    }
    return {
      intent: 'DIY_ACTION',
      spokenResponse: 'To clean indoor air affordably: 1) Damp-mop floors to capture settled soot. 2) Build a low-cost DIY Corsi-Rosenthal box fan filter using MERV-13 media. 3) Seal door draft gaps during night smog.',
      displayHeading: 'Indoor Clean Air Actions (3 Tiers)',
      displayDetails: 'Achieve up to 80% room particulate decay with accessible household actions.',
      detectedLanguage: 'en',
      actionPayload: { targetTab: 'plan', highlightActionId: 'diy-box-fan-filter' },
    };
  }

  // -------------------------------------------------------------
  // 8. SHARE POSTER INTENT
  // -------------------------------------------------------------
  if (/poster|share|download|whatsapp|social/i.test(text) || /पोस्टर|शेयर|डाउनलोड/i.test(text) || /சுவரொட்டி|பகிர்/i.test(text) || /పోస్టర్|షేర్/i.test(text) || /পোস্টার|শেয়ার/i.test(text)) {
    if (lang === 'hi') {
      return {
        intent: 'SHARE_POSTER',
        spokenResponse: `${city.name} के लिए परिवार जागरूकता पोस्टर तैयार है। इसमें रंगीन क्यूआर कोड और जरूरी सावधानियां शामिल हैं।`,
        displayHeading: `${city.name} वायु परामर्श पोस्टर`,
        displayDetails: 'परिजनों और पड़ोसियों के साथ व्हाट्सएप पर साझा करने के लिए तैयार पोस्टर।',
        detectedLanguage: 'hi',
        actionPayload: { targetTab: 'home' },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'SHARE_POSTER',
        spokenResponse: `${city.name} साठी कुटुंब जनजागृती पोस्टर तयार आहे. यामध्ये रंगीत क्यूआर कोड आणि आवश्यक काळजी समाविष्ट आहे.`,
        displayHeading: `${city.name} हवा जनजागृती पोस्टर`,
        displayDetails: 'कुटुंबीय आणि शेजाऱ्यांसोबत व्हॉट्सॲपवर शेअर करण्यासाठी तयार पोस्टर.',
        detectedLanguage: 'mr',
        actionPayload: { targetTab: 'home' },
      };
    }
    if (lang === 'bn') {
      return {
        intent: 'SHARE_POSTER',
        spokenResponse: `${city.name}-এর জন্য পরিবার সচেতনতা পোস্টার প্রস্তুত। এতে রঙিন কিউআর কোড এবং সুরক্ষা সতর্কতা রয়েছে।`,
        displayHeading: `${city.name} বায়ু সচেতনতা পোস্টার`,
        displayDetails: 'হোয়াটসঅ্যাপে শেয়ার করার জন্য প্রস্তুত পোস্টার।',
        detectedLanguage: 'bn',
        actionPayload: { targetTab: 'home' },
      };
    }
    if (lang === 'ta') {
      return {
        intent: 'SHARE_POSTER',
        spokenResponse: `${city.name} க்கான குடும்ப விழிப்புணர்வு சுவரொட்டி தயாராக உள்ளது. இதில் வண்ண கியூஆர் குறியீடு மற்றும் முன்னெச்சரிக்கைகள் உள்ளன.`,
        displayHeading: `${city.name} காற்று விழிப்புணர்வு சுவரொட்டி`,
        displayDetails: 'வாட்ஸ்அப்பில் பகிரக்கூடிய சுவரொட்டி.',
        detectedLanguage: 'ta',
        actionPayload: { targetTab: 'home' },
      };
    }
    if (lang === 'te') {
      return {
        intent: 'SHARE_POSTER',
        spokenResponse: `${city.name} కోసం కుటుంబ అవగాహన పోస్టర్ సిద్ధంగా ఉంది. ఇందులో కలర్ క్యూఆర్ కోడ్ మరియు భద్రతా జాగ్రత్తలు ఉన్నాయి.`,
        displayHeading: `${city.name} గాలి నాణ్యత పోస్టర్`,
        displayDetails: 'వాట్సాప్‌లో పంచుకోవడానికి సిద్ధంగా ఉన్న పోస్టర్.',
        detectedLanguage: 'te',
        actionPayload: { targetTab: 'home' },
      };
    }
    return {
      intent: 'SHARE_POSTER',
      spokenResponse: `Family clean air awareness poster is ready for ${city.name}, including color-coded QR code and essential precautions.`,
      displayHeading: `${city.name} Air Advisory Poster`,
      displayDetails: 'Ready to share with family and neighbors on WhatsApp.',
      detectedLanguage: 'en',
      actionPayload: { targetTab: 'home' },
    };
  }

  // -------------------------------------------------------------
  // 9. GENERAL AIR QUALITY CONSULTATION (Fallback)
  // -------------------------------------------------------------
  const whoTimes = (pm25 / 15).toFixed(1);
  const bandLabel = band.label || band.key;
  if (lang === 'hi') {
    const verdict = `${city.name} में वायु गुणवत्ता इस समय ${bandLabel} श्रेणी में है, और PM2.5 स्तर ${Math.round(pm25)} माइक्रोग्राम प्रति क्यूबिक मीटर है, जो विश्व स्वास्थ्य संगठन की सुरक्षित सीमा से ${whoTimes} गुना अधिक है। घर की खिड़कियां बंद रखें और बाहर निकलते समय N95 मास्क पहनें।`;
    return {
      intent: 'GENERAL_ADVICE',
      spokenResponse: verdict,
      displayHeading: `${city.name}: ${bandLabel} (PM2.5 ${Math.round(pm25)})`,
      displayDetails: verdict,
      detectedLanguage: 'hi',
      actionPayload: { targetTab: 'home' },
    };
  }

  if (lang === 'mr') {
    const verdict = `${city.name} मध्ये हवेची पातळी ${bandLabel} आहे. PM2.5 प्रमाण ${Math.round(pm25)} मायक्रोग्रॅम असून जागतिक आरोग्य संघटनेच्या मर्यादेपेक्षा ${whoTimes} पट जास्त आहे. घरात स्वच्छता राखा आणि बाहेर पडताना मास्क वापरा.`;
    return {
      intent: 'GENERAL_ADVICE',
      spokenResponse: verdict,
      displayHeading: `${city.name}: ${bandLabel} (PM2.5 ${Math.round(pm25)})`,
      displayDetails: verdict,
      detectedLanguage: 'mr',
      actionPayload: { targetTab: 'home' },
    };
  }

  if (lang === 'bn') {
    const verdict = `${city.name}-এ বায়ুর মান বর্তমানে ${bandLabel} স্তরে রয়েছে এবং PM2.5 মাত্রা ${Math.round(pm25)} µg/m³, যা বিশ্ব স্বাস্থ্য সংস্থার নিরাপদ সীমার চেয়ে ${whoTimes} গুণ বেশি। ঘরের জানালা বন্ধ রাখুন এবং বাইরে বের হলে N95 মাস্ক পরুন।`;
    return {
      intent: 'GENERAL_ADVICE',
      spokenResponse: verdict,
      displayHeading: `${city.name}: ${bandLabel} (PM2.5 ${Math.round(pm25)})`,
      displayDetails: verdict,
      detectedLanguage: 'bn',
      actionPayload: { targetTab: 'home' },
    };
  }

  if (lang === 'ta') {
    const verdict = `${city.name}-ல் காற்றின் தரம் தற்போது ${bandLabel} பிரிவில் உள்ளது மற்றும் PM2.5 அளவு ${Math.round(pm25)} µg/m³ ஆகும், இது உலக சுகாதார அமைப்பின் வரம்பை விட ${whoTimes} மடங்கு அதிகம். ஜன்னல்களை மூடி வைக்கவும், வெளியே செல்லும்போது N95 முகக்கவசம் அணியவும்.`;
    return {
      intent: 'GENERAL_ADVICE',
      spokenResponse: verdict,
      displayHeading: `${city.name}: ${bandLabel} (PM2.5 ${Math.round(pm25)})`,
      displayDetails: verdict,
      detectedLanguage: 'ta',
      actionPayload: { targetTab: 'home' },
    };
  }

  if (lang === 'te') {
    const verdict = `${city.name} లో గాలి నాణ్యత ప్రస్తుతం ${bandLabel} వర్గంలో ఉంది మరియు PM2.5 స్థాయి ${Math.round(pm25)} µg/m³ గా ఉంది, ఇది డబ్ల్యూహెచ్ఓ సురక్షిత పరిమితి కంటే ${whoTimes} రెట్లు ఎక్కువ. కిటికీలు మూసి ఉంచండి మరియు బయటకు వెళ్ళేటప్పుడు N95 మాస్క్ ధరించండి.`;
    return {
      intent: 'GENERAL_ADVICE',
      spokenResponse: verdict,
      displayHeading: `${city.name}: ${bandLabel} (PM2.5 ${Math.round(pm25)})`,
      displayDetails: verdict,
      detectedLanguage: 'te',
      actionPayload: { targetTab: 'home' },
    };
  }

  const verdictEn = `In ${city.name}, air quality is currently in the ${bandLabel} category with PM2.5 at ${Math.round(pm25)} µg/m³, which is ${whoTimes} times the WHO 24-hour clean air guideline. Sensitive family members should stay indoors and keep windows sealed.`;
  return {
    intent: 'GENERAL_ADVICE',
    spokenResponse: verdictEn,
    displayHeading: `${city.name}: ${bandLabel} (${Math.round(pm25)} µg/m³)`,
    displayDetails: verdictEn,
    detectedLanguage: 'en',
    actionPayload: { targetTab: 'home' },
  };
}
