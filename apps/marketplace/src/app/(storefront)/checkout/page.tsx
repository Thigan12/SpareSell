'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Banknote,
  Building2,
  FileText,
  Lock,
  MapPin,
  Package,
  Truck,
  UploadCloud,
} from 'lucide-react';
import {
  COD_MAX_ORDER_LKR,
  checkPartFitment,
  checkoutFormSchema,
  formatLkr,
  getDistrictDeliveryQuote,
  readVehicleSelection,
  SUPPORTED_DISTRICTS,
  validateBankSlipFile,
  type CartItem,
  type CustomerOrder,
  type PaymentMethod,
  type SavedAddress,
} from '@sparesell/shared';
import {
  AlertBanner,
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

const bankAccount = {
  bankName: process.env.NEXT_PUBLIC_SPARESELL_BANK_NAME,
  branch: process.env.NEXT_PUBLIC_SPARESELL_BANK_BRANCH,
  accountName: process.env.NEXT_PUBLIC_SPARESELL_BANK_ACCOUNT_NAME,
  accountNumber: process.env.NEXT_PUBLIC_SPARESELL_BANK_ACCOUNT_NUMBER,
  swiftCode: process.env.NEXT_PUBLIC_SPARESELL_BANK_SWIFT,
};
const bankAvailable = Boolean(
  bankAccount.bankName && bankAccount.accountName && bankAccount.accountNumber
);

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartSubtotalLkr,
    recordOrder,
    showToast,
    activeVehicleFilter,
    replaceCart,
  } = useMarketplace();

  const [fullName, setFullName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [district, setDistrict] = React.useState<string>('Colombo');
  const [address, setAddress] = React.useState('');
  const [savedAddresses, setSavedAddresses] = React.useState<SavedAddress[]>([]);
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>('COD');
  const [bankReference, setBankReference] = React.useState('');
  const [slipFile, setSlipFile] = React.useState<File | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const inFlight = React.useRef(false);
  const attempt = React.useRef<{
    fingerprint: string;
    file: File | null;
    key: string;
  } | null>(null);
  const [slipFileName, setSlipFileName] = React.useState('');
  const [slipPreviewUrl, setSlipPreviewUrl] = React.useState<string | null>(null);
  const [slipIsPdf, setSlipIsPdf] = React.useState(false);
  const [fileError, setFileError] = React.useState<string>('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const [review, setReview] = React.useState<{
    from: CartItem[];
    to: CartItem[];
    notes: string[];
  }>();
  const [checkingCart, setCheckingCart] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch('/api/v1/account')
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          account?: {
            email: string;
            fullName: string;
            phone: string;
            savedAddresses: SavedAddress[];
          };
        };
        if (!active || !data.account) return;
        const acc = data.account;
        setEmail((prev) => prev || acc.email);
        setSavedAddresses(acc.savedAddresses);
        const preferred =
          acc.savedAddresses.find((a) => a.isDefault) ?? acc.savedAddresses[0];
        if (preferred) {
          setFullName((prev) => prev || preferred.recipientName);
          setPhone((prev) => prev || preferred.phone);
          setDistrict(preferred.district);
          setAddress((prev) => prev || preferred.address);
        } else {
          setFullName((prev) => prev || acc.fullName);
          setPhone((prev) => prev || acc.phone);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const parcelGroups = React.useMemo(() => {
    const map = new Map<string, CartItem[]>();
    for (const item of cart) {
      const list = map.get(item.shopName) ?? [];
      list.push(item);
      map.set(item.shopName, list);
    }
    return Array.from(map.entries()).map(([shopName, items], idx) => ({
      parcelNumber: idx + 1,
      shopName,
      items,
      subtotalLkr: items.reduce((s, item) => s + item.unitPriceLkr * item.qty, 0),
    }));
  }, [cart]);

  const deliveryQuote =
    getDistrictDeliveryQuote(district, Math.max(1, parcelGroups.length)) ??
    getDistrictDeliveryQuote('Colombo', Math.max(1, parcelGroups.length))!;
  const deliveryFeeLkr = cart.length > 0 ? deliveryQuote.totalDeliveryFeeLkr : 0;
  const orderTotalLkr = cartSubtotalLkr + deliveryFeeLkr;

  async function reviewCart() {
    const current = cart;
    setCheckingCart(true);
    try {
      const response = await fetch('/api/v1/cart/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerIds: current.map((item) => item.offerId) }),
      });
      const result = (await response.json()) as {
        offers?: Array<{
          id: string;
          productId: string;
          stockQty: number;
          unitPriceLkr: number;
        }>;
        error?: string;
      };
      if (!response.ok || !result.offers) {
        throw new Error(result.error ?? 'Could not check cart');
      }
      const notes: string[] = [];
      const updated = current.flatMap((item) => {
        const offer = result.offers!.find(
          (entry) => entry.id === item.offerId && entry.productId === item.productId
        );
        const name = item.productName ?? item.productId;
        if (!offer || offer.stockQty <= 0) {
          notes.push(`${name} is unavailable and will be removed.`);
          return [];
        }
        const qty = Math.min(item.qty, offer.stockQty, 100);
        if (qty !== item.qty) {
          notes.push(`${name}: quantity changes from ${item.qty} to ${qty}.`);
        }
        if (offer.unitPriceLkr !== item.unitPriceLkr) {
          notes.push(
            `${name}: unit price changes from ${formatLkr(
              item.unitPriceLkr
            )} to ${formatLkr(offer.unitPriceLkr)}.`
          );
        }
        return [{ ...item, qty, unitPriceLkr: offer.unitPriceLkr }];
      });
      setReview({ from: current, to: updated, notes });
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'Could not check cart',
      });
    } finally {
      setCheckingCart(false);
    }
  }

  const selectedVehicle = readVehicleSelection(activeVehicleFilter);
  const hasFitmentConflict = cart.some(
    (item) =>
      checkPartFitment(item.fitmentRules, selectedVehicle) === 'DOES_NOT_FIT'
  );

  const codEligible =
    deliveryQuote.codSupported && orderTotalLkr <= COD_MAX_ORDER_LKR;

  React.useEffect(() => {
    return () => {
      if (slipPreviewUrl) {
        URL.revokeObjectURL(slipPreviewUrl);
      }
    };
  }, [slipPreviewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateBankSlipFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });

    if (!validation.ok) {
      setFileError(validation.error);
      setSlipFile(null);
      setSlipFileName('');
      setSlipPreviewUrl(null);
      setSlipIsPdf(false);
      return;
    }

    setFileError('');
    setSlipFile(file);
    setSlipFileName(file.name);
    if (file.type === 'application/pdf') {
      setSlipIsPdf(true);
      setSlipPreviewUrl(null);
    } else {
      setSlipIsPdf(false);
      setSlipPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
    }
    showToast(`Bank slip "${file.name}" selected`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlight.current || hasFitmentConflict) return;

    if (paymentMethod === 'COD' && !codEligible) {
      showToast(
        `Cash on Delivery is limited to ${formatLkr(
          COD_MAX_ORDER_LKR
        )}. Please use Bank Slip Transfer.`
      );
      return;
    }

    const parsed = checkoutFormSchema.safeParse({
      fullName,
      phone,
      email,
      district,
      address,
      paymentMethod,
      bankReference: paymentMethod === 'BANK_SLIP' ? bankReference : undefined,
      slipFileName: paymentMethod === 'BANK_SLIP' ? slipFileName : undefined,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const { slipFileName: _fileName, ...details } = parsed.data;
    const payload = {
      expectedTotalLkr: orderTotalLkr,
      vehicle: selectedVehicle,
      items: cart.map(({ productId, offerId, qty, unitPriceLkr }) => ({
        productId,
        offerId,
        qty,
        expectedUnitPriceLkr: unitPriceLkr,
      })),
    };
    const fingerprint = JSON.stringify({ details, payload });
    const file = paymentMethod === 'BANK_SLIP' ? slipFile : null;
    if (
      attempt.current?.fingerprint !== fingerprint ||
      attempt.current?.file !== file
    ) {
      attempt.current = { fingerprint, file, key: crypto.randomUUID() };
    }
    const form = new FormData();
    Object.entries(details).forEach(([name, value]) => {
      if (value !== undefined) form.append(name, value);
    });
    if (file) form.append('slip', file);
    form.append('cart', JSON.stringify({ ...payload, key: attempt.current.key }));

    inFlight.current = true;
    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/checkout', {
        method: 'POST',
        body: form,
      });
      const result = (await response.json()) as {
        order?: CustomerOrder;
        error?: string;
      };
      if (!response.ok || !result.order) {
        throw new Error(result.error ?? 'Checkout failed');
      }
      recordOrder(result.order);
      router.push('/orders');
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : 'Checkout failed',
      });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-[#08264B]">
          Your Checkout Cart is Empty
        </h1>
        <p className="text-sm text-[#6B7280]">
          Add genuine spare parts from connected partner shops or SpareSell Central
          Warehouse before checking out.
        </p>
        <Link
          href="/shop"
          className={getButtonClasses({ variant: 'primary', size: 'md' })}
        >
          Shop Spare Parts
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        eyebrow="Secure Sri Lanka LKR Checkout"
        title="Bank Slip Upload & Cash on Delivery"
        subtitle="Review district delivery estimates, parcel splits, and payment rules before placing your order."
      />

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        {/* Left: Delivery + Parcel Preview + Payment */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              1. Islandwide Delivery Details
            </h2>

            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-heading font-semibold text-[#6B7280] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#EF1717]" /> Saved Addresses
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((saved) => (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() => {
                        setFullName(saved.recipientName);
                        setPhone(saved.phone);
                        setDistrict(saved.district);
                        setAddress(saved.address);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#08264B] bg-[#F4F7FC] text-xs font-heading font-semibold text-[#08264B] transition"
                    >
                      {saved.label} ({saved.district})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Recipient Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
              />
              <Input
                label="Sri Lanka Mobile (+94 / 07X)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Supported Delivery District"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                error={errors.district}
              >
                {SUPPORTED_DISTRICTS.map((d) => {
                  const q = getDistrictDeliveryQuote(d, Math.max(1, parcelGroups.length));
                  return (
                    <option key={d} value={d}>
                      {d} — {q ? `${formatLkr(q.totalDeliveryFeeLkr)} (${q.minBusinessDays}–${q.maxBusinessDays} days)` : ''}
                    </option>
                  );
                })}
              </Select>
              <Input
                label="Order Updates Email (Optional)"
                type="email"
                placeholder="you@example.lk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
              />
            </div>

            <Textarea
              label="Complete Street Address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              error={errors.address}
            />
          </Card>

          {/* Delivery Quote & Parcel Split Preview before Payment */}
          <Card className="space-y-4 bg-[#F9FBFF] border-blue-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
                <h2 className="font-heading font-bold text-lg text-[#08264B]">
                  2. Delivery Estimate &amp; Parcel Split
                </h2>
              </div>
              <Badge variant="navy">{deliveryQuote.zoneLabel}</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white border border-gray-200">
                <span className="text-[#6B7280] block">Supported District</span>
                <strong className="text-[#08264B]">{deliveryQuote.district}</strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-gray-200">
                <span className="text-[#6B7280] block">Estimated Arrival</span>
                <strong className="text-[#08264B]">{deliveryQuote.etaLabel}</strong>
              </div>
              <div className="p-3 rounded-xl bg-white border border-gray-200">
                <span className="text-[#6B7280] block">
                  Courier Fee ({parcelGroups.length} parcel
                  {parcelGroups.length === 1 ? '' : 's'})
                </span>
                <strong className="text-[#08264B]">
                  {formatLkr(deliveryFeeLkr, 2)}
                </strong>
              </div>
            </div>

            <div className="space-y-2">
              {parcelGroups.map((parcel) => (
                <div
                  key={parcel.shopName}
                  className="p-3 rounded-xl bg-white border border-gray-200 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-heading font-bold text-[#08264B] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#EF1717]" />
                      Parcel {parcel.parcelNumber} &middot; {parcel.shopName}
                    </p>
                    <p className="text-[#6B7280]">
                      {parcel.items
                        .map((i) => `${i.qty}x ${i.productName ?? i.productId}`)
                        .join(' • ')}
                    </p>
                  </div>
                  <span className="font-heading font-semibold text-[#08264B] shrink-0">
                    {formatLkr(parcel.subtotalLkr)}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-5">
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              3. Payment Method (Sri Lanka LKR)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                disabled={!bankAvailable}
                onClick={() => setPaymentMethod('BANK_SLIP')}
                className={`p-4 rounded-2xl border text-left transition ${
                  paymentMethod === 'BANK_SLIP'
                    ? 'border-[#08264B] bg-[#E6F0FF] ring-2 ring-[#08264B]/20'
                    : 'border-gray-200 hover:border-[#08264B] bg-white'
                } ${!bankAvailable ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Building2 className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
                  <Badge variant="navy">
                    {bankAvailable ? 'Recommended' : 'Setup Pending'}
                  </Badge>
                </div>
                <p className="font-heading font-bold text-sm text-[#08264B]">
                  Bank Transfer + Slip Upload
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  {bankAvailable
                    ? 'Transfer in LKR & upload slip. Stock reserves for 48 hours while Admin verifies.'
                    : 'Verified receiving bank account is not configured yet.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 rounded-2xl border text-left transition ${
                  paymentMethod === 'COD'
                    ? 'border-[#08264B] bg-[#E6F0FF] ring-2 ring-[#08264B]/20'
                    : 'border-gray-200 hover:border-[#08264B] bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Banknote className="w-5 h-5 text-[#EF1717]" aria-hidden="true" />
                  <Badge variant={codEligible ? 'lightBlue' : 'red'}>
                    Up to {formatLkr(COD_MAX_ORDER_LKR)}
                  </Badge>
                </div>
                <p className="font-heading font-bold text-sm text-[#08264B]">
                  Cash on Delivery (COD)
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  Pay LKR cash to SpareSell courier upon delivery. Unconfirmed COD
                  reservations expire after 48 hours.
                </p>
              </button>
            </div>

            {paymentMethod === 'BANK_SLIP' ? (
              <div className="space-y-4 pt-2 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[bankAccount].map((acc) => (
                    <div
                      key={acc.accountNumber}
                      className="p-3.5 rounded-xl bg-[#E6F0FF]/55 border border-blue-200 text-xs space-y-1"
                    >
                      <p className="font-heading font-bold text-[#08264B]">
                        {acc.bankName}
                      </p>
                      <p className="text-[#6B7280]">{acc.branch}</p>
                      <p className="font-mono font-bold text-sm text-[#08264B]">
                        {acc.accountNumber}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">{acc.accountName}</p>
                    </div>
                  ))}
                </div>

                <Input
                  label="Bank Reference / Transaction ID"
                  placeholder="e.g., COMB-8824109 or CEFT-55192"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  error={errors.bankReference}
                />

                <div className="space-y-2">
                  <label className="block font-heading font-semibold text-xs text-[#08264B]">
                    Upload Bank Transfer Slip (WebP, PNG, JPG, or PDF — max 5 MB)
                  </label>
                  <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-[#08264B]/30 hover:border-[#08264B] rounded-2xl bg-[#E6F0FF]/35 cursor-pointer transition text-center">
                    <UploadCloud
                      className="w-8 h-8 text-[#08264B] mb-2"
                      aria-hidden="true"
                    />
                    <span className="font-heading font-bold text-xs text-[#08264B]">
                      {slipFileName
                        ? `Attached: ${slipFileName}`
                        : 'Click to attach bank deposit slip or mobile banking screenshot'}
                    </span>
                    <span className="text-[11px] text-[#6B7280] mt-1">
                      Encrypted private storage — visible only to SpareSell Super Admin
                    </span>
                    <input
                      type="file"
                      accept=".webp,.png,.jpg,.jpeg,.pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  {fileError || errors.slipFileName ? (
                    <p className="text-xs font-medium text-[#EF1717]" role="alert">
                      {fileError || errors.slipFileName}
                    </p>
                  ) : null}

                  {slipPreviewUrl ? (
                    <div className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-4">
                      <Image
                        src={slipPreviewUrl}
                        alt="Uploaded bank slip preview"
                        width={96}
                        height={96}
                        unoptimized
                        className="w-24 h-24 object-cover rounded-lg border border-gray-200"
                      />
                      <div className="text-xs">
                        <p className="font-heading font-bold text-[#08264B]">
                          Receipt Preview Ready
                        </p>
                        <p className="text-[#6B7280] mt-0.5">{slipFileName}</p>
                      </div>
                    </div>
                  ) : null}

                  {slipIsPdf ? (
                    <div className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3 text-xs">
                      <FileText className="w-6 h-6 text-[#EF1717]" aria-hidden="true" />
                      <div>
                        <p className="font-heading font-bold text-[#08264B]">
                          PDF Bank Receipt Attached
                        </p>
                        <p className="text-[#6B7280]">{slipFileName}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-gray-200 space-y-3">
                {!codEligible ? (
                  <AlertBanner
                    variant="critical"
                    badgeLabel="COD LIMIT EXCEEDED"
                    message={
                      <>
                        Your order total ({formatLkr(orderTotalLkr)}) exceeds the{' '}
                        {formatLkr(COD_MAX_ORDER_LKR)} Cash on Delivery limit.
                        Switch to Bank Transfer + Slip Upload to complete checkout.
                      </>
                    }
                  />
                ) : (
                  <AlertBanner
                    variant="info"
                    badgeLabel="COD ELIGIBLE"
                    message={
                      <>
                        Pay <strong>{formatLkr(orderTotalLkr, 2)}</strong> in cash
                        when our courier delivers your parcel ({deliveryQuote.etaLabel}
                        ). You can self-cancel from My Orders before dispatch confirmation.
                      </>
                    }
                  />
                )}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <Card className="sticky top-28 space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              Order Summary ({cart.length} line{cart.length === 1 ? '' : 's'})
            </h2>

            <div className="divide-y divide-gray-200 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => {
                return (
                  <div
                    key={item.offerId}
                    className="py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-heading font-bold text-[#08264B]">
                        {item.qty}x {item.productName ?? item.productId}
                        {selectedVehicle && (
                          <span className="block font-normal">
                            {checkPartFitment(item.fitmentRules, selectedVehicle) ===
                            'FITS'
                              ? 'Confirmed for selected vehicle'
                              : checkPartFitment(
                                  item.fitmentRules,
                                  selectedVehicle
                                ) === 'DOES_NOT_FIT'
                              ? 'Does not fit selected vehicle'
                              : 'Fitment unconfirmed'}
                          </span>
                        )}
                      </p>
                      <p className="text-[#6B7280] mt-0.5">
                        Fulfilled by: {item.shopName}
                      </p>
                    </div>
                    <span className="font-heading font-bold text-[#08264B] shrink-0">
                      {formatLkr(item.unitPriceLkr * item.qty)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-gray-200 space-y-2 text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>Parts Subtotal</span>
                <span>{formatLkr(cartSubtotalLkr, 2)}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>
                  Courier Delivery ({deliveryQuote.district}, {parcelGroups.length}{' '}
                  parcel{parcelGroups.length === 1 ? '' : 's'})
                </span>
                <span>{formatLkr(deliveryFeeLkr, 2)}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>Estimated Delivery</span>
                <span className="text-right font-medium text-[#08264B]">
                  {deliveryQuote.etaLabel}
                </span>
              </div>
              <div className="flex justify-between font-heading font-extrabold text-lg text-[#08264B] pt-2 border-t border-gray-200">
                <span>Total Payable</span>
                <span>{formatLkr(orderTotalLkr, 2)}</span>
              </div>
            </div>

            <div className="space-y-2 rounded border p-3 text-sm">
              <button
                type="button"
                disabled={checkingCart || submitting}
                className="font-semibold underline"
                onClick={() => void reviewCart()}
              >
                {checkingCart ? 'Checking cart…' : 'Check latest stock and prices'}
              </button>
              {review?.from === cart &&
                (review.notes.length ? (
                  <>
                    <ul className="list-disc space-y-1 pl-5">
                      {review.notes.map((note, index) => (
                        <li key={index}>{note}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="rounded border px-2 py-1"
                      onClick={() => {
                        replaceCart(review.to);
                        setReview(undefined);
                        setErrors({});
                      }}
                    >
                      Apply these changes
                    </button>
                  </>
                ) : (
                  <p>Stock and prices match your cart.</p>
                ))}
            </div>
            {hasFitmentConflict && (
              <p role="alert" className="text-sm text-red-700">
                Remove the incompatible part from your cart or update the selected
                vehicle.
              </p>
            )}
            {errors.form && (
              <p role="alert" className="text-sm text-red-700">
                {errors.form}
              </p>
            )}
            <Button
              type="submit"
              variant={paymentMethod === 'COD' && !codEligible ? 'outline' : 'accent'}
              size="lg"
              fullWidth
              disabled={
                submitting ||
                hasFitmentConflict ||
                (review?.from === cart && review.notes.length > 0) ||
                (paymentMethod === 'COD' && !codEligible)
              }
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>
                {paymentMethod === 'BANK_SLIP'
                  ? 'Submit Order & Bank Slip'
                  : 'Confirm Cash on Delivery Order'}
              </span>
            </Button>

            {paymentMethod === 'COD' && !codEligible ? (
              <p className="text-xs text-[#EF1717] flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                Switch to Bank Transfer above to place orders over{' '}
                {formatLkr(COD_MAX_ORDER_LKR)}.
              </p>
            ) : null}
          </Card>
        </div>
      </form>
    </div>
  );
}
