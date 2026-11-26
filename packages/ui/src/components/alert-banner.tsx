import * as React from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type AlertBannerVariant = 'critical' | 'info' | 'success';

export interface AlertBannerProps {
  variant?: AlertBannerVariant;
  badgeLabel: string;
  message: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const ALERT_STYLES: Record<
  AlertBannerVariant,
  { container: string; badge: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  critical: {
    container: 'bg-red-50 border border-red-200 border-l-4 border-l-[#EF1717]',
    badge: 'bg-[#EF1717] text-white',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#E6F0FF] border border-blue-200 border-l-4 border-l-[#08264B]',
    badge: 'bg-[#08264B] text-white',
    Icon: Info,
  },
  success: {
    container: 'bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-600',
    badge: 'bg-emerald-700 text-white',
    Icon: CheckCircle2,
  },
};

export function AlertBanner({
  variant = 'critical',
  badgeLabel,
  message,
  action,
  className = '',
}: AlertBannerProps) {
  const { container, badge, Icon } = ALERT_STYLES[variant];
  return (
    <div
      role={variant === 'critical' ? 'alert' : 'status'}
      className={`rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 ${container} ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-heading font-bold text-[11px] uppercase tracking-wide shrink-0 ${badge}`}
        >
          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          {badgeLabel}
        </span>
        <div className="text-xs sm:text-sm font-medium text-[#08264B]">{message}</div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
