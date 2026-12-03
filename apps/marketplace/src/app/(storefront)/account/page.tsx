'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  KeyRound,
  MailWarning,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  SUPPORTED_DISTRICTS,
  savedAddressSchema,
  type SavedAddress,
} from '@sparesell/shared';
import {
  Badge,
  Button,
  Card,
  Input,
  SectionHeading,
  Select,
  Textarea,
  getButtonClasses,
} from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

interface AccountData {
  email: string;
  fullName: string;
  phone: string;
  emailVerifiedAt: string | null;
  savedAddresses: SavedAddress[];
}

export default function AccountPage() {
  const { showToast } = useMarketplace();
  const [loading, setLoading] = React.useState(true);
  const [account, setAccount] = React.useState<AccountData | null>(null);
  const [unauthenticated, setUnauthenticated] = React.useState(false);

  // Profile fields
  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [resendingEmail, setResendingEmail] = React.useState(false);

  // Change password fields
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [savingPassword, setSavingPassword] = React.useState(false);

  // New saved address fields
  const [addrLabel, setAddrLabel] = React.useState('Home');
  const [addrRecipient, setAddrRecipient] = React.useState('');
  const [addrPhone, setAddrPhone] = React.useState('');
  const [addrDistrict, setAddrDistrict] = React.useState('Colombo');
  const [addrStreet, setAddrStreet] = React.useState('');
  const [addrPostal, setAddrPostal] = React.useState('');
  const [addrDefault, setAddrDefault] = React.useState(true);
  const [savingAddress, setSavingAddress] = React.useState(false);

  const [errorMsg, setErrorMsg] = React.useState('');

  React.useEffect(() => {
    let active = true;
    fetch('/api/v1/account')
      .then(async (res) => {
        if (res.status === 401) {
          if (active) setUnauthenticated(true);
          return;
        }
        const data = (await res.json()) as { account?: AccountData };
        if (active && res.ok && data.account) {
          setAccount(data.account);
          setFullName(data.account.fullName);
          setPhone(data.account.phone);
          setAddrRecipient(data.account.fullName);
          setAddrPhone(data.account.phone);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleResendVerification() {
    setResendingEmail(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/auth/resend-verification', { method: 'POST' });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? 'Could not send verification email');
      showToast('Verification email queued. Check your inbox.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send verification');
    } finally {
      setResendingEmail(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = (await res.json().catch(() => null)) as {
        account?: AccountData;
        error?: string;
      } | null;
      if (!res.ok || !data?.account) throw new Error(data?.error ?? 'Update failed');
      setAccount(data.account);
      showToast('Contact settings saved');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg('New passwords do not match');
      return;
    }
    setSavingPassword(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? 'Could not change password');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated and other sessions signed out');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Password change failed');
    } finally {
      setSavingPassword(false);
    }
  }

  async function persistAddresses(nextAddresses: SavedAddress[]) {
    setSavingAddress(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ savedAddresses: nextAddresses }),
      });
      const data = (await res.json().catch(() => null)) as {
        account?: AccountData;
        error?: string;
      } | null;
      if (!res.ok || !data?.account) throw new Error(data?.error ?? 'Could not save address');
      setAccount(data.account);
      showToast('Saved delivery addresses updated');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Address update failed');
    } finally {
      setSavingAddress(false);
    }
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!account) return;
    const candidate: SavedAddress = {
      id: crypto.randomUUID(),
      label: addrLabel,
      recipientName: addrRecipient,
      phone: addrPhone,
      district: addrDistrict,
      address: addrStreet,
      postalCode: addrPostal || undefined,
      isDefault: addrDefault || account.savedAddresses.length === 0,
    };
    const parsed = savedAddressSchema.safeParse(candidate);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid delivery address');
      return;
    }
    const base = parsed.data.isDefault
      ? account.savedAddresses.map((a) => ({ ...a, isDefault: false }))
      : account.savedAddresses;
    await persistAddresses([...base, parsed.data]);
    setAddrStreet('');
    setAddrPostal('');
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-sm text-[#6B7280]">
        Loading account settings...
      </div>
    );
  }

  if (unauthenticated || !account) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-[#08264B]">
          Sign In to Manage Your Account
        </h1>
        <p className="text-sm text-[#6B7280]">
          Sign in to update your phone number, change your password, verify your email,
          and save Sri Lankan delivery addresses for faster checkout.
        </p>
        <Link
          href="/login"
          className={getButtonClasses({ variant: 'primary', size: 'md' })}
        >
          Sign In or Register
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="Account Settings & Saved Addresses"
        subtitle="Manage your contact details, email verification, password security, and delivery addresses."
      />

      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Email verification status */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {account.emailVerifiedAt ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <MailWarning className="w-5 h-5 text-[#EF1717] shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-sm text-[#08264B]">
                {account.email}
              </span>
              <Badge variant={account.emailVerifiedAt ? 'verified' : 'red'}>
                {account.emailVerifiedAt ? 'Verified Email' : 'Email Unverified'}
              </Badge>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {account.emailVerifiedAt
                ? 'Order confirmations, bank slip decisions, and support replies are sent to this address.'
                : 'Verify your email so you receive order updates and password reset links cleanly.'}
            </p>
          </div>
        </div>
        {!account.emailVerifiedAt && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={resendingEmail}
            onClick={() => void handleResendVerification()}
          >
            {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
          </Button>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact Settings */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#08264B]" />
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              Contact Settings
            </h2>
          </div>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              label="Sri Lankan Mobile (+94 / 07X)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="077 123 4567"
              required
            />
            <Button type="submit" disabled={savingProfile} variant="primary" size="md">
              {savingProfile ? 'Saving...' : 'Save Contact Details'}
            </Button>
          </form>
        </Card>

        {/* Change Password */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#EF1717]" />
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              Change Password
            </h2>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password (min 8 chars)"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" disabled={savingPassword} variant="outline" size="md">
              {savingPassword ? 'Updating...' : 'Change Password'}
            </Button>
          </form>
        </Card>
      </div>

      {/* Saved Addresses */}
      <Card className="space-y-6">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#08264B]" />
          <h2 className="font-heading font-bold text-lg text-[#08264B]">
            Saved Delivery Addresses ({account.savedAddresses.length})
          </h2>
        </div>

        {account.savedAddresses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {account.savedAddresses.map((addr) => (
              <div
                key={addr.id}
                className="p-4 rounded-xl border border-gray-200 bg-[#F9FAFB] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-sm text-[#08264B]">
                      {addr.label}
                    </span>
                    {addr.isDefault && <Badge variant="verified">Default</Badge>}
                  </div>
                  <p className="text-xs font-semibold text-[#08264B]">
                    {addr.recipientName} &bull; {addr.phone}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    {addr.address}, {addr.district}
                    {addr.postalCode ? ` (${addr.postalCode})` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2 border-t border-gray-200 text-xs">
                  {!addr.isDefault && (
                    <button
                      type="button"
                      disabled={savingAddress}
                      onClick={() =>
                        void persistAddresses(
                          account.savedAddresses.map((item) => ({
                            ...item,
                            isDefault: item.id === addr.id,
                          }))
                        )
                      }
                      className="font-semibold text-[#08264B] hover:underline"
                    >
                      Set as default
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingAddress}
                    onClick={() =>
                      void persistAddresses(
                        account.savedAddresses.filter((item) => item.id !== addr.id)
                      )
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[#EF1717] hover:underline ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#6B7280]">
            No delivery addresses saved yet. Add your home, office, or garage below.
          </p>
        )}

        <form onSubmit={handleAddAddress} className="pt-4 border-t border-gray-200 space-y-4">
          <h3 className="font-heading font-bold text-sm text-[#08264B] flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#EF1717]" /> Add Delivery Address
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Label"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Home / Garage"
              required
            />
            <Input
              label="Recipient Name"
              value={addrRecipient}
              onChange={(e) => setAddrRecipient(e.target.value)}
              required
            />
            <Input
              label="Contact Phone"
              value={addrPhone}
              onChange={(e) => setAddrPhone(e.target.value)}
              placeholder="077 123 4567"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Supported Delivery District"
              value={addrDistrict}
              onChange={(e) => setAddrDistrict(e.target.value)}
            >
              {SUPPORTED_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Input
              label="Postal Code (optional)"
              value={addrPostal}
              onChange={(e) => setAddrPostal(e.target.value)}
              placeholder="e.g., 10100"
            />
          </div>
          <Textarea
            label="Street Address & Landmark"
            rows={2}
            value={addrStreet}
            onChange={(e) => setAddrStreet(e.target.value)}
            placeholder="No. 42, High Level Road, Nugegoda"
            required
          />
          <label className="flex items-center gap-2 text-xs text-[#08264B]">
            <input
              type="checkbox"
              checked={addrDefault}
              onChange={(e) => setAddrDefault(e.target.checked)}
              className="accent-[#08264B]"
            />
            Make this my default checkout address
          </label>
          <Button type="submit" disabled={savingAddress} variant="primary" size="md">
            {savingAddress ? 'Saving Address...' : 'Save Delivery Address'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
