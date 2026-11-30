'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Mic,
  Volume2,
  VolumeX,
  PhoneCall,
  RotateCcw,
  HelpCircle,
  X,
  Wind,
  ShieldCheck,
  Clock,
  Wrench,
  Heart,
  BookOpen,
  Keyboard,
  Utensils,
  ExternalLink,
} from 'lucide-react';
import { useApp, AppTab } from '@/context/AppContext';
import { useVoice, splitIntoSentences } from '@/context/VoiceContext';
import { routeVoiceIntent, VoiceIntentResult } from '@/lib/voiceIntentRouter';
import { WaveformBars } from './WaveformBars';
import { WisprFlowBadge } from '../brand/WisprFlowBadge';
import { ChatMessage } from '@/types';
import { Bi } from '../Bi';

export interface BharatVoiceOrbProps {
  className?: string;
  onNavigateTab?: (tab: AppTab) => void;
  variant?: 'standard' | 'bridge';
}

export function BharatVoiceOrb({ className = '', onNavigateTab, variant = 'standard' }: BharatVoiceOrbProps) {
  const {
    profile,
    updateProfile,
    airData,
    currentBand,
    setActiveTab,
  } = useApp();

  const {
    isSpeechRecognitionSupported,
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    isSpeaking,
    speakText,
    stopSpeech,
    currentSentenceIndex,
    currentSentences,
    voiceSettings,
    updateVoiceSettings,
  } = useVoice();

  const shouldReduceMotion = useReducedMotion();

  // Active voice result from router
  const [lastResult, setLastResult] = useState<VoiceIntentResult | null>(null);
  const [activeQuery, setActiveQuery] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState<boolean>(false);
  const [showCommandsModal, setShowCommandsModal] = useState<boolean>(false);

  // Command examples for the Commands & Guide modal
  const commandCategories = [
    {
      title: 'Outdoor Walking & Safety',
      icon: Wind,
      color: 'text-teal-accent',
      examples: [
        { text: 'क्या आज शाम बाहर टहल सकते हैं?', label: 'बाहर टहलना? (Can I walk outside?)', lang: 'hi' },
        { text: 'Is it safe to go for a jog right now in Delhi?', label: 'Safe for jogging?', lang: 'en' },
        { text: 'आज बाहेर खेळायला जाऊ शकतो का?', label: 'बाहेर खेळायला जाऊ का? (Can kids play outside?)', lang: 'mr' },
      ],
    },
    {
      title: 'Children, Seniors & Asthma Care',
      icon: ShieldCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      examples: [
        { text: 'माझ्या मुलाला दम्याचा त्रास आहे, काळजी कशी घ्यावी?', label: 'मुलाला दमा? (Child asthma tips)', lang: 'mr' },
        { text: 'What precautions should elderly parents take today?', label: 'Elderly precautions', lang: 'en' },
        { text: 'Mere bacche ke liye kya savdhani barte?', label: 'बच्चे की सुरक्षा (Child safety)', lang: 'hi' },
      ],
    },
    {
      title: 'Cleanest Air Hours (Diurnal Forecast)',
      icon: Clock,
      color: 'text-amber-600 dark:text-amber-400',
      examples: [
        { text: 'आज सबसे साफ हवा कब रहेगी?', label: 'साफ हवा का समय? (Cleanest air time?)', lang: 'hi' },
        { text: 'When is the best time to open windows today?', label: 'When to open windows?', lang: 'en' },
        { text: 'खिडक्या उघडण्यासाठी सर्वात चांगली वेळ कोणती?', label: 'खिडकी उघडण्याची वेळ? (Window time)', lang: 'mr' },
      ],
    },
    {
      title: 'Affordable DIY Purifiers & Actions',
      icon: Wrench,
      color: 'text-teal-accent',
      examples: [
        { text: 'Ghar ke liye sasta air filter kaise banaye?', label: 'सस्ता एयर फिल्टर? (Cheap air filter)', lang: 'en' },
        { text: 'How to make a Corsi-Rosenthal DIY box fan purifier?', label: 'DIY Box fan filter', lang: 'en' },
        { text: 'स्वस्त एअर फिल्टर कसा बनवायचा?', label: 'घरगुती एअर फिल्टर? (Home air filter)', lang: 'mr' },
      ],
    },
    {
      title: 'Respiratory Care & Guided Breathing',
      icon: Heart,
      color: 'text-rose-500',
      examples: [
        { text: 'I want to practise breathing', label: 'I want to practise breathing', lang: 'en' },
        { text: 'Breathe exercise shuru karo', label: 'प्राणायाम शुरू करें (4-7-8 Breathing)', lang: 'hi' },
        { text: 'Start lung calming breathing exercise', label: 'Calm airways exercise', lang: 'en' },
        { text: 'श्वास व्यायाम सुरू करा', label: 'श्वास व्यायाम (Breathing practice)', lang: 'mr' },
      ],
    },
    {
      title: 'Air Terms & Glossary Meaning',
      icon: BookOpen,
      color: 'text-amber-500',
      examples: [
        { text: 'What is PM2.5?', label: 'What is PM2.5? (Microscopic soot)', lang: 'en' },
        { text: 'PM 2.5 kya hai?', label: 'PM 2.5 क्या है? (शब्दावली)', lang: 'hi' },
        { text: 'What does AQI mean?', label: 'What does AQI mean?', lang: 'en' },
        { text: 'What is temperature inversion?', label: 'Temperature inversion meaning', lang: 'en' },
        { text: 'What is HEPA filter?', label: 'HEPA filter meaning', lang: 'en' },
        { text: 'PM 2.5 चा अर्थ काय?', label: 'PM 2.5 चा अर्थ काय?', lang: 'mr' },
      ],
    },
  ];

  const lastProcessedRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });

  // Process a text or speech query through the Voice Intent Router and save to chat in background
  const handleQuery = (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || isProcessing) return;
    const now = Date.now();
    if (lastProcessedRef.current.text === trimmed && now - lastProcessedRef.current.time < 2000) {
      return;
    }
    lastProcessedRef.current = { text: trimmed, time: now };

    setIsProcessing(true);
    setActiveQuery(trimmed);

    // Context for deterministic routing
    const context = {
      currentCity: profile.city,
      currentBand: currentBand,
      currentAirData: airData,
      currentPersona: profile.activeFamilyFilter,
      activeLanguage: profile.language,
    };

    const result = routeVoiceIntent(queryText, context);
    setLastResult(result);
    setIsProcessing(false);

    // Check if this query is a proper question or health/air inquiry
    const isQuestion =
      /\?|？/.test(trimmed) ||
      /^(what|why|how|when|where|who|can|could|should|is|are|will|tell|explain|suggest)/i.test(trimmed) ||
      /^(kya|kaise|kab|kaha|kyun|batao|bataiye|safe hai|karna chahiye)/i.test(trimmed) ||
      /क्या|कैसे|कब|कहाँ|क्यों|बताइए|बताओ|सकते|सकती|चाहिए|सुरक्षित|साफ/i.test(trimmed) ||
      /काय|कसे|कधी|कुठे|का|सांगा|करावे|सुरक्षित|स्वच्छ/i.test(trimmed) ||
      /jog|walk|run|exercise|outdoor|mask|purifier|filter|asthma|baby|kid|elderly|precaution/i.test(trimmed) ||
      /टहल|दौड़|व्यायाम|सैर|मास्क|फिल्टर|दमा|बच्च|बुजुर्ग|खिड़की/i.test(trimmed) ||
      /फिरणे|व्यायाम|मास्क|दमा|मूल|खिडकी/i.test(trimmed) ||
      result.intent === 'GENERAL_ADVICE' ||
      result.intent === 'DIURNAL_WINDOW' ||
      result.intent === 'DIY_ACTION' ||
      result.intent === 'TERM_MEANING';

    // Persist Q&A in background chat history (user stays on Home screen for general advice or is guided to feature)
    if (isQuestion || result.intent === 'GENERAL_ADVICE' || result.intent === 'TERM_MEANING') {
      try {
        const userMsg: ChatMessage = {
          id: `voice_u_${Date.now()}`,
          role: 'user',
          content: trimmed,
          timestamp: Date.now(),
        };
        const assistantMsg: ChatMessage = {
          id: `voice_a_${Date.now() + 1}`,
          role: 'assistant',
          content: result.spokenResponse,
          timestamp: Date.now() + 1,
        };
        const stored = typeof window !== 'undefined' ? localStorage.getItem('clearhale_chat_history') : null;
        const history: ChatMessage[] = stored ? JSON.parse(stored) : [];
        const updated = [...history, userMsg, assistantMsg];
        localStorage.setItem('clearhale_chat_history', JSON.stringify(updated));
        window.dispatchEvent(
          new CustomEvent('clearhale:new_chat_message', {
            detail: { userMsg, assistantMsg, count: updated.length },
          })
        );
      } catch (err) {
        console.warn('Could not persist voice Q&A to chat history:', err);
      }
    }

    // 1. Spoken Audio Feedback: read the verdict aloud if autoReadReplies is true or if asked via guide
    const shouldSpeakAloud = voiceSettings.autoReadReplies || result.intent === 'VOICE_GUIDE';
    if (shouldSpeakAloud) {
      const speechId = `vayu-${Date.now()}`;
      speakText(speechId, result.spokenResponse, {
        onDone: () => {
          // Kitchen Mode (Hands-free): Automatically resumes listening for follow-up questions
          if (voiceSettings.triggerMode === 'kitchen_handsfree') {
            setTimeout(() => {
              startListening({
                onFinal: (finalText) => {
                  if (finalText.trim()) {
                    handleQuery(finalText);
                  }
                },
              });
            }, 1200);
          }
        },
      });
    }

    // 2. State & Navigation Synchronization
    if (result.intent === 'EMERGENCY') {
      setShowEmergencyModal(true);
    } else if (result.intent === 'VOICE_GUIDE' || result.actionPayload?.openCommandsGuide) {
      setShowCommandsModal(true);
    } else if (result.intent === 'SET_LANGUAGE' && result.actionPayload?.targetLanguage) {
      updateProfile({ language: result.actionPayload.targetLanguage });
    } else if (result.intent === 'SET_CITY' && result.actionPayload?.targetCity) {
      updateProfile({ city: result.actionPayload.targetCity });
    } else if (result.intent === 'SET_PERSONA' && result.actionPayload?.targetPersona) {
      updateProfile({ activeFamilyFilter: result.actionPayload.targetPersona });
    } else if (result.intent === 'BREATHE' || result.actionPayload?.targetCareSubTab === 'breathe') {
      try {
        localStorage.setItem('clearhale_learn_tab', 'breathe');
        if (typeof window !== 'undefined') {
          window.location.hash = '#breathe';
        }
      } catch (e) {}
      setShowCommandsModal(false);
      // Smooth animated transition to care tab
      setTimeout(() => {
        setActiveTab('care');
        if (onNavigateTab) onNavigateTab('care');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('clearhale:switch_care_subtab', { detail: { tab: 'breathe' } })
          );
        }
      }, 160);
    } else if (result.intent === 'TERM_MEANING' || result.actionPayload?.targetCareSubTab === 'terms') {
      const termId = result.actionPayload?.highlightTermId;
      try {
        localStorage.setItem('clearhale_learn_tab', 'terms');
        if (termId) {
          localStorage.setItem('clearhale_highlight_term', termId);
        }
        if (typeof window !== 'undefined') {
          window.location.hash = '#terms';
        }
      } catch (e) {}
      setShowCommandsModal(false);
      // Smooth animated transition to care tab and highlight term modal pop
      setTimeout(() => {
        setActiveTab('care');
        if (onNavigateTab) onNavigateTab('care');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('clearhale:switch_care_subtab', { detail: { tab: 'terms' } })
          );
          if (termId) {
            setTimeout(() => {
              window.dispatchEvent(
                new CustomEvent('clearhale:highlight_term', {
                  detail: { termId },
                })
              );
            }, 120);
          }
        }
      }, 160);
    }
  };

  // Trigger listening on Orb click
  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      stopSpeech();
      startListening({
        onFinal: (finalText) => {
          if (finalText.trim()) {
            handleQuery(finalText);
          }
        },
      });
    }
  };

  // Sync with global hotkey (Alt+V) or speech events from anywhere in the app
  useEffect(() => {
    const handleVoiceQueryEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ text: string }>;
      if (customEvent.detail?.text) {
        handleQuery(customEvent.detail.text);
      }
    };
    window.addEventListener('clearhale-vayu-query', handleVoiceQueryEvent);
    return () => window.removeEventListener('clearhale-vayu-query', handleVoiceQueryEvent);
  }, [profile, airData, currentBand]);

  const currentVoiceText = interimTranscript || transcript;

  return (
    <div className={`relative w-full flex flex-col items-center ${className}`}>
      {/* ================= COMPACT CENTER CIRCLE FOR SPEAKING ================= */}
      <div className={`relative flex flex-col items-center justify-center ${variant === 'bridge' ? 'py-0' : 'py-1'}`}>
        {/* Animated Outer Pulse Rings when Listening or Speaking */}
        {(isListening || isSpeaking) && !shouldReduceMotion && (
          <>
            <motion.div
              initial={{ scale: 0.95, opacity: 0.6 }}
              animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0.1, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full bg-teal-400/25 blur-md pointer-events-none"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0.8 }}
              animate={{ scale: [1, 1.2, 1], opacity: [0.8, 0.2, 0.8] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
              className="absolute inset-1 rounded-full bg-emerald-500/20 blur-sm pointer-events-none"
            />
          </>
        )}

        {/* Core Interactive Center Speaking Circle */}
        <motion.div
          role="button"
          tabIndex={0}
          onClick={toggleListening}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              toggleListening();
            }
          }}
          whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
          aria-label={isListening ? 'Stop listening' : 'Start speaking with ClearHale Vayu'}
          title={isListening ? 'Listening... click to stop' : 'Tap to speak (Alt + V)'}
          className={`relative z-10 ${
            variant === 'bridge'
              ? 'w-[124px] h-[124px] p-2'
              : 'w-24 h-24 sm:w-28 sm:h-28 p-2'
          } rounded-full flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500 ${
            isListening
              ? 'bg-gradient-to-tr from-rose-500 via-rose-600 to-amber-500 text-white ring-4 ring-rose-400/40 shadow-[0_0_30px_rgba(244,63,94,0.45)]'
              : isSpeaking
              ? 'bg-gradient-to-tr from-teal-600 via-teal-500 to-emerald-500 text-white ring-4 ring-teal-400/40 shadow-[0_0_30px_rgba(20,184,166,0.45)]'
              : 'bg-card/95 dark:bg-stone-900/95 backdrop-blur-md text-teal-900 dark:text-teal-100 border-[1.5px] border-teal-500/35 hover:border-teal-400 dark:border-teal-400/40 ring-1 ring-inset ring-teal-500/10 shadow-[0_10px_25px_-5px_rgba(13,148,136,0.18),0_8px_10px_-6px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_35px_-5px_rgba(13,148,136,0.28),0_10px_12px_-6px_rgba(0,0,0,0.1)]'
          }`}
        >
          {/* Center Graphic: Option 1 Circular ClearHale Logo Badge */}
          {!isListening && (
            <div className="relative w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-white dark:bg-stone-800 border border-teal-500/25 dark:border-teal-400/30 shadow-xs mb-1">
              <img
                src="/brand/logo-circle-white.png"
                alt="ClearHale Vayu Circular Mark"
                className="w-full h-full object-contain p-1"
              />
            </div>
          )}

          {/* Mic / Audio State Icon */}
          {isListening ? (
            <div className="flex flex-col items-center gap-0.5">
              <Mic className={`${variant === 'bridge' ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8'} animate-bounce text-white`} />
              <span className="text-[10px] font-bold uppercase tracking-wider text-white">Listening</span>
              {currentVoiceText && (
                <p className="text-[9px] text-white/90 max-w-[100px] truncate mt-0.5">"{currentVoiceText}"</p>
              )}
            </div>
          ) : isSpeaking ? (
            <div className="flex flex-col items-center">
              <WaveformBars barCount={5} colorClass="bg-white" size="sm" />
              <span className="text-[9px] font-bold mt-0.5 uppercase tracking-wider text-white">Speaking</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-teal-900 dark:text-teal-100 font-bold text-xs leading-none tracking-wide">
              <Mic className="w-3.5 h-3.5 text-teal-accent shrink-0" strokeWidth={2.25} />
              <span>बोलिए</span>
            </div>
          )}
        </motion.div>

        {/* Bridge Mode: "What can I say? • क्या बोलूँ?" positioned cleanly below the circle */}
        {variant === 'bridge' && (
          <div className="absolute top-[calc(100%+8px)] left-1/2 -translate-x-1/2 whitespace-nowrap z-20 pointer-events-auto">
            {isListening ? (
              <span className="text-[10px] font-semibold text-rose-500 dark:text-rose-400 animate-pulse bg-card/90 px-2.5 py-0.5 rounded-full border border-rose-300 dark:border-rose-800 shadow-xs">
                सुन रहे हैं... (Listening...)
              </span>
            ) : isSpeaking ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  stopSpeech();
                }}
                className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-card/90 hover:bg-card border border-card-border text-foreground cursor-pointer shadow-xs"
              >
                <VolumeX className="w-3 h-3 text-teal-accent" />
                <span>Stop speaking</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCommandsModal(true);
                }}
                className="inline-flex flex-col items-center justify-center px-2.5 py-1 rounded-xl bg-card/90 dark:bg-stone-900/90 backdrop-blur-xs border border-card-border/70 hover:border-teal-500/40 text-[10px] text-muted hover:text-foreground transition-all cursor-pointer select-none shadow-2xs"
                title="Click or speak 'What can I say?' to see all commands & how it works"
              >
                <span className="font-medium text-foreground/90 flex items-center gap-1">
                  <HelpCircle className="w-3 h-3 text-teal-accent shrink-0" strokeWidth={2} />
                  What can I say?
                </span>
                <span className="text-[9.5px] text-muted/80">क्या बोलूँ?</span>
              </button>
            )}
          </div>
        )}

        {/* Live Audio Feedback / Listening Caption (Only for non-bridge or mobile) */}
        {variant !== 'bridge' && (
          <>
            {isListening ? (
              <p className="mt-2 text-xs font-semibold text-rose-500 dark:text-rose-400 animate-pulse text-center max-w-xs truncate">
                {currentVoiceText ? `"${currentVoiceText}"` : 'सुन रहे हैं... (Listening...)'}
              </p>
            ) : isSpeaking ? (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
                <Volume2 className="w-3.5 h-3.5 animate-pulse text-teal-accent" />
                <span>Speaking advice...</span>
                <button
                  type="button"
                  onClick={stopSpeech}
                  className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 hover:bg-black/20 text-foreground flex items-center gap-0.5 cursor-pointer"
                >
                  <VolumeX className="w-2.5 h-2.5" /> Stop
                </button>
              </div>
            ) : (
              /* "What can I say?" / Commands Guide Button */
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCommandsModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-card hover:bg-card-subtle border border-card-border hover:border-teal-accent/50 text-[11px] font-semibold text-foreground transition-all shadow-xs cursor-pointer select-none"
                  title="Click or speak 'What can I say?' to see all commands & how it works"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-teal-accent" />
                  <span>What can I say? • क्या बोलूँ?</span>
                </button>

                {voiceSettings.triggerMode === 'kitchen_handsfree' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                    <Utensils className="w-2.5 h-2.5 text-amber-500 animate-pulse" />
                    <span>Kitchen Mode</span>
                  </span>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Floating Spoken Response Banner (shows brief answer card if user asked a question) */}
      <AnimatePresence>
        {lastResult && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className={`w-full rounded-2xl p-3 sm:p-4 border transition-all text-left ${
              variant === 'bridge'
                ? 'absolute top-[calc(100%+32px)] left-1/2 -translate-x-1/2 w-[380px] sm:w-[440px] max-w-[92vw] z-50 shadow-2xl backdrop-blur-xl'
                : 'mt-2.5 shadow-md'
            } ${
              lastResult.intent === 'EMERGENCY'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-100'
                : 'bg-card/95 dark:bg-stone-900/95 border-teal-500/35 text-card-foreground'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                    {lastResult.intent.replace('_', ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-accent bg-teal-accent/10 px-2 py-0.5 rounded-full border border-teal-accent/20">
                    ✓ Saved to Ask Chat
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-foreground truncate">
                    {lastResult.displayHeading}
                  </h4>
                </div>

                <div className="text-xs leading-relaxed text-muted font-normal">
                  {isSpeaking && currentSentences.length > 0 ? (
                    splitIntoSentences(lastResult.spokenResponse).map((sentence, idx) => (
                      <span
                        key={idx}
                        className={`transition-all duration-200 inline ${
                          idx === currentSentenceIndex
                            ? 'bg-amber-300/40 dark:bg-amber-400/25 text-amber-950 dark:text-amber-100 font-medium px-1 rounded'
                            : ''
                        }`}
                      >
                        {sentence}{' '}
                      </span>
                    ))
                  ) : (
                    <p>{lastResult.spokenResponse}</p>
                  )}
                </div>

                {/* Footer link to view chat history */}
                <div className="pt-1 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateTab) onNavigateTab('ask');
                      else setActiveTab('ask');
                    }}
                    className="text-[11px] font-semibold text-teal-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>View in Ask Clearhale chat →</span>
                  </button>
                  <span className="text-[10px] text-muted font-medium">Stays on Home</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 ml-1">
                <button
                  type="button"
                  onClick={() => speakText(`replay-${Date.now()}`, lastResult.spokenResponse)}
                  className="p-1.5 rounded-full bg-card hover:bg-card-subtle text-teal-accent border border-card-border transition-all cursor-pointer"
                  title="Replay spoken audio"
                  aria-label="Replay spoken audio"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLastResult(null)}
                  className="p-1.5 rounded-full text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  aria-label="Dismiss answer banner"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Emergency 112 Call Button */}
            {lastResult.intent === 'EMERGENCY' && (
              <div className="mt-2.5 pt-2 border-t border-rose-500/30 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-300">
                  गंभीर लक्षणे आढळल्यास विलंब करू नका
                </p>
                <a
                  href="tel:112"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
                >
                  <PhoneCall className="w-3.5 h-3.5 animate-bounce" />
                  <span>Call 112</span>
                </a>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= COMMANDS & HOW IT WORKS MODAL ================= */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
        {showCommandsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="commands-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-w-2xl bg-card border border-card-border rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col text-left"
            >
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-card-border flex items-center justify-between gap-3 bg-gradient-to-r from-teal-500/10 via-transparent to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white dark:bg-stone-900 border border-teal-500/30 p-1 flex items-center justify-center shrink-0">
                    <img
                      src="/brand/logo-circle-white.png"
                      alt="ClearHale Vayu"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h3 id="commands-modal-title" className="text-base sm:text-lg font-bold text-foreground">
                      Voice Commands & Guide • क्या बोल सकते हैं?
                    </h3>
                    <p className="text-xs text-muted mt-0.5">
                      Zero typing required. Speak naturally in Hindi, Marathi, English, Bengali, Tamil, or Telugu.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCommandsModal(false)}
                  className="p-2 rounded-full text-muted hover:text-foreground hover:bg-card-subtle transition-colors cursor-pointer"
                  aria-label="Close guide modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
                {/* How it works highlight banner */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-2xl bg-card-subtle border border-card-border/80 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <Mic className="w-3.5 h-3.5 text-teal-accent" />
                      <span>Wispr Flow Dictation</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Fast AI speech recognition for Indian accents and mixed languages.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-card-subtle border border-card-border/80 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <Utensils className="w-3.5 h-3.5 text-amber-500" />
                      <span>Kitchen Hands-Free</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Continuous listening while cooking or caregiving without touching screen.
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-card-subtle border border-card-border/80 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <Keyboard className="w-3.5 h-3.5 text-teal-accent" />
                      <span>Desktop Alt + V</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Press Alt+V anywhere on keyboard for instant voice consultation.
                    </p>
                  </div>
                </div>

                {/* Example Questions Section (Interactive Tap to Ask) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                      Sample Questions (Tap any to ask now)
                    </h4>
                    <span className="text-[11px] text-muted">
                      Or speak "What can I say?" anytime
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {commandCategories.map((cat, idx) => (
                      <div key={idx} className="p-3.5 rounded-2xl bg-card-subtle border border-card-border/60">
                        <div className="flex items-center gap-2 mb-2.5">
                          <cat.icon className={`w-4 h-4 ${cat.color}`} />
                          <span className="text-xs font-bold text-foreground">{cat.title}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {cat.examples.map((ex, eIdx) => (
                            <button
                              key={eIdx}
                              type="button"
                              onClick={() => {
                                setShowCommandsModal(false);
                                handleQuery(ex.text);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-card hover:bg-card-subtle border border-card-border hover:border-teal-accent text-xs font-medium text-foreground transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer select-none"
                            >
                              <span>{ex.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Auto Speak Aloud Info & Settings Link */}
                <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Volume2 className="w-4 h-4 text-teal-accent shrink-0" />
                    <p className="text-muted leading-tight">
                      <strong className="text-foreground">Auto Speak Aloud: </strong>
                      Reads answers out loud. Can be toggled on/off anytime from Settings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCommandsModal(false);
                      setTimeout(() => {
                        setActiveTab('profile');
                        if (onNavigateTab) onNavigateTab('profile');
                      }, 120);
                    }}
                    className="px-3 py-1 rounded-xl bg-teal-accent hover:bg-teal-hover text-white font-semibold text-xs transition-colors shrink-0 cursor-pointer"
                  >
                    Voice Settings
                  </button>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-card-border bg-card flex items-center justify-between text-xs">
                <a
                  href="https://wisprflow.ai/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-foreground inline-flex items-center gap-1 font-medium"
                >
                  <span>Powered by Wispr Flow</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setShowCommandsModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-card-subtle hover:bg-card border border-card-border font-semibold text-foreground transition-colors cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}
    </div>
  );
}
