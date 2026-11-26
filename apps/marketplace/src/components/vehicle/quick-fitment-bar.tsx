'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { Badge, Button, Select } from '@sparesell/ui';
import { VEHICLE_CATALOG } from '@/lib/mock-data';
import { useMarketplace } from '@/components/cart/marketplace-context';

export function QuickFitmentBar() {
  const router = useRouter();
  const { setActiveVehicleFilter, showToast } = useMarketplace();

  const makes = Object.keys(VEHICLE_CATALOG);
  const [make, setMake] = React.useState('Toyota');
  const models = Object.keys(VEHICLE_CATALOG[make]?.models ?? { Corolla: {} });
  const [model, setModel] = React.useState('Corolla');
  const years =
    VEHICLE_CATALOG[make]?.models[model]?.years ?? ['2018 (E170 / Axio)'];
  const [year, setYear] = React.useState(years[0] ?? '2018 (E170 / Axio)');
  const engines =
    VEHICLE_CATALOG[make]?.models[model]?.engines ?? ['1.5L Petrol (1NZ-FE)'];
  const [engine, setEngine] = React.useState(
    engines[0] ?? '1.5L Petrol (1NZ-FE)'
  );

  const handleMakeChange = (nextMake: string) => {
    setMake(nextMake);
    const nextModels = Object.keys(VEHICLE_CATALOG[nextMake]?.models ?? {});
    const firstModel = nextModels[0] ?? '';
    setModel(firstModel);
    const spec = VEHICLE_CATALOG[nextMake]?.models[firstModel];
    if (spec) {
      setYear(spec.years[0] ?? '');
      setEngine(spec.engines[0] ?? '');
    }
  };

  const handleModelChange = (nextModel: string) => {
    setModel(nextModel);
    const spec = VEHICLE_CATALOG[make]?.models[nextModel];
    if (spec) {
      setYear(spec.years[0] ?? '');
      setEngine(spec.engines[0] ?? '');
    }
  };

  const handleApply = () => {
    const combo = `${make} ${model}`;
    setActiveVehicleFilter(combo);
    showToast(`Filtered compatible parts for ${combo}`);
    router.push(`/shop?vehicle=${encodeURIComponent(combo)}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-2 pt-8">
      <div className="bg-[#E6F0FF] border border-blue-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-heading font-semibold text-[#08264B]">
              Find Parts That Fit Your Vehicle
            </h2>
            <p className="text-xs sm:text-sm text-[#6B7280]">
              Select your vehicle details to filter guaranteed compatible spare parts
              across Sri Lanka.
            </p>
          </div>
          <Badge variant="red" className="self-start">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            100% Fitment Guarantee
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Select
            aria-label="Vehicle Make"
            value={make}
            onChange={(e) => handleMakeChange(e.target.value)}
          >
            {makes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Vehicle Model"
            value={model}
            onChange={(e) => handleModelChange(e.target.value)}
          >
            {models.map((mod) => (
              <option key={mod} value={mod}>
                {mod}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Vehicle Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Vehicle Engine"
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
          >
            {engines.map((eng) => (
              <option key={eng} value={eng}>
                {eng}
              </option>
            ))}
          </Select>

          <Button variant="primary" size="md" onClick={handleApply} fullWidth>
            Find Compatible Parts
          </Button>
        </div>
      </div>
    </div>
  );
}
