'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Mic, MicOff, Volume2, VolumeX, AlertOctagon, PhoneCall, Sparkles, ArrowRight, RotateCcw, Utensils, Keyboard } from 'lucide-react';
import { useApp, AppTab } from '@/context/AppContext';
import { useVoice, splitIntoSentences } from '@/context/VoiceContext';
import { routeVoiceIntent, VoiceIntentResult } from '@/lib/voiceIntentRouter';
import { WaveformBars } from './WaveformBars';
import { Bi } from '../Bi';

export interface BharatVoiceOrbProps {
  className?: string;
  onNavigateTab?: (tab: AppTab) => void;
}

export function BharatVoiceOrb({ className = '', onNavigateTab }: BharatVoiceOrbProps) {
  const {
    profile,
    updateProfile,
    airData,
    currentBand,
    setActiveTab,
    t,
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

  // Quick spoken query starter chips in Bharat languages
  const queryChips = [
    { text: 'क्या आज शाम बाहर टहल सकते हैं?', label: 'बाहर टहलना?', lang: 'hi' },
    { text: 'माझ्या मुलाला दम्याचा त्रास आहे, काळजी कशी घ्यावी?', label: 'मुलाला दमा?', lang: 'mr' },
    { text: 'आज सबसे साफ हवा कब रहेगी?', label: 'साफ हवा का समय?', lang: 'hi' },
    { text: 'Ghar ke liye sasta air filter kaise banaye?', label: 'सस्ता एयर फिल्टर?', lang: 'en' },
    { text: 'Breathe exercise shuru karo', label: 'प्राणायाम व्यायाम', lang: 'hi' },
  ];

  // Process a text or speech query through the Voice Intent Router
  const handleQuery = (queryText: string) => {
    if (!queryText.trim() || isProcessing) return;

    setIsProcessing(true);
    setActiveQuery(queryText);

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

    // 1. Spoken Audio Feedback: read the verdict aloud in the detected language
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

    // 2. State & Navigation Synchronization
    if (result.intent === 'EMERGENCY') {
      setShowEmergencyModal(true);
    } else if (result.intent === 'SET_CITY' && result.actionPayload?.targetCity) {
      updateProfile({ city: result.actionPayload.targetCity });
    } else if (result.intent === 'SET_PERSONA' && result.actionPayload?.targetPersona) {
      updateProfile({ activeFamilyFilter: result.actionPayload.targetPersona });
    } else if (result.intent === 'DIY_ACTION') {
      setActiveTab('plan');
      if (onNavigateTab) onNavigateTab('plan');
    } else if (result.intent === 'BREATHE') {
      setActiveTab('care');
      if (onNavigateTab) onNavigateTab('care');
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

  // Live transcript display
  const currentVoiceText = interimTranscript || transcript;

  return (
    <section
      aria-label="ClearHale Vayu Voice Consultation"
      className={`relative w-full rounded-3xl bg-gradient-to-b from-teal-900/15 via-emerald-950/10 to-transparent p-5 sm:p-7 border border-teal-500/20 shadow-xl overflow-hidden ${className}`}
    >
      {/* Background ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-32 bg-teal-500/10 blur-3xl pointer-events-none rounded-full" />

      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-700 dark:text-teal-300 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>ClearHale Vayu (वायु)</span>
          </div>

          {/* Quick Mode Switcher Pill */}
          {voiceSettings.triggerMode === 'kitchen_handsfree' ? (
            <button
              type="button"
              onClick={() => updateVoiceSettings({ triggerMode: 'tap' })}
              title="Click to switch to Tap mode"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-[11px] font-bold cursor-pointer hover:bg-amber-500/30 transition-all"
            >
              <Utensils className="w-3 h-3 text-amber-500 animate-pulse" />
              <span>Kitchen Mode: Hands-Free</span>
            </button>
          ) : voiceSettings.triggerMode === 'hotkey' ? (
            <button
              type="button"
              onClick={() => updateVoiceSettings({ triggerMode: 'kitchen_handsfree' })}
              title="Click to enable Kitchen Mode"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-700 dark:text-teal-300 text-[11px] font-bold cursor-pointer hover:bg-teal-500/30 transition-all"
            >
              <Keyboard className="w-3 h-3 text-teal-accent" />
              <span>Desktop Hotkey (Alt+V)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => updateVoiceSettings({ triggerMode: 'kitchen_handsfree' })}
              title="Click to enable Kitchen Hands-Free Mode"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-medium cursor-pointer hover:border-teal-accent transition-all"
            >
              <Mic className="w-3 h-3 text-teal-accent" />
              <span>Tap to Speak • Alt+V for Hotkey</span>
            </button>
          )}
        </div>

        {/* Engine Attribution & Wispr Flow Sponsor Link */}
        <div className="flex items-center gap-2 text-xs">
          <a
            href="https://wisprflow.ai/"
            target="_blank"
            rel="noopener noreferrer"
            title="Download or connect Wispr Flow for the best AI dictation"
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-900/30 border border-teal-500/30 text-teal-700 dark:text-teal-300 text-[11px] font-bold hover:bg-teal-900/50 hover:underline transition-all"
          >
            <Sparkles className="w-3 h-3 text-teal-700 dark:text-teal-400" />
            <span>Powered by Wispr Flow</span>
          </a>
          <span className="text-xs text-muted-foreground font-medium hidden sm:flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>6 Languages</span>
          </span>
        </div>
      </div>

      {/* Center Voice Orb Interface */}
      <div className="flex flex-col items-center text-center my-2 sm:my-3">
        {/* The Pulsing Voice Orb Button */}
        <div className="relative flex items-center justify-center p-3">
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
                className="absolute inset-2 rounded-full bg-emerald-500/20 blur-sm pointer-events-none"
              />
            </>
          )}

          {/* Core Interactive Orb Button */}
          <motion.button
            type="button"
            onClick={toggleListening}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.04 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            aria-label={isListening ? 'Stop listening' : 'Start speaking with ClearHale Vayu'}
            className={`relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full p-2 flex flex-col items-center justify-center cursor-pointer select-none transition-all duration-300 shadow-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500 ${
              isListening
                ? 'bg-gradient-to-tr from-rose-500 to-amber-500 text-white ring-4 ring-rose-400/50'
                : isSpeaking
                ? 'bg-gradient-to-tr from-teal-600 to-emerald-500 text-white ring-4 ring-teal-400/50'
                : 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-200 border-2 border-teal-500/30 hover:border-teal-400'
            }`}
          >
            {/* Center Graphic: Option 1 Circular ClearHale Logo Badge */}
            {!isListening && (
              <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-full overflow-hidden flex items-center justify-center bg-white shadow-inner mb-1">
                <img
                  src="/brand/logo-circle-white.png"
                  alt="ClearHale Vayu Circular Mark"
                  className="w-full h-full object-contain p-1"
                />
              </div>
            )}

            {/* Mic / Audio State Icon */}
            {isListening ? (
              <div className="flex flex-col items-center gap-1">
                <Mic className="w-9 h-9 animate-bounce text-white" />
                <span className="text-[11px] font-bold uppercase tracking-wider">Listening</span>
              </div>
            ) : isSpeaking ? (
              <div className="flex flex-col items-center">
                <WaveformBars barCount={5} colorClass="bg-white" size="md" />
                <span className="text-[10px] font-bold mt-1 uppercase tracking-wider">Speaking</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-teal-800 dark:text-teal-200 font-semibold text-xs mt-0.5">
                <Mic className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>बोलिए</span>
              </div>
            )}
          </motion.button>
        </div>

        {/* Dynamic Status / Spoken Transcript Caption */}
        <div className="mt-3 min-h-[3rem] flex flex-col items-center justify-center px-4 max-w-lg">
          {isListening ? (
            <p className="text-sm font-medium text-rose-500 dark:text-rose-400 animate-pulse">
              {currentVoiceText ? `"${currentVoiceText}"` : 'सुन रहे हैं... अपनी भाषा में बोलिए...'}
            </p>
          ) : isSpeaking ? (
            <div className="flex items-center gap-2 text-sm font-medium text-teal-700 dark:text-teal-300">
              <Volume2 className="w-4 h-4 animate-pulse text-teal-700 dark:text-teal-400" />
              <span>मार्गदर्शन सुनिए (Audio playing)...</span>
              <button
                type="button"
                onClick={stopSpeech}
                className="ml-2 text-xs px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-muted-foreground flex items-center gap-1"
                title="Stop audio"
              >
                <VolumeX className="w-3 h-3" /> Stop
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <p className="text-sm font-semibold text-foreground">
                <Bi k="voice.tapToAsk" en="Tap to ask anything about air, health, or family" />
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                No typing required • Hindi, Marathi, Hinglish, English
              </p>
            </div>
          )}
        </div>

        {/* Quick Voice Question Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 mt-3 max-w-2xl">
          {queryChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleQuery(chip.text)}
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/60 shadow-sm transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Floating Spoken Response Card (renders when a query has been answered) */}
      <AnimatePresence>
        {lastResult && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={`mt-5 rounded-2xl p-4 sm:p-5 border transition-all ${
              lastResult.intent === 'EMERGENCY'
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-100'
                : 'bg-white/80 dark:bg-slate-900/85 backdrop-blur-md border-teal-500/30 text-card-foreground shadow-lg'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                    {lastResult.intent.replace('_', ' ')}
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-foreground">
                    {lastResult.displayHeading}
                  </h4>
                </div>

                {/* Spoken Response text with real-time sentence-by-sentence highlight */}
                <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 mt-2 font-normal">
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
              </div>

              {/* Action Buttons: Replay Audio */}
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => speakText(`replay-${Date.now()}`, lastResult.spokenResponse)}
                  className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-teal-700 dark:text-teal-300 border border-slate-300 dark:border-slate-700 transition-all"
                  title="Replay spoken audio"
                  aria-label="Replay spoken audio"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Emergency 112 Direct Call Button if Emergency Triggered */}
            {lastResult.intent === 'EMERGENCY' && (
              <div className="mt-4 pt-3 border-t border-rose-500/30 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                  गंभीर लक्षणे आढळल्यास विलंब करू नका (Immediate clinical action required)
                </p>
                <a
                  href="tel:112"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  <PhoneCall className="w-4 h-4 animate-bounce" />
                  <span>Call 112 Helpline</span>
                </a>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
