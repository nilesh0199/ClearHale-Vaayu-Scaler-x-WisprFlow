'use client';

import React, { useRef, useState, useEffect } from 'react';

interface CutoutCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  cutoutSide?: 'right' | 'left' | 'none';
  cutoutRadius?: number;
  className?: string;
  contentClassName?: string;
  clipId?: string;
  spotlightColor?: string;
  tintColor?: string;
  tintOpacity?: number;
}

export function CutoutCard({
  children,
  cutoutSide = 'none',
  cutoutRadius = 68,
  className = '',
  contentClassName = '',
  clipId,
  spotlightColor,
  tintColor,
  tintOpacity,
  ...props
}: CutoutCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Spotlight mouse tracking state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    const update = () => {
      if (containerRef.current) {
        setDims({
          w: containerRef.current.offsetWidth,
          h: containerRef.current.offsetHeight,
        });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!spotlightColor || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseEnter = () => {
    if (spotlightColor) setOpacity(1);
  };

  const handleMouseLeave = () => {
    if (spotlightColor) setOpacity(0);
  };

  const { w, h } = dims;
  const r = 16; // Standard card border-radius (rounded-2xl)
  const R = cutoutRadius;
  const cy = h > 0 ? h / 2 : 130;

  let pathD = '';
  if (w > 0 && h > 0) {
    if (cutoutSide === 'right') {
      const topCut = Math.max(r, cy - R);
      const botCut = Math.min(h - r, cy + R);
      pathD = `M ${r},0 L ${w - r},0 A ${r},${r} 0 0,1 ${w},${r} L ${w},${topCut} A ${R},${R} 0 0,0 ${w},${botCut} L ${w},${h - r} A ${r},${r} 0 0,1 ${w - r},${h} L ${r},${h} A ${r},${r} 0 0,1 0,${h - r} L 0,${r} A ${r},${r} 0 0,1 ${r},0 Z`;
    } else if (cutoutSide === 'left') {
      const topCut = Math.max(r, cy - R);
      const botCut = Math.min(h - r, cy + R);
      pathD = `M ${r},0 L ${w - r},0 A ${r},${r} 0 0,1 ${w},${r} L ${w},${h - r} A ${r},${r} 0 0,1 ${w - r},${h} L ${r},${h} A ${r},${r} 0 0,1 0,${h - r} L 0,${botCut} A ${R},${R} 0 0,0 0,${topCut} L 0,${r} A ${r},${r} 0 0,1 ${r},0 Z`;
    }
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative rounded-2xl transition-all duration-200 ${
        cutoutSide !== 'none'
          ? 'bg-card border border-card-border lg:bg-transparent lg:border-0 lg:border-transparent lg:shadow-none'
          : 'bg-card border border-card-border shadow-soft'
      } ${className}`}
      {...props}
    >
      {/* Desktop Cutout SVG Base Canvas */}
      {cutoutSide !== 'none' && dims.w > 0 && (
        <svg
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none z-0 overflow-visible"
          viewBox={`0 0 ${w} ${h}`}
        >
          {clipId && (
            <defs>
              <clipPath id={clipId}>
                <path d={pathD} />
              </clipPath>
            </defs>
          )}
          <path
            d={pathD}
            fill="var(--bg-surface)"
            stroke="var(--border-subtle)"
            strokeWidth="1.5"
            className="transition-colors duration-200"
          />
          {tintColor && (
            <path
              d={pathD}
              fill={tintColor}
              opacity={tintOpacity ?? 0.05}
              className="transition-all duration-300 pointer-events-none"
            />
          )}
        </svg>
      )}

      {/* Spotlight Effect (if configured) */}
      {spotlightColor && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 hidden md:block rounded-2xl overflow-hidden z-1"
          style={{
            opacity,
            clipPath: clipId ? `url(#${clipId})` : undefined,
            background: `radial-gradient(400px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 75%)`,
          }}
        />
      )}

      {/* Card Children Content */}
      <div className={`relative z-10 w-full h-full ${contentClassName}`}>{children}</div>
    </div>
  );
}
