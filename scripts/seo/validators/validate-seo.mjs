// 校验构建后的 SEO 输出：canonical、JSON-LD 类型、robots 与 sitemap 一致性。

import { existsSync, readFileSync } from 'node:fs';
import { pageOutputFile } from '../page-registry.mjs';

export function validateSeoOutput({ pages, distDir, origin, dataUpdatedAt }) {
  const errors = [];
  const indexable = pages.filter((page) => page.indexable);
  const sitemapPath = `${distDir}/sitemap.xml`;

  if (!existsSync(sitemapPath)) {
    throw new Error('SEO validation failed: sitemap.xml is missing');
  }
  const sitemap = readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  const lastmods = [...sitemap.matchAll(/<lastmod>(.*?)<\/lastmod>/g)].map((match) => match[1]);
  const expectedLocs = indexable.map((page) => `${origin}${page.path}`);

  if (locs.length !== expectedLocs.length) {
    errors.push(`Sitemap URL count mismatch: sitemap=${locs.length}, indexable pages=${expectedLocs.length}`);
  }
  if (new Set(locs).size !== locs.length) errors.push('Sitemap contains duplicate URLs');
  for (const loc of locs) {
    if (/[?#]/.test(loc)) errors.push(`Sitemap contains query/hash URL: ${loc}`);
  }
  for (const loc of expectedLocs) {
    if (!locs.includes(loc)) errors.push(`Indexable page missing from sitemap: ${loc}`);
  }
  for (const loc of locs) {
    if (!expectedLocs.includes(loc)) errors.push(`Sitemap contains non-indexable or unknown URL: ${loc}`);
  }
  for (const lastmod of lastmods) {
    if (lastmod !== dataUpdatedAt) errors.push(`Unexpected sitemap lastmod: ${lastmod}`);
  }

  for (const page of pages) {
    const file = pageOutputFile(distDir, page);
    if (!existsSync(file)) {
      errors.push(`Missing HTML output: ${page.path}`);
      continue;
    }
    const html = readFileSync(file, 'utf8');
    const canonical = `${origin}${page.path}`;
    if (!html.includes(`<link rel="canonical" href="${canonical}">`)) {
      errors.push(`Missing/wrong canonical on ${page.path}`);
    }
    if (page.indexable) {
      if (html.includes('name="robots" content="noindex')) errors.push(`Indexable page has noindex: ${page.path}`);
    } else if (!html.includes('name="robots" content="noindex')) {
      errors.push(`Non-indexable page missing noindex: ${page.path}`);
    }

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
    const schemas = [];
    for (const match of ldMatches) {
      try {
        schemas.push(JSON.parse(match[1]));
      } catch {
        errors.push(`Invalid JSON-LD on ${page.path}`);
      }
    }
    const types = new Set(schemas.map((schema) => schema['@type']));
    const expectedPrimary =
      page.type === 'tool'
        ? 'WebApplication'
        : page.type === 'pokemon'
          ? 'WebPage'
          : 'CollectionPage';
    if (!types.has(expectedPrimary)) errors.push(`Missing ${expectedPrimary} JSON-LD on ${page.path}`);
    if (page.type === 'tool' && types.has('CollectionPage')) errors.push(`Unexpected CollectionPage on tool page ${page.path}`);
    if (page.type !== 'tool' && types.has('WebApplication')) errors.push(`Unexpected WebApplication on content page ${page.path}`);
    if (page.path !== '/' && !types.has('BreadcrumbList')) errors.push(`Missing BreadcrumbList on ${page.path}`);
    if (page.faqs?.length) {
      if (!types.has('FAQPage')) errors.push(`Missing FAQPage on ${page.path}`);
    } else if (types.has('FAQPage')) {
      errors.push(`Unexpected FAQPage on ${page.path}`);
    }
  }

  if (errors.length) {
    throw new Error(`SEO validation failed (${errors.length}):\n- ${errors.slice(0, 30).join('\n- ')}`);
  }
  console.log(`[validate:seo] ${pages.length} pages, ${locs.length} sitemap URLs, canonical/JSON-LD/robots OK`);
}
