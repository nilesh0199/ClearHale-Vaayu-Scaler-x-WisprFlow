import { CityLocation, AirData, FamilyView, AQIBandInfo, HourlyReading } from '@/types';
import { AppTab } from '@/context/AppContext';
import { ALL_CITIES_CATALOG, searchLocalCities } from './citiesData';
import { hasEmergencySymptoms } from './medicalSafety';
import { getAQIBand } from './aqi';
import { calculateBestTimeWindow } from './outdoorGuidance';

export type VoiceIntentType =
  | 'EMERGENCY'
  | 'SET_CITY'
  | 'SET_PERSONA'
  | 'DIURNAL_WINDOW'
  | 'DIY_ACTION'
  | 'BREATHE'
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
    targetTab?: AppTab;
    highlightActionId?: string;
    cleanestHour?: number;
    cleanestWindowStr?: string;
    triggerDial112?: boolean;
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
  const lang = detectSpokenLanguage(text);
  const lower = text.toLowerCase();
  const city = context.currentCity;
  const pm25 = context.currentAirData.current.pm2_5;
  const band = context.currentBand;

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
  // 2. CITY LOCATION SWITCH INTENT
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
  // 3. PERSONA SWITCH INTENT (e.g. child, asthma, elderly)
  // -------------------------------------------------------------
  const detectedPersona = extractPersonaFromSpeech(text);
  if (detectedPersona && detectedPersona !== context.currentPersona) {
    const personaLabels: Record<string, { hi: string; mr: string; en: string }> = {
      child: { hi: 'बच्चे (बालक)', mr: 'लहान मुले', en: 'Children' },
      asthmatic: { hi: 'दमा (अस्थमा) मरीज', mr: 'दम्याचे रुग्ण', en: 'Asthma Patients' },
      elderly: { hi: 'बुजुर्ग (वरिष्ठ नागरिक)', mr: 'ज्येष्ठ नागरिक', en: 'Elderly Citizens' },
      pregnant: { hi: 'गर्भवती महिलाएं', mr: 'गरोदर माता', en: 'Pregnant Women' },
      outdoor_worker: { hi: 'बाहरी कामगार', mr: 'कष्टकरी कामगार', en: 'Outdoor Workers' },
    };

    const label = personaLabels[detectedPersona] || { hi: detectedPersona, mr: detectedPersona, en: detectedPersona };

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
  // 4. DIURNAL / SAFEST WINDOW / OUTDOOR JOGGING INTENT
  // -------------------------------------------------------------
  if (
    /cleanest|safest|best time|jogging|morning walk|walk|running|exercise|outdoor|outside|window|air out/i.test(text) ||
    /साफ हवा|टहलने|सैर|जॉगिंग|व्यायाम|बाहर|खिड़की|कब जाएं/i.test(text) ||
    /बाहेर|कधी जावे|चालायला|हवा स्वच्छ|खिडकी/i.test(text)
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
  // 5. DIY ACTION / INDOOR FILTER INTENT
  // -------------------------------------------------------------
  if (
    /filter|purifier|corsi|box fan|merv|plant|damp mop|clean air|diy|how to clean/i.test(text) ||
    /फिल्टर|प्यूरीफायर|सस्ता|पौधे|पोछा|हवा साफ/i.test(text) ||
    /घरातील हवा|फिल्टर|रोपटी/i.test(text)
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
  // 6. GUIDED BREATHING / CARE INTENT
  // -------------------------------------------------------------
  if (
    /breathe|breathing|exercise|calm|lung exercise|pranayam|anulom|vilom/i.test(text) ||
    /सांस|कसरत|प्राणायाम|शांत|फेफड़े/i.test(text) ||
    /श्वास|प्राणायाम/i.test(text)
  ) {
    if (lang === 'hi') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'श्वसन देखभाल स्क्रीन खोली जा रही है। 4-7-8 श्वास व्यायाम शुरू करने के लिए तैयार हो जाएं। शांत बैठें, नाक से 4 सेकंड सांस लें, 7 सेकंड रोकें, और मुंह से 8 सेकंड में छोड़ें।',
        displayHeading: 'निर्देशित श्वसन देखभाल (4-7-8 श्वास चक्र)',
        displayDetails: 'फेफड़ों के तनाव को शांत करने के लिए 4 सेकंड सांस लें, 7 रोकें, 8 छोड़ें।',
        detectedLanguage: 'hi',
        actionPayload: { targetTab: 'care' },
      };
    }
    if (lang === 'mr') {
      return {
        intent: 'BREATHE',
        spokenResponse: 'श्वास नियंत्रण कसरत सुरू करत आहोत. शांत बसा, ४ सेकंद श्वास घ्या, ७ सेकंद रोखा, आणि ८ सेकंदात हळूवार सोडा.',
        displayHeading: 'श्वास नियंत्रण व्यायाम (४-७-८ चक्र)',
        displayDetails: 'फुफ्फुसांच्या आरोग्यासाठी शांत आणि नियंत्रित श्वास कसरत.',
        detectedLanguage: 'mr',
        actionPayload: { targetTab: 'care' },
      };
    }
    return {
      intent: 'BREATHE',
      spokenResponse: 'Opening respiratory care screen. Get ready for guided 4-7-8 diaphragmatic breathing to ease lung tension and calm airway irritation.',
      displayHeading: 'Guided Respiratory Care (4-7-8 Cycle)',
      displayDetails: 'Inhale for 4s, hold for 7s, exhale for 8s to calm airways.',
      detectedLanguage: 'en',
      actionPayload: { targetTab: 'care' },
    };
  }

  // -------------------------------------------------------------
  // 7. SHARE POSTER INTENT
  // -------------------------------------------------------------
  if (/poster|share|download|whatsapp|social/i.test(text) || /पोस्टर|शेयर|डाउनलोड/i.test(text)) {
    return {
      intent: 'SHARE_POSTER',
      spokenResponse: `${city.name} के लिए परिवार जागरूकता पोस्टर तैयार है। इसमें रंगीन क्यूआर कोड और जरूरी सावधानियां शामिल हैं।`,
      displayHeading: `${city.name} वायु परामर्श पोस्टर`,
      displayDetails: 'परिजनों और पड़ोसियों के साथ व्हाट्सएप पर साझा करने के लिए तैयार पोस्टर।',
      detectedLanguage: lang,
      actionPayload: { targetTab: 'home' },
    };
  }

  // -------------------------------------------------------------
  // 8. GENERAL AIR QUALITY CONSULTATION (Fallback)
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
