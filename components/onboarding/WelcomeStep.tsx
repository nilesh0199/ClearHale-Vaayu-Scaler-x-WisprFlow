'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { Bi } from '../Bi';
import { Particles } from '../ui/rb/Particles';
import { ArrowRight, PlayCircle, Mic, Keyboard, Utensils } from 'lucide-react';

export function WelcomeStep() {
  const { setOnboardingStep, loadDemoMode, profile } = useApp();
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const disableEffects = !mounted || shouldReduceMotion || profile.reduceEffects;

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-background relative overflow-hidden select-none"
      role="region"
      aria-label="ClearHale Vayu Welcome Screen"
    >
      {/* Background Subtle Radial Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 36%, rgba(13, 92, 82, 0.08) 0%, rgba(13, 92, 82, 0.02) 50%, transparent 75%)',
        }}
        aria-hidden="true"
      />

      {/* Atmospheric Haze Particles */}
      {!disableEffects && (
        <Particles
          density={1.8}
          color={profile.theme === 'dark' ? 'rgba(45, 212, 191, 0.18)' : 'rgba(13, 92, 82, 0.12)'}
          speed={0.3}
          className="opacity-70 pointer-events-none"
        />
      )}

      {/* Main Centered Column Stack */}
      <div className="w-full max-w-[460px] flex flex-col items-center text-center relative z-10 py-6 sm:py-8">
        {/* 1. Hero Circular Logo Mark (Option 1: White Circle + Teal Rim) */}
        <motion.div
          initial={disableEffects ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative flex items-center justify-center my-2"
        >
          {/* Subtle breathing glow ring */}
          <div className="absolute inset-0 rounded-full bg-teal-500/20 blur-xl animate-pulse" />
          <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-white dark:bg-stone-900 border-2 border-teal-600/40 shadow-xl p-2 flex items-center justify-center overflow-hidden">
            <img
              src="/brand/logo-circle-white.png"
              alt="ClearHale Vayu Logo"
              className="w-full h-full object-contain"
            />
          </div>
        </motion.div>

        {/* 2. Brand Name with Vayu Badge */}
        <motion.div
          initial={disableEffects ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="mt-4 flex flex-col items-center"
        >
          <div className="flex items-baseline justify-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground lowercase">
              clearhale
            </h1>
            <span className="font-normal text-lg sm:text-xl text-teal-accent lowercase tracking-wide">
              vayu
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted font-normal">
            Voice-first clean air intelligence for Bharat
          </p>
        </motion.div>

        {/* 3. Purpose & Theme */}
        <motion.p
          initial={disableEffects ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="mt-3 text-sm sm:text-base text-muted leading-relaxed font-normal max-w-sm"
        >
          Zero-typing conversational air intelligence for Indian households. Speak naturally in Hindi, Marathi, Bengali, Tamil, Telugu or English.
        </motion.p>

        {/* 4. Voice Innovation Feature Cards */}
        <motion.div
          initial={disableEffects ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="mt-5 w-full grid grid-cols-2 gap-2 text-left"
        >
          <div className="p-2.5 rounded-xl bg-card border border-card-border/80 shadow-xs flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-accent flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-foreground truncate">Wispr Flow Dictation</p>
              <p className="text-[10px] text-muted truncate">High-speed dictation</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-card border border-card-border/80 shadow-xs flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Utensils className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-foreground truncate">Kitchen Mode</p>
              <p className="text-[10px] text-muted truncate">Hands-free voice</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-card border border-card-border/80 shadow-xs flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-500/15 text-teal-accent flex items-center justify-center shrink-0">
              <Keyboard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-foreground truncate">Alt + V Hotkey</p>
              <p className="text-[10px] text-muted truncate">Instant desktop trigger</p>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-card border border-card-border/80 shadow-xs flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-foreground truncate">Everyday Access</p>
              <p className="text-[10px] text-muted truncate">Built for all Bharat</p>
            </div>
          </div>
        </motion.div>

        {/* 5. Action Buttons */}
        <motion.div
          initial={disableEffects ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.25 }}
          className="mt-6 w-full space-y-2.5"
        >
          {/* Primary Button: Instant Demo Consultation */}
          <button
            onClick={() => loadDemoMode()}
            className="w-full min-h-[50px] px-6 py-3.5 rounded-card bg-teal-accent text-white font-semibold shadow-soft hover:bg-teal-hover transition-colors flex items-center justify-center gap-2 text-sm sm:text-base cursor-pointer select-none"
          >
            <Mic className="w-4 h-4 text-white" strokeWidth={2} />
            <span>Start Voice Consultation (Live Demo)</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>

          {/* Secondary Button: Step-by-step Setup */}
          <button
            onClick={() => setOnboardingStep('language')}
            className="w-full min-h-[46px] px-6 py-3 rounded-card bg-card border border-card-border text-foreground font-medium shadow-soft hover:bg-card-subtle transition-colors flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer select-none"
          >
            <PlayCircle className="w-4 h-4 text-teal-accent" strokeWidth={1.75} />
            <span>Customize Household Profile (30s)</span>
          </button>
        </motion.div>

        {/* Partner Attribution */}
        <div className="mt-6 text-xs text-muted/80 flex items-center justify-center gap-1.5 font-normal">
          <span>Voice dictation supported by</span>
          <a
            href="https://wisprflow.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground hover:text-teal-accent underline underline-offset-2"
          >
            Wispr Flow
          </a>
        </div>
      </div>
    </div>
  );
}
