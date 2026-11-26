import type { MarketplaceProduct } from '../types/marketplace';

export interface FaqEntry {
  question: string;
  answer: string;
}

export function buildOrganizationJsonLd(baseUrl = 'https://sparesell.lk') {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoPartsStore',
    name: 'SpareSell Sri Lanka',
    alternateName: 'SpareSell',
    description:
      'Genuine Parts. Smart Prices. Multi-merchant B2B2C automotive spare parts marketplace and connected shop stock ecosystem in Sri Lanka.',
    url: baseUrl,
    logo: `${baseUrl}/brand/sparesell-logo.png`,
    telephone: '+94-11-2884900',
    priceRange: 'LKR',
    currenciesAccepted: 'LKR',
    paymentAccepted: 'Bank Transfer Slip Upload, Cash on Delivery',
    areaServed: {
      '@type': 'Country',
      name: 'Sri Lanka',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Colombo',
      addressCountry: 'LK',
    },
  };
}

export function buildWebSiteJsonLd(baseUrl = 'https://sparesell.lk') {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'SpareSell',
    url: baseUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/shop?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildProductJsonLd(
  product: MarketplaceProduct,
  baseUrl = 'https://sparesell.lk'
) {
  const availability =
    product.availability === 'ARRIVING_SOON'
      ? 'https://schema.org/PreOrder'
      : product.stockQty > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock';

  const condition =
    product.condition === 'RECONDITIONED'
      ? 'https://schema.org/RefurbishedCondition'
      : 'https://schema.org/NewCondition';

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    mpn: product.mpn,
    description: `${product.shortDescription} ${product.fitmentNote}`,
    image: [`${baseUrl}${product.imageWebp}`],
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    category: product.category,
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/shop/${product.slug}`,
      priceCurrency: 'LKR',
      price: product.salePriceLkr.toFixed(2),
      availability,
      itemCondition: condition,
      seller: {
        '@type': 'Organization',
        name: 'SpareSell Marketplace Sri Lanka',
      },
    },
  };
}

export function buildItemListJsonLd(
  products: MarketplaceProduct[],
  baseUrl = 'https://sparesell.lk'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: products.map((product, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${baseUrl}/shop/${product.slug}`,
      name: product.name,
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; url: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
