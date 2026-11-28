'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'CRITICAL_MARGIN' | 'PAYMENT_PENDING' | 'FRAUD_WARNING' | 'WAREHOUSE_DISPATCH';
  href: string;
  read: boolean;
}

const INITIAL_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'notif-1',
    title: 'Margin Protection Breach: Denso Oil Filter',
    description: 'Colombo Motors raised base price to Rs. 2,400. Website price is Rs. 2,200 (-Rs. 200 loss!).',
    timestamp: '12m ago',
    type: 'CRITICAL_MARGIN',
    href: '/pricing-discounts?highlight=prod-denso-oil-01',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'High-Value Bank Slip Awaiting Audit',
    description: 'Order #ORD-2026-8891: Commercial Bank slip for LKR 28,450 requires verification.',
    timestamp: '25m ago',
    type: 'PAYMENT_PENDING',
    href: '/payments?order=ORD-2026-8891',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Duplicate Bank Reference Flagged',
    description: 'Reference #COM-984422 was previously used on Order #ORD-2026-8712. Suspected fraud.',
    timestamp: '1h ago',
    type: 'FRAUD_WARNING',
    href: '/payments?filter=SUSPECTED_FRAUD',
    read: false,
  },
  {
    id: 'notif-4',
    title: 'Orugodawatta Courier Manifest Ready',
    description: '14 parcels ready for Koombiyo 12:00 PM domestic pickup at central warehouse.',
    timestamp: '2h ago',
    type: 'WAREHOUSE_DISPATCH',
    href: '/warehouse?tab=dispatch',
    read: true,
  },
];

export function NotificationHub() {
  const [open, setOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<AdminNotification[]>(INITIAL_NOTIFICATIONS);
  const hubRef = React.useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (hubRef.current && !hubRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  function markAllAsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function dismissNotification(id: string) {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }

  return (
    <div className="relative" ref={hubRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle system notifications"
        className={`relative p-2 rounded-lg transition-colors ${
          open
            ? 'bg-brandNavy text-white'
            : 'text-slate-600 hover:text-brandNavy hover:bg-slate-100'
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-racingRed text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slateBorder z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
          <div className="p-3.5 px-4 bg-brandNavy text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xs uppercase tracking-wider">
                System Alerts Hub
              </span>
              {unreadCount > 0 && (
                <span className="bg-racingRed text-white text-[10px] font-bold px-2 py-0.2 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] text-slate-300 hover:text-white underline font-medium"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* Notification Items List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 p-1">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-60" />
                <p className="text-xs font-semibold text-slate-600">All notifications cleared</p>
                <p className="text-[11px] mt-0.5">Platform is operating within normal margin & payment bounds.</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl transition-colors relative group ${
                    item.read ? 'bg-white hover:bg-slate-50' : 'bg-slateCanvas/80 hover:bg-slate-100/90'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 mt-0.5">
                      {item.type === 'CRITICAL_MARGIN' && (
                        <div className="w-7 h-7 rounded-lg bg-racingRedLight text-racingRed flex items-center justify-center">
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                      )}
                      {item.type === 'PAYMENT_PENDING' && (
                        <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                          <FileCheck2 className="w-4 h-4" />
                        </div>
                      )}
                      {item.type === 'FRAUD_WARNING' && (
                        <div className="w-7 h-7 rounded-lg bg-red-100 text-racingRed flex items-center justify-center">
                          <ShieldAlert className="w-4 h-4" />
                        </div>
                      )}
                      {item.type === 'WAREHOUSE_DISPATCH' && (
                        <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                          <Truck className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 pr-6">
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="font-heading font-semibold text-xs text-brandNavy hover:text-racingRed line-clamp-1 transition-colors"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                      <span className="text-[10px] text-slate-400 font-medium mt-1 inline-block">
                        {item.timestamp}
                      </span>
                    </div>

                    {/* Dismiss Button */}
                    <button
                      type="button"
                      onClick={() => dismissNotification(item.id)}
                      title="Dismiss alert"
                      className="absolute top-3 right-3 text-slate-300 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
