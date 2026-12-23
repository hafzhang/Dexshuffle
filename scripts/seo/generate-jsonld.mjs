// 按页面类型生成 JSON-LD：工具页 WebApplication，内容页 CollectionPage/WebPage，
// 所有非首页带 BreadcrumbList，仅真正有 FAQ 的页面输出 FAQPage。

import { SITE_NAME } from '../../site/assets/content.js';

function absolute(origin, value) {
  if (!value) return origin;
  if (/^https?:\/\//.test(value)) return value;
  return `${origin}${value}`;
}

export function breadcrumbItems(page) {
  const items = [{ name: 'Home', path: '/' }, ...(page.breadcrumbs || [])];
  return items;
}

export function breadcrumbJsonLd(page, origin) {
  if (page.path === '/') return null;
  const items = breadcrumbItems(page);
  if (items.length < 2) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(origin, item.path),
    })),
  };
}

export function webAppJsonLd(page, origin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: `${SITE_NAME} — ${page.ogTitle}`,
    url: absolute(origin, page.path),
    description: page.description,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
}

export function collectionJsonLd(page, origin) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: page.title,
    url: absolute(origin, page.path),
    description: page.description,
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${origin}/`,
    },
  };
}

export function pokemonJsonLd(page, origin) {
  const entry = page.data;
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    url: absolute(origin, page.path),
    description: page.description,
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: `${origin}/`,
    },
    primaryImageOfPage: entry?.sprite
      ? {
          '@type': 'ImageObject',
          url: absolute(origin, entry.sprite),
          width: 475,
          height: 475,
          caption: `${entry.name} official artwork`,
        }
      : undefined,
    about: entry
      ? {
          '@type': 'Thing',
          name: entry.name,
          alternateName: entry.dexNumber,
        }
      : undefined,
  };
}

export function faqJsonLd(faqs) {
  if (!faqs?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function buildPageJsonLd(page, origin) {
  const schemas = [];
  if (page.type === 'tool') {
    schemas.push(webAppJsonLd(page, origin));
  } else if (page.type === 'pokemon') {
    schemas.push(pokemonJsonLd(page, origin));
  } else if (page.type === 'generation' || page.type === 'pokemon-type' || page.type === 'pokedex') {
    schemas.push(collectionJsonLd(page, origin));
  }
  const breadcrumb = breadcrumbJsonLd(page, origin);
  if (breadcrumb) schemas.push(breadcrumb);
  const faq = faqJsonLd(page.faqs);
  if (faq) schemas.push(faq);
  return schemas.filter(Boolean);
}
