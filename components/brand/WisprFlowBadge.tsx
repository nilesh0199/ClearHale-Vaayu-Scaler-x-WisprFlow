'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';

export interface WisprFlowBadgeProps {
  size?: 'sm' | 'md';
  className?: string;
  onClick?: () => void;
}

export function WisprFlowBadge({
  size = 'md',
  className = '',
  onClick,
}: WisprFlowBadgeProps) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`inline-flex items-center gap-1.5 rounded-full bg-teal-950/85 dark:bg-teal-950/90 border border-teal-500/40 text-teal-300 dark:text-teal-200 font-semibold shadow-xs select-none transition-all ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${onClick ? 'cursor-pointer hover:border-teal-300 hover:shadow-glow-teal' : ''} ${className}`}
      title="Powered by Wispr Flow: Zero-typing voice technology built for Bharat accents & Indian dialects"
    >
      <Sparkles className={`${size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-teal-accent shrink-0 animate-pulse`} />
      <span className="tracking-tight whitespace-nowrap">Powered by Wispr Flow</span>
    </div>
  );
}
