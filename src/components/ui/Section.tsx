import React from 'react';

type SectionTone = 'canvas' | 'white' | 'navy';

const TONE_CLASSES: Record<SectionTone, string> = {
  canvas: 'bg-[#F4F7FB] text-[#172033]',
  white: 'bg-white text-[#172033] border-y border-slate-200',
  navy: 'bg-[#102B55] text-white',
};

export interface SectionProps extends React.HTMLAttributes<HTMLElement> {
  tone?: SectionTone;
  maxWidth?: '5xl' | '6xl' | '7xl';
}

const WIDTH_CLASSES = {
  '5xl': 'max-w-[1320px]',
  '6xl': 'max-w-[1480px]',
  '7xl': 'max-w-[1620px]',
} as const;

export function Section({
  tone = 'canvas',
  maxWidth = '7xl',
  className = '',
  children,
  ...rest
}: SectionProps) {
  return (
    <section className={`py-14 lg:py-20 ${TONE_CLASSES[tone]} ${className}`} {...rest}>
      <div className={`${WIDTH_CLASSES[maxWidth]} w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10`}>
        {children}
      </div>
    </section>
  );
}

export function PageContainer({
  maxWidth = '6xl',
  className = '',
  children,
}: {
  maxWidth?: '4xl' | '5xl' | '6xl' | '7xl';
  className?: string;
  children: React.ReactNode;
}) {
  const widthMap = {
    '4xl': 'max-w-[1080px]',
    '5xl': 'max-w-[1320px]',
    '6xl': 'max-w-[1480px]',
    '7xl': 'max-w-[1620px]',
  } as const;

  return (
    <div className="py-12 lg:py-16">
      <div className={`${widthMap[maxWidth]} w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 ${className}`}>
        {children}
      </div>
    </div>
  );
}
