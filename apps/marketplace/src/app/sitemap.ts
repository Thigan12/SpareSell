import type { MetadataRoute } from 'next';
import { getMarketplaceCatalog } from '@/server/catalog';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://sparesell.lk';
  const staticRoutes = [
    '',
    '/shop',
    '/compatibility',
    '/categories',
    // Phase 2: Connected Partner Shops directory
    // '/shops',
    '/garage',
    '/orders',
    '/support',
    '/terms',
    '/design-system',
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date('2026-11-26'),
    changeFrequency: route === '' || route === '/shop' ? 'daily' : 'weekly',
    priority: route === '' ? 1.0 : route === '/shop' ? 0.9 : 0.7,
  }));

  const productEntries: MetadataRoute.Sitemap = (await getMarketplaceCatalog()).map((product) => ({
    url: `${baseUrl}/shop/${product.slug}`,
    lastModified: new Date(product.lastArrivalDate),
    changeFrequency: 'daily',
    priority: 0.85,
  }));

  return [...staticEntries, ...productEntries];
}
