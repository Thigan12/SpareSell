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
  UploadCloud,
} from 'lucide-react';
import {
  COD_MAX_ORDER_LKR,
  checkoutFormSchema,
  formatLkr,
  validateBankSlipFile,
  type PaymentMethod,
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
import {
  PRODUCTS_BY_ID,
  useMarketplace,
} from '@/components/cart/marketplace-context';
import {
  DELIVERY_FEE_LKR,
  SPARESELL_BANK_ACCOUNTS,
  SRI_LANKA_DISTRICTS,
} from '@/lib/mock-data';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotalLkr, cartTotalLkr, placeOrder, showToast } =
    useMarketplace();

  const [fullName, setFullName] = React.useState('Kasun Perera');
  const [phone, setPhone] = React.useState('077 450 9920');
  const [district, setDistrict] = React.useState<string>('Colombo');
  const [address, setAddress] = React.useState(
    '42/B Galle Road, Dehiwala, Colombo'
  );
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>('BANK_SLIP');
  const [bankReference, setBankReference] = React.useState('');
  const [slipFileName, setSlipFileName] = React.useState('');
  const [slipPreviewUrl, setSlipPreviewUrl] = React.useState<string | null>(null);
  const [slipIsPdf, setSlipIsPdf] = React.useState(false);
  const [fileError, setFileError] = React.useState<string>('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const codEligible = cartTotalLkr <= COD_MAX_ORDER_LKR;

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
      setSlipFileName('');
      setSlipPreviewUrl(null);
      setSlipIsPdf(false);
      return;
    }

    setFileError('');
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
    showToast(`Bank slip "${file.name}" attached securely`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (paymentMethod === 'COD' && !codEligible) {
      showToast(
        `Cash on Delivery is limited to ${formatLkr(COD_MAX_ORDER_LKR)}. Please use Bank Slip Transfer.`
      );
      return;
    }

    const parsed = checkoutFormSchema.safeParse({
      fullName,
      phone,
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
    const order = placeOrder({
      paymentMethod: parsed.data.paymentMethod,
      deliveryDistrict: parsed.data.district,
      bankReference: parsed.data.bankReference,
      slipFileName: parsed.data.slipFileName,
    });

    if (order) {
      router.push('/orders');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-4">
        <h1 className="font-heading font-bold text-2xl text-[#08264B]">
          Your Checkout Cart is Empty
        </h1>
        <p className="text-sm text-[#6B7280]">
          Add genuine spare parts from connected partner shops or SpareSell
          Central Warehouse before checking out.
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
        subtitle="Multi-merchant orders split automatically by fulfilling shop & SpareSell Warehouse with Super Admin verification."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Delivery + Payment */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              1. Islandwide Delivery Details
            </h2>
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

            <Select
              label="Delivery District"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              error={errors.district}
            >
              {SRI_LANKA_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>

            <Textarea
              label="Complete Street Address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              error={errors.address}
            />
          </Card>

          <Card className="space-y-5">
            <h2 className="font-heading font-bold text-lg text-[#08264B]">
              2. Payment Method (Sri Lanka LKR)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('BANK_SLIP')}
                className={`p-4 rounded-2xl border text-left transition ${
                  paymentMethod === 'BANK_SLIP'
                    ? 'border-[#08264B] bg-[#E6F0FF] ring-2 ring-[#08264B]/20'
                    : 'border-gray-200 hover:border-[#08264B] bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Building2 className="w-5 h-5 text-[#08264B]" aria-hidden="true" />
                  <Badge variant="navy">Recommended</Badge>
                </div>
                <p className="font-heading font-bold text-sm text-[#08264B]">
                  Bank Transfer + Slip Upload
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  Transfer in LKR &amp; upload slip. Stock reserves immediately while
                  Super Admin verifies.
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
                  Pay LKR cash to SpareSell courier upon delivery inspection.
                </p>
              </button>
            </div>

            {paymentMethod === 'BANK_SLIP' ? (
              <div className="space-y-4 pt-2 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SPARESELL_BANK_ACCOUNTS.map((acc) => (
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
                        Your order total ({formatLkr(cartTotalLkr)}) exceeds the{' '}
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
                        Pay <strong>{formatLkr(cartTotalLkr, 2)}</strong> in cash
                        when our courier delivers your sealed spare parts parcel.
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
                const product = PRODUCTS_BY_ID.get(item.productId);
                return (
                  <div
                    key={item.offerId}
                    className="py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-heading font-bold text-[#08264B]">
                        {item.qty}x {product ? product.name : item.productId}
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
                <span>Islandwide Courier Delivery</span>
                <span>{formatLkr(DELIVERY_FEE_LKR, 2)}</span>
              </div>
              <div className="flex justify-between font-heading font-extrabold text-lg text-[#08264B] pt-2 border-t border-gray-200">
                <span>Total Payable</span>
                <span>{formatLkr(cartTotalLkr, 2)}</span>
              </div>
            </div>

            <Button
              type="submit"
              variant={paymentMethod === 'COD' && !codEligible ? 'outline' : 'accent'}
              size="lg"
              fullWidth
              disabled={paymentMethod === 'COD' && !codEligible}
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
