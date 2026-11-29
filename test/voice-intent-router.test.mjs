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
});
