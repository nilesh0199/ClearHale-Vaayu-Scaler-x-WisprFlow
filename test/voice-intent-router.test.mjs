import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { routeVoiceIntent, extractCityFromSpeech, extractPersonaFromSpeech, detectSpokenLanguage } from '../lib/voiceIntentRouter.ts';

describe('VoiceIntentRouter (Bharat Voice-First Engine)', () => {
  const dummyContext = {
    currentCity: { name: 'Delhi', lat: 28.6139, lon: 77.2090, admin: 'Delhi', country: 'India' },
    currentBand: { key: 'very_poor', name: 'Very Poor', min: 121, max: 250, color: '#E11D48', advice: 'Avoid outdoor exercise' },
    currentAirData: {
      pm25: 185,
      pm10: 290,
      aqi: 345,
      updatedAt: Date.now(),
      provenance: 'openaq',
      hourly: [
        { time: '08:00', pm25: 220, aqi: 380 },
        { time: '14:00', pm25: 110, aqi: 275 }, // Cleanest slot
        { time: '20:00', pm25: 240, aqi: 395 },
      ]
    },
    currentPersona: 'all',
    activeLanguage: 'hi'
  };

  test('detects spoken language correctly', () => {
    assert.equal(detectSpokenLanguage('क्या मैं बाहर जा सकता हूँ?'), 'hi');
    assert.equal(detectSpokenLanguage('माझ्या मुलाला दम्याचा त्रास आहे'), 'mr');
    assert.equal(detectSpokenLanguage('Can I go jogging in Delhi this evening?'), 'en');
  });

  test('extracts cities across English and Devanagari', () => {
    const c1 = extractCityFromSpeech('मुंबई में आज हवा कैसी है?');
    assert.ok(c1);
    assert.equal(c1.name, 'Mumbai');

    const c2 = extractCityFromSpeech('Tell me about air quality in Pune');
    assert.ok(c2);
    assert.equal(c2.name, 'Pune');

    const c3 = extractCityFromSpeech('कोलकाता में क्या हाल है');
    assert.ok(c3);
    assert.equal(c3.name, 'Kolkata');
  });

  test('extracts personas across languages', () => {
    assert.equal(extractPersonaFromSpeech('Mere bacche ke liye kya sahi rahega?'), 'child');
    assert.equal(extractPersonaFromSpeech('माझ्या मुलाला आज शाळेत पाठवू का?'), 'child');
    assert.equal(extractPersonaFromSpeech('Senior citizens outdoor safety advice'), 'elderly');
    assert.equal(extractPersonaFromSpeech('मरीज को दमा है'), 'asthmatic');
  });

  test('intercepts acute emergency symptoms immediately with 112 trigger', () => {
    const res = routeVoiceIntent('मुझे सीने में बहुत दर्द है और सांस नहीं आ रही', dummyContext);
    assert.equal(res.intent, 'EMERGENCY');
    assert.ok(res.actionPayload?.triggerDial112);
    assert.ok(res.spokenResponse.includes('११२') || res.spokenResponse.includes('112'));
  });

  test('routes diurnal cleanest window queries', () => {
    const res = routeVoiceIntent('आज सबसे साफ हवा कब रहेगी और क्या मैं जॉगिंग कर सकता हूँ?', dummyContext);
    assert.equal(res.intent, 'DIURNAL_WINDOW');
    assert.ok(res.actionPayload?.cleanestWindowStr);
    assert.ok(res.spokenResponse.length > 20);
  });

  test('routes DIY indoor air filter questions', () => {
    const res = routeVoiceIntent('Ghar me sasta air filter kaise banaye box fan se?', dummyContext);
    assert.equal(res.intent, 'DIY_ACTION');
    assert.equal(res.actionPayload?.targetTab, 'plan');
  });

  test('routes city switch intent when user speaks a new city', () => {
    const res = routeVoiceIntent('Show me Pune air quality please', dummyContext);
    assert.equal(res.intent, 'SET_CITY');
    assert.equal(res.actionPayload?.targetCity?.name, 'Pune');
  });

  test('routes voice guide intent for "what can i say" across languages', () => {
    const r1 = routeVoiceIntent('What can I say to Vayu?', dummyContext);
    assert.equal(r1.intent, 'VOICE_GUIDE');
    assert.ok(r1.actionPayload?.openCommandsGuide);

    const r2 = routeVoiceIntent('मैं क्या बोल सकता हूँ?', dummyContext);
    assert.equal(r2.intent, 'VOICE_GUIDE');
    assert.ok(r2.actionPayload?.openCommandsGuide);

    const r3 = routeVoiceIntent('मी काय विचारू?', dummyContext);
    assert.equal(r3.intent, 'VOICE_GUIDE');
    assert.ok(r3.actionPayload?.openCommandsGuide);
  });

  test('routes guided breathing intent across English, Hindi, Marathi, and regional languages with Care Breathe sync', () => {
    // English variations
    const r1 = routeVoiceIntent('i want to practise breathing', dummyContext);
    assert.equal(r1.intent, 'BREATHE');
    assert.equal(r1.actionPayload?.targetTab, 'care');
    assert.equal(r1.actionPayload?.targetCareSubTab, 'breathe');
    assert.ok(r1.spokenResponse.includes('4-7-8'));

    const r2 = routeVoiceIntent('I want to practice breathing exercise', dummyContext);
    assert.equal(r2.intent, 'BREATHE');
    assert.equal(r2.actionPayload?.targetCareSubTab, 'breathe');

    // Hindi variations
    const r3 = routeVoiceIntent('सांस की कसरत करनी है', dummyContext);
    assert.equal(r3.intent, 'BREATHE');
    assert.equal(r3.actionPayload?.targetTab, 'care');
    assert.equal(r3.actionPayload?.targetCareSubTab, 'breathe');
    assert.ok(r3.spokenResponse.includes('श्वास'));

    const r4 = routeVoiceIntent('मुझे प्राणायाम करना है', dummyContext);
    assert.equal(r4.intent, 'BREATHE');
    assert.equal(r4.actionPayload?.targetCareSubTab, 'breathe');

    // Marathi variations
    const r5 = routeVoiceIntent('श्वास व्यायाम सुरू करा', dummyContext);
    assert.equal(r5.intent, 'BREATHE');
    assert.equal(r5.actionPayload?.targetCareSubTab, 'breathe');

    // Tamil variation
    const r6 = routeVoiceIntent('மூச்சுப் பயிற்சி செய்ய வேண்டும்', dummyContext);
    assert.equal(r6.intent, 'BREATHE');
    assert.equal(r6.actionPayload?.targetCareSubTab, 'breathe');
  });

  test('routes term meaning questions to Care Terms tab with highlightTermId', () => {
    // PM2.5 in English and Hindi
    const r1 = routeVoiceIntent('what is PM2.5?', dummyContext);
    assert.equal(r1.intent, 'TERM_MEANING');
    assert.equal(r1.actionPayload?.targetTab, 'care');
    assert.equal(r1.actionPayload?.targetCareSubTab, 'terms');
    assert.equal(r1.actionPayload?.highlightTermId, 'pm25');
    assert.ok(r1.spokenResponse.length > 20);

    const r2 = routeVoiceIntent('PM 2.5 क्या है?', dummyContext);
    assert.equal(r2.intent, 'TERM_MEANING');
    assert.equal(r2.actionPayload?.targetCareSubTab, 'terms');
    assert.equal(r2.actionPayload?.highlightTermId, 'pm25');
    assert.ok(r2.spokenResponse.includes('पीएम'));

    // AQI meaning
    const r3 = routeVoiceIntent('what does AQI mean?', dummyContext);
    assert.equal(r3.intent, 'TERM_MEANING');
    assert.equal(r3.actionPayload?.highlightTermId, 'aqi');

    // Temperature Inversion
    const r4 = routeVoiceIntent('explain temperature inversion', dummyContext);
    assert.equal(r4.intent, 'TERM_MEANING');
    assert.equal(r4.actionPayload?.highlightTermId, 'temperature_inversion');

    // HEPA Filter
    const r5 = routeVoiceIntent('what is HEPA filter?', dummyContext);
    assert.equal(r5.intent, 'TERM_MEANING');
    assert.equal(r5.actionPayload?.highlightTermId, 'hepa');

    // N95 Mask
    const r6 = routeVoiceIntent('N95 mask kya hota hai', dummyContext);
    assert.equal(r6.intent, 'TERM_MEANING');
    assert.equal(r6.actionPayload?.highlightTermId, 'n95');

    // Marathi term inquiry
    const r7 = routeVoiceIntent('PM 2.5 चा अर्थ काय?', dummyContext);
    assert.equal(r7.intent, 'TERM_MEANING');
    assert.equal(r7.actionPayload?.highlightTermId, 'pm25');

    // General glossary request
    const r8 = routeVoiceIntent('open glossary terms', dummyContext);
    assert.equal(r8.intent, 'TERM_MEANING');
    assert.equal(r8.actionPayload?.targetTab, 'care');
    assert.equal(r8.actionPayload?.targetCareSubTab, 'terms');
    assert.equal(r8.actionPayload?.highlightTermId, undefined);
  });

  test('strictly answers in user selected language, not Hindi every time', () => {
    const englishContext = { ...dummyContext, activeLanguage: 'en' };
    const marathiContext = { ...dummyContext, activeLanguage: 'mr' };
    const tamilContext = { ...dummyContext, activeLanguage: 'ta' };
    const teluguContext = { ...dummyContext, activeLanguage: 'te' };
    const bengaliContext = { ...dummyContext, activeLanguage: 'bn' };

    // English selected: general air consultation must reply in English
    const resEn = routeVoiceIntent('Can I go for a walk outside today?', englishContext);
    assert.equal(resEn.detectedLanguage, 'en');
    assert.ok(resEn.spokenResponse.startsWith('In Delhi'));

    // English selected: breathing must reply in English
    const resEnBreathe = routeVoiceIntent('i want to practise breathing', englishContext);
    assert.equal(resEnBreathe.detectedLanguage, 'en');
    assert.ok(resEnBreathe.spokenResponse.includes('diaphragmatic breathing'));

    // English selected: poster must reply in English (never hardcoded Hindi)
    const resEnPoster = routeVoiceIntent('Share poster please', englishContext);
    assert.equal(resEnPoster.detectedLanguage, 'en');
    assert.ok(resEnPoster.spokenResponse.includes('Family clean air awareness poster'));

    // Marathi selected: poster must reply in Marathi
    const resMrPoster = routeVoiceIntent('Share poster please', marathiContext);
    assert.equal(resMrPoster.detectedLanguage, 'mr');
    assert.ok(resMrPoster.spokenResponse.includes('कुटुंब जनजागृती पोस्टर'));

    // Tamil selected: poster must reply in Tamil
    const resTaPoster = routeVoiceIntent('Share poster please', tamilContext);
    assert.equal(resTaPoster.detectedLanguage, 'ta');
    assert.ok(resTaPoster.spokenResponse.includes('குடும்ப விழிப்புணர்வு'));

    // Telugu selected: breathing must reply in Telugu
    const resTeBreathe = routeVoiceIntent('breathe exercise', teluguContext);
    assert.equal(resTeBreathe.detectedLanguage, 'te');
    assert.ok(resTeBreathe.spokenResponse.includes('శ్వాసకోశ సంరక్షణ'));

    // Bengali selected: DIY filter must reply in Bengali
    const resBnFilter = routeVoiceIntent('clean air filter', bengaliContext);
    assert.equal(resBnFilter.detectedLanguage, 'bn');
    assert.ok(resBnFilter.spokenResponse.includes('বাতাস পরিষ্কার'));
  });

  test('routes spoken language switch commands dynamically', () => {
    const r1 = routeVoiceIntent('speak in English please', dummyContext);
    assert.equal(r1.intent, 'SET_LANGUAGE');
    assert.equal(r1.actionPayload?.targetLanguage, 'en');
    assert.ok(r1.spokenResponse.includes('English'));

    const r2 = routeVoiceIntent('मराठीत बोला', dummyContext);
    assert.equal(r2.intent, 'SET_LANGUAGE');
    assert.equal(r2.actionPayload?.targetLanguage, 'mr');
    assert.ok(r2.spokenResponse.includes('मराठी'));

    const r3 = routeVoiceIntent('हिंदी में बोलो', dummyContext);
    assert.equal(r3.intent, 'SET_LANGUAGE');
    assert.equal(r3.actionPayload?.targetLanguage, 'hi');
    assert.ok(r3.spokenResponse.includes('हिन्दी'));
  });
});
