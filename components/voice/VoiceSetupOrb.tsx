'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mic, Volume2, Sparkles, Check } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useVoice } from '@/context/VoiceContext';
import { SUPPORTED_LANGUAGES } from '@/lib/languages';
import { SupportedLanguage } from '@/types';
import { ALL_CITIES_CATALOG } from '@/lib/citiesData';
import { extractCityFromSpeech, extractPersonaFromSpeech } from '@/lib/voiceIntentRouter';

export interface VoiceSetupOrbProps {
  step: 'language' | 'location' | 'household';
  onAdvance?: () => void;
  className?: string;
}

export function VoiceSetupOrb({ step, onAdvance, className = '' }: VoiceSetupOrbProps) {
  const { profile, updateProfile, setOnboardingStep, refreshAirData } = useApp();
  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    speakText,
    isSpeaking,
    stopSpeech,
  } = useVoice();
  const shouldReduceMotion = useReducedMotion();
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const lang = profile.language || 'en';

  // Step-specific headings, prompts, and suggestions
  const stepConfig = {
    language: {
      headingEn: 'Voice Setup: Choose Language',
      headingHi: 'बोलकर भाषा चुनें (Voice Setup)',
      headingMr: 'बोलून भाषा निवडा (Voice Setup)',
      promptEn: 'Speak your language or tap a card below',
      promptHi: 'अपनी भाषा बोलें (जैसे English, हिन्दी, मराठी, தமிழ், తెలుగు...)',
      promptMr: 'तुमची भाषा बोला (उदा. English, मराठी, हिन्दी...)',
      chips: [
        { label: 'English', text: 'English' },
        { label: 'हिन्दी (Hindi)', text: 'Hindi' },
        { label: 'मराठी (Marathi)', text: 'Marathi' },
        { label: 'தமிழ் (Tamil)', text: 'Tamil' },
        { label: 'తెలుగు (Telugu)', text: 'Telugu' },
        { label: 'বাংলা (Bengali)', text: 'Bengali' },
      ],
    },
    location: {
      headingEn: 'Voice Setup: Speak Your City',
      headingHi: 'अपना शहर बोलें (Voice Setup)',
      headingMr: 'तुमचे शहर सांगा (Voice Setup)',
      promptEn: 'Speak your city name (e.g. Delhi, Mumbai, Pune, Bengaluru...)',
      promptHi: 'अपने शहर का नाम बोलें (जैसे दिल्ली, मुंबई, पुणे, कोलकाता...)',
      promptMr: 'तुमच्या शहराचे नाव सांगा (उदा. पुणे, मुंबई, दिल्ली...)',
      chips: [
        { label: 'Delhi', text: 'Delhi' },
        { label: 'Mumbai', text: 'Mumbai' },
        { label: 'Pune', text: 'Pune' },
        { label: 'Bengaluru', text: 'Bengaluru' },
        { label: 'Kolkata', text: 'Kolkata' },
      ],
    },
    household: {
      headingEn: 'Voice Setup: Family Profile',
      headingHi: 'परिवार प्रोफाइल बोलें (Voice Setup)',
      headingMr: 'कुटुंब प्रोफाइल सांगा (Voice Setup)',
      promptEn: 'Speak who is in your home (e.g. Kids, Elderly, Asthma, Whole Family)',
      promptHi: 'बताएं घर में कौन हैं (जैसे बच्चे, बुजुर्ग, दमा, पूरा परिवार)',
      promptMr: 'घरात कोण आहेत सांगा (उदा. लहान मुले, ज्येष्ठ, दम्याचे रुग्ण, सर्व कुटुंब)',
      chips: [
        { label: 'Baby & Kids', text: 'kids' },
        { label: 'Asthma Patients', text: 'asthma' },
        { label: 'Elderly', text: 'elderly' },
        { label: 'Whole Family', text: 'whole family' },
      ],
    },
  }[step];

  const currentHeading =
    lang === 'hi'
      ? stepConfig.headingHi
      : lang === 'mr'
      ? stepConfig.headingMr
      : stepConfig.headingEn;

  const currentPrompt =
    lang === 'hi'
      ? stepConfig.promptHi
      : lang === 'mr'
      ? stepConfig.promptMr
      : stepConfig.promptEn;

  // Process voice input based on current onboarding step
  const handleVoiceInput = (spokenText: string) => {
    const raw = spokenText.trim().toLowerCase();
    if (!raw) return;

    if (step === 'language') {
      let matchedCode: SupportedLanguage | null = null;
      if (/english|इंग्लिश|इंग्रजी/i.test(raw)) matchedCode = 'en';
      else if (/hindi|हिन्दी|हिंदी/i.test(raw)) matchedCode = 'hi';
      else if (/marathi|मराठी/i.test(raw)) matchedCode = 'mr';
      else if (/bengali|বাংলা|bangla|बंगाली/i.test(raw)) matchedCode = 'bn';
      else if (/tamil|தமிழ்|तमिल/i.test(raw)) matchedCode = 'ta';
      else if (/telugu|తెలుగు|तेलुगु/i.test(raw)) matchedCode = 'te';
      else if (/kannada|ಕನ್ನಡ/i.test(raw)) matchedCode = 'kn';
      else if (/malayalam|മലയാളം/i.test(raw)) matchedCode = 'ml';
      else if (/gujarati|ગુજરાતી/i.test(raw)) matchedCode = 'gu';
      else if (/punjabi|ਪੰਜਾਬੀ/i.test(raw)) matchedCode = 'pa';
      else if (/odia|ଓଡ଼ିଆ/i.test(raw)) matchedCode = 'or';

      if (matchedCode) {
        updateProfile({ language: matchedCode });
        const spokenReplies: Record<SupportedLanguage, string> = {
          en: 'English selected. Now, let us pick your city.',
          hi: 'हिन्दी भाषा चुनी गई। चलिए आपका शहर चुनते हैं।',
          mr: 'मराठी भाषा निवडली. चला तुमचे शहर निवडूया.',
          bn: 'বাংলা ভাষা নির্বাচন করা হয়েছে। আসুন আপনার শহর নির্বাচন করি।',
          ta: 'தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது. உங்கள் நகரத்தைத் தேர்ந்தெடுக்கவும்.',
          te: 'తెలుగు భాష ఎంపిక చేయబడింది. మీ నగరాన్ని ఎంచుకోండి.',
          kn: 'ಕನ್ನಡ ಭಾಷೆ ಆಯ್ಕೆಯಾಗಿದೆ.',
          ml: 'മലയാളം തിരഞ്ഞെടുത്തു.',
          gu: 'ગુજરાતી પસંદ કરી.',
          pa: 'ਪੰਜਾਬੀ ਚੁਣੀ ਗਈ.',
          or: 'ଓଡ଼ିଆ ଚୟନ କରାଗଲା.',
        };
        const reply = spokenReplies[matchedCode] || 'Language updated.';
        setFeedbackMessage(reply);
        speakText(`setup-lang-${Date.now()}`, reply, {
          onDone: () => {
            setOnboardingStep('location');
            if (onAdvance) onAdvance();
          },
        });
        setTimeout(() => {
          setOnboardingStep('location');
          if (onAdvance) onAdvance();
        }, 1400);
        return;
      }
    } else if (step === 'location') {
      const detected = extractCityFromSpeech(raw);
      let matchedCity = detected;
      if (!matchedCity) {
        matchedCity =
          ALL_CITIES_CATALOG.find((c) => raw.includes(c.name.toLowerCase())) || null;
      }

      if (matchedCity) {
        updateProfile({ city: { ...matchedCity, isCurrentLocation: false } });
        refreshAirData(matchedCity.lat, matchedCity.lon, false);

        const reply =
          lang === 'hi'
            ? `${matchedCity.name} चुना गया। आइए आपकी पारिवारिक प्रोफाइल सेट करें।`
            : lang === 'mr'
            ? `${matchedCity.name} निवडले. चला तुमचे कुटुंब प्रोफाइल सेट करूया.`
            : `${matchedCity.name} selected. Let's configure your household profile.`;

        setFeedbackMessage(reply);
        speakText(`setup-city-${Date.now()}`, reply, {
          onDone: () => {
            setOnboardingStep('household');
            if (onAdvance) onAdvance();
          },
        });
        setTimeout(() => {
          setOnboardingStep('household');
          if (onAdvance) onAdvance();
        }, 1400);
        return;
      }
    } else if (step === 'household') {
      let persona = extractPersonaFromSpeech(raw);
      if (!persona && /family|whole|everyone|all|घर|सब|सर्व/i.test(raw)) {
        persona = 'whole_family' as any;
      }
      if (persona) {
        const targetFilter = persona === ('asthmatic' as any) ? 'asthma' : persona;
        updateProfile({ activeFamilyFilter: targetFilter as any });
        const reply =
          lang === 'hi'
            ? 'प्रोफाइल सुरक्षित हो गई। सेटअप पूरा हुआ! क्लियरहेल वायु में आपका स्वागत है।'
            : lang === 'mr'
            ? 'प्रोफाइल सेव्ह झाली. सेटअप पूर्ण झाला! क्लियरहेल वायुमध्ये आपले स्वागत आहे.'
            : 'Profile saved. Setup complete! Welcome to ClearHale Vayu.';

        setFeedbackMessage(reply);
        speakText(`setup-home-${Date.now()}`, reply, {
          onDone: () => {
            if (onAdvance) onAdvance();
            else setOnboardingStep('building');
          },
        });
        setTimeout(() => {
          if (onAdvance) onAdvance();
          else setOnboardingStep('building');
        }, 1200);
        return;
      }
    }

    setFeedbackMessage(
      lang === 'hi'
        ? `सुना गया: "${spokenText}". कृपया पुनः बोलें या नीचे दिए गए विकल्पों में से चुनें।`
        : lang === 'mr'
        ? `ऐकले: "${spokenText}". कृपया पुन्हा बोला किंवा खालील पर्याय निवडा.`
        : `Heard: "${spokenText}". Please speak again or select below.`
    );
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      stopSpeech();
      startListening({
        onFinal: (finalText) => {
          if (finalText.trim()) {
            handleVoiceInput(finalText);
          }
        },
      });
    }
  };

  const currentSpoken = interimTranscript || transcript;

  return (
    <div className={`w-full flex flex-col items-center select-none ${className}`}>
      {/* Container Card with subtle teal glow border */}
      <div className="w-full p-4 sm:p-5 rounded-2xl bg-card border border-card-border shadow-soft flex flex-col items-center text-center relative overflow-hidden">
        {/* Top Mini Header with Badge */}
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 rounded-full bg-teal-light text-teal-accent text-[11px] font-semibold tracking-wide flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            <span>Voice-First Setup • बोलकर सेट करें</span>
          </span>
        </div>

        <h3 className="text-base sm:text-lg font-semibold text-foreground tracking-tight">
          {currentHeading}
        </h3>
        <p className="text-xs sm:text-sm text-muted mt-0.5 max-w-sm">
          {feedbackMessage || currentPrompt}
        </p>

        {/* Center Interactive Speaking Circle */}
        <div className="relative my-3 flex flex-col items-center justify-center">
          {/* Animated Pulse Waves when active */}
          {(isListening || isSpeaking) && !shouldReduceMotion && (
            <>
              <motion.div
                initial={{ scale: 0.9, opacity: 0.7 }}
                animate={{ scale: [1, 1.4, 1], opacity: [0.7, 0.1, 0.7] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full bg-teal-400/30 blur-md pointer-events-none"
              />
              <motion.div
                initial={{ scale: 0.85, opacity: 0.8 }}
                animate={{ scale: [1, 1.25, 1], opacity: [0.8, 0.2, 0.8] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                className="absolute inset-0 rounded-full bg-emerald-500/25 blur-sm pointer-events-none"
              />
            </>
          )}

          <motion.button
            type="button"
            onClick={toggleListening}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.05 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
            className={`relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full flex flex-col items-center justify-center transition-all cursor-pointer shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-accent ${
              isListening
                ? 'bg-rose-500 text-white ring-4 ring-rose-400/40 animate-pulse'
                : isSpeaking
                ? 'bg-teal-accent text-white ring-4 ring-teal-accent/30'
                : 'bg-teal-accent hover:bg-teal-hover text-white'
            }`}
            aria-label={isListening ? 'Listening for speech' : 'Start speaking'}
          >
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center mb-0.5">
              <Mic className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10px] sm:text-[11px] font-bold tracking-wide uppercase">
              {isListening
                ? lang === 'hi'
                  ? 'सुन रहे हैं'
                  : lang === 'mr'
                  ? 'ऐकत आहोत'
                  : 'Listening'
                : lang === 'hi'
                ? 'बोलिए'
                : lang === 'mr'
                ? 'बोला'
                : 'Speak'}
            </span>
          </motion.button>
        </div>

        {/* Live Transcript Banner */}
        {currentSpoken && (
          <div className="mt-1 px-3 py-1 rounded-full bg-card-subtle border border-card-border text-xs text-foreground font-medium animate-fadeIn max-w-xs truncate">
            &ldquo;{currentSpoken}&rdquo;
          </div>
        )}

        {/* Quick Suggestion Chips (User can click to trigger voice simulation immediately) */}
        <div className="mt-3 w-full flex flex-wrap items-center justify-center gap-1.5 pt-2 border-t border-card-border/60">
          <span className="text-[11px] text-muted mr-1 font-normal">Or tap to say:</span>
          {stepConfig.chips.map((chip) => (
            <button
              key={chip.text}
              type="button"
              onClick={() => handleVoiceInput(chip.text)}
              className="px-2.5 py-1 rounded-full text-xs bg-card-subtle hover:bg-teal-light hover:text-teal-accent border border-card-border hover:border-teal-accent/40 text-foreground transition-all cursor-pointer flex items-center gap-1 font-medium"
            >
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
