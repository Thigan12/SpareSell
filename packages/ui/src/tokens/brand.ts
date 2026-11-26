export const BRAND_COLORS = {
  navy: '#08264B',
  navyHover: '#0d386e',
  navyDeep: '#051832',
  racingRed: '#EF1717',
  racingRedHover: '#d41111',
  lightBlue: '#E6F0FF',
  grey: '#6B7280',
  white: '#FFFFFF',
  borderSubtle: '#E5E7EB',
} as const;

export const BRAND_TYPOGRAPHY = {
  primary: 'Montserrat Bold (700)',
  headings: 'Montserrat SemiBold (600)',
  body: 'Inter Regular (400)',
  buttons: 'Montserrat Bold (700)',
} as const;

export interface BrandApplicationSpec {
  id: string;
  name: string;
  domain: string;
  role: string;
  summary: string;
  status: 'Active Prototype' | 'Monorepo Reserved' | 'Roadmap';
}

export const BRAND_APPLICATIONS: BrandApplicationSpec[] = [
  {
    id: 'marketplace',
    name: 'SpareSell Marketplace',
    domain: 'sparesell.lk',
    role: 'Public B2B2C Storefront',
    summary:
      'SEO/GEO/AEO customer storefront with 5-step vehicle fitment, multi-merchant price comparison, Bank Slip & COD checkout.',
    status: 'Active Prototype',
  },
  {
    id: 'business',
    name: 'SpareSell Business',
    domain: 'pos.sparesell.lk',
    role: 'Partner Shop Inventory & POS Billing',
    summary:
      'Multi-tenant shop inventory, stock arriving dates, shop base pricing, and fast counter POS invoicing synced in real time.',
    status: 'Monorepo Reserved',
  },
  {
    id: 'warehouse',
    name: 'SpareSell Warehouse',
    domain: 'warehouse.sparesell.lk',
    role: 'Central Stock & Dispatch Hub',
    summary:
      'Central hub inventory, batch intake, cross-merchant parcel consolidation, and courier handoff tracking.',
    status: 'Monorepo Reserved',
  },
  {
    id: 'admin',
    name: 'SpareSell Admin',
    domain: 'admin.sparesell.lk',
    role: 'Super Admin Control Console',
    summary:
      'Navy sidebar, white workspace, red margin/stock alerts. Controls E-Commerce sale price, discounts, catalog mapping, and Bank Slip verification.',
    status: 'Monorepo Reserved',
  },
  {
    id: 'mobile',
    name: 'SpareSell Mobile App',
    domain: 'iOS & Android (REST API v1)',
    role: 'Drivers & Mechanics On-The-Go',
    summary:
      'Shared /api/v1 backend for VIN/chassis lookup, My Garage alerts, order tracking, and push notifications.',
    status: 'Roadmap',
  },
];
