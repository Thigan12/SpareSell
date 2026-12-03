'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { BellRing, CarFront, Plus, Trash2 } from 'lucide-react';
import { garageVehicleSchema } from '@sparesell/shared';
import { Button, Card, Input, SectionHeading } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';

export default function GaragePage() {
  const router = useRouter();
  const {
    garageVehicles,
    addGarageVehicle,
    removeGarageVehicle,
    setActiveVehicleFilter,
  } = useMarketplace();

  const [showAdd, setShowAdd] = React.useState(false);
  const [regNo, setRegNo] = React.useState('');
  const [make, setMake] = React.useState('');
  const [model, setModel] = React.useState('');
  const [year, setYear] = React.useState('');
  const [chassis, setChassis] = React.useState('');
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = garageVehicleSchema.safeParse({
      regNo,
      make,
      model,
      year,
      chassis,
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
    addGarageVehicle(parsed.data);
    setRegNo('');
    setMake('');
    setModel('');
    setYear('');
    setChassis('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SectionHeading
        as="h1"
        title="My Vehicle Garage & Maintenance"
        subtitle="Save your Sri Lankan vehicle registrations & chassis numbers for 1-click exact fitment filtering."
        action={
          <Button variant="primary" size="md" onClick={() => setShowAdd((p) => !p)}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add New Vehicle
          </Button>
        }
      />

      {showAdd ? (
        <Card className="bg-[#E6F0FF] border-blue-200">
          <h2 className="font-heading font-bold text-base text-[#08264B] mb-4">
            Register Vehicle to My Garage
          </h2>
          <form onSubmit={handleSaveVehicle} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <Input
                label="Registration No"
                placeholder="e.g., WP CAB-4821"
                value={regNo}
                onChange={(e) => setRegNo(e.target.value)}
                error={errors.regNo}
              />
              <Input
                label="Make"
                placeholder="e.g., Honda"
                value={make}
                onChange={(e) => setMake(e.target.value)}
                error={errors.make}
              />
              <Input
                label="Model"
                placeholder="e.g., Vezel"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                error={errors.model}
              />
              <Input
                label="Year"
                placeholder="e.g., 2018"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                error={errors.year}
              />
              <Input
                label="Chassis Code"
                placeholder="e.g., RU3-120498"
                value={chassis}
                onChange={(e) => setChassis(e.target.value)}
                error={errors.chassis}
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" size="sm">
                Save Vehicle
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {garageVehicles.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#08264B]">
            No vehicles saved in My Garage yet.
          </p>
          <p className="text-xs text-[#6B7280]">
            Add your vehicle registration and chassis number above to filter
            compatible spare parts in one click.
          </p>
        </Card>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {garageVehicles.map((vehicle) => (
          <Card key={vehicle.id} className="flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#08264B] text-white font-heading font-bold text-xs tracking-wider">
                  <CarFront className="w-3.5 h-3.5 text-[#EF1717]" aria-hidden="true" />
                  {vehicle.regNo}
                </span>
                <button
                  type="button"
                  onClick={() => removeGarageVehicle(vehicle.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#6B7280] hover:text-[#EF1717] transition"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>

              <h2 className="font-heading font-bold text-xl text-[#08264B]">
                {vehicle.make} {vehicle.model} ({vehicle.year})
              </h2>
              <p className="text-xs text-[#6B7280] mt-1">
                Chassis No:{' '}
                <span className="font-mono text-[#08264B] font-semibold">
                  {vehicle.chassis}
                </span>{' '}
                • Odometer: {vehicle.odometer}
              </p>

              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5">
                <BellRing className="w-4 h-4 text-[#EF1717] shrink-0" aria-hidden="true" />
                <p className="text-xs font-semibold text-[#08264B]">
                  {vehicle.dueAlert}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <Button
                variant="primary"
                size="md"
                fullWidth
                onClick={() => {
                  const combo = `${vehicle.make} ${vehicle.model}`;
                  setActiveVehicleFilter(combo);
                  router.push(`/shop?vehicle=${encodeURIComponent(combo)}`);
                }}
              >
                Shop Compatible Parts for This Vehicle
              </Button>
            </div>
          </Card>
        ))}
      </div>
      )}
    </div>
  );
}
