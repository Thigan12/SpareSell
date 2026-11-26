import * as React from 'react';

export interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}

export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  action,
  as: Tag = 'h2',
  className = '',
}: SectionHeadingProps) {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 ${className}`}
    >
      <div>
        {eyebrow ? (
          <p className="font-heading font-bold text-xs uppercase tracking-wider text-[#EF1717] mb-1">
            {eyebrow}
          </p>
        ) : null}
        <Tag className="font-heading font-semibold text-2xl sm:text-3xl text-[#08264B] tracking-tight">
          {title}
        </Tag>
        {subtitle ? (
          <p className="text-sm text-[#6B7280] mt-1 font-sans">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
