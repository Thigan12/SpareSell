'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Save, Store } from 'lucide-react';
import type { PrintFormat, ShopProfile, ShopRole } from '@sparesell/shared';
import {
  Button,
  Card,
  Input,
  SectionHeading,
  Select,
} from '@sparesell/ui';

interface SettingsClientProps {
  shop: ShopProfile;
  userRole: ShopRole;
}

export function SettingsClient({ shop, userRole }: SettingsClientProps) {
  const router = useRouter();
  const isOwner = userRole === 'SHOP_OWNER';

  const [phone, setPhone] = useState(shop.phone);
  const [address, setAddress] = useState(shop.address);
  const [city, setCity] = useState(shop.city);
  const [defaultPrintFormat, setDefaultPrintFormat] = useState<PrintFormat>(
    shop.defaultPrintFormat
  );
  const [onlineSafetyBufferQty, setOnlineSafetyBufferQty] = useState(
    String(shop.onlineSafetyBufferQty)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isOwner) return;

    setSaving(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/v1/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          address,
          city,
          defaultPrintFormat,
          onlineSafetyBufferQty: Number(onlineSafetyBufferQty),
        }),
      });
      const payload = (await response.json()) as {
        shop?: ShopProfile;
        error?: string;
      };
      if (!response.ok || !payload.shop) {
        setFeedback({
          type: 'error',
          message: payload.error ?? 'Failed to save settings',
        });
        return;
      }

      setFeedback({
        type: 'success',
        message: 'Settings saved successfully.',
      });
      router.refresh();
    } catch {
      setFeedback({
        type: 'error',
        message: 'Network error while saving settings',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        title="Shop Settings"
        subtitle={`Receipt header & terminal defaults for ${shop.name}`}
      />

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-[#EF1717]/30 bg-red-50 text-[#EF1717]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
            <Store className="h-5 w-5 text-[#08264B]" />
            <h2 className="font-heading text-sm font-bold text-[#08264B]">
              Branch Details
            </h2>
          </div>

          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#6B7280]">Registered Name</dt>
              <dd className="font-bold text-[#08264B]">{shop.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B7280]">Owner</dt>
              <dd className="font-medium text-[#08264B]">{shop.ownerName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B7280]">BR Number</dt>
              <dd className="font-mono text-[#08264B]">{shop.brNumber}</dd>
            </div>
            {shop.vatNumber && (
              <div className="flex justify-between">
                <dt className="text-[#6B7280]">VAT Number</dt>
                <dd className="font-mono text-[#08264B]">{shop.vatNumber}</dd>
              </div>
            )}
          </dl>
        </Card>

        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <h2 className="font-heading text-sm font-bold text-[#08264B]">
              Receipt &amp; POS Preferences
            </h2>
            {!isOwner && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F0FF] px-2.5 py-0.5 text-[10px] font-bold text-[#08264B]">
                <Lock className="h-3 w-3" />
                Owner Only
              </span>
            )}
          </div>

          <form onSubmit={handleSave} className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Receipt Phone"
                disabled={!isOwner}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Input
                label="City"
                disabled={!isOwner}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </div>

            <Input
              label="Invoice Print Address"
              disabled={!isOwner}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Default Invoice Format"
                disabled={!isOwner}
                value={defaultPrintFormat}
                onChange={(e) =>
                  setDefaultPrintFormat(e.target.value as PrintFormat)
                }
              >
                <option value="THERMAL_80MM">80mm Thermal Receipt</option>
                <option value="A4_FORMAL">A4 Tax Invoice</option>
              </Select>

              <Input
                label="Online Safety Stock Buffer"
                type="number"
                min={0}
                max={50}
                disabled={!isOwner}
                value={onlineSafetyBufferQty}
                onChange={(e) => setOnlineSafetyBufferQty(e.target.value)}
                helperText="Units reserved from online sync"
              />
            </div>

            {isOwner && (
              <div className="flex justify-end pt-3 border-t border-[#E5E7EB]">
                <Button
                  type="submit"
                  variant="accent"
                  disabled={saving}
                >
                  <Save className="h-4 w-4" />
                  <span>{saving ? 'Saving...' : 'Save Settings'}</span>
                </Button>
              </div>
            )}
          </form>
        </Card>
      </div>
    </div>
  );
}
