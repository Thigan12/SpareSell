'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check } from 'lucide-react';
import {
  customerLoginSchema,
  customerRegisterSchema,
  merchantApplySchema,
} from '@sparesell/shared';
import { Badge, Button, Input, Select } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

type AuthTab = 'login' | 'register' | 'merchant';

export function AuthPortalClient({
  defaultTab = 'login',
}: {
  defaultTab?: AuthTab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useMarketplace();

  const tabParam = searchParams.get('tab');
  const resolvedInitial: AuthTab =
    tabParam === 'register' || tabParam === 'merchant' || tabParam === 'login'
      ? tabParam
      : defaultTab;

  const [activeTab, setActiveTab] = React.useState<AuthTab>(resolvedInitial);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const [submitting, setSubmitting] = React.useState(false);

  async function submit(action: AuthTab, data: object): Promise<boolean> {
    if (submitting) return false;
    setErrors({});
    setSubmitting(true);
    try {
      const response = await fetch(`/api/v1/forms/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? 'Request failed');
      }
      return true;
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Request failed' });
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  // Login form
  const [loginEmail, setLoginEmail] = React.useState('');
  const [loginPassword, setLoginPassword] = React.useState('');

  // Register form
  const [regName, setRegName] = React.useState('');
  const [regPhone, setRegPhone] = React.useState('');
  const [regEmail, setRegEmail] = React.useState('');
  const [regPassword, setRegPassword] = React.useState('');

  // Merchant partner form
  const [shopName, setShopName] = React.useState('');
  const [city, setCity] = React.useState('Colombo (Panchikawatta)');
  const [ownerEmail, setOwnerEmail] = React.useState('');
  const [brNumber, setBrNumber] = React.useState('');

  React.useEffect(() => {
    if (
      tabParam === 'login' ||
      tabParam === 'register' ||
      tabParam === 'merchant'
    ) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const mapIssues = (issues: { path: (string | number)[]; message: string }[]) => {
    const next: Record<string, string> = {};
    for (const issue of issues) {
      next[String(issue.path[0] ?? 'form')] = issue.message;
    }
    return next;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = customerLoginSchema.safeParse({
      email: loginEmail,
      password: loginPassword,
    });
    if (!res.success) {
      setErrors(mapIssues(res.error.issues));
      return;
    }
    if (!await submit('login', res.data)) return;
    showToast('Signed in to SpareSell Marketplace!');
    router.push('/');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = customerRegisterSchema.safeParse({
      fullName: regName,
      phone: regPhone,
      email: regEmail,
      password: regPassword,
    });
    if (!res.success) {
      setErrors(mapIssues(res.error.issues));
      return;
    }
    if (!await submit('register', res.data)) return;
    showToast('Account created! Check your inbox for an email verification link, then sign in.');
    router.push('/login');
  };

  const handleMerchantApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = merchantApplySchema.safeParse({
      shopName,
      city,
      ownerEmail,
      brNumber,
    });
    if (!res.success) {
      setErrors(mapIssues(res.error.issues));
      return;
    }
    if (!await submit('merchant', res.data)) return;
    showToast(
      `Merchant onboarding application for "${res.data.shopName}" sent to SpareSell Super Admin!`
    );
    router.push('/shops');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-white border border-gray-200 rounded-3xl shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Navy Brand Panel */}
        <div className="md:col-span-5 bg-[#08264B] text-white p-8 flex flex-col justify-between">
          <div>
            <Badge variant="red" className="mb-4">
              SPARESELL ACCOUNT
            </Badge>
            <h1 className="text-2xl font-heading font-extrabold leading-snug mb-3">
              One Ecosystem for Drivers &amp; Spare Parts Shops.
            </h1>
            <p className="text-blue-100 text-xs leading-relaxed">
              Customers manage saved vehicles, track split orders, and upload
              Bank Slips. Partner shops run inventory, arriving dates &amp; counter
              POS billing in SpareSell Business.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 space-y-2.5 text-xs text-blue-100">
            <p className="font-heading font-bold text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
              Multi-Shop Tenant-Isolated POS
            </p>
            <p className="font-heading font-bold text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
              Real-Time Stock &amp; Arriving Date Sync
            </p>
            <p className="font-heading font-bold text-white flex items-center gap-2">
              <Check className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
              Super Admin Curated LKR Pricing
            </p>
          </div>
        </div>

        {/* Right Auth Tabs */}
        <div className="md:col-span-7 p-8">
          <div className="flex border-b border-gray-200 mb-6 gap-5 overflow-x-auto">
            {(
              [
                { id: 'login', label: 'Customer Login' },
                { id: 'register', label: 'Customer Register' },
                { id: 'merchant', label: 'Partner Shop Application' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setErrors({});
                  setActiveTab(tab.id);
                }}
                className={`pb-2.5 text-sm font-heading font-bold whitespace-nowrap border-b-2 transition ${
                  activeTab === tab.id
                    ? 'border-[#EF1717] text-[#08264B]'
                    : 'border-transparent text-[#6B7280] hover:text-[#08264B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
              <Input
                label="Email Address"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                error={errors.email}
              />
              <Input
                label="Password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                error={errors.password}
              />
              <div className="flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-xs font-heading font-semibold text-[#08264B] hover:text-[#EF1717] underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Button type="submit" disabled={submitting} variant="primary" size="md" fullWidth>
                Sign In to SpareSell
              </Button>
            </form>
          ) : null}

          {activeTab === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-4">
              {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  placeholder="e.g., Nimal Silva"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  error={errors.fullName}
                />
                <Input
                  label="Mobile Number (+94)"
                  placeholder="077 123 4567"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  error={errors.phone}
                />
              </div>
              <Input
                label="Email Address"
                type="email"
                placeholder="nimal@example.lk"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                error={errors.email}
              />
              <Input
                label="Create Password"
                type="password"
                placeholder="Min. 8 characters"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                error={errors.password}
              />
              <Button type="submit" disabled={submitting} variant="accent" size="md" fullWidth>
                Create Customer Account
              </Button>
            </form>
          ) : null}

          {activeTab === 'merchant' ? (
            <form onSubmit={handleMerchantApply} className="space-y-4">
              {errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}
              <div className="p-3.5 rounded-xl bg-[#E6F0FF] text-xs text-[#08264B]">
                Join <strong>SpareSell Business</strong> to manage your shop&apos;s
                stock, arriving dates, and counter POS billing. SpareSell Admin
                handles e-commerce listings, pricing, and delivery.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Business / Shop Name"
                  placeholder="e.g., Lanka Auto Spares (Pvt) Ltd"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  error={errors.shopName}
                />
                <Select
                  label="City / Branch Location"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  error={errors.city}
                >
                  <option value="Colombo (Panchikawatta)">
                    Colombo (Panchikawatta)
                  </option>
                  <option value="Jaffna">Jaffna</option>
                  <option value="Kilinochchi">Kilinochchi</option>
                  <option value="Kandy">Kandy</option>
                  <option value="Galle">Galle</option>
                  <option value="Kurunegala">Kurunegala</option>
                </Select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Owner Email"
                  type="email"
                  placeholder="owner@shop.lk"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  error={errors.ownerEmail}
                />
                <Input
                  label="BR Registration No"
                  placeholder="e.g., BR-PV-98210"
                  value={brNumber}
                  onChange={(e) => setBrNumber(e.target.value)}
                  error={errors.brNumber}
                />
              </div>
              <Button type="submit" disabled={submitting} variant="primary" size="md" fullWidth>
                Apply as Partner Shop
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </div>
  );
}
