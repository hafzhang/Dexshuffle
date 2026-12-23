// 生成 sitemap.xml：仅包含 indexable 页面，自动去重并拒绝查询参数 URL。

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml } from './html-utils.mjs';

export async function generateSitemap({ pages, origin, dataUpdatedAt, distDir }) {
  const indexable = pages.filter((page) => page.indexable === true);
  const seen = new Set();
  const entries = [];

  for (const page of indexable) {
    if (!page.path.startsWith('/')) {
      throw new Error(`Sitemap path must start with "/": ${page.path}`);
    }
    if (/[?#]/.test(page.path)) {
      throw new Error(`Sitemap path must not contain query/hash: ${page.path}`);
    }
    const loc = `${origin}${page.path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    entries.push({ loc, lastmod: dataUpdatedAt });
  }

  const urls = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeHtml(entry.loc)}</loc>
    <lastmod>${escapeHtml(entry.lastmod)}</lastmod>
  </url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  await writeFile(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
  console.log(`[sitemap] ${entries.length} URLs`);
  return entries;
}
