'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { checkPartFitment, normalizePartNumber, readVehicleSelection, vehicleSelectionLabel, formatLkr, type MarketplaceProduct } from '@sparesell/shared';
import { Button, Card, Select } from '@sparesell/ui';
import { useMarketplace } from '@/components/cart/marketplace-context';
import { ProductCard } from '@/components/product/product-card';
import { CATEGORY_DIRECTORY } from '@/lib/mock-data';

const CITIES = ['Colombo', 'Jaffna', 'Kilinochchi', 'Kandy', 'Galle'] as const;

export function ShopCatalogClient({ products }: { products: MarketplaceProduct[] }) {
  const brands = Array.from(new Set(products.map((product) => product.brand)));
  const searchParams = useSearchParams();
  const { activeVehicleFilter, setActiveVehicleFilter } = useMarketplace();

  const initialCategory = searchParams.get('category') ?? 'ALL';
  const initialQuery = searchParams.get('q') ?? '';
  const initialVehicle = searchParams.get('vehicle') ?? '';
  const initialShop = searchParams.get('shop') ?? '';

  const [category, setCategory] = React.useState(initialCategory);
  const [brand, setBrand] = React.useState('ALL');
  const [condition, setCondition] = React.useState('ALL');
  const [availability, setAvailability] = React.useState('ALL');
  const [city, setCity] = React.useState('ALL');
  const [maxPrice, setMaxPrice] = React.useState(60000);
  const [verifiedOnly, setVerifiedOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState('featured');
  const [query, setQuery] = React.useState(initialQuery);
  const [shopFilter, setShopFilter] = React.useState(initialShop);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const activeFilterCount =
    (category !== 'ALL' ? 1 : 0) +
    (brand !== 'ALL' ? 1 : 0) +
    (condition !== 'ALL' ? 1 : 0) +
    (availability !== 'ALL' ? 1 : 0) +
    (city !== 'ALL' ? 1 : 0) +
    (maxPrice < 60000 ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  React.useEffect(() => {
    setCategory(searchParams.get('category') ?? 'ALL');
    setQuery(searchParams.get('q') ?? '');
    setShopFilter(searchParams.get('shop') ?? '');
    const v = searchParams.get('vehicle');
    if (v !== null) {
      setActiveVehicleFilter(v);
    }
  }, [searchParams, setActiveVehicleFilter]);

  const resetAll = () => {
    setCategory('ALL');
    setBrand('ALL');
    setCondition('ALL');
    setAvailability('ALL');
    setCity('ALL');
    setMaxPrice(60000);
    setVerifiedOnly(false);
    setSortBy('featured');
    setQuery('');
    setShopFilter('');
    setActiveVehicleFilter('');
  };

  const filteredProducts = React.useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const normalizedQuery = normalizePartNumber(query);
    const selection = readVehicleSelection(activeVehicleFilter);
    const exactPartNumber = (p: MarketplaceProduct) => normalizedQuery && [p.mpn, p.sku, ...p.otherOffers.flatMap((offer) => offer.shopSku ?? [])].some((id) => normalizePartNumber(id) === normalizedQuery);
    const list = products.filter((p) => {
      if (category !== 'ALL' && p.category !== category) return false;
      if (brand !== 'ALL' && p.brand !== brand) return false;
      if (condition === 'NEW' && p.condition === 'RECONDITIONED') return false;
      if (
        condition !== 'ALL' &&
        condition !== 'NEW' &&
        p.condition !== condition
      ) {
        return false;
      }
      if (availability !== 'ALL' && p.availability !== availability) return false;
      if (city !== 'ALL' && p.primaryCity !== city) return false;
      if (p.salePriceLkr > maxPrice) return false;
      const fitment = checkPartFitment(p.fitmentRules, selection);
      if (verifiedOnly && fitment !== 'FITS') return false;
      if (selection && fitment === 'DOES_NOT_FIT') return false;
      if (
        shopFilter &&
        p.primaryShopName.toLowerCase() !== shopFilter.toLowerCase() &&
        !p.otherOffers.some(
          (o) => o.shopName.toLowerCase() === shopFilter.toLowerCase()
        )
      ) {
        return false;
      }
      if (qLower) {
        const haystack =
          `${p.name} ${p.mpn} ${p.sku} ${p.brand} ${p.category} ${p.primaryShopName} ${p.compatibleVehicles.join(' ')}`.toLowerCase();
        const numbers = [p.mpn, p.sku, ...(p.partDetails?.oeReferences ?? []), ...p.otherOffers.flatMap((offer) => offer.shopSku ?? [])];
        if (!haystack.includes(qLower) && !numbers.some((id) => normalizedQuery && normalizePartNumber(id).includes(normalizedQuery))) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.salePriceLkr - b.salePriceLkr);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.salePriceLkr - a.salePriceLkr);
    }
    return [...list].sort((a, b) => Number(Boolean(exactPartNumber(b))) - Number(Boolean(exactPartNumber(a))));
  }, [products,
    category,
    brand,
    condition,
    availability,
    city,
    maxPrice,
    verifiedOnly,
    shopFilter,
    activeVehicleFilter,
    query,
    sortBy,
  ]);

  const effectiveVehicle = vehicleSelectionLabel(activeVehicleFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-[#08264B]">
            All Spare Parts Catalogue
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Curated marketplace listings backed by live partner shop POS &amp;
            SpareSell Central Warehouse inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {effectiveVehicle ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F0FF] border border-blue-200 text-xs font-semibold text-[#08264B]">
              <span>
                Vehicle: <strong>{effectiveVehicle}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveVehicleFilter('')}
                className="text-[#EF1717] hover:underline inline-flex items-center gap-0.5"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          ) : null}

          {shopFilter ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E6F0FF] border border-blue-200 text-xs font-semibold text-[#08264B]">
              <span>
                Shop: <strong>{shopFilter}</strong>
              </span>
              <button
                type="button"
                onClick={() => setShopFilter('')}
                className="text-[#EF1717] hover:underline"
              >
                Clear
              </button>
            </div>
          ) : null}

          <div className="w-52">
            <Select
              aria-label="Sort spare parts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High (LKR)</option>
              <option value="price-desc">Price: High to Low (LKR)</option>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-6">
        {/* Mobile Collapsible Filter Toggle */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className="w-full px-4 py-3 rounded-2xl bg-[#F4F7FC] border border-gray-200 flex items-center justify-between text-xs font-heading font-bold text-[#08264B]"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${
                mobileFiltersOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Sidebar Filters */}
        <aside
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden'
          } lg:block lg:col-span-3 space-y-6`}
        >
          <Card className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-base text-[#08264B] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#EF1717]" aria-hidden="true" />
                Filter Parts
              </h2>
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-heading font-bold text-[#EF1717] hover:underline"
              >
                Reset All
              </button>
            </div>

            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="ALL">All Categories</option>
              {CATEGORY_DIRECTORY.map((c) => (
                <option key={c.slug} value={c.name}>
                  {c.name}
                </option>
              ))}
            </Select>

            <Select
              label="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            >
              <option value="ALL">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </Select>

            <Select
              label="Part Type / Condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="ALL">All Conditions</option>
              <option value="NEW_OEM">Brand New — Genuine OEM</option>
              <option value="NEW_AFTERMARKET">Brand New — Aftermarket</option>
              <option value="RECONDITIONED">Japan Reconditioned</option>
            </Select>

            <Select
              label="Stock Availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
            >
              <option value="ALL">All Stock Statuses</option>
              <option value="IN_STOCK">In Stock (Ready Dispatch)</option>
              <option value="LOW_STOCK">Low Stock (Hurry)</option>
              <option value="ARRIVING_SOON">Out of Stock</option>
            </Select>

            <Select
              label="Merchant Hub City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              <option value="ALL">All Sri Lanka</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <div>
              <div className="flex justify-between text-xs font-heading font-bold mb-1.5">
                <span className="text-[#6B7280]">Max Website Price</span>
                <span className="text-[#08264B]">{formatLkr(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={2000}
                max={60000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                aria-label="Maximum LKR Price"
                className="w-full accent-[#EF1717]"
              />
            </div>

            <div className="pt-2 border-t border-gray-100">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-heading font-semibold text-[#08264B]">
                  Confirmed for selected vehicle
                </span>
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="w-4 h-4 accent-[#EF1717] rounded"
                />
              </label>
            </div>
          </Card>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
            <span>
              Showing <strong>{filteredProducts.length}</strong> curated spare part
              {filteredProducts.length === 1 ? '' : 's'}
              {query ? ` for "${query}"` : ''}
            </span>
            <span>All website sale prices curated in LKR</span>
          </div>

          {filteredProducts.length === 0 ? (
            <Card className="bg-[#E6F0FF]/50 border-blue-200 text-center py-12 space-y-3">
              <h3 className="font-heading font-bold text-lg text-[#08264B]">
                No matching spare parts found
              </h3>
              <p className="text-xs text-[#6B7280] max-w-md mx-auto">
                Clear your active vehicle, price ceiling, or search filter to browse
                all verified merchant and SpareSell Warehouse inventory.
              </p>
              <Button variant="primary" size="sm" onClick={resetAll}>
                Reset All Filters
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
