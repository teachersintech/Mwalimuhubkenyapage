import React from 'react';

type CardSurface = 'white' | 'soft' | 'navy' | 'dashed';

const SURFACE_CLASSES: Record<CardSurface, string> = {
  white: 'bg-white border border-slate-200 text-[#172033]',
  soft: 'bg-[#F4F7FB] border border-slate-200 text-[#172033]',
  navy: 'bg-[#102B55] border border-[#173A72] text-white',
  dashed: 'bg-white border border-dashed border-slate-300 text-[#172033]',
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: CardSurface;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-6 sm:p-8',
} as const;

export function Card({
  surface = 'white',
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-xl ${SURFACE_CLASSES[surface]} ${PADDING_CLASSES[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
