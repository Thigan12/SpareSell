import * as React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'outline' | 'soft' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Official Primary Button: Navy (#08264B) background, White text, Montserrat Bold
  primary:
    'bg-[#08264B] text-white hover:bg-[#0d386e] active:bg-[#051832] shadow-sm border border-[#08264B]',
  // Official Accent Button: Racing Red (#EF1717) background, White text
  accent:
    'bg-[#EF1717] text-white hover:bg-[#d41111] active:bg-[#b80e0e] shadow-sm border border-[#EF1717]',
  outline:
    'bg-white text-[#08264B] border border-[#08264B] hover:bg-[#E6F0FF]',
  soft:
    'bg-[#E6F0FF] text-[#08264B] border border-blue-200 hover:bg-blue-100',
  ghost:
    'bg-transparent text-[#08264B] hover:bg-[#E6F0FF]/70 border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-xl gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-7 py-3.5 text-sm sm:text-base rounded-full gap-2',
};

export function getButtonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}): string {
  return [
    'inline-flex items-center justify-center font-heading font-bold tracking-tight transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#08264B] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 active:translate-y-0',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}
