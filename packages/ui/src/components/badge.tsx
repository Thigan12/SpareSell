import * as React from 'react';

export type BadgeVariant =
  | 'navy'
  | 'red'
  | 'lightBlue'
  | 'verified'
  | 'warning'
  | 'neutral';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  navy: 'bg-[#08264B] text-white',
  red: 'bg-[#EF1717] text-white',
  lightBlue: 'bg-[#E6F0FF] text-[#08264B] border border-blue-200',
  verified: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  warning: 'bg-amber-100 text-amber-900 border border-amber-200',
  neutral: 'bg-gray-100 text-[#6B7280] border border-gray-200',
};

export function Badge({
  variant = 'lightBlue',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-heading font-bold text-[11px] leading-tight ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
