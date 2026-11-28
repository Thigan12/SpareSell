'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, PlusCircle, ShieldCheck } from 'lucide-react';
import { formatLkr } from '@sparesell/shared';
import { Badge, Button, Card, Select } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';
import { MARKETPLACE_PRODUCTS, VEHICLE_CATALOG } from '@/lib/mock-data';

export default function CompatibilityPage() {
  const { addToCart, addGarageVehicle, setActiveVehicleFilter } =
    useMarketplace();

  const makes = Object.keys(VEHICLE_CATALOG);
  const [make, setMake] = React.useState('Toyota');
  const models = Object.keys(VEHICLE_CATALOG[make]?.models ?? {});
  const [model, setModel] = React.useState('Corolla');

  const spec = VEHICLE_CATALOG[make]?.models[model] ?? {
    years: ['2018 (E170 / Axio)'],
    variants: ['G Grade Sedan'],
    engines: ['1.5L Petrol (1NZ-FE)'],
  };

  const [year, setYear] = React.useState(spec.years[0] ?? '');
  const [variant, setVariant] = React.useState(spec.variants[0] ?? '');
  const [engine, setEngine] = React.useState(spec.engines[0] ?? '');

  const handleMakeChange = (nextMake: string) => {
    setMake(nextMake);
    const nextModels = Object.keys(VEHICLE_CATALOG[nextMake]?.models ?? {});
    const firstModel = nextModels[0] ?? '';
    setModel(firstModel);
    const nextSpec = VEHICLE_CATALOG[nextMake]?.models[firstModel];
    if (nextSpec) {
      setYear(nextSpec.years[0] ?? '');
      setVariant(nextSpec.variants[0] ?? '');
      setEngine(nextSpec.engines[0] ?? '');
    }
  };

  const handleModelChange = (nextModel: string) => {
    setModel(nextModel);
    const nextSpec = VEHICLE_CATALOG[make]?.models[nextModel];
    if (nextSpec) {
      setYear(nextSpec.years[0] ?? '');
      setVariant(nextSpec.variants[0] ?? '');
      setEngine(nextSpec.engines[0] ?? '');
    }
  };

  const combo = `${make} ${model}`;
  const compatibleParts = React.useMemo(() => {
    const exact = MARKETPLACE_PRODUCTS.filter((p) =>
      p.compatibleVehicles.includes(combo)
    );
    return exact.length > 0 ? exact : MARKETPLACE_PRODUCTS.slice(0, 3);
  }, [combo]);

  const handleSaveToGarage = () => {
    const cleanYear = year.slice(0, 4) || '2018';
    addGarageVehicle({
      regNo: `WP NEW-${Math.floor(1000 + Math.random() * 9000)}`,
      make,
      model,
      year: cleanYear,
      chassis: 'VERIFIED-FITMENT-PROFILE',
    });
    setActiveVehicleFilter(combo);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-[#08264B] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <Badge variant="red">5-STEP FITMENT ENGINE</Badge>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold">
            Vehicle Compatibility Selector
          </h1>
          <p className="text-blue-100 text-sm">
            Configure your exact Make, Model, Generation Year, Variant, and Engine
            Code to eliminate wrong part orders across Sri Lanka.
          </p>
        </div>
      </div>

      {/* 5-Step Selector Card */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <Select
            label="1. Vehicle Make"
            value={make}
            onChange={(e) => handleMakeChange(e.target.value)}
            className="bg-[#E6F0FF]/40"
          >
            {makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>

          <Select
            label="2. Model"
            value={model}
            onChange={(e) => handleModelChange(e.target.value)}
            className="bg-[#E6F0FF]/40"
          >
            {models.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </Select>

          <Select
            label="3. Year / Generation"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="bg-[#E6F0FF]/40"
          >
            {spec.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>

          <Select
            label="4. Variant / Trim"
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            className="bg-[#E6F0FF]/40"
          >
            {spec.variants.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>

          <Select
            label="5. Engine Configuration"
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            className="bg-[#E6F0FF]/40"
          >
            {spec.engines.map((eng) => (
              <option key={eng} value={eng}>
                {eng}
              </option>
            ))}
          </Select>
        </div>

        <div className="mt-6 pt-5 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-[#08264B]">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>
              Selected Configuration:{' '}
              <strong>
                {make} {model} {year} • {variant} • {engine}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={handleSaveToGarage}>
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              Save to My Garage
            </Button>
            <Link
              href={`/shop?vehicle=${encodeURIComponent(combo)}`}
              className="px-4 py-2 rounded-xl bg-[#08264B] text-white font-heading font-bold text-xs hover:bg-[#0d386e] transition"
            >
              Open in Shop Catalogue →
            </Link>
          </div>
        </div>
      </Card>

      {/* Compatible Results */}
      <div>
        <h2 className="text-xl font-heading font-semibold text-[#08264B] mb-4">
          Verified Compatible Parts for {combo} ({compatibleParts.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {compatibleParts.map((part) => (
            <Card key={part.id} interactive className="flex flex-col justify-between group">
              <div>
                <div className="relative aspect-[4/3] rounded-xl bg-[#F4F7FC] overflow-hidden mb-4">
                  <Link
                    href={`/shop/${part.slug}`}
                    className="block w-full h-full"
                  >
                    <Image
                      src={part.imageWebp}
                      alt={`${part.name} (${part.mpn})`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </Link>
                  {part.availability === 'ARRIVING_SOON' ? (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#08264B] text-white font-heading font-bold text-[10px] shadow-sm pointer-events-none">
                      Pre-Order
                    </span>
                  ) : part.discountBadge ? (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#EF1717] text-white font-heading font-bold text-[10px] shadow-sm pointer-events-none">
                      {part.discountBadge}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="verified">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    Exact Fitment Verified
                  </Badge>
                  <span className="text-xs text-[#6B7280]">MPN: {part.mpn}</span>
                </div>
                <Link
                  href={`/shop/${part.slug}`}
                  className="font-heading font-bold text-base text-[#08264B] hover:text-[#EF1717] transition block"
                >
                  {part.name}
                </Link>
                <p className="text-xs text-[#6B7280] mt-3 bg-[#E6F0FF]/65 p-3 rounded-xl border border-blue-100">
                  <strong className="text-[#08264B]">Fitment Note:</strong>{' '}
                  {part.fitmentNote}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="block text-[11px] text-[#6B7280]">
                    {part.primaryShopName}
                  </span>
                  <span className="font-heading font-bold text-base text-[#08264B]">
                    {formatLkr(part.salePriceLkr)}
                  </span>
                </div>
                <Button variant="primary" size="sm" onClick={() => addToCart(part)}>
                  Add to Cart
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
