'use client';

import { useState, type FormEvent } from 'react';
import { checkPartFitment, encodeVehicleSelection, formatLkr, readVehicleSelection, type MarketplaceProduct } from '@sparesell/shared';
import { Button, Card, Input } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';
import { ProductCard } from '@/components/product/product-card';

export function CompatibilityClient({ products }: { products: MarketplaceProduct[] }) {
  const { activeVehicleFilter, setActiveVehicleFilter } = useMarketplace();
  const [checked, setChecked] = useState(false);
  const [comparison, setComparison] = useState<string[]>([]);
  const vehicle = readVehicleSelection(activeVehicleFilter);
  const matches = vehicle ? products.filter((part) => checkPartFitment(part.fitmentRules, vehicle) === 'FITS') : [];
  const comparedParts = matches.filter((part) => comparison.includes(part.id));
  const applications = products.flatMap((part) => part.fitmentRules ?? []);

  function checkVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setActiveVehicleFilter(encodeVehicleSelection({
      make: String(fields.get('make')).trim(), model: String(fields.get('model')).trim(),
      year: Number(fields.get('year')), engineCode: String(fields.get('engine')).trim(),
      chassisCode: String(fields.get('chassis')).trim() || undefined,
    }));
    setChecked(true);
    setComparison([]);
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-heading font-bold text-[#08264B]">Check vehicle fitment</h1>
      <Card>
        <form onSubmit={checkVehicle} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Input label="Make" name="make" defaultValue={vehicle?.make} list="fitment-makes" required maxLength={100} />
          <datalist id="fitment-makes">{[...new Set(applications.map((rule) => rule.make))].map((make) => <option key={make} value={make} />)}</datalist>
          <Input label="Model" name="model" defaultValue={vehicle?.model} list="fitment-models" required maxLength={100} />
          <datalist id="fitment-models">{[...new Set(applications.map((rule) => rule.model))].map((model) => <option key={model} value={model} />)}</datalist>
          <Input label="Year" name="year" defaultValue={vehicle?.year} type="number" min={1900} max={2100} required />
          <Input label="Engine code" name="engine" defaultValue={vehicle?.engineCode} list="fitment-engines" required maxLength={100} />
          <datalist id="fitment-engines">{[...new Set(applications.map((rule) => rule.engineCode))].map((code) => <option key={code} value={code} />)}</datalist>
          <Input label="Chassis model code (optional)" name="chassis" defaultValue={vehicle?.chassisCode} maxLength={24} />
          <div className="self-end"><Button type="submit" variant="primary">Check fitment</Button></div>
          <p className="text-xs text-slate-600 sm:col-span-2">Use the chassis model code, such as NHP10. Keep your full chassis number private.</p>
        </form>
      </Card>
      {(checked || vehicle) && (
        <section aria-live="polite" className="space-y-3">
          <h2 className="text-xl font-semibold">Confirmed matches ({matches.length})</h2>
          {matches.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((part) => (
                <div key={part.id} className="space-y-2">
                  <ProductCard product={part} />
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={comparison.includes(part.id)}
                      disabled={comparison.length >= 3 && !comparison.includes(part.id)}
                      onChange={(event) => setComparison((ids) => event.target.checked
                        ? [...ids, part.id] : ids.filter((id) => id !== part.id))} />
                    Compare {part.name}
                  </label>
                </div>
              ))}
            </div>
          ) : <p>No confirmed matches. Check your engine and chassis codes or <a className="underline" href="/support">ask the shop</a>.</p>}
          {comparedParts.length >= 2 && (
            <div className="overflow-x-auto rounded border">
              <table className="w-full border-collapse text-left text-sm">
                <caption className="p-2 text-left font-semibold">Compare confirmed matches</caption>
                <thead><tr><th className="p-2" scope="col">Detail</th>
                  {comparedParts.map((part) => <th key={part.id} className="p-2" scope="col">{part.name}</th>)}
                </tr></thead>
                <tbody>
                  {([
                    ['Brand and part number', (part) => `${part.brand} · ${part.mpn}`],
                    ['Condition', (part) => part.condition.replaceAll('_', ' ').toLowerCase()],
                    ['Price per listing unit', (part) => formatLkr(part.salePriceLkr)],
                    ['Units included', (part) => part.partDetails?.packQuantity ?? 'Unspecified'],
                    ['Warranty', (part) => part.partDetails?.warranty || 'Unspecified'],
                    ...[...new Set(comparedParts.flatMap((part) => part.specifications.map(({ label }) => label)))]
                      .map((label): [string, (part: MarketplaceProduct) => string] =>
                        [label, (part) => part.specifications.find((spec) => spec.label === label)?.value ?? 'Unspecified']),
                  ] satisfies [string, (part: MarketplaceProduct) => string | number][]).map(([label, value]) => (
                    <tr key={label} className="border-t"><th className="p-2" scope="row">{label}</th>
                      {comparedParts.map((part) => <td className="p-2" key={part.id}>{value(part)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
