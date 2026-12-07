export const SITE_URL = 'https://campuslinkafrica.lovable.app';
export const SITE_NAME = 'CampusLink';

export function absoluteSiteUrl(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export function safeReturnTo(value: unknown, fallback = '/') {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return fallback;
  return value;
}

export function truncateDescription(value: string, max = 155) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteSiteUrl(item.path),
    })),
  };
}

export function productSchema(input: {
  name: string;
  description: string;
  path: string;
  price: number;
  image?: string;
  category?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    description: truncateDescription(input.description, 500),
    url: absoluteSiteUrl(input.path),
    ...(input.image ? { image: input.image } : {}),
    ...(input.category ? { category: input.category } : {}),
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: {
      '@type': 'Offer',
      url: absoluteSiteUrl(input.path),
      priceCurrency: 'NGN',
      price: input.price,
      availability: 'https://schema.org/InStock',
    },
  };
}
